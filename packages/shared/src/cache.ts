// Redis key names shared by the API (reads) and the worker (writes).
export const RESOLVE_CACHE_TTL_SECONDS = 1800;
export const RESOLVE_ERROR_TTL_SECONDS = 60;

export function resolveResultKey(hash: string): string {
  return `resolve:v1:${hash}`;
}

/** Written by the worker on startup and every 10 minutes; read by GET /v1/status. */
export const EXTRACTOR_STATUS_KEY = 'system:extractor:v1';
export const EXTRACTOR_STATUS_TTL_SECONDS = 1800;
/** Warn when the extractor is older than this many days (platform changes break old versions). */
export const EXTRACTOR_MAX_AGE_DAYS = 45;
