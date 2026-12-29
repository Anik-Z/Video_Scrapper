import { mkdir } from 'node:fs/promises';
import { hostname } from 'node:os';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import pino from 'pino';
import { createPool } from '@vd/db';
import { createStorage } from '@vd/storage';
import { loadWorkerConfig } from './config.js';
import type { WorkerDeps } from './deps.js';
import { processResolve, type ResolveJobData } from './jobs/resolve.js';
import { processDownload } from './jobs/download.js';
import { runCleanup } from './jobs/cleanup.js';
import { probeExtractor } from './extractor/version.js';

const config = loadWorkerConfig();
const log = pino({
  level: config.LOG_LEVEL,
  redact: {
    paths: ['url', '*.url', 'source_url', 'media_url', '*.media_url', 'fallback_media_url', '*.fallback_media_url', 'err.config', '*.cookie'],
    censor: '[redacted]',
  },
});

await mkdir(config.TMP_DIR, { recursive: true });

const db = createPool(config.DATABASE_URL, 5);
const storage = createStorage({
  endpoint: config.STORAGE_ENDPOINT,
  region: config.STORAGE_REGION,
  bucket: config.STORAGE_BUCKET,
  accessKeyId: config.STORAGE_ACCESS_KEY_ID,
  secretAccessKey: config.STORAGE_SECRET_ACCESS_KEY,
});
const workerId = `${hostname()}-${process.pid}`;
const newConnection = () => new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
const sharedRedis = newConnection();

const deps: WorkerDeps = { db, redis: sharedRedis, storage, config, log: log.child({ workerId }), workerId };

interface DownloadJobData {
  jobId: string;
  media_url?: string;
}

const downloadWorker = new Worker<DownloadJobData>(
  'download',
  async (job) => {
    await processDownload(
      job.data.jobId,
      { attemptsMade: job.attemptsMade, maxAttempts: job.opts.attempts ?? 1 },
      deps,
      job.data.media_url,
    );
  },
  { connection: newConnection(), concurrency: config.WORKER_CONCURRENCY },
);

const resolveWorker = new Worker(
  'resolve',
  async (job) => processResolve(job.data as ResolveJobData, deps),
  { connection: newConnection(), concurrency: 4 },
);

// Scheduled cleanup every 5 minutes (docs/04, section 4).
const cleanupQueue = new Queue('cleanup', { connection: newConnection() });
await cleanupQueue.upsertJobScheduler('cleanup-sweep', { every: 5 * 60 * 1000 }, { name: 'sweep' });
const cleanupWorker = new Worker(
  'cleanup',
  async () => {
    const result = await runCleanup(deps);
    log.info(result, 'cleanup sweep complete');
  },
  { connection: newConnection(), concurrency: 1 },
);

for (const w of [downloadWorker, resolveWorker, cleanupWorker]) {
  w.on('failed', (job, err) => log.warn({ queue: w.name, jobId: job?.id, code: (err as { code?: string }).code }, 'job failed'));
}

async function shutdown(signal: string): Promise<void> {
  log.info({ signal }, 'shutting down');
  await Promise.allSettled([downloadWorker.close(), resolveWorker.close(), cleanupWorker.close(), cleanupQueue.close()]);
  await Promise.allSettled([db.end(), sharedRedis.quit()]);
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await probeExtractor(config.YTDLP_PATH, config.TMP_DIR, sharedRedis, log);
const probeTimer = setInterval(() => {
  void probeExtractor(config.YTDLP_PATH, config.TMP_DIR, sharedRedis, log);
}, 10 * 60 * 1000);
probeTimer.unref();

log.info({ concurrency: config.WORKER_CONCURRENCY }, 'worker started');
