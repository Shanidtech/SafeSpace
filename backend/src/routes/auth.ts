import { Router } from 'express';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// POST /api/auth/register
router.post('/register', authRateLimiter, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/auth/login
router.post('/login', authRateLimiter, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/auth/refresh
router.post('/refresh', async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/auth/logout
router.post('/logout', async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

export default router;
