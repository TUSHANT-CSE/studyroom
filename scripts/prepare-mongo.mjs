import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
await mongo.stop();
console.log('MongoDB Memory Server binary is ready');
