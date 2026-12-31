import { canTransition, type FormatId, type JobStatus, type Platform } from '@vd/shared';
import type { Db } from './pool.js';

export interface JobRow {
  id: string;
  platform: Platform;
  source_url: string | null;
  source_url_hash: Buffer;
  format_id: FormatId;
  status: JobStatus;
  progress_percent: number;
  error_code: string | null;
  storage_key: string | null;
  file_bytes: string | null; // bigint comes back as a string
  duration_seconds: number | null;
  attempts: number;
  session_id: string | null;
  created_at: Date;
  ready_at: Date | null;
  expires_at: Date | null;
}

const JOB_COLUMNS = `id, platform, source_url, source_url_hash, format_id, status, progress_percent,
  error_code, storage_key, file_bytes, duration_seconds, attempts, session_id, created_at, ready_at, expires_at`;

export interface CreateJobInput {
  platform: Platform;
  sourceUrl: string;
  sourceUrlHash: Buffer;
  formatId: FormatId;
  sessionId: string;
  ipHash: Buffer;
}

export async function createJob(db: Db, input: CreateJobInput): Promise<JobRow> {
  const { rows } = await db.query<JobRow>(
    `INSERT INTO jobs (platform, source_url, source_url_hash, format_id, session_id, client_ip_hash)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${JOB_COLUMNS}`,
    [input.platform, input.sourceUrl, input.sourceUrlHash, input.formatId, input.sessionId, input.ipHash],
  );
  return rows[0]!;
}

export async function getJob(db: Db, id: string): Promise<JobRow | null> {
  const { rows } = await db.query<JobRow>(`SELECT ${JOB_COLUMNS} FROM jobs WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export interface TransitionPatch {
  progress_percent?: number;
  error_code?: string | null;
  error_detail?: string | null;
  storage_key?: string | null;
  file_bytes?: number | null;
  duration_seconds?: number | null;
  attempts?: number;
  started_at?: Date | null;
  ready_at?: Date | null;
  expires_at?: Date | null;
  finished_at?: Date | null;
}

const PATCHABLE = [
  'progress_percent',
  'error_code',
  'error_detail',
  'storage_key',
  'file_bytes',
  'duration_seconds',
  'attempts',
  'started_at',
  'ready_at',
  'expires_at',
  'finished_at',
] as const satisfies readonly (keyof TransitionPatch)[];

/**
 * Atomically moves a job to a new state. The row is locked (SELECT ... FOR UPDATE),
 * so concurrent workers cannot both win. Returns null if the job is not in an allowed
 * source state (e.g., it was cancelled meanwhile).
 */
export async function transitionJob(
  db: Db,
  args: { id: string; from: JobStatus[]; to: JobStatus; patch?: TransitionPatch; actor?: string; reason?: string },
): Promise<JobRow | null> {
  for (const source of args.from) {
    if (!canTransition(source, args.to)) {
      throw new Error(`Illegal job transition ${source} -> ${args.to}`);
    }
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query<{ status: JobStatus }>(
      'SELECT status FROM jobs WHERE id = $1 FOR UPDATE',
      [args.id],
    );
    const fromStatus = current.rows[0]?.status;
    if (!fromStatus || !args.from.includes(fromStatus)) {
      await client.query('ROLLBACK');
      return null;
    }

    const sets: string[] = ['status = $2', 'updated_at = now()'];
    const params: unknown[] = [args.id, args.to];
    for (const key of PATCHABLE) {
      if (args.patch && key in args.patch) {
        params.push(args.patch[key]);
        sets.push(`${key} = $${params.length}`);
      }
    }

    const { rows } = await client.query<JobRow>(
      `UPDATE jobs SET ${sets.join(', ')} WHERE id = $1 RETURNING ${JOB_COLUMNS}`,
      params,
    );
    await client.query(
      `INSERT INTO job_events (job_id, from_status, to_status, reason, worker_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [args.id, fromStatus, args.to, args.reason ?? null, args.actor ?? null],
    );
    await client.query('COMMIT');
    return rows[0] ?? null;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function findExpiredReady(db: Db, limit: number): Promise<{ id: string; storage_key: string | null }[]> {
  const { rows } = await db.query<{ id: string; storage_key: string | null }>(
    `SELECT id, storage_key FROM jobs
     WHERE status = 'ready' AND expires_at < now()
     ORDER BY expires_at
     LIMIT $1`,
    [limit],
  );
  return rows;
}

/** docs/04, section 4: remove source URLs and IP/session identifiers after 30 days. */
export async function anonymizeOldJobs(db: Db): Promise<number> {
  const result = await db.query(
    `UPDATE jobs SET source_url = NULL, client_ip_hash = NULL, session_id = NULL
     WHERE created_at < now() - interval '30 days'
       AND (source_url IS NOT NULL OR client_ip_hash IS NOT NULL OR session_id IS NOT NULL)`,
  );
  return result.rowCount ?? 0;
}

export async function purgeOldEvents(db: Db): Promise<number> {
  const result = await db.query(`DELETE FROM job_events WHERE created_at < now() - interval '90 days'`);
  return result.rowCount ?? 0;
}

/** Jobs stuck in processing (worker died and was never re-delivered). Used by the cleanup sweep. */
export async function findStaleProcessing(db: Db, minutes: number, limit: number): Promise<{ id: string }[]> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM jobs
     WHERE status = 'processing' AND COALESCE(started_at, created_at) < now() - make_interval(mins => $1)
     ORDER BY created_at
     LIMIT $2`,
    [minutes, limit],
  );
  return rows;
}
