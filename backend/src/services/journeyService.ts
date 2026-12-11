import { prisma } from '../lib/prisma';

const OVERDUE_SWEEP_MS = 15_000;

function validCoordinate(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export function validateCoordinates(latitude: unknown, longitude: unknown): boolean {
  return validCoordinate(latitude, -90, 90) && validCoordinate(longitude, -180, 180);
}

function overdueMessage(journey: { destinationName: string; expectedArrivalAt: Date; overdueAt?: Date | null; lastKnownLatitude?: number | null; lastKnownLongitude?: number | null; lastLocationUpdatedAt?: Date | null }, userName: string): string {
  const location = validateCoordinates(journey.lastKnownLatitude, journey.lastKnownLongitude)
    ? ` Last known location: https://www.google.com/maps?q=${journey.lastKnownLatitude},${journey.lastKnownLongitude} (updated ${journey.lastLocationUpdatedAt?.toISOString() || 'unknown'}).`
    : ' Last known location is unavailable.';
  return `SafeSpace Journey Alert: The expected arrival time has passed, and arrival has not been confirmed. User: ${userName}. Destination: ${journey.destinationName}. Expected arrival: ${journey.expectedArrivalAt.toISOString()}. Overdue at: ${(journey.overdueAt || new Date()).toISOString()}.${location}`;
}

export async function createOverdueEvent(journeyId: string): Promise<void> {
  const journey = await prisma.journey.findUnique({ where: { id: journeyId }, include: { user: { select: { name: true } } } });
  if (!journey || journey.status !== 'OVERDUE') return;
  const idempotencyKey = `${journey.id}:INITIAL_OVERDUE`;
  await prisma.journeyNotification.upsert({
    where: { idempotencyKey },
    update: {},
    create: {
      journeyId: journey.id,
      kind: 'INITIAL_OVERDUE',
      idempotencyKey,
      status: 'PENDING',
      message: overdueMessage(journey, journey.user.name),
      error: 'SMS provider is not configured; notification is prepared and pending provider integration.',
    },
  });
}

export async function sweepOverdueJourneys(): Promise<number> {
  const candidates = await prisma.journey.findMany({
    where: { status: 'ACTIVE', expectedArrivalAt: { lte: new Date() } },
    select: { id: true },
  });
  let transitioned = 0;
  for (const candidate of candidates) {
    const result = await prisma.journey.updateMany({
      where: { id: candidate.id, status: 'ACTIVE', expectedArrivalAt: { lte: new Date() }, arrivalConfirmedAt: null },
      data: { status: 'OVERDUE', overdueAt: new Date() },
    });
    if (result.count === 1) {
      transitioned += 1;
      await createOverdueEvent(candidate.id);
    }
  }
  return transitioned;
}

let sweepTimer: NodeJS.Timeout | null = null;
export function startJourneyOverdueScheduler(): void {
  if (sweepTimer) return;
  void sweepOverdueJourneys().catch((error) => console.error('[Journey Scheduler] Initial sweep failed', error));
  sweepTimer = setInterval(() => void sweepOverdueJourneys().catch((error) => console.error('[Journey Scheduler] Sweep failed', error)), OVERDUE_SWEEP_MS);
}

export function stopJourneyOverdueScheduler(): void {
  if (sweepTimer) clearInterval(sweepTimer);
  sweepTimer = null;
}
