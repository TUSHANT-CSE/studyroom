import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { createApp, corsOptions } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { initializeSockets } from './sockets/index.js';
import { clearRegistry } from './sockets/registry.js';
import { resumeActiveRoomTimers } from './controllers/study.js';
import { seedDemo } from './seed/demo.js';

export async function startServer({ port = env.port } = {}) {
  await connectDatabase();
  if (env.mongoUri === 'memory' && !env.isTest) await seedDemo({ disconnect: false });
  const app = createApp();
  const httpServer = http.createServer(app);
  const io = initializeSockets(httpServer, { cors: corsOptions });
  await resumeActiveRoomTimers();

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      httpServer.removeListener('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      httpServer.removeListener('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(port);
  });

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    clearRegistry();
    io.disconnectSockets(true);
    await new Promise((resolve) => io.close(() => resolve()));
    if (httpServer.listening) {
      await new Promise((resolve, reject) => httpServer.close((error) => error ? reject(error) : resolve()));
    }
    await disconnectDatabase();
  };

  return {
    app,
    httpServer,
    io,
    port: httpServer.address().port,
    close
  };
}

function registerShutdown(server) {
  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; shutting down StudyRoom`);
    try {
      await server.close();
      process.exit(0);
    } catch (error) {
      console.error('Shutdown failed:', error.message || 'Unknown error');
      process.exit(1);
    }
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer()
    .then((server) => {
      registerShutdown(server);
      console.log(`StudyRoom API listening on port ${server.port}`);
    })
    .catch(async (error) => {
      console.error('StudyRoom failed to start:', error.message || 'Unknown error');
      await disconnectDatabase();
      process.exit(1);
    });
}
