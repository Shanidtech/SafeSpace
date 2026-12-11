import { NextFunction, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { validateCoordinates } from '../services/journeyService';

const journeySelect = {
  id: true, originName: true, originLatitude: true, originLongitude: true,
  destinationName: true, destinationLatitude: true, destinationLongitude: true,
  expectedArrivalAt: true, status: true, lastKnownLatitude: true,
  lastKnownLongitude: true, lastLocationUpdatedAt: true, arrivalConfirmedAt: true,
  overdueAt: true, completedAt: true, trustedContactId: true, createdAt: true, updatedAt: true,
  trustedContact: { select: { name: true } },
  notifications: { orderBy: { createdAt: 'desc' as const }, take: 10 },
};

function userId(req: AuthRequest): string | null { return req.userId || null; }
function timestamp(value: unknown): Date | null { const date = new Date(String(value)); return Number.isFinite(date.getTime()) ? date : null; }

export async function createJourney(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const ownerId = userId(req); const body = req.body || {};
    const expectedArrivalAt = timestamp(body.expectedArrivalAt);
    if (!ownerId || typeof body.destinationName !== 'string' || !body.destinationName.trim() || !expectedArrivalAt || expectedArrivalAt <= new Date()) { res.status(400).json({ success: false, error: 'Destination and a future expected arrival timestamp are required' }); return; }
    if (body.destinationLatitude != null || body.destinationLongitude != null) { if (!validateCoordinates(body.destinationLatitude, body.destinationLongitude)) { res.status(400).json({ success: false, error: 'Invalid destination coordinates' }); return; } }
    if (body.originLatitude != null || body.originLongitude != null) { if (!validateCoordinates(body.originLatitude, body.originLongitude)) { res.status(400).json({ success: false, error: 'Invalid origin coordinates' }); return; } }
    const contact = await prisma.trustedContact.findFirst({ where: { id: String(body.trustedContactId || ''), userId: ownerId }, select: { id: true } });
    if (!contact) { res.status(400).json({ success: false, error: 'Trusted contact does not belong to this account' }); return; }
    const journey = await prisma.journey.create({ data: { userId: ownerId, trustedContactId: contact.id, originName: typeof body.originName === 'string' ? body.originName.trim() : null, originLatitude: body.originLatitude ?? null, originLongitude: body.originLongitude ?? null, destinationName: body.destinationName.trim(), destinationLatitude: body.destinationLatitude ?? null, destinationLongitude: body.destinationLongitude ?? null, expectedArrivalAt, status: 'ACTIVE' }, select: journeySelect });
    res.status(201).json({ success: true, data: journey });
  } catch (error) { next(error); }
}

export async function listJourneys(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try { const ownerId = userId(req); if (!ownerId) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; } const journeys = await prisma.journey.findMany({ where: { userId: ownerId }, orderBy: { createdAt: 'desc' }, select: journeySelect }); res.json({ success: true, data: journeys }); } catch (error) { next(error); }
}

export async function getActiveJourney(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try { const ownerId = userId(req); if (!ownerId) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; } const journey = await prisma.journey.findFirst({ where: { userId: ownerId, status: { in: ['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED'] } }, orderBy: { createdAt: 'desc' }, select: journeySelect }); res.json({ success: true, data: journey }); } catch (error) { next(error); }
}

export async function updateJourneyLocation(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try { const ownerId = userId(req); const latitude = Number(req.body?.latitude); const longitude = Number(req.body?.longitude); if (!ownerId || !validateCoordinates(latitude, longitude)) { res.status(400).json({ success: false, error: 'Valid latitude and longitude are required' }); return; } const journey = await prisma.journey.updateMany({ where: { id: String(req.params.id), userId: ownerId, status: { in: ['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED'] } }, data: { lastKnownLatitude: latitude, lastKnownLongitude: longitude, lastLocationUpdatedAt: new Date() } }); if (!journey.count) { res.status(404).json({ success: false, error: 'Active journey not found' }); return; } res.json({ success: true, data: { updated: true, recordedAt: new Date().toISOString() } }); } catch (error) { next(error); }
}

export async function confirmArrival(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try { const ownerId = userId(req); if (!ownerId) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; } const result = await prisma.journey.updateMany({ where: { id: String(req.params.id), userId: ownerId, status: { in: ['ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED'] } }, data: { status: 'ARRIVED', arrivalConfirmedAt: new Date(), completedAt: new Date() } }); if (!result.count) { res.status(404).json({ success: false, error: 'Journey is not active or does not belong to this account' }); return; } const journey = await prisma.journey.findUnique({ where: { id: String(req.params.id) }, select: journeySelect }); res.json({ success: true, data: journey }); } catch (error) { next(error); }
}

export async function cancelJourney(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try { const ownerId = userId(req); if (!ownerId) { res.status(401).json({ success: false, error: 'Unauthorized' }); return; } const result = await prisma.journey.updateMany({ where: { id: String(req.params.id), userId: ownerId, status: { in: ['CREATED', 'ACTIVE', 'WARNING', 'OVERDUE', 'ESCALATED'] } }, data: { status: 'CANCELLED', completedAt: new Date() } }); if (!result.count) { res.status(404).json({ success: false, error: 'Journey is not active or does not belong to this account' }); return; } res.json({ success: true, data: { cancelled: true } }); } catch (error) { next(error); }
}
