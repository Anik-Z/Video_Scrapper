import { describe, expect, it } from 'vitest';
import { mapYtDlpError } from '../src/extractor/error-map.js';

describe('mapYtDlpError', () => {
  it.each([
    ['ERROR: [youtube] abc: Sign in to confirm your age. This video may be inappropriate', 'AGE_RESTRICTED'],
    ['ERROR: [instagram] ABC: This video is private', 'PRIVATE_CONTENT'],
    ['ERROR: Video unavailable. This video is private', 'PRIVATE_CONTENT'],
    ['ERROR: [youtube] xyz: The uploader has not made this video available in your country', 'GEO_BLOCKED'],
    ['ERROR: unable to download webpage: HTTP Error 429: Too Many Requests', 'PLATFORM_RATE_LIMITED'],
    ['ERROR: Unsupported URL: https://example.com', 'UNSUPPORTED_URL'],
    ['ERROR: [tiktok] 1: Video unavailable', 'NOT_FOUND'],
    ['ERROR: File is larger than max-filesize (1073741824 bytes)', 'TOO_LARGE'],
    ['ERROR: something nobody has seen before', 'EXTRACTOR_ERROR'],
    ['', 'EXTRACTOR_ERROR'],
  ])('maps %j to %s', (stderr, code) => {
    expect(mapYtDlpError(stderr)).toBe(code);
  });
});
