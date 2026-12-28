import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { loadConfig } from '../src/config.js';
import { buildServer } from '../src/server.js';
import type { Services } from '../src/services.js';

// These tests cover behavior that is decided before any database or Redis call.
// Integration tests with real Postgres and Redis live in tests/integration (phase 2).
const env = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgres://unused',
  REDIS_URL: 'redis://unused',
  SESSION_SECRET: 'x'.repeat(40),
  IP_HASH_KEY: 'y'.repeat(40),
  STORAGE_ENDPOINT: 'http://localhost:9000',
  STORAGE_BUCKET: 'test',
  STORAGE_ACCESS_KEY_ID: 'a',
  STORAGE_SECRET_ACCESS_KEY: 'b',
};

let app: FastifyInstance;

beforeAll(async () => {
  const config = loadConfig(env);
  app = await buildServer(config, {} as unknown as Services);
});

afterAll(async () => {
  await app.close();
});

describe('health', () => {
  it('returns ok without touching dependencies', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    expect(res.headers['x-request-id']).toBeTruthy();
  });
});

describe('resolve validation', () => {
  it('rejects non-JSON content type (CSRF defence)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/resolve',
      headers: { 'content-type': 'text/plain' },
      payload: 'url=https://youtu.be/dQw4w9WgXcQ',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('INVALID_REQUEST');
  });

  it('rejects an unsupported host with the documented code', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/resolve',
      headers: { 'content-type': 'application/json' },
      payload: { url: 'https://example.com/video' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('UNSUPPORTED_URL');
  });

  it('rejects a private IP literal without leaking internal detail', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/resolve',
      headers: { 'content-type': 'application/json' },
      payload: { url: 'https://169.254.169.254/latest/meta-data' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('INVALID_URL');
    expect(JSON.stringify(res.json())).not.toMatch(/169\.254|metadata|host not allowlisted/);
  });
});

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/nope' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('ROUTE_NOT_FOUND');
  });
});
