import { Router } from 'express';
import { z } from 'zod';
import { loadUser, protect } from '../middleware/auth.js';
import { loadRoom, requireRoomHost, requireRoomMembership, requireRoomMembershipOrPublicPreview } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createRoom,
  getLeaderboard,
  getRoom,
  joinRoom,
  leaveRoom,
  listRooms,
  startTimer,
  stopTimer
} from '../controllers/room.js';

const createRoomSchema = z.object({
  name: z.string().trim().min(2, 'Room name must be at least 2 characters').max(80, 'Room name cannot exceed 80 characters'),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().optional(),
  focusMinutes: z.coerce.number().int().min(5).max(120).optional(),
  breakMinutes: z.coerce.number().int().min(5).max(60).optional()
}).strict();

const joinRoomSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'Room code must contain exactly 6 letters or digits')
}).strict();

const timerSchema = z.object({
  mode: z.enum(['focus', 'break']),
  minutes: z.coerce.number().int('Timer minutes must be an integer').min(5, 'Timer must last at least 5 minutes').max(120, 'Timer cannot exceed 120 minutes').optional()
}).strict();

const router = Router();
router.use(protect, loadUser);
router.get('/', asyncHandler(listRooms));
router.post('/', validate(createRoomSchema), asyncHandler(createRoom));
router.post('/join', validate(joinRoomSchema), asyncHandler(joinRoom));
router.get('/:id', loadRoom, requireRoomMembershipOrPublicPreview, asyncHandler(getRoom));
router.post('/:id/leave', loadRoom, requireRoomMembership, asyncHandler(leaveRoom));
router.get('/:id/leaderboard', loadRoom, requireRoomMembershipOrPublicPreview, asyncHandler(getLeaderboard));
router.post('/:id/timer/start', validate(timerSchema), loadRoom, requireRoomMembership, requireRoomHost, asyncHandler(startTimer));
router.post('/:id/timer/stop', loadRoom, requireRoomMembership, requireRoomHost, asyncHandler(stopTimer));

export default router;
