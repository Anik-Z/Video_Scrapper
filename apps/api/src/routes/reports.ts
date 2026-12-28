import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppError, reportCreateSchema, sha256Bytes } from '@vd/shared';
import { getJob, getReport, insertReport, nextTicketRef } from '@vd/db';
import { consume } from '../lib/rate-limit.js';
import { assertJson, dayStamp, hashIp, UUID_RE } from '../lib/util.js';

const REPORTS_PER_DAY = 10;
const ACK_WINDOW_MS = 60 * 60 * 1000; // docs/09, section 5: acknowledge within 1 hour

export async function reportRoutes(app: FastifyInstance): Promise<void> {
  app.post('/v1/reports', async (req, reply) => {
    assertJson(req);
    const body = reportCreateSchema.parse(req.body);

    const ipHash = hashIp(app.config.IP_HASH_KEY, req.ip);
    const limit = await consume(
      app.services.redis,
      `rl:reports:ip:${ipHash.toString('hex')}:${dayStamp()}`,
      REPORTS_PER_DAY,
      86_400,
    );
    if (!limit.allowed) throw new AppError('RATE_LIMITED');

    const db = app.services.db;
    const ticketRef = await nextTicketRef(db);
    // Only link a job the reporter can plausibly know about; drop unknown IDs silently.
    const jobId = body.job_id && UUID_RE.test(body.job_id) && (await getJob(db, body.job_id)) ? body.job_id : null;

    // The status token is shown once. Only its hash is stored (docs/04, reports.status_token_hash).
    const statusToken = randomBytes(24).toString('base64url');

    const row = await insertReport(db, {
      ticketRef,
      reportType: body.report_type,
      contentUrl: body.content_url,
      contentUrlHash: sha256Bytes(body.content_url),
      jobId,
      reporterName: body.reporter.name,
      reporterEmail: body.reporter.email,
      reporterOrg: body.reporter.organization ?? null,
      reporterAddress: body.reporter.address ?? null,
      reporterRelationship: body.reporter.relationship ?? null,
      description: body.description,
      signature: body.signature,
      statusTokenHash: sha256Bytes(statusToken),
    });

    // The status code goes by email only. It is never returned to the browser, so a shared
    // screen or a leaked response cannot reveal it.
    try {
      await app.services.mailer.send({
        to: body.reporter.email,
        subject: `Report ${ticketRef} received`,
        text: [
          `We received your report ${ticketRef}.`,
          '',
          `Status code: ${statusToken}`,
          '',
          'Use this code on our report status page to check progress. Keep it private.',
          'We aim to acknowledge copyright notices within one hour and to decide them within one business day.',
        ].join('\n'),
      });
    } catch (err) {
      req.log.error({ err: (err as Error).message }, 'could not send report email');
    }

    return reply.status(201).send({
      report_id: row.id,
      ticket_ref: ticketRef,
      status: 'open',
      email_sent: true,
      acknowledgement_due_at: new Date(Date.now() + ACK_WINDOW_MS).toISOString(),
    });
  });

  app.get<{ Params: { id: string } }>('/v1/reports/:id', async (req) => {
    const { id } = z.object({ id: z.string().regex(UUID_RE) }).parse(req.params);
    const token = req.headers['x-report-token'];
    if (typeof token !== 'string' || token.length === 0 || token.length > 128) {
      throw new AppError('INVALID_REQUEST', 'missing report token');
    }
    const row = await getReport(app.services.db, id);
    // Constant-time comparison; both sides are 32-byte SHA-256 digests.
    if (!row || !timingSafeEqual(row.status_token_hash, sha256Bytes(token))) {
      throw new AppError('REPORT_NOT_FOUND');
    }
    return {
      report_id: row.id,
      ticket_ref: row.ticket_ref,
      status: row.status,
      created_at: row.created_at.toISOString(),
      acknowledged_at: row.acknowledged_at?.toISOString() ?? null,
      decided_at: row.decided_at?.toISOString() ?? null,
    };
  });
}
