import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:http';
import { createHmac,generateKeyPairSync,randomUUID,sign } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { spawn,spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createOnlineService,digest } from '../online.mjs';
import { createRun, dispatch } from '../public/engine.js';
import { startReplay } from '../public/run-replay.js';
import { createPostgresOnline,putRoom,restoreRoom,storedRoomColumns } from '../online-postgres.mjs';
import { migrateOnline, onlinePool } from '../online-migrate.mjs';
import { onlineProtocol } from '../public/online-protocol.js';
import { submitOnlineAction } from '../public/online-lobby.js';

const dbUrl=process.env.MYRIA_TEST_DATABASE_URL;
const heroes=['reaver','shifter','tidecaller','spellslinger','adept','crow'];
const password='protocol-test-fixture';
const stageOf=run=>({startedAt:run.startedAt,phase:run.phase,depth:run.depth,node:run.node?.id??null,
  round:run.combat?.round??null,locked:run.reward?.locked??null,revision:run.revision});
const envelope=(room,command)=>({protocol:onlineProtocol,actionId:randomUUID(),runId:room.runId,
  revision:room.revision,command,stage:stageOf(room.run)});

async function transport(makeService,run) {
  let origin,service;
  const server=createServer((request,response)=>{
    const url=new URL(request.url,origin);
    return service(request,response,url,url.pathname);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  const restart=()=>{service=makeService(origin);};
  restart();
  const client=(initialCookie='')=>{
    let cookie=initialCookie;
    const send=async(path,data,status=200)=>{
      const reply=await fetch(origin+path,{method:data===undefined?'GET':'POST',headers:{
        Origin:origin,Cookie:cookie,'Content-Type':'application/json'
      },body:data===undefined?undefined:JSON.stringify(data)});
      for (const header of reply.headers.getSetCookie()) if (/^myria_(?:session|guest)=/.test(header)) cookie=header.split(';')[0];
      const result=reply.status===204?null:await reply.json();
      assert.equal(reply.status,status,JSON.stringify(result?.error??result?.ack));
      return result;
    };
    send.updates=(path,signal)=>fetch(origin+path,{headers:{Origin:origin,Cookie:cookie},signal});
    return send;
  };
  try { await run(client,restart); }
  finally { await new Promise(resolve=>server.close(resolve)); }
}

async function withDatabase(action) {
  const control=onlinePool(dbUrl);
  const schema='transport_test_'+randomUUID().replaceAll('-','');
  let pool;
  try {
    await control.query('CREATE SCHEMA '+schema);
    const url=new URL(dbUrl);
    url.searchParams.set('options','-c search_path='+schema);
    pool=onlinePool(url.href);
    await migrateOnline(pool);
    await action(pool);
  } finally {
    if (pool) await pool.end();
    await control.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');
    await control.end();
  }
}

function pick(room,command) {
  const pair=room.run.reward.rows[command.row][command.col];
  const data=envelope(room,command);
  data.stage.pair=[pair.card.id,pair.card.hit,pair.virtue].join('/');
  return data;
}

async function runScenarios(client,restart,seedFormation) {
  const clients=heroes.map(()=>client());
  await Promise.all(clients.map((member,index)=>member('/session',{mode:'register',username:'fixture-'+index,password})));
  for (const count of [1,2,3,6]) {
    const players=clients.slice(0,count),host=players[0];
    const {room:opened}=await host('/rooms',{},count===1?201:200);
    const path='/rooms/'+opened.id;
    for (const guest of players.slice(1)) await guest(path+'/join',{});
    const act=async(index,operation,body={})=>{
      const {room}=await players[index](path);
      return players[index](path+'/'+operation,{revision:room.revision,...body});
    };
    if (count===3) {
      const removed=players[2];
      await removed(path+'/hover',{kind:'hero',target:'reaver'},204);
      const {room}=await act(0,'kick',{seat:2});
      assert.deepEqual(room.players.map(player=>player.user),['fixture-0','fixture-1']);
      assert.ok(room.hovers.every(hover=>hover.seat!==2));
      await removed(path+'?revision='+room.revision,undefined,403);
      const rejoined=await removed(path+'/join',{});
      assert.ok(rejoined.room.hovers.every(hover=>hover.seat!==2));
    }
    for (const [index] of players.entries()) {
      await act(index,'hero',{id:heroes[index],modifiers:index===0?['heroic']:['legendary'],...(count<3?{mentor:['adept','crow'][index]}:{})});
    }
    if (count>1) {
      await players[1](path+'/hover',{kind:'hero',target:'reaver',pointer:null,offset:null,hero:null},204);
      assert.equal((await host(path)).room.hovers.length,1);
    }
    await host(path+'/energy-preference',{enabled:true},204);
    const {room:started}=await act(0,'start',{seed:617});
    assert.equal(started.run.party.length,count);
    assert.equal(started.autoActivateEnergy,true);
    assert.ok(started.runId);
    const viewer=count-1;
    const save=(await players[viewer]('/session')).rooms.find(room=>room.id===opened.id);
    assert.deepEqual(save,{id:opened.id,host:'fixture-0',phase:'rewards',act:1,
      hero:heroes[viewer],heroCount:count,modifiers:viewer===0?['heroic']:['legendary'],encounter:null});
    await host(path+'?revision='+started.revision,undefined,204);
    await host(path+'/action',{...envelope(started,{type:'pick'}),protocol:999},426);
    const initial=await Promise.all(players.map((member,index)=>member(path+'/action',
      pick(started,{type:'pick',row:0,col:index}))));
    assert.equal(new Set(initial.map(result=>result.ack.revision)).size,count);
    const action=pick((await host(path)).room,{type:'pick',row:1,col:0});
    const accepted=await host(path+'/action',action);
    assert.equal(accepted.ack.duplicate,false);
    restart();
    const retry=await host(path+'/action',action);
    assert.deepEqual(retry.ack,{...accepted.ack,duplicate:true});
    assert.equal(retry.room.revision,accepted.room.revision);
    await host(path+'/action',{...action,command:{type:'pick',row:1,col:1}},409);
    const fresh=client();
    await fresh('/session',{username:'fixture-0',password});
    assert.ok((await fresh('/session')).rooms.some(room=>room.id===opened.id));
    assert.deepEqual((await fresh(path)).room.run,retry.room.run);
    if (count===2) {
      await seedFormation(opened.id);
      restart();
      const {room:formation}=await host(path);
      const legacy={revision:formation.revision,stage:stageOf(formation.run),command:{type:'confirm-formation'}};
      const first=await host(path+'/action',legacy);
      const repeated=await host(path+'/action',legacy);
      assert.deepEqual(repeated.room.ready,[0]);
      assert.equal(first.room.revision,repeated.room.revision);
      await host(path+'/action',envelope(repeated.room,{type:'confirm-formation',ready:false}));
      const ready=envelope((await host(path)).room,{type:'confirm-formation',ready:true});
      const [one,two]=await Promise.all([host(path+'/action',ready),host(path+'/action',ready)]);
      assert.equal([one,two].filter(result=>result.ack.duplicate).length,1);
      assert.deepEqual((await host(path)).room.ready,[0]);
    }
    await act(0,'close',{abandon:true});
  }
}

test('File transport acknowledges commits and deduplicates retries after restart',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'myria-transport-file-'));
  try { await transport(origin=>createOnlineService({directory,origin}),(client,restart)=>runScenarios(client,restart,async id=>{
    const file=join(directory,'rooms.json');
    const store=JSON.parse(await readFile(file,'utf8'));
    store.rooms[id].run.phase='formation';
    await writeFile(file,JSON.stringify(store));
  })); }
  finally { await rm(directory,{recursive:true,force:true}); }
});
test('PostgreSQL transport isolates seats, rooms and retries', {skip:!dbUrl},async()=>{
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin}),(client,restart)=>runScenarios(client,restart,async id=>{
    const {rows:[stored]}=await pool.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE r.id=$1`,[id]);
    const state=restoreRoom(stored);
    state.run.phase='formation';
    await putRoom(pool,state);
  })));
});
test('a guest can rest the whole party once at the campfire',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'lom-campfire-'));
  const seats=[
    {id:'reaver',mentor:'adept',rank:0,user:'host',modifiers:[]},
    {id:'shifter',mentor:'crow',rank:1,user:'guest:campfire',name:'Guest',modifiers:['heroic']}
  ];
  const run=createRun(seats,661);
  run.startedAt=Date.now();
  run.phase='map';
  run.party[0].hp=2;
  run.party[1].hp=2;
  const id='fixture-fire',path='/rooms/'+id;
  const hostToken=randomUUID(),guestToken=randomUUID(),expires=Date.now()+60000;
  const data={
    rooms:{[id]:{id,revision:0,seats,ready:[],run}},
    users:{host:{}},
    sessions:{[digest(hostToken)]:{user:'host',expires}},
    guestSessions:{[digest(guestToken)]:{user:seats[1].user,expires}}
  };
  try {
    await writeFile(join(directory,'rooms.json'),JSON.stringify(data));
    await transport(origin=>createOnlineService({directory,origin}),async client=>{
      const host=client('myria_session='+hostToken),guest=client('myria_guest='+guestToken);
      const {room}=await guest(path);
      await guest(path+'/action',envelope(room,{type:'reveal-map'}),403);
      const rest=envelope(room,{type:'campfire'});
      const finished=await guest(path+'/action',rest);
      assert.equal(finished.room.run.campfire,true);
      assert.deepEqual(finished.room.run.party.map(hero=>hero.hp),[10,7]);
      assert.deepEqual((await host(path)).room.run.party.map(hero=>hero.hp),[10,7]);
      assert.equal((await guest(path+'/action',rest)).ack.duplicate,true);
      await host(path+'/action',envelope(finished.room,{type:'campfire'}),400);
      assert.deepEqual((await host(path)).room.run.party.map(hero=>hero.hp),[10,7]);
    });
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
});

test('PostgreSQL pushes committed room revisions to members and polling covers reconnect', {skip:!dbUrl},async()=>{
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin}),async client=>{
    const host=client(),guest=client(),outsider=client();
    await host('/session',{mode:'register',username:'updates-host',password});
    const {room}=await host('/rooms',{},201);
    const path='/rooms/'+room.id;
    const signal=AbortSignal.timeout(4000);
    assert.equal((await outsider.updates(path+'/updates',signal)).status,403);
    const {room:joined}=await guest(path+'/join',{});
    const stream=await guest.updates(path+'/updates',signal);
    assert.equal(stream.status,200);
    assert.equal(stream.headers.get('content-type'),'text/event-stream');
    const reader=stream.body.getReader();
    const decoder=new TextDecoder();
    try {
      const startup=await reader.read();
      assert.match(decoder.decode(startup.value),/: connected/);
      const {room:selected}=await host(path+'/hero',{revision:joined.revision,id:'reaver',mentor:'adept'});
      const event=await reader.read();
      assert.equal(decoder.decode(event.value),`event: revision\ndata: ${selected.revision}\n\n`);
      assert.equal((await guest(path+'?revision='+joined.revision)).room.revision,selected.revision);
    } finally {
      await reader.cancel();
    }
    const {room:latest}=await host(path);
    const {room:changed}=await host(path+'/hero',{revision:latest.revision,id:'crow',mentor:'adept'});
    const reopened=await guest.updates(path+'/updates',signal);
    await reopened.body.cancel();
    assert.equal((await guest(path+'?revision='+latest.revision)).room.revision,changed.revision);
  }));
});

test('PostgreSQL push delivers confirmed seat-projected room state and resyncs on reconnect', {skip:!dbUrl},async()=>{
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin}),async client=>{
    const host=client(),guest=client(),outsider=client();
    await host('/session',{mode:'register',username:'direct-updates-host',password});
    const {room:created}=await host('/rooms',{},201);
    const path='/rooms/'+created.id;
    const streamPath=path+'/updates?snapshot=1';
    const signal=AbortSignal.timeout(5000);
    assert.equal((await outsider.updates(streamPath,signal)).status,403);
    let {room}=await guest(path+'/join',{});
    ({room}=await host(path+'/hero',{revision:room.revision,id:'reaver',mentor:'adept'}));
    ({room}=await guest(path+'/hero',{revision:room.revision,id:'shifter',mentor:'crow'}));
    ({room}=await host(path+'/start',{revision:room.revision,seed:617}));
    async function open() {
      const response=await guest.updates(streamPath,signal);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('content-type'),'text/event-stream');
      const reader=response.body.getReader();
      const decoder=new TextDecoder();
      let pending='';
      return {close:()=>reader.cancel(),next:async()=>{
        for (;;) {
          const end=pending.indexOf('\n\n');
          if (end>=0) {
            const event=pending.slice(0,end);
            pending=pending.slice(end+2);
            if (event.startsWith('event: snapshot\n')) return JSON.parse(event.slice('event: snapshot\ndata: '.length)).room;
          } else {
            const {done,value}=await reader.read();
            assert.equal(done,false,'Stream closed before the latest room arrived');
            pending+=decoder.decode(value,{stream:true});
          }
        }
      }};
    }
    let stream=await open();
    try {
      const initial=await stream.next();
      assert.equal(initial.seat,1);
      assert.equal(initial.run.startedAt,room.run.startedAt);
      assert.deepEqual(initial.run.party[0].deck,[]);
      assert.ok(initial.run.party[1].deck.length);
      const {room:selected}=await host(path+'/action',pick(room,{type:'pick',row:0,col:0}));
      const next=await stream.next();
      assert.equal(next.revision,selected.revision);
      assert.deepEqual(next.run.reward.picks,selected.run.reward.picks);
      room=selected;
    } finally { await stream.close(); }
    const {room:updated}=await host(path+'/action',pick(room,{type:'pick',row:1,col:0}));
    stream=await open();
    try {
      const reconnected=await stream.next();
      assert.equal(reconnected.revision,updated.revision);
      assert.equal(reconnected.run.startedAt,room.run.startedAt);
      assert.deepEqual(reconnected.run.reward.picks,updated.run.reward.picks);
    } finally { await stream.close(); }
  }));
});

test('PostgreSQL cursor updates and polling do not wait on the gameplay lock', {skip:!dbUrl},async()=>{
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin}),async client=>{
    const host=client(),guest=client();
    await host('/session',{mode:'register',username:'cursor-host',password});
    const {room}=await host('/rooms',{},201);
    const path='/rooms/'+room.id;
    const {room:joined}=await guest(path+'/join',{});
    const lock=await pool.connect();
    try {
      await lock.query('BEGIN');
      await lock.query('SELECT id FROM myria_rooms WHERE id=$1 FOR NO KEY UPDATE',[room.id]);
      const pointer=[300,400];
      const hover={kind:'hero',target:'crow',pointer};
      await guest(path+'/hover',hover,204);
      const poll=path+'?revision='+joined.revision+'&presence=1&hover=';
      const {hovers}=await host(poll);
      assert.deepEqual(hovers,[{seat:1,...hover,offset:null,hero:null}]);
      await host(poll+encodeURIComponent(JSON.stringify(hovers)),undefined,204);
      await guest(path+'/hover',{target:null},204);
      assert.deepEqual((await host(poll+encodeURIComponent(JSON.stringify(hovers)))).hovers,[]);
    } finally {
      await lock.query('ROLLBACK');
      lock.release();
    }
    assert.equal((await host(path)).room.revision,joined.revision);
  }));
});

test('PostgreSQL compact moves preserve earlier phases for undo and rewind', {skip:!dbUrl},async()=>{
  let elevated=false;
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin,
    ...(elevated?{developers:'checkpoint-host',creators:'checkpoint-host'}:{})}),async (client,restart)=>{
    const host=client();
    await host('/session',{mode:'register',username:'checkpoint-host',password});
    await pool.query(`UPDATE myria_accounts SET data=data || '{"developer":true}'::jsonb WHERE username=$1`,['checkpoint-host']);
    elevated=true;
    restart();
    const {room}=await host('/rooms',{},201);
    const path='/rooms/'+room.id;
    const {room:chosen}=await host(path+'/hero',{revision:room.revision,id:'reaver',mentor:'adept'});
    const {room:started}=await host(path+'/start',{revision:chosen.revision,seed:123});
    const {rows:[{state}]}=await pool.query('SELECT state FROM myria_rooms WHERE id=$1',[room.id]);
    state.run.reward.locked=true;
    state.run.reward.tasks=[[]];
    state.phaseHistory=Array.from({length:40},(_,index)=>({phase:'map',revision:index+1}));
    await putRoom(pool,state);
    const {room:moved}=await host(path+'/action',{revision:started.revision,command:{type:'continue'}});
    assert.equal(moved.run.phase,'formation');
    assert.equal(moved.undoAvailable,true);
    assert.equal(moved.previousPhaseAvailable,true);
    const {rows:[{state:saved}]}=await pool.query('SELECT state FROM myria_rooms WHERE id=$1',[room.id]);
    assert.deepEqual(saved.phaseHistory.slice(0,-1),state.phaseHistory.slice(1));
    assert.deepEqual(saved.phaseHistory.at(-1),saved.previous);
    assert.equal(saved.previous.phase,'rewards');
    assert.equal(saved.checkpoints,undefined);
    const {room:rewound}=await host(path+'/action',{revision:moved.revision,command:{type:'debug',action:'previous-phase'}});
    assert.equal(rewound.run.phase,'rewards');
    assert.equal(rewound.run.startedAt,started.run.startedAt);
  }));
});

test('A lost action response is retried with the same ID', async()=>{
  const payload={actionId:randomUUID(),runId:17};
  let attempts=0;
  const result=await submitOnlineAction('fixture',payload,async(_,sent)=>{
    assert.deepEqual(sent,payload);
    if (!attempts++) throw Error('Test network interruption after commit');
    return {ack:{id:payload.actionId,runId:17,revision:2,duplicate:true},room:{revision:2}};
  });
  assert.equal(attempts,2);
  assert.equal(result.ack.duplicate,true);
});


test('DreamHost wrapper recognises all three presence and preference routes',()=>{
  for (const [route,status] of [['hover',413],['energy-preference',413],['relic-preference',413],['kick',413],['unrecognised',404]]) {
    const result=spawnSync('python3',[decodeURIComponent(new URL('../site/cgi/online.cgi',import.meta.url).pathname)],{encoding:'utf8',
      env:{...process.env,REQUEST_URI:'/lom/game/api/online/rooms/abcdefghijkl/'+route,CONTENT_LENGTH:'16385',REQUEST_METHOD:'POST'}});
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,new RegExp('^Status: '+status));
  }
});

for (const algorithm of ['hmac','ed25519']) test('Studio '+algorithm+' exchange preserves identity and can be redeemed once', {skip:!dbUrl},async()=>{
  const key='isolated-fixture-signing-key-with-32-characters';
  const audience='http://api.example.test';
  const pair=algorithm==='ed25519'?generateKeyPairSync('ed25519'):null;
  const publicKey=pair?.publicKey.export({format:'der',type:'spki'}).toString('base64');
  const ticket=exp=>{
    const message=Buffer.from(JSON.stringify({aud:audience,jti:randomUUID(),exp,
      identity:{id:42,name:'fixture-studio',displayName:'Studio Fixture',developer:true,creator:true}})).toString('base64url');
    const signature=pair?sign(null,Buffer.from(message),pair.privateKey):createHmac('sha256',key).update(message).digest();
    return message+'.'+signature.toString('base64url');
  };
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin,studioExchange:{key,publicKey,audience}}),async client=>{
    const member=client();
    const proof=ticket(Date.now()+30000);
    await member('/studio-exchange',{ticket:proof});
    const {user}=await member('/session');
    assert.equal(user.name,'fixture-studio');
    assert.equal(user.creator,true);
    assert.equal(user.linkedStudio,true);
    await member('/studio-exchange',{ticket:proof},401);
    await member('/studio-exchange',{ticket:ticket(Date.now()-500)},401);
    await member('/logout',{});
    assert.equal((await member('/session')).user,null);
  }));
});


test('A new Node process restores the room and its action receipt', {skip:!dbUrl},async()=>{
  await withDatabase(async pool=>{
    const placeholder=createServer();
    await new Promise(resolve=>placeholder.listen(0,'127.0.0.1',resolve));
    const port=placeholder.address().port;
    await new Promise(resolve=>placeholder.close(resolve));
    const origin='http://127.0.0.1:'+port;
    let processHandle,stopped;
    async function start() {
      processHandle=spawn(process.execPath,[decodeURIComponent(new URL('../server.mjs',import.meta.url).pathname),String(port)],{stdio:'ignore',env:{...process.env,DATABASE_URL:pool.options.connectionString,MYRIA_ORIGIN:undefined,RENDER_EXTERNAL_URL:origin,MYRIA_DEPLOY_ENV:'staging',
        MYRIA_BIND:'127.0.0.1',MYRIA_DIAGNOSTICS:'0',MYRIA_ROOM_JOURNAL:'1'}});
      stopped=once(processHandle,'exit');
      for (let count=0;count<100;count++) {
        const health=await fetch(origin+'/healthz').catch(()=>null);
        if (health?.ok) return;
        await delay(25);
      }
      throw Error('Staging Node process did not become ready.');
    }
    async function stop() {
      processHandle.kill('SIGTERM');
      await stopped;
    }
    const client=()=>{
      let cookie='';
      return async (path,data,status=200)=>{
        const response=await fetch(origin+'/lom/game/api/online'+path,{
          method:data===undefined?'GET':'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},
          body:data===undefined?undefined:JSON.stringify(data)
        });
        for (const header of response.headers.getSetCookie()) if (/^myria_(?:session|guest)=/.test(header)) cookie=header.split(';')[0];
        const result=await response.json();
        assert.equal(response.status,status,JSON.stringify(result.error));
        return result;
      };
    };
    try {
      await start();
      const host=client(),guest=client();
      await host('/session',{mode:'register',username:'restart-host',password});
      const {room:opened}=await host('/rooms',{},201);
      const path='/rooms/'+opened.id;
      const directory='/session?lobbies=1';
      assert.deepEqual((await guest(directory)).lobbies,[]);
      await guest(path+'/join',{listed:true},409);
      await host('/rooms',{id:opened.id,listed:true});
      assert.deepEqual((await guest(directory)).lobbies,[{id:opened.id,host:'restart-host',players:1,capacity:6}]);
      const joined=await guest(path+'/join',{listed:true});
      assert.equal(joined.room.players[1].name,'Guest 1');
      assert.deepEqual((await guest(directory)).lobbies,[]);
      const chosen=await host(path+'/hero',{revision:joined.room.revision,id:'reaver',mentor:'adept'});
      const guestChoice=await guest(path+'/hero',{revision:chosen.room.revision,id:'shifter',mentor:'crow'});
      const {room}=await host(path+'/start',{revision:guestChoice.room.revision,seed:617});
      assert.deepEqual((await client()(directory)).lobbies,[]);
      const action=pick(room,{type:'pick',row:0,col:0});
      const applied=await host(path+'/action',action);
      const second=pick(applied.room,{type:'pick',row:1,col:1});
      const recorded=await guest(path+'/action',second);
      const guestView=await guest(path);
      const hostView=await host(path);
      const {rows:[checkpoint]}=await pool.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE r.id=$1`,[room.id]);
      assert.equal(checkpoint.state.revision,applied.room.revision);
      assert.equal(checkpoint.updates.length,1);
      assert.equal(restoreRoom(checkpoint).revision,recorded.room.revision);
      await stop();
      await start();
      assert.deepEqual((await host(path)).room.run,hostView.room.run);
      assert.deepEqual((await guest(path)).room.run,guestView.room.run);
      assert.deepEqual((await guest(path+'/action',second)).ack,{...recorded.ack,duplicate:true});
      const ping=await host(path+'/ping',{target:'reward:0,0',revision:recorded.room.revision});
      const {rows:[materialized]}=await pool.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE r.id=$1`,[room.id]);
      assert.equal(materialized.updates.length,0);
      assert.equal(materialized.state.revision,ping.room.revision);
      assert.deepEqual(ping.room.run,hostView.room.run);
    } finally {
      if (processHandle&&processHandle.exitCode===null&&processHandle.signalCode===null) await stop();
    }
  });
});


test('Staging import preserves account login, room, archive and replay records', {skip:!dbUrl},async()=>{
  const source=await mkdtemp(join(tmpdir(),'myria-import-test-'));
  const id='importroom01';
  const run=createRun([{id:'reaver',mentor:'adept'}],617,'Beta v578');
  run.startedAt=1700000000617;
  startReplay(run);
  const seats=[{id:'reaver',user:'import-owner',mentor:'adept'}];
  const archive={players:seats,run};
  try {
    await transport(origin=>createOnlineService({directory:source,origin}),async client=>{
      await client()('/session',{mode:'register',username:'import-owner',password});
    });
    const file=join(source,'rooms.json');
    const root=JSON.parse(await readFile(file,'utf8'));
    root.rooms[id]={id,seats,revision:3,capacity:1,ready:[],run};
    root.hostLobbies['import-owner']=id;
    await writeFile(file,JSON.stringify(root));
    await mkdir(join(source,'completed'));
    await writeFile(join(source,'completed',id+'-2.json'),JSON.stringify(archive));
    const offline=join(source,'offline-history',digest('import-owner'));
    await mkdir(offline,{recursive:true});
    await writeFile(join(offline,'account.json'),JSON.stringify({user:'import-owner',name:'Imported Owner'}));
    await writeFile(join(offline,'erased-fixture.erased'),'true');
    await withDatabase(async pool=>{
      const execute=async(...args)=>{
        const child=spawn(process.execPath,[decodeURIComponent(new URL('../tools/import-online-store.mjs',import.meta.url).pathname),
          '--source',source,...args],{env:{...process.env,DATABASE_URL:pool.options.connectionString,MYRIA_DEPLOY_ENV:'staging'}});
        child.stderr.resume();
        const lines=[];
        child.stdout.on('data',chunk=>lines.push(String(chunk)));
        const [code]=await once(child,'close');
        return {code,lines:lines.join('')};
      };
      assert.equal((await execute()).code,0);
      assert.equal((await pool.query('SELECT count(*)::int AS count FROM myria_accounts')).rows[0].count,0);
      assert.equal((await execute('--apply')).code,0);
      assert.equal((await execute('--apply')).code,1);
      assert.deepEqual((await pool.query('SELECT record FROM myria_completed')).rows[0].record,JSON.parse(JSON.stringify(archive)));
      const records=(await pool.query('SELECT frame FROM myria_replay_frames ORDER BY ordinal')).rows.map(item=>item.frame);
      assert.deepEqual(records,JSON.parse(JSON.stringify(run.replay.frames)));
      assert.equal((await pool.query('SELECT erased FROM myria_offline')).rows[0].erased,true);
      await transport(origin=>createPostgresOnline({pool,origin}),async client=>{
        const request=client();
        await request('/session',{username:'import-owner',password});
        const {room}=await request('/rooms/'+id);
        assert.equal(room.revision,3);
        assert.equal(room.runId,run.startedAt);
        const {rows:[{state}]}=await pool.query('SELECT state FROM myria_rooms WHERE id=$1',[id]);
        state.run=dispatch(state.run,{type:'debug',action:'jump-encounter',hero:0,
          encounter:'hobgoblin',location:'BGL2'},{allowDebug:true});
        await putRoom(pool,state);
        const preview=async()=> (await request('/session')).rooms.find(room=>room.id===id);
        assert.equal((await preview()).encounter,'Hobgoblin+');
        await pool.query("UPDATE myria_rooms SET directory=directory #- '{run,encounter}' WHERE id=$1",[id]);
        assert.equal((await preview()).encounter,'Hobgoblin+');
      });
    });
  } finally { await rm(source,{recursive:true,force:true}); }
});

test('Account cutover preserves the run seat, archive and erased history while assigning roles', {skip:!dbUrl},async()=>{
  const {transferGameAccount}=await import('../game-account-transfer.mjs');
  const from='studio:73',to='game-owner',developer='game-developer';
  const id='transferroom';
  const run=createRun([{id:'reaver',mentor:'adept'}],617,'Beta v578');
  run.startedAt=1700000000617;
  const seats=[{user:from,id:'reaver',mentor:'adept'}];
  const transfer={from,to,developer};
  await withDatabase(pool=>transport(origin=>createPostgresOnline({pool,origin,developers:to+','+developer,creators:to}),async client=>{
    await assert.rejects(transferGameAccount(pool,transfer),/Both active game accounts/);
    // Register before enabling the privileged-name allowlist, as the cutover does.
    await transport(origin=>createPostgresOnline({pool,origin}),async register=>{
      for (const username of [to,developer]) await register()('/session',{mode:'register',username,password});
    });
    await putRoom(pool,{id,seats,revision:3,capacity:1,ready:[],run});
    await pool.query('INSERT INTO myria_host_lobbies VALUES($1,$2)',[from,id]);
    await pool.query('INSERT INTO myria_completed VALUES($1,$2,$3)',[id+'-1',[from],{players:seats,run}]);
    await pool.query(`INSERT INTO myria_offline VALUES
      ($1,'duplicate','Game Owner',NULL,NULL,true),
      ($2,'duplicate','Old Owner','{}','{}',false),
      ($2,'legacy','Old Owner','{"id":"legacy","outcome":"victory"}','{}',false)`,['player:'+to,from]);
    assert.deepEqual(await transferGameAccount(pool,transfer),{rooms:1,archives:1,offline:3,roles:2});
    assert.deepEqual(await transferGameAccount(pool,transfer),{rooms:0,archives:0,offline:0,roles:2});
    const owner=client();
    const {user}=await owner('/session',{username:to,password});
    assert.equal(user.creator,true);
    assert.equal(user.developer,true);
    const {room}=await owner('/rooms/'+id);
    assert.equal(room.revision,4);
    assert.equal(room.runId,run.startedAt);
    assert.deepEqual(room.run.party.map(hero=>hero.id),['reaver']);
    assert.equal(room.run.phase,run.phase);
    const history=await owner('/history?mode=offline');
    assert.ok(history.runs.some(recap=>recap.id==='legacy'));
    assert.deepEqual(history.erased,['duplicate']);
    const helper=client();
    const {user:helperUser}=await helper('/session',{username:developer,password});
    assert.equal(helperUser.creator,false);
    assert.equal(helperUser.developer,true);
    await helper('/rooms/'+id,undefined,403);
    assert.deepEqual((await pool.query('SELECT members,record FROM myria_completed')).rows[0].members,[to]);
    assert.deepEqual((await pool.query('SELECT username,id,erased,replay FROM myria_offline ORDER BY id')).rows,[
      {username:to,id:'duplicate',erased:true,replay:null},
      {username:to,id:'legacy',erased:false,replay:{}}
    ]);
  }));
});

test('A signed backup restores game data into an empty database without browser sessions', {skip:!dbUrl},async()=>{
  const {backupPath,createBackupEndpoint,openBackup,restoreBackup}=await import('../online-backup.mjs');
  const signer=generateKeyPairSync('ed25519');
  const recipient=generateKeyPairSync('rsa',{modulusLength:3072});
  const publicDER=pair=>pair.publicKey.export({format:'der',type:'spki'}).toString('base64');
  await withDatabase(async source=>{
    await source.query("INSERT INTO myria_accounts VALUES ('fixture', '{\"active\":true}')");
    await source.query("INSERT INTO myria_sessions VALUES ('fixture-session','fixture',123,false,NULL)");
    await source.query("INSERT INTO myria_offline VALUES ('fixture','recap','Fixture','{}','{}',false)");
    const room={id:'fixture-room',seats:[{user:'fixture'}],revision:1};
    await putRoom(source,room);
    await source.query('INSERT INTO myria_room_updates VALUES ($1,2,$2)',[room.id,JSON.stringify([[['revision'],2]])]);
    await source.query('INSERT INTO myria_completed VALUES ($1,$2,$3)',
      ['fixture-archive',['fixture'],{players:[{user:'fixture'}],run:{phase:'victory'}}]);
    const now=Date.now();
    const endpoint=createBackupEndpoint({pool:source,signer:publicDER(signer),recipient:publicDER(recipient),log:()=>{},now:()=>now});
    const request=async (seconds,signed)=>{
      const headers={};
      if (signed) {
        headers['X-Myria-Backup-Time']=String(seconds);
        headers['X-Myria-Backup-Signature']=sign(null,Buffer.from('GET '+backupPath+'\n'+seconds),signer.privateKey).toString('base64');
      }
      const server=createServer((req,res)=>endpoint(req,res,new URL(req.url,'http://localhost')));
      await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
      try { return await fetch('http://127.0.0.1:'+server.address().port+backupPath,{headers}); }
      finally { server.close(); }
    };
    const seconds=Math.floor(now/1000);
    assert.equal((await request(seconds,false)).status,404);
    assert.equal((await request(seconds-100,true)).status,404);
    const response=await request(seconds,true);
    assert.equal(response.status,200);
    const sealed=await response.text();
    assert.doesNotMatch(sealed,/fixture/);
    const payload=await openBackup(sealed,recipient.privateKey);
    await withDatabase(async target=>{
      const {counts}=await restoreBackup(target,payload);
      assert.equal(counts.myria_accounts,1);
      assert.equal(counts.myria_offline,1);
      assert.equal(counts.myria_room_updates,1);
      const {rows:[restored]}=await target.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE r.id=$1`,[room.id]);
      assert.equal(restoreRoom(restored).revision,2);
      assert.deepEqual((await target.query('SELECT * FROM myria_completed')).rows,
        [{archive_id:'fixture-archive',members:['fixture'],record:{players:[{user:'fixture'}],run:{phase:'victory'}}}]);
      assert.deepEqual((await target.query('SELECT username,id FROM myria_offline')).rows,[{username:'fixture',id:'recap'}]);
      assert.equal((await target.query('SELECT * FROM myria_sessions')).rowCount,0);
      await assert.rejects(restoreBackup(target,payload),/empty game database/);
    });
  });
});
