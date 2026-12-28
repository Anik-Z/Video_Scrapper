import type { FastifyInstance, FastifyReply } from 'fastify';
import { isBlocked } from '@vd/db';
import {
  AppError,
  resolveRequestSchema,
  resolveResultKey,
  sha256Bytes,
  sha256Hex,
  validateSourceUrl,
  type ResolveResult,
} from '@vd/shared';
import { assertJson, sleep } from '../lib/util.js';


const TOKEN_RE = /^[a-f0-9]{64}$/;
const POLL_INTERVAL_MS = 250;

async function readResult(app: FastifyInstance, key: string): Promise<ResolveResult | null> {
  const raw = await app.services.redis.get(key);
  return raw ? (JSON.parse(raw) as ResolveResult) : null;
}

async function waitForResult(app: FastifyInstance, key: string, waitMs: number): Promise<ResolveResult | null> {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const result = await readResult(app, key);
    if (result) return result;
    if (Date.now() >= deadline) return null;
    await sleep(POLL_INTERVAL_MS);
  }
}

function respond(reply: FastifyReply, result: ResolveResult) {
  if (result.status === 'error') throw new AppError(result.code);
  return reply.status(200).send(result.data);
}

export async function resolveRoutes(app: FastifyInstance): Promise<void> {
  app.post('/v1/resolve', async (req, reply) => {
    assertJson(req);
    const body = resolveRequestSchema.parse(req.body);
    const source = validateSourceUrl(body.url);
    const hash = sha256Hex(source.normalizedUrl);

    if (await isBlocked(app.services.db, sha256Bytes(source.normalizedUrl))) {
      throw new AppError('BLOCKED');
    }

    const key = resolveResultKey(hash);
    const cached = await readResult(app, key);
    if (cached) return respond(reply, cached);

    // jobId dedupes concurrent lookups for the same URL.
    await app.services.resolveQueue.add(
      'resolve',
      { url: source.normalizedUrl, platform: source.platform },
      { jobId: `resolve-${hash}`, attempts: 1, removeOnComplete: true, removeOnFail: true },
    );

    const result = await waitForResult(app, key, app.config.RESOLVE_WAIT_MS);
    if (result) return respond(reply, result);

    return reply.status(202).send({ status: 'pending', pending_token: hash, retry_after_seconds: 2 });
  });

  app.get<{ Params: { token: string } }>('/v1/resolve/:token', async (req, reply) => {
    if (!TOKEN_RE.test(req.params.token)) throw new AppError('INVALID_REQUEST', 'bad token');
    const result = await readResult(app, resolveResultKey(req.params.token));
    if (result) return respond(reply, result);
    return reply.status(202).send({ status: 'pending', pending_token: req.params.token, retry_after_seconds: 2 });
  });
}
