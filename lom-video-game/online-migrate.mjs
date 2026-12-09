import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import pg from 'pg';

export function onlinePool(connectionString) {
  if (!connectionString) throw Error('Set DATABASE_URL for the online staging database.');
  return new pg.Pool({connectionString,max:12,connectionTimeoutMillis:5000,statement_timeout:8000,
    idle_in_transaction_session_timeout:10000,application_name:'legend-of-myria'});
}

export async function migrateOnline(pool) {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(82205743)');
    await client.query('CREATE TABLE IF NOT EXISTS myria_migrations (name text PRIMARY KEY, installed_at timestamptz NOT NULL DEFAULT now())');
    const installed=new Set((await client.query('SELECT name FROM myria_migrations')).rows.map(row=>row.name));
    const directory=new URL('./migrations/',import.meta.url);
    for (const name of (await readdir(directory)).filter(file=>/^\d+-.+\.sql$/.test(file)).sort()) {
      if (installed.has(name)) continue;
      await client.query(await readFile(new URL(name,directory),'utf8'));
      await client.query('INSERT INTO myria_migrations (name) VALUES ($1)',[name]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const pool=onlinePool(process.env.DATABASE_URL);
  try { await migrateOnline(pool); }
  finally { await pool.end(); }
}
