import Redis from 'ioredis';
import env from './env.js';
import logger from './logger.js';

class MemoryRedisStore {
  constructor() {
    this.store = new Map();
    this.isMemory = true;
  }

  _purgeIfExpired(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry;
  }

  async get(key) {
    const entry = this._purgeIfExpired(key);
    return entry ? entry.value : null;
  }

  async set(key, value, mode, ttlSeconds) {
    let expiresAt = null;
    if (mode === 'EX' && typeof ttlSeconds === 'number') {
      expiresAt = Date.now() + ttlSeconds * 1000;
    }
    this.store.set(key, { value: String(value), expiresAt });
    return 'OK';
  }

  async del(...keys) {
    let count = 0;
    for (const key of keys) {
      if (this.store.delete(key)) count += 1;
    }
    return count;
  }

  async exists(key) {
    return this._purgeIfExpired(key) ? 1 : 0;
  }

  async expire(key, ttlSeconds) {
    const entry = this._purgeIfExpired(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + ttlSeconds * 1000;
    return 1;
  }

  async ping() {
    return 'PONG';
  }

  async flushall() {
    this.store.clear();
    return 'OK';
  }

  async quit() {
    this.store.clear();
    return 'OK';
  }
}

let redisClient = null;
let fallbackStore = new MemoryRedisStore();

export async function initRedis() {
  if (redisClient) return redisClient;

  if (env.REDIS_URL === 'memory' || env.NODE_ENV === 'test') {
    redisClient = fallbackStore;
    return redisClient;
  }

  try {
    const client = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 2,
      connectTimeout: 3000,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 2) return null;
        return Math.min(times * 200, 1000);
      },
    });

    client.on('error', (err) => {
      if (env.NODE_ENV !== 'test') {
        logger.warn({ err: err.message }, 'Redis error');
      }
    });

    await client.connect();
    await client.ping();
    redisClient = client;
    logger.info('Connected to Redis');
    return redisClient;
  } catch (err) {
    if (env.NODE_ENV === 'production') {
      throw err;
    }
    logger.warn(
      { err: err.message },
      'Redis unavailable in development; using in-memory fallback store'
    );
    redisClient = fallbackStore;
    return redisClient;
  }
}

export function getRedis() {
  if (!redisClient) {
    redisClient = fallbackStore;
  }
  return redisClient;
}

export async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

export async function isRedisReady() {
  try {
    const client = getRedis();
    const res = await client.ping();
    return res === 'PONG';
  } catch {
    return false;
  }
}
