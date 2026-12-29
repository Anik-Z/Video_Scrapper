import { z } from 'zod';
import {
  FORMAT_IDS,
  FORMATS,
  type FormatId,
  type FormatOption,
  type Platform,
  type ResolveData,
} from '@vd/shared';

// Only the fields we use. Everything else from yt-dlp is discarded.
const extractorInfo = z
  .object({
    title: z.string().nullish(),
    duration: z.number().nonnegative().nullish(),
    thumbnail: z.string().nullish(),
    formats: z.array(z.object({ height: z.number().nullish() }).passthrough()).nullish(),
  })
  .passthrough();

export type MetadataResult = { ok: true; data: Omit<ResolveData, 'resolve_id'> } | { ok: false; code: 'TOO_LONG' | 'EXTRACTOR_ERROR' };

export function buildResolveData(
  rawJson: string,
  input: { platform: Platform; normalizedUrl: string },
  maxDurationSeconds: number,
): MetadataResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, code: 'EXTRACTOR_ERROR' };
  }
  const info = extractorInfo.safeParse(parsed);
  if (!info.success) return { ok: false, code: 'EXTRACTOR_ERROR' };

  const duration = info.data.duration ?? null;
  if (duration !== null && duration > maxDurationSeconds) return { ok: false, code: 'TOO_LONG' };

  // Offer only video heights the source actually has. Fall back to the lowest tier if none are known.
  const heights = (info.data.formats ?? [])
    .map((f) => f.height)
    .filter((h): h is number => typeof h === 'number');
  const maxHeight = heights.length > 0 ? Math.max(...heights) : Number.POSITIVE_INFINITY;

  const videoIds = FORMAT_IDS.filter(
    (id) => id !== 'mp4-source' && FORMATS[id].type === 'video' && (FORMATS[id].height ?? 0) <= maxHeight,
  );
  const chosenVideo: FormatId[] = videoIds.length > 0 ? videoIds : ['mp4-480'];
  const selected: FormatId[] = [...chosenVideo, 'mp3-192'];
  const formats: FormatOption[] = selected.map((id: FormatId) => ({
    id,
    label: FORMATS[id].label,
    type: FORMATS[id].type,
    container: FORMATS[id].container,
  }));

  return {
    ok: true,
    data: {
      platform: input.platform,
      normalized_url: input.normalizedUrl,
      title: info.data.title ? info.data.title.slice(0, 300) : null,
      duration_seconds: duration !== null ? Math.round(duration) : null,
      thumbnail_url: safeHttpsUrl(info.data.thumbnail),
      formats,
    },
  };
}

export function buildRapidApiResolveData(
  media: { title?: string; durationSeconds?: number; thumbnailUrl?: string },
  input: { platform: Platform; normalizedUrl: string },
  maxDurationSeconds: number,
): MetadataResult {
  const duration = media.durationSeconds ?? null;
  if (duration !== null && duration > maxDurationSeconds) return { ok: false, code: 'TOO_LONG' };

  return {
    ok: true,
    data: {
      platform: input.platform,
      normalized_url: input.normalizedUrl,
      title: media.title ? media.title.slice(0, 300) : null,
      duration_seconds: duration !== null ? Math.round(duration) : null,
      thumbnail_url: safeHttpsUrl(media.thumbnailUrl),
      formats: [{
        id: 'mp4-source',
        label: FORMATS['mp4-source'].label,
        type: 'video',
        container: 'mp4',
      }],
    },
  };
}

function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}
