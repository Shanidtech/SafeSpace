import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { recalculateEmergencyClusters } from '../services/clusterService';
import {
  dispatchEmergencyAlert,
  dispatchEmergencyStatusUpdate,
} from '../services/notificationService';

import { io } from '../server';

// POST /api/emergency/alert — Trigger one-tap SOS
export const triggerSOS = async (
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

    const { latitude, longitude, locationName } = req.body;

    const lat = typeof latitude === 'number' ? latitude : null;
    const lon = typeof longitude === 'number' ? longitude : null;
    const locName = typeof locationName === 'string' ? locationName.trim() : null;

    // 1. Create EmergencyAlert
    const alert = await prisma.emergencyAlert.create({
      data: {
        userId,
        status: 'CREATED',
        latitude: lat,
        longitude: lon,
        locationName: locName,
        locations:
          lat !== null && lon !== null
            ? {
                create: {
                  latitude: lat,
                  longitude: lon,
                },
              }
            : undefined,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    // 2. Broadcast via Socket.io to Admin room
    try {
      io.to('admin').emit('emergency:alert', {
        id: alert.id,
        user: alert.user,
        status: alert.status,
        latitude: alert.latitude,
        longitude: alert.longitude,
        locationName: alert.locationName,
        createdAt: alert.createdAt,
      });
    } catch (sockErr) {
      console.warn('[Socket Broadcast Non-Fatal Warning]', sockErr);
    }

    // 3. Asynchronously recalculate clusters (1km / 4+ users)
    recalculateEmergencyClusters().catch((err) =>
      console.error('[Cluster Recalc Async Error]', err)
    );

    // 4. Asynchronously dispatch notifications to trusted contacts
    dispatchEmergencyAlert(alert.id, userId, locName, lat, lon).catch((err) =>
      console.error('[Notification Dispatch Async Error]', err)
    );

    res.status(201).json({
      success: true,
      data: {
        alertId: alert.id,
        status: alert.status,
        createdAt: alert.createdAt,
        message: 'Emergency SOS activated. Trusted contacts and responders are being notified.',
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/emergency/alert/:id/location — Update GPS location during active alert
export const updateAlertLocation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const alertId = req.params.id as string;
    const { latitude, longitude, locationName } = req.body;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      res.status(400).json({ success: false, error: 'Valid latitude and longitude required' });
      return;
    }

    // Verify alert ownership and active status
    const alert = await prisma.emergencyAlert.findUnique({
      where: { id: alertId },
    });

    if (!alert || alert.userId !== userId) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    if (alert.status === 'RESOLVED' || alert.status === 'CANCELLED') {
      res.status(400).json({ success: false, error: 'Cannot update location on an inactive alert' });
      return;
    }

    // Record breadcrumb location and update current alert location
    const [updatedAlert, newLocation] = await prisma.$transaction([
      prisma.emergencyAlert.update({
        where: { id: alertId },
        data: {
          latitude,
          longitude,
          locationName: locationName ? String(locationName).trim() : alert.locationName,
        },
      }),
      prisma.emergencyLocation.create({
        data: {
          alertId,
          latitude,
          longitude,
        },
      }),
    ]);

    // Broadcast location update
    try {
      io.to('admin').emit('emergency:location', {
        alertId,
        latitude,
        longitude,
        recordedAt: newLocation.recordedAt,
      });
    } catch {}

    // Recalculate clusters
    recalculateEmergencyClusters().catch(() => {});

    res.json({
      success: true,
      data: {
        alertId: updatedAlert.id,
        latitude: updatedAlert.latitude,
        longitude: updatedAlert.longitude,
        recordedAt: newLocation.recordedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/emergency/alert/:id/resolve — Mark alert as resolved
export const resolveAlert = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const alertId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const alert = await prisma.emergencyAlert.findUnique({
      where: { id: alertId },
    });

    if (!alert || alert.userId !== userId) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    const result = await prisma.emergencyAlert.updateMany({
      where: {
        id: alertId,
        userId,
        status: {
          in: ['CREATED', 'SENDING', 'DELIVERED', 'ACKNOWLEDGED'],
        },
      },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
      },
    });

    if (result.count === 0) {
      res.status(409).json({
        success: false,
        error: 'Alert is already inactive or resolved.',
      });
      return;
    }

    const resolved = await prisma.emergencyAlert.findUniqueOrThrow({
      where: { id: alertId },
    });

    // Notify trusted contacts
    dispatchEmergencyStatusUpdate(userId, alertId, 'RESOLVED')
      .catch((err) => console.error('[Resolved Notification Error]', err));

    // Broadcast resolution
    try {
      io.to('admin').emit('emergency:resolved', { alertId, status: 'RESOLVED' });
    } catch {}

    // Recalculate clusters
    recalculateEmergencyClusters().catch(() => {});

    res.json({
      success: true,
      data: {
        alertId: resolved.id,
        status: resolved.status,
        resolvedAt: resolved.resolvedAt,
        message: 'Emergency alert marked as resolved.',
      },
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/emergency/alert/:id — Cancel false alarm with safeguards
export const cancelAlert = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const alertId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const alert = await prisma.emergencyAlert.findUnique({
      where: { id: alertId },
    });

    if (!alert || alert.userId !== userId) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    const result = await prisma.emergencyAlert.updateMany({
      where: {
        id: alertId,
        userId,
        status: {
          in: ['CREATED', 'SENDING', 'DELIVERED', 'ACKNOWLEDGED'],
        },
      },
      data: {
        status: 'CANCELLED',
        resolvedAt: new Date(),
      },
    });

    if (result.count === 0) {
      res.status(409).json({
        success: false,
        error: 'Alert is already inactive or cancelled.',
      });
      return;
    }

    const cancelled = await prisma.emergencyAlert.findUniqueOrThrow({
      where: { id: alertId },
    });

    // Notify trusted contacts
    dispatchEmergencyStatusUpdate(userId, alertId, 'CANCELLED')
      .catch((err) => console.error('[Cancellation Notification Error]', err));

    // Recalculate clusters
    recalculateEmergencyClusters().catch(() => {});

    res.json({
      success: true,
      data: {
        alertId: cancelled.id,
        status: cancelled.status,
        message: 'Emergency SOS cancelled safely.',
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/emergency/active — Get user's current active SOS if any
export const getActiveAlert = async (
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

    const activeAlert = await prisma.emergencyAlert.findFirst({
      where: {
        userId,
        status: { in: ['CREATED', 'SENDING', 'DELIVERED', 'ACKNOWLEDGED'] },
      },
      include: {
        locations: {
          orderBy: { recordedAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: activeAlert,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/emergency/alerts — Get user's emergency history
export const getMyAlertHistory = async (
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

    const alerts = await prisma.emergencyAlert.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        _count: {
          select: { locations: true },
        },
      },
    });

    res.json({
      success: true,
      data: alerts,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/emergency/alert/:id — Get details of a specific alert
export const getAlertById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const alertId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const alert = await prisma.emergencyAlert.findUnique({
      where: { id: alertId },
      include: {
        locations: {
          orderBy: { recordedAt: 'desc' },
        },
      },
    });

    if (!alert || alert.userId !== userId) {
      res.status(404).json({ success: false, error: 'Alert not found' });
      return;
    }

    res.json({
      success: true,
      data: alert,
    });
  } catch (err) {
    next(err);
  }
};
