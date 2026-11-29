import { Router } from 'express';
import { loadUser, protect } from '../middleware/auth.js';
import { loadRoom, requireRoomMembership } from '../middleware/rbac.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRoomMessages } from '../controllers/chat.js';

const router = Router();
router.get('/rooms/:id/messages', protect, loadUser, loadRoom, requireRoomMembership, asyncHandler(getRoomMessages));

export default router;
