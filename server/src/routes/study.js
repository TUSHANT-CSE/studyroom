import { Router } from 'express';
import { loadUser, protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getStudyHistory, getStudyStats } from '../controllers/study.js';

const router = Router();
router.use(protect, loadUser);
router.get('/history', asyncHandler(getStudyHistory));
router.get('/stats', asyncHandler(getStudyStats));

export default router;
