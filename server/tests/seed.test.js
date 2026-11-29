import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
delete process.env.MONGO_URI;
delete process.env.DEMO_PASSWORD;
process.env.APP_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

let mongo;
let User;
let Room;
let StudySession;
let Message;
let seedDemo;
let disconnectDatabase;

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('studyroom-seed-test');
  const [{ User: UserModel }, { Room: RoomModel }, { StudySession: SessionModel }, { Message: MessageModel }, seed, database] = await Promise.all([
    import('../src/models/User.js'),
    import('../src/models/Room.js'),
    import('../src/models/StudySession.js'),
    import('../src/models/Message.js'),
    import('../src/seed/demo.js'),
    import('../src/config/db.js')
  ]);
  User = UserModel;
  Room = RoomModel;
  StudySession = SessionModel;
  Message = MessageModel;
  seedDemo = seed.seedDemo;
  disconnectDatabase = database.disconnectDatabase;
  await seedDemo({ disconnect: false });
});

after(async () => {
  if (disconnectDatabase) await disconnectDatabase();
  if (mongo) await mongo.stop();
});

test('demo seed creates valid accounts, the FOCUS2 room, messages, and history', async () => {
  const host = await User.findOne({ projectId: '2501730294' }).select('+password');
  const member = await User.findOne({ projectId: '2501730001' }).select('+password');
  const room = await Room.findOne({ code: 'FOCUS2' });

  assert.ok(host);
  assert.ok(member);
  assert.ok(room);
  assert.equal(host.role, 'host');
  assert.equal(member.role, 'member');
  assert.equal(await bcrypt.compare('StudyRoom@2026', host.password), true);
  assert.equal(await bcrypt.compare('StudyRoom@2026', member.password), true);
  assert.equal(String(room.host), String(host._id));
  assert.equal(room.members.length, 2);
  assert.equal(room.isPublic, true);

  const sessions = await StudySession.find({ room: room._id });
  const messages = await Message.find({ room: room._id });
  assert.equal(sessions.length, 18);
  assert.ok(messages.length >= 3);
  assert.ok(sessions.every((session) => session.startedAt instanceof Date && session.endedAt instanceof Date));
  assert.ok(sessions.every((session) => session.startedAt <= new Date() && session.endedAt <= new Date()));
  assert.ok(sessions.every((session) => session.seedKey === 'studyroom-demo-v1'));
  assert.equal(sessions.filter((session) => session.status === 'stopped').length, 1);
});

test('demo seed is idempotent', async () => {
  const beforeCounts = {
    users: await User.countDocuments(),
    rooms: await Room.countDocuments(),
    sessions: await StudySession.countDocuments(),
    messages: await Message.countDocuments()
  };

  await seedDemo({ disconnect: false });

  assert.equal(await User.countDocuments(), beforeCounts.users);
  assert.equal(await Room.countDocuments(), beforeCounts.rooms);
  assert.equal(await StudySession.countDocuments(), beforeCounts.sessions);
  assert.equal(await Message.countDocuments(), beforeCounts.messages);
});
