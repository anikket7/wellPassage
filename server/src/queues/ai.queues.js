import { Queue, Worker } from 'bullmq';
import env from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { processRecordIngestion } from '../workers/ingestion.worker.js';
import { generateSummaryForAppointment } from '../services/summary.service.js';
import { registerIngestionHook } from '../services/record.service.js';
import { registerSummaryHook } from '../services/appointment.service.js';
import logger from '../config/logger.js';

let ingestionQueue = null;
let summaryQueue = null;
let ingestionWorker = null;
let summaryWorker = null;

function useBullMQ() {
  const redis = getRedis();
  return Boolean(redis && !redis.isMemory && env.NODE_ENV !== 'test');
}

export async function enqueueIngestion(recordId) {
  if (useBullMQ() && ingestionQueue) {
    await ingestionQueue.add(
      'ingest-record',
      { recordId: String(recordId) },
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true }
    );
    return;
  }
  if (env.NODE_ENV !== 'test') {
    setImmediate(() => {
      processRecordIngestion(recordId).catch((err) =>
        logger.error({ err: err.message }, 'Inline ingestion error')
      );
    });
  }
}

export async function enqueueSummary(appointmentId) {
  if (useBullMQ() && summaryQueue) {
    await summaryQueue.add(
      'generate-summary',
      { appointmentId: String(appointmentId) },
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: true }
    );
    return;
  }
  if (env.NODE_ENV !== 'test') {
    setImmediate(() => {
      generateSummaryForAppointment({ appointmentId }).catch((err) =>
        logger.error({ err: err.message }, 'Inline summary error')
      );
    });
  }
}

export function initAiQueuesAndWorkers() {
  registerIngestionHook(enqueueIngestion);
  registerSummaryHook(enqueueSummary);

  if (!useBullMQ()) return;

  const connection = { url: env.REDIS_URL };
  ingestionQueue = new Queue('ingestion', { connection });
  summaryQueue = new Queue('summary', { connection });

  ingestionWorker = new Worker(
    'ingestion',
    async (job) => processRecordIngestion(job.data.recordId),
    { connection, concurrency: 2 }
  );

  summaryWorker = new Worker(
    'summary',
    async (job) => generateSummaryForAppointment({ appointmentId: job.data.appointmentId }),
    { connection, concurrency: 2 }
  );

  ingestionWorker.on('failed', (job, err) =>
    logger.error({ jobId: job?.id, err: err.message }, 'Ingestion worker dead-letter')
  );
  summaryWorker.on('failed', (job, err) =>
    logger.error({ jobId: job?.id, err: err.message }, 'Summary worker dead-letter')
  );
}

export async function closeAiQueues() {
  await Promise.all([
    ingestionWorker?.close(),
    summaryWorker?.close(),
    ingestionQueue?.close(),
    summaryQueue?.close(),
  ]);
}
