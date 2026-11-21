import { prisma } from '../lib/prisma';
import { config } from '../config';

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
    model: 'gemini-3.8-flash',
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
