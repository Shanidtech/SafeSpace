import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { cancelJourney, confirmArrival, createJourney, getActiveJourney, listJourneys, updateJourneyLocation } from '../controllers/journeyController';

const router = Router();
router.use(authMiddleware);
router.post('/', createJourney);
router.get('/', listJourneys);
router.get('/active', getActiveJourney);
router.patch('/:id/location', updateJourneyLocation);
router.post('/:id/arrive', confirmArrival);
router.post('/:id/cancel', cancelJourney);
export default router;
