import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { createPostgresOnline, appendFrames, putRoom } from '../online-postgres.mjs';
import { migrateOnline, onlinePool } from '../online-migrate.mjs';
import { onlineProtocol } from '../public/online-protocol.js';
import { digest } from '../online.mjs';
import { playDirect, quickParty } from './direct-play.mjs';

const baseline=process.env.MYRIA_LEGACY_ROOT;
const dbUrl=process.env.MYRIA_TEST_DATABASE_URL;
if (!baseline||!dbUrl) throw Error('Set MYRIA_LEGACY_ROOT and MYRIA_TEST_DATABASE_URL for isolated benchmarks.');
const control=onlinePool(dbUrl);
const base=await mkdtemp(join("/tmp",'myria-multiplayer-bench-'));
const stages=new Map();
const parties=(process.env.MYRIA_BENCH_PARTIES??'1,2,3,6').split(',').map(Number);
const concurrency=(process.env.MYRIA_BENCH_ROOMS??'1,6,12,24').split(',').map(Number);
const backends=(process.env.MYRIA_BENCH_BACKENDS??'legacy-cgi,postgres').split(',');
if (backends.some(backend=>!['legacy-cgi','postgres'].includes(backend))) throw Error('Unknown benchmark backend.');
const oneWay=Number(process.env.MYRIA_BENCH_LATENCY_MS??25);
const legacyEntry=resolve(base,'legacy-entry.mjs');
const implementation=pathToFileURL(resolve(baseline,'online.mjs')).href;
const cgi=fileURLToPath(new URL('./legacy-cgi-benchmark.py',import.meta.url));
const samples=value=>{
  const sorted=value.filter(Number.isFinite).sort((a,b)=>a-b);
  const rank=p=>sorted.length?Number(sorted[Math.ceil(p*sorted.length)-1].toFixed(1)):null;
  return {samples:sorted.length,median:rank(.5),p95:rank(.95),p99:rank(.99)};
};

async function requestBody(request) {
  const chunks=[];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString();
}

async function handleLegacy(directory,request,response,url,route,logs) {
  const packet={method:request.method,path:route,query:url.search.slice(1),headers:request.headers,
    address:request.socket.remoteAddress,body:await requestBody(request)};
  return new Promise((done,reject)=>{
    const child=execFile('/usr/bin/python3',[cgi,legacyEntry],{maxBuffer:8*1024*1024,
      env:{...process.env,MYRIA_DATA_DIR:directory,MYRIA_ORIGIN:url.origin,MYRIA_BENCH_NODE:process.execPath}},(error,output)=>{
      if (error) return reject(error);
      const message=JSON.parse(output);
      logs.push(message.resource);
      response.writeHead(message.status,message.headers).end(message.body);
      done();
    });
    child.stdin.end(JSON.stringify(packet));
  });
}

async function fixture(seats,rooms) {
  const initial=stages.get(seats);
  const data={rooms:{},users:{},sessions:{},hostLobbies:{}};
  for (let index=0;index<rooms;index++) {
    const id='audit'+String(index).padStart(7,'0');
    const run=structuredClone(initial);
    run.startedAt=1700000000000+index;
    run.concurrentChoices=true;
    run.elapsedMs=0;
    const players=run.party.map(({id},seat)=>({id,user:'fixture-'+index+'-'+seat}));
    for (const {user} of players) {
      data.users[user]={displayName:user};
      data.sessions[digest(user)]={user,expires:Date.now()+60*60*1000};
    }
    data.rooms[id]={id,seats:players,revision:100,ready:[],run,capacity:seats};
    data.hostLobbies[players[0].user]=id;
  }
  return data;
}

async function trial(backend,seats,rooms) {
  const data=await fixture(seats,rooms);
  const log=[],actions=[],sync=[],polls=[];
  let server, pool, usedSchema;
  const cpuStart=process.cpuUsage();
  const loop=monitorEventLoopDelay({resolution:10});
  let failures=0, inconsistent=0, duplicated=0, timeouts=0;
  let origin, active=0, peakActive=0;
  const memoryStart=process.memoryUsage().rss;
  let maxRss=memoryStart;
  const memProbe=setInterval(()=>{maxRss=Math.max(maxRss,process.memoryUsage().rss);},100);
  const runStart=performance.now();
  try {
    const directory=join(base,backend+'-'+seats+'-'+rooms);
    let invoke;
    if (backend==='postgres') {
      usedSchema='load_test_'+randomUUID().replaceAll('-','');
      await control.query('CREATE SCHEMA '+usedSchema);
      const url=new URL(dbUrl);
      url.searchParams.set('options','-c search_path='+usedSchema);
      pool=onlinePool(url.href);
      await migrateOnline(pool);
      for (const [name,record] of Object.entries(data.users)) await pool.query('INSERT INTO myria_accounts VALUES($1,$2)',[name,record]);
      for (const [hash,record] of Object.entries(data.sessions)) await pool.query('INSERT INTO myria_sessions(token_hash,username,expires,guest) VALUES($1,$2,$3,false)',[hash,record.user,record.expires]);
      for (const [user,id] of Object.entries(data.hostLobbies)) await pool.query('INSERT INTO myria_host_lobbies VALUES($1,$2)',[user,id]);
      for (const room of Object.values(data.rooms)) {
        await putRoom(pool,room);
        await appendFrames(pool,room.id,room.run,room.run.replay?.frames??[]);
      }
      invoke=(...args)=>createPostgresOnline({pool,origin,log:item=>log.push(item)})(...args);
    } else {
      await (await import('node:fs/promises')).mkdir(directory);
      await writeFile(join(directory,'rooms.json'),JSON.stringify(data));
      invoke=(...args)=>handleLegacy(directory,...args,log);
    }
    server=createServer((req,res)=>{
      const url=new URL(req.url,origin);
      Promise.resolve(invoke(req,res,url,url.pathname)).catch(()=>{
        if (!res.headersSent) res.writeHead(503,{'Content-Type':'application/json'});
        res.end(JSON.stringify({error:'Fixture request failed'}));
      });
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    origin='http://127.0.0.1:'+server.address().port;
    const request=async(user,path,input,kind)=>{
      const start=performance.now();
      try {
        active++;
        peakActive=Math.max(active,peakActive);
        if (oneWay) await delay(oneWay);
        const response=await fetch(origin+path,{method:input?'POST':'GET',
          headers:{Cookie:'myria_session='+user,Origin:origin,'Content-Type':'application/json'},
          body:input?JSON.stringify(input):undefined,signal:AbortSignal.timeout(45000)});
        const payload=response.status===204?null:await response.json();
        if (oneWay) await delay(oneWay);
        if (response.status>=400) { failures++; return null; }
        if (kind==='action') actions.push(performance.now()-start);
        if (kind==='poll') polls.push(performance.now()-start);
        if (payload?.ack?.duplicate) duplicated++;
        return payload;
      } catch (error) {
        failures++;
        if (error.name==='TimeoutError') timeouts++;
        return null;
      } finally { active--; }
    };
    loop.enable();
    await Promise.all(Object.values(data.rooms).map(async fixture=>{
      const path='/rooms/'+fixture.id;
      const clients=fixture.seats.map(seat=>seat.user);
      const views=await Promise.all(clients.map(user=>request(user,path,null,'poll')));
      if (views.some(view=>!view)) return;
      for (const view of views) if (view.room.revision!==100) inconsistent++;
      await Promise.all(clients.map(user=>request(user,path+'?revision=100',null,'poll')));
      const initial=views[0].room;
      const firstPair=initial.run.reward.rows[0];
      const stage={startedAt:initial.run.startedAt,phase:initial.run.phase,depth:initial.run.depth,node:null,
        round:null,locked:false,revision:initial.run.revision};
      const commands=clients.map((_,seat)=>{
        const pair=firstPair[seat];
        return {revision:initial.revision,command:{type:'pick',row:0,col:seat},
          stage:{...stage,pair:[pair.card.id,pair.card.hit,pair.virtue].join('/')},
          ...(backend==='postgres'?{protocol:onlineProtocol,runId:initial.run.startedAt,actionId:randomUUID()}:{})};
      });
      const acks=await Promise.all(clients.map((user,index)=>request(user,path+'/action',commands[index],'action')));
      if (acks.some(ack=>!ack)) return;
      const committedAt=performance.now(), expected=Math.max(...acks.map(ack=>ack.room.revision));
      await Promise.all(clients.map(async user=>{
        const joined=await request(user,path+'?revision=100',null,'poll');
        if (joined?.room?.revision===expected&&joined.room.run.reward.picks.every(row=>row[0]!==null)) {
          sync.push(performance.now()-committedAt);
        } else inconsistent++;
      }));
      const duplicate=await request(clients[0],path+'/action',commands[0],'action');
      if (duplicate&&duplicate.room.revision!==expected) inconsistent++;
      const reconnected=await request(clients.at(-1),path,null,'poll');
      if (reconnected&&reconnected.room.revision!==(duplicate?.room.revision??expected)) inconsistent++;
    }));
    loop.disable();
    const cpu=process.cpuUsage(cpuStart);
    const ms=value=>Number((value/1000).toFixed(1));
    console.log(JSON.stringify({backend,seats,rooms,oneWayLatencyMs:oneWay,actions:samples(actions),
      polls:samples(polls),sync:samples(sync),failures,timeouts,duplicated,inconsistent,peakActive,
      durationMs:Math.round(performance.now()-runStart),resource:{harnessCpuMs:ms(cpu.user+cpu.system),
        harnessRssStartBytes:memoryStart,harnessRssPeakBytes:maxRss,eventLoopP95Ms:Math.round(loop.percentile(95)/1e6),
        estimatedCgiNodeCpuMs:log.reduce((sum,item)=>sum+(item.cpuMs??0),0),
        cgiChildRssNativeUnits:samples(log.map(item=>item.maxRss)),cgiLockMs:samples(log.map(item=>item.lockMs)),
        postgresRoundTripMs:samples(log.filter(item=>item.event==='multiplayer.request').map(item=>item.databaseMs)),
        postgresQueryMs:samples(log.map(item=>item.queryMs)),postgresPoolWaitMs:samples(log.map(item=>item.poolWaitMs))}}));
  } finally {
    clearInterval(memProbe);
    if (server) await new Promise(done=>server.close(done));
    if (pool) await pool.end();
    if (usedSchema) await control.query('DROP SCHEMA IF EXISTS '+usedSchema+' CASCADE');
  }
}

try {
  const entry=(await readFile(join(baseline,'site/cgi/online-entry.mjs'),'utf8'))
    .replace("'./online.mjs'",JSON.stringify(implementation));
  await writeFile(legacyEntry,entry);
  for (const seats of parties) {
    const lineup=['reaver','shifter','tidecaller','spellslinger','adept','crow'].slice(0,seats);
    const setup=quickParty(42,lineup,seats<3?['pathfinder','lightbringer'].slice(0,seats):undefined);
    let opening,recording;
    await playDirect(setup,42,{maxActions:120,onStep:(state)=>{
      if (!opening&&state.phase==='rewards'&&!state.reward.locked) opening=structuredClone(state);
      recording=state.replay;
    }});
    assert.ok(opening);
    opening.reward.picks=opening.party.map(()=>[null,null]);
    opening.replay=recording;
    stages.set(seats,opening);
  }
  for (const seats of parties) for (const rooms of concurrency) for (const backend of backends) {
    await trial(backend,seats,rooms);
  }
} finally {
  await control.end();
  await rm(base,{recursive:true,force:true});
}
