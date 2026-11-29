import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import {
  addSocket,
  emitToRoom,
  getOnlineUserIds,
  getRoomsForUser,
  removeSocket,
  removeSocketFromRoom,
  setIo
} from './registry.js';
import {
  createFocusSessionForUser,
  finalizeRoomTimer,
  finalizeUserFocusSession
} from '../controllers/study.js';

const roomIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid room ID');
const joinSchema = z.object({ roomId: roomIdSchema }).strict();
const presenceSchema = z.object({
  subject: z.string().trim().max(60, 'Subject cannot exceed 60 characters')
}).strict();
const messageSchema = z.object({
  roomId: roomIdSchema,
  text: z.string().trim().min(1, 'Message cannot be empty').max(500, 'Message cannot exceed 500 characters'),
  clientId: z.string().trim().min(1).max(100)
}).strict();
const typingSchema = z.object({
  roomId: roomIdSchema,
  isTyping: z.boolean()
}).strict();

function parse(schema, payload) {
  const result = schema.safeParse(payload);
  if (!result.success) throw new ApiError(400, result.error.issues[0]?.message || 'Invalid socket payload');
  return result.data;
}

async function membershipRoom(roomId, userId) {
  if (!mongoose.isObjectIdOrHexString(roomId)) throw new ApiError(400, 'Invalid room ID');
  const room = await Room.findById(roomId);
  if (!room) throw new ApiError(404, 'Room not found');
  if (!room.members.some((memberId) => String(memberId) === String(userId))) {
    throw new ApiError(403, 'You must join this room first');
  }
  return room;
}

async function presencePayload(roomId) {
  const userIds = getOnlineUserIds(roomId);
  const users = userIds.length > 0
    ? await User.find({ _id: { $in: userIds } }).select('name color currentSubject').lean()
    : [];
  return { roomId: String(roomId), onlineCount: users.length, onlineMembers: users };
}

async function broadcastPresence(roomId) {
  emitToRoom(roomId, 'room:presence', await presencePayload(roomId));
}

function acknowledge(socket, callback, payload) {
  if (typeof callback === 'function') callback(payload);
}

function registerHandler(socket, event, handler) {
  socket.on(event, (payload, callback) => {
    Promise.resolve(handler(payload, callback)).catch((error) => {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const message = statusCode === 500 ? 'Internal server error' : error.message;
      if (statusCode === 500) console.error('Socket event failed:', event, error.message || 'Unknown error');
      socket.emit('room:error', { event, message });
      acknowledge(socket, callback, { success: false, message });
    });
  });
}

export function initializeSockets(httpServer, options = {}) {
  const io = new Server(httpServer, {
    cors: options.cors,
    maxHttpBufferSize: 32 * 1024,
    transports: ['websocket', 'polling']
  });
  setIo(io);

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== 'string' || !token) throw new ApiError(401, 'Authentication required');
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user) throw new ApiError(401, 'User no longer exists');
      socket.data.userId = String(user._id);
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    registerHandler(socket, 'room:join', async (payload, callback) => {
      const { roomId } = parse(joinSchema, payload);
      await membershipRoom(roomId, socket.data.userId);
      await finalizeRoomTimer(roomId);
      const freshRoom = await Room.findById(roomId);
      const user = await User.findById(socket.data.userId);
      socket.join(roomId);
      addSocket(roomId, socket.data.userId, socket.id, socket);
      if (freshRoom.timer.active && freshRoom.timer.mode === 'focus') {
        await createFocusSessionForUser(freshRoom, user);
      }
      await broadcastPresence(roomId);
      emitToRoom(roomId, 'timer:update', { roomId, timer: freshRoom.timer });
      acknowledge(socket, callback, { success: true, data: await presencePayload(roomId) });
    });

    registerHandler(socket, 'room:leave', async (payload, callback) => {
      const { roomId } = parse(joinSchema, payload);
      socket.leave(roomId);
      const departed = removeSocketFromRoom(roomId, socket.id);
      if (departed?.lastForUser) await finalizeUserFocusSession(departed.userId, roomId);
      await broadcastPresence(roomId);
      acknowledge(socket, callback, { success: true });
    });

    registerHandler(socket, 'presence:update', async (payload, callback) => {
      const { subject } = parse(presenceSchema, payload);
      const user = await User.findByIdAndUpdate(
        socket.data.userId,
        { $set: { currentSubject: subject } },
        { new: true, runValidators: true }
      );
      if (!user) throw new ApiError(401, 'User no longer exists');
      socket.data.user.currentSubject = subject;
      for (const roomId of getRoomsForUser(socket.data.userId)) {
        emitToRoom(roomId, 'presence:update', { roomId, userId: socket.data.userId, subject });
      }
      acknowledge(socket, callback, { success: true });
    });

    registerHandler(socket, 'chat:message', async (payload, callback) => {
      const { roomId, text, clientId } = parse(messageSchema, payload);
      await membershipRoom(roomId, socket.data.userId);
      const existing = await Message.findOne({ room: roomId, clientId });
      if (existing) {
        socket.emit('chat:message', existing);
        acknowledge(socket, callback, { success: true, data: existing, duplicate: true });
        return;
      }
      let message;
      try {
        message = await Message.create({
          room: roomId,
          user: socket.data.userId,
          senderName: socket.data.user.name,
          senderColor: socket.data.user.color,
          text,
          clientId
        });
      } catch (error) {
        if (error.code !== 11000 || !error.keyPattern?.clientId) throw error;
        message = await Message.findOne({ room: roomId, clientId });
        socket.emit('chat:message', message);
        acknowledge(socket, callback, { success: true, data: message, duplicate: true });
        return;
      }
      emitToRoom(roomId, 'chat:message', message);
      acknowledge(socket, callback, { success: true, data: message });
    });

    registerHandler(socket, 'chat:typing', async (payload, callback) => {
      const { roomId, isTyping } = parse(typingSchema, payload);
      await membershipRoom(roomId, socket.data.userId);
      emitToRoom(roomId, 'chat:typing', {
        roomId,
        userId: socket.data.userId,
        name: socket.data.user.name,
        isTyping
      });
      acknowledge(socket, callback, { success: true });
    });

    socket.on('disconnect', () => {
      const departures = removeSocket(socket.id);
      Promise.all(departures.filter((departure) => departure.lastForUser).map(async (departure) => {
        try {
          await finalizeUserFocusSession(departure.userId, departure.roomId);
          await broadcastPresence(departure.roomId);
        } catch (error) {
          console.error('Disconnect cleanup failed:', error.message || 'Unknown error');
        }
      })).catch((error) => {
        console.error('Disconnect cleanup failed:', error.message || 'Unknown error');
      });
    });
  });

  return io;
}
