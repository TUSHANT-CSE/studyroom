import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { StudySession } from '../models/StudySession.js';
import { Message } from '../models/Message.js';
import { generateRoomCode } from '../utils/roomCode.js';
import { addCalendarDays, localDateKey, zonedCalendarTime } from '../utils/date.js';

const DEVELOPMENT_DEMO_PASSWORD = 'StudyRoom@2026';
const DEMO_SEED_KEY = 'studyroom-demo-v1';

async function availableRoomCode() {
  const occupied = await Room.exists({ code: 'FOCUS2' });
  if (!occupied) return 'FOCUS2';
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = generateRoomCode();
    if (!(await Room.exists({ code }))) return code;
  }
  throw new Error('Could not allocate a demo room code');
}

export async function seedDemo({ disconnect = true } = {}) {
  const suppliedPassword = process.env.DEMO_PASSWORD;
  if (env.isProduction && !suppliedPassword) {
    throw new Error('DEMO_PASSWORD is required when seeding in production');
  }
  const password = suppliedPassword || DEVELOPMENT_DEMO_PASSWORD;
  if (password.length < 8 || password.length > 72) {
    throw new Error('DEMO_PASSWORD must contain between 8 and 72 characters');
  }
  const usingFallback = !suppliedPassword;
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  await connectDatabase();
  try {
    const host = await User.findOneAndUpdate(
      { projectId: '2501730294' },
      {
        $set: { name: 'Tushant Yadav', role: 'host', color: '#00e39a', currentSubject: 'MERN Capstone', password: passwordHash }
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    const member = await User.findOneAndUpdate(
      { projectId: '2501730001' },
      {
        $set: { name: 'Demo Learner', role: 'member', color: '#60a5fa', currentSubject: 'Data Structures', password: passwordHash }
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    let room = await Room.findOne({ code: 'FOCUS2' });
    if (room && String(room.host) !== String(host._id)) {
      const code = await availableRoomCode();
      room = await Room.create({
        name: 'Late Night Legends',
        description: 'A focused late-night study circle for MERN capstone builders.',
        code,
        host: host._id,
        members: [host._id, member._id],
        isPublic: true
      });
    } else if (room) {
      room.name = 'Late Night Legends';
      room.description = 'A focused late-night study circle for MERN capstone builders.';
      room.isPublic = true;
      room.members.addToSet(host._id);
      room.members.addToSet(member._id);
      await room.save();
    } else {
      room = await Room.create({
        name: 'Late Night Legends',
        description: 'A focused late-night study circle for MERN capstone builders.',
        code: 'FOCUS2',
        host: host._id,
        members: [host._id, member._id],
        isPublic: true
      });
    }

    const now = new Date();
    const cutoff = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
    await StudySession.deleteMany({
      room: room._id,
      user: { $in: [host._id, member._id] },
      status: { $in: ['completed', 'stopped'] },
      $or: [{ seedKey: DEMO_SEED_KEY }, { startedAt: { $gte: cutoff } }]
    });

    const subjects = ['Data Structures', 'MERN Capstone', 'Database Systems', 'Operating Systems', 'Calculus'];
    const sessions = [];
    const todayKey = localDateKey(now);
    for (let offset = 0; offset < 7; offset += 1) {
      const dayKey = addCalendarDays(todayKey, -offset);
      const startedAt = offset === 0 ? new Date(now.getTime() - 3 * 60 * 60 * 1000) : zonedCalendarTime(dayKey, 9, 0);
      const bonusStartedAt = offset === 0 ? new Date(now.getTime() - 90 * 60 * 1000) : zonedCalendarTime(dayKey, 19, 0);
      for (const user of [host, member]) {
        const durationMinutes = user._id.equals(host._id) ? (offset % 2 === 0 ? 50 : 25) : 25;
        sessions.push({
          user: user._id,
          room: room._id,
          subject: subjects[(offset + (user._id.equals(member._id) ? 2 : 0)) % subjects.length],
          startedAt,
          endedAt: new Date(startedAt.getTime() + durationMinutes * 60000),
          durationMinutes,
          status: offset === 0 && user._id.equals(member._id) ? 'stopped' : 'completed',
          seedKey: DEMO_SEED_KEY
        });
      }
      if (offset % 2 === 0) {
        sessions.push({
          user: host._id,
          room: room._id,
          subject: 'MERN Capstone',
          startedAt: bonusStartedAt,
          endedAt: new Date(bonusStartedAt.getTime() + 25 * 60000),
          durationMinutes: 25,
          status: 'completed',
          seedKey: DEMO_SEED_KEY
        });
      }
    }
    await StudySession.insertMany(sessions);

    const welcomeMessages = [
      { user: host, text: 'Welcome to Late Night Legends. Set a subject and start a focus timer when the group is ready.', minutesAgo: 30 },
      { user: member, text: 'Glad to be here. I am working through data structures and query optimization today.', minutesAgo: 24 },
      { user: host, text: 'Remember to take a short break after each focus block. Small consistent sessions add up.', minutesAgo: 18 }
    ];
    for (const [index, welcome] of welcomeMessages.entries()) {
      await Message.updateOne(
        { room: room._id, clientId: `studyroom-welcome-${index + 1}` },
        {
          $setOnInsert: {
            room: room._id,
            user: welcome.user._id,
            senderName: welcome.user.name,
            senderColor: welcome.user.color,
            text: welcome.text,
            clientId: `studyroom-welcome-${index + 1}`,
            createdAt: new Date(now.getTime() - welcome.minutesAgo * 60000)
          }
        },
        { upsert: true }
      );
    }

    const messageCount = await Message.countDocuments({ room: room._id });
    console.log('StudyRoom demo seed complete');
    console.log(`Host: Tushant Yadav / 2501730294`);
    console.log(`Member: Demo Learner / 2501730001`);
    console.log(`Room: Late Night Legends / ${room.code}`);
    console.log(`Seeded ${sessions.length} completed or stopped sessions and ensured ${messageCount} welcome messages.`);
    if (usingFallback) console.log(`Development demo password: ${DEVELOPMENT_DEMO_PASSWORD}`);
    else console.log('Demo accounts use the DEMO_PASSWORD supplied in the environment.');
  } finally {
    if (disconnect) await disconnectDatabase();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDemo().catch((error) => {
    console.error('StudyRoom seed failed:', error.message || 'Unknown error');
    process.exitCode = 1;
  });
}
