import { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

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
    });

    res.json({ success: true, data: contacts });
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

    const { name, email, phone, telegramChatId } = req.body;

    if (!name || (!email && !phone && !telegramChatId)) {
      res.status(400).json({
        success: false,
        error: 'Name and at least one contact method (email, phone, or Telegram Chat ID) are required',
      });
      return;
    }

    const contactCount = await prisma.trustedContact.count({ where: { userId } });
    if (contactCount >= 10) {
      res.status(400).json({ success: false, error: 'Maximum limit of 10 trusted contacts reached' });
      return;
    }

    const newContact = await prisma.trustedContact.create({
      data: {
        userId,
        name: name.trim(),
        email: email ? email.trim().toLowerCase() : null,
        phone: phone ? phone.trim() : null,
        telegramChatId: telegramChatId ? telegramChatId.trim() : null,
      },
    });

    res.status(201).json({ success: true, data: newContact });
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

    const { name, email, phone, telegramChatId } = req.body;

    const updated = await prisma.trustedContact.update({
      where: { id: contactId },
      data: {
        name: name ? name.trim() : existing.name,
        email: typeof email !== 'undefined' ? (email ? email.trim().toLowerCase() : null) : existing.email,
        phone: typeof phone !== 'undefined' ? (phone ? phone.trim() : null) : existing.phone,
        telegramChatId: typeof telegramChatId !== 'undefined' ? (telegramChatId ? telegramChatId.trim() : null) : existing.telegramChatId,
      },
    });

    res.json({ success: true, data: updated });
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

    await prisma.trustedContact.delete({
      where: { id: contactId },
    });

    res.json({ success: true, data: { message: 'Contact deleted successfully' } });
  } catch (err) {
    next(err);
  }
};
