import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { createPostgresOnline, appendFrames, putRoom, restoreRoom, storedRoomColumns } from '../online-postgres.mjs';
import { migrateOnline, onlinePool } from '../online-migrate.mjs';
import { digest } from '../online.mjs';
import { createRun, isProceed, restoreBattleState } from '../public/engine.js';
import { onlineProtocol } from '../public/online-protocol.js';
import { startReplay } from '../public/run-replay.js';
import { decision, commandFrom, quickParty, quickPolicy } from './direct-play.mjs';

const database=process.env.MYRIA_TEST_DATABASE_URL;
if (!database) throw Error('Set MYRIA_TEST_DATABASE_URL to an isolated PostgreSQL test database.');
const pool=onlinePool(database);
const schema='campaign_test_'+randomUUID().replaceAll('-','');
let gamePool;
const seed=Number(process.env.MYRIA_PLAYTEST_SEED??42);
const depthLimit=Number(process.env.MYRIA_PLAYTEST_ACTIONS??600);
const parties=(process.env.MYRIA_PLAYTEST_PARTIES??'1,2,3,6').split(',').map(Number);
const stageFor=run=>({startedAt:run.startedAt,phase:run.phase,depth:run.depth,node:run.node?.id??null,
  round:run.combat?.round??null,locked:run.reward?.locked??null,revision:run.revision});

async function campaign(pool,count) {
  const ids=['reaver','shifter','tidecaller','spellslinger','adept','crow'].slice(0,count);
  const setup=quickParty(seed,ids,count<3?['pathfinder','lightbringer'].slice(0,count):undefined);
  const id='long'+String(count).padStart(8,'0');
  const seats=setup.map((hero,index)=>({...hero,user:'campaign-'+count+'-'+index}));
  const run=createRun(setup,seed,'Multiplayer staging');
  run.startedAt=1700000000000+count;
  run.concurrentChoices=true;
  run.elapsedMs=0;
  startReplay(run);
  await putRoom(pool,{id,capacity:count,seats,revision:0,ready:[],run});
  await appendFrames(pool,id,run,run.replay.frames);
  for (const player of seats) {
    await pool.query('INSERT INTO myria_accounts VALUES($1,$2)',[player.user,{displayName:player.user}]);
    await pool.query('INSERT INTO myria_sessions(token_hash,username,expires,guest) VALUES($1,$2,$3,false)',
      [digest(player.user),player.user,Date.now()+2*3600000]);
  }
  let service, origin;
  const rebuild=()=>service=createPostgresOnline({pool,origin});
  const listener=createServer((req,res)=>{const url=new URL(req.url,origin); return service(req,res,url,url.pathname);});
  await new Promise(done=>listener.listen(0,'127.0.0.1',done));
  origin='http://127.0.0.1:'+listener.address().port;
  rebuild();
  let actions=0,rounds=0,restarts=0,resumes=0,duplicateAcks=0;
  const latencies=[], route=new Set();
  const path='/rooms/'+id;
  const start=performance.now();
  let lastRoom;
  const read=async()=>{
    const {rows:[row]}=await pool.query(`SELECT ${storedRoomColumns} FROM myria_rooms r WHERE r.id=$1`,[id]);
    const state=restoreRoom(row);
    restoreBattleState(state.run);
    return state;
  };
  const send=async(seat,command,payload,skipCount=false)=>{
    const state=lastRoom.run;
    const envelope=payload??{protocol:onlineProtocol,actionId:randomUUID(),revision:lastRoom.revision,runId:state.startedAt,
      command,stage:stageFor(state)};
    if (!payload&&command.type==='pick') {
      const pair=state.reward.rows[command.row][command.col];
      envelope.stage.pair=[pair.card.id,pair.card.hit,pair.virtue].join('/');
    }
    if (!payload&&['resolve-reward','reveal-add'].includes(command.type)) envelope.stage.tasks=state.reward.tasks[seat].join('/');
    if (!payload&&command.type==='choose-effect'&&!command.plan&&state.combat?.prompt) {
      const {label,source,choices}=state.combat.prompt;
      envelope.stage.choice=JSON.stringify([label,source,choices]);
    }
    const started=performance.now();
    const response=await fetch(origin+path+'/action',{method:'POST',headers:{
      Origin:origin,Cookie:'myria_session='+seats[seat].user,'Content-Type':'application/json'
    },body:JSON.stringify(envelope)});
    if (command.type==='resolve-stack'&&response.status===204) return {envelope};
    const reply=await response.json();
    assert.equal(response.status,200,JSON.stringify({command,error:reply.error,phase:state.phase}));
    if (command.type==='resolve-stack') return {envelope,reply};
    assert.equal(reply.ack.id,envelope.actionId);
    if (reply.ack.duplicate) duplicateAcks++;
    if (!skipCount) { actions++; latencies.push(performance.now()-started); }
    return {envelope,reply};
  };
  const seatView=async seat=>{
    const response=await fetch(origin+path,{headers:{Cookie:'myria_session='+seats[seat].user}});
    assert.equal(response.status,200);
    return (await response.json()).room;
  };
  let failed,error,step=0;
  try {
    while (step++<depthLimit) {
      lastRoom=await read();
      const state=lastRoom.run;
      if (state.node?.encounter) route.add(state.node.encounter);
      if (['victory','defeat'].includes(state.phase)) break;
      if (state.phase==='map'&&!decision(state).actions.some(candidate=>candidate.command.type==='travel')) {
        await send(0,{type:'reveal-map'});
        continue;
      }
      if (lastRoom.actionQueue?.length&&!state.combat?.prompt) {
        const job=lastRoom.actionQueue[0];
        await delay(Math.max(1,job.eligibleAt-Date.now()+5));
        await send(job.seat,{type:'resolve-stack'});
        continue;
      }
      if (state.combat&&!state.combat.prompt) {
        const seat=Object.keys(lastRoom.selectionPlans??{})[0]??state.combat.pendingEase?.[0]?.hero;
        if (seat!==undefined) {
          const {run:view}=await seatView(Number(seat));
          const {prompt,planId,contexts}=view.combat;
          if (planId&&prompt) {
            const observation=decision({...state,combat:{...state.combat,prompt,contexts}});
            const command=commandFrom(observation,quickPolicy(observation));
            await send(Number(seat),{...command,plan:planId,option:command.options[0]});
            continue;
          }
        }
      }
      const observation=decision(state);
      const command=commandFrom(observation,quickPolicy(observation));
      if (isProceed(command)&&!['claim','continue'].includes(command.type)) {
        if (command.type==='end') rounds++;
        for (let seat=0;seat<count;seat++) {
          lastRoom=await read();
          if (lastRoom.run.phase!==state.phase||lastRoom.run.combat?.round!==state.combat?.round||lastRoom.run.combat?.prompt) break;
          if (lastRoom.ready.includes(seat)) continue;
          await send(seat,{...command,ready:true});
          const owned=await seatView(seat);
          if (owned.run.combat?.planId&&owned.run.combat.prompt) {
            lastRoom=await read();
            const choices=owned.run.combat.prompt.choices;
            const skip=choices.findIndex(([label])=>/skip|no thanks|do not/i.test(label));
            await send(seat,{type:'choose-effect',plan:owned.run.combat.planId,option:Math.max(0,skip)});
          }
        }
      } else {
        const seat=command.hero??observation.prompt?.seat??0;
        if (command.type==='choose-effect') command.option=command.options[0];
        const {envelope,reply}=await send(seat,command);
        if ((actions>=12&&restarts===0)||(actions>=80&&restarts===1)) {
          listener.closeAllConnections();
          await delay(30);
          rebuild();
          restarts++;
          const resumed=await seatView(seat);
          assert.equal(resumed.revision,reply.room.revision);
          resumes++;
          await send(seat,command,envelope,true);
        }
      }
    }
  } catch (problem) { failed=true; error=problem.message; }
  finally { await new Promise(done=>listener.close(done)); }
  lastRoom=await read();
  const {rows}=await pool.query('SELECT count(*)::int AS frames FROM myria_replay_frames WHERE room_id=$1',[id]);
  const sorted=latencies.sort((a,b)=>a-b);
  const q=p=>Math.round(sorted[Math.ceil(sorted.length*p)-1]*10)/10||null;
  return {count,seed,phase:lastRoom.run.phase,depth:lastRoom.run.depth,rounds,steps:step,actions,route:[...route],
    replayFrames:rows[0].frames,failed:Boolean(failed),error,restarts,resumes,duplicateAcks,
    median:q(.5),p95:q(.95),p99:q(.99),durationMs:Math.round(performance.now()-start)};
}

try {
  await pool.query('CREATE SCHEMA '+schema);
  const url=new URL(database);
  url.searchParams.set('options','-c search_path='+schema);
  gamePool=onlinePool(url.href);
  await migrateOnline(gamePool);
  for (const count of parties) {
    const result=await campaign(gamePool,count);
    console.log(JSON.stringify(result));
    if (result.failed) process.exitCode=1;
  }
} finally {
  if (gamePool) await gamePool.end();
  await pool.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');
  await pool.end();
}
