import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { upload } from '../middleware/upload';
import {
  createIncident,
  getMyIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  uploadEvidence,
  deleteEvidence,
  downloadEvidence,
} from '../controllers/incidentController';

const router = Router();

// GET /api/incidents — List current user's incidents
router.get('/', authMiddleware, getMyIncidents);

// POST /api/incidents — Create new incident report
router.post('/', authMiddleware, createIncident);

// GET /api/incidents/:id — Get single incident with evidence
router.get('/:id', authMiddleware, getIncidentById);

// PUT /api/incidents/:id — Update incident
router.put('/:id', authMiddleware, updateIncident);

// DELETE /api/incidents/:id — Delete incident
router.delete('/:id', authMiddleware, deleteIncident);

// POST /api/incidents/:id/evidence — Upload evidence file
router.post('/:id/evidence', authMiddleware, upload.single('file'), uploadEvidence);

// Legacy server-side evidence is never public; access requires authenticated ownership.
router.get('/:id/evidence/:evidenceId/download', authMiddleware, downloadEvidence);

// DELETE /api/incidents/:id/evidence/:evidenceId — Delete evidence file
router.delete('/:id/evidence/:evidenceId', authMiddleware, deleteEvidence);

export default router;
