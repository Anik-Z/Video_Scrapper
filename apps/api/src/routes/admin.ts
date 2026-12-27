import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError, sha256Bytes, validateSourceUrl } from '@vd/shared';
import {
  deleteBlocklist,
  findJobsBySourceHash,
  getReportFull,
  insertAudit,
  insertReportAction,
  listReports,
  setReportDecision,
  transitionJob,
  upsertBlocklist,
} from '@vd/db';

const UUID_SAFE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACTIONS = ['remove_media', 'reject', 'restore'] as const;
const actionBody = z.object({
  action: z.enum(ACTIONS),
  notes: z.string().trim().max(1000).optional(),
  actor: z.string().trim().min(1).max(100).default('admin'),
});
const listQuery = z.object({
  status: z.enum(['open', 'under_review', 'actioned', 'rejected', 'restored']).default('open'),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

/** Constant-time bearer check. The token is hashed first so both buffers have equal length. */
function authorized(req: FastifyRequest, expected: string): boolean {
  const header = req.headers.authorization ?? '';
  const presented = header.startsWith('Bearer ') ? header.slice(7) : '';
  const a = createHash('sha256').update(presented).digest();
  const b = createHash('sha256').update(expected).digest();
  return presented.length > 0 && timingSafeEqual(a, b);
}

/**
 * Internal DMCA and abuse operations (docs/09, docs/14). Not exposed publicly: the reverse proxy
 * should also restrict /admin/* to the office network. SSO and MFA replace the bearer token
 * before launch (docs/05, SEC-070).
 */
export async function adminRoutes(app: FastifyInstance): Promise<void> {
  const token = app.config.ADMIN_API_TOKEN!;

  await app.register(async (scope) => {
    scope.addHook('onRequest', async (req) => {
      if (!authorized(req, token)) throw new AppError('INVALID_REQUEST', 'unauthorized');
    });

    scope.get('/admin/v1/reports', async (req) => {
      const q = listQuery.parse(req.query);
      const rows = await listReports(app.services.db, q.status, q.limit);
      return {
        reports: rows.map((r) => ({
          id: r.id,
          ticket_ref: r.ticket_ref,
          report_type: r.report_type,
          status: r.status,
          content_url: r.content_url,
          job_id: r.job_id,
          reporter_name: r.reporter_name,
          reporter_email: r.reporter_email,
          description: r.description,
          created_at: r.created_at.toISOString(),
          decided_at: r.decided_at?.toISOString() ?? null,
          decided_by: r.decided_by,
        })),
      };
    });

    scope.post<{ Params: { id: string } }>('/admin/v1/reports/:id/action', async (req, reply) => {
      const id = z.string().regex(UUID_SAFE).parse(req.params.id);
      const body = actionBody.parse(req.body);
      const db = app.services.db;
      const report = await getReportFull(db, id);
      if (!report) throw new AppError('REPORT_NOT_FOUND');

      // Match on the normalized source so every variant of the same link is covered.
      let sourceHash: Buffer;
      try {
        sourceHash = sha256Bytes(validateSourceUrl(report.content_url).normalizedUrl);
      } catch {
        sourceHash = sha256Bytes(report.content_url);
      }

      let removed = 0;
      let nextStatus: string;
      if (body.action === 'remove_media') {
        const jobs = await findJobsBySourceHash(db, sourceHash);
        for (const job of jobs) {
          if (job.status === 'ready' && job.storage_key) {
            await app.services.storage.deleteObject(job.storage_key);
            const moved = await transitionJob(db, { id: job.id, from: ['ready'], to: 'expired', patch: { storage_key: null }, reason: `dmca:${report.ticket_ref}`, actor: body.actor });
            if (moved) removed += 1;
          } else if (job.status === 'queued' || job.status === 'processing') {
            await transitionJob(db, { id: job.id, from: [job.status], to: 'cancelled', reason: `dmca:${report.ticket_ref}`, actor: body.actor });
            removed += 1;
          }
        }
        await upsertBlocklist(db, { hash: sourceHash, reason: `DMCA-${report.ticket_ref}`, reportId: report.id, createdBy: body.actor });
        nextStatus = 'actioned';
      } else if (body.action === 'restore') {
        await deleteBlocklist(db, sourceHash, report.id);
        nextStatus = 'restored';
      } else {
        nextStatus = 'rejected';
      }

      await setReportDecision(db, { id: report.id, status: nextStatus, decidedBy: body.actor, notes: body.notes ?? null });
      await insertReportAction(db, { reportId: report.id, action: body.action, actor: body.actor, details: { removed, notes: body.notes ?? null } });
      await insertAudit(db, { actorType: 'admin', actorId: body.actor, action: `report.${body.action}`, targetType: 'report', targetId: report.id, details: { removed } });

      await app.services.mailer
        .send({
          to: report.reporter_email,
          subject: `Update on report ${report.ticket_ref}`,
          text: [
            `Your report ${report.ticket_ref} has been reviewed.`,
            '',
            `Outcome: ${nextStatus}.`,
            body.action === 'remove_media' ? 'The reported content is no longer available through our service.' : '',
            body.action === 'reject' ? 'We could not act on the report as submitted. Reply with more detail if you believe this is wrong.' : '',
          ]
            .filter((l) => l !== '')
            .join('\n'),
        })
        .catch((err: Error) => req.log.error({ err: err.message }, 'could not send decision email'));

      return reply.status(200).send({ report_id: report.id, status: nextStatus, removed });
    });
  });
}

