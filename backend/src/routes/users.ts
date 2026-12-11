import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  getMyProfile,
  updateMyProfile,
  changePassword,
  getTrustedContacts,
  addTrustedContact,
  updateTrustedContact,
  deleteTrustedContact,
} from '../controllers/userController';

import {
  generateTelegramLink,
  getTelegramStatus,
  unlinkTelegram,
} from '../controllers/telegramController';

const router = Router();

// GET /api/users/me — Get user profile
router.get('/me', authMiddleware, getMyProfile);

// PUT /api/users/me — Update user profile (name, phone)
router.put('/me', authMiddleware, updateMyProfile);

// POST /api/users/change-password — Update password
router.post('/change-password', authMiddleware, changePassword);

// GET /api/users/trusted-contacts — List trusted contacts
router.get('/trusted-contacts', authMiddleware, getTrustedContacts);

// POST /api/users/trusted-contacts — Add a trusted contact
router.post('/trusted-contacts', authMiddleware, addTrustedContact);

// PUT /api/users/trusted-contacts/:id — Update trusted contact
router.put('/trusted-contacts/:id', authMiddleware, updateTrustedContact);

// DELETE /api/users/trusted-contacts/:id — Delete trusted contact
router.delete('/trusted-contacts/:id', authMiddleware, deleteTrustedContact);


// Telegram trusted-contact linking
router.post(
  '/trusted-contacts/:id/telegram/link',
  authMiddleware,
  generateTelegramLink
);

router.get(
  '/trusted-contacts/:id/telegram',
  authMiddleware,
  getTelegramStatus
);

router.delete(
  '/trusted-contacts/:id/telegram',
  authMiddleware,
  unlinkTelegram
);

export default router;
