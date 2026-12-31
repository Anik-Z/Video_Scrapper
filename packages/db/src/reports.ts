import type { Db } from './pool.js';

export interface ReportRow {
  id: string;
  ticket_ref: string;
  status: string;
  status_token_hash: Buffer;
  created_at: Date;
  acknowledged_at: Date | null;
  decided_at: Date | null;
}

export interface InsertReportInput {
  ticketRef: string;
  reportType: 'copyright' | 'abuse' | 'privacy' | 'other';
  contentUrl: string;
  contentUrlHash: Buffer;
  jobId: string | null;
  reporterName: string;
  reporterEmail: string;
  reporterOrg: string | null;
  reporterAddress: string | null;
  reporterRelationship: string | null;
  description: string;
  signature: string;
  statusTokenHash: Buffer;
}

export async function nextTicketRef(db: Db): Promise<string> {
  const { rows } = await db.query<{ n: string }>(`SELECT nextval('report_ticket_seq') AS n`);
  const year = new Date().getUTCFullYear();
  return `RPT-${year}-${rows[0]!.n.padStart(6, '0')}`;
}

export async function insertReport(db: Db, input: InsertReportInput): Promise<ReportRow> {
  const { rows } = await db.query<ReportRow>(
    `INSERT INTO reports (
       ticket_ref, report_type, content_url, content_url_hash, job_id,
       reporter_name, reporter_email, reporter_org, reporter_address, reporter_relationship,
       description, good_faith_statement, accuracy_statement, signature, status_token_hash
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true,true,$12,$13)
     RETURNING id, ticket_ref, status, status_token_hash, created_at, acknowledged_at, decided_at`,
    [
      input.ticketRef,
      input.reportType,
      input.contentUrl,
      input.contentUrlHash,
      input.jobId,
      input.reporterName,
      input.reporterEmail,
      input.reporterOrg,
      input.reporterAddress,
      input.reporterRelationship,
      input.description,
      input.signature,
      input.statusTokenHash,
    ],
  );
  return rows[0]!;
}

export async function getReport(db: Db, id: string): Promise<ReportRow | null> {
  const { rows } = await db.query<ReportRow>(
    `SELECT id, ticket_ref, status, status_token_hash, created_at, acknowledged_at, decided_at
     FROM reports WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}
