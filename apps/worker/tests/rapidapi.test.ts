import { describe, expect, it } from 'vitest';
import { isRapidApiConfigured, parseRapidApiResponse } from '../src/extractor/rapidapi.js';

describe('RapidAPI fallback adapter', () => {
  it('is disabled when keys are missing', () => {
    expect(isRapidApiConfigured({})).toBe(false);
    expect(isRapidApiConfigured({ RAPIDAPI_KEY: 'k' })).toBe(false);
    expect(isRapidApiConfigured({ RAPIDAPI_KEY: 'k', RAPIDAPI_HOST: 'example.p.rapidapi.com' })).toBe(true);
  });

  it('extracts direct url and title', () => {
    expect(parseRapidApiResponse({ url: 'https://cdn.example.com/v.mp4', title: 'Demo' })).toEqual({
      url: 'https://cdn.example.com/v.mp4',
      title: 'Demo',
    });
  });

  it('extracts nested data.medias[0].url', () => {
    expect(
      parseRapidApiResponse({
        data: {
          title: 'Reel',
          medias: [{ url: 'https://cdn.example.com/reel.mp4' }],
        },
      }),
    ).toEqual({
      url: 'https://cdn.example.com/reel.mp4',
      title: 'Reel',
    });
  });

  it('returns null for unrecognized payloads', () => {
    expect(parseRapidApiResponse(null)).toBeNull();
    expect(parseRapidApiResponse({ ok: false })).toBeNull();
  });
});
