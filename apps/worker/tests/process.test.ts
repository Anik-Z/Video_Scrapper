import { afterEach, describe, expect, it, vi } from 'vitest';
import { childEnv } from '../src/lib/process.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('extractor process environment', () => {
  it('passes Windows APPDATA for user-installed tools without forwarding app credentials', () => {
    vi.stubEnv('APPDATA', 'C:\\Users\\test\\AppData\\Roaming');
    vi.stubEnv('DATABASE_URL', 'postgres://secret');
    vi.stubEnv('REDIS_URL', 'redis://secret');

    const env = childEnv(process.cwd());

    expect(env.APPDATA).toBe(process.platform === 'win32' ? process.env.APPDATA : undefined);
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.REDIS_URL).toBeUndefined();
  });
});
