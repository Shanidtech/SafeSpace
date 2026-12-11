import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  chatWithGemini,
  analyzeMessage,
  analyzeLink,
  getMyAiUsage,
  startVoiceSession,
  endVoiceSession,
  getMyVoiceSessions,
  createLiveVoiceToken,
} from '../controllers/geminiController';

const router = Router();

// POST /api/gemini/chat — Safety conversation
router.post('/chat', authMiddleware, chatWithGemini);

// POST /api/gemini/analyze/message — Suspicious message & harassment analyzer
router.post('/analyze/message', authMiddleware, analyzeMessage);

// POST /api/gemini/analyze/link — Suspicious URL safety checker
router.post('/analyze/link', authMiddleware, analyzeLink);

// GET /api/gemini/usage — Get personal AI usage
router.get('/usage', authMiddleware, getMyAiUsage);

// POST /api/gemini/live/start — Start real-time voice session
router.post('/live/start', authMiddleware, startVoiceSession);

router.post('/live/token', authMiddleware, createLiveVoiceToken);

// POST /api/gemini/live/end/:id — Conclude real-time voice session
router.post('/live/end/:id', authMiddleware, endVoiceSession);

// GET /api/gemini/live/sessions — List voice sessions
router.get('/live/sessions', authMiddleware, getMyVoiceSessions);

export default router;
