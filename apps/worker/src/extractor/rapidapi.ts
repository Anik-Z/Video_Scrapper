// Optional fallback for public Instagram posts. Never use cookies or authenticate with the provider.
import type { ErrorCode, Platform } from '@vd/shared';

export interface RapidApiConfig {
  RAPIDAPI_KEY?: string;
  RAPIDAPI_HOST?: string;
  RAPIDAPI_ENDPOINT?: string;
}

export interface RapidApiMedia {
  url: string;
  title?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
}

export type RapidApiFailureReason =
  | 'NOT_CONFIGURED'
  | 'INVALID_CONFIG'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT';

export type RapidApiResult =
  | { ok: true; media: RapidApiMedia }
  | { ok: false; reason: RapidApiFailureReason; status?: number };

export function isRapidApiHost(host: string): boolean {
  return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+p\.rapidapi\.com$/i.test(host);
}

function parseHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 8192) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function parseMedia(value: unknown, parent?: Record<string, unknown>): RapidApiMedia | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  const url = parseHttpsUrl(obj.url) ?? parseHttpsUrl(obj.video_url);
  if (url) {
    const durationValue = obj.duration_seconds ?? obj.duration ?? parent?.duration_seconds ?? parent?.duration;
    const durationNumber = typeof durationValue === 'number'
      ? durationValue
      : typeof durationValue === 'string' && durationValue.trim() !== ''
        ? Number(durationValue)
        : NaN;
    return {
      url,
      title: typeof obj.title === 'string' ? obj.title : typeof parent?.title === 'string' ? parent.title : undefined,
      durationSeconds: Number.isFinite(durationNumber) && durationNumber >= 0 ? durationNumber : undefined,
      thumbnailUrl: typeof obj.thumbnail === 'string'
        ? obj.thumbnail
        : typeof parent?.thumbnail === 'string'
          ? parent.thumbnail
          : undefined,
    };
  }

  if (Array.isArray(obj.medias)) {
    for (const candidate of obj.medias) {
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
      const item = candidate as Record<string, unknown>;
      const kind = typeof item.type === 'string' ? item.type.toLowerCase() : '';
      const extension = typeof item.extension === 'string' ? item.extension.toLowerCase() : '';
      if (kind.includes('audio') || extension === 'mp3') continue;
      const parsed = parseMedia(item, obj);
      if (parsed) return parsed;
    }
  }

  if (obj.data && typeof obj.data === 'object') return parseMedia(obj.data, obj);
  return null;
}

/**
 * Extracts a playable media URL from common RapidAPI downloader response shapes.
 */
export function parseRapidApiResponse(payload: unknown): RapidApiMedia | null {
  return parseMedia(payload);
}

export function isRapidApiConfigured(config: RapidApiConfig): config is Required<Pick<RapidApiConfig, 'RAPIDAPI_KEY' | 'RAPIDAPI_HOST'>> & RapidApiConfig {
  return Boolean(
    config.RAPIDAPI_KEY &&
    config.RAPIDAPI_HOST &&
    isRapidApiHost(config.RAPIDAPI_HOST),
  );
}

export function canUseRapidApiFallback(
  platform: Platform,
  errorCode: ErrorCode,
  config: RapidApiConfig,
  cookiesConfigured = false,
): boolean {
  return platform === 'instagram' && errorCode === 'EXTRACTOR_ERROR' && !cookiesConfigured && isRapidApiConfigured(config);
}

/**
 * Calls the configured RapidAPI endpoint. The caller must log and handle explicit failures.
 */
export async function fetchRapidApiMedia(
  sourceUrl: string,
  config: RapidApiConfig,
  timeoutMs = 15_000,
  fetchImpl: typeof fetch = fetch,
): Promise<RapidApiResult> {
  if (!config.RAPIDAPI_KEY || !config.RAPIDAPI_HOST) return { ok: false, reason: 'NOT_CONFIGURED' };
  if (!isRapidApiConfigured(config)) return { ok: false, reason: 'INVALID_CONFIG' };

  const endpoint = config.RAPIDAPI_ENDPOINT ?? '/download';
  const base = new URL(`https://${config.RAPIDAPI_HOST}`);
  let target: URL;
  try {
    target = new URL(endpoint, base);
  } catch {
    return { ok: false, reason: 'INVALID_CONFIG' };
  }
  if (
    target.protocol !== 'https:' ||
    target.origin !== base.origin ||
    target.username ||
    target.password
  ) {
    return { ok: false, reason: 'INVALID_CONFIG' };
  }
  target.searchParams.set('url', sourceUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(target.toString(), {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': config.RAPIDAPI_KEY,
        'X-RapidAPI-Host': config.RAPIDAPI_HOST,
      },
      signal: controller.signal,
      redirect: 'error',
    });
    if (!res.ok) return { ok: false, reason: 'HTTP_ERROR', status: res.status };
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      return { ok: false, reason: 'INVALID_RESPONSE', status: res.status };
    }
    const media = parseRapidApiResponse(json);
    return media ? { ok: true, media } : { ok: false, reason: 'INVALID_RESPONSE', status: res.status };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? 'TIMEOUT' : 'NETWORK_ERROR' };
  } finally {
    clearTimeout(timer);
  }
}
