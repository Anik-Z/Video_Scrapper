import type { Db } from './pool.js';

/** True when a source URL hash is on the active blocklist (docs/04, section 3.3). */
export async function isBlocked(db: Db, sourceHash: Buffer): Promise<boolean> {
  const { rows } = await db.query(
    `SELECT 1 FROM blocklist
     WHERE scope = 'source_url' AND value_hash = $1
       AND (expires_at IS NULL OR expires_at > now())
     LIMIT 1`,
    [sourceHash],
  );
  return rows.length > 0;
}

export interface PlatformStatusRow {
  platform: string;
  status: 'operational' | 'degraded' | 'unavailable';
  note: string | null;
}

export async function listPlatformStatus(db: Db): Promise<PlatformStatusRow[]> {
  const { rows } = await db.query<PlatformStatusRow>(
    'SELECT platform, status, note FROM platform_status ORDER BY platform',
  );
  return rows;
}
