import { describe, expect, it } from 'vitest';
import { scrubUrls } from '../src/lib/scrub.js';

describe('scrubUrls', () => {
  it('removes URLs including query strings', () => {
    const out = scrubUrls('ERROR: unable to fetch https://www.youtube.com/watch?v=abc&token=secret now');
    expect(out).not.toMatch(/youtube|secret/);
    expect(out).toContain('[url]');
  });

  it('keeps only the tail of long output', () => {
    expect(scrubUrls('x'.repeat(1000), 100)).toHaveLength(100);
  });
});
