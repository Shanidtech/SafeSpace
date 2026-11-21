import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

// GET /api/incidents
router.get('/', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/incidents
router.post('/', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// GET /api/incidents/:id
router.get('/:id', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// PUT /api/incidents/:id
router.put('/:id', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// DELETE /api/incidents/:id
router.delete('/:id', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// POST /api/incidents/:id/evidence — Upload evidence files
router.post('/:id/evidence', authMiddleware, upload.array('files', 10), async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

// DELETE /api/incidents/:id/evidence/:evidenceId
router.delete('/:id/evidence/:evidenceId', authMiddleware, async (_req, res) => {
  res.status(501).json({ success: false, error: 'Not implemented yet' });
});

export default router;
