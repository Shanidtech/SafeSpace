import nodemailer from 'nodemailer';
import { prisma } from '../lib/prisma';
import { config } from '../config';

// Initialize Nodemailer transporter if configured
let transporter: nodemailer.Transporter | null = null;
if (config.email.host && config.email.user && config.email.pass) {
  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.port === 465,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}


/**
 * Sends a Telegram message via Bot API HTTP without crashing if bot token is placeholder
 */
async function sendTelegramMessage(chatId: string, text: string): Promise<boolean> {
  const token = config.telegram.botToken;
  if (!token || token.includes('YOUR_BOT_TOKEN') || !chatId) {
    console.warn(`[Telegram] Skipping dispatch: Telegram Bot token or Chat ID is unconfigured.`);
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });

    const resData = (await response.json()) as { ok?: boolean; description?: string };
    if (!resData.ok) {
      console.error(`[Telegram Error] Dispatch failed:`, resData.description);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[Telegram Network Error]`, err);
    return false;
  }
}

/**
 * Dispatches emergency SOS alerts to all verified trusted contacts via Email and Telegram
 */
export async function dispatchEmergencyAlert(
  _alertId: string,
  userId: string,
  locationName?: string | null,
  latitude?: number | null,
  longitude?: number | null
): Promise<void> {
  try {
    // 1. Get user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { trustedContacts: true },
    });

    if (!user) return;

    const hasLocation = latitude != null && longitude != null;

    const mapLink = hasLocation
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : null;

    const timestamp = new Date().toLocaleString();
    const alertTitle = `🚨 EMERGENCY SOS ALERT: ${user.name}`;
    const alertMessage = `EMERGENCY ALERT triggered by ${user.name} on ${timestamp}.\n\nArea: ${
      locationName || 'GPS Location Attached'
    }\nCoordinates: ${latitude ?? 'N/A'}, ${longitude ?? 'N/A'}\nMap: ${mapLink}\n\nPlease take immediate safety action or attempt contact.`;

    // 2. Create in-app notification record for the user
    const inAppNotif = await prisma.notification.create({
      data: {
        userId,
        type: 'EMERGENCY_SOS',
        title: alertTitle,
        message: alertMessage,
        isRead: false,
        deliveries: {
          create: {
            channel: 'IN_APP',
            status: 'DELIVERED',
            deliveredAt: new Date(),
          },
        },
      },
    });

    // 3. Dispatch to each trusted contact
    for (const contact of user.trustedContacts) {
      // Channel: EMAIL
      if (contact.email) {
        let emailDeliveryStatus: 'SENT' | 'FAILED' = 'SENT';
        let emailError: string | null = null;

        if (transporter) {
          try {
            await transporter.sendMail({
              from: config.email.from,
              to: contact.email,
              subject: alertTitle,
              text: alertMessage,
              html: `
                <div style="font-family: Arial, sans-serif; background-color: #0A0A0F; color: #FFFFFF; padding: 24px; border-radius: 12px; border: 1px solid #E74C3C;">
                  <h2 style="color: #E74C3C; margin-top: 0;">🚨 SafeSpace 2026 Emergency SOS</h2>

                  <p><strong>${escapeHtml(user.name)}</strong> has activated an emergency SOS broadcast and designated you as a trusted contact.</p>

                  <div style="background-color: #12121A; padding: 16px; border-radius: 8px; border: 1px solid #2A2A3E; margin: 16px 0;">
                    <p style="margin: 4px 0;"><strong>Time:</strong> ${escapeHtml(timestamp)}</p>

                    <p style="margin: 4px 0;"><strong>Location:</strong> ${escapeHtml(locationName || 'GPS Location Captured')}</p>

                    <p style="margin: 4px 0;"><strong>Coordinates:</strong> ${latitude ?? 'N/A'}, ${longitude ?? 'N/A'}</p>

                    ${
                      hasLocation
                        ? `<p style="margin: 12px 0 4px 0;"><a href="${mapLink}" style="background-color: #800E8B; color: #ffffff; padding: 8px 16px; text-decoration: none; border-radius: 6px; display: inline-block;">View Map Location</a></p>`
                        : ''
                    }
                  </div>

                  <p style="color: #A0A0B4; font-size: 12px;">
                    This is an automated safety alert generated by the SafeSpace 2026 emergency response network.
                  </p>
                </div>
              `,

            });
          } catch (err: any) {
            emailDeliveryStatus = 'FAILED';
            emailError = err.message || 'SMTP dispatch failed';
            console.error(`[Email Error] Failed to send emergency email to ${contact.email}:`, err);
          }
        } else {
          emailDeliveryStatus = 'FAILED';
          emailError = 'SMTP email service credentials not configured';
        }

        await prisma.notificationDelivery.create({
          data: {
            notificationId: inAppNotif.id,
            channel: 'EMAIL',
            status: emailDeliveryStatus,
            sentAt: new Date(),
            deliveredAt: null,
            error: emailError,
          },
        });
      }

      // Channel: TELEGRAM
      if (contact.telegramChatId) {
        let tgStatus: 'SENT' | 'FAILED' = 'SENT';
        let tgError: string | null = null;


      const telegramText =
        `🚨 <b>SAFESPACE 2026 EMERGENCY SOS</b>\n\n` +
        `<b>${escapeHtml(user.name)}</b> has triggered an emergency alert!\n\n` +
        `<b>Time:</b> ${escapeHtml(timestamp)}\n` +
        `<b>Location:</b> ${escapeHtml(locationName || 'GPS Location Unavailable')}\n` +
        `<b>Coordinates:</b> ${latitude ?? 'N/A'}, ${longitude ?? 'N/A'}\n` +
        (hasLocation
          ? `<b>Map:</b> <a href="${mapLink}">Open Map</a>\n`
          : '') +
        '\nPlease verify their safety immediately.';

        const success = await sendTelegramMessage(contact.telegramChatId, telegramText);
        if (!success) {
          tgStatus = 'FAILED';
          tgError = 'Telegram delivery failed or bot credentials missing';
        }

        await prisma.notificationDelivery.create({
          data: {
            notificationId: inAppNotif.id,
            channel: 'TELEGRAM',
            status: tgStatus,
            sentAt: new Date(),
            deliveredAt: null,
            error: tgError,
          },
        });
      }
    }
  } catch (err) {
    // Decoupling rule: Never let notification errors crash or prevent emergency SOS
    console.error('[Notification Dispatch Non-Fatal Error]', err);
  }
}


export async function dispatchEmergencyStatusUpdate(
  userId: string,
  alertId: string,
  status: 'RESOLVED' | 'CANCELLED'
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        trustedContacts: {
          select: {
            telegramChatId: true,
          },
        },
      },
    });

    if (!user) {
      console.warn('[Emergency Status] User not found:', userId);
      return;
    }

    const message =
      status === 'RESOLVED'
        ? `🛡️ <b>SAFESPACE 2026 - SAFETY UPDATE</b>\n\n` +
          `<b>${escapeHtml(user.name)}</b> has confirmed that they are safe.\n\n` +
          `<b>Status:</b> RESOLVED\n` +
          `<b>Alert ID:</b> ${escapeHtml(alertId)}\n\n` +
          `No further emergency action is currently required.`
        : `⚠️ <b>SAFESPACE 2026 - EMERGENCY CANCELLATION</b>\n\n` +
          `<b>${escapeHtml(user.name)}</b> has cancelled their previous emergency SOS.\n\n` +
          `<b>Status:</b> FALSE ALARM / CANCELLED\n` +
          `<b>Alert ID:</b> ${escapeHtml(alertId)}\n\n` +
          `Please disregard the previous emergency alert.`;

    const chatIds = [
      ...new Set(
        user.trustedContacts
          .map((contact) => contact.telegramChatId)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    const results = await Promise.all(
      chatIds.map((chatId) => sendTelegramMessage(chatId, message))
    );

    console.info(
      `[Emergency Status] ${status}: ${results.filter(Boolean).length}/${chatIds.length} Telegram messages accepted.`
    );
  } catch (error) {
    console.error('[Emergency Status Notification Error]', error);
  }
}
