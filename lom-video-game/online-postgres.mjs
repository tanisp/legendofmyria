import { createOnlineService, digest, guestCookieName, playerCookieName, readOnlineBody, readRoomHovers, requestCookie, roomConnections, roomHoverEntry } from './online.mjs';
import { keepRunHistory, isRunDevice } from './public/run-history.js';
import { backfillRedDraws, needsRedDrawBackfill } from './public/red-draw-history.js';
import { onlineProtocol } from './public/online-protocol.js';
import { redeemStudioTicket } from './studio-exchange.mjs';
import { roomUpdates } from './online-updates.mjs';

const json=JSON.stringify;
const keyed=(rows,key,value='data')=>Object.fromEntries(rows.map(row=>[row[key],row[value]]));
const mapKey=(user,id)=>user+'\0'+id;
const hostOf=room=>room.seats[0].user;
const membersOf=room=>room.seats.map(seat=>seat.user);
const isEnded=run=>run&&(['victory','defeat'].includes(run.phase)||run.abandoned);
const accountName=name=>typeof name==='string'?name.trim().toLowerCase():'';
const cookies=(request,name)=>{ const token=requestCookie(request,name); return token?digest(token):null; };
const roomSnapshotInterval=16;
const roomRoute=/^\/rooms\/([\w-]{12})(?:\/([\w-]+))?$/;

function roomDirectory(room) {
  const {id,seats,closedAt,listed,revision}=room;
  const reward=room.run?.phase==='rewards'?room.run.reward:null;
  const hoverReward=reward&&{locked:reward.locked,
    rows:reward.rows.map(row=>row.map(({card,virtue})=>({card:{id:card.id},virtue}))),
    add:reward.add?.map(card=>card&&{id:card.id})};
  return {id,seats,closedAt,listed,revision,pingId:room.ping?.id??0,...(reward?{hoverReward}:{}),
    run:room.run?{phase:room.run.phase,depth:room.run.depth,abandoned:room.run.abandoned,encounter:room.run.node?.encounter??null}:null};
}

function snapshot(room) {
  const {actionReceipts,checkpoints,run,...state}=room;
  if (!run) return {...state,run};
  const {replay,...gameplay}=run;
  return {...state,run:{...gameplay,replay:replay&&{...replay,frames:[]}}};
}

// Journal resolved changes so recovery never reruns random draws, timers, or newer game rules.
function roomPatch(before,after,path=[],patch=[]) {
  if (before===after) return patch;
  if (Array.isArray(before)&&Array.isArray(after)) {
    if (before.length!==after.length) patch.push([path.concat('length'),after.length]);
    after.forEach((value,index)=>roomPatch(before[index],value,path.concat(index),patch));
  } else if (before&&after&&typeof before==='object'&&typeof after==='object'&&
      !Array.isArray(before)&&!Array.isArray(after)) {
    for (const key of Object.keys(before)) if (!Object.hasOwn(after,key)) patch.push([path.concat(key)]);
    for (const key of Object.keys(after)) roomPatch(Object.hasOwn(before,key)?before[key]:undefined,after[key],path.concat(key),patch);
  } else patch.push([path,after]);
  return patch;
}

const journalFor=room=>`ARRAY(SELECT patch FROM myria_room_updates WHERE room_id=${room} ORDER BY revision)`;
export const storedRoomColumns=`r.state,${journalFor('r.id')} AS updates`;

export function restoreRoom({state,updates}) {
  for (const patch of updates) {
    for (const [path,value] of patch) {
      const owner=path.slice(0,-1).reduce((object,key)=>object[key],state);
      const key=path.at(-1);
      if (value===undefined) delete owner[key];
      else if (Array.isArray(owner)&&key==='length') owner.length=value;
      else Object.defineProperty(owner,key,{value,enumerable:true,writable:true,configurable:true});
    }
  }
  return state;
}

export async function putRoom(db,room) {
  await db.query(`WITH saved AS (INSERT INTO myria_rooms(id,host,members,revision,phase,closed,listed,directory,state)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(id) DO UPDATE
    SET host=EXCLUDED.host,members=EXCLUDED.members,revision=EXCLUDED.revision,phase=EXCLUDED.phase,
      closed=EXCLUDED.closed,listed=EXCLUDED.listed,directory=EXCLUDED.directory,state=EXCLUDED.state)
    DELETE FROM myria_room_updates WHERE room_id=$1`,
  [room.id,hostOf(room),membersOf(room),room.revision,room.run?.phase??null,Boolean(room.closedAt),
    room.listed===true, json(roomDirectory(room)),json(snapshot(room))]);
}

export async function appendFrames(db,id,run,frames,offset=0) {
  if (!frames.length) return;
  await db.query(`INSERT INTO myria_replay_frames(room_id,run_id,ordinal,frame)
    SELECT $1,$2,$3+ordinality-1,value FROM jsonb_array_elements($4::jsonb) WITH ORDINALITY`,
  [id,run.startedAt,offset,json(frames)]);
}

async function saveRoomAction(db,room,changed,frames,offset,receipts,journal) {
  if (!changed&&!frames.length&&!receipts.length) return;
  const checkpoints=room.checkpoints;
  const state=changed?json(snapshot(room)):null;
  const patch=state&&journal&&checkpoints&&!checkpoints.added.length&&journal.hasHistory&&
    journal.count<roomSnapshotInterval-1?json(roomPatch(journal.before,JSON.parse(state))):null;
  const append=patch&&patch.length<state.length/2;
  const values=[room.id,hostOf(room),membersOf(room),room.revision,room.run?.phase??null,Boolean(room.closedAt),
    room.listed===true,json(roomDirectory(room))];
  if (append) {
    await db.query(`WITH saved AS (
      UPDATE myria_rooms SET host=$2,members=$3,revision=$4,phase=$5,closed=$6,listed=$7,directory=$8 WHERE id=$1
    ), journal AS (
      INSERT INTO myria_room_updates(room_id,revision,patch) VALUES($1,$4,$9)
    ), replay AS (
      INSERT INTO myria_replay_frames(room_id,run_id,ordinal,frame)
      SELECT $1,$10,$11+ordinality-1,value FROM jsonb_array_elements($12::jsonb) WITH ORDINALITY
    )
    INSERT INTO myria_action_receipts(room_id,run_id,action_key,receipt)
      SELECT $1,$10,key,value FROM jsonb_each($13::jsonb)`,
    [...values,patch,room.run.startedAt,offset,json(frames),json(Object.fromEntries(receipts))]);
    return 'journal';
  }
  // Keep undo snapshots in PostgreSQL. Normal moves only send the current state and newly created checkpoints.
  await db.query(`WITH saved AS (
    UPDATE myria_rooms r SET host=$2,members=$3,revision=$4,phase=$5,closed=$6,listed=$7,directory=$8,
      state=CASE WHEN NOT $10::boolean THEN $9::jsonb ELSE $9::jsonb
        || jsonb_build_object('previous',COALESCE($9::jsonb->'previous',r.state->'previous'))
        || CASE WHEN NOT ($9::jsonb ? 'previous') THEN
            CASE WHEN r.state ? 'phaseHistory' THEN jsonb_build_object('phaseHistory',r.state->'phaseHistory') ELSE '{}'::jsonb END
          ELSE jsonb_build_object('phaseHistory',(
            SELECT COALESCE(jsonb_agg(value ORDER BY ordinality),'[]'::jsonb) FROM (
              SELECT value,ordinality FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(r.state->'phaseHistory')='array' THEN r.state->'phaseHistory'
                  WHEN r.state#>>'{previous,phase}'<>r.state#>>'{run,phase}' THEN jsonb_build_array(r.state->'previous')
                  ELSE '[]'::jsonb END || $11::jsonb
              ) WITH ORDINALITY ORDER BY ordinality DESC LIMIT 40
            ) recent
          )) END END
    WHERE r.id=$1 AND $9::jsonb IS NOT NULL
  ), checkpointed AS (
    DELETE FROM myria_room_updates WHERE room_id=$1 AND $9::jsonb IS NOT NULL
  ), replay AS (
    INSERT INTO myria_replay_frames(room_id,run_id,ordinal,frame)
    SELECT $1,$12,$13+ordinality-1,value FROM jsonb_array_elements($14::jsonb) WITH ORDINALITY
  )
  INSERT INTO myria_action_receipts(room_id,run_id,action_key,receipt)
    SELECT $1,$12,key,value FROM jsonb_each($15::jsonb)`,
  [...values,state,Boolean(checkpoints),json(checkpoints?.added??[]),
    room.run?.startedAt??null,offset,json(frames),json(Object.fromEntries(receipts))]);
  return changed?'snapshot':'receipt';
}

async function loadReplay(db,room) {
  if (!room.run?.replay) return 0;
  const result=await db.query(`SELECT ordinal,frame FROM myria_replay_frames WHERE room_id=$1 AND run_id=$2
    ORDER BY ordinal`,[room.id,room.run.startedAt]);
  room.run.replay.frames=result.rows.map(row=>row.frame);
}

async function lockKeys(db,keys) {
  for (const key of [...new Set(keys)].sort()) {
    await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[key]);
  }
}

function bufferedResponse() {
  return {status:500,headers:{},body:undefined,
    setHeader(key,value) { this.headers[key]=value; },
    writeHead(status) { this.status=status; return this; },
    end(body) { this.body=body; }};
}

function offlineView(rows) {
  return {
    offlineAccounts:[...new Map([...rows.values()].map(row=>[row.username,{user:row.username,name:row.display}])).values()],
    offlineHistory(user,id) {
      return [...rows.values()].flatMap(row=>{
        if (row.username!==user||row.erased||!row.summary||id&&row.id!==id||!keepRunHistory(row.summary)) return [];
        const summary=needsRedDrawBackfill(row.summary)?backfillRedDraws(row.summary,row.replay).run:row.summary;
        return [id&&row.replay?{...summary,replay:row.replay}:summary];
      });
    },
    erasedOfflineRecaps(user) { return [...rows.values()].filter(row=>row.username===user&&row.erased).map(row=>row.id); },
    removeOfflineRecap(user,id) {
      const key=mapKey(user,id);
      if (!rows.get(key)?.erased) rows.delete(key);
    },
    eraseOfflineRecap(user,id) {
      const key=mapKey(user,id);
      rows.set(key,{username:user,id,display:rows.get(key)?.display??user,summary:null,replay:null,erased:true});
    },
    storeOfflineRecap(user,display,run) {
      const key=mapKey(user,run.id), previous=rows.get(key);
      if (previous?.erased) return false;
      if (!keepRunHistory(run)) return true;
      const {replay,replayAvailable,...summary}=run;
      if (!isRunDevice(summary.device)&&isRunDevice(previous?.summary?.device)) summary.device=previous.summary.device;
      const recording=replay??previous?.replay??null;
      rows.set(key,{username:user,id:run.id,display,summary:{...summary,...(recording?{replayAvailable:true}:{})},
        replay:recording,erased:false});
      return true;
    }
  };
}

function same(before,after) { return json(before)===json(after); }
async function syncMap(previous,current,put,remove) {
  for (const [key,value] of current) if (!same(previous.get(key),value)) await put(key,value);
  for (const [key,value] of previous) if (!current.has(key)) await remove(key,value);
}
const entries=object=>new Map(Object.entries(object));
const retained=object=>entries(structuredClone(object));

async function readPresence(db,id,now,includeHovers) {
  const {rows:[row]}=await db.query(`SELECT r.directory, r.revision, r.members,
    r.closed OR (r.phase IS NULL AND EXISTS(SELECT 1 FROM myria_host_lobbies h
      WHERE h.username=r.host AND h.room_id<>r.id)) AS closed,
    CASE WHEN r.phase='rewards' THEN COALESCE(r.directory->'hoverReward',r.state#>'{run,reward}') END AS reward,
    CASE WHEN $3 THEN (SELECT jsonb_object_agg(username,data) FROM myria_presence
      WHERE room_id=r.id AND expires>$2) END AS hovers
    FROM myria_rooms r WHERE r.id=$1`,[id,now,includeHovers]);
  if (row?.directory.run) {
    const {seats,run}=row.directory;
    run.party=seats;
    run.reward=row.reward;
  }
  return row;
}

function checkPresenceRequest(condition,status,message) {
  if (!condition) throw Object.assign(new Error(message),{status});
}

async function writePresence(db,id,viewer,payload,now) {
  checkPresenceRequest(viewer,401,'Open the invite link to join as a guest.');
  const row=await readPresence(db,id,now,false);
  checkPresenceRequest(row,404,'That invite room could not be found.');
  checkPresenceRequest(!row.closed,410,row.directory.run?.abandoned?'The host abandoned this run.':'The host closed this lobby.');
  checkPresenceRequest(row.members.includes(viewer),403,'Join the room first.');
  const entry=roomHoverEntry(row.directory,payload,now);
  if (!entry) {
    await db.query('DELETE FROM myria_presence WHERE room_id=$1 AND username=$2',[id,viewer]);
  } else {
    await db.query(`INSERT INTO myria_presence(room_id,username,expires,data)
      SELECT id,$2,$3,$4 FROM myria_rooms WHERE id=$1 AND NOT closed AND $2=ANY(members)
      ON CONFLICT(room_id,username) DO UPDATE SET expires=EXCLUDED.expires,data=EXCLUDED.data`,
    [id,viewer,entry.expires,entry]);
  }
  return {unchanged:true};
}

async function readActionMetadata(db,room,viewer,payload,now) {
  const seat=room.seats.findIndex(member=>member.user===viewer);
  const receiptKey=payload.actionId&&Number.isSafeInteger(payload.runId)?seat+':'+payload.actionId:null;
  const runId=room.run?.replay?room.run.startedAt??null:null;
  // Read the receipt and replay tail after acquiring the room lock, so a waiting retry sees the previous commit.
  const {rows:[metadata]}=await db.query(`WITH related AS MATERIALIZED (
      SELECT CASE WHEN phase='combat' AND NOT (directory->'run' ? 'encounter')
        THEN jsonb_set(directory,'{run,encounter}',COALESCE(state#>'{run,node,encounter}','null'::jsonb))
        ELSE directory END AS directory,host,members
      FROM myria_rooms WHERE members && $2::text[] OR host=ANY($2::text[])
    ), names AS (
      SELECT unnest($2::text[] || $3::text[]) AS username
      UNION SELECT unnest(members) FROM related
    )
    SELECT ${journalFor('$1')} AS updates, ARRAY(SELECT directory FROM related) AS summaries,
      COALESCE((SELECT jsonb_object_agg(username,room_id) FROM myria_host_lobbies
        WHERE username=ANY($2::text[] || $7::text[]) OR username IN (SELECT host FROM related)),'{}') AS hosts,
      COALESCE((SELECT jsonb_object_agg(username,data) FROM myria_accounts WHERE username IN (SELECT username FROM names)),'{}') AS users,
      COALESCE((SELECT jsonb_object_agg(username,data) FROM myria_presence WHERE room_id=$1 AND expires>$4),'{}') AS hovers,
      (SELECT to_jsonb(tail) FROM (
        SELECT ordinal,frame FROM myria_replay_frames WHERE room_id=$1 AND run_id=$5 ORDER BY ordinal DESC LIMIT 1
      ) AS tail) AS replay,
      (SELECT receipt FROM myria_action_receipts WHERE room_id=$1 AND run_id=$6 AND action_key=$8) AS receipt`,
    [room.id,[viewer,accountName(payload.username)].filter(Boolean),membersOf(room),now,runId,receiptKey?payload.runId:null,[hostOf(room)],receiptKey]);
  if (metadata.receipt) room.actionReceipts={[receiptKey]:metadata.receipt};
  return metadata;
}

function readSessions(db,sessionKey,guestKey,now) {
  return db.query(`SELECT s.* FROM myria_sessions s LEFT JOIN myria_accounts a ON a.username=s.username
    WHERE s.token_hash=ANY($1::text[]) AND s.expires>$2
      AND (s.guest OR s.studio IS NOT NULL OR a.username IS NOT NULL AND a.data->>'active' IS DISTINCT FROM 'false')`,
    [[sessionKey,guestKey].filter(Boolean),now]);
}

async function updatesViewer(pool,request,room) {
  const sessionKey=cookies(request,playerCookieName), guestKey=cookies(request,guestCookieName);
  if (!sessionKey&&!guestKey) return null;
  const db=await pool.connect();
  try {
    const {rows}=await readSessions(db,sessionKey,guestKey,Date.now());
    const account=rows.find(row=>row.token_hash===sessionKey&&!row.guest);
    const user=account?.studio?'studio:'+account.studio.id:
      account?.username??rows.find(row=>row.token_hash===guestKey&&row.guest)?.username;
    if (!user) return null;
    const member=await db.query('SELECT 1 FROM myria_rooms WHERE id=$1 AND NOT closed AND $2=ANY(members)',[room,user]);
    return member.rowCount?{user}:null;
  } finally { db.release(); }
}

async function readContext(db,request,url,path,payload,write,journalWrites) {
  const [,routeId,operation]=roomRoute.exec(path)??[];
  const selected=path==='/rooms'&&/^[\w-]{12}$/.test(payload.id??'')?payload.id:routeId;
  const sessionKey=cookies(request,playerCookieName), guestKey=cookies(request,guestCookieName);
  const now=Date.now();
  let sessions=await readSessions(db,sessionKey,guestKey,now);
  const studioSession=sessions.rows.find(row=>row.token_hash===sessionKey&&row.studio);
  if (studioSession) request.studio={identity:studioSession.studio,linked:true};
  const login=sessions.rows.find(row=>row.token_hash===sessionKey&&!row.guest)?.username;
  const viewer=request.studio?.identity?'studio:'+request.studio.identity.id:
    login??sessions.rows.find(row=>row.token_hash===guestKey&&row.guest)?.username;
  const target=accountName(payload.action==='create'?payload.username:payload.id);
  if (write&&routeId&&operation==='hover') return writePresence(db,routeId,viewer,payload,now);
  if (!write&&routeId&&!operation&&viewer&&url.searchParams.has('revision')) {
    const row=await readPresence(db,routeId,now,url.searchParams.has('hover'));
    if (row&&!row.closed&&row.members.includes(viewer)&&row.revision===url.searchParams.get('revision')&&
        (!url.searchParams.has('ping')||String(row.directory.pingId??0)===url.searchParams.get('ping'))) {
      const connections=roomConnections(routeId,row.members,viewer,now);
      const connectionUpdate=url.searchParams.has('connections')&&url.searchParams.get('connections')!==json(connections)?{connections}:null;
      if (!url.searchParams.has('hover')) return connectionUpdate?{presence:connectionUpdate}:{unchanged:true};
      const hovers=readRoomHovers(row.directory,user=>row.hovers?.[user],now);
      if (url.searchParams.get('hover')===json(hovers)) return connectionUpdate?{presence:connectionUpdate}:{unchanged:true};
      if (url.searchParams.get('presence')==='1') return {presence:{hovers,...connectionUpdate}};
    }
  }
  const remote=request.onlineClientAddress;
  const attemptKeys=path==='/session'&&write?['auth:'+remote,'user:'+accountName(payload.username)]:
    path==='/account'&&write&&viewer?['profile:'+viewer]:
    operation==='join'?['join:'+viewer,'guest-join:'+remote]:[];
  if (write) {
    const locks=[...attemptKeys];
    if (path==='/rooms'&&viewer) locks.push('host:'+viewer);
    if (path==='/account'&&viewer) locks.push('account:'+viewer);
    if (path==='/accounts'&&target) locks.push('account:'+target);
    if (path==='/session') locks.push('account:'+accountName(payload.username));
    if (path==='/history'&&viewer) locks.push('history:'+viewer);
    await lockKeys(db,locks);
  }
  const history=path==='/history'&&(write?payload.action==='erase':true);
  const directory=history&&url.searchParams.has('accounts');
  const subject=String((write?payload.account:url.searchParams.get('account'))??viewer??'').replace(/^player:/,'');
  const historyMode=write?payload.mode:url.searchParams.get('mode');
  const historyId=write?payload.id??payload.run?.id:url.searchParams.get('run');
  const onlineHistory=history&&historyMode!=='offline'&&Boolean(subject);
  const offlineSubject=history?subject:path==='/history'?viewer:'';
  const sessionDirectory=['/session','/logout','/account','/rooms'].includes(path)||
    Boolean(selected&&!['hover','energy-preference','relic-preference'].includes(operation));
  const listing=path==='/session'&&url.searchParams.has('lobbies');
  const isAction=write&&operation==='action';
  let rows=[];
  const compactAction=isAction&&!['undo','debug'].includes(payload.command?.type);
  if (selected) {
    const columns=compactAction?`r.state - 'phaseHistory' AS state,
      jsonb_typeof(r.state->'phaseHistory')='array' AS has_history,
      CASE WHEN jsonb_typeof(r.state->'phaseHistory')='array' THEN jsonb_array_length(r.state->'phaseHistory')>0
        ELSE r.state#>>'{previous,phase}'<>r.state#>>'{run,phase}' END AS previous_phase`:write?'r.state':storedRoomColumns;
    ({rows}=await db.query('SELECT '+columns+' FROM myria_rooms r WHERE r.id=$1'+(write?' FOR NO KEY UPDATE':''),[selected]));
  } else if (path==='/rooms'&&viewer&&write) {
    ({rows}=await db.query('SELECT state FROM myria_rooms WHERE host=$1 ORDER BY id FOR UPDATE',[viewer]));
  } else if (onlineHistory) {
    ({rows}=await db.query(`SELECT ${write?'r.state':storedRoomColumns} FROM myria_rooms r WHERE members @> ARRAY[$1]::text[]
      AND (phase IN ('victory','defeat') OR (closed AND phase IS NOT NULL)) ORDER BY id`+(write?' FOR UPDATE':''),[subject]));
  }

  // A concurrent move can commit while the room lock is being acquired. Read the journal
  // in the following statement so its view includes the same latest revision as the locked row.
  const action=isAction&&rows.length?await readActionMetadata(db,rows[0].state,viewer,payload,now):null;
  if (action) rows[0].updates=action.updates;
  else if (write&&rows.length) {
    const updates=await db.query(`SELECT room_id,jsonb_agg(patch ORDER BY revision) AS patches FROM myria_room_updates
      WHERE room_id=ANY($1::text[]) GROUP BY room_id`,[rows.map(row=>row.state.id)]);
    const byRoom=keyed(updates.rows,'room_id','patches');
    for (const row of rows) row.updates=byRoom[row.state.id]??[];
  }
  const roomRows=rows.map(restoreRoom);
  const actionRoom=action?roomRows[0]:null;
  const actionRevision=actionRoom?.revision;
  const journal=compactAction&&action&&journalWrites
    ?{before:structuredClone(actionRoom),count:rows[0].updates.length,hasHistory:rows[0].has_history}:null;
  if (compactAction&&actionRoom) actionRoom.checkpoints={previousPhase:rows[0].previous_phase===true,added:[]};
  const originals=new Map(isAction?[]:roomRows.map(room=>[room.id,json(snapshot(room))]));
  const replayStart=new Map();
  for (const room of roomRows) {
    if (onlineHistory||path==='/rooms'&&write&&isEnded(room.run)) await loadReplay(db,room);
    else if (action&&room.run?.replay) {
      room.run.replay.frames=action.replay?[action.replay.frame]:[];
      replayStart.set(room.id,action.replay?.ordinal??0);
    }
  }
  const replayFrameCounts=new Map(roomRows.map(room=>[room.id,room.run?.replay?.frames?.length??0]));
  const summaries=action?{rows:action.summaries.map(directory=>({directory}))}:sessionDirectory?await db.query(listing?`SELECT directory FROM myria_rooms
    WHERE listed AND NOT closed AND phase IS NULL AND cardinality(members)<6`:
    `SELECT CASE WHEN phase='combat' AND NOT (directory->'run' ? 'encounter')
      THEN jsonb_set(directory,'{run,encounter}',COALESCE(state#>'{run,node,encounter}','null'::jsonb))
      ELSE directory END AS directory
    FROM myria_rooms WHERE members && $1::text[] OR host=ANY($1::text[])`,
  listing?[]:[[viewer,accountName(payload.username)].filter(Boolean)]):{rows:[]};
  const rooms=Object.fromEntries([...summaries.rows.map(row=>row.directory),...roomRows].map(room=>[room.id,room]));
  const hosts=[...new Set([viewer,accountName(payload.username),...Object.values(rooms).map(hostOf)].filter(Boolean))];
  const hostLobbies=action?.hosts??keyed((await db.query('SELECT username,room_id FROM myria_host_lobbies WHERE username=ANY($1::text[])',[hosts])).rows,'username','room_id');

  const affected=[viewer,login,accountName(payload.username),target,...Object.values(rooms).flatMap(membersOf)].filter(Boolean);
  const users=action?.users??keyed((await db.query(directory||path==='/accounts'?'SELECT username,data FROM myria_accounts':
    'SELECT username,data FROM myria_accounts WHERE username=ANY($1::text[])',directory||path==='/accounts'?[]:[affected])).rows,'username');
  if (write&&(path==='/account'||path==='/accounts')) {
    const others=await db.query('SELECT * FROM myria_sessions WHERE username=ANY($1::text[]) AND NOT guest',[[viewer,target].filter(Boolean)]);
    sessions={rows:[...new Map([...sessions.rows,...others.rows].map(row=>[row.token_hash,row])).values()]};
  }
  const attempts=attemptKeys.length?keyed((await db.query('SELECT key,data FROM myria_attempts WHERE key=ANY($1::text[])',[attemptKeys])).rows,'key'):{};
  const accounts=sessions.rows.filter(row=>!row.guest);
  const guests=sessions.rows.filter(row=>row.guest);
  const sessionMap=rows=>Object.fromEntries(rows.map(row=>[row.token_hash,{user:row.username,expires:Number(row.expires)}]));
  const data={users,rooms,hostLobbies,attempts,sessions:sessionMap(accounts),guestSessions:sessionMap(guests)};

  const archives=new Map((onlineHistory?await db.query('SELECT archive_id,record FROM myria_completed WHERE members @> ARRAY[$1]::text[]',[subject]):{rows:[]})
    .rows.map(({archive_id,record})=>[archive_id,{...record,path:archive_id}]));
  const offlineRows=new Map((directory?await db.query('SELECT DISTINCT ON(username) username,id,display,erased FROM myria_offline ORDER BY username,id'):
    offlineSubject&&path==='/history'?await db.query(`SELECT * FROM myria_offline WHERE username=$1
      AND ($2::text IS NULL OR id=$2 OR erased)`,[offlineSubject,historyId??null]):{rows:[]})
    .rows.map(row=>[mapKey(row.username,row.id),row]));
  const hovers=action?new Map(Object.entries(action.hovers)):new Map((selected?await db.query(
    'SELECT username,data FROM myria_presence WHERE room_id=$1 AND expires>$2',[selected,now]):{rows:[]})
    .rows.map(row=>[row.username,row.data]));
  const room=selected&&rooms[selected];
  const before={users:retained(users),sessions:retained(data.sessions),guestSessions:retained(data.guestSessions),
    attempts:retained(data.attempts),hosts:retained(hostLobbies),archives:new Map(archives),offline:new Map(offlineRows),
    hovers:new Map(hovers),receipts:new Map(Object.entries(room?.actionReceipts??{}))};
  const storage={data,archives,hovers,...offlineView(offlineRows),commit() {}};

  async function save(status) {
    await syncMap(before.attempts,entries(data.attempts),(key,value)=>db.query(`INSERT INTO myria_attempts(key,data) VALUES($1,$2)
      ON CONFLICT(key) DO UPDATE SET data=EXCLUDED.data`,[key,value]),
    key=>db.query('DELETE FROM myria_attempts WHERE key=$1',[key]));
    if (status>=400) return;
    if (actionRoom) {
      const frames=actionRoom.run?.replay?.frames??[];
      const existingFrames=replayFrameCounts.get(actionRoom.id)??0;
      const offset=(replayStart.get(actionRoom.id)??0)+existingFrames;
      const receipts=Object.entries(actionRoom.actionReceipts??{}).filter(([key])=>!before.receipts.has(key));
      return saveRoomAction(db,actionRoom,actionRoom.revision!==actionRevision,frames.slice(existingFrames),offset,receipts,journal);
    }
    if (studioSession&&path==='/logout') await db.query('DELETE FROM myria_sessions WHERE token_hash=$1',[sessionKey]);
    for (const [group,guest] of [['sessions',false],['guestSessions',true]]) {
      await syncMap(before[group],entries(data[group]),(hash,value)=>db.query(`INSERT INTO myria_sessions(token_hash,username,expires,guest) VALUES($1,$2,$3,$4)
        ON CONFLICT(token_hash) DO UPDATE SET expires=EXCLUDED.expires`,[hash,value.user,value.expires,guest]),
      hash=>db.query('DELETE FROM myria_sessions WHERE token_hash=$1',[hash]));
    }
    await syncMap(before.users,entries(users),(key,value)=>db.query(`INSERT INTO myria_accounts VALUES($1,$2)
      ON CONFLICT(username) DO UPDATE SET data=EXCLUDED.data`,[key,value]),()=>{});
    await syncMap(before.hosts,entries(hostLobbies),(key,value)=>db.query(`INSERT INTO myria_host_lobbies VALUES($1,$2)
      ON CONFLICT(username) DO UPDATE SET room_id=EXCLUDED.room_id`,[key,value]),()=>{});
    for (const current of Object.values(rooms)) {
      if (!originals.has(current.id)&&!roomRows.includes(current)&&summaries.rows.some(row=>row.directory===current)) continue;
      if (originals.get(current.id)!==json(snapshot(current))) await putRoom(db,current);
      const frames=current.run?.replay?.frames??[];
      const reused=roomRows.some(row=>row===current)&&originals.has(current.id);
      const count=reused?(replayFrameCounts.get(current.id)??0):0;
      if (frames.length>count) {
        const offset=(replayStart.get(current.id)??0)+count;
        await appendFrames(db,current.id,current.run,frames.slice(count),offset);
      }
    }
    if (room&&payload.actionId&&Number.isSafeInteger(payload.runId)) {
      for (const [key,receipt] of Object.entries(room.actionReceipts??{})) if (!before.receipts.has(key)) {
        await db.query('INSERT INTO myria_action_receipts VALUES($1,$2,$3,$4)',[room.id,payload.runId,key,receipt]);
      }
    }
    await syncMap(before.hovers,hovers,(key,value)=>db.query(`INSERT INTO myria_presence VALUES($1,$2,$3,$4)
      ON CONFLICT(room_id,username) DO UPDATE SET expires=EXCLUDED.expires,data=EXCLUDED.data`,[selected,key,value.expires,value]),
    key=>db.query('DELETE FROM myria_presence WHERE room_id=$1 AND username=$2',[selected,key]));
    await syncMap(before.archives,archives,(key,value)=>db.query(`INSERT INTO myria_completed VALUES($1,$2,$3)
      ON CONFLICT(archive_id) DO NOTHING`,[key,value.players.map(seat=>seat.user),value]),
    key=>db.query('DELETE FROM myria_completed WHERE archive_id=$1',[key]));
    await syncMap(before.offline,offlineRows,(_,row)=>db.query(`INSERT INTO myria_offline VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(username,id) DO UPDATE SET display=EXCLUDED.display,summary=EXCLUDED.summary,replay=EXCLUDED.replay,erased=EXCLUDED.erased`,
    [row.username,row.id,row.display,row.summary,row.replay,row.erased]),
    (_,row)=>db.query('DELETE FROM myria_offline WHERE username=$1 AND id=$2',[row.username,row.id]));
  }
  return {storage,save};
}

export function createPostgresOnline({pool,origin,allowsOrigin=value=>value===origin,developers,creators,studioExchange,clientAddress=request=>request.socket.remoteAddress,log=()=>{},journalWrites=process.env.MYRIA_ROOM_JOURNAL!=='0'}) {
  const updates=roomUpdates(pool,(request,room)=>updatesViewer(pool,request,room),allowsOrigin,readSnapshot);
  async function readSnapshot(request,room) {
    const db=await pool.connect();
    try {
      const path=`/rooms/${room}`;
      const url=new URL(path,origin??'http://localhost');
      const response=bufferedResponse();
      const context=await readContext(db,request,url,path,{},false,journalWrites);
      await createOnlineService({storage:context.storage,origin,allowsOrigin,developers,creators})(request,response,url,path);
      return response.status===200&&JSON.parse(response.body);
    } finally { db.release(); }
  }
  return async function online(request,response,url,path) {
    const stream=/^\/rooms\/([\w-]{12})\/updates$/.exec(path);
    if (request.method==='GET'&&stream) {
      try { return await updates(request,response,stream[1],url.searchParams.get('snapshot')==='1'); }
      catch { if (!response.headersSent) response.writeHead(503); return response.end(); }
    }
    const since=performance.now();
    const write=request.method==='POST';
    const responseBuffer=bufferedResponse();
    const label=path.replace(/\/rooms\/[\w-]{12}/,'/rooms/:room');
    let db;
    let databaseMs=0,queryMs=0,queries=0,poolWaitMs=0;
    let readMs=0,applyMs=0,saveMs=0,commitMs=0,roomWrite;
    try {
      if (write&&!allowsOrigin(request.headers.origin)) {
        response.writeHead(403,{'Content-Type':'application/json','Cache-Control':'no-store'});
        return response.end(json({error:'This request must come from the game website.'}));
      }
      const payload=write?await readOnlineBody(request,path==='/history'?8*1024*1024:16384):{};
      const began=performance.now();
      db=await pool.connect();
      poolWaitMs=performance.now()-began;
      const measured={async query(...args) {
        const started=performance.now();
        queries++;
        try { return await db.query(...args); }
        finally { queryMs+=performance.now()-started; }
      }};
      await db.query(`${write?'BEGIN':'BEGIN READ ONLY'}; SET LOCAL lock_timeout='3s'`);
      if (write&&path==='/studio-exchange') {
        const cookie=studioExchange&&await redeemStudioTicket(measured,payload.ticket,studioExchange);
        if (cookie) responseBuffer.setHeader('Set-Cookie',cookie);
        responseBuffer.setHeader('Content-Type','application/json');
        responseBuffer.setHeader('Cache-Control','no-store');
        responseBuffer.writeHead(cookie?200:401).end(json(cookie?{linked:true,protocol:onlineProtocol}:
          {error:'The Studio sign-in expired. Open Studio and sign in again.'}));
      } else {
        request.onlineClientAddress=clientAddress(request);
        const readStart=performance.now();
        const context=await readContext(measured,request,url,path,payload,write,journalWrites);
        readMs=performance.now()-readStart;
        if (context.presence) {
          responseBuffer.setHeader('Content-Type','application/json');
          responseBuffer.setHeader('Cache-Control','no-store');
          responseBuffer.writeHead(200).end(json(context.presence));
        } else if (context.unchanged) {
          responseBuffer.setHeader('Cache-Control','no-store');
          responseBuffer.writeHead(204).end();
        } else {
          if (write) request.onlinePayload=payload;
          const applyStart=performance.now();
          await createOnlineService({storage:context.storage,origin,allowsOrigin,developers,creators})(request,responseBuffer,url,path);
          applyMs=performance.now()-applyStart;
          if (write) {
            const saveStart=performance.now();
            roomWrite=await context.save(responseBuffer.status);
            saveMs=performance.now()-saveStart;
          }
        }
      }
      const commitStart=performance.now();
      await db.query('COMMIT');
      commitMs=performance.now()-commitStart;
      databaseMs=performance.now()-began;
      response.writeHead(responseBuffer.status,responseBuffer.headers);
      response.end(responseBuffer.body);
    } catch (error) {
      if (db) await db.query('ROLLBACK').catch(()=>{});
      const status=error.status??503;
      response.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      response.end(json({error:error.status?error.message:'The room service is temporarily unavailable.',protocol:onlineProtocol}));
      if (!error.status) log({event:'multiplayer.storage_error',route:label,code:error.code??'unknown'});
    } finally {
      db?.release();
      log({event:'multiplayer.request',route:label,method:request.method,status:response.statusCode,
        bytes:Buffer.byteLength(responseBuffer.body??''),ms:Math.round(performance.now()-since),
        databaseMs:Math.round(databaseMs),queryMs:Math.round(queryMs),queries,poolWaitMs:Math.round(poolWaitMs),
        ...(label.endsWith('/action')?{readMs:Math.round(readMs),applyMs:Math.round(applyMs),
          saveMs:Math.round(saveMs),commitMs:Math.round(commitMs),roomWrite}:{})});
    }
  };
}
