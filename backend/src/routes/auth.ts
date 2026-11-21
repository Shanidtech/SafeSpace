import { Router } from 'express';
import { authRateLimiter } from '../middleware/rateLimiter';
import { authMiddleware } from '../middleware/auth';
import {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
} from '../controllers/authController';

const router = Router();

// POST /api/auth/register
router.post('/register', authRateLimiter, register);

// POST /api/auth/login
router.post('/login', authRateLimiter, login);

// POST /api/auth/refresh
router.post('/refresh', refreshToken);

// POST /api/auth/logout
router.post('/logout', authMiddleware, logout);

// POST /api/auth/forgot-password
router.post('/forgot-password', authRateLimiter, forgotPassword);

// POST /api/auth/reset-password
router.post('/reset-password', authRateLimiter, resetPassword);

export default router;
