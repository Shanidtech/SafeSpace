
import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { createTelegramLink } from '../services/telegramService';
import { revokeTelegramLinksForContact } from '../services/telegramService';

/**
 * POST /api/users/trusted-contacts/:id/telegram/link
 * Generate a secure Telegram connection link.
 */
export const generateTelegramLink = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const contactId = String(req.params.id);

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const result = await createTelegramLink(userId, contactId);

    res.status(201).json({
      success: true,
      data: {
        link: result.link,
        expiresAt: result.expiresAt,
      },
      message: 'Telegram connection link generated successfully',
    });
  } catch (error: any) {
    if (error.message === 'CONTACT_NOT_FOUND') {
      res.status(404).json({
        success: false,
        error: 'Trusted contact not found',
      });
      return;
    }

    if (error.message === 'TELEGRAM_ALREADY_CONNECTED') {
      res.status(409).json({
        success: false,
        error: 'Telegram is already connected to this contact',
      });
      return;
    }

    if (error.message === 'TELEGRAM_BOT_USERNAME_INVALID') {
      res.status(503).json({
        success: false,
        error: 'Telegram bot configuration is invalid',
      });
      return;
    }

    console.error('[Telegram] Link generation failed:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to generate Telegram connection link',
    });
  }
};

/**
 * GET /api/users/trusted-contacts/:id/telegram
 * Check Telegram connection status.
 */
export const getTelegramStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const contactId = String(req.params.id);

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const contact = await prisma.trustedContact.findFirst({
      where: {
        id: contactId,
        userId,
      },
      select: {
        id: true,
        telegramChatId: true,
      },
    });

    if (!contact) {
      res.status(404).json({
        success: false,
        error: 'Trusted contact not found',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        connected: Boolean(contact.telegramChatId),
      },
    });
  } catch (error) {
    console.error('[Telegram] Status check failed:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to check Telegram connection',
    });
  }
};

/**
 * DELETE /api/users/trusted-contacts/:id/telegram
 * Disconnect Telegram from a trusted contact.
 */

export const unlinkTelegram = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const contactId = String(req.params.id);

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const disconnected = await prisma.$transaction(async (tx) => {
      const result = await tx.trustedContact.updateMany({
        where: {
          id: contactId,
          userId,
        },
        data: {
          telegramChatId: null,
        },
      });

      if (result.count === 0) {
        return false;
      }

      await revokeTelegramLinksForContact(contactId, tx);

      return true;
    });

    if (!disconnected) {
      res.status(404).json({
        success: false,
        error: 'Trusted contact not found',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Telegram account disconnected successfully',
    });
  } catch (error) {
    console.error('[Telegram] Unlink failed:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to disconnect Telegram',
    });
  }
};
