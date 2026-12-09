import { existsSync } from 'node:fs';
import { readdir,readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { appendFrames,putRoom } from '../online-postgres.mjs';
import { migrateOnline,onlinePool } from '../online-migrate.mjs';

const {values:options}=parseArgs({options:{source:{type:'string'},apply:{type:'boolean'},'include-sessions':{type:'boolean'}}});
if (!options.source) throw Error('Provide --source pointing to an offline copy of the DreamHost data directory.');
const source=resolve(options.source);
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const files=path=>existsSync(path)?readdir(path):[];
const core=await read(resolve(source,'rooms.json'));
const accounts=Object.entries(core.users??{});
const rooms=Object.values(core.rooms??{});
const archiveDir=resolve(source,'completed');
const archives=[];
for (const id of await files(archiveDir)) {
  if (/^[\w-]{12}-\d+\.json$/.test(id)) archives.push([id,await read(resolve(archiveDir,id))]);
}
const offlineDir=resolve(source,'offline-history');
const offline=[];
for (const key of await files(offlineDir)) {
  if (!/^[0-9a-f]{64}$/.test(key)) continue;
  const path=resolve(offlineDir,key);
  const {user,name}=await read(resolve(path,'account.json'));
  const catalog=await files(path);
  const ids=new Set(catalog.flatMap(file=>file==='account.json'?[]:[file.replace(/\.(json|replay|erased)$/,'')]));
  for (const id of ids) {
    const erased=existsSync(resolve(path,id+'.erased'));
    const summaryPath=resolve(path,id+'.json');
    const replayPath=resolve(path,id+'.replay');
    if (erased||existsSync(summaryPath)) offline.push({user,name,id,erased,
      summary:erased?null:await read(summaryPath),replay:erased||!existsSync(replayPath)?null:await read(replayPath)});
  }
}
const sessions=options['include-sessions']?Object.entries(core.sessions??{}):[];
const guests=options['include-sessions']?Object.entries(core.guestSessions??{}):[];
const counts={accounts:accounts.length,rooms:rooms.length,archives:archives.length,
  offline:offline.length,sessions:sessions.length,guests:guests.length,
  replayFrames:rooms.reduce((sum,room)=>sum+(room.run?.replay?.frames?.length??0),0)};
console.log(JSON.stringify({event:'multiplayer.import_plan',apply:Boolean(options.apply),...counts}));
if (options.apply) {
  if (process.env.MYRIA_DEPLOY_ENV!=='staging') throw Error('Import requires MYRIA_DEPLOY_ENV=staging.');
  const pool=onlinePool(process.env.DATABASE_URL);
  let client;
  try {
    await migrateOnline(pool);
    client=await pool.connect();
    await client.query('BEGIN');
    await client.query('LOCK TABLE myria_accounts,myria_rooms,myria_completed,myria_offline IN ACCESS EXCLUSIVE MODE');
    const {rows:[existing]}=await client.query(`SELECT EXISTS(SELECT 1 FROM myria_accounts) OR
      EXISTS(SELECT 1 FROM myria_rooms) OR EXISTS(SELECT 1 FROM myria_completed) OR
      EXISTS(SELECT 1 FROM myria_offline) AS populated`);
    if (existing.populated) throw Error('Import requires an empty staging database.');
    for (const [name,data] of accounts) await client.query('INSERT INTO myria_accounts VALUES ($1,$2)',[name,data]);
    for (const room of rooms) {
      await putRoom(client,room);
      if (room.run?.replay) await appendFrames(client,room.id,room.run,room.run.replay.frames??[]);
      for (const [key,receipt] of Object.entries(room.actionReceipts??{})) {
        await client.query('INSERT INTO myria_action_receipts VALUES($1,$2,$3,$4)',[room.id,room.run.startedAt,key,receipt]);
      }
    }
    for (const [user,id] of Object.entries(core.hostLobbies??{})) {
      await client.query('INSERT INTO myria_host_lobbies VALUES ($1,$2)',[user,id]);
    }
    for (const [id,value] of archives) {
      await client.query('INSERT INTO myria_completed VALUES ($1,$2,$3)',[id,value.players.map(player=>player.user),value]);
    }
    for (const row of offline) {
      await client.query('INSERT INTO myria_offline VALUES ($1,$2,$3,$4,$5,$6)',
        [row.user,row.id,row.name??row.user,row.summary,row.replay,row.erased]);
    }
    for (const [records,guest] of [[sessions,false],[guests,true]]) for (const [hash,data] of records) {
      await client.query('INSERT INTO myria_sessions(token_hash,username,expires,guest) VALUES ($1,$2,$3,$4)',[hash,data.user,data.expires,guest]);
    }
    const {rows:[check]}=await client.query(`SELECT
      (SELECT count(*)::int FROM myria_accounts) AS accounts,
      (SELECT count(*)::int FROM myria_rooms) AS rooms,
      (SELECT count(*)::int FROM myria_completed) AS archives,
      (SELECT count(*)::int FROM myria_offline) AS offline,
      (SELECT count(*)::int FROM myria_replay_frames) AS frames`);
    if (check.accounts!==counts.accounts||check.rooms!==counts.rooms||check.archives!==counts.archives||
      check.offline!==counts.offline||check.frames!==counts.replayFrames) throw Error('Imported record counts did not match.');
    await client.query('COMMIT');
    console.log(JSON.stringify({event:'multiplayer.import_committed',...check}));
  } catch (error) {
    await client?.query('ROLLBACK');
    throw error;
  } finally {
    client?.release();
    await pool.end();
  }
}
