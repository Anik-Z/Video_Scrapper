import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { Db } from '@vd/db';
import type { Storage } from '@vd/storage';
import type { WorkerConfig } from './config.js';

export interface WorkerDeps {
  db: Db;
  redis: Redis;
  storage: Storage;
  config: WorkerConfig;
  log: Logger;
  workerId: string;
}
