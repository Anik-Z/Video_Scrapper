import { describe, expect, it } from 'vitest';
import { mapYtDlpError } from '../src/extractor/error-map.js';

describe('mapYtDlpError', () => {
  it.each([
    ['ERROR: [youtube] abc: Sign in to confirm your age. This video may be inappropriate', 'AGE_RESTRICTED'],
    ['ERROR: [instagram] ABC: This video is private', 'PRIVATE_CONTENT'],
    ["ERROR: [Instagram] DgSUqd6M-kM: This content isn't available to everyone: It can't be seen by certain audiences.", 'PRIVATE_CONTENT'],
    ['ERROR: [Instagram] DhgEWY1t20u: Instagram sent an empty media response. Check if this post is accessible in your browser without being logged-in. If it is not, then use --cookies-from-browser or --cookies for the authentication.', 'EXTRACTOR_ERROR'],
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
