import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllAsRead,
} from '../controllers/notificationController';

const router = Router();

// GET /api/notifications — User notifications list
router.get('/', authMiddleware, getMyNotifications);

// PATCH /api/notifications/:id/read — Mark notification read
router.patch('/:id/read', authMiddleware, markNotificationAsRead);

// POST /api/notifications/read-all — Mark all read
router.post('/read-all', authMiddleware, markAllAsRead);

export default router;
