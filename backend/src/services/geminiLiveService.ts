import { prisma } from '../lib/prisma';
import { config } from '../config';
import { GoogleGenAI, Modality } from '@google/genai';



const LIVE_MODEL = 'gemini-3.8-live';

const liveAi = new GoogleGenAI({
  apiKey: config.gemini.apiKey,
  httpOptions: {
    apiVersion: 'v1alpha',
  },
});

export async function createLiveToken(): Promise<{
  token: string;
  model: string;
  expiresAt: string;
}> {
  const now = Date.now();
  const expiresAt = new Date(now + 30 * 60 * 1000).toISOString();
  const newSessionExpiresAt = new Date(now + 60 * 1000).toISOString();

  const tokenResponse = await liveAi.authTokens.create({
    config: {
      httpOptions: {
        apiVersion: 'v1alpha',
      },
      uses: 1,
      expireTime: expiresAt,
      newSessionExpireTime: newSessionExpiresAt,
      liveConnectConstraints: {
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
        },
      },
    },
  });

  if (!tokenResponse.name) {
    throw new Error('Gemini did not return a Live authentication token.');
  }

  return {
    token: tokenResponse.name,
    model: LIVE_MODEL,
    expiresAt,
  };
}






/**
 * Initiates and logs an authorized Gemini Live Voice session
 */
export async function startLiveSession(userId: string): Promise<{
  sessionId: string;
  model: string;
  voicePersona: string;
  startedAt: string;
}> {
  const session = await prisma.geminiLiveSession.create({
    data: {
      userId,
      status: 'ACTIVE',
      startedAt: new Date(),
    },
  });

  return {
    sessionId: session.id,
    model: LIVE_MODEL,
    voicePersona: 'Aoede',
    startedAt: session.startedAt.toISOString(),
  };
}

/**
 * Concludes a Gemini Live Voice session and computes active listening duration
 */
export async function endLiveSession(sessionId: string, userId: string): Promise<{
  sessionId: string;
  durationSeconds: number;
  status: string;
}> {
  const session = await prisma.geminiLiveSession.findUnique({
    where: { id: sessionId },
  });

  if (!session || session.userId !== userId) {
    throw new Error('Live voice session not found or unauthorized');
  }

  const endedAt = new Date();
  const durationMs = endedAt.getTime() - session.startedAt.getTime();
  const durationSeconds = Math.max(1, Math.round(durationMs / 1000));

  const updated = await prisma.geminiLiveSession.update({
    where: { id: sessionId },
    data: {
      endedAt,
      durationSeconds,
      status: 'ENDED',
    },
  });

  return {
    sessionId: updated.id,
    durationSeconds,
    status: updated.status,
  };
}
