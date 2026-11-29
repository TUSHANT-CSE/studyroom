let io = null;
const rooms = new Map();
const socketRooms = new Map();
const socketInstances = new Map();
const timerJobs = new Map();

export function setIo(server) {
  io = server;
}

export function getIo() {
  return io;
}

export function addSocket(roomId, userId, socketId, socketInstance = null) {
  const normalizedRoomId = String(roomId);
  const normalizedUserId = String(userId);
  if (!rooms.has(normalizedRoomId)) rooms.set(normalizedRoomId, new Map());
  const roomUsers = rooms.get(normalizedRoomId);
  if (!roomUsers.has(normalizedUserId)) roomUsers.set(normalizedUserId, new Set());
  roomUsers.get(normalizedUserId).add(socketId);
  if (!socketRooms.has(socketId)) socketRooms.set(socketId, new Set());
  socketRooms.get(socketId).add(normalizedRoomId);
  if (socketInstance) socketInstances.set(socketId, socketInstance);
}

export function removeSocketFromRoom(roomId, socketId) {
  const normalizedRoomId = String(roomId);
  const roomUsers = rooms.get(normalizedRoomId);
  if (!roomUsers) return null;
  let result = null;
  for (const [userId, socketIds] of roomUsers) {
    if (!socketIds.delete(socketId)) continue;
    const lastForUser = socketIds.size === 0;
    if (lastForUser) roomUsers.delete(userId);
    result = { roomId: normalizedRoomId, userId, lastForUser };
    break;
  }
  if (roomUsers.size === 0) rooms.delete(normalizedRoomId);
  const joinedRooms = socketRooms.get(socketId);
  joinedRooms?.delete(normalizedRoomId);
  if (joinedRooms?.size === 0) {
    socketRooms.delete(socketId);
    socketInstances.delete(socketId);
  }
  return result;
}

export function detachUserFromRoom(roomId, userId) {
  const normalizedRoomId = String(roomId);
  const normalizedUserId = String(userId);
  const socketIds = [...(rooms.get(normalizedRoomId)?.get(normalizedUserId) || [])];
  for (const socketId of socketIds) {
    socketInstances.get(socketId)?.leave(normalizedRoomId);
    removeSocketFromRoom(normalizedRoomId, socketId);
  }
  return { removedSockets: socketIds.length, lastForUser: socketIds.length > 0 };
}

export function removeSocket(socketId) {
  const departed = [];
  const joinedRooms = socketRooms.get(socketId) || new Set();
  for (const roomId of joinedRooms) {
    const roomUsers = rooms.get(roomId);
    if (!roomUsers) continue;
    for (const [userId, socketIds] of roomUsers) {
      if (!socketIds.delete(socketId)) continue;
      if (socketIds.size === 0) {
        roomUsers.delete(userId);
        departed.push({ roomId, userId, lastForUser: true });
      } else {
        departed.push({ roomId, userId, lastForUser: false });
      }
      break;
    }
    if (roomUsers.size === 0) rooms.delete(roomId);
  }
  socketRooms.delete(socketId);
  socketInstances.delete(socketId);
  return departed;
}

export function getOnlineUserIds(roomId) {
  return [...(rooms.get(String(roomId))?.keys() || [])];
}

export function getOnlineCount(roomId) {
  return getOnlineUserIds(roomId).length;
}

export function getRoomsForSocket(socketId) {
  return [...(socketRooms.get(socketId) || [])];
}

export function getRoomsForUser(userId) {
  const normalizedUserId = String(userId);
  const result = [];
  for (const [roomId, users] of rooms) {
    if (users.has(normalizedUserId)) result.push(roomId);
  }
  return result;
}

export function emitToRoom(roomId, event, payload) {
  io?.to(String(roomId)).emit(event, payload);
}

export function scheduleRoomFinalization(roomId, endsAt, callback) {
  const normalizedRoomId = String(roomId);
  const expectedTime = new Date(endsAt).getTime();
  const existing = timerJobs.get(normalizedRoomId);
  if (existing && existing.endsAt === expectedTime) return false;
  if (existing) clearTimeout(existing.timeout);
  const timeout = setTimeout(() => {
    timerJobs.delete(normalizedRoomId);
    Promise.resolve()
      .then(() => callback(new Date(expectedTime)))
      .catch((error) => {
        console.error('Timer finalization failed:', error.name || 'Error', error.message || 'Unknown error');
      });
  }, Math.max(0, expectedTime - Date.now() + 25));
  timeout.unref?.();
  timerJobs.set(normalizedRoomId, { endsAt: expectedTime, timeout });
  return true;
}

export function clearRoomFinalization(roomId) {
  const existing = timerJobs.get(String(roomId));
  if (!existing) return false;
  clearTimeout(existing.timeout);
  timerJobs.delete(String(roomId));
  return true;
}

export function clearRegistry() {
  for (const job of timerJobs.values()) clearTimeout(job.timeout);
  timerJobs.clear();
  rooms.clear();
  socketRooms.clear();
  socketInstances.clear();
  io = null;
}
