import mongoose from 'mongoose';
import { env } from './env.js';

let connectionPromise = null;
let memoryServer = null;

export function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  if (isDatabaseReady()) return mongoose.connection;
  if (!connectionPromise) {
    connectionPromise = (async () => {
      let uri = env.mongoUri;
      if (uri === 'memory') {
        if (env.isProduction) throw new Error('Memory MongoDB is only available outside production');
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        uri = memoryServer.getUri('studyroom');
      }
      return mongoose.connect(uri, {
        maxPoolSize: 20,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000
      });
    })().finally(() => {
      connectionPromise = null;
    });
  }
  return connectionPromise;
}

export async function disconnectDatabase() {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
