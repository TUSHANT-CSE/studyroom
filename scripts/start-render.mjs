import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'production';
process.env.JWT_ACCESS_SECRET ||= randomBytes(48).toString('hex');
process.env.JWT_REFRESH_SECRET ||= randomBytes(48).toString('hex');
process.env.CLIENT_URL ||= 'https://studyroom-capstone.onrender.com';
process.env.DEMO_PASSWORD ||= 'StudyRoom@2026';
process.env.BCRYPT_ROUNDS ||= '10';

const mongo = await MongoMemoryServer.create();
process.env.MONGO_URI = mongo.getUri('studyroom');

const { startServer } = await import('../server/src/server.js');
const { seedDemo } = await import('../server/src/seed/demo.js');
const server = await startServer();
await seedDemo({ disconnect: false });
console.log(`StudyRoom demo listening on port ${server.port}`);

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down StudyRoom demo`);
  try {
    await server.close();
    await mongo.stop();
    process.exit(0);
  } catch (error) {
    console.error('Shutdown failed:', error.message || 'Unknown error');
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
