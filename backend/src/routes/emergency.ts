import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  triggerSOS,
  updateAlertLocation,
  resolveAlert,
  cancelAlert,
  getActiveAlert,
  getMyAlertHistory,
  getAlertById,
} from '../controllers/emergencyController';

const router = Router();

// POST /api/emergency/alert — Trigger one-tap SOS
router.post('/alert', authMiddleware, triggerSOS);

// GET /api/emergency/active — Check if current user has an active SOS
router.get('/active', authMiddleware, getActiveAlert);

// POST /api/emergency/alert/:id/location — Update GPS coordinates during active alert
router.post('/alert/:id/location', authMiddleware, updateAlertLocation);

// POST /api/emergency/alert/:id/resolve — User or responder resolves alert
router.post('/alert/:id/resolve', authMiddleware, resolveAlert);

// DELETE /api/emergency/alert/:id — Cancel false alarm with safeguards
router.delete('/alert/:id', authMiddleware, cancelAlert);

// GET /api/emergency/alerts — Get user's emergency alert history
router.get('/alerts', authMiddleware, getMyAlertHistory);

// GET /api/emergency/alert/:id — Get details of a single alert
router.get('/alert/:id', authMiddleware, getAlertById);

export default router;
