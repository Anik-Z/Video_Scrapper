import { describe, expect, it } from 'vitest';
import {
  canUseRapidApiFallback,
  fetchRapidApiMedia,
  isRapidApiConfigured,
  parseRapidApiResponse,
} from '../src/extractor/rapidapi.js';

describe('RapidAPI fallback adapter', () => {
  it('is disabled when keys are missing', () => {
    expect(isRapidApiConfigured({})).toBe(false);
    expect(isRapidApiConfigured({ RAPIDAPI_KEY: 'k' })).toBe(false);
    expect(isRapidApiConfigured({ RAPIDAPI_KEY: 'k', RAPIDAPI_HOST: 'example.p.rapidapi.com' })).toBe(true);
  });

  it('only allows fallback for configured Instagram extractor errors', () => {
    const config = { RAPIDAPI_KEY: 'k', RAPIDAPI_HOST: 'provider.p.rapidapi.com' };
    expect(canUseRapidApiFallback('instagram', 'EXTRACTOR_ERROR', config)).toBe(true);
    expect(canUseRapidApiFallback('instagram', 'PRIVATE_CONTENT', config)).toBe(false);
    expect(canUseRapidApiFallback('instagram', 'AGE_RESTRICTED', config)).toBe(false);
    expect(canUseRapidApiFallback('facebook', 'EXTRACTOR_ERROR', config)).toBe(false);
    expect(canUseRapidApiFallback('instagram', 'EXTRACTOR_ERROR', config, true)).toBe(false);
    expect(canUseRapidApiFallback('instagram', 'EXTRACTOR_ERROR', {})).toBe(false);
  });

  it('extracts direct url and title', () => {
    expect(parseRapidApiResponse({ url: 'https://cdn.example.com/v.mp4', title: 'Demo' })).toEqual({
      url: 'https://cdn.example.com/v.mp4',
      title: 'Demo',
      durationSeconds: undefined,
      thumbnailUrl: undefined,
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
      durationSeconds: undefined,
      thumbnailUrl: undefined,
    });
  });

  it('rejects insecure or credential-bearing media URLs', () => {
    expect(parseRapidApiResponse({ url: 'http://cdn.example.com/reel.mp4' })).toBeNull();
    expect(parseRapidApiResponse({ url: 'https://user:pass@cdn.example.com/reel.mp4' })).toBeNull();
  });

  it('returns explicit provider failures and sends the source URL only to the configured RapidAPI host', async () => {
    let requestedUrl = '';
    const fetchImpl: typeof fetch = async (input, init) => {
      requestedUrl = String(input);
      expect(init?.redirect).toBe('error');
      return new Response(JSON.stringify({ data: { url: 'https://cdn.example.com/reel.mp4', duration: 12 } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const result = await fetchRapidApiMedia(
      'https://www.instagram.com/reel/abc/',
      { RAPIDAPI_KEY: 'test-key', RAPIDAPI_HOST: 'provider.p.rapidapi.com' },
      1000,
      fetchImpl,
    );
    expect(result).toEqual({
      ok: true,
      media: {
        url: 'https://cdn.example.com/reel.mp4',
        title: undefined,
        durationSeconds: 12,
        thumbnailUrl: undefined,
      },
    });
    expect(new URL(requestedUrl).hostname).toBe('provider.p.rapidapi.com');
    expect(new URL(requestedUrl).searchParams.get('url')).toBe('https://www.instagram.com/reel/abc/');
  });

  it('rejects provider endpoints that leave the RapidAPI origin', async () => {
    const fetchImpl: typeof fetch = async () => {
      throw new Error('fetch should not be called');
    };
    const result = await fetchRapidApiMedia(
      'https://www.instagram.com/reel/abc/',
      {
        RAPIDAPI_KEY: 'test-key',
        RAPIDAPI_HOST: 'provider.p.rapidapi.com',
        RAPIDAPI_ENDPOINT: 'https://attacker.example/download',
      },
      1000,
      fetchImpl,
    );
    expect(result).toEqual({ ok: false, reason: 'INVALID_CONFIG' });
  });

  it('reports malformed provider endpoints as configuration failures', async () => {
    const fetchImpl: typeof fetch = async () => {
      throw new Error('fetch should not be called');
    };
    const result = await fetchRapidApiMedia(
      'https://www.instagram.com/reel/abc/',
      {
        RAPIDAPI_KEY: 'test-key',
        RAPIDAPI_HOST: 'provider.p.rapidapi.com',
        RAPIDAPI_ENDPOINT: 'http://[',
      },
      1000,
      fetchImpl,
    );
    expect(result).toEqual({ ok: false, reason: 'INVALID_CONFIG' });
  });

  it('returns null for unrecognized payloads', () => {
    expect(parseRapidApiResponse(null)).toBeNull();
    expect(parseRapidApiResponse({ ok: false })).toBeNull();
  });
});
