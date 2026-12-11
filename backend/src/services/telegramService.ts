
import TelegramBot from 'node-telegram-bot-api';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { config } from '../config';

let bot: TelegramBot | null = null;

const LINK_PREFIX = 'telegram_link_';

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}


type TelegramConfigClient = Pick<typeof prisma, 'adminConfig'>;

/**
 * Revoke all pending Telegram invitations for one contact.
 * Only deletes records belonging to the Telegram-link feature.
 */
export async function revokeTelegramLinksForContact(
  contactId: string,
  db: TelegramConfigClient = prisma
): Promise<void> {
  const records = await db.adminConfig.findMany({
    where: {
      key: { startsWith: LINK_PREFIX },
    },
    select: {
      key: true,
      value: true,
    },
  });

  const keysToDelete = records
    .filter((record) => {
      try {
        const data = JSON.parse(record.value);
        return data.contactId === contactId;
      } catch {
        return false;
      }
    })
    .map((record) => record.key);

  if (keysToDelete.length > 0) {
    await db.adminConfig.deleteMany({
      where: {
        key: { in: keysToDelete },
      },
    });
  }
}


const LINK_EXPIRY_MINUTES = 10;

/**
 * Generate a secure, one-time Telegram connection link.
 */

export async function createTelegramLink(
  userId: string,
  contactId: string
): Promise<{ link: string; expiresAt: Date }> {
  const botUsername = config.telegram.botUsername.replace(/^@/, '');

  if (!config.telegram.botToken || !/^[a-zA-Z0-9_]{5,32}$/.test(botUsername)) {
    throw new Error('TELEGRAM_BOT_USERNAME_INVALID');
  }

  const token = crypto.randomBytes(32).toString('base64url');
  const key = `${LINK_PREFIX}${hashToken(token)}`;

  const expiresAt = new Date(
    Date.now() + LINK_EXPIRY_MINUTES * 60 * 1000
  );

  const value = JSON.stringify({
    userId,
    contactId,
    expiresAt: expiresAt.toISOString(),
  });

  await prisma.$transaction(async (tx) => {
    const contact = await tx.trustedContact.findFirst({
      where: { id: contactId, userId },
      select: { id: true, telegramChatId: true },
    });

    if (!contact) {
      throw new Error('CONTACT_NOT_FOUND');
    }

    if (contact.telegramChatId) {
      throw new Error('TELEGRAM_ALREADY_CONNECTED');
    }

    // Invalidate older invitations for this contact.
    await revokeTelegramLinksForContact(contactId, tx);

    await tx.adminConfig.create({
      data: { key, value },
    });
  });

  return {
    link: `https://t.me/${botUsername}?start=${token}`,
    expiresAt,
  };
}


/**
 * Start the Telegram bot using long polling.
 * Call this once from server.ts.
 */
export function startTelegramBot(): void {
  if (bot) {
    console.log('[Telegram] Bot is already running.');
    return;
  }

  const token = config.telegram.botToken;

  if (!token || token.length < 20) {
    console.warn('[Telegram] Bot token missing. Polling not started.');
    return;
  }

  try {
    bot = new TelegramBot(token, {
      polling: true,
    });

    console.log('[Telegram] Bot polling started.');

    bot.on('message', async (message) => {
      const text = message.text?.trim();

      if (!text || !text.startsWith('/start')) {
        return;
      }

      if (message.chat.type !== 'private') {
        return;
      }

      const chatId = String(message.chat.id);

      const match = text.match(
        /^\/start(?:@\w+)?(?:\s+([A-Za-z0-9_-]{20,64}))?$/
      );

      if (!match) {
        await bot?.sendMessage(
          chatId,
          'Welcome to SafeSpace Emergency Bot. Please use the secure connection link provided by the SafeSpace application.'
        );
        return;
      }

      const linkToken = match[1];

      if (!linkToken) {
        await bot?.sendMessage(
          chatId,
          'Welcome to SafeSpace Emergency Bot!\n\nTo connect your account, open the Telegram linking link provided by your trusted contact in SafeSpace.'
        );
        return;
      }

      await processLinkToken(linkToken, chatId);
    });

    bot.on('polling_error', (error) => {
      console.error('[Telegram] Polling error:', error.message);
    });

    bot.on('webhook_error', (error) => {
      console.error('[Telegram] Webhook error:', error.message);
    });

  } catch (error) {
    bot = null;
    console.error('[Telegram] Failed to start bot:', error);
  }
}

/**
 * Validate and consume a one-time linking token.
 */

async function processLinkToken(
  token: string,
  chatId: string
): Promise<void> {
  const currentBot = bot;
  if (!currentBot) return;

  try {
    const key = `${LINK_PREFIX}${hashToken(token)}`;

    const record = await prisma.adminConfig.findUnique({
      where: { key },
    });

    if (!record) {
      await currentBot.sendMessage(
        chatId,
        'This connection link is invalid or has already been used. Please request a new link from SafeSpace.'
      );
      return;
    }

    let linkData: {
      userId: string;
      contactId: string;
      expiresAt: string;
    };

    try {
      const parsed: unknown = JSON.parse(record.value);

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof (parsed as any).userId !== 'string' ||
        typeof (parsed as any).contactId !== 'string' ||
        typeof (parsed as any).expiresAt !== 'string'
      ) {
        throw new Error('INVALID_TOKEN_DATA');
      }

      linkData = parsed as typeof linkData;
    } catch {
      await prisma.adminConfig.deleteMany({ where: { key } });

      await currentBot.sendMessage(
        chatId,
        'This connection link is invalid. Please request a new link from SafeSpace.'
      );
      return;
    }

    const expiresAt = new Date(linkData.expiresAt);

    if (
      !Number.isFinite(expiresAt.getTime()) ||
      expiresAt.getTime() <= Date.now()
    ) {
      await prisma.adminConfig.deleteMany({ where: { key } });

      await currentBot.sendMessage(
        chatId,
        'This connection link has expired. Please request a new link from SafeSpace.'
      );
      return;
    }

    // Consume token and connect the contact in one transaction.
    const result = await prisma.$transaction(async (tx) => {
      const consumed = await tx.adminConfig.deleteMany({
        where: { key },
      });

      if (consumed.count !== 1) {
        return 'INVALID';
      }

      const updated = await tx.trustedContact.updateMany({
        where: {
          id: linkData.contactId,
          userId: linkData.userId,
          telegramChatId: null,
        },
        data: {
          telegramChatId: chatId,
        },
      });

      return updated.count === 1 ? 'LINKED' : 'UNAVAILABLE';
    });

    if (result !== 'LINKED') {
      await currentBot.sendMessage(
        chatId,
        result === 'INVALID'
          ? 'This connection link has already been used. Please request a new one.'
          : 'This SafeSpace contact no longer exists or already has a connected Telegram account.'
      );
      return;
    }

    console.log(
      `[Telegram] Contact ${linkData.contactId} successfully linked.`
    );

    try {
      await currentBot.sendMessage(
        chatId,
        'Your Telegram account has been successfully connected to SafeSpace!\n\nYou may now receive emergency SOS notifications from your trusted contact.'
      );
    } catch (sendError) {
      // The database connection succeeded even if this message fails.
      console.error('[Telegram] Confirmation message failed:', sendError);
    }
  } catch (error) {
    console.error('[Telegram] Link verification failed:', error);

    try {
      await currentBot.sendMessage(
        chatId,
        'We could not complete your connection. Please try again or request a new link from SafeSpace.'
      );
    } catch (sendError) {
      console.error('[Telegram] Failed to send error message:', sendError);
    }
  }
}


/**
 * Stop polling during graceful server shutdown.
 */
export async function stopTelegramBot(): Promise<void> {
  if (!bot) return;

  try {
    const currentBot = bot;
    bot = null;

    await currentBot.stopPolling();

    console.log('[Telegram] Bot polling stopped.');
  } catch (error) {
    console.error('[Telegram] Failed to stop polling:', error);
  }
}
