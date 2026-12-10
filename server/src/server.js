import http from 'node:http';
import env, { APP_NAME } from './config/env.js';
import logger from './config/logger.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initRedis, closeRedis } from './config/redis.js';
import { initSocket } from './config/socket.js';
import { startReminderCron, stopReminderCron } from './services/reminder.service.js';
import { initAiQueuesAndWorkers, closeAiQueues } from './queues/ai.queues.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  await initRedis();

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);
  initAiQueuesAndWorkers();
  startReminderCron();

  server.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, app: APP_NAME },
      `${APP_NAME} server listening`
    );
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down gracefully');
    stopReminderCron();
    await closeAiQueues();
    server.close(async () => {
      await closeRedis();
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  logger.error({ err: err.message }, 'Failed to start server');
  process.exit(1);
});
