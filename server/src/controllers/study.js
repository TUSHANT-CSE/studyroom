import { Room } from '../models/Room.js';
import { StudySession } from '../models/StudySession.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateLongestStreak, calculateStreak, weekInfo } from '../utils/date.js';
import {
  clearRoomFinalization,
  emitToRoom,
  getOnlineUserIds,
  scheduleRoomFinalization
} from '../sockets/registry.js';

function elapsedMinutes(startedAt, endedAt, limit = 120) {
  const milliseconds = Math.max(0, new Date(endedAt).getTime() - new Date(startedAt).getTime());
  if (milliseconds === 0) return 0;
  return Math.max(1, Math.min(limit, Math.floor(milliseconds / 60000)));
}

function emitTimer(room) {
  emitToRoom(String(room._id), 'timer:update', {
    roomId: String(room._id),
    timer: room.timer
  });
}

export async function createFocusSessionForUser(room, user, now = new Date()) {
  if (!room.timer.active || room.timer.mode !== 'focus' || new Date(room.timer.endsAt).getTime() <= now.getTime()) {
    return null;
  }
  const existing = await StudySession.findOne({ user: user._id, room: room._id, status: 'active' });
  if (existing) return existing;
  const session = await StudySession.create({
    user: user._id,
    room: room._id,
    subject: user.currentSubject || 'General',
    startedAt: now
  });
  room.timer.sessionIds.push(session._id);
  await room.save();
  return session;
}

async function finalizeRoom(room, endedAt, status) {
  const sessions = await StudySession.find({ room: room._id, status: 'active' });
  if (sessions.length > 0) {
    await StudySession.bulkWrite(sessions.map((session) => ({
      updateOne: {
        filter: { _id: session._id, status: 'active' },
        update: {
          $set: {
            endedAt,
            durationMinutes: elapsedMinutes(session.startedAt, endedAt, room.timer.durationMinutes || 120),
            status
          }
        }
      }
    })));
  }
  room.timer.active = false;
  room.timer.mode = 'idle';
  room.timer.durationMinutes = 0;
  room.timer.endsAt = null;
  room.timer.startedAt = endedAt;
  room.timer.startedBy = null;
  room.timer.sessionIds = [];
  await room.save();
  clearRoomFinalization(room._id);
  emitTimer(room);
  return room;
}

export async function finalizeRoomTimer(roomId, expectedEndsAt = null) {
  const room = await Room.findById(roomId);
  if (!room || !room.timer.active) return null;
  if (expectedEndsAt && new Date(room.timer.endsAt).getTime() !== new Date(expectedEndsAt).getTime()) return null;
  const endsAt = new Date(room.timer.endsAt);
  if (endsAt.getTime() > Date.now()) return null;
  return finalizeRoom(room, endsAt, room.timer.mode === 'focus' ? 'completed' : 'stopped');
}

export async function startRoomTimer(req, res) {
  let room = req.room;
  if (room.timer.active) {
    if (new Date(room.timer.endsAt).getTime() <= Date.now()) {
      await finalizeRoomTimer(room._id);
      room = await Room.findById(room._id);
    } else {
      throw new ApiError(409, 'A room timer is already running');
    }
  }

  const mode = req.body.mode;
  const durationMinutes = req.body.minutes ?? (mode === 'focus' ? room.focusMinutes || 25 : room.breakMinutes || 5);
  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + durationMinutes * 60000);
  const onlineUserIds = getOnlineUserIds(room._id);
  const memberIds = new Set(room.members.map((memberId) => String(memberId)));
  const onlineUsers = mode === 'focus' && onlineUserIds.length > 0
    ? (await User.find({ _id: { $in: onlineUserIds } }).select('name currentSubject'))
      .filter((user) => memberIds.has(String(user._id)))
    : [];

  const sessions = onlineUsers.length > 0
    ? await StudySession.insertMany(onlineUsers.map((user) => ({
      user: user._id,
      room: room._id,
      subject: user.currentSubject || 'General',
      startedAt,
      status: 'active'
    })))
    : [];

  room.timer = {
    mode,
    active: true,
    durationMinutes,
    endsAt,
    startedAt,
    startedBy: req.user._id,
    sessionIds: sessions.map((session) => session._id)
  };

  try {
    await room.save();
  } catch (error) {
    if (sessions.length > 0) {
      await StudySession.deleteMany({ _id: { $in: sessions.map((session) => session._id) } });
    }
    throw error;
  }

  scheduleRoomFinalization(room._id, endsAt, finalizeRoomTimer);
  emitTimer(room);
  res.json({ success: true, data: { room: room.toJSON(), sessionsCreated: sessions.length } });
}

export async function stopRoomTimer(req, res) {
  const room = req.room;
  if (!room.timer.active) {
    emitTimer(room);
    return res.json({ success: true, data: { room: room.toJSON(), sessionsFinalized: 0 } });
  }
  const endedAt = new Date();
  const updated = await finalizeRoom(room, endedAt, 'stopped');
  const finalizedCount = await StudySession.countDocuments({
    room: room._id,
    endedAt,
    status: 'stopped'
  });
  res.json({ success: true, data: { room: updated.toJSON(), sessionsFinalized: finalizedCount } });
}

export async function finalizeUserFocusSession(userId, roomId) {
  const session = await StudySession.findOne({ user: userId, room: roomId, status: 'active' });
  if (!session) return null;
  const room = await Room.findById(roomId).select('timer.durationMinutes');
  const update = {
    endedAt: new Date(),
    durationMinutes: elapsedMinutes(session.startedAt, new Date(), room?.timer.durationMinutes || 120),
    status: 'stopped'
  };
  const updated = await StudySession.findOneAndUpdate(
    { _id: session._id, status: 'active' },
    { $set: update },
    { new: true }
  );
  return updated;
}

export async function getStudyHistory(req, res) {
  const sessions = await StudySession.find({ user: req.user._id })
    .sort({ startedAt: -1 })
    .limit(50)
    .populate({ path: 'room', select: 'name code' });
  res.json({ success: true, data: sessions });
}

export async function getStudyStats(req, res) {
  const now = new Date();
  const currentWeek = weekInfo(now);
  const countedStatuses = ['completed', 'stopped'];
  const dayExpression = {
    $dateToString: { format: '%Y-%m-%d', date: '$startedAt', timezone: env.appTimeZone }
  };
  const [allTimeResult, dailyResult, studyDates] = await Promise.all([
    StudySession.aggregate([
      { $match: { user: req.user._id, status: { $in: countedStatuses } } },
      {
        $group: {
          _id: null,
          minutes: { $sum: '$durationMinutes' },
          sessions: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          stopped: { $sum: { $cond: [{ $eq: ['$status', 'stopped'] }, 1, 0] } }
        }
      }
    ]),
    StudySession.aggregate([
      {
        $match: {
          user: req.user._id,
          status: { $in: countedStatuses },
          startedAt: { $gte: currentWeek.weekStart, $lt: currentWeek.weekEnd }
        }
      },
      {
        $group: {
          _id: dayExpression,
          minutes: { $sum: '$durationMinutes' },
          completedMinutes: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$durationMinutes', 0] } },
          stoppedMinutes: { $sum: { $cond: [{ $eq: ['$status', 'stopped'] }, '$durationMinutes', 0] } },
          sessions: { $sum: 1 },
          completedSessions: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          stoppedSessions: { $sum: { $cond: [{ $eq: ['$status', 'stopped'] }, 1, 0] } }
        }
      }
    ]),
    StudySession.aggregate([
      {
        $match: {
          user: req.user._id,
          status: { $in: countedStatuses },
          durationMinutes: { $gt: 0 }
        }
      },
      { $group: { _id: dayExpression } },
      { $sort: { _id: 1 } }
    ])
  ]);

  const dailyByKey = new Map(dailyResult.map((day) => [day._id, day]));
  const weeklyDays = currentWeek.days.map((key) => {
    const day = dailyByKey.get(key);
    return {
      date: key,
      minutes: day?.minutes || 0,
      completedMinutes: day?.completedMinutes || 0,
      stoppedMinutes: day?.stoppedMinutes || 0,
      sessions: day?.sessions || 0,
      completedSessions: day?.completedSessions || 0,
      stoppedSessions: day?.stoppedSessions || 0,
      isToday: key === currentWeek.todayKey
    };
  });
  const totals = allTimeResult[0] || { minutes: 0, sessions: 0, completed: 0, stopped: 0 };
  const dates = studyDates.map((entry) => entry._id);

  res.json({
    success: true,
    data: {
      weeklyMinutes: weeklyDays.reduce((sum, day) => sum + day.minutes, 0),
      allTimeMinutes: totals.minutes || 0,
      completedSessions: totals.completed || 0,
      stoppedSessions: totals.stopped || 0,
      totalSessions: totals.sessions || 0,
      weeklySessions: weeklyDays.reduce((sum, day) => sum + day.sessions, 0),
      weeklyCompletedSessions: weeklyDays.reduce((sum, day) => sum + day.completedSessions, 0),
      weeklyStoppedSessions: weeklyDays.reduce((sum, day) => sum + day.stoppedSessions, 0),
      averageSessionMinutes: totals.sessions ? Math.round((totals.minutes || 0) / totals.sessions) : 0,
      currentStreak: calculateStreak(dates, now),
      longestStreak: calculateLongestStreak(dates),
      weekStart: currentWeek.weekStart.toISOString(),
      weekEnd: currentWeek.weekEnd.toISOString(),
      weekStartKey: currentWeek.weekStartKey,
      weekLastDayKey: currentWeek.weekLastDayKey,
      timeZone: env.appTimeZone,
      weeklyDays
    }
  });
}

export async function resumeActiveRoomTimers() {
  const rooms = await Room.find({ 'timer.active': true });
  for (const room of rooms) {
    try {
      if (new Date(room.timer.endsAt).getTime() <= Date.now()) {
        await finalizeRoomTimer(room._id);
      } else {
        scheduleRoomFinalization(room._id, room.timer.endsAt, finalizeRoomTimer);
      }
    } catch (error) {
      console.error('Could not resume room timer:', String(room._id), error.message || 'Unknown error');
    }
  }
}
