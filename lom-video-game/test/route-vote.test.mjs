import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createOnlineService } from '../online.mjs';
import { availableNodes, createRun } from '../public/engine.js';
import { startReplay } from '../public/run-replay.js';
import { castRouteBallot, drawRoute, routeBallots, routeVotePercent } from '../public/route-vote.js';

test('Independent route votes use one ticket per hero and preserve older unanimous votes',()=>{
  const old={run:{phase:'map',party:[{}, {}, {}]},ready:[0,2],travelProposal:'a'};
  const before=routeBallots(old,()=>true);
  assert.deepEqual(before,['a',null,'a']);
  const ballots=castRouteBallot(before,1,'b',true);
  assert.deepEqual(ballots,['a','b','a']);
  assert.deepEqual(castRouteBallot(ballots,1,'a',false),ballots);
  assert.deepEqual(castRouteBallot(ballots,0,'a',false),[null,'b','a']);
  assert.equal(drawRoute(before,()=>{throw Error('Do not draw yet');}),null);
  assert.deepEqual([0,1,2].map(ticket=>drawRoute(ballots,count=>{
    assert.equal(count,3);
    return ticket;
  }).winner),['a','a','b']);
  assert.equal(routeVotePercent(2,3),'66.7%');
  assert.equal(routeVotePercent(1,3),'33.3%');
});

test('Multiplayer resolves simultaneous different picks once and replays the selected route',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'lom-route-votes-'));
  const players=['reaver','adept','shifter'].map((id,index)=>({id,user:'fixture-'+index,modifiers:[]}));
  const run=createRun(players,350,'Beta v651');
  run.phase='map';
  run.revealedNodes=availableNodes(run).map(node=>node.id);
  const [first,second]=run.revealedNodes;
  assert.ok(second);
  startReplay(run);
  const id='fixture-vote';
  const unavailable=run.route[1][0].id;
  const room={id,revision:0,seats:players,ready:[2],travelBallots:[null,null,unavailable],capacity:3,run};
  const tokens=players.map(()=>randomUUID());
  const data={rooms:{[id]:room},users:Object.fromEntries(players.map(({user})=>[user,{}])),
    sessions:Object.fromEntries(tokens.map((token,index)=>[
      createHash('sha256').update(token).digest('hex'),{user:players[index].user,expires:Date.now()+100000}
    ]))};
  await writeFile(join(directory,'rooms.json'),JSON.stringify(data));
  const service=createOnlineService({directory});
  let origin;
  const server=createServer((request,response)=>{
    const url=new URL(request.url,origin);
    return service(request,response,url,url.pathname);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  const route='/rooms/'+id;
  async function request(seat,body,status=200){
    const res=await fetch(origin+route+(body?'/action':''),{
      method:body?'POST':'GET',headers:{Origin:origin,Cookie:'myria_session='+tokens[seat],'Content-Type':'application/json'},
      body:body&&JSON.stringify(body)
    });
    const json=await res.json();
    assert.equal(res.status,status,JSON.stringify(json));
    return json;
  }
  const stage={startedAt:run.startedAt,phase:'map',depth:run.depth,node:run.node?.id??null,round:null,locked:run.reward?.locked??null};
  const ballot=destination=>({protocol:2,runId:run.startedAt,revision:0,actionId:randomUUID(),stage,
    command:{type:'travel',id:destination,ready:true}});
  try {
    const initial=(await request(0)).room;
    assert.deepEqual(initial.travelBallots,[null,null,null]);
    assert.deepEqual(initial.ready,[]);
    await request(2,ballot(unavailable),409);
    await Promise.all([request(0,ballot(first)),request(1,ballot(second))]);
    const staged=(await request(2)).room;
    assert.equal(staged.run.phase,'map');
    assert.deepEqual(staged.travelBallots,[first,second,null]);
    assert.deepEqual([...staged.ready].sort(),[0,1]);
    const switched=await request(1,ballot(first));
    assert.deepEqual(switched.room.travelBallots,[first,first,null]);
    const last=ballot(second);
    const result=await request(2,last);
    const roll=result.room.travelRoll;
    assert.deepEqual(roll.choices,[{id:first,count:2},{id:second,count:1}]);
    assert.equal(roll.total,3);
    assert.equal(roll.winner,roll.ticket<2?first:second);
    assert.equal(result.room.run.node.id,roll.winner);
    assert.equal(result.room.run.phase,'combat');
    assert.deepEqual((await request(0)).room.travelRoll,roll);
    const retry=await request(2,last);
    assert.equal(retry.ack.duplicate,true);
    assert.deepEqual(retry.room.travelRoll,roll);
    const saved=JSON.parse(await readFile(join(directory,'rooms.json'),'utf8'));
    assert.match(saved.rooms[id].run.replay.frames.at(-1).title,/of 3 votes/);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true});
  }
});
