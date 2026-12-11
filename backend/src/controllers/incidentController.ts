import { Response, NextFunction } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

// POST /api/incidents — Create a new private incident documentation record
export const createIncident = async (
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

    const { title, description, category, incidentDate } = req.body;

    if (!title || !category) {
      res.status(400).json({ success: false, error: 'Title and category are required' });
      return;
    }

    const dateVal = incidentDate ? new Date(incidentDate) : new Date();

    const incident = await prisma.incidentRecord.create({
      data: {
        userId,
        title: title.trim(),
        description: description ? description.trim() : null,
        category: category.trim().toLowerCase(),
        incidentDate: isNaN(dateVal.getTime()) ? new Date() : dateVal,
      },
    });

    res.status(201).json({
      success: true,
      data: incident,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents — Get authenticated user's incidents
export const getMyIncidents = async (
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

    const incidents = await prisma.incidentRecord.findMany({
      where: { userId },
      orderBy: { incidentDate: 'desc' },
      include: {
        evidence: {
          select: {
            id: true,
            fileName: true,
            fileType: true,
            fileSize: true,
            uploadedAt: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: incidents,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/:id — Get details of a single incident (User ownership enforced)
export const getIncidentById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const incident = await prisma.incidentRecord.findUnique({
      where: { id: incidentId },
      include: {
        evidence: true,
      },
    });

    if (!incident || incident.userId !== userId) {
      res.status(404).json({ success: false, error: 'Incident not found' });
      return;
    }

    res.json({
      success: true,
      data: incident,
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/incidents/:id — Update incident
export const updateIncident = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const existing = await prisma.incidentRecord.findUnique({
      where: { id: incidentId },
    });

    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: 'Incident not found' });
      return;
    }

    const { title, description, category, incidentDate } = req.body;

    const updated = await prisma.incidentRecord.update({
      where: { id: incidentId },
      data: {
        title: typeof title === 'string' ? title.trim() : existing.title,
        description: typeof description !== 'undefined' ? (description ? description.trim() : null) : existing.description,
        category: typeof category === 'string' ? category.trim().toLowerCase() : existing.category,
        incidentDate: incidentDate ? new Date(incidentDate) : existing.incidentDate,
      },
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/incidents/:id — Delete incident and its evidence metadata
export const deleteIncident = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const existing = await prisma.incidentRecord.findUnique({
      where: { id: incidentId },
    });

    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: 'Incident not found' });
      return;
    }

    const evidence = await prisma.incidentEvidence.findMany({
      where: { incidentId },
      select: { filePath: true },
    });

    await prisma.incidentRecord.delete({
      where: { id: incidentId },
    });

    await Promise.all(
      evidence.map(async ({ filePath }) => {
        try {
          await fs.unlink(filePath);
        } catch (error: any) {
          if (error?.code !== 'ENOENT') console.warn('[Evidence cleanup warning]', error);
        }
      })
    );

    res.json({
      success: true,
      data: { message: 'Incident record and evidence purged successfully' },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/incidents/:id/evidence — Upload file evidence
export const uploadEvidence = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const existing = await prisma.incidentRecord.findUnique({
      where: { id: incidentId },
    });

    if (!existing || existing.userId !== userId) {
      res.status(404).json({ success: false, error: 'Incident not found' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ success: false, error: 'No evidence file provided' });
      return;
    }

    const evidence = await prisma.incidentEvidence.create({
      data: {
        incidentId,
        fileName: file.originalname,
        fileType: file.mimetype,
        filePath: file.path,
        fileSize: file.size,
      },
    });

    res.status(201).json({
      success: true,
      data: evidence,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/incidents/:id/evidence/:evidenceId — Remove single evidence item
export const deleteEvidence = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;
    const evidenceId = req.params.evidenceId as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const existingIncident = await prisma.incidentRecord.findUnique({
      where: { id: incidentId },
    });

    if (!existingIncident || existingIncident.userId !== userId) {
      res.status(404).json({ success: false, error: 'Incident not found' });
      return;
    }

    const existingEvidence = await prisma.incidentEvidence.findUnique({
      where: { id: evidenceId },
    });

    if (!existingEvidence || existingEvidence.incidentId !== incidentId) {
      res.status(404).json({ success: false, error: 'Evidence record not found' });
      return;
    }

    await prisma.incidentEvidence.delete({
      where: { id: evidenceId },
    });

    try {
      await fs.unlink(existingEvidence.filePath);
    } catch (error: any) {
      if (error?.code !== 'ENOENT') console.warn('[Evidence cleanup warning]', error);
    }

    res.json({
      success: true,
      data: { message: 'Evidence file removed successfully' },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/:id/evidence/:evidenceId/download — Authenticated legacy evidence access
export const downloadEvidence = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.userId;
    const incidentId = req.params.id as string;
    const evidenceId = req.params.evidenceId as string;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const evidence = await prisma.incidentEvidence.findFirst({
      where: {
        id: evidenceId,
        incidentId,
        incident: { userId },
      },
      include: { incident: { select: { userId: true } } },
    });

    if (!evidence || evidence.incident.userId !== userId) {
      res.status(404).json({ success: false, error: 'Evidence not found' });
      return;
    }

    const resolvedPath = path.resolve(evidence.filePath);
    const configuredRoot = path.resolve(process.env.UPLOAD_DIR || './uploads');
    if (resolvedPath !== configuredRoot && !resolvedPath.startsWith(`${configuredRoot}${path.sep}`)) {
      res.status(400).json({ success: false, error: 'Invalid evidence path' });
      return;
    }

    res.download(resolvedPath, evidence.fileName, (error) => {
      if (error && !res.headersSent) next(error);
    });
  } catch (err) {
    next(err);
  }
};
