import { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { revokeTelegramLinksForContact } from '../services/telegramService';

// GET /api/users/me
export const getMyProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        lastActiveAt: true,
        _count: {
          select: {
            trustedContacts: true,
            emergencyAlerts: true,
            incidentRecords: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/me
export const updateMyProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { name, phone } = req.body;

    const dataToUpdate: { name?: string; phone?: string | null } = {};
    if (typeof name === 'string' && name.trim()) {
      dataToUpdate.name = name.trim();
    }
    if (typeof phone !== 'undefined') {
      dataToUpdate.phone = phone ? phone.trim() : null;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        status: true,
        updatedAt: true,
      },
    });

    res.json({ success: true, data: updatedUser });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/change-password
export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, error: 'Current and new password are required' });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ success: false, error: 'New password must be at least 8 characters' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ success: false, error: 'Current password is incorrect' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    res.json({ success: true, data: { message: 'Password changed successfully' } });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/trusted-contacts

export const getTrustedContacts = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const contacts = await prisma.trustedContact.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        telegramChatId: true,
        createdAt: true,
      },
    });

    const safeContacts = contacts.map(({ telegramChatId, ...contact }) => ({
      ...contact,
      telegramConnected: Boolean(telegramChatId),
    }));

    res.json({ success: true, data: safeContacts });
  } catch (err) {
    next(err);
  }
};


// POST /api/users/trusted-contacts

export const addTrustedContact = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { name, email, phone } = req.body;

    if (Object.prototype.hasOwnProperty.call(req.body, 'telegramChatId')) {
      res.status(400).json({
        success: false,
        error: 'Telegram accounts must be connected through secure Telegram verification',
      });
      return;
    }

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({
        success: false,
        error: 'Contact name is required',
      });
      return;
    }

    if (
      (email != null && typeof email !== 'string') ||
      (phone != null && typeof phone !== 'string')
    ) {
      res.status(400).json({
        success: false,
        error: 'Invalid email or phone number',
      });
      return;
    }

    const contactCount = await prisma.trustedContact.count({
      where: { userId },
    });

    if (contactCount >= 10) {
      res.status(400).json({
        success: false,
        error: 'Maximum limit of 10 trusted contacts reached',
      });
      return;
    }

    const newContact = await prisma.trustedContact.create({
      data: {
        userId,
        name: name.trim(),
        email: email?.trim().toLowerCase() || null,
        phone: phone?.trim() || null,
        telegramChatId: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        ...newContact,
        telegramConnected: false,
      },
    });
  } catch (err) {
    next(err);
  }
};


// PUT /api/users/trusted-contacts/:id

export const updateTrustedContact = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const contactId = String(req.params.id);

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'telegramChatId')) {
      res.status(400).json({
        success: false,
        error: 'Telegram accounts must be connected through secure Telegram verification',
      });
      return;
    }

    const existing = await prisma.trustedContact.findFirst({
      where: { id: contactId, userId },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        error: 'Trusted contact not found',
      });
      return;
    }

    const { name, email, phone } = req.body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      res.status(400).json({ success: false, error: 'Invalid contact name' });
      return;
    }

    if (
      (email !== undefined && email !== null && typeof email !== 'string') ||
      (phone !== undefined && phone !== null && typeof phone !== 'string')
    ) {
      res.status(400).json({ success: false, error: 'Invalid email or phone number' });
      return;
    }

    const updated = await prisma.trustedContact.update({
      where: { id: contactId },
      data: {
        name: name !== undefined ? name.trim() : existing.name,
        email: email !== undefined
          ? (email?.trim().toLowerCase() || null)
          : existing.email,
        phone: phone !== undefined
          ? (phone?.trim() || null)
          : existing.phone,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        telegramChatId: true,
      },
    });

    const { telegramChatId, ...safeContact } = updated;

    res.json({
      success: true,
      data: {
        ...safeContact,
        telegramConnected: Boolean(telegramChatId),
      },
    });
  } catch (err) {
    next(err);
  }
};


// DELETE /api/users/trusted-contacts/:id
export const deleteTrustedContact = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const contactId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const existing = await prisma.trustedContact.findUnique({
      where: { id: contactId },
    });

    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: 'Trusted contact not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.trustedContact.delete({
        where: {
          id: contactId,
          userId,
        },
      });

      await revokeTelegramLinksForContact(contactId, tx);
    });

    res.json({ success: true, data: { message: 'Contact deleted successfully' } });
  } catch (err) {
    next(err);
  }
};
