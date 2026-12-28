import { describe, expect, it } from 'vitest';
import { ageInDays, buildExtractorStatus, parseYtDlpVersion } from '../src/extractor/version.js';

describe('extractor version', () => {
  it('reads the release date from a yt-dlp version string', () => {
    expect(parseYtDlpVersion('2026.12.12\n')).toEqual({ version: '2026.12.12', releasedOn: '2026-12-12' });
  });

  it('returns no release date for unrecognized output', () => {
    expect(parseYtDlpVersion('weird').releasedOn).toBe(null);
  });

  it('computes age in whole days', () => {
    expect(ageInDays('2026-12-12', new Date('2026-12-27T12:00:00Z'))).toBe(15);
  });

  it('flags an extractor older than the maximum age as outdated', () => {
    const status = buildExtractorStatus('2025.01.01', new Date('2026-12-27T00:00:00Z'));
    expect(status.outdated).toBe(true);
    expect(status.age_days).toBeGreaterThan(45);
  });

  it('reports a missing extractor as outdated with no version', () => {
    const status = buildExtractorStatus(null, new Date());
    expect(status.version).toBe(null);
    expect(status.outdated).toBe(true);
  });
});
