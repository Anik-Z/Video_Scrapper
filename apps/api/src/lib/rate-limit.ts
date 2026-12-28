import type { Redis } from 'ioredis';

export interface RateResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

/**
 * Fixed-window counter in Redis. INCR, EXPIRE NX, and TTL run in one MULTI,
 * so a crash cannot leave a counter without an expiry.
 */
export async function consume(redis: Redis, key: string, limit: number, windowSeconds: number): Promise<RateResult> {
  const results = await redis
    .multi()
    .incr(key)
    .call('EXPIRE', key, windowSeconds, 'NX')
    .call('TTL', key)
    .exec();
  const count = Number(results?.[0]?.[1] ?? 0);
  const ttl = Number(results?.[2]?.[1] ?? windowSeconds);
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    resetSeconds: ttl > 0 ? ttl : windowSeconds,
  };
}
