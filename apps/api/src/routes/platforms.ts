import type { FastifyInstance } from 'fastify';
import { listPlatformStatus } from '@vd/db';
import { PLATFORM_NAMES, PLATFORMS, type Platform } from '@vd/shared';

export async function platformRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/platforms', async () => {
    const rows = await listPlatformStatus(app.services.db);
    const byId = new Map(rows.map((r) => [r.platform, r]));
    return {
      platforms: PLATFORMS.map((id: Platform) => {
        const row = byId.get(id);
        return {
          id,
          name: PLATFORM_NAMES[id],
          status: row?.status ?? 'operational',
          ...(row?.note ? { note: row.note } : {}),
        };
      }),
    };
  });
}
