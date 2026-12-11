import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import {
  runSafetyChat,
  analyzeSuspiciousMessage as runMessageAnalysis,
  analyzeSuspiciousLink as runLinkAnalysis,
} from '../services/geminiService';
import {
  startLiveSession,
  endLiveSession,
  createLiveToken,
} from '../services/geminiLiveService';

// POST /api/gemini/chat — Multiturn safety conversation
export const chatWithGemini = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ success: false, error: 'Message text is required' });
      return;
    }

    const response = await runSafetyChat(userId, message.trim(), Array.isArray(history) ? history : []);

    res.json({
      success: true,
      data: response,
    });
  } catch (err: any) {
    if (err.message?.includes('QUOTA_EXCEEDED')) {
      res.status(429).json({
        success: false,
        error: 'AI service temporarily reached its rate limit. Please retry shortly.',
        code: 'QUOTA_EXCEEDED',
      });
      return;
    }
    next(err);
  }
};

// POST /api/gemini/analyze/message — Threat & harassment detection in text
export const analyzeMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { content, context } = req.body;
    if (!content || typeof content !== 'string') {
      res.status(400).json({ success: false, error: 'Content string is required' });
      return;
    }

    const result = await runMessageAnalysis(userId, content.trim(), context ? String(context).trim() : undefined);

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/gemini/analyze/link — Static URL risk inspection
export const analyzeLink = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      res.status(400).json({ success: false, error: 'URL string is required' });
      return;
    }

    const result = await runLinkAnalysis(userId, url.trim());

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/gemini/usage — Get current user's AI usage telemetry
export const getMyAiUsage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const [totalCalls, tokenSum] = await Promise.all([
      prisma.geminiUsage.count({ where: { userId } }),
      prisma.geminiUsage.aggregate({
        where: { userId },
        _sum: { inputTokens: true, outputTokens: true },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalCalls,
        inputTokens: tokenSum._sum.inputTokens ?? 0,
        outputTokens: tokenSum._sum.outputTokens ?? 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/gemini/live/start — Start voice session
export const startVoiceSession = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const sessionData = await startLiveSession(userId);

    res.status(201).json({
      success: true,
      data: sessionData,
    });
  } catch (err) {
    next(err);
  }
};

export const createLiveVoiceToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
      });
      return;
    }

    const tokenData = await createLiveToken();

    res.status(200).json({
      success: true,
      data: tokenData,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/gemini/live/end/:id — Conclude voice session
export const endVoiceSession = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const sessionId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const endedData = await endLiveSession(sessionId, userId);

    res.json({
      success: true,
      data: endedData,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/gemini/live/sessions — Get voice sessions
export const getMyVoiceSessions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const sessions = await prisma.geminiLiveSession.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      take: 10,
    });

    res.json({
      success: true,
      data: sessions,
    });
  } catch (err) {
    next(err);
  }
};
