import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  AppError,
  FORMATS,
  isFormatId,
  jobCreateRequestSchema,
  resolveResultKey,
  sha256Bytes,
  sha256Hex,
  toPublicError,
  validateSourceUrl,
  type ErrorCode,
  type FormatId,
  type JobView,
} from '@vd/shared';
import { createJob, getJob, isBlocked, transitionJob, type JobRow } from '@vd/db';
import { getOrCreateSession, readSession } from '../lib/session.js';
import { consume } from '../lib/rate-limit.js';
import { assertJson, dayStamp, hashIp, UUID_RE } from '../lib/util.js';

const idParam = z.object({ id: z.string().regex(UUID_RE) });
const cachedFallbackSchema = z.object({
  status: z.literal('ok'),
  data: z.object({
    normalized_url: z.string(),
    formats: z.array(z.object({ id: z.string() })),
  }),
  fallback_media_url: z.string().url(),
}).passthrough();

async function readFallbackMediaUrl(
  redis: FastifyInstance['services']['redis'],
  hash: string,
  normalizedUrl: string,
  formatId: FormatId,
): Promise<string | undefined> {
  const raw = await redis.get(resolveResultKey(hash));
  if (!raw) return undefined;
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || !('fallback_media_url' in parsed)) return undefined;

  const cached = cachedFallbackSchema.safeParse(parsed);
  if (!cached.success) throw new AppError('INTERNAL_ERROR', 'invalid fallback resolve cache');
  if (cached.data.data.normalized_url !== normalizedUrl) return undefined;
  if (!cached.data.data.formats.some((format) => format.id === formatId)) {
    throw new AppError('INVALID_REQUEST', 'format is not available for this resolved video');
  }

  const mediaUrl = new URL(cached.data.fallback_media_url);
  if (mediaUrl.protocol !== 'https:' || mediaUrl.username || mediaUrl.password) {
    throw new AppError('INTERNAL_ERROR', 'invalid fallback media URL');
  }
  return mediaUrl.toString();
}

function toJobView(job: JobRow, now = new Date()): JobView {
  const expired = job.expires_at !== null && job.expires_at <= now;
  return {
    job_id: job.id,
    status: job.status,
    progress_percent: job.progress_percent,
    created_at: job.created_at.toISOString(),
    ready_at: job.ready_at?.toISOString() ?? null,
    expires_at: job.expires_at?.toISOString() ?? null,
    error: job.status === 'failed' && job.error_code ? toPublicError(job.error_code as ErrorCode) : null,
    download_url: job.status === 'ready' && !expired ? `/v1/jobs/${job.id}/download` : null,
  };
}

/** Returns the job only if it belongs to the caller's session (SEC-040, SEC-041). */
async function findOwnedJob(app: FastifyInstance, req: FastifyRequest, id: string): Promise<JobRow> {
  const sid = readSession(req);
  if (!sid) throw new AppError('JOB_NOT_FOUND');
  const job = await getJob(app.services.db, id);
  if (!job || job.session_id !== sid) throw new AppError('JOB_NOT_FOUND');
  return job;
}

function downloadFilename(job: JobRow): string {
  const format = isFormatId(job.format_id) ? FORMATS[job.format_id] : null;
  return `${job.platform}-${job.format_id}.${format?.container ?? 'bin'}`;
}

export async function jobRoutes(app: FastifyInstance): Promise<void> {
  const { config } = app;

  app.post('/v1/jobs', async (req, reply: FastifyReply) => {
    assertJson(req);
    if (!config.DOWNLOADS_ENABLED) throw new AppError('SERVICE_UNAVAILABLE');

    const body = jobCreateRequestSchema.parse(req.body);
    const source = validateSourceUrl(body.url);
    const hash = sha256Hex(source.normalizedUrl);
    if (body.resolve_id && body.resolve_id !== hash) {
      throw new AppError('INVALID_REQUEST', 'resolve_id does not match url');
    }
    if (await isBlocked(app.services.db, sha256Bytes(source.normalizedUrl))) throw new AppError('BLOCKED');

    const sid = getOrCreateSession(req, reply, config);

    // Idempotency-Key replay (docs/03, section 6). Scoped to the session.
    const idemHeader = req.headers['idempotency-key'];
    let idemKey: string | null = null;
    if (typeof idemHeader === 'string') {
      if (!UUID_RE.test(idemHeader)) throw new AppError('INVALID_REQUEST', 'bad idempotency key');
      idemKey = `idem:${sid}:${idemHeader}`;
      const cached = await app.services.redis.get(idemKey);
      if (cached) return reply.status(202).send(JSON.parse(cached));
    }

    const day = dayStamp();
    const ipHash = hashIp(config.IP_HASH_KEY, req.ip);
    const [byIp, bySession] = await Promise.all([
      consume(app.services.redis, `rl:jobs:ip:${ipHash.toString('hex')}:${source.platform}:${day}`, config.RATE_LIMIT_FREE_JOBS_PER_DAY, 86_400),
      consume(app.services.redis, `rl:jobs:sid:${sid}:${source.platform}:${day}`, config.RATE_LIMIT_FREE_JOBS_PER_DAY, 86_400),
    ]);
    const limit = byIp.remaining <= bySession.remaining ? byIp : bySession;
    reply.header('RateLimit-Limit', limit.limit);
    reply.header('RateLimit-Remaining', limit.remaining);
    reply.header('RateLimit-Reset', limit.resetSeconds);
    if (!byIp.allowed || !bySession.allowed) throw new AppError('RATE_LIMITED');

    const mediaUrl = body.resolve_id
      ? await readFallbackMediaUrl(app.services.redis, hash, source.normalizedUrl, body.format_id)
      : undefined;
    if (body.format_id === 'mp4-source' && !mediaUrl) {
      throw new AppError('INVALID_REQUEST', 'source quality is only available for fallback-resolved videos');
    }

    const job = await createJob(app.services.db, {
      platform: source.platform,
      sourceUrl: source.normalizedUrl,
      sourceUrlHash: sha256Bytes(source.normalizedUrl),
      formatId: body.format_id,
      sessionId: sid,
      ipHash,
    });

    await app.services.downloadQueue.add(
      'download',
      mediaUrl ? { jobId: job.id, media_url: mediaUrl } : { jobId: job.id },
      {
        jobId: job.id,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5_000 },
        removeOnComplete: true,
        removeOnFail: { age: 86_400 },
      },
    );

    const response = {
      job_id: job.id,
      status: 'queued',
      created_at: job.created_at.toISOString(),
      status_url: `/v1/jobs/${job.id}`,
    };
    if (idemKey) await app.services.redis.set(idemKey, JSON.stringify(response), 'EX', 86_400);
    return reply.status(202).send(response);
  });

  app.get<{ Params: { id: string } }>('/v1/jobs/:id', async (req) => {
    const { id } = idParam.parse(req.params);
    const job = await findOwnedJob(app, req, id);
    return toJobView(job);
  });

  app.get<{ Params: { id: string } }>('/v1/jobs/:id/download', async (req, reply) => {
    const { id } = idParam.parse(req.params);
    const job = await findOwnedJob(app, req, id);

    if (job.status === 'expired') throw new AppError('JOB_EXPIRED');
    if (job.status !== 'ready') throw new AppError('JOB_NOT_READY');
    if (!job.expires_at || job.expires_at <= new Date() || !job.storage_key) throw new AppError('JOB_EXPIRED');

    const url = await app.services.storage.signedDownloadUrl(
      job.storage_key,
      downloadFilename(job),
      config.SIGNED_URL_TTL_SECONDS,
    );
    // Short-lived, per-request signed URL. Never cache the redirect.
    return reply.code(302).header('Cache-Control', 'no-store').header('Location', url).send();
  });

  app.delete<{ Params: { id: string } }>('/v1/jobs/:id', async (req, reply) => {
    const { id } = idParam.parse(req.params);
    const job = await findOwnedJob(app, req, id);

    if (job.status === 'queued' || job.status === 'processing') {
      const cancelled = await transitionJob(app.services.db, {
        id,
        from: [job.status],
        to: 'cancelled',
        reason: 'user_cancelled',
        actor: 'api',
      });
      if (cancelled) await app.services.downloadQueue.remove(id).catch(() => undefined);
    } else if (job.status === 'ready' && job.storage_key) {
      await app.services.storage.deleteObject(job.storage_key);
      await transitionJob(app.services.db, {
        id,
        from: ['ready'],
        to: 'expired',
        patch: { storage_key: null },
        reason: 'user_deleted',
        actor: 'api',
      });
    }
    return reply.status(204).send();
  });
}
