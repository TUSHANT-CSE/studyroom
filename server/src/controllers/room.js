import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { User } from '../models/User.js';
import { StudySession } from '../models/StudySession.js';
import { ApiError } from '../utils/ApiError.js';
import { generateRoomCode, normalizeRoomCode } from '../utils/roomCode.js';
import { weekInfo } from '../utils/date.js';
import { detachUserFromRoom, emitToRoom, getOnlineUserIds } from '../sockets/registry.js';
import { finalizeUserFocusSession } from './study.js';

const userFields = 'name projectId color currentSubject';

async function onlineMembers(roomId) {
  const userIds = getOnlineUserIds(roomId);
  if (userIds.length === 0) return [];
  return User.find({ _id: { $in: userIds } })
    .select('name color currentSubject')
    .lean();
}

export async function listRooms(req, res) {
  const rooms = await Room.find({ $or: [{ isPublic: true }, { members: req.user._id }] })
    .populate('host', userFields)
    .populate('members', userFields)
    .sort({ updatedAt: -1 });
  const data = rooms.map((room) => ({
    ...room.toJSON(),
    onlineCount: getOnlineUserIds(room._id).length
  }));
  res.json({ success: true, data });
}

export async function createRoom(req, res) {
  let room = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = generateRoomCode();
    try {
      room = await Room.create({
        name: req.body.name,
        description: req.body.description || '',
        isPublic: req.body.isPublic || false,
        focusMinutes: req.body.focusMinutes,
        breakMinutes: req.body.breakMinutes,
        code,
        host: req.user._id,
        members: [req.user._id]
      });
      break;
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.code) throw error;
    }
  }
  if (!room) throw new ApiError(503, 'Could not allocate a unique room code');
  if (req.user.role !== 'host') {
    req.user.role = 'host';
    await req.user.save();
  }
  await room.populate([
    { path: 'host', select: userFields },
    { path: 'members', select: userFields }
  ]);
  res.status(201).json({
    success: true,
    data: { ...room.toJSON(), onlineCount: getOnlineUserIds(room._id).length }
  });
}

export async function joinRoom(req, res) {
  const code = normalizeRoomCode(req.body.code);
  const room = await Room.findOne({ code });
  if (!room) throw new ApiError(404, 'Room not found');
  const userId = String(req.user._id);
  if (!room.members.some((memberId) => String(memberId) === userId)) {
    room.members.push(req.user._id);
    await room.save();
  }
  await room.populate([
    { path: 'host', select: userFields },
    { path: 'members', select: userFields }
  ]);
  res.json({ success: true, data: room.toJSON() });
}

export async function getRoom(req, res) {
  await req.room.populate([
    { path: 'host', select: userFields },
    { path: 'members', select: userFields }
  ]);
  const membersOnline = await onlineMembers(req.room._id);
  res.json({
    success: true,
    data: {
      ...req.room.toJSON(),
      onlineCount: membersOnline.length,
      onlineMembers: membersOnline
    }
  });
}

export async function leaveRoom(req, res) {
  if (String(req.room.host) === String(req.user._id)) {
    throw new ApiError(403, 'The room host cannot leave while owning this room');
  }
  req.room.members = req.room.members.filter((memberId) => String(memberId) !== String(req.user._id));
  await req.room.save();
  await finalizeUserFocusSession(req.user._id, req.room._id);
  detachUserFromRoom(req.room._id, req.user._id);
  const membersOnline = await onlineMembers(req.room._id);
  emitToRoom(req.room._id, 'room:presence', {
    roomId: String(req.room._id),
    onlineCount: membersOnline.length,
    onlineMembers: membersOnline
  });
  res.json({ success: true, data: { message: 'You left the room' } });
}

export async function getLeaderboard(req, res) {
  const { weekStart, weekEnd } = weekInfo(new Date());
  const leaderboard = await StudySession.aggregate([
    {
      $match: {
        room: new mongoose.Types.ObjectId(req.room._id),
        status: { $in: ['completed', 'stopped'] },
        durationMinutes: { $gt: 0 },
        startedAt: { $gte: weekStart, $lt: weekEnd }
      }
    },
    {
      $group: {
        _id: '$user',
        minutes: { $sum: '$durationMinutes' },
        sessions: { $sum: 1 }
      }
    },
    { $sort: { minutes: -1, sessions: -1, _id: 1 } },
    {
      $lookup: {
        from: User.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        name: '$user.name',
        color: '$user.color',
        minutes: 1,
        sessions: 1
      }
    }
  ]);
  res.json({ success: true, data: leaderboard });
}

export { startRoomTimer as startTimer, stopRoomTimer as stopTimer } from './study.js';
