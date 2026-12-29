// Optional RapidAPI fallback adapter for platforms that block unauthenticated yt-dlp
// (e.g., Instagram/Facebook). Disabled unless RAPIDAPI_KEY and RAPIDAPI_HOST are set.

export interface RapidApiConfig {
  RAPIDAPI_KEY?: string;
  RAPIDAPI_HOST?: string;
  RAPIDAPI_ENDPOINT?: string;
}

export interface RapidApiMedia {
  url: string;
  title?: string;
}

/**
 * Extracts a playable media URL from common RapidAPI downloader response shapes.
 */
export function parseRapidApiResponse(payload: unknown): RapidApiMedia | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;

  const title = typeof obj.title === 'string' ? obj.title : undefined;

  if (typeof obj.url === 'string' && obj.url.startsWith('http')) {
    return { url: obj.url, title };
  }
  if (typeof obj.video_url === 'string' && obj.video_url.startsWith('http')) {
    return { url: obj.video_url, title };
  }
  if (Array.isArray(obj.medias)) {
    const first = obj.medias.find(
      (m): m is Record<string, unknown> => !!m && typeof m === 'object' && typeof (m as Record<string, unknown>).url === 'string',
    );
    if (first && (first.url as string).startsWith('http')) {
      return { url: first.url as string, title };
    }
  }
  if (obj.data && typeof obj.data === 'object') {
    return parseRapidApiResponse(obj.data);
  }
  return null;
}

export function isRapidApiConfigured(config: RapidApiConfig): config is Required<Pick<RapidApiConfig, 'RAPIDAPI_KEY' | 'RAPIDAPI_HOST'>> & RapidApiConfig {
  return Boolean(config.RAPIDAPI_KEY && config.RAPIDAPI_HOST);
}

/**
 * Calls the configured RapidAPI downloader endpoint as a fallback when yt-dlp fails.
 * Returns null if RapidAPI is not configured or does not return a playable URL.
 */
export async function fetchRapidApiMedia(sourceUrl: string, config: RapidApiConfig, timeoutMs = 15_000): Promise<RapidApiMedia | null> {
  if (!isRapidApiConfigured(config)) return null;

  const endpoint = config.RAPIDAPI_ENDPOINT ?? '/download';
  const target = new URL(endpoint, `https://${config.RAPIDAPI_HOST}`);
  target.searchParams.set('url', sourceUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(target.toString(), {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': config.RAPIDAPI_KEY,
        'X-RapidAPI-Host': config.RAPIDAPI_HOST,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    return parseRapidApiResponse(json);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
