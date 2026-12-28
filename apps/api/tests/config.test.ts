import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('fails when required secrets are missing, naming variables but not values', () => {
    expect(() => loadConfig({ DATABASE_URL: 'postgres://secret-value' })).toThrowError(/SESSION_SECRET/);
    try {
      loadConfig({ DATABASE_URL: 'postgres://secret-value' });
    } catch (err) {
      expect((err as Error).message).not.toContain('secret-value');
    }
  });
});
