import { AppError } from './errors.js';
import { platformForHost, type Platform } from './platforms.js';

export const MAX_URL_LENGTH = 2048;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;

export interface SourceUrl {
  platform: Platform;
  hostname: string;
  /** Canonical form. Tracking parameters and fragments are removed. */
  normalizedUrl: string;
}

/**
 * Validates a user-supplied video URL (docs/05, SEC-010 to SEC-011).
 * Pure function: no network access. DNS checks happen in the worker.
 */
export function validateSourceUrl(raw: unknown): SourceUrl {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_URL_LENGTH) {
    throw new AppError('INVALID_URL', 'length or type');
  }
  // Reject whitespace and control characters outright (the control range is the point of this check).
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0020\u007f]/.test(raw)) throw new AppError('INVALID_URL', 'control or whitespace');

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new AppError('INVALID_URL', 'unparseable');
  }
  if (parsed.protocol !== 'https:') throw new AppError('INVALID_URL', 'scheme');
  if (parsed.username !== '' || parsed.password !== '') throw new AppError('INVALID_URL', 'userinfo');
  if (parsed.port !== '' && parsed.port !== '443') throw new AppError('INVALID_URL', 'port');

  const hostname = parsed.hostname.toLowerCase();
  if (isIpLiteral(hostname)) throw new AppError('INVALID_URL', 'ip literal');

  const platform = platformForHost(hostname);
  if (!platform) throw new AppError('UNSUPPORTED_URL', 'host not allowlisted');

  return { platform, hostname, normalizedUrl: normalize(parsed, platform, hostname) };
}

function isIpLiteral(hostname: string): boolean {
  return hostname.startsWith('[') || hostname.includes(':') || /^[0-9.]+$/.test(hostname) || /^0x/i.test(hostname);
}

function normalize(url: URL, platform: Platform, hostname: string): string {
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const out = new URL(`https://${hostname}${path}`);
  if (platform === 'youtube') {
    const videoId = url.searchParams.get('v');
    if (videoId && YOUTUBE_ID.test(videoId)) out.searchParams.set('v', videoId);
  }
  return out.toString();
}
