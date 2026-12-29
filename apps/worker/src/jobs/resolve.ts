import { AppError, RESOLVE_CACHE_TTL_SECONDS, RESOLVE_ERROR_TTL_SECONDS, resolveResultKey, sha256Hex, validateSourceUrl, type ErrorCode, type ResolveResult } from '@vd/shared';
import type { WorkerDeps } from '../deps.js';
import { resolveArgs } from '../extractor/args.js';
import { mapYtDlpError } from '../extractor/error-map.js';
import { buildResolveData } from '../extractor/metadata.js';
import { runProcess } from '../lib/process.js';
import { assertPublicHost } from '../security/ssrf.js';
import { scrubUrls } from '../lib/scrub.js';

export interface ResolveJobData {
  url: string;
}

/** Runs a metadata lookup and caches the outcome in Redis for the API to read. */
export async function processResolve(data: ResolveJobData, deps: WorkerDeps): Promise<void> {
  const { redis, config, log } = deps;
  const hash = sha256Hex(data.url);
  const key = resolveResultKey(hash);

  let result: ResolveResult;
  try {
    const source = validateSourceUrl(data.url);
    await assertPublicHost(source.hostname);

    const run = await runProcess(config.YTDLP_PATH, resolveArgs(source.normalizedUrl, config.YTDLP_COOKIES_FILE), {
      timeoutMs: config.RESOLVE_TIMEOUT_MS,
      cwd: config.TMP_DIR,
      maxOutputBytes: 20_000_000,
    });
    if (run.timedOut) throw new AppError('EXTRACTOR_ERROR', 'resolve timeout');
    if (run.exitCode !== 0) throw new AppError(mapYtDlpError(run.stderr), scrubUrls(run.stderr));

    const built = buildResolveData(run.stdout, { platform: source.platform, normalizedUrl: source.normalizedUrl }, config.MAX_DURATION_SECONDS);
    if (!built.ok) throw new AppError(built.code);

    result = { status: 'ok', data: { ...built.data, resolve_id: hash } };
  } catch (err) {
    const code: ErrorCode = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
    log.warn({ code, detail: err instanceof AppError && err.detail ? scrubUrls(err.detail) : undefined }, 'resolve failed');
    result = { status: 'error', code };
  }

  const ttl = result.status === 'ok' ? RESOLVE_CACHE_TTL_SECONDS : RESOLVE_ERROR_TTL_SECONDS;
  await redis.set(key, JSON.stringify(result), 'EX', ttl);
}
