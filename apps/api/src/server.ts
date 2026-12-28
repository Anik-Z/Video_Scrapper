import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import { ZodError } from 'zod';
import { AppError } from '@vd/shared';
import type { Config } from './config.js';
import type { Services } from './services.js';
import { registerRoutes } from './routes/index.js';
import { adminRoutes } from './routes/admin.js';
import './types.js';

export async function buildServer(config: Config, services: Services): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      // Never log cookies, auth headers, or the report status token (docs/05, SEC-093).
      redact: {
        paths: ['req.headers.cookie', 'req.headers.authorization', 'req.headers["x-report-token"]'],
        censor: '[redacted]',
      },
    },
    genReqId: () => randomUUID(),
    trustProxy: config.TRUST_PROXY_HOPS,
    bodyLimit: 16_384,
  });

  app.decorate('config', config);
  app.decorate('services', services);

  // CSP is set by the web app, which serves the HTML. The API returns JSON only.
  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: false });
  await app.register(cookie, { secret: config.SESSION_SECRET });

  app.addHook('onSend', async (req, reply) => {
    reply.header('X-Request-Id', req.id);
    reply.header('Cache-Control', reply.getHeader('Cache-Control') ?? 'no-store');
  });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.status).send({
        error: { code: err.code, message: err.message, request_id: req.id, retryable: err.retryable },
      });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'INVALID_REQUEST',
          message: 'Some information is missing or invalid.',
          request_id: req.id,
          retryable: false,
          fields: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        },
      });
    }
    const statusCode = (err as { statusCode?: number }).statusCode;
    if (statusCode && statusCode < 500) {
      return reply.status(400).send({
        error: { code: 'INVALID_REQUEST', message: 'Some information is missing or invalid.', request_id: req.id, retryable: false },
      });
    }
    req.log.error({ err }, 'unhandled error');
    return reply.status(500).send({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side. Please try again.',
        request_id: req.id,
        retryable: true,
      },
    });
  });

  app.setNotFoundHandler((req, reply) =>
    reply.status(404).send({ error: { code: 'ROUTE_NOT_FOUND', message: 'Not found.', request_id: req.id, retryable: false } }),
  );

  await registerRoutes(app);
  if (config.ADMIN_API_TOKEN) await app.register(adminRoutes);
  return app;
}
