import type { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/v1/health', async () => ({ status: 'ok' }));

  app.get('/v1/health/ready', async (_req, reply) => {
    const ok = await app.services.ready();
    return reply.status(ok ? 200 : 503).send({ status: ok ? 'ready' : 'unavailable' });
  });
}
