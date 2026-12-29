import { z } from 'zod';
import { isRapidApiHost } from './extractor/rapidapi.js';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),

  STORAGE_ENDPOINT: z.string().url(),
  STORAGE_REGION: z.string().default('auto'),
  STORAGE_BUCKET: z.string().min(1),
  STORAGE_ACCESS_KEY_ID: z.string().min(1),
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1),

  JOB_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  MAX_DURATION_SECONDS: z.coerce.number().int().min(10).max(14_400).default(3600),
  MAX_FILE_BYTES: z.coerce.number().int().min(1_000_000).default(1_073_741_824),
  YTDLP_PATH: z.string().min(1).default('yt-dlp'),
  YTDLP_COOKIES_FILE: z.string().min(1).optional(),
  RAPIDAPI_KEY: z.string().min(1).optional(),
  RAPIDAPI_HOST: z.string().min(1).optional(),
  RAPIDAPI_ENDPOINT: z.string().min(1).optional(),
  EXTRACTOR_TIMEOUT_MS: z.coerce.number().int().min(10_000).default(600_000),
  RESOLVE_TIMEOUT_MS: z.coerce.number().int().min(5_000).default(30_000),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(16).default(2),
  TMP_DIR: z.string().min(1).default('/tmp/vd-work'),
});

export type WorkerConfig = z.infer<typeof schema>;

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid worker configuration: ${names}`);
  }
  if (Boolean(parsed.data.RAPIDAPI_KEY) !== Boolean(parsed.data.RAPIDAPI_HOST)) {
    throw new Error('Invalid worker configuration: RAPIDAPI_KEY and RAPIDAPI_HOST must be set together');
  }
  if (parsed.data.RAPIDAPI_HOST && !isRapidApiHost(parsed.data.RAPIDAPI_HOST)) {
    throw new Error('Invalid worker configuration: RAPIDAPI_HOST must be a RapidAPI host');
  }
  return parsed.data;
}
