import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { io as socketClient } from 'socket.io-client';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_for_studyroom_only';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_studyroom_only';
process.env.BCRYPT_ROUNDS = '4';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.APP_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

let mongo;
let server;
let api;
let baseUrl;
let User;
let Room;
let StudySession;
let Message;
const sockets = [];

const hostCredentials = { name: 'Tushant Yadav', projectId: '2501730294', password: 'StudyRoom@2026' };
const memberCredentials = { name: 'Demo Learner', projectId: '2501730001', password: 'LearnEveryDay9' };
const outsiderCredentials = { name: 'Outside User', projectId: '2501730999', password: 'OutsidePass9' };

let host;
let member;
let outsider;
let privateRoom;

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('studyroom-test');
  const [{ User: UserModel }, { Room: RoomModel }, { StudySession: StudySessionModel }, { Message: MessageModel }] = await Promise.all([
    import('../src/models/User.js'),
    import('../src/models/Room.js'),
    import('../src/models/StudySession.js'),
    import('../src/models/Message.js')
  ]);
  User = UserModel;
  Room = RoomModel;
  StudySession = StudySessionModel;
  Message = MessageModel;
  const { startServer } = await import('../src/server.js');
  server = await startServer({ port: 0 });
  api = request(server.app);
  baseUrl = `http://127.0.0.1:${server.port}`;
});

after(async () => {
  for (const socket of sockets) socket.disconnect();
  if (server) await server.close();
  if (mongo) await mongo.stop();
});

async function registerUser(credentials) {
  const response = await api.post('/api/auth/register').send(credentials).expect(201);
  return { ...response.body.data, response };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function connectSocket(token) {
  const socket = socketClient(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    reconnection: false,
    timeout: 3000
  });
  sockets.push(socket);
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
}

function emitWithAck(socket, event, payload, timeout = 2500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${event} acknowledgement`)), timeout);
    socket.emit(event, payload, (response) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

function nextEvent(socket, event, timeout = 2500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent);
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeout);
    const onEvent = (payload) => {
      clearTimeout(timer);
      resolve(payload);
    };
    socket.once(event, onEvent);
  });
}

async function waitFor(check, timeout = 2500) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('Condition was not met before timeout');
}

function weekStart(date = new Date()) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() + (result.getDay() === 0 ? -6 : 1 - result.getDay()));
  return result;
}

test('health reports StudyRoom identity and uptime', async () => {
  const response = await api.get('/api/health').expect(200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, 'ok');
  assert.equal(response.body.data.project, 'StudyRoom');
  assert.equal(response.body.data.projectId, '2501730294');
  assert.equal(typeof response.body.data.uptime, 'number');
});

test('registration validates input, hashes passwords, and rejects duplicate project IDs', async () => {
  await api.post('/api/auth/register').send({ ...hostCredentials, projectId: '123' }).expect(400);
  const registered = await registerUser(hostCredentials);
  host = registered;
  assert.equal(registered.user.role, 'member');
  assert.equal(registered.user.password, undefined);
  assert.match(registered.accessToken, /^eyJ/);
  const setCookie = registered.response.headers['set-cookie'][0];
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  const stored = await User.findById(host.user._id).select('+password');
  assert.notEqual(stored.password, hostCredentials.password);
  assert.match(stored.password, /^\$2[aby]\$/);
  await api.post('/api/auth/register').send(hostCredentials).expect(409);
});

test('login, protected profile, refresh rotation, replay rejection, and logout work', async () => {
  member = await registerUser(memberCredentials);
  await api.post('/api/auth/login').send({ projectId: memberCredentials.projectId, password: 'WrongPassword9' }).expect(401);
  const agent = request.agent(server.app);
  const login = await agent.post('/api/auth/login').send({ projectId: memberCredentials.projectId, password: memberCredentials.password }).expect(200);
  assert.equal(login.body.data.user.projectId, memberCredentials.projectId);
  const originalCookie = login.headers['set-cookie'][0];
  const me = await agent.get('/api/auth/me').set(auth(login.body.data.accessToken)).expect(200);
  assert.equal(me.body.data.user.name, memberCredentials.name);
  const refreshed = await agent.post('/api/auth/refresh').expect(200);
  assert.ok(refreshed.body.data.accessToken);
  assert.notEqual(refreshed.headers['set-cookie'][0], originalCookie);
  await api.post('/api/auth/refresh').set('Cookie', originalCookie).expect(401);
  await agent.patch('/api/auth/profile').set(auth(refreshed.body.data.accessToken)).send({ currentSubject: 'Node.js', color: '#f59e0b' }).expect(200);
  const updated = await agent.get('/api/auth/me').set(auth(refreshed.body.data.accessToken)).expect(200);
  assert.equal(updated.body.data.user.currentSubject, 'Node.js');
  assert.equal(updated.body.data.user.color, '#f59e0b');
  await agent.post('/api/auth/logout').expect(200);
  await agent.post('/api/auth/refresh').expect(401);
});

test('private rooms enforce the correct code and membership', async () => {
  const created = await api.post('/api/rooms').set(auth(host.accessToken)).send({
    name: 'Private Capstone Pod',
    description: 'Members only',
    isPublic: false
  }).expect(201);
  privateRoom = created.body.data;
  assert.match(privateRoom.code, /^[A-Z0-9]{6}$/);
  assert.equal(privateRoom.host._id, host.user._id);
  assert.equal(privateRoom.members.length, 1);
  const hostMe = await api.get('/api/auth/me').set(auth(host.accessToken)).expect(200);
  assert.equal(hostMe.body.data.user.role, 'host');
  await api.post('/api/rooms/join').set(auth(member.accessToken)).send({ code: '000000' }).expect(404);
  outsider = await registerUser(outsiderCredentials);
  await api.get(`/api/rooms/${privateRoom._id}`).set(auth(outsider.accessToken)).expect(403);
  await api.post('/api/rooms/join').set(auth(member.accessToken)).send({ code: privateRoom.code.toLowerCase() }).expect(200);
  await api.post('/api/rooms/join').set(auth(member.accessToken)).send({ code: privateRoom.code }).expect(200);
  const room = await api.get(`/api/rooms/${privateRoom._id}`).set(auth(member.accessToken)).expect(200);
  assert.equal(room.body.data.members.length, 2);
  assert.equal(room.body.data.onlineCount, 0);
  const listed = await api.get('/api/rooms').set(auth(member.accessToken)).expect(200);
  assert.ok(listed.body.data.some((item) => item._id === privateRoom._id));
  await api.post(`/api/rooms/${privateRoom._id}/leave`).set(auth(host.accessToken)).expect(403);
});

test('room host RBAC protects authoritative timer start and stop', async () => {
  await api.post(`/api/rooms/${privateRoom._id}/timer/start`).set(auth(member.accessToken)).send({ mode: 'focus', minutes: 5 }).expect(403);
  const started = await api.post(`/api/rooms/${privateRoom._id}/timer/start`).set(auth(host.accessToken)).send({ mode: 'focus', minutes: 5 }).expect(200);
  assert.equal(started.body.data.room.timer.active, true);
  assert.equal(started.body.data.room.timer.mode, 'focus');
  assert.equal(started.body.data.sessionsCreated, 0);
  assert.equal(new Date(started.body.data.room.timer.endsAt).getTime() - new Date(started.body.data.room.timer.startedAt).getTime(), 5 * 60000);
  assert.equal(await StudySession.countDocuments({ room: privateRoom._id, status: 'active' }), 0);
  await api.post(`/api/rooms/${privateRoom._id}/timer/stop`).set(auth(member.accessToken)).expect(403);
  const stopped = await api.post(`/api/rooms/${privateRoom._id}/timer/stop`).set(auth(host.accessToken)).expect(200);
  assert.equal(stopped.body.data.room.timer.active, false);
  assert.equal(stopped.body.data.room.timer.mode, 'idle');
  await api.post(`/api/rooms/${privateRoom._id}/timer/start`).set(auth(host.accessToken)).send({ mode: 'focus', minutes: 4 }).expect(400);
  await api.post(`/api/rooms/${privateRoom._id}/timer/start`).set(auth(host.accessToken)).send({ mode: 'break' }).expect(200);
  await api.post(`/api/rooms/${privateRoom._id}/timer/stop`).set(auth(host.accessToken)).expect(200);
});

test('sockets provide multi-tab presence, deduplicated chat, typing, and membership isolation', async () => {
  const hostSocket = await connectSocket(host.accessToken);
  const firstPresence = nextEvent(hostSocket, 'room:presence');
  await emitWithAck(hostSocket, 'room:join', { roomId: privateRoom._id });
  assert.equal((await firstPresence).onlineCount, 1);
  const memberSocket = await connectSocket(member.accessToken);
  const secondPresence = nextEvent(hostSocket, 'room:presence');
  await emitWithAck(memberSocket, 'room:join', { roomId: privateRoom._id });
  assert.equal((await secondPresence).onlineCount, 2);
  const hostSecondSocket = await connectSocket(host.accessToken);
  const multiTabPresence = nextEvent(hostSocket, 'room:presence');
  await emitWithAck(hostSecondSocket, 'room:join', { roomId: privateRoom._id });
  assert.equal((await multiTabPresence).onlineCount, 2);
  const outsiderSocket = await connectSocket(outsider.accessToken);
  const deniedJoin = await emitWithAck(outsiderSocket, 'room:join', { roomId: privateRoom._id });
  assert.equal(deniedJoin.success, false);

  const receivedMessage = nextEvent(hostSocket, 'chat:message');
  const sent = await emitWithAck(memberSocket, 'chat:message', {
    roomId: privateRoom._id,
    text: 'Ready for a focused sprint',
    clientId: 'chat-test-1'
  });
  assert.equal(sent.success, true);
  assert.equal((await receivedMessage).text, 'Ready for a focused sprint');
  await emitWithAck(memberSocket, 'chat:message', {
    roomId: privateRoom._id,
    text: 'Ready for a focused sprint',
    clientId: 'chat-test-1'
  });
  assert.equal(await Message.countDocuments({ room: privateRoom._id, clientId: 'chat-test-1' }), 1);
  const deniedChat = await emitWithAck(outsiderSocket, 'chat:message', {
    roomId: privateRoom._id,
    text: 'Not allowed',
    clientId: 'chat-test-denied'
  });
  assert.equal(deniedChat.success, false);

  const typing = nextEvent(hostSocket, 'chat:typing');
  await emitWithAck(memberSocket, 'chat:typing', { roomId: privateRoom._id, isTyping: true });
  assert.equal((await typing).userId, member.user._id);
  const subjectUpdate = nextEvent(hostSocket, 'presence:update');
  await emitWithAck(memberSocket, 'presence:update', { subject: 'Algorithms' });
  assert.equal((await subjectUpdate).subject, 'Algorithms');

  const timer = await api.post(`/api/rooms/${privateRoom._id}/timer/start`).set(auth(host.accessToken)).send({ mode: 'focus', minutes: 5 }).expect(200);
  assert.equal(timer.body.data.sessionsCreated, 2);
  assert.equal(await StudySession.countDocuments({ room: privateRoom._id, status: 'active' }), 2);
  memberSocket.disconnect();
  await waitFor(async () => (await StudySession.findOne({ user: member.user._id, room: privateRoom._id, status: 'stopped' })) !== null);
  const memberSession = await StudySession.findOne({ user: member.user._id, room: privateRoom._id, status: 'stopped' });
  assert.ok(memberSession.durationMinutes >= 1);
  assert.equal(await StudySession.countDocuments({ user: host.user._id, room: privateRoom._id, status: 'active' }), 1);
  await api.post(`/api/rooms/${privateRoom._id}/timer/stop`).set(auth(host.accessToken)).expect(200);
  assert.equal(await StudySession.countDocuments({ room: privateRoom._id, status: 'active' }), 0);
});

test('study history returns the latest sessions with populated room details', async () => {
  const older = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const latest = new Date(Date.now() - 60 * 60 * 1000);
  await StudySession.create({
    user: member.user._id,
    room: privateRoom._id,
    subject: 'History check',
    startedAt: older,
    endedAt: new Date(older.getTime() + 20 * 60000),
    durationMinutes: 20,
    status: 'completed'
  });
  await StudySession.create({
    user: member.user._id,
    room: privateRoom._id,
    subject: 'Latest history check',
    startedAt: latest,
    endedAt: new Date(latest.getTime() + 30 * 60000),
    durationMinutes: 30,
    status: 'completed'
  });
  const response = await api.get('/api/study/history').set(auth(member.accessToken)).expect(200);
  assert.equal(response.body.data.length, 3);
  const latestEntry = response.body.data.find((session) => session.subject === 'Latest history check');
  assert.ok(latestEntry);
  assert.equal(latestEntry.room.name, privateRoom.name);
  assert.equal(latestEntry.room.code, privateRoom.code);
});

test('weekly leaderboard aggregates completed and stopped sessions by room member', async () => {
  const roomResponse = await api.post('/api/rooms').set(auth(host.accessToken)).send({
    name: 'Leaderboard Lab',
    isPublic: true
  }).expect(201);
  const room = roomResponse.body.data;
  await api.post('/api/rooms/join').set(auth(member.accessToken)).send({ code: room.code }).expect(200);
  const start = weekStart();
  const candidate = new Date(start.getTime() + 60000);
  const currentWeekTime = candidate.getTime() <= Date.now() ? candidate : new Date();
  await StudySession.insertMany([
    { user: host.user._id, room: room._id, subject: 'Leaderboard', startedAt: currentWeekTime, endedAt: new Date(Date.now()), durationMinutes: 60, status: 'completed' },
    { user: member.user._id, room: room._id, subject: 'Leaderboard', startedAt: currentWeekTime, endedAt: new Date(Date.now()), durationMinutes: 40, status: 'stopped' },
    { user: host.user._id, room: room._id, subject: 'Old work', startedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), endedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000 + 60 * 60000), durationMinutes: 100, status: 'completed' }
  ]);
  const response = await api.get(`/api/rooms/${room._id}/leaderboard`).set(auth(host.accessToken)).expect(200);
  assert.equal(response.body.data.length, 2);
  assert.deepEqual(response.body.data.map((entry) => [entry.name, entry.minutes]), [
    ['Tushant Yadav', 60],
    ['Demo Learner', 40]
  ]);
});

test('study stats calculate weekly, all-time, completed, and local-date streak totals', async () => {
  const sessions = [];
  for (let offset = 0; offset < 3; offset += 1) {
    const startedAt = new Date();
    startedAt.setHours(12, 0, 0, 0);
    startedAt.setDate(startedAt.getDate() - offset);
    sessions.push({
      user: host.user._id,
      room: privateRoom._id,
      subject: 'Streak',
      startedAt,
      endedAt: new Date(startedAt.getTime() + 20 * 60000),
      durationMinutes: 20,
      status: 'completed'
    });
  }
  await StudySession.insertMany(sessions);
  const response = await api.get('/api/study/stats').set(auth(host.accessToken)).expect(200);
  assert.ok(response.body.data.weeklyMinutes >= 20);
  assert.ok(response.body.data.allTimeMinutes >= 60);
  assert.ok(response.body.data.completedSessions >= 3);
  assert.equal(response.body.data.currentStreak, 3);
  assert.equal(response.body.data.weeklyDays.length, 7);
  assert.equal(
    response.body.data.weeklyMinutes,
    response.body.data.weeklyDays.reduce((sum, day) => sum + day.minutes, 0)
  );
  assert.equal(response.body.data.totalSessions, response.body.data.completedSessions + response.body.data.stoppedSessions);
});

test('study stats exclude zero-duration sessions from streaks and agree across weekly breakdowns', async () => {
  const previousWeekTime = new Date(weekStart().getTime() - 25 * 60 * 60 * 1000);
  await StudySession.insertMany([
    {
      user: outsider.user._id,
      room: privateRoom._id,
      subject: 'Previous week',
      startedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      endedAt: new Date(),
      durationMinutes: 99,
      status: 'completed'
    },
    {
      user: outsider.user._id,
      room: privateRoom._id,
      subject: 'Previous week focus',
      startedAt: previousWeekTime,
      endedAt: new Date(previousWeekTime.getTime() + 20 * 60000),
      durationMinutes: 20,
      status: 'completed'
    },
    {
      user: outsider.user._id,
      room: privateRoom._id,
      subject: 'Stopped focus',
      startedAt: new Date(),
      endedAt: new Date(),
      durationMinutes: 7,
      status: 'stopped'
    },
    {
      user: outsider.user._id,
      room: privateRoom._id,
      subject: 'No elapsed focus',
      startedAt: new Date(),
      endedAt: new Date(),
      durationMinutes: 0,
      status: 'stopped'
    }
  ]);

  const response = await api.get('/api/study/stats').set(auth(outsider.accessToken)).expect(200);
  assert.equal(response.body.data.weeklyMinutes, 7);
  assert.equal(response.body.data.allTimeMinutes, 126);
  assert.equal(response.body.data.completedSessions, 2);
  assert.equal(response.body.data.stoppedSessions, 2);
  assert.equal(response.body.data.totalSessions, 4);
  assert.equal(response.body.data.currentStreak, 1);
  assert.equal(
    response.body.data.weeklyMinutes,
    response.body.data.weeklyDays.reduce((sum, day) => sum + day.minutes, 0)
  );
});
