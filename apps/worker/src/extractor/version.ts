import { EXTRACTOR_MAX_AGE_DAYS, EXTRACTOR_STATUS_KEY, EXTRACTOR_STATUS_TTL_SECONDS, type ExtractorStatus } from '@vd/shared';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { runProcess } from '../lib/process.js';

/** yt-dlp versions look like 2026.12.12: the release date is the version. */
export function parseYtDlpVersion(output: string): { version: string; releasedOn: string | null } {
  const version = output.trim().split('\n')[0]?.trim() ?? '';
  const match = /^(\d{4})\.(\d{2})\.(\d{2})/.exec(version);
  if (!match) return { version, releasedOn: null };
  return { version, releasedOn: `${match[1]}-${match[2]}-${match[3]}` };
}

export function ageInDays(releasedOn: string, now: Date): number {
  const released = Date.parse(`${releasedOn}T00:00:00Z`);
  return Math.max(0, Math.floor((now.getTime() - released) / 86_400_000));
}

export function buildExtractorStatus(output: string | null, now: Date): ExtractorStatus {
  if (!output) {
    return { tool: 'yt-dlp', version: null, released_on: null, age_days: null, checked_at: now.toISOString(), outdated: true };
  }
  const { version, releasedOn } = parseYtDlpVersion(output);
  const age = releasedOn ? ageInDays(releasedOn, now) : null;
  return {
    tool: 'yt-dlp',
    version: version || null,
    released_on: releasedOn,
    age_days: age,
    checked_at: now.toISOString(),
    outdated: age === null ? true : age > EXTRACTOR_MAX_AGE_DAYS,
  };
}

/** Probes the installed yt-dlp, publishes its status to Redis, and logs a warning when it is stale. */
export async function probeExtractor(bin: string, cwd: string, redis: Redis, log: Logger): Promise<ExtractorStatus> {
  let output: string | null = null;
  try {
    const run = await runProcess(bin, ['--version'], { timeoutMs: 10_000, cwd, maxOutputBytes: 4096 });
    if (run.exitCode === 0) output = run.stdout;
  } catch {
    output = null;
  }
  const status = buildExtractorStatus(output, new Date());
  await redis.set(EXTRACTOR_STATUS_KEY, JSON.stringify(status), 'EX', EXTRACTOR_STATUS_TTL_SECONDS);
  if (status.outdated) {
    log.warn({ version: status.version, ageDays: status.age_days }, 'extractor missing or outdated: run `yt-dlp -U` or redeploy the worker image');
  }
  return status;
}
