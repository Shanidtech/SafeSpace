import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// POST /api/emergency/alert — Trigger SOS
router.post('/alert', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/emergency/alert/:id/location — Update location during active alert
router.post('/alert/:id/location', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/emergency/alert/:id/resolve — User resolves alert
router.post('/alert/:id/resolve', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// GET /api/emergency/alerts — Get user's alert history
router.get('/alerts', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// GET /api/emergency/alert/:id — Get single alert details
router.get('/alert/:id', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

export default router;
