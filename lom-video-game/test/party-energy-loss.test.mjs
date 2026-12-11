import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { createOnlineService } from '../online.mjs';
import { availableNodes, createRun, dispatch, effectChoiceSignature } from '../public/engine.js';

const packageDir=process.env.LOM_WINDOWS_TEST_CANDIDATE_DIR;
for (const [name,service] of [
  ['website',async()=>createOnlineService],
  ['LOM Server',packageDir?async()=> (await import(pathToFileURL(join(packageDir,'online.mjs')))).createOnlineService:null]
]) test(name+' accepts all exhaustion choices concurrently and resolves them once', {skip:!service},async()=>{
  const directory=await mkdtemp(join(tmpdir(),'myria-party-energy-loss-'));
  const seats=['shifter','tidecaller','adept'].map((id,index)=>({id,user:'example-'+index,rank:index,modifiers:[]}));
  const initial=createRun(seats,242,'Beta v655');
  initial.phase='map';
  initial.startedAt=Date.now();
  initial.concurrentChoices=true;
  const [node]=availableNodes(initial);
  node.encounter='thetwins';
  node.location='BGL2';
  const run=dispatch(initial,{type:'travel',id:node.id});
  run.party[0].hp=0;
  run.combat.heroes[0].energyDeck=[];
  run.combat.heroes.forEach(actor=>{actor.tokens={};});
  run.combat.enemies.forEach((foe,index)=>{foe.intentions=index?[]:Array(2).fill(run.party[0].rank); foe.tokens={};});
  const pending=dispatch(run,{type:'end'});
  assert.ok(pending.combat.prompt?.partyEnergyLoss,JSON.stringify({prompt:pending.combat.prompt,round:pending.combat.round,hp:pending.party.map(hero=>hero.hp),energy:pending.combat.heroes.map(hero=>hero.energy.length)}));
  const originalEnergy=pending.combat.heroes.map(hero=>hero.energy.map(card=>card.key));
  const id='party-energy';
  const tokens=seats.map(()=>randomUUID());
  await writeFile(join(directory,'rooms.json'),JSON.stringify({
    rooms:{[id]:{id,revision:7,seats,ready:[],run:pending}},
    users:Object.fromEntries(seats.map(({user})=>[user,{}])),
    sessions:Object.fromEntries(tokens.map((token,index)=>[
      createHash('sha256').update(token).digest('hex'),{user:seats[index].user,expires:Date.now()+100000}
    ]))
  }));
  const create=await service();
  const handle=create({directory});
  let origin;
  const server=createServer((request,response)=>{
    const url=new URL(request.url,origin);
    return handle(request,response,url,url.pathname);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  const request=async(seat,body,status=200)=>{
    const response=await fetch(origin+'/rooms/'+id+(body?'/action':''),{
      method:body?'POST':'GET',headers:{Origin:origin,Cookie:'myria_session='+tokens[seat],'Content-Type':'application/json'},
      body:body&&JSON.stringify(body)
    });
    const json=await response.json();
    assert.equal(response.status,status,JSON.stringify(json));
    return json;
  };
  try {
    const views=await Promise.all(seats.map((_,seat)=>request(seat)));
    const choices=views.map(({room},seat)=>{
      assert.equal(room.run.combat.contexts[room.run.combat.prompt.context].hero,seat);
      assert.equal(room.run.combat.prompt.choices.length,originalEnergy[seat].length);
      return {protocol:2,runId:room.runId,revision:room.revision,actionId:randomUUID(),
        stage:{startedAt:room.runId,phase:'combat',depth:pending.depth,node:pending.node.id,
          round:pending.combat.round,locked:pending.reward?.locked??null,choice:effectChoiceSignature(room.run.combat.prompt)},
        command:{type:'choose-effect',option:seat===2?1:0}};
    });
    await request(2,choices[2]);
    const waiting=(await request(2)).room;
    assert.equal(waiting.run.combat.prompt,null);
    assert.deepEqual(waiting.run.combat.heroes.map(hero=>hero.energy.map(card=>card.key)),originalEnergy);
    const otherChoices=await Promise.all([request(1,choices[1]),request(0,choices[0])]);
    assert.ok(otherChoices.every(result=>result.ack.status==='accepted'));
    const final=(await request(0)).room;
    const energyLosses=room=>room.run.combat.motionEvents.filter(event=>event.partyMotion?.phase.startsWith('party-energy-loss:'));
    const losses=energyLosses(final);
    assert.deepEqual(losses.map(event=>event.from),originalEnergy.map((keys,seat)=>`energy:${seat}:${keys[seat===2?1:0]}`));
    assert.equal(new Set(losses.map(event=>event.partyMotion.phase)).size,1);
    const retry=await request(2,choices[2]);
    assert.equal(retry.ack.duplicate,true);
    assert.deepEqual(energyLosses(retry.room),losses);
    await request(2,{...choices[2],actionId:randomUUID()},409);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true});
  }
});
