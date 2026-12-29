import { AppError, RESOLVE_CACHE_TTL_SECONDS, RESOLVE_ERROR_TTL_SECONDS, resolveResultKey, sha256Hex, validateSourceUrl, type ErrorCode, type ResolveResult } from '@vd/shared';
import type { WorkerDeps } from '../deps.js';
import { resolveArgs } from '../extractor/args.js';
import { mapYtDlpError } from '../extractor/error-map.js';
import { buildRapidApiResolveData, buildResolveData } from '../extractor/metadata.js';
import { canUseRapidApiFallback, fetchRapidApiMedia } from '../extractor/rapidapi.js';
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
  let fallbackMediaUrl: string | undefined;
  try {
    const source = validateSourceUrl(data.url);
    await assertPublicHost(source.hostname);

    const run = await runProcess(config.YTDLP_PATH, resolveArgs(source.normalizedUrl, config.YTDLP_COOKIES_FILE), {
      timeoutMs: config.RESOLVE_TIMEOUT_MS,
      cwd: config.TMP_DIR,
      maxOutputBytes: 20_000_000,
    });
    if (run.timedOut) throw new AppError('EXTRACTOR_ERROR', 'resolve timeout');
    if (run.exitCode !== 0) {
      const code = mapYtDlpError(run.stderr);
      if (!canUseRapidApiFallback(source.platform, code, config, Boolean(config.YTDLP_COOKIES_FILE))) {
        throw new AppError(code, scrubUrls(run.stderr));
      }

      const fallback = await fetchRapidApiMedia(source.normalizedUrl, config);
      if (!fallback.ok) {
        log.warn({ reason: fallback.reason, status: fallback.status }, 'RapidAPI fallback did not resolve media');
        throw new AppError(code, scrubUrls(run.stderr));
      }
      await assertPublicHost(new URL(fallback.media.url).hostname);

      const fallbackData = buildRapidApiResolveData(
        fallback.media,
        { platform: source.platform, normalizedUrl: source.normalizedUrl },
        config.MAX_DURATION_SECONDS,
      );
      if (!fallbackData.ok) throw new AppError(fallbackData.code);
      fallbackMediaUrl = fallback.media.url;
      result = { status: 'ok', data: { ...fallbackData.data, resolve_id: hash } };
    } else {
      const built = buildResolveData(
        run.stdout,
        { platform: source.platform, normalizedUrl: source.normalizedUrl },
        config.MAX_DURATION_SECONDS,
      );
      if (!built.ok) throw new AppError(built.code);
      result = { status: 'ok', data: { ...built.data, resolve_id: hash } };
    }
  } catch (err) {
    const code: ErrorCode = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
    log.warn({ code, detail: err instanceof AppError && err.detail ? scrubUrls(err.detail) : undefined }, 'resolve failed');
    result = { status: 'error', code };
  }

  const ttl = result.status === 'ok' ? RESOLVE_CACHE_TTL_SECONDS : RESOLVE_ERROR_TTL_SECONDS;
  const cachedResult = fallbackMediaUrl && result.status === 'ok'
    ? { ...result, fallback_media_url: fallbackMediaUrl }
    : result;
  await redis.set(key, JSON.stringify(cachedResult), 'EX', ttl);
}
