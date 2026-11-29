import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { ApiError } from '../utils/ApiError.js';

export async function loadRoom(req, res, next) {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw new ApiError(400, 'Invalid room ID');
    }
    const room = await Room.findById(req.params.id);
    if (!room) throw new ApiError(404, 'Room not found');
    req.room = room;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRoomMembership(req, res, next) {
  const userId = String(req.user._id);
  if (!req.room.members.some((memberId) => String(memberId) === userId)) {
    throw new ApiError(403, 'You must join this room first');
  }
  next();
}

export function requireRoomMembershipOrPublicPreview(req, res, next) {
  const userId = String(req.user._id);
  const isMember = req.room.members.some((memberId) => String(memberId) === userId);
  if (!isMember && !req.room.isPublic) throw new ApiError(403, 'You must join this room first');
  next();
}

export function requireRoomHost(req, res, next) {
  if (String(req.room.host) !== String(req.user._id)) {
    throw new ApiError(403, 'Only the room host can perform this action');
  }
  next();
}
