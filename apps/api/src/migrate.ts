import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from './db/client.js';

try {
  const path = fileURLToPath(new URL('../../../db/migrations/0001_init.sql', import.meta.url));
  const sql = await readFile(path, 'utf8');
  await pool.query(sql);
  console.log('Database schema is ready.');
} catch (error) {
  console.error('Database migration failed:', error instanceof Error ? error.name : 'unknown');
  process.exitCode = 1;
} finally {
  await pool.end();
}
