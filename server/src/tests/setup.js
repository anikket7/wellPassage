import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { initRedis, getRedis, closeRedis } from '../config/redis.js';
import { clearTestOutbox } from '../services/email.service.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  await initRedis();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  const redis = getRedis();
  if (typeof redis.flushall === 'function') {
    await redis.flushall();
  }
  clearTestOutbox();
});

afterAll(async () => {
  await closeRedis();
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
