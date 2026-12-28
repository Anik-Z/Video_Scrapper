import { createHmac } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { AppError } from '@vd/shared';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** CSRF defence for state-changing requests: browsers cannot send JSON cross-site without a CORS preflight. */
export function assertJson(req: FastifyRequest): void {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.startsWith('application/json')) {
    throw new AppError('INVALID_REQUEST', 'content-type must be application/json');
  }
}

/** Keyed hash of the client IP (docs/05, SEC-090). The raw IP is never stored. */
export function hashIp(key: string, ip: string): Buffer {
  return createHmac('sha256', key).update(ip).digest();
}

/** UTC day stamp for daily counters, e.g. 20260110. */
export function dayStamp(now = new Date()): string {
  return now.toISOString().slice(0, 10).replace(/-/g, '');
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
