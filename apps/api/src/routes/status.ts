import type { FastifyInstance } from 'fastify';
import { listPlatformStatus } from '@vd/db';
import { EXTRACTOR_STATUS_KEY, PLATFORM_NAMES, PLATFORMS, type ExtractorStatus, type StatusView } from '@vd/shared';

const CHECK_TIMEOUT_MS = 1500;

/** Resolves to the fallback if the check is slow, so a dead dependency cannot hang the page. */
function within<T>(work: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), CHECK_TIMEOUT_MS);
  });
  return Promise.race([work.catch(() => fallback), timeout]).finally(() => clearTimeout(timer));
}

/** Aggregated health for the public status page. Never exposes internal hostnames or errors. */
export async function statusRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/status', async (_req, reply) => {
    const { db, redis, downloadQueue } = app.services;

    const database = await within(db.query('SELECT 1').then(() => 'ok' as const), 'down' as const);
    const redisState = await within(redis.ping().then(() => 'ok' as const), 'down' as const);

    const queue: StatusView['components']['queue'] = await within(
      downloadQueue.getJobCounts('waiting', 'active', 'failed').then((counts) => ({
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        failed: counts.failed ?? 0,
      })),
      null,
    );

    const extractorRaw = await within(redis.get(EXTRACTOR_STATUS_KEY), null);
    const extractor = extractorRaw ? (JSON.parse(extractorRaw) as ExtractorStatus) : null;

    const platformRows = await within(listPlatformStatus(db), []);
    const byId = new Map(platformRows.map((r) => [r.platform, r]));
    const platforms = PLATFORMS.map((id) => {
      const row = byId.get(id);
      return {
        id,
        name: PLATFORM_NAMES[id],
        status: row?.status ?? ('operational' as const),
        ...(row?.note ? { note: row.note } : {}),
      };
    });

    const down = database === 'down' || redisState === 'down';
    const degraded = !down && (extractor?.outdated ?? true);
    const view: StatusView = {
      status: down ? 'down' : degraded ? 'degraded' : 'ok',
      checked_at: new Date().toISOString(),
      components: { api: 'ok', database, redis: redisState, queue },
      extractor,
      platforms,
    };
    return reply.header('Cache-Control', 'no-store').send(view);
  });
}
