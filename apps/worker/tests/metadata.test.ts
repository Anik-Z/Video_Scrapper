import { describe, expect, it } from 'vitest';
import { buildResolveData } from '../src/extractor/metadata.js';

const input = { platform: 'youtube' as const, normalizedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' };

describe('buildResolveData', () => {
  it('offers only video heights the source has, plus audio', () => {
    const json = JSON.stringify({ title: 'T', duration: 120, formats: [{ height: 360 }, { height: 720 }] });
    const result = buildResolveData(json, input, 3600);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const ids = result.data.formats.map((f) => f.id);
    expect(ids).toEqual(['mp4-720', 'mp4-480', 'mp3-192']);
  });

  it('rejects videos over the duration cap', () => {
    const json = JSON.stringify({ duration: 7200, formats: [{ height: 1080 }] });
    expect(buildResolveData(json, input, 3600)).toEqual({ ok: false, code: 'TOO_LONG' });
  });

  it('drops non-https thumbnails', () => {
    const json = JSON.stringify({ thumbnail: 'http://169.254.169.254/x.jpg', formats: [] });
    const result = buildResolveData(json, input, 3600);
    expect(result.ok && result.data.thumbnail_url).toBe(null);
  });

  it('returns EXTRACTOR_ERROR for malformed JSON', () => {
    expect(buildResolveData('not json', input, 3600)).toEqual({ ok: false, code: 'EXTRACTOR_ERROR' });
  });
});
