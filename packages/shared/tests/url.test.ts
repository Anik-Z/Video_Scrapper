import { describe, expect, it } from 'vitest';
import { validateSourceUrl } from '../src/client.js';
import { AppError } from '../src/errors.js';

describe('validateSourceUrl', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.instagram.com/reel/ABC123xyz/',
    'https://www.facebook.com/watch/?v=123456789',
    'https://fb.watch/abcDEF/',
    'https://www.tiktok.com/@user/video/7300000000000000000',
    'https://vm.tiktok.com/ZMabc123/',
  ])('accepts %s', (url) => {
    expect(() => validateSourceUrl(url)).not.toThrow();
  });

  it('strips tracking parameters and keeps only the YouTube video id', () => {
    const result = validateSourceUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10&utm_source=x#frag');
    expect(result.normalizedUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(result.platform).toBe('youtube');
  });

  it.each([
    ['http scheme', 'http://www.youtube.com/watch?v=dQw4w9WgXcQ', 'INVALID_URL'],
    ['userinfo', 'https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ', 'INVALID_URL'],
    ['non-443 port', 'https://www.youtube.com:8443/watch?v=dQw4w9WgXcQ', 'INVALID_URL'],
    ['IPv4 literal', 'https://127.0.0.1/watch', 'INVALID_URL'],
    ['decimal IP', 'https://2130706433/watch', 'INVALID_URL'],
    ['IPv6 literal', 'https://[::1]/watch', 'INVALID_URL'],
    ['whitespace', 'https://www.youtube.com/watch?v=a b', 'INVALID_URL'],
    ['control char', 'https://www.youtube.com/\u0007', 'INVALID_URL'],
    ['too long', `https://www.youtube.com/${'a'.repeat(2100)}`, 'INVALID_URL'],
    ['lookalike suffix', 'https://youtube.com.evil.example/watch', 'UNSUPPORTED_URL'],
    ['unlisted host', 'https://example.com/video.mp4', 'UNSUPPORTED_URL'],
    ['not a string', 42 as unknown as string, 'INVALID_URL'],
  ])('rejects %s', (_label, url, code) => {
    try {
      validateSourceUrl(url);
      expect.fail('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe(code);
    }
  });
});
