import { anonymizeOldJobs, findExpiredReady, findStaleProcessing, purgeOldEvents, transitionJob } from '@vd/db';
import type { WorkerDeps } from '../deps.js';

export interface CleanupResult {
  expired: number;
  anonymized: number;
  eventsPurged: number;
}

/** docs/04, section 4: delete expired media, then anonymize and purge old records. */
export async function runCleanup(deps: WorkerDeps): Promise<CleanupResult> {
  const { db, storage } = deps;
  const batch = await findExpiredReady(db, 200);

  let expired = 0;
  for (const row of batch) {
    if (row.storage_key) await storage.deleteObject(row.storage_key);
    const moved = await transitionJob(db, {
      id: row.id,
      from: ['ready'],
      to: 'expired',
      patch: { storage_key: null },
      reason: 'ttl_expired',
      actor: 'cleanup',
    });
    if (moved) expired += 1;
  }

  // Jobs left in processing for 30+ minutes have no live worker. Fail them so users see a result.
  for (const stuck of await findStaleProcessing(db, 30, 100)) {
    await transitionJob(db, {
      id: stuck.id,
      from: ['processing'],
      to: 'failed',
      patch: { error_code: 'INTERNAL_ERROR', error_detail: 'stalled: no worker finished this job', finished_at: new Date() },
      reason: 'stale_processing',
      actor: 'cleanup',
    });
  }

  const anonymized = await anonymizeOldJobs(db);
  const eventsPurged = await purgeOldEvents(db);
  return { expired, anonymized, eventsPurged };
}
