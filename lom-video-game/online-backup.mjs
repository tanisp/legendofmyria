import { constants,createCipheriv,createDecipheriv,createPublicKey,privateDecrypt,publicEncrypt,randomBytes,verify } from 'node:crypto';
import { promisify } from 'node:util';
import { gzip,gunzip } from 'node:zlib';

const pack=promisify(gzip),unpack=promisify(gunzip);
const limit=48*1024*1024;
export const backupPath='/internal/myria-backup';
const tables=[
  'myria_accounts','myria_rooms','myria_host_lobbies','myria_action_receipts',
  'myria_replay_frames','myria_completed','myria_offline','myria_room_updates'
];

export async function readBackup(pool,{developers='',creators=''}={}) {
  const db=await pool.connect();
  try {
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await db.query("SET LOCAL statement_timeout='15s'");
    const chunks=[], counts={};
    let bytes=0;
    for (const table of tables) {
      const {rows:[{records,count}]}=await db.query(`
        SELECT COALESCE(json_agg(row_to_json(snapshot_row)),'[]')::text AS records,count(*)::int AS count
        FROM ${table} AS snapshot_row`);
      bytes+=Buffer.byteLength(records);
      if (bytes>limit) throw Error('Database snapshot exceeds the backup size limit.');
      chunks.push(JSON.stringify(table)+':'+records);
      counts[table]=count;
    }
    const createdAt=new Date().toISOString();
    await db.query('COMMIT');
    const metadata=JSON.stringify({format:1,createdAt,counts,roles:{developers,creators}});
    return {counts, payload:Buffer.from(metadata.slice(0,-1)+',"tables":{'+chunks.join(',')+'}}')};
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export async function sealBackup(payload,recipient) {
  const key=randomBytes(32),iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,iv);
  const ciphertext=Buffer.concat([cipher.update(await pack(payload)),cipher.final()]);
  const wrappedKey=publicEncrypt({key:recipient,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},key);
  const b64=bytes=>bytes.toString('base64');
  return JSON.stringify({format:1,key:b64(wrappedKey),iv:b64(iv),tag:b64(cipher.getAuthTag()),ciphertext:b64(ciphertext)});
}

export async function openBackup(archive,identity) {
  const {format,key,iv,tag,ciphertext}=JSON.parse(archive);
  if (format!==1||![key,iv,tag,ciphertext].every(value=>typeof value==='string')) throw Error('Unknown encrypted backup format.');
  const keyBytes=privateDecrypt({key:identity,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(key,'base64'));
  const decipher=createDecipheriv('aes-256-gcm',keyBytes,Buffer.from(iv,'base64'),{authTagLength:16});
  decipher.setAuthTag(Buffer.from(tag,'base64'));
  const compressed=Buffer.concat([decipher.update(Buffer.from(ciphertext,'base64')),decipher.final()]);
  return unpack(compressed,{maxOutputLength:limit+8192});
}

export async function restoreBackup(pool,payload) {
  const backup=JSON.parse(payload);
  if (backup.format===1&&backup.tables&&backup.counts&&
      !Object.hasOwn(backup.tables,'myria_room_updates')&&!Object.hasOwn(backup.counts,'myria_room_updates')) {
    backup.tables.myria_room_updates=[];
    backup.counts.myria_room_updates=0;
  }
  if (backup.format!==1||!backup.tables||!backup.counts||
      !tables.every(table=>Array.isArray(backup.tables[table])&&backup.tables[table].length===backup.counts[table])) {
    throw Error('Invalid backup format or table counts.');
  }
  const db=await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('LOCK TABLE '+[...tables,'myria_sessions'].join(',')+' IN ACCESS EXCLUSIVE MODE');
    for (const table of [...tables,'myria_sessions']) {
      const {rows:[row]}=await db.query(`SELECT EXISTS(SELECT 1 FROM ${table}) AS populated`);
      if (row.populated) throw Error('Restore requires an empty game database.');
    }
    for (const table of tables) {
      const result=await db.query(`INSERT INTO ${table} SELECT * FROM jsonb_populate_recordset(NULL::${table},$1::jsonb)`,
        [JSON.stringify(backup.tables[table])]);
      if (result.rowCount!==backup.counts[table]) throw Error('Restore record counts did not match.');
    }
    await db.query('COMMIT');
    return {createdAt:backup.createdAt,counts:backup.counts,roles:backup.roles};
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export function createBackupEndpoint({pool,signer,recipient,roles,log,now=Date.now}) {
  const readKey=key=>createPublicKey({key:Buffer.from(key,'base64'),type:'spki',format:'der'});
  const signingKey=readKey(signer),recipientKey=readKey(recipient);
  if (signingKey.asymmetricKeyType!=='ed25519'||recipientKey.asymmetricKeyType!=='rsa'||
      recipientKey.asymmetricKeyDetails.modulusLength<3072) throw Error('Invalid backup public keys.');
  let inProgress=false;
  return async (request,response,url)=>{
    const timestamp=request.headers['x-myria-backup-time'];
    const signature=request.headers['x-myria-backup-signature'];
    const authorized=request.method==='GET'&&!url.search&&/^\d{10}$/.test(timestamp??'')&&
      Math.abs(now()-Number(timestamp)*1000)<90_000&&/^[A-Za-z0-9+/]{86}==$/.test(signature??'')&&
      verify(null,Buffer.from('GET '+backupPath+'\n'+timestamp),signingKey,Buffer.from(signature,'base64'));
    const headers={'Cache-Control':'private, no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
    if (!authorized) return response.writeHead(404,headers).end();
    if (inProgress) return response.writeHead(503,{...headers,'Retry-After':'10'}).end();
    inProgress=true;
    try {
      const {counts,payload}=await readBackup(pool,roles);
      const sealed=await sealBackup(payload,recipientKey);
      response.writeHead(200,{...headers,'Content-Length':Buffer.byteLength(sealed)}).end(sealed);
      log({event:'multiplayer.backup_export',counts,bytes:Buffer.byteLength(sealed)});
    } catch {
      response.writeHead(503,headers).end();
      log({event:'multiplayer.backup_failed'});
    } finally {
      inProgress=false;
    }
  };
}
