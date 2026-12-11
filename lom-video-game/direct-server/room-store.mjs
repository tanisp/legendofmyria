import {DatabaseSync} from 'node:sqlite';
import {existsSync,mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const file='rooms.sqlite';
const format=1;
function readRoom(db,id){
  const row=db.prepare('SELECT body,frame_count FROM rooms WHERE id=?').get(id);
  if(!row)return;
  const room=JSON.parse(row.body);
  if(row.frame_count!==null){
    const frames=db.prepare('SELECT seq,body FROM frames WHERE room=? ORDER BY seq').all(id);
    if(frames.length!==row.frame_count||frames.some((f,i)=>i!==f.seq))throw Error('Incomplete saved replay');
    room.run.replay.frames=frames.map(f=>JSON.parse(f.body));
  }
  return room;
}

function load(db){
  const data=JSON.parse(db.prepare('SELECT body FROM metadata WHERE id=1').get().body);
  data.rooms=Object.fromEntries(db.prepare('SELECT id FROM rooms ORDER BY rowid').all().map(({id})=>[id,readRoom(db,id)]));
  return data;
}

// A read transaction keeps a room and its replay at the same revision.
export function inspectStore(directory,fn){
  const db=new DatabaseSync(join(directory,file),{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=3000; BEGIN');
    return fn({room:id=>readRoom(db,id),all:()=>load(db),lobbies:()=>db.prepare(
      'SELECT id,phase,players FROM rooms WHERE visible=1 ORDER BY rowid').all()});
  }finally{db.close()}
}

export function openRoomStore(directory){
  mkdirSync(directory,{recursive:true,mode:0o700});
  const path=join(directory,file),legacy=join(directory,'rooms.json'),marker=path+'.initialized';
  if(existsSync(marker)&&!existsSync(path))throw Error('Missing SQLite saves. Restore the server backup before starting.');
  const db=new DatabaseSync(path);
  chmodSync(path,0o600);
  db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON');
  const version=db.prepare('PRAGMA user_version').get().user_version;
  const prior=new Map();
  function writeRoom(room){
    const {id,run}=room;
    if(!/^[\w-]{12}$/.test(id))throw Error('Invalid saved room ID');
    const frames=run?.replay?.frames;
    const snapshot=frames?{...room,run:{...run,replay:{...run.replay,frames:undefined}}}:room;
    const phase=run?.phase??'Lobby';
    db.prepare(`INSERT INTO rooms(id,body,frame_count,phase,players,visible) VALUES(?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET body=excluded.body,frame_count=excluded.frame_count,
      phase=excluded.phase,players=excluded.players,visible=excluded.visible`).run(
      id,JSON.stringify(snapshot),frames?.length??null,phase,room.seats.length,
      Number(!room.closedAt&&!['victory','defeat'].includes(phase)));
    // recordDecision retains earlier immutable frame objects. Replace only
    // the changed suffix on a rewind or when reusing a lobby for a new run.
    const before=prior.get(id)??[],after=frames??[];
    let i=0;
    while(i<before.length&&i<after.length&&before[i]===after[i])i++;
    if(i<before.length)db.prepare('DELETE FROM frames WHERE room=? AND seq>=?').run(id,i);
    if(i<after.length){
      const add=db.prepare('INSERT INTO frames(room,seq,body) VALUES(?,?,?)');
      for(;i<after.length;i++)add.run(id,i,JSON.stringify(after[i]));
    }
  }
  function writeMetadata({rooms,...rest}){
    db.prepare('INSERT INTO metadata VALUES(1,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body').run(JSON.stringify(rest));
  }
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try{fn();db.exec('COMMIT')}catch(error){db.exec('ROLLBACK');throw error}
  }
  try{
    if(!version&&!existsSync(marker)){
      const original=existsSync(legacy)?JSON.parse(readFileSync(legacy,'utf8')):{users:{},sessions:{},rooms:{}};
      transaction(()=>{
        db.exec(`CREATE TABLE metadata(id INTEGER PRIMARY KEY,body TEXT NOT NULL);
          CREATE TABLE rooms(id TEXT PRIMARY KEY,body TEXT NOT NULL,frame_count INTEGER,phase TEXT,players INTEGER,visible INTEGER);
          CREATE TABLE frames(room TEXT REFERENCES rooms(id),seq INTEGER,body TEXT NOT NULL,PRIMARY KEY(room,seq)) WITHOUT ROWID;
          PRAGMA user_version=1;`);
        writeMetadata(original);
        for(const room of Object.values(original.rooms))writeRoom(room);
        if(!isDeepStrictEqual(load(db),original))throw Error('Save migration verification failed');
      });
    }else if(version!==format)throw Error('Unsupported LOM room database version');
    const data=load(db);
    if(!existsSync(marker))writeFileSync(marker,'SQLite v1. Keep this file with rooms.sqlite.\n',{mode:0o600,flag:'wx'});
    const remember=room=>prior.set(room.id,room.run?.replay?.frames?.slice()??[]);
    Object.values(data.rooms).forEach(remember);
    return {data,close:()=>db.close(),commit(rooms=[],metadata=false){
      try{
        transaction(()=>{
          if(metadata)writeMetadata(data);
          for(const room of rooms)writeRoom(room);
        });
        rooms.forEach(remember);
      }catch(error){
        // Never acknowledge a retry using a receipt that failed to persist.
        const restored=load(db);
        for(const key of Object.keys(data))delete data[key];
        Object.assign(data,restored);
        prior.clear();
        Object.values(data.rooms).forEach(remember);
        throw error;
      }
    }};
  }catch(error){db.close();throw error}
}
