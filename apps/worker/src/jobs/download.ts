import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError, FORMATS, isFormatId, type ErrorCode } from '@vd/shared';
import { getJob, transitionJob, type JobRow } from '@vd/db';
import { randomObjectKey } from '@vd/storage';
import type { WorkerDeps } from '../deps.js';
import { downloadArgs } from '../extractor/args.js';
import { mapYtDlpError } from '../extractor/error-map.js';
import { runProcess } from '../lib/process.js';
import { assertPublicHost } from '../security/ssrf.js';
import { scrubUrls } from '../lib/scrub.js';

export interface DownloadAttempt {
  /** Attempts already made, as reported by BullMQ (0 on the first run). */
  attemptsMade: number;
  maxAttempts: number;
}

const MIME_BY_CONTAINER = { mp4: 'video/mp4', mp3: 'audio/mpeg' } as const;

export async function processDownload(
  jobId: string,
  attempt: DownloadAttempt,
  deps: WorkerDeps,
  mediaUrl?: string,
): Promise<void> {
  const { db, storage, config, workerId } = deps;
  const transition = (args: Parameters<typeof transitionJob>[1]) => transitionJob(db, { ...args, actor: workerId });

  const job = await getJob(db, jobId);
  if (!job) return;
  if (job.status === 'processing') {
    // A previous worker died mid-job and BullMQ re-delivered it. Return the job to the queue and continue.
    const reset = await transition({ id: jobId, from: ['processing'], to: 'queued', patch: { progress_percent: 0 }, reason: 'stalled_recovered' });
    if (!reset) return;
  } else if (job.status !== 'queued') {
    return; // cancelled, finished, or a duplicate delivery
  }

  const started = await transition({
    id: jobId,
    from: ['queued'],
    to: 'processing',
    patch: { started_at: new Date(), progress_percent: 5, attempts: attempt.attemptsMade + 1 },
  });
  if (!started) return;

  const workDir = await mkdtemp(join(config.TMP_DIR, `job-${randomUUID()}-`));
  try {
    const key = await produceFile(job, workDir, deps, mediaUrl);

    const now = new Date();
    const ready = await transition({
      id: jobId,
      from: ['processing'],
      to: 'ready',
      patch: {
        storage_key: key.storageKey,
        file_bytes: key.bytes,
        progress_percent: 100,
        ready_at: now,
        finished_at: now,
        expires_at: new Date(now.getTime() + config.JOB_TTL_SECONDS * 1000),
        error_code: null,
      },
    });
    if (!ready) {
      // Cancelled while uploading: remove the object so nothing orphaned remains.
      await storage.deleteObject(key.storageKey);
    }
  } catch (err) {
    await handleFailure(err, jobId, attempt, deps, transition);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function produceFile(
  job: JobRow,
  workDir: string,
  deps: WorkerDeps,
  mediaUrl?: string,
): Promise<{ storageKey: string; bytes: number }> {
  const { config, storage } = deps;
  if (!job.source_url) throw new AppError('INTERNAL_ERROR', 'source url missing for queued job');
  if (!isFormatId(job.format_id)) throw new AppError('INTERNAL_ERROR', 'unknown format id');
  if (job.format_id === 'mp4-source' && !mediaUrl) {
    throw new AppError('INVALID_REQUEST', 'source-quality jobs require a validated fallback media URL');
  }
  if (mediaUrl && (job.platform !== 'instagram' || job.format_id !== 'mp4-source')) {
    throw new AppError('INVALID_REQUEST', 'fallback media is only valid for Instagram source-quality jobs');
  }

  // Re-check the host at execution time, not only at submit time.
  const downloadUrl = mediaUrl ?? job.source_url;
  const parsedUrl = new URL(downloadUrl);
  if (mediaUrl && (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password)) {
    throw new AppError('INVALID_URL', 'fallback media URL must be HTTPS without credentials');
  }
  await assertPublicHost(parsedUrl.hostname);

  const run = await runProcess(
    config.YTDLP_PATH,
    downloadArgs({
      url: downloadUrl,
      formatId: job.format_id,
      outputTemplate: join(workDir, 'media.%(ext)s'),
      maxFileBytes: config.MAX_FILE_BYTES,
      maxDurationSeconds: config.MAX_DURATION_SECONDS,
      cookiesFile: mediaUrl ? undefined : config.YTDLP_COOKIES_FILE,
    }),
    { timeoutMs: config.EXTRACTOR_TIMEOUT_MS, cwd: workDir, maxOutputBytes: 1_000_000 },
  );
  if (run.timedOut) throw new AppError('EXTRACTOR_ERROR', 'download timeout');
  if (run.exitCode !== 0) throw new AppError(mapYtDlpError(run.stderr), scrubUrls(run.stderr));

  const file = await findOutputFile(workDir);
  const info = await stat(file);
  if (info.size > config.MAX_FILE_BYTES) throw new AppError('TOO_LARGE', `size ${info.size}`);

  const format = FORMATS[job.format_id];
  const storageKey = randomObjectKey();
  await storage.putFile(storageKey, file, MIME_BY_CONTAINER[format.container]);
  return { storageKey, bytes: info.size };
}

async function findOutputFile(dir: string): Promise<string> {
  const names = await readdir(dir);
  const match = names.find((n) => n.startsWith('media.') && !n.endsWith('.part') && !n.endsWith('.ytdl'));
  if (!match) throw new AppError('EXTRACTOR_ERROR', 'no output file produced');
  return join(dir, match);
}

async function handleFailure(
  err: unknown,
  jobId: string,
  attempt: DownloadAttempt,
  deps: WorkerDeps,
  transition: (args: Parameters<typeof transitionJob>[1]) => Promise<JobRow | null>,
): Promise<void> {
  const appErr = err instanceof AppError ? err : new AppError('INTERNAL_ERROR', err instanceof Error ? err.message : String(err));
  const code: ErrorCode = appErr.code;
  const permanent = !appErr.retryable;
  const lastAttempt = attempt.attemptsMade + 1 >= attempt.maxAttempts;

  if (permanent || lastAttempt) {
    await transition({
      id: jobId,
      from: ['processing'],
      to: 'failed',
      patch: { error_code: code, error_detail: appErr.detail ? scrubUrls(appErr.detail) : null, finished_at: new Date(), progress_percent: 0 },
    });
    deps.log.info({ jobId, code, permanent }, 'download failed');
    return;
  }

  // Transient: return to queued so BullMQ retries with backoff, then rethrow.
  await transition({ id: jobId, from: ['processing'], to: 'queued', patch: { progress_percent: 0, error_code: code } });
  deps.log.warn({ jobId, code, attempt: attempt.attemptsMade + 1 }, 'download transient failure, retrying');
  throw appErr;
}
