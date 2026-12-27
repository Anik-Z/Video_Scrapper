import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { createPool, type Db } from '@vd/db';
import { createStorage, type Storage } from '@vd/storage';
import { createMailer, type Mailer } from '@vd/mailer';
import type { Config } from './config.js';

export interface Services {
  db: Db;
  redis: Redis;
  resolveQueue: Queue;
  downloadQueue: Queue;
  storage: Storage;
  mailer: Mailer;
  ready(): Promise<boolean>;
  close(): Promise<void>;
}

export function createServices(config: Config, log: (fields: Record<string, unknown>, msg: string) => void): Services {
  const db = createPool(config.DATABASE_URL);
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: 2 });
  // BullMQ requires maxRetriesPerRequest: null on its own connections.
  const queueConnection = () => new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  const resolveQueue = new Queue('resolve', { connection: queueConnection() });
  const downloadQueue = new Queue('download', { connection: queueConnection() });
  const storage = createStorage({
    endpoint: config.STORAGE_ENDPOINT,
    region: config.STORAGE_REGION,
    bucket: config.STORAGE_BUCKET,
    accessKeyId: config.STORAGE_ACCESS_KEY_ID,
    secretAccessKey: config.STORAGE_SECRET_ACCESS_KEY,
  });

  const mailer = createMailer(
    { driver: config.MAIL_DRIVER, from: config.MAIL_FROM, smtpUrl: config.SMTP_URL, logBody: config.MAIL_LOG_BODY && config.NODE_ENV !== 'production' },
    log,
  );

  return {
    db,
    redis,
    resolveQueue,
    downloadQueue,
    storage,
    mailer,
    async ready() {
      try {
        await db.query('SELECT 1');
        await redis.ping();
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      await Promise.allSettled([resolveQueue.close(), downloadQueue.close(), db.end(), redis.quit()]);
    },
  };
}
