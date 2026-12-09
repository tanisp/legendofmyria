import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { migrateOnline,onlinePool } from '../online-migrate.mjs';
import { openBackup,restoreBackup } from '../online-backup.mjs';

const [archive,identity]=process.argv.slice(2);
if (!archive||!identity||!process.env.MYRIA_DATABASE_SCHEMA) {
  throw Error('Provide the archive, recovery key and MYRIA_DATABASE_SCHEMA for the empty target.');
}
const payload=await openBackup(await readFile(resolve(archive),'utf8'),await readFile(resolve(identity)));
const pool=onlinePool(process.env.DATABASE_URL);
try {
  await migrateOnline(pool);
  console.log(JSON.stringify(await restoreBackup(pool,payload)));
} finally {
  await pool.end();
}
