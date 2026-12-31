import type { Db } from './pool.js';

export interface ReportFull {
  id: string;
  ticket_ref: string;
  report_type: string;
  status: string;
  content_url: string;
  job_id: string | null;
  reporter_email: string;
  reporter_name: string;
  description: string;
  created_at: Date;
  decided_at: Date | null;
  decided_by: string | null;
  decision_notes: string | null;
}

const REPORT_COLUMNS = `id, ticket_ref, report_type, status, content_url, job_id, reporter_email, reporter_name,
  description, created_at, decided_at, decided_by, decision_notes`;

export async function listReports(db: Db, status: string, limit: number): Promise<ReportFull[]> {
  const { rows } = await db.query<ReportFull>(
    `SELECT ${REPORT_COLUMNS} FROM reports WHERE status = $1::report_status ORDER BY created_at LIMIT $2`,
    [status, limit],
  );
  return rows;
}

export async function getReportFull(db: Db, id: string): Promise<ReportFull | null> {
  const { rows } = await db.query<ReportFull>(`SELECT ${REPORT_COLUMNS} FROM reports WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function setReportDecision(
  db: Db,
  args: { id: string; status: string; decidedBy: string; notes: string | null },
): Promise<void> {
  await db.query(
    `UPDATE reports SET status = $2::report_status, decided_at = now(), decided_by = $3, decision_notes = $4, updated_at = now()
     WHERE id = $1`,
    [args.id, args.status, args.decidedBy, args.notes],
  );
}

/** Jobs whose normalized source matches the hash. Used when removing a reported source. */
export async function findJobsBySourceHash(
  db: Db,
  hash: Buffer,
): Promise<{ id: string; status: string; storage_key: string | null }[]> {
  const { rows } = await db.query<{ id: string; status: string; storage_key: string | null }>(
    `SELECT id, status, storage_key FROM jobs
     WHERE source_url_hash = $1 AND status IN ('queued', 'processing', 'ready')`,
    [hash],
  );
  return rows;
}

export async function upsertBlocklist(
  db: Db,
  args: { hash: Buffer; reason: string; reportId: string; createdBy: string },
): Promise<void> {
  await db.query(
    `INSERT INTO blocklist (scope, value_hash, reason, report_id, created_by)
     VALUES ('source_url', $1, $2, $3, $4)
     ON CONFLICT (scope, value_hash) DO NOTHING`,
    [args.hash, args.reason, args.reportId, args.createdBy],
  );
}

export async function deleteBlocklist(db: Db, hash: Buffer, reportId: string): Promise<void> {
  await db.query(`DELETE FROM blocklist WHERE scope = 'source_url' AND value_hash = $1 AND report_id = $2`, [hash, reportId]);
}

export async function insertReportAction(
  db: Db,
  args: { reportId: string; action: string; actor: string; details: unknown },
): Promise<void> {
  await db.query(`INSERT INTO report_actions (report_id, action, actor, details) VALUES ($1, $2, $3, $4)`, [
    args.reportId,
    args.action,
    args.actor,
    JSON.stringify(args.details ?? {}),
  ]);
}

export async function insertAudit(
  db: Db,
  args: { actorType: 'system' | 'admin' | 'user' | 'api'; actorId: string | null; action: string; targetType: string; targetId: string; details?: unknown },
): Promise<void> {
  await db.query(
    `INSERT INTO audit_log (actor_type, actor_id, action, target_type, target_id, details) VALUES ($1,$2,$3,$4,$5,$6)`,
    [args.actorType, args.actorId, args.action, args.targetType, args.targetId, JSON.stringify(args.details ?? {})],
  );
}
