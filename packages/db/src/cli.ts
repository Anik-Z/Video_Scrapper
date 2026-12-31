#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { createPool } from './pool.js';
import { migrate } from './migrate.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

// dist/cli.js -> ../migrations
const migrationsDir = fileURLToPath(new URL('../migrations', import.meta.url));
const pool = createPool(connectionString, 2);
try {
  const ran = await migrate(pool, migrationsDir);
  console.log(ran.length ? `Applied ${ran.length} migration(s).` : 'Database is up to date.');
} finally {
  await pool.end();
}
