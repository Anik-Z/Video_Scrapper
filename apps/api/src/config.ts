import { z } from 'zod';

const booleanFlag = (fallback: 'true' | 'false') =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((value) => value === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  IP_HASH_KEY: z.string().min(32),

  STORAGE_ENDPOINT: z.string().url(),
  STORAGE_REGION: z.string().default('auto'),
  STORAGE_BUCKET: z.string().min(1),
  STORAGE_ACCESS_KEY_ID: z.string().min(1),
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1),

  JOB_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(30).max(900).default(300),
  RATE_LIMIT_FREE_JOBS_PER_DAY: z.coerce.number().int().min(0).default(5),
  RESOLVE_WAIT_MS: z.coerce.number().int().min(0).max(15_000).default(8_000),
  DOWNLOADS_ENABLED: booleanFlag('true'),

  MAIL_DRIVER: z.enum(['log', 'smtp']).default('log'),
  MAIL_FROM: z.string().default('Clipsave <no-reply@example.com>'),
  SMTP_URL: z.string().optional(),
  MAIL_LOG_BODY: booleanFlag('true'),

  /** Bearer token for the internal admin API. Admin routes are not registered when unset. */
  ADMIN_API_TOKEN: z.string().min(32).optional(),
});

export type Config = z.infer<typeof schema>;

/** Validates environment at startup. Logs variable names only, never values. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid API configuration: ${names}`);
  }
  return parsed.data;
}
