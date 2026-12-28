// Runs against a real Postgres when DATABASE_URL is set. Skipped otherwise (CI sets it).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPool, type Db } from '../src/pool.js';
import { createJob, findExpiredReady, getJob, transitionJob } from '../src/jobs.js';
import { deleteBlocklist, upsertBlocklist } from '../src/admin.js';
import { isBlocked } from '../src/safety.js';
import { insertReport, nextTicketRef } from '../src/reports.js';

const url = process.env.DATABASE_URL;
const suite = url ? describe : describe.skip;

suite('database integration', () => {
  let db: Db;
  const session = '11111111-1111-4111-8111-111111111111';
  const ip = Buffer.alloc(32, 7);
  const hash = Buffer.alloc(32, 9);

  beforeAll(() => {
    db = createPool(url!, 5);
  });
  afterAll(async () => {
    await db.end();
  });

  it('lets exactly one of two concurrent workers claim a queued job', async () => {
    const job = await createJob(db, { platform: 'youtube', sourceUrl: 'https://youtu.be/x', sourceUrlHash: hash, formatId: 'mp4-480', sessionId: session, ipHash: ip });
    const [a, b] = await Promise.all([
      transitionJob(db, { id: job.id, from: ['queued'], to: 'processing', actor: 'worker-a' }),
      transitionJob(db, { id: job.id, from: ['queued'], to: 'processing', actor: 'worker-b' }),
    ]);
    const winners = [a, b].filter(Boolean);
    expect(winners).toHaveLength(1);
    const after = await getJob(db, job.id);
    expect(after?.status).toBe('processing');
  });

  it('refuses an illegal state transition before touching the database', async () => {
    await expect(transitionJob(db, { id: '00000000-0000-4000-8000-000000000000', from: ['ready'], to: 'processing' })).rejects.toThrow(/Illegal job transition/);
  });

  it('reports a finished job as expired only when its expiry has passed', async () => {
    const job = await createJob(db, { platform: 'tiktok', sourceUrl: 'https://www.tiktok.com/@a/video/1', sourceUrlHash: Buffer.alloc(32, 3), formatId: 'mp4-480', sessionId: session, ipHash: ip });
    await transitionJob(db, { id: job.id, from: ['queued'], to: 'processing' });
    await transitionJob(db, {
      id: job.id,
      from: ['processing'],
      to: 'ready',
      patch: { storage_key: 'media/test-key', file_bytes: 10, progress_percent: 100, ready_at: new Date(), finished_at: new Date(), expires_at: new Date(Date.now() - 1000) },
    });
    const expired = await findExpiredReady(db, 500);
    expect(expired.map((r) => r.id)).toContain(job.id);
  });

  it('blocklist entries are idempotent and can be removed', async () => {
    const reportId = await insertTestReport(db);
    const h = Buffer.alloc(32, 42);
    await upsertBlocklist(db, { hash: h, reason: 'DMCA-TEST', reportId, createdBy: 'test' });
    await upsertBlocklist(db, { hash: h, reason: 'DMCA-TEST', reportId, createdBy: 'test' });
    expect(await isBlocked(db, h)).toBe(true);
    await deleteBlocklist(db, h, reportId);
    expect(await isBlocked(db, h)).toBe(false);
  });
});

async function insertTestReport(db: Db): Promise<string> {
  const row = await insertReport(db, {
    ticketRef: await nextTicketRef(db),
    reportType: 'copyright',
    contentUrl: 'https://www.youtube.com/watch?v=testreport1',
    contentUrlHash: Buffer.alloc(32, 1),
    jobId: null,
    reporterName: 'Test',
    reporterEmail: 'test@example.com',
    reporterOrg: null,
    reporterAddress: '1 Test St',
    reporterRelationship: 'owner',
    description: 'integration test report',
    signature: 'Test',
    statusTokenHash: Buffer.alloc(32, 2),
  });
  return row.id;
}
