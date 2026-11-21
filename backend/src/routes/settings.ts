import { Router } from 'express';
import { adminAuthMiddleware } from '../middleware/adminAuth';
import { logoUpload } from '../middleware/upload';

const router = Router();

// GET /api/settings — Get website settings (public)
router.get('/', async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// PUT /api/settings — Update website settings (admin only)
router.put('/', adminAuthMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/settings/logo — Upload logo (admin only)
router.post('/logo', adminAuthMiddleware, logoUpload.single('logo'), async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// GET /api/settings/admin-config — Get all admin configs (admin only)
router.get('/admin-config', adminAuthMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// PUT /api/settings/admin-config — Upsert admin config key-value (admin only)
router.put('/admin-config', adminAuthMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

export default router;
