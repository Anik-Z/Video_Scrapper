import type { FastifyInstance } from 'fastify';
import { healthRoutes } from './health.js';
import { platformRoutes } from './platforms.js';
import { resolveRoutes } from './resolve.js';
import { jobRoutes } from './jobs.js';
import { reportRoutes } from './reports.js';
import { statusRoutes } from './status.js';

export async function registerRoutes(app: FastifyInstance): Promise<void> {
  await app.register(healthRoutes);
  await app.register(platformRoutes);
  await app.register(resolveRoutes);
  await app.register(jobRoutes);
  await app.register(reportRoutes);
  await app.register(statusRoutes);
}
