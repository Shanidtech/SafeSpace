import { Router } from 'express';
import { adminAuthMiddleware } from '../middleware/adminAuth';
import { authRateLimiter } from '../middleware/rateLimiter';
import {
  setupAdmin,
  login,
  logout,
  getProfile,
  getDashboard,
  getUsers,
  getUserById,
  updateUserStatus,
  getEmergencyAlerts,
  getEmergencyClusters,
  getIncidentStats,
  getGeminiStats,
  getAnalytics,
  getWebsiteSettings,
  updateWebsiteSettings,
} from '../controllers/adminController';

const router = Router();

// POST /api/admin/setup (One-time Super Admin provisioning)
router.post('/setup', authRateLimiter, setupAdmin);

// POST /api/admin/login
router.post('/login', authRateLimiter, login);

// POST /api/admin/logout
router.post('/logout', adminAuthMiddleware, logout);

// GET /api/admin/profile
router.get('/profile', adminAuthMiddleware, getProfile);

// GET /api/admin/dashboard
router.get('/dashboard', adminAuthMiddleware, getDashboard);

// GET /api/admin/users
router.get('/users', adminAuthMiddleware, getUsers);

// GET /api/admin/users/:id
router.get('/users/:id', adminAuthMiddleware, getUserById);

// PATCH /api/admin/users/:id/status
router.patch('/users/:id/status', adminAuthMiddleware, updateUserStatus);

// GET /api/admin/alerts
router.get('/alerts', adminAuthMiddleware, getEmergencyAlerts);

// GET /api/admin/clusters
router.get('/clusters', adminAuthMiddleware, getEmergencyClusters);

// GET /api/admin/incidents/stats
router.get('/incidents/stats', adminAuthMiddleware, getIncidentStats);

// GET /api/admin/gemini/stats
router.get('/gemini/stats', adminAuthMiddleware, getGeminiStats);

// GET /api/admin/analytics
router.get('/analytics', adminAuthMiddleware, getAnalytics);

// GET /api/admin/settings
router.get('/settings', adminAuthMiddleware, getWebsiteSettings);

// PUT /api/admin/settings
router.put('/settings', adminAuthMiddleware, updateWebsiteSettings);

export default router;
