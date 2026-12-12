import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createOnlineService, roomConnections } from '../online.mjs';
import { rewardOptions, availableNodes, createRun, combatTargets, describeCard, dispatch } from '../public/engine.js';
import { summarizeRun } from '../public/run-history.js';
import { startReplay } from '../public/run-replay.js';

test('online seats keep separate decks and share rewards, travel and Ready', async () => {
  const directory=await mkdtemp(join(tmpdir(),'myria-room-test-'));
  const password='fixture-password-only';
  let service=createOnlineService({directory,developers:'test-dev',developerPassword:password,creators:'test-dev'});
  const server=createServer((request,response)=>{
    const url=new URL(request.url,origin);
    return service(request,response,url,url.pathname);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const client=()=>{
    let cookie='';
    return async (path,payload,expected=200)=>{
      const response=await fetch(origin+path,{
        method:payload===undefined?'GET':'POST',
        headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},
        body:payload===undefined?undefined:JSON.stringify(payload)
      });
      if (response.headers.has('set-cookie')) cookie=response.headers.get('set-cookie').split(';')[0];
      const result=response.status===204?null:await response.json();
      assert.equal(response.status,expected,JSON.stringify(result));
      return result;
    };
  };
  try {
    const host=client(), guest=client(), outsider=client(), developer=client();
    await host('/session',{mode:'register',username:'test-host',password:'abc'},400);
    await host('/session',{mode:'register',username:'test-host',password:'abcd'});
    assert.equal((await client()('/session',{username:'test-host',password:'abcd'})).user.name,'test-host');
    await guest('/session',{mode:'register',username:'test-guest',password});
    await outsider('/session',{mode:'register',username:'outsider',password});
    const creator=(await developer('/session',{username:'test-dev',password})).user;
    assert.equal(creator.developer,true);
    assert.equal(creator.creator,true);
    let {room}=await host('/rooms',{capacity:2},201);
    const path='/rooms/'+room.id;
    const reused=await host('/rooms',{capacity:6});
    assert.equal(reused.room.id,room.id);
    assert.equal(reused.room.capacity,6);
    assert.equal(reused.hostLobby.id,room.id);
    await outsider(path,undefined,403);
    const directoryPath='/session?lobbies=1';
    assert.deepEqual((await client()(directoryPath)).lobbies,[]);
    assert.equal(room.listed,false);
    assert.deepEqual((await guest(directoryPath)).lobbies,[]);
    await outsider('/rooms',{id:room.id,listed:true},403);
    await guest(path+'/join',{listed:true},409);
    assert.equal((await host('/rooms',{id:room.id,listed:true})).room.listed,true);
    assert.deepEqual((await guest(directoryPath)).lobbies,[{id:room.id,host:'test-host',players:1,capacity:6}]);
    assert.deepEqual((await host(directoryPath)).lobbies,[]);
    assert.equal((await client()(directoryPath)).lobbies[0].id,room.id);
    const joined=await guest(path+'/join',{listed:true});
    assert.equal(joined.room.players.length,2);
    assert.deepEqual((await guest(directoryPath)).lobbies,[]);
    assert.equal((await outsider(directoryPath)).lobbies[0].players,2);
    await host('/rooms',{id:room.id,listed:false});
    assert.deepEqual((await outsider(directoryPath)).lobbies,[]);
    await host('/rooms',{id:room.id,listed:true});
    const hover={kind:'hero',target:'crow',hero:'shifter',pointer:[500,200],offset:[200,300]};
    await outsider(path+'/hover',hover,403);
    await guest(path+'/hover',{...hover,pointer:[1001,0]},400);
    await guest(path+'/hover',hover,204);
    const lobbyRevision=(await host(path)).room.revision;
    const lobbyPoll=path+`?revision=${lobbyRevision}&hover=`;
    const firstPresence=(await host(lobbyPoll+'%5B%5D')).room;
    assert.equal(firstPresence.revision,lobbyRevision);
    assert.deepEqual(firstPresence.hovers,[{seat:1,...hover}]);
    const presenceQuery=encodeURIComponent(JSON.stringify(firstPresence.hovers));
    await host(lobbyPoll+presenceQuery,undefined,204);
    const moved={...hover,kind:'mentor',pointer:[610,230]};
    await guest(path+'/hover',moved,204);
    assert.deepEqual((await host(lobbyPoll+presenceQuery)).room.hovers,[{seat:1,...moved}]);
    const post=async (client,operation,payload,code=200)=>{
      const latest=(await client(path)).room;
      return (await client(path+'/'+operation,{revision:latest.revision,...payload},code))?.room;
    };
    const act=(client,command,code)=>post(client,'action',{command},code);
    await post(host,'hero',{id:'adept',mentor:'reaver'});
    await post(host,'start',{},409);
    await post(guest,'hero',{id:'adept',mentor:'lightbringer'},409);
    await post(guest,'hero',{id:'shifter',mentor:'lightbringer'});
    await post(guest,'start',{},403);
    assert.equal((await outsider(path+'/join',{})).room.players.length,3);
    await post(outsider,'hero',{id:'crow'});
    assert.equal((await outsider(path)).room.players[2].confirmed,true);
    assert.equal((await outsider(path)).room.canKickPlayers,false);
    await post(guest,'kick',{seat:2},403);
    await post(host,'kick',{seat:0},400);
    const kicked=await post(host,'kick',{seat:2});
    assert.equal(kicked.canKickPlayers,true);
    assert.equal(kicked.players.length,2);
    await host(path+'/kick',{seat:1,revision:kicked.revision-1},409);
    const removed=await outsider(path,undefined,403);
    assert.equal(removed.error,'You are no longer in this lobby.');
    const session=await outsider('/session');
    assert.equal(session.user.name,'outsider');
    assert.equal(session.rooms.some(entry=>entry.id===room.id),false);
    assert.equal((await outsider(path+'/join',{})).room.players[2].confirmed,false);
    await post(outsider,'leave',{});
    assert.equal((await host(path)).room.players.length,2);
    await post(host,'start',{seed:'too long seed'},400);
    room=await post(host,'start',{seed:'Myria 🐦'});
    assert.equal(room.canKickPlayers,false);
    await post(host,'kick',{seat:1},409);
    await outsider(path+'/join',{},409);
    await host('/rooms',{id:room.id,listed:false},409);
    assert.deepEqual((await outsider(directoryPath)).lobbies,[]);
    assert.equal(room.run.phase,'rewards');
    const hostSummary=(await host('/session')).rooms.find(entry=>entry.id===room.id);
    const guestSummary=(await guest('/session')).rooms.find(entry=>entry.id===room.id);
    assert.equal(hostSummary.act,1);
    assert.equal(hostSummary.hero,'adept');
    assert.equal(guestSummary.hero,'shifter');
    assert.deepEqual(room.hovers,[]);
    const rewardHover={...hover,kind:'reward',target:'0,2,virtue',hero:'crow'};
    await guest(path+'/hover',rewardHover,204);
    assert.deepEqual((await host(path)).room.hovers,[{seat:1,...rewardHover,hero:'shifter'}]);
    await guest(path+'/hover',{target:null},204);
    assert.deepEqual((await host(path)).room.hovers,[]);
    assert.deepEqual(room.run.party[1].deck,[]);
    const teammate=room.teammateViews[1];
    assert.ok(teammate.deck.length>0&&teammate.energy.length>0&&teammate.heroic.length>0);
    assert.ok(teammate.deck.every(card=>Object.keys(card).join()==='id'));
    assert.equal(room.run.seed,undefined);
    const pinged=await post(guest,'ping',{target:'reward:0,5'});
    assert.equal(pinged.revision,room.revision);
    assert.deepEqual(pinged.run.reward.picks,room.run.reward.picks);
    assert.equal((await host(path+`?revision=${room.revision}&ping=0`)).room.ping.seat,1);
    await host(path+`?revision=${room.revision}&ping=${pinged.ping.id}`,undefined,204);
    await post(host,'ping',{target:'rank:0'},400);
    await outsider(path+'/ping',{revision:room.revision,target:'reward:0,0'},403);
    await act(host,{type:'debug',action:'reroll-rewards'},403);
    await act(host,{type:'undo'},403);
    assert.equal(room.run.route[0][0].encounter,undefined);
    assert.equal(room.run.party[1].deck.length,0);
    // Sending another actor's index still acts on the authenticated seat.
    const draftSnapshot=(await host(path)).room;
    const initialPick=(player,col,hero)=> {
      const run=draftSnapshot.run;
      const {card,virtue}=run.reward.rows[0][col];
      const stage={startedAt:run.startedAt,phase:'rewards',depth:run.depth,node:null,round:null,locked:false,
        pair:[card.id,card.hit,virtue].join('/')};
      return player(path+'/action',{revision:draftSnapshot.revision,stage,command:{type:'pick',hero,row:0,col}});
    };
    const [firstPick,secondPick]=await Promise.all([initialPick(guest,1,0),initialPick(host,0,0)]);
    assert.equal(firstPick.room.run.reward.picks[1][0],1);
    assert.equal(secondPick.room.run.reward.picks[0][0],0);
    assert.deepEqual(secondPick.room.stack,{active:null,queued:[]});
    room=(await host(path)).room;
    room=await act(host,{type:'pick',row:1,col:0});
    assert.deepEqual(room.run.reward.picks,[[0,0],[1,null]]);
    assert.equal(room.run.reward.locked,false);
    const transfer=await act(guest,{type:'pick',row:0,col:0});
    assert.deepEqual(transfer.ready,[]);
    assert.deepEqual(transfer.run.reward.picks,[[null,0],[0,null]]);
    await act(guest,{type:'pick',row:0,col:1});
    await act(host,{type:'pick',row:0,col:0});
    room=await act(guest,{type:'pick',row:1,col:1});
    assert.equal(room.run.reward.locked,false);
    room=await act(host,{type:'claim'});
    assert.equal(room.run.reward.locked,true);
    assert.deepEqual(room.run.reward.picks,[[0,0],[1,1]]);
    assert.deepEqual(room.ready,[]);
    for (const [seat,player] of [host,guest].entries()) {
      let run=(await player(path)).room.run;
      while (run.reward.tasks[seat].length) {
        const virtue=run.reward.tasks[seat][0];
        if (virtue==='Add'&&!run.reward.add) run=(await act(player,{type:'reveal-add',task:0})).run;
        const option=virtue==='Add'?run.reward.add.findIndex(Boolean):rewardOptions(run,seat,virtue)[0]?.key;
        room=await act(player,{type:'resolve-reward',task:0,option});
        run=room.run;
      }
      assert.deepEqual(room.ready,seat===0?[0]:[0,1]);
    }
    const completedRewards=room;
    assert.equal((await act(host,{type:'continue'})).run.phase,'formation');
    const duplicate=await guest(path+'/action',{revision:completedRewards.revision,command:{type:'continue'},
      stage:{phase:'rewards',startedAt:completedRewards.run.startedAt,depth:completedRewards.run.depth,locked:true}});
    assert.equal(duplicate.room.run.phase,'formation');
    assert.equal((await act(host,{type:'confirm-formation'})).run.phase,'formation');
    const map=await act(guest,{type:'confirm-formation'});
    const paths=availableNodes(map.run);
    assert.deepEqual(map.run.revealedNodes,paths.map(node=>node.id));
    assert.ok(paths.every(node=>node.encounter&&node.location));
    const first=paths[0].id;
    room=await act(host,{type:'travel',id:first});
    assert.equal(room.run.phase,'map');
    assert.equal(room.travelProposal,first);
    const mapPointer={kind:'board',target:'map',pointer:[400,600],offset:[430,750],hero:'crow'};
    await guest(path+'/hover',mapPointer,204);
    const mapPresence=path+`?revision=${room.revision}&presence=1&hover=%5B%5D`;
    const cursor={seat:1,...mapPointer,hero:'shifter'};
    assert.deepEqual(await host(mapPresence),{hovers:[cursor]});
    await guest(path+'/hover',{...mapPointer,target:'combat'},400);
    await act(guest,{type:'travel',id:first});
    room=(await host(path)).room;
    assert.equal(room.run.phase,'combat');
    assert.deepEqual(room.hovers,[]);
    assert.deepEqual((await host(path+`?revision=${room.revision}&connections=%5B%5D`)).connections,[true,true]);
    const locationPing=await host(path+'/ping',{target:'target:location',revision:room.revision});
    assert.equal(locationPing.room.ping.target,'target:location');
    assert.equal((await guest(path)).room.ping.seat,0);
    const requestPing=async(client,target,expected=200)=>{
      const {room}=await client(path);
      return client(path+'/ping',{target,revision:room.revision},expected);
    };
    const targetHand=room.teammateViews[1].hand[0];
    const handPing=await requestPing(guest,`hand:1:${targetHand.key}`);
    assert.equal(handPing.room.ping.target,`hand:1:${targetHand.key}`);
    assert.equal((await host(path)).room.ping.name,describeCard(targetHand).name);
    await requestPing(host,'hero:1');
    assert.equal((await guest(path)).room.ping.target,'hero:1');
    const targetEnergy=room.run.combat.heroes[1].energy[0];
    await requestPing(guest,`energy:1:${targetEnergy.key}`);
    assert.equal((await host(path)).room.ping.target,`energy:1:${targetEnergy.key}`);
    await requestPing(host,'hand:1:999999',400);
    await requestPing(host,'hero:5',400);
    const combatPointer={...mapPointer,target:'combat',offset:[720,440]};
    await guest(path+'/hover',combatPointer,204);
    assert.deepEqual((await host(path)).room.hovers,[{seat:1,...combatPointer,hero:'shifter'}]);
    await guest(path+'/hover',{target:null,pointer:[910,40]},204);
    assert.deepEqual((await host(path)).room.hovers,[{seat:1,kind:null,target:null,pointer:[910,40],offset:null,hero:'shifter'}]);
    const firstRound=room.run.combat.round;
    assert.ok(room.run.combat.heroes[0].hand.length);
    assert.equal(room.run.combat.heroes[1].hand,undefined);
    const fromGuest=await guest(path);
    assert.deepEqual(room.run.heroAspects,fromGuest.room.run.heroAspects);
    assert.equal(fromGuest.room.run.stats.detail,undefined);
    assert.ok(room.run.heroAspects.every(hero=>hero.energy>0));
    assert.deepEqual(room.teammateViews[1].hand,fromGuest.room.run.combat.heroes[1].hand.map(({id,key})=>({id,key})));
    assert.equal(room.teammateViews[0],null);
    assert.equal(room.teammateViews[1].piles.draw,fromGuest.room.run.combat.heroes[1].draw.length);
    assert.equal(room.teammateViews[1].draw,undefined);
    const guestBefore=fromGuest.room.run.combat.heroes[1];
    const storage=join(directory,'rooms.json');
    const fixture=JSON.parse(await readFile(storage,'utf8'));
    const inCombat=fixture.rooms[room.id].run;
    const web={id:'R004',type:'relic',ready:true,key:inCombat.nextKey++};
    inCombat.combat.heroes[0].energy.push(web);
    await writeFile(storage,JSON.stringify(fixture));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    room=(await host(path)).room;
    const hostEnergyBefore=room.run.combat.heroes[0].energy;
    const beforeClose=room.run.combat.motionSerial;
    const fervor=await act(host,{type:'end'});
    const {prompt,planId}=fervor.run.combat;
    const lostByFervor=fervor.run.combat.heroes[0].hand[0];
    assert.equal(prompt.source,'Reaver’s Fervor');
    assert.equal(prompt.label,'Choose a card in your hand to lose or skip.');
    assert.ok(planId);
    assert.deepEqual(fervor.ready,[]);
    assert.deepEqual(prompt.choices.slice(0,-1).map(([,step])=>step),fervor.run.combat.heroes[0].hand.map(
      card=>['remove-hand','loss',card.key]));
    assert.deepEqual(prompt.choices.at(-1),['Skip']);
    room=await act(guest,{type:'activate-energy',hero:0});
    assert.ok(room.run.combat.heroes[1].floating>guestBefore.floating);
    assert.deepEqual(room.run.combat.heroes[0].energy,hostEnergyBefore);
    assert.equal(room.run.combat.prompt,null);
    room=await act(host,{type:'choose-effect',plan:planId,option:0});
    assert.deepEqual(room.ready,[0]);
    assert.equal(room.run.combat.round,firstRound);
    assert.deepEqual(room.run.combat.heroes[0].energy,hostEnergyBefore);
    assert.ok(room.run.combat.heroes[0].hand.some(card=>card.key===lostByFervor.key));
    assert.ok(!room.run.combat.heroes[0].loss.some(card=>card.key===lostByFervor.key));
    await act(host,{type:'activate',index:0},409);
    await act(guest,{type:'end'});
    room=(await host(path)).room;
    for (let remaining=8;room.run.combat?.turnTransition&&remaining;remaining--) {
      const latest=(await host(path)).room;
      const player=latest.run.combat.waitingFor===1?guest:host;
      room=await act(player,{type:'choose-effect',option:0});
    }
    assert.equal(room.run.combat.round,firstRound+1);
    const closingEvents=room.run.combat.motionEvents.filter(event=>event.id>beforeClose);
    const webGains=closingEvents.filter(event=>event.mode==='energy-gain'&&event.from===`energy:0:${web.key}`);
    assert.equal(webGains.length,1);
    assert.ok(webGains[0].id<closingEvents.find(event=>event.mode==='turn-banner'&&event.art[0].team==='enemy').id);
    assert.ok(closingEvents.some(event=>event.mode==='card-trigger'&&event.from===`energy:0:${web.key}`&&event.partyMotion?.phase==='refresh'));
    const guestAfterClose=(await guest(path)).room.run.combat;
    assert.equal(guestAfterClose.round,room.run.combat.round);
    assert.deepEqual(guestAfterClose.heroes[0].energy,room.run.combat.heroes[0].energy);
    assert.ok(!room.run.combat.turnTransition);
    assert.deepEqual(room.ready,[]);
    room=(await host(path)).room;
    assert.ok(room.run.combat.heroes[0].loss.some(card=>card.key===lostByFervor.key));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const restored=(await guest(path)).room;
    assert.equal(restored.run.combat.round,room.run.combat.round);
    assert.ok(restored.run.combat.heroes[1].hand.length);
    assert.equal(restored.run.combat.heroes[0].hand,undefined);
    await guest(path+'?revision='+restored.revision,undefined,204);
    const reconnected=client();
    await reconnected('/session',{username:'test-guest',password});
    assert.ok((await reconnected('/session')).rooms.some(entry=>entry.id===room.id));
    assert.deepEqual((await reconnected(path)).room.run,restored.run);

    // Give the host a choice card to reliably exercise concurrent commands mid-turn.
    const stored=JSON.parse(await readFile(storage,'utf8'));
    const run=stored.rooms[room.id].run;
    const key=run.nextKey++;
    run.combat.heroes[0].hand.push({key,id:'TC04'});
    const dash={id:'dash',key:run.nextKey++};
    run.combat.heroes[0].hand.push(dash);
    run.combat.heroes[0].floating=3;
    const enhancement={id:'CW01',key:run.nextKey++,ready:true};
    run.combat.heroes[0].played.push(enhancement);
    const guestActor=run.combat.heroes[1];
    const strikes=Array.from({length:2},()=>({key:run.nextKey++,id:'strike'}));
    guestActor.hand.push(...strikes);
    guestActor.floating=0;
    for (const source of guestActor.energy) source.ready=true;
    guestActor.tokens={};
    const legalTargets=combatTargets(run,1,describeCard(strikes[0]),'strike');
    const foe=run.combat.enemies.find(enemy=>legalTargets.includes(enemy.id));
    assert.ok(foe&&run.combat.enemies.filter(enemy=>enemy.hp>0).length>=2);
    foe.hp=1;
    foe.tokens={};
    await writeFile(storage,JSON.stringify(stored));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const turn={startedAt:run.startedAt,node:run.node.id,round:run.combat.round};
    const submit=(player,revision,command,combat=turn,code=200)=>
      player(path+'/action',{revision,command,combat},code);
    const initial=(await host(path)).room;
    const preselection=(await submit(host,initial.revision,{type:'enhancement',key:enhancement.key})).room;
    assert.ok(preselection.run.combat.planId);
    assert.equal(preselection.run.combat.heroes[0].played.find(card=>card.key===enhancement.key).ready,false);
    const observing=(await guest(path)).room;
    assert.equal(observing.run.combat.planId,undefined);
    assert.equal(observing.stack.active,null);
    assert.equal(observing.resolvingEffect,null);
    const canceledActivation=(await submit(host,preselection.revision,{type:'cancel-card',plan:preselection.run.combat.planId},
      {...turn,revision:preselection.run.revision})).room;
    assert.equal(canceledActivation.run.combat.heroes[0].played.find(card=>card.key===enhancement.key).ready,true);
    let prepared=(await submit(host,initial.revision,{type:'enhancement',key:enhancement.key})).room;
    for (let step=0;prepared.run.combat.planId;step++) {
      assert.ok(step<3,'Preselection finishes in a bounded number of choices');
      assert.equal((await guest(path)).room.stack.active,null);
      prepared=(await submit(host,prepared.revision,{type:'choose-effect',plan:prepared.run.combat.planId,option:0},
        {...turn,revision:prepared.run.revision})).room;
    }
    assert.equal(prepared.run.combat.heroes[0].played.find(card=>card.key===enhancement.key).ready,false);
    assert.deepEqual(prepared.stack,{active:null,queued:[]});
    const dashPlan=(await submit(host,prepared.revision,{type:'play',key:dash.key,target:null})).room;
    assert.ok(dashPlan.run.combat.planId);
    assert.equal(dashPlan.run.combat.heroes[0].floating,prepared.run.combat.heroes[0].floating);
    assert.deepEqual(dashPlan.stack,{active:null,queued:[]});
    const dashCommit=(await host(path+'/action',{revision:dashPlan.revision,
      command:{type:'choose-effect',plan:dashPlan.run.combat.planId,option:0},
      combat:{...turn,revision:dashPlan.run.revision},defer:true})).room;
    assert.equal(dashCommit.stackWaiting,false);
    assert.equal(dashCommit.run.combat.prompt,null);
    assert.deepEqual(dashCommit.stack.queued,[]);
    assert.equal(dashCommit.run.combat.heroes[0].floating,dashPlan.run.combat.heroes[0].floating-1);
    assert.ok(!dashCommit.run.combat.heroes[0].hand.some(card=>card.key===dash.key));
    assert.ok(dashCommit.run.combat.heroes[0].played.some(card=>card.key===dash.key));
    let choosing=(await host(path+'/action',{revision:dashCommit.revision,command:{type:'play',key,target:null},
      combat:turn,defer:true})).room;
    assert.ok(choosing.run.combat.prompt);
    assert.equal(choosing.run.combat.planId,undefined);
    assert.equal(choosing.run.combat.prompt.handCount,2);
    assert.equal(choosing.stack.active.name,describeCard({id:'TC04'}).name);
    assert.equal(choosing.stack.active.seat,0);
    assert.ok(choosing.stack.active.image);
    assert.equal((await guest(path)).room.resolvingEffect.name,describeCard({id:'TC04'}).name);
    const guestEnergy=choosing.run.combat.heroes[1].floating;
    const initialReadyEnergy=choosing.run.combat.heroes[1].energy.filter(source=>source.ready).length;
    const hostEnergy=choosing.run.combat.heroes[0].floating;
    const activate={type:'activate-energy'};
    const ownActivation=(await submit(host,choosing.revision,activate)).room;
    assert.equal(ownActivation.queuedActions,0);
    assert.ok(ownActivation.run.combat.heroes[0].floating>hostEnergy);
    for (const strike of strikes) await submit(guest,initial.revision,{type:'play',key:strike.key,target:foe.id});
    const reserved=(await guest(path)).room;
    assert.equal(reserved.run.combat.heroes[1].floating,guestEnergy);
    assert.equal(reserved.run.combat.heroes[1].energy.filter(source=>source.ready).length,initialReadyEnergy-2);
    assert.equal(reserved.run.combat.heldCardPayments,undefined);
    const activated=(await submit(guest,initial.revision,activate)).room;
    assert.equal(activated.queuedActions,2);
    assert.ok(activated.run.combat.heroes[1].floating>guestEnergy);
    assert.equal(activated.stack.queued.length,2);
    const sharedQueue=(await host(path)).room;
    assert.equal(sharedQueue.queuedActions,0);
    assert.deepEqual(sharedQueue.stack.queued.map(({seat,name,cardKey,image})=>[seat,name,cardKey,Boolean(image)]),
      [[1,'Strike',undefined,true],[1,'Strike',undefined,true]]);
    assert.ok(sharedQueue.stack.queued.every(({forecast})=>forecast.target==='target:'+foe.id&&
      forecast.changes.some(change=>change.id===forecast.target&&change.damage===1)));
    assert.deepEqual((await guest(path)).room.stack.queued.map(entry=>entry.cardKey),strikes.map(entry=>entry.key));
    // Old saves can contain a visibility timer. The pending choice alone should block these cards.
    const legacyQueue=JSON.parse(await readFile(storage,'utf8'));
    for (const job of legacyQueue.rooms[room.id].actionQueue) job.eligibleAt=Date.now()+60_000;
    await writeFile(storage,JSON.stringify(legacyQueue));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const ending=(await submit(guest,initial.revision,{type:'end'})).room;
    assert.equal(ending.run.combat.prompt,null);
    assert.equal(ending.run.combat.planId,undefined);
    assert.equal((await host(path)).room.stack.active.name,describeCard({id:'TC04'}).name);
    const beforeEnd=ending.run.party.map(hero=>hero.hp);
    const {label,source,choices}=choosing.run.combat.prompt;
    choosing=(await host(path+'/action',{revision:choosing.revision,command:{type:'choose-effect',options:[0,1]},
      stage:{...turn,phase:'combat',depth:run.depth,locked:null,choice:JSON.stringify([label,source,choices])}})).room;
    assert.equal(choosing.run.combat.prompt,null);
    assert.equal(choosing.stack.active,null);
    assert.deepEqual(choosing.stack.queued,[]);
    assert.deepEqual(choosing.stack,{active:null,queued:[]});
    assert.equal(choosing.run.combat.heroes[1].floating,activated.run.combat.heroes[1].floating);
    assert.equal(choosing.run.combat.heroes[1].energy.filter(source=>source.ready).length,
      activated.run.combat.heroes[1].energy.filter(source=>source.ready).length+1);
    assert.equal(choosing.run.combat.heroes[0].floating,ownActivation.run.combat.heroes[0].floating);
    assert.deepEqual(choosing.ready,[1]);
    assert.deepEqual(choosing.run.party.map(hero=>hero.hp),beforeEnd);
    const completedQueue=(await guest(path)).room;
    assert.equal(completedQueue.queuedActions,0);
    assert.ok(!completedQueue.run.combat.heroes[1].hand.some(card=>card.key===strikes[0].key));
    assert.ok(completedQueue.run.combat.heroes[1].hand.some(card=>card.key===strikes[1].key));
    assert.match(completedQueue.actionNotice.message,/Strike returned to your hand/);
    await submit(guest,initial.revision,activate,{...turn,round:turn.round-1},409);

    const transition=dispatch(createRun([
      {id:'adept',mentor:'tidecaller'},{id:'shifter',mentor:'lightbringer',modifiers:['legendary']}
    ],124),{type:'debug',action:'jump-encounter',hero:0,encounter:'hobgoblin',location:'BGL2'},{allowDebug:true});
    transition.concurrentChoices=true;
    transition.party[1].hp=0;
    transition.combat.heroes[0].draw=[];
    for (const actor of transition.combat.heroes) {
      actor.energy.push({key:transition.nextKey++,id:'R001',type:'relic',ready:false});
    }
    for (const foe of transition.combat.enemies) foe.intentions=[];
    const transitionStorage=JSON.parse(await readFile(storage,'utf8'));
    Object.assign(transitionStorage.rooms[room.id],{run:transition,ready:[],readyChoices:{},actionQueue:[],selectionPlans:{}});
    await writeFile(storage,JSON.stringify(transitionStorage));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    await outsider(path+'/energy-preference',{enabled:true},403);
    await guest(path+'/energy-preference',{enabled:'true'},400);
    await guest(path+'/energy-preference',{enabled:true},204);
    assert.equal((await guest(path)).room.autoActivateEnergy,true);
    assert.equal((await host(path)).room.autoActivateEnergy,false);
    await act(host,{type:'end'});
    const duringRED=await act(guest,{type:'end'});
    assert.equal(duringRED.run.combat.prompt.label,'Choose an Energy card to lose');
    const waitingHost=(await host(path)).room;
    assert.equal(waitingHost.run.combat.pendingEase?.length??0,0);
    assert.equal(waitingHost.run.combat.heroes[0].hand.length,0);
    assert.equal(waitingHost.run.combat.planId,undefined);
    assert.deepEqual(waitingHost.stack,{active:null,queued:[]});
    await act(host,{type:'activate-energy'},409);
    await act(guest,{type:'choose-effect',option:0});
    const newTurn=(await host(path)).room;
    assert.equal(newTurn.run.combat.turnTransition,undefined);
    assert.equal(newTurn.run.combat.heroes[0].energy.find(source=>source.id==='R001').ready,true);
    assert.equal(newTurn.run.combat.heroes[1].energy.find(source=>source.id==='R001').ready,true);
    assert.equal(newTurn.run.combat.prompt.source,'Tidecaller’s Ease');
    assert.deepEqual(newTurn.stack,{active:null,queued:[]});
    const afterEase=await act(host,{type:'choose-effect',plan:newTurn.run.combat.planId,option:0});
    assert.equal(afterEase.stackWaiting,false);
    assert.deepEqual(afterEase.stack.queued,[]);
    let settled=afterEase;
    for (let choice=0;choice<4;choice++) {
      const chooser=(await host(path)).room.run.combat.prompt;
      if (!chooser) break;
      settled=await act(host,{type:'choose-effect',option:0});
    }
    settled=(await guest(path)).room;
    assert.equal(settled.run.combat.heroes[1].energy.find(source=>source.id==='R001').ready,false,JSON.stringify({stack:settled.stack,pending:settled.run.combat.pendingEase,auto:settled.run.combat.autoEnergyPending,prompt:settled.run.combat.prompt}));
    const motion=settled.run.combat.motionEvents;
    const ease=motion.findLastIndex(event=>event.mode==='play-stage'&&event.art[0]?.name==='Tidecaller’s Ease');
    const auto=motion.findLastIndex(event=>event.mode==='auto-energy');
    assert.ok(ease>=0&&auto>ease);

    const easeFixture=dispatch(createRun([
      {id:'adept',mentor:'tidecaller'},{id:'shifter',mentor:'lightbringer'}
    ],125),{type:'debug',action:'jump-encounter',hero:0,encounter:'hobgoblin',location:'BGL2'},{allowDebug:true});
    easeFixture.concurrentChoices=true;
    const battle=easeFixture.combat;
    battle.pendingEase=[{hero:0,key:easeFixture.nextKey++}];
    const strike={id:'strike',key:easeFixture.nextKey++};
    battle.heroes[1].hand.push(strike);
    battle.heroes[1].floating=3;
    const target=combatTargets(easeFixture,1,describeCard(strike),strike.id)[0];
    const defender=battle.enemies.find(enemy=>enemy.id===target);
    if (defender) defender.hp=Math.max(defender.hp,5);
    const easeStorage=JSON.parse(await readFile(storage,'utf8'));
    Object.assign(easeStorage.rooms[room.id],{run:easeFixture,ready:[],readyChoices:{},actionQueue:[],selectionPlans:{}});
    await writeFile(storage,JSON.stringify(easeStorage));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const beforeTeammate=(await host(path)).room;
    assert.equal(beforeTeammate.run.combat.prompt.source,'Tidecaller’s Ease');
    const teammateMove=await act(guest,{type:'play',key:strike.key,target});
    assert.ok(teammateMove.stack.queued.some(entry=>entry.cardKey===strike.key)||
      !teammateMove.run.combat.heroes[1].hand.some(entry=>entry.key===strike.key));
    const stillChoosing=(await host(path)).room;
    assert.equal(stillChoosing.run.combat.planId,beforeTeammate.run.combat.planId);
    assert.deepEqual(stillChoosing.run.combat.prompt,beforeTeammate.run.combat.prompt);
    await act(host,{type:'choose-effect',plan:stillChoosing.run.combat.planId,option:0});

    // A teammate can defeat the source of Spreading Plague while its token picker is open.
    const choiceFight=dispatch(createRun([
      {id:'adept',mentor:'tidecaller'},{id:'shifter',mentor:'lightbringer'}
    ],125),{type:'debug',action:'jump-encounter',hero:0,encounter:'thetwins',location:'BGL2'},{allowDebug:true});
    choiceFight.concurrentChoices=true;
    const [chooser,finishingHero]=choiceFight.combat.heroes;
    const [sourceEnemy]=choiceFight.combat.enemies;
    sourceEnemy.hp=1;
    sourceEnemy.tokens={poison:1,weak:1};
    finishingHero.tokens={};
    const plague={id:'CW10',key:choiceFight.nextKey++};
    const finisher={id:'strike',key:choiceFight.nextKey++};
    const shield={id:'defend',key:choiceFight.nextKey++};
    chooser.hand.push(plague,shield);
    finishingHero.hand.push(finisher);
    chooser.floating=3;
    finishingHero.floating=3;
    const choiceStorage=JSON.parse(await readFile(storage,'utf8'));
    Object.assign(choiceStorage.rooms[room.id],{run:choiceFight,ready:[],readyChoices:{},actionQueue:[],selectionPlans:{}});
    await writeFile(storage,JSON.stringify(choiceStorage));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const plaguePlan=await act(host,{type:'play',key:plague.key,target:sourceEnemy.id});
    assert.ok(plaguePlan.run.combat.planId);
    assert.equal(plaguePlan.run.combat.prompt.choices.length,2);
    const staleChoice={command:{type:'choose-effect',plan:plaguePlan.run.combat.planId,option:0},
      combat:{startedAt:choiceFight.startedAt,node:choiceFight.node.id,round:choiceFight.combat.round}};
    const savedPlan=JSON.parse(await readFile(storage,'utf8')).rooms[room.id].selectionPlans[0];
    const beforeFinisher=(await guest(path)).room;
    const afterFinisher=(await guest(path+'/action',{revision:beforeFinisher.revision,defer:true,
      command:{type:'play',key:finisher.key,target:sourceEnemy.id}})).room;
    assert.equal(afterFinisher.stackWaiting,false);
    assert.equal(afterFinisher.run.combat.enemies.find(foe=>foe.id===sourceEnemy.id).dead,true);
    const resumed=(await host(path)).room;
    assert.equal(resumed.run.combat.prompt,null);
    assert.equal(resumed.run.combat.planId,undefined);
    assert.ok(resumed.run.combat.heroes[0].hand.some(card=>card.key===plague.key));
    assert.equal(resumed.run.combat.heroes[0].floating,chooser.floating);
    await post(host,'action',staleChoice,409);

    // Also recover on click if the stale prompt was already saved by an older server.
    const staleRoom=JSON.parse(await readFile(storage,'utf8'));
    staleRoom.rooms[room.id].selectionPlans={0:savedPlan};
    await writeFile(storage,JSON.stringify(staleRoom));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    assert.equal((await host(path)).room.run.combat.planId,plaguePlan.run.combat.planId);
    assert.equal((await post(host,'action',staleChoice)).run.combat.prompt,null);
    assert.equal((await host(path)).room.run.combat.planId,undefined);
    assert.ok((await act(host,{type:'play',key:shield.key,target:null})).run.combat.heroes[0].played
      .some(card=>card.key===shield.key));

    await post(host,'close',{},409);
    assert.equal((await host('/rooms',{capacity:3})).room.run.phase,'combat');

    const abandoned=(await outsider('/rooms',{capacity:2},201)).room;
    const abandonedPath='/rooms/'+abandoned.id;
    await guest(abandonedPath+'/join',{});
    const revision=(await outsider(abandonedPath)).room.revision;
    await guest(abandonedPath+'/close',{revision},403);
    const remaining=await outsider(abandonedPath+'/close',{revision});
    assert.ok(remaining.rooms.every(room=>room.id!==abandoned.id));
    await guest(abandonedPath+'?revision='+revision,undefined,410);
    await host(abandonedPath+'/join',{},410);
    assert.ok((await guest('/session')).rooms.every(room=>room.id!==abandoned.id));

    const reopened=(await outsider('/rooms',{capacity:3})).room;
    assert.equal(reopened.id,abandoned.id);
    assert.equal(reopened.capacity,6);
    assert.ok(reopened.revision>revision);
    assert.deepEqual(reopened.players,[{user:'outsider',accountName:'outsider',confirmed:false}]);
    await guest(abandonedPath,undefined,403);
    await guest(abandonedPath+'/join',{});
    const elevated=(await guest('/rooms',{capacity:2},201)).room;
    const devPath='/rooms/'+elevated.id;
    await developer(devPath+'/join',{});
    async function devRoom(client,operation,payload={}) {
      const {room}=await client(devPath);
      return (await client(devPath+'/'+operation,{revision:room.revision,...payload})).room;
    }
    await devRoom(guest,'hero',{id:'adept',mentor:'tidecaller',device:'mobile'});
    await devRoom(developer,'hero',{id:'shifter',mentor:'lightbringer',device:'computer'});
    await devRoom(guest,'start',{seed:'0'});
    service=createOnlineService({directory,developers:'test-dev'});
    const restricted=await developer(devPath);
    assert.equal(restricted.user.creator,false);
    assert.equal(restricted.user.developer,true);
    assert.equal(restricted.room.undoAvailable,false);
    for (const command of [{type:'debug',hero:1,action:'reroll-rewards'},{type:'undo'}]) {
      await developer(devPath+'/action',{revision:restricted.room.revision,command},403);
    }
    const sandboxStore=JSON.parse(await readFile(join(directory,'rooms.json'),'utf8'));
    sandboxStore.rooms[elevated.id].run.sandbox=true;
    await writeFile(join(directory,'rooms.json'),JSON.stringify(sandboxStore));
    service=createOnlineService({directory,developers:'test-dev'});
    const sandbox=await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'reroll-rewards'}});
    assert.equal(sandbox.undoAvailable,true);
    const sandboxUndo=await devRoom(developer,'action',{command:{type:'undo'}});
    assert.equal(sandboxUndo.run.sandbox,true);
    const standard=JSON.parse(await readFile(join(directory,'rooms.json'),'utf8'));
    delete standard.rooms[elevated.id].run.sandbox;
    await writeFile(join(directory,'rooms.json'),JSON.stringify(standard));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const edited=await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'reroll-rewards'}});
    assert.equal(edited.undoAvailable,true);
    assert.equal(edited.run.log[0],'Rerolled Rewards.');
    assert.equal((await developer(devPath)).room.undoAvailable,true);
    assert.equal((await guest(devPath)).room.undoAvailable,false);
    const undone=await devRoom(developer,'action',{command:{type:'undo'}});
    assert.equal(undone.undoAvailable,false);
    assert.equal(undone.run.log[0],'Opened the opening draft.');
    const undoNotice={revision:undone.revision,seat:1};
    assert.deepEqual(undone.undoNotice,undoNotice);
    const guestUndo=await guest(devPath+'?revision='+edited.revision);
    assert.deepEqual(guestUndo.room.undoNotice,undoNotice);
    assert.equal(guestUndo.room.undoAvailable,false);
    const back={type:'debug',hero:1,action:'previous-phase'};
    assert.equal(undone.previousPhaseAvailable,false);
    const advanced=await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'next-phase'}});
    assert.equal(advanced.run.phase,'map');
    assert.equal(advanced.previousPhaseAvailable,true);
    await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'next-phase'}});
    const guestView=(await guest(devPath)).room;
    assert.equal(guestView.previousPhaseAvailable,false);
    await guest(devPath+'/action',{revision:guestView.revision,command:back},403);
    const restoredMap=await devRoom(developer,'action',{command:back});
    assert.equal(restoredMap.run.phase,'map');
    assert.deepEqual(restoredMap.run.party,advanced.run.party);
    const rewards=await devRoom(developer,'action',{command:back});
    assert.equal(rewards.run.phase,'rewards');
    assert.deepEqual(rewards.run.reward,undone.run.reward);
    assert.equal(rewards.previousPhaseAvailable,false);
    for (const [player,col] of [[guest,0],[developer,1]]) {
      for (const row of [0,1]) await devRoom(player,'action',{command:{type:'pick',row,col}});
    }
    let resolving=await devRoom(guest,'action',{command:{type:'claim'}});
    for (const [seat,player] of [guest,developer].entries()) {
      while (resolving.run.reward.tasks[seat].length) {
        const virtue=resolving.run.reward.tasks[seat][0];
        if (virtue==='Add'&&!resolving.run.reward.add) {
          resolving=await devRoom(player,'action',{command:{type:'reveal-add',task:0}});
        }
        const {run}=(await player(devPath)).room;
        const option=virtue==='Add'?run.reward.add.findIndex(Boolean):rewardOptions(run,seat,virtue)[0]?.key;
        resolving=await devRoom(player,'action',{command:{type:'resolve-reward',task:0,option}});
      }
    }
    assert.equal((await devRoom(guest,'action',{command:{type:'continue'}})).run.phase,'formation');
    const reopenedVirtues=await devRoom(developer,'action',{command:{type:'undo'}});
    assert.equal(reopenedVirtues.run.phase,'rewards');
    assert.equal(reopenedVirtues.run.reward.manualAdvance,true);
    assert.deepEqual(reopenedVirtues.run.reward.tasks,[[],[]]);
    assert.equal((await guest(devPath)).room.run.reward.manualAdvance,true);
    assert.equal((await devRoom(guest,'action',{command:{type:'continue'}})).run.phase,'formation');
    await devRoom(developer,'action',{
      command:{type:'debug',hero:1,action:'jump-encounter',encounter:'theheartofcorruption'}
    });
    const finished=await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'win'}});
    assert.equal(finished.run.phase,'victory');
    assert.equal(finished.run.seed,0);
    assert.equal(finished.run.replay,undefined);
    const completed=(await guest('/history')).runs;
    assert.equal(completed[0].seed,0);
    assert.equal(completed[0].device,'mobile');
    assert.equal((await developer('/history')).runs.find(run=>run.id===completed[0].id).device,'computer');
    assert.equal(completed[0].outcome,'victory');
    assert.deepEqual(completed[0].party.map(hero=>hero.accountName),['test-guest','test-dev']);
    assert.ok(completed[0].party[0].abilities.length);
    assert.equal(completed[0].party[1].abilities,undefined);
    assert.equal(completed[0].replayAvailable,true);
    assert.equal(completed[0].replay,undefined);
    const replayPath='/history?run='+encodeURIComponent(completed[0].id);
    const replay=(await guest(replayPath)).run.replay;
    assert.ok(replay.frames.some(frame=>frame.title==='Undid the previous action'));
    const combat=replay.frames.find(frame=>frame.phase==='combat');
    assert.ok(combat.party[0].hand.length);
    assert.equal(combat.party[1].hand,undefined);
    assert.equal((await host(replayPath)).run,null);
    assert.deepEqual((await host('/history')).runs,[]);
    const fresh=(await guest('/rooms',{capacity:2})).room;
    assert.equal(fresh.id,elevated.id);
    assert.equal(fresh.run,null);
    const archive=JSON.parse(await readFile(join(directory,'completed',fresh.id+'-'+finished.revision+'.json'),'utf8'));
    assert.equal(archive.run.phase,'victory');
    assert.deepEqual((await guest('/history')).runs,completed);
    assert.deepEqual((await guest(replayPath)).run.replay,replay);
    assert.deepEqual((await developer('/history?account=player:test-guest')).runs,completed);
    assert.deepEqual((await developer(replayPath+'&account=player:test-guest')).run.replay,replay);
    assert.deepEqual((await developer('/history?account=player:test-host')).runs,[]);
    assert.ok((await developer('/history?accounts=1')).accounts.some(account=>account.id==='player:test-guest'));
    await outsider('/history?accounts=1',undefined,403);
    await outsider('/history?account=player:test-guest',undefined,403);
    await outsider(replayPath+'&account=player:test-guest',undefined,403);
    await client()('/history?accounts=1',undefined,401);
    const eraseOnline={action:'erase',mode:'online',id:completed[0].id,account:'player:test-guest'};
    await guest('/history',eraseOnline,403);
    await client()('/history',eraseOnline,401);
    assert.equal((await developer('/history',eraseOnline)).erased,true);
    assert.equal((await guest(replayPath)).run,null);
    assert.equal((await developer(replayPath)).run,null);
    await assert.rejects(readFile(join(directory,'completed',fresh.id+'-'+finished.revision+'.json')), {code:'ENOENT'});
    assert.equal((await guest('/rooms/'+fresh.id)).room.run,null);

    const offline=createRun([{id:'adept',mentor:'shifter',rank:0}],123);
    startReplay(offline);
    const offlineRun=summarizeRun(offline,'offline','defeat');
    offlineRun.detail.virtues.push({seat:0,name:'Improve',before:{type:'heroic',id:'adept'},
      after:{type:'heroic',id:'adept',upgraded:true}});
    const owner='player:test-guest';
    await host('/history',{owner,run:offlineRun},403);
    await client()('/history',{owner,run:offlineRun},401);
    await guest('/history',{owner,run:{...offlineRun,turns:'<markup>'}},400);
    await guest('/history',{owner,run:offlineRun});
    await guest('/history',{owner,run:offlineRun});
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const discarded={...offlineRun,id:offlineRun.id+'1',outcome:'abandoned'};
    await guest('/history',{owner,run:discarded});
    const offlineList='/history?mode=offline';
    const offlineDetail=offlineList+'&run='+encodeURIComponent(offlineRun.id);
    const remoteOffline=(await developer(offlineList+'&account=player:test-guest')).runs;
    assert.equal(remoteOffline.length,1);
    assert.equal(remoteOffline[0].replayAvailable,true);
    assert.equal(remoteOffline[0].replay,undefined);
    assert.deepEqual((await developer(offlineDetail+'&account=player:test-guest')).run,JSON.parse(JSON.stringify(offlineRun)));
    assert.deepEqual((await guest(offlineDetail)).run,JSON.parse(JSON.stringify(offlineRun)));
    assert.deepEqual((await outsider(offlineDetail)).run,null);
    await guest('/history',{owner,run:{...offlineRun,device:'computer'}});
    await guest('/history',{owner,run:offlineRun});
    assert.equal((await guest(offlineDetail)).run.device,'computer');
    await outsider('/history',{owner,action:'delete',id:offlineRun.id},403);
    await guest('/history',{owner,action:'delete',id:offlineRun.id});
    assert.deepEqual((await developer(offlineDetail+'&account=player:test-guest')).run,null);
    await guest('/history',{owner,run:offlineRun});
    await host('/history',{owner:'player:test-host',run:offlineRun});
    const eraseOffline={action:'erase',mode:'offline',id:offlineRun.id,account:owner};
    await guest('/history',eraseOffline,403);
    assert.equal((await developer('/history',eraseOffline)).erased,true);
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    assert.deepEqual((await guest(offlineList)).erased,[offlineRun.id]);
    assert.equal((await guest(offlineDetail)).run,null);
    assert.deepEqual((await host(offlineDetail)).run,JSON.parse(JSON.stringify(offlineRun)));
    await guest('/history',{owner,run:offlineRun},410);
    assert.equal((await developer('/history',eraseOffline)).erased,true);
    await developer('/rooms/'+fresh.id+'/join',{});
    await devRoom(guest,'hero',{id:'adept',mentor:'tidecaller'});
    await devRoom(developer,'hero',{id:'shifter',mentor:'lightbringer'});
    await devRoom(guest,'start',{seed:'99'});
    const activeRoom=(await guest('/rooms/'+fresh.id)).room;
    await developer('/history',{...eraseOnline,id:`99:${activeRoom.run.startedAt}`});
    assert.equal((await guest('/rooms/'+fresh.id)).room.revision,activeRoom.revision);
    await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'jump-encounter',encounter:'theheartofcorruption'}});
    await devRoom(developer,'action',{command:{type:'debug',hero:1,action:'win'}});
    const terminalRun=(await guest('/history?mode=online')).runs[0];
    await developer('/history',{...eraseOnline,id:terminalRun.id});
    assert.deepEqual((await guest('/history?mode=online')).runs,[]);
    assert.equal((await guest('/rooms',{capacity:2})).room.id,fresh.id);
    const managed=client(), newPassword='wxyz', resetPassword='rstu';
    await host('/accounts',undefined,403);
    await host('/accounts',{action:'create',kind:'player',username:'managed',displayName:'',password},403);
    await developer('/accounts',{action:'create',kind:'player',username:'managed',displayName:'Player',password:'abcd'});
    await managed('/session',{mode:'login',username:'managed',password:'abcd'});
    await managed('/account',{displayName:'New Name',password:'abc',currentPassword:'abcd'},400);
    const account=(await managed('/account',{displayName:'New Name',password:newPassword,currentPassword:'abcd'})).user;
    assert.equal(account.displayName,'New Name');
    const accountList=(await developer('/accounts')).accounts;
    assert.deepEqual(accountList.find(record=>record.username==='managed'),{
      id:'managed',kind:'player',username:'managed',displayName:'New Name',active:true,developer:false,creator:false
    });
    await developer('/accounts',{action:'update',kind:'player',id:'managed',displayName:'Edited Name',password:''});
    assert.equal((await managed('/session')).user.displayName,'Edited Name');
    await developer('/accounts',{action:'update',kind:'player',id:'managed',displayName:'Edited Name',password:'abc'},400);
    await developer('/accounts',{action:'update',kind:'player',id:'managed',displayName:'Edited Name',password:resetPassword});
    assert.equal((await managed('/session')).user,null);
    await managed('/session',{mode:'login',username:'managed',password:newPassword},401);
    await managed('/session',{mode:'login',username:'managed',password:resetPassword});
    await developer('/accounts',{action:'delete',kind:'player',id:'managed'});
    assert.equal((await managed('/session')).user,null);
    await managed('/session',{mode:'login',username:'managed',password:resetPassword},401);
    await developer('/accounts',{action:'restore',kind:'player',id:'managed'});
    assert.equal((await managed('/session',{mode:'login',username:'managed',password:resetPassword})).user.displayName,'Edited Name');
    const solo=(await managed('/rooms',{},201)).room;
    const soloPath='/rooms/'+solo.id;
    const soloAction=async (operation,values={},code=200)=>{
      const {room}=await managed(soloPath);
      return (await managed(soloPath+'/'+operation,{revision:room.revision,...values},code)).room;
    };
    await soloAction('start',{},409);
    assert.equal((await soloAction('hero',{id:'crow',mentor:'tidecaller'})).players[0].confirmed,true);
    assert.equal((await soloAction('unready')).players[0].confirmed,false);
    await soloAction('start',{},409);
    await soloAction('hero',{id:'crow',mentor:'tidecaller'});
    const soloRun=(await soloAction('start')).run;
    assert.equal(soloRun.party.length,1);
    assert.deepEqual(soloRun.party[0].heroic.map(source=>source.id),['crow','tidecaller']);

    const anonymous=client(), stranger=client();
    await anonymous('/rooms',{},401);
    const publicInvite=(await developer('/rooms',{},201)).room;
    const invitePath='/rooms/'+publicInvite.id;
    const guestJoin=await anonymous(invitePath+'/join',{});
    assert.equal(guestJoin.user,null);
    assert.equal(guestJoin.room.seat,1);
    assert.equal(guestJoin.room.players[1].user,'Guest 1');
    assert.equal(guestJoin.room.players[1].accountName,null);
    assert.equal((await anonymous(invitePath+'/join',{})).room.players.length,2);
    assert.equal((await anonymous('/session')).rooms[0].id,publicInvite.id);
    await stranger(invitePath,undefined,401);
    await anonymous('/accounts',undefined,401);
    await anonymous('/rooms',{},401);
    async function inGuestRoom(player,operation,payload,expected=200) {
      const {room}=await player(invitePath);
      return player(invitePath+'/'+operation,{revision:room.revision,...payload},expected);
    }
    await inGuestRoom(anonymous,'start',{},403);
    await inGuestRoom(developer,'hero',{id:'adept',mentor:'tidecaller'});
    await inGuestRoom(anonymous,'hero',{id:'crow',mentor:'reaver'});
    await inGuestRoom(developer,'start',{});
    const resumedGuest=await anonymous(invitePath);
    assert.equal(resumedGuest.room.run.phase,'rewards');
    assert.equal(resumedGuest.room.run.party[0].deck.length,0);
    assert.ok(resumedGuest.room.run.party[1].deck.length);
    assert.equal(resumedGuest.room.players[0].accountName,'test-dev');
    assert.equal(resumedGuest.room.players[0].mentor,'tidecaller');
    await inGuestRoom(anonymous,'action',{command:{type:'undo'}},403);
    await stranger(invitePath+'/join',{},409);



    const paymentFight=dispatch(createRun([{id:'adept',mentor:'reaver'},{id:'shifter',mentor:'lightbringer'}],124),
      {type:'debug',hero:0,action:'jump-encounter',encounter:'hobgoblin',location:'BGL2'},{allowDebug:true});
    paymentFight.party[0].hp=8;
    const payer=paymentFight.combat.heroes[0];
    payer.floating=0;
    payer.mana=1;
    const paymentCard={id:'RV05',key:paymentFight.nextKey++};
    payer.hand=[paymentCard];
    payer.energy=[{id:'R015',key:paymentFight.nextKey++,type:'relic',ready:true}];
    const paymentStore=JSON.parse(await readFile(storage,'utf8'));
    Object.assign(paymentStore.rooms[room.id],{run:paymentFight,ready:[],readyChoices:{},actionQueue:[],selectionPlans:{}});
    await writeFile(storage,JSON.stringify(paymentStore));
    service=createOnlineService({directory,developers:'test-dev',creators:'test-dev'});
    const paying=await act(host,{type:'play',key:paymentCard.key,target:null});
    assert.equal(paying.run.combat.prompt.source,'Charged Thread');
    assert.equal(paying.run.combat.planId,undefined);
    const names=room=>room.run.combat.playingAbilities.map(({name,active,sideways})=>[name,active,Boolean(sideways)]).sort((a,b)=>Number(a[1])-Number(b[1]));
    const stack=[['Second Wind',false,false],['Charged Thread',true,true]];
    assert.deepEqual(names(paying),stack);
    assert.deepEqual(names((await guest(path)).room),stack);
    assert.equal(paying.run.party[0].hp,8);
    assert.equal((await act(host,{type:'choose-effect',option:0})).run.party[0].hp,9);

    const running=(await host(path)).room;
    await guest(path+'/close',{revision:running.revision,abandon:true},403);
    const closed=(await host(path+'/close',{revision:running.revision,abandon:true}));
    assert.equal(closed.hostLobby.running,false);
    assert.equal(closed.rooms.some(room=>room.id===running.id),false);
    await guest(path,undefined,410);
    const abandonedHistory=(await guest('/history?mode=online')).runs.find(run=>run.outcome==='abandoned');
    assert.equal(abandonedHistory,undefined);
    assert.ok((await host('/history?mode=online')).runs.every(run=>run.outcome!=='abandoned'));
    assert.equal((await host('/rooms',{})).room.id,running.id);
    assert.ok((await guest('/history?mode=online')).runs.every(run=>run.outcome!=='abandoned'));
  } finally {
    await new Promise(resolve=>server.close(resolve));
    await rm(directory,{recursive:true,force:true});
  }
});

test('room connection state expires independently of readiness and resumes on the next authenticated poll',()=>{
  const members=['host','guest'];
  const now=Date.now();
  assert.deepEqual(roomConnections('presence-test',members,'host',now),[true,true]);
  assert.deepEqual(roomConnections('presence-test',members,'guest',now+1),[true,true]);
  assert.deepEqual(roomConnections('presence-test',members,'host',now+30002),[true,false]);
  assert.deepEqual(roomConnections('presence-test',members,'guest',now+30003),[true,true]);
});
