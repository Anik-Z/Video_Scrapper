import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Db } from './pool.js';

const MIGRATION_LOCK_ID = 746_201; // arbitrary constant; serializes migrations across replicas

/** Applies pending .sql files in lexical order, each in its own transaction. */
export async function migrate(pool: Db, dir: string, log: (msg: string) => void = console.log): Promise<string[]> {
  const lockClient = await pool.connect();
  try {
    await lockClient.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await lockClient.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    const done = await lockClient.query<{ name: string }>('SELECT name FROM schema_migrations');
    const applied = new Set(done.rows.map((r) => r.name));
    const ran: string[] = [];

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(join(dir, file), 'utf8');
      await lockClient.query('BEGIN');
      try {
        await lockClient.query(sql);
        await lockClient.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await lockClient.query('COMMIT');
        ran.push(file);
        log(`applied ${file}`);
      } catch (err) {
        await lockClient.query('ROLLBACK');
        throw err;
      }
    }
    return ran;
  } finally {
    await lockClient.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]).catch(() => undefined);
    lockClient.release();
  }
}
