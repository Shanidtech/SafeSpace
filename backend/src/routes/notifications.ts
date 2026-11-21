import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// GET /api/notifications — Get user's notifications
router.get('/', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// PATCH /api/notifications/:id/read — Mark as read
router.patch('/:id/read', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// PATCH /api/notifications/read-all — Mark all as read
router.patch('/read-all', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// DELETE /api/notifications/:id
router.delete('/:id', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

export default router;
