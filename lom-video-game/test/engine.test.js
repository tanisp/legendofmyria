import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, dispatch, availableNodes, rewardOptions, rewardVirtueRack, describeCard, combatTargets, cardCost, cardConditionReady, energyConditionReady, playability, incomingDamage, intentionAttackValues, buildIntentionDeck, curseCardsRemaining, forecastCard, effectChoiceSignature, restoreBattleState, reserveCardPayment, resolvingCards, heroTurnOpen, planEndTurn, canAutoReady, canBatchActivate, supply } from '../public/engine.js';
import { cards, enemies, encounters, faceURL, heroSlots, heroSlot, locations, mainDeck, regions, relics } from '../public/content.js';
import { abilitiesOnActivate } from '../public/effects-2027.js';
import { enemyPromptLabel } from '../public/engine.js';
import { cardEffectIndex, drawCardAttack } from '../public/card-attack-fx.js';
import { parseSeed } from '../public/seed.js';
import { adventureLogSections, summarizeRun } from '../public/run-history.js';
import { validOfflineRecap } from '../history-sync.mjs';

const solo = [{ id: 'reaver', mentor: 'spellslinger', rank: 0 }];
const duo = [...solo, { id: 'tidecaller', mentor: 'shifter', rank: 1 }];

test('Arcane Venom names the calculated Poison and forecasts the chosen target',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const key=state.nextKey++;
  actor.played.push({id:'CW03',key,ready:true});
  actor.mana=5;
  state.combat.enemies.forEach(foe=>{foe.tokens={};});
  const choosing=dispatch(state,{type:'enhancement',hero:0,key});
  const activation=choosing.combat.motionEvents.find(event=>event.id>state.combat.motionSerial&&event.mode==='ability-activate');
  assert.equal(activation.from,`played:0:${key}`);
  assert.equal(activation.to,activation.from);
  assert.equal(choosing.combat.heroes[0].played.find(entry=>entry.key===key).activating,true);
  assert.ok(!choosing.combat.motionEvents.some(event=>event.mode==='ability-stack'));
  assert.equal(enemyPromptLabel(choosing),'Choose an enemy to apply 3 Poison to');
  const target=choosing.combat.prompt.choices[0][1][2];
  const preview=forecastCard(choosing,{type:'choose-effect',option:0,target});
  assert.deepEqual(preview.changes.find(change=>change.id===`target:${target}`).tokens,[{id:'poison',amount:3}]);
  assert.equal(choosing.combat.enemies[0].tokens.poison,undefined);
  const after=dispatch(choosing,{type:'choose-effect',option:0});
  const events=after.combat.motionEvents.filter(event=>event.id>choosing.combat.motionSerial);
  assert.ok(events.some(event=>event.mode==='gain'&&event.art[0]?.name==='poison'));
  const stacked=events.find(event=>event.mode==='ability-stack');
  assert.equal(stacked.from,activation.from);
  const staged=choosing.combat.motionEvents.find(event=>event.mode==='play-stage'&&event.from===activation.from);
  assert.equal(staged.art[0].copy,true);
  assert.equal(staged.art[0].sideways,true);
  const faded=events.find(event=>event.mode==='play-land'&&event.art[0].key===staged.art[0].key);
  assert.ok(faded.id<stacked.id);
  const spent=after.combat.heroes[0].played.find(entry=>entry.key===key);
  assert.equal(spent.ready,false);
  assert.equal(spent.activating,undefined);
});

test('Virtues retain their original slots when resolving duplicate rewards out of order', () => {
  let state=createRun(solo,48);
  const draft=[[0,0,'Discover'],[1,0,'Add'],[0,1,'Discover'],[1,1,'Improve']];
  for (const [row,col,virtue] of draft) state.reward.rows[row][col].virtue=virtue;
  for (const [row,col] of draft) state=dispatch(state,{type:'pick',hero:0,row,col});
  state=dispatch(state,{type:'claim'});
  const resolved=dispatch(state,{type:'resolve-reward',hero:0,task:2});
  assert.deepEqual(resolved.reward.tasks[0],['Discover','Add','Improve']);
  assert.deepEqual(rewardVirtueRack(resolved.reward,0).map(tile=>tile.completed),[false,false,true,false]);
  const legacy=structuredClone(resolved);
  delete legacy.reward.virtueRack;
  assert.deepEqual(rewardVirtueRack(legacy.reward,0).filter(tile=>!tile.completed).map(tile=>tile.virtue),legacy.reward.tasks[0]);
});

test('Hone gains the top Relic with or without a Basic Energy to replace', () => {
  for (const [energy,relicDeck,expected,kind] of [
    [['R002','basic','basic'],['R001','R003'],['R002','basic','R003'],'transform'],
    [['R002'],['R001','R003'],['R002','R003'],'relic'],
    [[],['R001','R003'],['R003'],'relic'],
    [['basic'],[],['basic'],undefined]
  ]) {
    const state=createRun(solo,42);
    state.reward.locked=true;
    state.reward.tasks=[['Hone']];
    state.party[0].energy=energy;
    state.relicDeck=relicDeck;
    const result=dispatch(state,{type:'resolve-reward',hero:0,task:0});
    assert.deepEqual(result.party[0].energy,expected);
    assert.deepEqual(result.relicDeck,relicDeck.slice(0,-1));
    assert.deepEqual(result.reward.tasks,[[]]);
    assert.equal(result.visualEvents?.at(-1)?.kind,kind);
  }
});

test('the Intention deck defaults to nine and Debug can shorten it for solo and duo',()=>{
  for (const count of [1,2,3,4,5,6]) {
    for (const short of [false,true]) {
      const copies=count<3&&short?2:3;
      const deck=buildIntentionDeck(count,short);
      assert.equal(deck.length,copies*3);
      assert.deepEqual([0,1,2].map(rank=>deck.filter(card=>card===rank).length),[copies,copies,copies]);
    }
  }
});

const debugRun = (state,action,options={}) => dispatch(state,{type:'debug',hero:0,action},{allowDebug:true,...options});

test('solo and duo can change the Intention deck mid-combat without redealing',()=>{
  const assigned = run => [...run.combat.enemies,run.combat.location].flatMap(actor=>actor.intentions??[]);
  const deck = run => [...assigned(run),...run.combat.intentionDeck].sort();
  for (const setup of [solo,duo]) {
    const combat=dispatch(createRun(setup,132),
      {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
    assert.deepEqual(deck(combat),buildIntentionDeck(setup.length));
    const short=debugRun(combat,'toggle-intention-deck');
    assert.deepEqual(deck(short),buildIntentionDeck(setup.length,true));
    assert.deepEqual(assigned(short),assigned(combat));
    assert.equal(short.random,combat.random);
    const legacy=structuredClone(short);
    delete legacy.shortIntentionDeck;
    delete legacy.combat.intentionDeckSize;
    restoreBattleState(legacy);
    assert.deepEqual(deck(legacy),buildIntentionDeck(setup.length));
    assert.deepEqual(assigned(legacy),assigned(combat));
    const full=debugRun(short,'toggle-intention-deck');
    assert.deepEqual(deck(full),buildIntentionDeck(setup.length));
    assert.deepEqual(assigned(full),assigned(combat));
    assert.throws(()=>debugRun(combat,'toggle-intention-deck',{allowDebug:false}),/developer access/);
  }
});

test('Debug can end the entire run from Rewards, Map or Combat',()=>{
  const opening=createRun(solo,132);
  const map=debugRun(opening,'next-phase');
  const combat=debugRun(map,'next-phase');
  for (const phase of [opening,map,combat]) {
    for (const [action,outcome] of [['win-run','victory'],['lose-run','defeat']]) {
      assert.throws(()=>debugRun(phase,action,{allowDebug:false}),/developer access/);
      const result=debugRun(phase,action);
      assert.equal(result.phase,outcome);
      assert.equal(result.debugOutcome,true);
      assert.equal(result.stats.detail.assisted,true);
      assert.equal(result.combat,null);
      assert.equal(result.reward,null);
    }
  }
});

test('Debug reshuffles an unclaimed draft into the Main Deck without touching its discard', () => {
  let state = createRun(solo,42);
  state.reward.bonus = 'Hone';
  state.mainDiscard.push(state.main.pop());
  state = dispatch(state,{type:'pick',hero:0,row:0,col:0});
  const supply = run => [...run.main,...run.reward.rows.flat().map(pair=>pair.card)].map(card=>JSON.stringify(card)).sort();
  const reroll = previous => dispatch(previous,{type:'debug',hero:0,action:'reroll-rewards'});
  const result = reroll(state);
  assert.deepEqual(result.reward.rows.map(row=>row.length),[6,6]);
  assert.notDeepEqual(result.reward.rows,state.reward.rows);
  assert.deepEqual(result.reward.picks,[[null,null,null,null]]);
  assert.equal(result.reward.bonus,'Hone');
  assert.equal(result.phase,state.phase);
  assert.equal(result.depth,state.depth);
  assert.deepEqual(result.mainDiscard,state.mainDiscard);
  assert.deepEqual(supply(result),supply(state));
  assert.deepEqual(result.party,state.party);
  const emptyDraw = {...state,main:[]};
  const rerolledEmpty = reroll(emptyDraw);
  assert.deepEqual(supply(rerolledEmpty),supply(emptyDraw));
  assert.deepEqual(rerolledEmpty.mainDiscard,emptyDraw.mainDiscard);
  result.reward.locked = true;
  assert.throws(()=>reroll(result),/before claiming/);
});

test('Alter and Refine protect both Core cards at every tier', () => {
  const state = createRun(solo,42);
  state.reward.locked = true;
  state.reward.tasks[0] = ['Alter','Refine','Improve'];
  const hero = state.party[0];
  const core = ['a','b'].flatMap(line=>[1,2,3,4].map(tier=>({key:state.nextKey++,id:`RV${line}${tier}`})));
  hero.deck.push(...core);

  for (const [task,virtue] of ['Alter','Refine'].entries()) {
    const eligible = rewardOptions(state,0,virtue);
    assert.ok(eligible.every(option=>!hero.deck.some(entry=>`c-${entry.key}`===option.key&&cards[entry.id].core)));
    assert.ok(eligible.some(option=>option.label==='Strike'));
    for (const {key} of core) {
      assert.throws(()=>dispatch(state,{type:'resolve-reward',hero:0,task,option:`c-${key}`}),/Choose which card to change/);
    }
  }
  const upgradable = core.find(entry=>entry.id==='RVa3');
  const improved = dispatch(state,{type:'resolve-reward',hero:0,task:2,option:`c-${upgradable.key}`});
  assert.equal(improved.party[0].deck.find(entry=>entry.key===upgradable.key).id,'RVa4');
});

test('Refine and Alter can remove an Ability but cannot remove Basic Energy or a Relic', () => {
  const state=createRun(solo,42);
  state.reward.locked=true;
  state.reward.tasks[0]=['Refine','Alter'];
  const hero=state.party[0];
  hero.energy=['basic','R001'];
  const options=rewardOptions(state,0,'Refine');
  assert.ok(options.length&&options.every(option=>option.key.startsWith('c-')));
  assert.deepEqual(rewardOptions(state,0,'Alter'),options);
  for (const task of [0,1]) for (const option of ['r-0','r-1']) {
    assert.throws(()=>dispatch(state,{type:'resolve-reward',hero:0,task,option}),/Choose which card to change/);
  }
  const refined=dispatch(state,{type:'resolve-reward',hero:0,task:0,option:options[0].key});
  assert.equal(refined.party[0].deck.length,hero.deck.length-1);
  assert.deepEqual(refined.party[0].energy,hero.energy);
  const altered=dispatch(state,{type:'resolve-reward',hero:0,task:1,option:options[0].key});
  assert.equal(altered.party[0].deck.length,hero.deck.length);
  assert.equal(altered.party[0].deck.at(-1).id,state.main.at(-1).id);
  assert.deepEqual(altered.party[0].energy,hero.energy);
  hero.deck=hero.deck.filter(card=>cards[card.id].core);
  const skipped=dispatch(state,{type:'resolve-reward',hero:0,task:0});
  assert.deepEqual(skipped.party[0].deck,hero.deck);
  assert.deepEqual(skipped.party[0].energy,hero.energy);
  assert.deepEqual(skipped.reward.tasks[0],['Alter']);
});

function draft(state, { confirmRanks = true } = {}) {
  for (let hero = 0; hero < state.party.length; hero++) {
    for (let slot=0; slot<state.reward.picks[hero].length; slot++) {
      const row=slot%2;
      const taken=index=>state.reward.picks.some(picks=>picks.some((col,position)=>position%2===row&&col===index));
      const value = state.reward.rows[row].findIndex((pair,index)=>
        !taken(index) && ['Improve','Add','Discover'].includes(pair.virtue));
      const col = value < 0 ? state.reward.rows[row].findIndex((_,index)=>!taken(index)) : value;
      state = dispatch(state, { type: 'pick', hero, row, col });
    }
  }
  state = dispatch(state, { type: 'claim' });
  for (let hero = 0; hero < state.party.length; hero++) {
    while (state.reward.tasks[hero].length) {
      const virtue = state.reward.tasks[hero][0];
      const options = rewardOptions(state, hero, virtue);
      const option = virtue === 'Add' ? (state.reward.add?.findIndex(Boolean) ?? 0)
        : options.find(item => item.label === 'Strike')?.key ?? options.find(item => item.key.startsWith('e-'))?.key ?? options[0]?.key;
      state = dispatch(state, { type: 'resolve-reward', hero, task: 0, option });
    }
  }
  state = dispatch(state, { type: 'continue' });
  return confirmRanks && state.phase==='formation' ? dispatch(state,{type:'confirm-formation'}) : state;
}

test('opening Rewards lead to saved starting ranks before the first map', () => {
  const state = draft(createRun(duo,42),{confirmRanks:false});
  assert.equal(state.phase,'formation');
  assert.equal(state.reward,null);
  const next = availableNodes(state)[0];
  assert.throws(()=>dispatch(state,{type:'travel',id:next.id}),/confirm the starting ranks/);
  const saved = JSON.parse(JSON.stringify(state));
  const swapped = dispatch(saved,{type:'formation-move',hero:0,rank:1});
  assert.deepEqual(swapped.party.map(hero=>hero.rank),[1,0]);
  const placed = dispatch(swapped,{type:'formation-move',hero:1,rank:2});
  const map = dispatch(placed,{type:'confirm-formation'});
  assert.equal(map.phase,'map');
  const combat = dispatch(map,{type:'travel',id:next.id});
  assert.deepEqual(combat.party.map(hero=>hero.rank),[1,2]);
});

test('one to six players can draft and enter combat with the player-count setup', () => {
  const ids=['reaver','shifter','adept','crow','tidecaller','spellslinger'];
  const expected=[[0,1,2],[0,1,2],[0,1,2],[0,1,1,2],[0,0,1,2,2],[0,0,1,1,2,2]];
  for (let count=1;count<=6;count++) {
    const setup=ids.slice(0,count).map((id,index)=>({id,mentor:count<=2?['pathfinder','lightbringer'][index]:undefined}));
    const initial=createRun(setup,242);
    assert.deepEqual(heroSlots(count),expected[count-1]);
    assert.equal(new Set(initial.party.map(hero=>heroSlot(initial.party,hero))).size,count);
    for (const hero of initial.party) {
      assert.equal(hero.heroic.length,count<=2?2:1);
      assert.equal(hero.deck.filter(card=>card.id==='strike').length,4);
      assert.equal(hero.deck.filter(card=>cards[card.id].core&&card.id.endsWith('2')).length,2);
    }
    let state=draft(initial);
    const node=availableNodes(state)[0];
    node.encounter='hobgoblin';
    node.location='UWL3';
    state=dispatch(state,{type:'travel',id:node.id});
    assert.equal(state.combat.heroes.length,count);
    assert.ok(state.combat.heroes.every(hero=>hero.hand.length===5));
    assert.equal(state.combat.location.intentions.length,0);
    assert.ok(incomingDamage(state,{details:true}).some(threat=>
      threat.sources.some(source=>source.id==='location'&&source.damage===3)));
    assert.ok(!state.combat.motionEvents.some(event=>event.mode==='deal'&&event.to==='intention:location:0'));
  }
});

test('split-rank slots support same-rank swaps and shared rank attacks', () => {
  const party=['reaver','shifter','adept','crow','tidecaller','spellslinger'].map(id=>({id}));
  let state=encounterFixture('thetwins','BGL2',party);
  const [first,second]=state.party.map((hero,index)=>({hero,index})).filter(({hero})=>hero.rank===0);
  const firstSlot=first.hero.slot, secondSlot=second.hero.slot;
  state.combat.heroes[first.index].tokens.move=1;
  state=dispatch(state,{type:'move',hero:first.index,slot:secondSlot});
  assert.equal(state.party[first.index].slot,secondSlot);
  assert.equal(state.party[second.index].slot,firstSlot);
  assert.equal(state.combat.heroes[first.index].tokens.move,0);
  state.combat.enemies[0].intentions=[0];
  state.combat.enemies[1].intentions=[];
  state.combat.heroes[first.index].tokens.tough=1;
  const threats=incomingDamage(state);
  assert.equal(threats[secondSlot].damage,2);
  assert.equal(threats[firstSlot].damage,3);
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.party[first.index].hp,8);
  assert.equal(state.party[second.index].hp,7);
});

function resolveChoices(state, pick=choices=>choices.findIndex(([label])=>label==='Skip'||label==='Finish')) {
  for(let i=0;state.combat?.prompt;i++) {
    assert.ok(i<100,'Effect choices must terminate');
    const option=Math.max(0,pick(state.combat.prompt.choices));
    const count=state.combat.prompt.effectCount??state.combat.prompt.handCount??state.combat.prompt.handLimit;
    state=dispatch(state,count?{type:'choose-effect',options:Array.from({length:count},(_,index)=>index)}:{type:'choose-effect',option});
  }
  return state;
}

function encounterFixture(mash, location, setup=solo) {
  let state=draft(createRun(setup,242));
  const node=state.route[0][0];
  node.encounter=mash;node.location=location;
  return dispatch(state,{type:'travel',id:node.id});
}

test('Pathfinder traps affect all enemies in the chosen rank once at the start of the next hero turn',()=>{
  for (const [id,expected] of [
    ['PF04',{weak:1,poison:1}],['PF05',{vulnerable:1,mark:1}],['PF06',{bleed:2}]
  ]) {
    const run=encounterFixture('hobgoblin','MAL2',[{id:'pathfinder',mentor:'shifter'}]);
    const enemy=run.combat.enemies.find(foe=>foe.kind==='BG06');
    run.combat.enemies=[0,4,5].map(slot=>({...enemy,id:`foe-${slot}`,slot,tokens:{},intentions:[]}));
    run.combat.location.slot=4;
    const choosing=play(run,id);
    assert.equal(cards[id].range,2);
    assert.deepEqual(choosing.combat.prompt.choices.map(([label])=>label),['Short','Medium','Long']);
    const armed=dispatch(choosing,{type:'choose-effect',option:2});
    assert.equal(armed.combat.heroes[0].played.find(entry=>entry.id===id).trap,2);
    assert.ok(armed.combat.enemies.every(foe=>!Object.keys(foe.tokens).length));
    const next=resolveChoices(dispatch(JSON.parse(JSON.stringify(armed)),{type:'end'}));
    assert.equal(next.combat.round,armed.combat.round+1);
    for (const foe of next.combat.enemies) {
      for (const [token,count] of Object.entries(expected)) assert.equal(foe.tokens[token]??0,foe.slot>=4?count:0);
      assert.equal(foe.hp,enemy.hp);
    }
    for (const [token,count] of Object.entries(expected)) {
      assert.equal(next.combat.location.tokens[token]??0,['poison','bleed'].includes(token)?0:count);
    }
    assert.equal(next.combat.heroes[0].played.find(entry=>entry.id===id).done,true);
    const trapsFired=battle=>battle.motionEvents.filter(event=>event.mode==='card-trigger'&&event.art[0]?.trapRank===2);
    assert.equal(trapsFired(next.combat).length,1);
    const later=resolveChoices(dispatch(next,{type:'end'}));
    assert.ok(trapsFired(later.combat).every(event=>event.id<=next.combat.motionSerial));
  }
});

test('Pathfinder traps hit a large enemy once for either or both slots in Medium',()=>{
  for (const [id,expected] of [
    ['PF04',{weak:1,poison:1}],['PF05',{vulnerable:1,mark:1}],['PF06',{bleed:2}]
  ]) {
    const run=encounterFixture('hobgoblin','MAL2',[{id:'pathfinder',mentor:'shifter'}]);
    const enemy=run.combat.enemies.find(foe=>foe.kind==='BG07');
    for (const slot of [0,1,2,3,4]) {
      run.combat.enemies=[{...enemy,slot,tokens:{},intentions:[]}];
      const armed=dispatch(play(run,id),{type:'choose-effect',option:1});
      const next=resolveChoices(dispatch(armed,{type:'end'}));
      const [foe]=next.combat.enemies;
      for (const [token,count] of Object.entries(expected)) {
        assert.equal(foe.tokens[token]??0,slot>=1&&slot<=3?count:0,`${id} at slot ${slot}: ${token}`);
      }
    }
  }
});

test('Reaver’s Fervor offers direct loss or Skip even with just one card in hand',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const key=state.nextKey++;
  actor.hand=[{id:'strike',key}];
  const choosing=dispatch(state,{type:'end'});
  assert.equal(choosing.combat.prompt.label,'Choose a card in your hand to lose or skip.');
  assert.deepEqual(choosing.combat.prompt.choices,[['Strike',['remove-hand','loss',key]],['Skip']]);
  assert.equal(choosing.combat.heroes[0].hand[0].key,key);
  const lost=dispatch(choosing,{type:'choose-effect',option:0});
  const skipped=dispatch(choosing,{type:'choose-effect',option:1});
  assert.ok(lost.combat.heroes[0].loss.some(card=>card.key===key));
  assert.ok(!skipped.combat.heroes[0].loss.some(card=>card.key===key));
});

test('a targeted card forecast uses combat modifiers and leaves the live state intact', () => {
  const state = encounterFixture('thetwins','BGL2');
  const actor = state.combat.heroes[0];
  actor.infiniteEnergy = true;
  actor.tokens.strength = 1;
  const entry = {id:'RV18',key:state.nextKey++};
  actor.hand.push(entry);
  const enemy = state.combat.enemies[0];
  enemy.tokens = {vulnerable:1};
  const command = {type:'play',hero:0,key:entry.key,target:enemy.id};
  const before = structuredClone(state);
  const forecast = forecastCard(state,command);
  const actual = dispatch(state,command);
  const target = forecast.changes.find(change=>change.target);
  assert.deepEqual(state,before);
  assert.equal(target.damage,enemy.hp-actual.combat.enemies[0].hp);
  assert.ok(target.damage>0);
  assert.deepEqual(target.tokens,[{id:'vulnerable',amount:-1},{id:'bleed',amount:1}]);
  assert.equal(forecast.followUp,actual.combat.prompt.label);
  assert.equal(forecast.source,'Impale');
  actor.tokens.blind = 1;
  delete state.random;
  const conditional = forecastCard(state,command);
  state.main.reverse();
  assert.equal(conditional.check,true);
  assert.equal(conditional.changes.find(change=>change.target).minDamage,0);
  assert.equal(conditional.changes.find(change=>change.target).chance,.5);
  assert.deepEqual(forecastCard(state,command),conditional);
});

test('Mana Bolt gains Mana before checking for a hit, including when it misses', () => {
  const run=encounterFixture('thetwins','BGL2',[{id:'spellslinger',mentor:'adept',rank:2}]);
  const actor=run.combat.heroes[0];
  actor.infiniteEnergy=true;
  actor.mana=4;
  const [target,other]=run.combat.enemies;
  Object.assign(target,{slot:0,hp:30,tokens:{stealth:1}});
  Object.assign(other,{slot:2,hp:30,tokens:{}});
  const key=run.nextKey++;
  actor.hand=[{id:'SS15',key}];
  const command={type:'play',hero:0,key,target:target.id};

  const preview=forecastCard(run,command).changes;
  assert.deepEqual(preview.find(change=>change.id==='hero:0').tokens,[{id:'mana',amount:1}]);
  const {minDamage,damage,chance}=preview.find(change=>change.target);
  assert.deepEqual([minDamage,damage,chance],[0,4,.5]);
  for (const [hit,hp] of [['Hit',26],['Miss',30]]) {
    run.main=[{id:'SS15',hit}];
    const resolved=dispatch(run,command);
    assert.equal(resolved.combat.heroes[0].mana,5);
    assert.equal(resolved.combat.enemies.find(foe=>foe.id===target.id).hp,hp);
    const events=resolved.combat.motionEvents.filter(event=>event.id>run.combat.motionSerial);
    const gain=events.find(event=>event.mode==='gain'&&event.art[0]?.name==='mana');
    const check=events.find(event=>event.mode==='check');
    assert.ok(gain.id<check.id);
  }

  actor.played.push({id:'SS01',key:run.nextKey++});
  target.hp=3;
  const doubled=forecastCard(run,command).changes;
  assert.deepEqual(doubled.find(change=>change.id==='hero:0').tokens,[{id:'mana',amount:1},{id:'mana',amount:1,additional:true}]);
  run.main=[{id:'SS15',hit:'Hit'}];
  const pending=dispatch(run,command);
  assert.equal(pending.combat.heroes[0].mana,5);
  assert.equal(pending.combat.prompt.source,'Arcane Brilliance · Mana Bolt');
  const resolved=dispatch(pending,{type:'choose-effect',option:0});
  assert.equal(resolved.combat.heroes[0].mana,6);
});

test('Crystal Curse offers only its five printed tokens through the Mana bonus picks', () => {
  const run=encounterFixture('thetwins','BGL2');
  const target=run.combat.enemies[0];
  target.tokens={};
  run.combat.heroes[0].mana=10;
  let choosing=play(run,'SS11',{target:target.id});
  const tokens=['blind','weak','vulnerable','bleed','poison'];
  choosing.combat.prompt.choices.push(['mark',['apply','mark',1],['crystal-pick',3,['mark']]]);
  restoreBattleState(choosing);
  for (let pick=0;pick<4;pick++) {
    assert.deepEqual(choosing.combat.prompt.choices.map(([name])=>name),tokens.slice(pick));
    choosing=dispatch(choosing,{type:'choose-effect',option:0});
  }
  assert.equal(choosing.combat.prompt,null);
  assert.deepEqual(choosing.combat.enemies.find(foe=>foe.id===target.id).tokens,
    Object.fromEntries(tokens.slice(0,4).map(token=>[token,1])));
});

test('Erode converts a sole defense before the hit and forecasts the damage of either choice', () => {
  const state=encounterFixture('thetwins','BGL2',[{id:'tidecaller',mentor:'crow',rank:2}]);
  const actor=state.combat.heroes[0];
  actor.infiniteEnergy=true;
  const target=state.combat.enemies[0];
  const key=state.nextKey++;
  actor.hand=[{id:'TC18',key}];
  const command={type:'play',hero:0,key,target:target.id};
  for (const tokens of [{},{block:1},{tough:1}]) {
    target.tokens={...tokens};
    const preview=forecastCard(state,command).changes.find(change=>change.target);
    assert.deepEqual([preview.minDamage,preview.damage,preview.chance],[2,2,1]);
    const result=dispatch(state,command);
    assert.equal(result.combat.prompt,null);
    const foe=result.combat.enemies[0];
    assert.equal(foe.hp,target.hp-2);
    assert.equal(foe.tokens.weak??0,Object.keys(tokens).length);
    assert.equal((foe.tokens.block??0)+(foe.tokens.tough??0),0);
    assert.deepEqual(target.tokens,tokens);
  }
  target.tokens={block:1,tough:1};
  actor.tokens.keen=2;
  const {minDamage,damage,chance}=forecastCard(state,command).changes.find(change=>change.target);
  assert.deepEqual([minDamage,damage,chance],[2,3,1]);
  const pending=dispatch(state,command);
  assert.deepEqual(pending.combat.prompt.choices.map(([label])=>label),['block','tough']);
  assert.equal(dispatch(pending,{type:'choose-effect',option:0}).combat.enemies[0].hp,target.hp-3);
  assert.equal(dispatch(pending,{type:'choose-effect',option:1}).combat.enemies[0].hp,target.hp-2);
});

test('Dragon Blast forecasts the hero’s token choice and the enemy’s damage separately', () => {
  const state=encounterFixture('thetwins','BGL2',[{id:'adept',mentor:'shifter'}]);
  const actor=state.combat.heroes[0];
  actor.infiniteEnergy=true;
  actor.focus=4;
  const entry={id:'AD19',key:state.nextKey++};
  actor.hand.push(entry);
  const foe=state.combat.enemies[0];
  foe.tokens={};
  const command={type:'play',hero:0,key:entry.key,target:foe.id};
  const preview=()=>forecastCard(state,command);
  const {changes,check}=preview();
  assert.equal(check,false);
  assert.deepEqual(changes.find(change=>change.id==='hero:0').gainOptions,[{id:'focus',amount:1},{id:'mana',amount:1}]);
  const {minDamage,damage}=changes.find(change=>change.target);
  assert.deepEqual([minDamage,damage],[3,5]);
  assert.equal(actor.focus,4);
  actor.tokens.blind=1;
  const checked=preview();
  assert.equal(checked.check,true);
  const target=checked.changes.find(change=>change.target);
  assert.deepEqual([target.minDamage,target.damage,target.chance],[0,5,.5]);
});

test('Only Dark Phantasm+ keeps Stealth beside a living Shadow, and attacks still check for a hit', () => {
  for (const [kind,shadowSlot,hp,protectedStealth] of [
    ['MA03',1,5,false],['MA03+',1,5,true],['MA03+',4,5,true],['MA03+',5,5,false],['MA03+',4,0,false]
  ]) {
    const state=encounterFixture('darkphantasm','MAL2');
    const phantasm=state.combat.enemies.find(enemy=>enemy.kind.startsWith('MA03'));
    const shadow=state.combat.enemies.find(enemy=>enemy.kind==='MA08');
    Object.assign(phantasm,{kind,slot:2,tokens:{stealth:1}});
    Object.assign(shadow,{slot:shadowSlot,hp});
    state.combat.enemies=[phantasm,shadow];
    state.main=[{id:'TC04',hit:'Miss'}];
    state.combat.heroes[0].infiniteEnergy=true;
    const next=play(state,'strike',{target:phantasm.id});
    const result=next.combat.enemies.find(enemy=>enemy.id===phantasm.id);
    assert.equal(result.hp,phantasm.hp);
    assert.equal(result.tokens.stealth,Number(protectedStealth));
    assert.equal(next.main.length,0);
  }
});

test('Light Ripple chooses damage and Blind separately and includes same-rank Locations', () => {
  for (const [damageLocation,blindLocation,locationSlot] of [[true,true,0],[false,true,0],[false,false,2]]) {
    const state=encounterFixture('hobgoblin','BGL2');
    state.party[0].rank=2;
    state.combat.heroes[0].tokens={power:1};
    const original=state.combat.enemies.find(foe=>foe.kind==='BG07');
    const adjacent=state.combat.enemies.find(foe=>foe.kind==='BG06');
    state.combat.enemies=[original,adjacent];
    original.slot=0;
    original.tokens={mark:1};
    original.hp=3;
    adjacent.slot=2;
    adjacent.hp=10;
    adjacent.tokens={};
    state.combat.location.slot=locationSlot;
    const candidates=locationSlot===0?[adjacent.id,'location']:[adjacent.id];
    const ids=run=>run.combat.prompt.choices.map(([,step])=>step[2]);
    let run=play(state,'LB18',{target:original.id});
    assert.equal(run.combat.prompt.label,'Choose an adjacent enemy to deal 3 damage to');
    assert.deepEqual(ids(run).sort(),candidates.sort());
    const chosenDamage=damageLocation?'location':adjacent.id;
    run=dispatch(run,{type:'choose-effect',option:ids(run).indexOf(chosenDamage)});
    assert.equal(run.combat.prompt.label,'Choose an adjacent enemy to apply Blind to');
    assert.deepEqual(ids(run).sort(),candidates.sort());
    assert.equal(run.combat.location.hp,damageLocation?1:4);
    assert.equal(run.combat.enemies.find(foe=>foe.id===adjacent.id).hp,damageLocation?10:7);
    const chosenBlind=blindLocation?'location':adjacent.id;
    run=dispatch(run,{type:'choose-effect',option:ids(run).indexOf(chosenBlind)});
    assert.equal(run.combat.prompt,null);
    assert.equal(run.combat.heroes[0].tokens.power,0);
    assert.equal(run.combat.location.tokens.blind??0,Number(blindLocation));
    assert.equal(run.combat.enemies.find(foe=>foe.id===adjacent.id).tokens.blind??0,Number(!blindLocation));
  }
  const state=encounterFixture('hobgoblin','BGL2');
  state.party[0].rank=2;
  state.combat.heroes[0].tokens={power:1};
  const large=state.combat.enemies.find(foe=>foe.kind==='BG07');
  const grunts=state.combat.enemies.filter(foe=>foe.kind==='BG06').slice(0,2);
  large.slot=2;
  grunts[0].slot=0;
  grunts[1].slot=1;
  state.combat.location.slot=0;
  state.combat.location.tokens={mark:1};
  const result=play(state,'LB18',{target:'location'});
  assert.deepEqual(result.combat.prompt.choices.map(([,step])=>step[2]).sort(),grunts.map(foe=>foe.id).sort());
  state.combat.enemies=[...grunts,large];
  grunts[0].slot=2;
  grunts[1].slot=3;
  large.slot=4;
  const isolated=play(state,'LB18',{target:'location'});
  assert.equal(isolated.combat.prompt,null);
  assert.equal(isolated.combat.heroes[0].tokens.power,1);
  assert.ok(isolated.combat.enemies.every((foe,index)=>foe.hp===state.combat.enemies[index].hp));
});

test('area effects hit Locations in range and can apply tokens to a Location without HP', () => {
  const state=encounterFixture('hobgoblin','UWL1');
  state.party[0].rank=2;
  const short=play(structuredClone(state),'LB04',{target:null});
  assert.equal(short.combat.location.hp,null);
  assert.equal(short.combat.location.tokens.blind,1);
  state.combat.location.slot=4;
  const long=play(state,'LB04',{target:null});
  assert.equal(long.combat.location.tokens.blind??0,0);
});

test('token gain motion records the receiving actor and both stack sizes',()=>{
  const state=encounterFixture('thetwins','BGL2');
  state.combat.heroes[0].tokens.block=1;
  state.combat.heroes[0].mana=9;
  const serial=state.combat.motionSerial;
  const next=play(state,'CW07');
  const gains=next.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='gain');
  assert.deepEqual(gains.map(({to,art:[{name,before,after}]})=>({to,name,before,after})),[
    {to:'hero:0',name:'block',before:{block:1},after:{block:2}},
    {to:'hero:0',name:'mana',before:{mana:9},after:{mana:10}}
  ]);
});

test('Ward spends one charge per Mark, other negative token, or incoming Curse', () => {
  const state=encounterFixture('thetwins','BGL2');
  state.party[0].rank=2;
  state.combat.location.slot=0;
  state.combat.location.hp=state.combat.location.max=15;
  state.combat.location.tokens={ward:2};
  let run=play(state,'LB13',{target:'location'});
  assert.equal(run.combat.location.tokens.ward,1);
  assert.equal(run.combat.location.tokens.mark??0,0);
  run=play(run,'LB20',{target:'location'});
  assert.equal(run.combat.location.tokens.ward,0);
  assert.equal(run.combat.location.tokens.weak??0,0);
  assert.equal(run.combat.location.tokens.blind,1);

  run=encounterFixture('thetwins','ZL01');
  run.combat.heroes[0].tokens={ward:1};
  const nextRound=()=>{
    for (const foe of run.combat.enemies) foe.intentions=[];
    return resolveChoices(dispatch(run,{type:'end'}));
  };
  run=nextRound();
  assert.equal(run.combat.heroes[0].tokens.ward??0,0);
  assert.equal(curseCardsRemaining(run),30);
  run=nextRound();
  assert.equal(curseCardsRemaining(run),29);
});

test('a healing badge uses the full healing amount and skips a full-health target',()=>{
  for (const hp of [9,10]) {
    const state=encounterFixture('thetwins','BGL2');
    state.party[0].hp=hp;
    const serial=state.combat.motionSerial;
    const next=play(state,'AD08');
    const increases=next.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='hp'&&event.from==='hero:0');
    assert.deepEqual(increases.map(event=>event.art[0]),hp===10?[]:[{previous:9,hp:10,label:'+3 HP',hit:false}]);
  }
});

test('Shark Bite and Ray of Light spend the printed token for their tier bonus',()=>{
  for (const id of ['TCa3','TCa4','LBa3','LBa4']) {
    const state=encounterFixture('thetwins','BGL2',[{id:'tidecaller',rank:2,mentor:'shifter'}]);
    const actor=state.combat.heroes[0],enemy=state.combat.enemies[0];
    actor.infiniteEnergy=true;
    actor.tokens=id==='LBa4'?{}:{power:1};
    enemy.tokens=id==='LBa4'?{mark:1}:{};
    const key=state.nextKey++;
    actor.hand=[{id,key}];
    const command={type:'play',hero:0,key,target:enemy.id};
    const played=dispatch(state,command);
    const result=played.combat.prompt?dispatch(played,{type:'choose-effect',option:0}):played;
    assert.equal(enemy.hp-result.combat.enemies[0].hp,id.endsWith('3')?5:7,id);
    assert.equal(result.combat.enemies[0].tokens[id.startsWith('TC')?'bleed':'blind'],1,id);
  }
});

test('Lightbringer’s Zeal heals all lowest living heroes across ranks without prompting',()=>{
  const state=encounterFixture('thetwins','BGL2',[
    {id:'lightbringer',rank:0},{id:'crow',rank:1},{id:'pathfinder',rank:2}
  ]);
  for (const foe of state.combat.enemies) foe.intentions=[];
  const endWithHP=(hp)=>{
    const run=structuredClone(state);
    run.party.forEach((hero,index)=>{hero.hp=hp[index];});
    assert.equal(planEndTurn(run,0).prompt,undefined);
    return dispatch(run,{type:'end'});
  };
  const full=endWithHP([10,10,10]);
  const zeal=state.combat.heroes[0].energy.find(source=>source.id==='lightbringer');
  const pulse=event=>event.id>state.combat.motionSerial&&event.mode==='card-trigger'&&event.from===`energy:0:${zeal.key}`;
  assert.equal(full.combat.prompt,null);
  assert.deepEqual(full.party.map(hero=>hero.hp),[10,10,10]);
  assert.equal(full.combat.heroes[0].healed,true);
  assert.equal(full.combat.motionEvents.some(pulse),true);
  assert.ok(full.log.some(line=>line.includes('Lightbringer healed at full HP')));
  for (const upgraded of [false,true]) {
    zeal.upgraded=upgraded;
    for (const [hp,expected] of [
      [[10,8,7],[10,8,8]], [[7,9,7],[8,9,8]], [[8,8,8],[9,9,9]],
      [[0,6,6],[0,7,7]], [[9,0,8],[9,0,9]]
    ]) {
      const healed=endWithHP(hp);
      assert.equal(healed.combat.prompt,null);
      assert.equal(heroTurnOpen(healed),true);
      assert.deepEqual(healed.party.map(hero=>hero.hp),expected);
    }
  }
});

test('RED refreshes, deals Energy and draws before turn-start auto-activation',()=>{
  const map=draft(createRun(solo,242));
  const node=map.route[0][0];
  node.encounter='thetwins';
  node.location='BGL2';
  map.party[0].energy=['R001','R010'];
  const travel={type:'travel',id:node.id};
  const manual=dispatch(map,travel).combat.heroes[0];
  assert.equal(manual.floating,0);
  assert.ok(manual.energy.every(source=>source.ready));

  const options={autoActivateEnergy:[true]};
  const fight=dispatch(map,travel,options);
  const check=(run,floating)=>{
    const actor=run.combat.heroes[0];
    assert.equal(actor.floating,floating);
    assert.deepEqual(actor.energy.filter(source=>source.ready).map(source=>source.id),['R010']);
    assert.ok(heroTurnOpen(run));
    const events=run.combat.motionEvents;
    const banner=events.findLastIndex(event=>event.mode==='turn-banner'&&event.art[0].team==='hero');
    const red=events.findLastIndex(event=>event.mode==='red-start');
    const energy=events.findLastIndex(event=>event.from==='energyDeck:0'&&event.mode==='deal');
    const draw=events.findLastIndex(event=>event.mode==='deal'&&event.partyMotion?.phase==='draw');
    const auto=events.findLastIndex(event=>event.mode==='auto-energy');
    assert.ok(banner<red&&red<energy&&energy<draw&&draw<auto);
  };
  check(fight,3);
  fight.combat.heroes[0].energyDeck=['basic'];
  for (const foe of fight.combat.enemies) foe.intentions=[];
  const next=dispatch(fight,{type:'end',endPlans:{0:{reaver:null}}},options);
  check(next,4);
  assert.equal(next.combat.heroes[0].focus,1);
  assert.equal(next.combat.heroes[0].energy.find(source=>source.id==='basic').ready,false);
});

test('Energy sources send floating Energy from their card to the tracker',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  const actor=initial.combat.heroes[0];
  const index=actor.energy.findIndex(source=>source.ready);
  const serial=initial.combat.motionSerial;
  const source=actor.energy[index];
  const next=dispatch(initial,{type:'activate',hero:0,index});
  const gain=next.combat.motionEvents.find(event=>event.id>serial&&event.mode==='energy-gain');
  assert.equal(gain.from,`energy:0:${source.key}`);
  assert.equal(gain.to,'energy-meter:0');
  assert.equal(gain.art[0].before.floating,actor.floating);
  assert.equal(gain.art[0].after.floating,actor.floating+1);
  assert.equal(gain.art[0].after.available,gain.art[0].before.available);
});

test('X forecasts compare every payment and leave an exact chosen payment unchanged',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  actor.energy=[];
  actor.floating=3;
  state.party[0].rank=2;
  const target=state.combat.enemies[0];
  target.hp=target.max=30;
  target.tokens={};
  for (const [id,expected] of [['AD17',{minDamage:0,damage:3}],['CW13',{tokens:[{id:'poison',minAmount:1,amount:4}]}]]) {
    const entry={id,key:state.nextKey++};
    actor.hand=[entry];
    const command={type:'play',hero:0,key:entry.key,target:target.id};
    if (!cards[id].positions.includes(state.party[0].rank)) state.party[0].rank=cards[id].positions[0];
    const change=forecastCard(state,command).changes.find(effect=>effect.target);
    for (const [key,value] of Object.entries(expected)) assert.deepEqual(change[key],value);
    const exact=forecastCard(state,{...command,x:1}).changes.find(effect=>effect.target);
    if (id==='AD17') assert.equal(exact.damage,1);
    else assert.deepEqual(exact.tokens,[{id:'poison',amount:2}]);
  }
});

test('Flurry of Blows previews every possible hit against protected Dark Phantasm+ Stealth',()=>{
  const state=encounterFixture('darkphantasm','MAL2');
  const phantasm=state.combat.enemies.find(enemy=>enemy.kind.startsWith('MA03'));
  const shadow=state.combat.enemies.find(enemy=>enemy.kind==='MA08');
  Object.assign(phantasm,{kind:'MA03+',slot:0,hp:40,max:40,tokens:{stealth:1}});
  shadow.slot=2;
  const actor=state.combat.heroes[0];
  const key=state.nextKey++;
  actor.hand=[{id:'AD17',key}];
  actor.energy=[];
  actor.floating=8;
  actor.focus=actor.mana=1;
  const command={type:'play',hero:0,key,target:phantasm.id};
  const preview=(options={})=>forecastCard(state,{...command,...options});
  const bounds=result=>{
    const target=result.changes.find(change=>change.target);
    return [target.minDamage,target.damage,target.chance];
  };
  assert.deepEqual(bounds(preview()),[0,10,undefined]);
  assert.deepEqual(bounds(preview({x:8})),[0,10,.9990234375]);
  assert.equal(phantasm.hp,40);
  assert.equal(actor.floating,8);

  // The full branch calculation still provides defeat odds for lethal outcomes.
  phantasm.hp=1;
  const lethal=preview({x:2}).changes.find(change=>change.target);
  assert.equal(lethal.defeatChance,.9375);
});

test('exact X forecasts describe the choices each payment can make',()=>{
  const state=encounterFixture('thetwins','BGL2',duo);
  const actor=state.combat.heroes[0];
  actor.floating=6;
  actor.energy.forEach(source=>{source.ready=false;});
  for (const [id,rank,one,two] of [
    ['AD09',0,'Choose 1 Energy card to refresh','Choose 2 Energy cards to refresh'],
    ['LB09',0,'Choose 1 hero to gain Strength','Choose 2 heroes to gain Strength'],
    ['SS14',2,'Choose 1 Wild Evocation effect','Choose 2 Wild Evocation effects']
  ]) {
    state.party[0].rank=rank;
    const entry={id,key:state.nextKey++};
    actor.hand=[entry];
    const [target]=combatTargets(state,0,describeCard(entry),id);
    const preview=x=>forecastCard(state,{type:'play',hero:0,key:entry.key,target,x}).followUp;
    assert.equal(preview(1),one);
    assert.equal(preview(2),two);
  }
});

test('Wild Evocation collects exactly X choices and resolves all five in card order at X ≥ 5',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  initial.party[0].rank=2;
  initial.party[0].hp=3;
  const actor=initial.combat.heroes[0];
  actor.floating=9;
  actor.mana=0;
  actor.draw=Array.from({length:6},()=>({id:'strike',key:initial.nextKey++}));
  const key=initial.nextKey++;
  actor.hand=[{id:'SS14',key}];
  const enemy=initial.combat.enemies[0];
  enemy.hp=enemy.max=40;
  enemy.tokens={};
  const play=x=>dispatch(initial,{type:'play',hero:0,key,target:enemy.id,x});
  assert.equal(play(0).combat.prompt,null);
  for (const x of [1,2,3,4]) {
    const pending=play(x);
    const {choices,effectCount}=pending.combat.prompt;
    assert.equal(effectCount,x);
    assert.deepEqual(choices.map(([name])=>name),['Push','Mana','Heal','Draw','Lose']);
    assert.deepEqual(choices[1][1],['gain','mana',x]);
    if (x>1) {
      assert.throws(()=>dispatch(pending,{type:'choose-effect',option:1}),/different effects/);
      assert.throws(()=>dispatch(pending,{type:'choose-effect',options:Array(x).fill(1)}),/different effects/);
    }
  }
  const played=play(2);
  const result=dispatch(played,{type:'choose-effect',options:[2,1]});
  assert.equal(result.combat.prompt,null);
  assert.equal(result.party[0].hp,5);
  assert.equal(result.combat.heroes[0].mana,2);
  const motions=result.combat.motionEvents.filter(event=>event.id>played.combat.motionSerial);
  assert.ok(motions.findIndex(event=>event.mode==='hp')<motions.findIndex(event=>event.art[0]?.name==='mana'));

  for (const x of [5,6]) {
    let all=play(x);
    if (all.combat.prompt?.label.startsWith('Push ')) {
      const option=all.combat.prompt.choices.findIndex(([label])=>label==='Skip');
      assert.ok(option>=0);
      all=dispatch(all,{type:'choose-effect',option});
    }
    assert.equal(all.combat.prompt.handLimit,x);
    const kept=dispatch(all,{type:'choose-effect',options:[]});
    assert.equal(kept.combat.heroes[0].hand.length,x);
    assert.equal(kept.combat.heroes[0].loss.filter(entry=>entry.id==='strike').length,0);
    all=dispatch(all,{type:'choose-effect',options:Array.from({length:x},(_,i)=>i)});
    assert.equal(all.combat.prompt,null);
    assert.equal(all.combat.heroes[0].mana,x);
    assert.equal(all.party[0].hp,3+x);
    assert.equal(all.combat.heroes[0].loss.filter(entry=>entry.id==='strike').length,x);
    const events=all.combat.motionEvents.filter(event=>event.id>initial.combat.motionSerial);
    const mana=events.findIndex(event=>event.mode==='gain'&&event.art[0]?.name==='mana');
    const heal=events.findIndex(event=>event.mode==='hp'&&event.from==='hero:0');
    const draw=events.findIndex(event=>event.mode==='deal'&&event.to.startsWith('hand:0:'));
    const loss=events.findIndex(event=>event.mode==='hand-to-pile'&&event.to==='loss:0');
    assert.ok(mana>=0&&mana<heal&&heal<draw&&draw<loss);
  }
});

test('Wild Evocation allows zero, partial, and maximum hand loss',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  const actor=initial.combat.heroes[0];
  initial.party[0].rank=2;
  actor.floating=3;
  actor.hand=['SS14','strike','defend','dash'].map(id=>({id,key:initial.nextKey++}));
  const enemy=initial.combat.enemies[0];
  enemy.hp=enemy.max=40;
  enemy.tokens={};
  const play=x=>dispatch(initial,{type:'play',hero:0,key:actor.hand[0].key,target:enemy.id,x});
  const select=(run,options)=>dispatch(run,{type:'choose-effect',options});
  const one=dispatch(play(1),{type:'choose-effect',option:4});
  assert.equal(one.combat.prompt.handLimit,1);
  assert.equal(select(one,[]).combat.heroes[0].hand.length,3);

  const two=select(play(2),[4,1]);
  assert.equal(two.combat.prompt.label,'Choose up to 2 cards to lose');
  assert.equal(two.combat.prompt.choices.length,3);
  for (const options of [[],[0],[0,2]]) {
    const resolved=select(two,options);
    assert.equal(resolved.combat.prompt,null);
    assert.equal(resolved.combat.heroes[0].loss.filter(entry=>entry.id!=='SS14').length,options.length);
    assert.equal(resolved.combat.heroes[0].mana,2);
  }
  for (const invalid of [[0,1,2],[0,0],[3]]) assert.throws(()=>select(two,invalid),/Choose up to 2/);

  const resumed=JSON.parse(JSON.stringify(two));
  const prompt=resumed.combat.prompt;
  delete prompt.handLimit;
  prompt.handCount=2;
  prompt.label='Choose 2 cards to lose';
  const canceledLoss=select(resumed,[]);
  assert.equal(canceledLoss.combat.heroes[0].hand.length,3);
  assert.equal(canceledLoss.combat.heroes[0].mana,2);
});

test('Gift of the Wavetox only asks which cards to discard when there is a choice',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  const actor=initial.combat.heroes[0];
  actor.energy=[{id:'R018',key:initial.nextKey++,type:'relic',ready:true}];
  actor.hand=['strike','defend'].map(id=>({id,key:initial.nextKey++}));
  const activate=run=>dispatch(run,{type:'activate',hero:0,index:0});
  const pay=run=>dispatch(activate(run),{type:'choose-effect',option:0});
  assert.ok(activate(initial).combat.prompt.choices.some(([label])=>label==='Skip'));
  const exact=pay(initial);
  assert.equal(exact.combat.heroes[0].hand.length,0);
  assert.equal(exact.combat.prompt.label,'Choose an enemy');
  assert.deepEqual(exact.combat.heroes[0].discard.map(card=>card.id),['strike','defend']);
  actor.hand.push({id:'dash',key:initial.nextKey++});
  const excess=pay(initial);
  assert.equal(excess.combat.prompt.handCount,2);
  assert.equal(excess.combat.prompt.choices.length,3);
});

test('Quick Slash cues Energy first, then the completed attack, then its draw',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  initial.party[0].rank=0;
  const actor=initial.combat.heroes[0];
  actor.floating=0;
  const foe=initial.combat.enemies[0];
  foe.hp=foe.max=20;
  foe.tokens={};
  const key=initial.nextKey++;
  actor.hand=[{id:'SH18',key}];
  const serial=initial.combat.motionSerial;
  const played=dispatch(initial,{type:'play',hero:0,key,target:foe.id});
  const events=played.combat.motionEvents.filter(event=>event.id>serial);
  const index=predicate=>events.findIndex(predicate);
  const energy=index(event=>event.mode==='energy-gain');
  const payment=index(event=>event.mode==='energy-spend');
  const strike=index(event=>event.mode==='sword-attack');
  const hit=index(event=>event.mode==='hp');
  const cards=index(event=>event.mode==='deal'&&event.from==='draw:0');
  assert.ok(energy>=0&&energy<payment&&payment<strike&&strike<hit&&hit<cards);
  assert.equal(events[strike].sequential,true);
  assert.equal(events[cards].sequential,true);
  const placements=events.filter(event=>event.mode==='deal'&&event.from==='draw:0');
  assert.equal(placements.length,2);
  assert.equal(placements[0].cardCount,undefined);
  assert.equal(placements[1].cardCount,2);
  assert.equal(events[payment].art[0].before.floating,1);
  assert.equal(events[payment].art[0].after.floating,0);
});

test('a lethal status advances surviving enemies unless the Hallway prevents movement',()=>{
  for (const location of ['BGL2','MAL2']) {
    const initial=encounterFixture('thetwins',location);
    const [dying,survivor]=initial.combat.enemies;
    dying.slot=0;
    dying.hp=1;
    dying.tokens={poison:1};
    survivor.slot=3;
    for (const foe of initial.combat.enemies) foe.intentions=[];
    const serial=initial.combat.motionSerial;
    const next=resolveChoices(dispatch(initial,{type:'end'}));
    const events=next.combat.motionEvents.filter(event=>event.id>serial);
    const damage=events.find(event=>event.mode==='hp'&&event.from==='target:'+dying.id);
    assert.equal(damage.art[0].hp,0);
    assert.ok(events.some(event=>event.mode==='death'&&event.from==='target:'+dying.id));
    assert.equal(next.combat.enemies.find(foe=>foe.id===survivor.id).slot,location==='MAL2'?3:0);
  }
});

test('Blind misses send swords off target unless the target uses Stealth',()=>{
  for (const stealth of [0,1]) {
    const initial=encounterFixture('thetwins','BGL2');
    initial.party[0].rank=0;
    const actor=initial.combat.heroes[0],target=initial.combat.enemies[0];
    actor.infiniteEnergy=true;
    actor.tokens.blind=1;
    target.tokens={stealth};
    initial.main=[{id:'strike',hit:'Miss'}];
    const key=initial.nextKey++;
    actor.hand=[{id:'strike',key}];
    const played=dispatch(initial,{type:'play',hero:0,key,target:target.id});
    const motion=played.combat.motionEvents;
    const anchor='target:'+target.id;
    assert.deepEqual(motion.filter(event=>event.mode==='blind-miss').map(event=>event.from),['hero:0']);
    assert.deepEqual(motion.find(event=>event.mode==='sword-attack').art[0].missedTargets,stealth?[]:[anchor]);
    assert.deepEqual(motion.filter(event=>event.mode==='dodge').map(event=>event.from),stealth?[anchor]:[]);
    assert.equal(motion.some(event=>event.mode==='hp'&&event.from===anchor),false);
  }
});

test('lethal attacks show full damage and separate hero overkill from HP lost',()=>{
  let state=encounterFixture('thetwins','BGL2');
  const foe=state.combat.enemies[0];
  foe.hp=2;
  foe.tokens={tough:1};
  state.combat.heroes[0].tokens={keen:6};
  const before=state.combat.motionSerial;
  state=play(state,'strike',{target:foe.id});
  assert.equal(state.combat.enemies.find(enemy=>enemy.id===foe.id).hp,0);
  const hit=state.combat.motionEvents.find(event=>event.id>before&&event.mode==='hp'&&event.from===`target:${foe.id}`);
  assert.deepEqual([hit.art[0].previous,hit.art[0].hp,hit.art[0].displayHP,hit.art[0].amount],[2,0,-4,6]);
  const fight=summarizeRun(state,'offline').detail.fights.at(-1);
  assert.equal(fight.overkillDamage,4);
  assert.equal(fight.party[0].overkillDamage,4);
  assert.equal(fight.damageDealt,2);
});

test('a lethal Flurry finishes every strike and accumulates overkill before closing combat',()=>{
  for (const {hp,keen,display} of [{hp:2,keen:0,display:[1,0,-1,-2]},{hp:3,keen:1,display:[1,-1,-3,-5]}]) {
    const state=encounterFixture('infusedursine','BGL2');
    const [foe]=state.combat.enemies;
    foe.hp=hp;
    foe.tokens={};
    state.combat.enemies=[foe];
    state.party[0].rank=cards.AD17.positions[0];
    const actor=state.combat.heroes[0];
    actor.focus=actor.mana=0;
    actor.tokens={keen};
    const result=play(state,'AD17',{target:foe.id,x:4});
    assert.equal(result.phase,'rewards');
    const motion=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
    assert.equal(motion.filter(event=>event.mode==='sword-attack').length,4);
    assert.equal(motion.filter(event=>event.mode==='death').length,1);
    assert.ok(!motion.some(event=>event.mode==='turn-banner'));
    const hits=motion.filter(event=>event.mode==='hp'&&event.from===`target:${foe.id}`).map(event=>event.art[0]);
    assert.deepEqual(hits.map(hit=>hit.displayHP??hit.hp),display);
    assert.deepEqual(hits.map(hit=>hit.displayPreviousHP??hit.previous),[hp,...display.slice(0,-1)]);
    assert.deepEqual(hits.map(hit=>hit.hp),[1,0,0,0]);
    const fight=result.stats.detail.fights.at(-1);
    assert.equal(fight.damageDealt,hp);
    assert.equal(fight.overkillDamage,-display.at(-1));
  }
});

test('healing and Focus after a lethal attack are resolved and recorded',()=>{
  const state=encounterFixture('infusedursine','BGL2');
  const [foe]=state.combat.enemies;
  foe.hp=1;
  foe.tokens={};
  state.combat.enemies=[foe];
  state.party[0].hp=4;
  state.party[0].rank=cards.RV19.positions[0];
  state.combat.heroes[0].focus=2;
  const result=play(state,'RV19',{target:foe.id});
  assert.equal(result.phase,'rewards');
  assert.equal(result.party[0].hp,7);
  const motion=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
  assert.ok(motion.some(event=>event.mode==='gain'&&event.art[0].name==='focus'));
  assert.ok(!motion.some(event=>event.mode==='turn-banner'));
});

test('a defeated Moving Glacier cannot summon or start a new round',()=>{
  for (const tokens of [{bleed:1,poison:2},{}]) {
    const state=encounterFixture('movingglacier','CRL1');
    const boss=state.combat.enemies.find(actor=>actor.kind==='CR07');
    state.combat.enemies=[boss];
    boss.hp=1;
    boss.tokens=tokens;
    boss.intentions=[];
    const result=resolveChoices(dispatch(state,{type:'end'}));
    assert.equal(result.phase,'rewards');
    const motion=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
    const death=motion.find(event=>event.mode==='death'&&event.from===`target:${boss.id}`);
    assert.ok(death);
    assert.ok(!motion.some(event=>event.mode==='summon'||event.mode==='turn-banner'&&event.art[0].team==='hero'));
    if (tokens.bleed) assert.equal(death.art[0].actor.hp,-3);
  }
});

test('Multi-attacks throw separately while area attacks share a launch',()=>{
  const state=encounterFixture('thetwins','CRL3');
  const foe=state.combat.enemies[0];
  foe.hp=foe.max=30;
  const actor=state.combat.heroes[0], key=state.nextKey++;
  actor.hand=[{id:'AD17',key}]; actor.floating=2;
  state.party[0].rank=cards.AD17.positions[0];
  const played=dispatch(state,{type:'play',hero:0,key,target:foe.id,x:2});
  const swords=played.combat.motionEvents.filter(event=>event.mode==='sword-attack');
  assert.equal(swords.length,2);
  assert.ok(swords.every(event=>event.from==='hero:0'&&event.art[0].anchors[0]===`target:${foe.id}`));
  assert.deepEqual(swords.map(event=>event.art[0].attackValues[`target:${foe.id}`]),[1,1]);
  const aoe=structuredClone(state);
  aoe.party[0].rank=2;
  aoe.combat.heroes[0].hand=[{id:'SS19',key}];
  aoe.combat.heroes[0].infiniteEnergy=true;
  aoe.combat.enemies[1].slot=aoe.combat.enemies[0].slot+2;
  const blast=dispatch(aoe,{type:'play',hero:0,key,target:foe.id});
  const volley=blast.combat.motionEvents.filter(event=>event.mode==='sword-attack');
  assert.equal(volley.length,1);
  assert.ok(aoe.combat.enemies.every(enemy=>volley[0].art[0].anchors.includes(`target:${enemy.id}`)));
  const wave=structuredClone(aoe);
  wave.combat.heroes[0].hand=[{id:'LB19',key}];
  wave.party[0].rank=cards.LB19.positions[0];
  wave.combat.enemies[0].tokens={blind:1,tough:3};
  wave.combat.enemies[1].tokens={};
  const ranged=dispatch(wave,{type:'play',hero:0,key,target:combatTargets(wave,0,cards.LB19,'LB19')[0]});
  const sweep=ranged.combat.motionEvents.find(event=>event.mode==='sword-attack');
  assert.equal(sweep.art[0].attackValues[`target:${foe.id}`],6);
  assert.equal(sweep.art[0].attackValues[`target:${wave.combat.enemies[1].id}`],3);
  for(const enemy of played.combat.enemies) enemy.intentions=[];
  const next=resolveChoices(dispatch(played,{type:'end'}));
  const breath=next.combat.motionEvents.find(event=>event.mode==='dragon-breath');
  assert.equal(breath.from,'target:location');
  assert.deepEqual(breath.art[0].anchors.slice(0,3),['rank:0','rank:1','rank:2']);
  assert.ok(breath.art[0].anchors.includes(`target:${foe.id}`));
});

test('Cessario flips immediately after freeing the last Caged Spirit',()=>{
  for (const remaining of [1,2]) {
    let state=encounterFixture('cessariospiritwarden','UWL1');
    const warden=state.combat.enemies.find(foe=>foe.kind==='UW04');
    const caged=state.combat.enemies.filter(foe=>foe.kind==='UW03').sort((a,b)=>a.slot-b.slot);
    for (const spirit of caged.slice(remaining)) Object.assign(spirit,{kind:'UW03+',hp:null,max:null});
    for (const foe of state.combat.enemies) foe.intentions=[];
    const serial=state.combat.motionSerial;
    state=resolveChoices(dispatch(state,{type:'end'}));
    const flips=state.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='enemy-flip');
    const expected=[`target:${caged[0].id}`];
    if (remaining===1) expected.push(`target:${warden.id}`);
    assert.deepEqual(flips.map(event=>event.from),expected);
    assert.equal(state.combat.enemies.find(foe=>foe.id===warden.id).kind,remaining===1?'UW04+':'UW04');
  }
});

test('Unleashed Spirits are legal targets and receive on-hit tokens without taking damage',()=>{
  let state=encounterFixture('cessariospiritwarden','UWL1');
  const spirit=state.combat.enemies.find(foe=>foe.kind==='UW03'&&foe.slot===0);
  Object.assign(spirit,{kind:'UW03+',hp:null,max:null,tokens:{}});
  const actor=state.combat.heroes[0];
  actor.infiniteEnergy=true;
  const entry={id:'SH16',key:state.nextKey++};
  actor.hand.push(entry);
  assert.ok(combatTargets(state,0,cards[entry.id],entry.id).includes(spirit.id));
  const command={type:'play',hero:0,key:entry.key,target:spirit.id};
  const forecast=forecastCard(state,command).changes.find(change=>change.id==='target:'+spirit.id);
  assert.equal(forecast.damage,0);
  state=dispatch(state,command);
  const target=state.combat.enemies.find(foe=>foe.id===spirit.id);
  assert.equal(target.hp,null);
  assert.equal(target.tokens.mark,1);
  assert.equal(target.tokens.poison,1);
  assert.ok(state.visualEvents.some(event=>event.label?.includes('hit Unleashed Spirit')));
});

test('outgoing forecasts show each target’s damage range and hit odds for a shared check', () => {
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  actor.infiniteEnergy=true;
  state.party[0].rank=1;
  const card={id:'PF18',key:state.nextKey++};
  actor.hand.push(card);
  const [first,second]=state.combat.enemies;
  first.tokens={stealth:1};
  second.tokens={};
  const command={hero:0,key:card.key,target:null,x:3};
  const show=()=>forecastCard(state,command).changes.filter(change=>change.id.startsWith('target:enemy'))
    .map(({minDamage,damage,chance})=>[minDamage,damage,chance]);
  assert.deepEqual(show(),[[0,2,.5],[2,2,1]]);
  actor.tokens.blind=1;
  assert.deepEqual(show(),[[0,2,.16],[0,2,.5]]);
});

test('lethal attack previews count Strength beyond remaining HP without changing combat',()=>{
  const state=encounterFixture('thetwins','BGL2',[{id:'adept',mentor:'pathfinder',rank:0}]);
  const actor=state.combat.heroes[0], enemy=state.combat.enemies[0];
  actor.floating=3;
  actor.focus=2;
  actor.mana=1;
  enemy.hp=5;
  enemy.tokens={};
  const soulFist={id:'AD20',key:state.nextKey++};
  actor.hand.push(soulFist);
  const command={type:'play',hero:0,key:soulFist.key,target:enemy.id};
  const preview=()=>forecastCard(state,command).changes.find(change=>change.target);
  assert.equal(preview().damage,5);
  actor.tokens={strength:1};
  const lethal=preview();
  assert.equal(lethal.damage,10);
  assert.equal(lethal.healing,0);
  assert.equal(lethal.defeated,true);
  assert.equal(enemy.hp,5);
  assert.equal(actor.tokens.strength,1);
  const resolved=dispatch(state,command);
  assert.equal(resolved.combat.enemies[0].hp,0);
  assert.ok(resolved.log.some(line=>line.includes('Soul Fist for 5 damage')));

  actor.tokens.blind=1;
  enemy.tokens={stealth:1,vulnerable:1,tough:1};
  const conditional=preview();
  assert.deepEqual([conditional.minDamage,conditional.damage,conditional.chance],[0,14,.16]);

  actor.tokens={strength:1};
  enemy.tokens={};
  enemy.hp=1;
  const strike={id:'strike',key:state.nextKey++};
  actor.hand.push(strike);
  assert.equal(forecastCard(state,{...command,key:strike.key}).changes.find(change=>change.target).damage,2);
});

test('Bubble previews Push, Weak and Vulnerable while leaving the push choice in combat', () => {
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  actor.infiniteEnergy=true;
  const card={id:'TC08',key:state.nextKey++};
  actor.hand.push(card);
  const enemy=state.combat.enemies[0];
  enemy.tokens={};
  const command={type:'play',hero:0,key:card.key,target:enemy.id};
  const preview=forecastCard(state,command).changes.find(change=>change.target);
  assert.equal(preview.push,3);
  assert.deepEqual(preview.tokens,[{id:'weak',amount:1},{id:'vulnerable',amount:1}]);
  const next=dispatch(state,command);
  assert.match(next.combat.prompt.label,/^Push /);
  assert.deepEqual(next.combat.enemies[0].tokens,{});
});

test('Tsunami fills extra targets by HP priority and can include a Location after an enemy', () => {
  const state=encounterFixture('hobgoblin','BGL2');
  state.party[0].rank=2;
  const [first,second,third]=state.combat.enemies.filter(foe=>foe.kind==='BG06');
  state.combat.enemies=[first,second,third];
  [first,second,third].forEach((foe,index)=>Object.assign(foe,{slot:index,tokens:{}}));
  const location=state.combat.location;
  location.slot=0;
  const hit=(count)=>{
    const run=structuredClone(state);
    run.combat.heroes[0].hand=Array.from({length:count},()=>({id:'strike',key:run.nextKey++}));
    const result=resolveChoices(play(run,'TC17',{target:first.id}));
    return [first,second,third,location].filter(foe=>result.visualEvents.some(event=>
      event.label?.includes(' with Tsunami')&&event.anchor==='target:'+foe.id)).map(foe=>foe.id);
  };
  assert.deepEqual(hit(3),[first.id,second.id,third.id]);
  Object.assign(third,{kind:'UW03+',hp:null,max:null});
  assert.deepEqual(hit(3),[first.id,second.id,'location']);
  state.node.location='UWL1';
  location.hp=location.max=null;
  assert.deepEqual(hit(3),[first.id,second.id,third.id]);
  assert.deepEqual(hit(4),[first.id,second.id,third.id,'location']);
  location.slot=4;
  assert.deepEqual(hit(4),[first.id,second.id,third.id]);
});

test('Consecutive attack hover and play offer every full group around the chosen enemy',()=>{
  const state=encounterFixture('hobgoblin','BGL2');
  const foes=state.combat.enemies.filter(foe=>foe.kind==='BG06');
  const [first,second,third,fourth]=[...foes,{...structuredClone(foes[0]),id:'fourth-grunt'}];
  state.combat.enemies=[first,second,third,fourth];
  state.combat.enemies.forEach((foe,index)=>Object.assign(foe,{slot:index,hp:10,max:10,tokens:{}}));
  state.combat.location.slot=0;
  const card={id:'AD18',key:state.nextKey++};
  Object.assign(state.combat.heroes[0],{infiniteEnergy:true,hand:[card]});
  const command={type:'play',hero:0,key:card.key,target:second.id};
  const game=dispatch(state,command);
  const expected=[[first.id,second.id,third.id],[second.id,third.id,fourth.id],[first.id,second.id,'location'],[second.id,third.id,'location']];
  const key=ids=>ids.toSorted().join();
  const groups=game.combat.prompt.targetGroups;
  assert.deepEqual(groups.map(key).sort(),expected.map(key).sort());
  assert.deepEqual(forecastCard(state,command).targetGroups,groups);
  for (const [option,targets] of groups.entries()) {
    const resolved=dispatch(game,{type:'choose-effect',option});
    for (const foe of resolved.combat.enemies) assert.equal(foe.hp,targets.includes(foe.id)?8:10);
    assert.equal(resolved.combat.location.hp,targets.includes('location')?2:4);
  }
});

test('A lethal Light Ripple keeps its original adjacent choices after the enemies advance',()=>{
  const state=encounterFixture('hobgoblin','BGL2');
  state.party[0].rank=2;
  const [first,target,third]=state.combat.enemies.filter(foe=>foe.kind==='BG06');
  const fourth={...structuredClone(third),id:'fourth-grunt'};
  state.combat.enemies=[first,target,third,fourth];
  state.combat.enemies.forEach((foe,index)=>Object.assign(foe,{slot:index,hp:10,max:10,tokens:{}}));
  Object.assign(target,{hp:3,tokens:{mark:1}});
  state.combat.location.slot=0;
  const actor=state.combat.heroes[0];
  const card={id:'LB18',key:state.nextKey++};
  Object.assign(actor,{infiniteEnergy:true,hand:[card],tokens:{power:1}});
  const command={type:'play',hero:0,key:card.key,target:target.id};
  const allowed=[first.id,third.id,'location'].sort();
  assert.deepEqual(forecastCard(state,command).targetOptions.toSorted(),allowed);
  let run=dispatch(state,command);
  assert.deepEqual(run.combat.prompt.targetOptions.toSorted(),allowed);
  run=dispatch(run,{type:'choose-effect',option:run.combat.prompt.targetOptions.indexOf('location')});
  assert.deepEqual(run.combat.prompt.targetOptions.toSorted(),allowed);
  run=dispatch(run,{type:'choose-effect',option:run.combat.prompt.targetOptions.indexOf(third.id)});
  assert.equal(run.combat.enemies.find(foe=>foe.id===third.id).tokens.blind,1);
});

test('mandatory hand effects automatically choose the only remaining card',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const strike=actor.hand.find(entry=>entry.id==='strike')??{id:'strike',key:state.nextKey++};
  actor.hand=[strike];
  const result=play(state,'TC07');
  assert.equal(result.combat.prompt?.label,'Choose Energy to refresh');
  assert.ok(result.combat.heroes[0].discard.some(entry=>entry.key===strike.key));
});

test('a Location starts a consecutive effect with enemies in its own rank', () => {
  for (const [slots,order] of [
    [[0,1,2],['location',2,1]],
    [[0,2,3],['location',1,2]],
    [[0,1,4],['location']]
  ]) {
    const state=encounterFixture('hobgoblin','BGL2');
    const grunts=state.combat.enemies.filter(foe=>foe.kind==='BG06').slice(0,3);
    state.combat.enemies=grunts;
    grunts.forEach((foe,index)=>{foe.slot=slots[index];foe.tokens={};});
    const serial=state.combat.motionSerial;
    const result=play(state,'AD18',{target:'location'});
    const hit=result.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='hp');
    assert.deepEqual(hit.map(event=>event.from),order.map(target=>'target:'+(target==='location'?'location':grunts[target].id)));
  }
  const state=encounterFixture('thetwins','BGL2');
  const [spanning,other]=state.combat.enemies;
  spanning.slot=1;
  other.slot=4;
  spanning.tokens={};
  const result=play(state,'AD18',{target:'location'});
  assert.ok(result.combat.enemies.find(foe=>foe.id===spanning.id).hp<spanning.hp);
});

test('Hobgoblin does not grant Tough when a Grunt dies on the Enemy Turn', () => {
  const state=encounterFixture('hobgoblin','BGL2');
  const grunt=state.combat.enemies.find(foe=>foe.kind==='BG06');
  grunt.hp=1;
  grunt.tokens.bleed=1;
  state.combat.enemies.forEach(foe=>{foe.intentions=[];});
  const next=resolveChoices(dispatch(state,{type:'end'}));
  assert.ok(next.combat.enemies.find(foe=>foe.id===grunt.id).dead);
  assert.ok(!next.log.some(line=>line.includes('Hobgoblin granted Tough')));
});

test('Locations reject Poison and Bleed while accepting other tokens', () => {
  let state=encounterFixture('livingarmor','MAL1');
  state.party[0].rank=1;
  state=play(state,'CW06',{target:'location'});
  assert.equal(state.combat.location.tokens.blind,1);
  assert.equal(state.combat.location.tokens.vulnerable,1);
  assert.equal(state.combat.location.tokens.poison,undefined);
  state.party[0].rank=0;
  state=play(state,'RV18',{target:'location'});
  assert.equal(state.combat.location.tokens.bleed,undefined);
});

test('the shared Curse supply stops at 30 and is restored after combat', () => {
  let state = encounterFixture('darkphantasm','BGL2');
  assert.equal(curseCardsRemaining(state),30);
  for (const [zone,count] of [['draw',5],['hand',2],['discard',3],['played',4],['loss',15]]) {
    state.combat.heroes[0][zone].push(...Array.from({length:count},()=>({id:'curse',key:state.nextKey++})));
  }
  assert.equal(curseCardsRemaining(state),1);
  state.combat.heroes[0].hand.push({id:'corruption',key:state.nextKey++});
  assert.equal(curseCardsRemaining(state),1);
  for (let turn=0;turn<2;turn++) {
    state.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
    state.combat.heroes[0].hand = state.combat.heroes[0].hand.filter(card=>{
      if (cards[card.id].type!=='Curse') return true;
      state.combat.heroes[0].discard.push(card);
      return false;
    });
    state = resolveChoices(dispatch(state,{type:'end'}));
    assert.equal(curseCardsRemaining(state),0);
  }
  const curses = ['draw','hand','discard','played','loss'].flatMap(zone=>state.combat.heroes[0][zone]).filter(card=>card.id==='curse');
  assert.equal(curses.length,30);
  state = dispatch(state,{type:'debug',hero:0,action:'win'});
  assert.equal(curseCardsRemaining(state),30);
});

test('attack Curses go to the struck hero’s discard and respect Ward', () => {
  const initial=encounterFixture('infusedursine','UWL3',duo);
  initial.combat.enemies.forEach(foe=>{foe.intentions=[];});
  initial.combat.enemies.find(foe=>foe.kind==='CR05').intentions=[0];
  for(const actor of initial.combat.heroes) {
    actor.tokens={};
    actor.draw.push(...Array.from({length:6},()=>({id:'strike',key:initial.nextKey++})));
  }
  const finish=state=>resolveChoices(dispatch(state,{type:'end'}));
  const curseCount=cards=>cards.filter(card=>card.id==='curse').length;
  const serial=initial.combat.motionSerial;
  const result=finish(initial);
  assert.deepEqual(result.combat.heroes.map(actor=>curseCount(actor.discard)),[1,1]);
  assert.deepEqual(result.combat.heroes.map(actor=>curseCount([...actor.draw,...actor.hand])),[0,0]);
  const received=run=>run.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='curse').map(event=>event.art[0]);
  assert.deepEqual(received(result).map(({recipient,key})=>[recipient,key]),
    result.combat.heroes.map((actor,index)=>[`hero:${index}`,actor.discard.find(card=>card.id==='curse').key]));
  initial.combat.heroes[1].tokens.ward=1;
  const blocked=finish(initial);
  assert.deepEqual(blocked.combat.heroes.map(actor=>curseCount(actor.discard)),[1,0]);
  assert.deepEqual(received(blocked).map(art=>art.recipient),['hero:0']);
});

test('Ghostly Tendrils forecasts and attacks the highest HP hero after other enemies act',()=>{
  const state=encounterFixture('thetwins','UWL3',duo);
  const [first,second]=state.combat.enemies;
  state.party[0].hp=10;
  state.party[1].hp=9;
  first.intentions=[0];
  second.intentions=[];
  const threats=incomingDamage(state,{details:true});
  assert.deepEqual(threats.slice(0,2).map(rank=>rank.sources.map(source=>source.id)),[[first.id],['location']]);
  const resolved=resolveChoices(dispatch(state,{type:'end'}));
  assert.deepEqual(resolved.party.map(hero=>hero.hp),[10-enemies[first.kind].power,6]);
  assert.ok(resolved.combat.motionEvents.some(event=>event.mode==='sword-attack'&&event.from==='target:location'&&
    event.art[0].anchors.join(',')==='hero:1'));
});

test('Ghostly Tendrils previews and attacks every hero tied for the highest HP',()=>{
  const state=encounterFixture('thetwins','UWL3',trio);
  state.party[1].hp=9;
  for (const foe of state.combat.enemies) foe.intentions=[];
  const forecast=options=>incomingDamage(state,options).map(rank=>rank.damage);
  assert.deepEqual(forecast(),[3,0,3]);
  assert.deepEqual(forecast({move:{hero:0,slot:1}}),[0,3,3]);
  const resolved=resolveChoices(dispatch(state,{type:'end'}));
  assert.deepEqual(resolved.party.map(hero=>hero.hp),[7,9,7]);
  const attacks=resolved.combat.motionEvents.filter(event=>event.mode==='sword-attack'&&event.from==='target:location');
  assert.deepEqual(attacks.map(event=>event.art[0].anchors),[['hero:0','hero:2']]);
  const curseRecipients=resolved.combat.motionEvents.filter(event=>event.mode==='curse').map(event=>event.art[0].recipient);
  assert.deepEqual(curseRecipients,['hero:0','hero:2']);
  const impacts=resolved.combat.motionEvents.filter(event=>event.partyMotion?.atImpact);
  assert.deepEqual(impacts.map(event=>[event.mode,event.partyMotion.seat]),[['hp',0],['curse',0],['hp',2],['curse',2]]);
  assert.equal(new Set(impacts.map(event=>event.partyMotion.phase)).size,1);
});

test('the revised mashes match the printed lineup and use the updated enemy values',()=>{
  const cessario=encounterFixture('cessariospiritwarden','UWL1');
  assert.deepEqual(cessario.combat.enemies.map(({kind,slot})=>[kind,slot]),[
    ['UW03',0],['UW04',1],['UW03',3],['UW03',4],['UW03',5]
  ]);
  const disrupter=encounterFixture('thedisrupter','UWL1');
  assert.deepEqual(disrupter.combat.enemies.map(({kind,slot,hp})=>[kind,slot,hp]),[
    ['UW07',0,24],['UW06',2,10],['UW06',3,10]
  ]);
  assert.deepEqual(['UW07','UW07+','UW06'].map(kind=>enemies[kind].power),[4,5,3]);
  assert.equal(encounterFixture('thedisrupter','CRL2').combat.location.hp,7);
});

test('Enraged Androminus gives up Strength and gains Block when a Grunt dies',()=>{
  const state=encounterFixture('androminusthewarlord','BGL2');
  const boss=state.combat.enemies.find(foe=>foe.kind==='BG01');
  const grunt=state.combat.enemies.find(foe=>foe.kind==='BG06');
  Object.assign(boss,{kind:'BG01+',tokens:{strength:4}});
  const next=dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target:grunt.id});
  const enraged=next.combat.enemies.find(foe=>foe.id===boss.id);
  assert.deepEqual(enraged.tokens,{strength:3,block:1});
});

test('Curse effects honor explicitly printed deck placement', () => {
  for (const [encounter,location,shuffle] of [
    ['darkphantasm','BGL2',false],['fallenstar','BGL2',true],['theheartofcorruption','ZL01',true]
  ]) {
    const state=encounterFixture(encounter,location);
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    const result=resolveChoices(dispatch(state,{type:'end'}));
    const motion=result.combat.motionEvents;
    assert.ok(motion.some(event=>event.from==='curse'&&event.to==='draw:0'),encounter);
    assert.equal(motion.some(event=>event.mode==='shuffle'&&event.from==='draw:0'),shuffle,encounter);
    assert.equal(result.combat.heroes[0].discard.some(card=>card.id==='curse'),false,encounter);
  }
});

test('tactical and flip effects with no printed destination send Curses to discard', () => {
  for (const [encounter,expected] of [
    ['thedisrupter',2],['mazaraklordofthemanor',3],['cessariospiritwarden',1]
  ]) {
    const state=encounterFixture(encounter,'BGL2');
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    const hero=state.combat.heroes[0];
    hero.draw.push(...Array.from({length:6},()=>({id:'strike',key:state.nextKey++})));
    const result=resolveChoices(dispatch(state,{type:'end'}));
    const actor=result.combat.heroes[0];
    assert.equal(actor.discard.filter(card=>card.id==='curse').length,expected,encounter);
    assert.ok(![...actor.draw,...actor.hand].some(card=>card.id==='curse'),encounter);
  }
});

function play(state,id,{hero=0,target,x=3,ready=8}={}) {
  const actor=state.combat.heroes[hero];
  const entry={id,key:state.nextKey++};
  actor.hand.unshift(entry);
  while(actor.energy.length<ready)actor.energy.push({id:'basic',name:'Basic Energy',type:'basic',ready:true});
  actor.energy.forEach(source=>{source.ready=true;});
  const def=describeCard(entry);
  if(target===undefined)target=combatTargets(state,hero,def,id)[0];
  return dispatch(state,{type:'play',hero,key:entry.key,target,x});
}

test('Skull Scavenger plays without targeting an enemy', () => {
  const state=encounterFixture('thetwins','BGL2');
  state.combat.enemies.forEach(foe=>{foe.slot=4;});
  assert.equal(describeCard({id:'CW02'}).range,null);
  assert.deepEqual(combatTargets(state,0,cards.CW02,'CW02'),[null]);
  const result=play(state,'CW02',{target:null});
  assert.equal(result.combat.heroes[0].tokens.power,1);
  assert.ok(result.combat.heroes[0].played.some(card=>card.id==='CW02'));
});

test('Skull Scavenger can spend Power to draw after an enemy dies on the Hero Turn', () => {
  const state=encounterFixture('thetwins','BGL2',duo);
  const [owner]=state.combat.heroes;
  const scavenger={id:'CW02',key:state.nextKey++,ready:true};
  owner.played.push(scavenger);
  owner.tokens.power=2;
  owner.draw=[{id:'defend',key:state.nextKey++},{id:'mend',key:state.nextKey++}];
  const [first,second]=state.combat.enemies;
  for (const foe of [first,second]) { foe.hp=1; foe.tokens={}; }
  const handCount=owner.hand.length;
  const firstKill=play(state,'strike',{hero:1,target:first.id});
  assert.equal(firstKill.combat.prompt.label,'Spend 1 Power to draw 2 cards?');
  assert.equal(firstKill.combat.prompt.source,'Skull Scavenger');
  assert.equal(firstKill.combat.contexts[firstKill.combat.prompt.context].hero,0);
  assert.equal(firstKill.combat.heroes[0].tokens.power,2);
  const drawn=dispatch(firstKill,{type:'choose-effect',option:0});
  assert.equal(drawn.combat.heroes[0].tokens.power,1);
  assert.equal(drawn.combat.heroes[0].hand.length,handCount+2);
  assert.ok(drawn.combat.heroes[0].played.some(card=>card.key===scavenger.key));

  const finalKill=play(drawn,'strike',{hero:1,target:second.id});
  assert.equal(finalKill.combat.prompt.source,'Skull Scavenger');
  const skipped=dispatch(finalKill,{type:'choose-effect',option:1});
  assert.equal(skipped.phase,'rewards');
  assert.equal(skipped.combat,null);
});

test('Skull Scavenger does not trigger on the Enemy Turn', () => {
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  actor.played.push({id:'CW02',key:state.nextKey++,ready:true});
  actor.tokens.power=1;
  const [first,second]=state.combat.enemies;
  first.hp=1;
  first.tokens={poison:1};
  first.intentions=[];
  second.intentions=[];
  const result=dispatch(state,{type:'end',endPlans:{0:{reaver:null}}});
  assert.equal(result.combat.enemies.find(foe=>foe.id===first.id).dead,true);
  assert.equal(result.combat.heroes[0].tokens.power,1);
  assert.notEqual(result.combat.prompt?.source,'Skull Scavenger');
});

test('Ancient Sigil spends one Power for every hit on all its targets', () => {
  for (const power of [0,1,2]) {
    const state=encounterFixture('thetwins','BGL2');
    const hero=state.combat.heroes[0];
    state.party[0].rank=1;
    hero.tokens.power=power;
    const [first,second]=state.combat.enemies;
    first.tokens={};
    second.tokens={};
    first.intentions=[1,1];
    second.intentions=[1,0];
    const result=play(state,'CW14',{target:null});
    const [firstHit,secondHit]=result.combat.enemies;
    assert.equal(firstHit.hp,first.hp-2);
    assert.equal(secondHit.hp,second.hp-1);
    assert.equal(firstHit.tokens.weak??0,power?2:0);
    assert.equal(secondHit.tokens.weak??0,power?1:0);
    assert.equal(result.combat.heroes[0].tokens.power??0,Math.max(0,power-1));
  }
});

test('new runs are deterministic and open on a six-column draft with a generated route', () => {
  const state = createRun(solo, 242);
  assert.deepEqual(state, createRun(solo, 242));
  assert.equal(state.phase, 'rewards');
  assert.equal(state.reward.bonus, null);
  assert.deepEqual(state.reward.rows.map(row => row.length), [6, 6]);
  assert.deepEqual(state.route.map(row => row.length), [2, 3, 2, 1]);
  assert.equal(state.route.at(-1)[0].encounter, 'theheartofcorruption');
  assert.equal(state.party[0].heroic.length, 2);
  assert.deepEqual(state.party[0].deck.slice(-2).map(card=>card.id),['RVa2','RVb2']);
  assert.equal(state.main.length+state.reward.rows.flat().length,160);
  assert.equal(mainDeck.length,160);
  assert.equal(state.relicDeck.length,36);
});

test('custom seeds accept up to twelve characters and remain reusable in recaps', () => {
  for (const seed of [' ', 'Myria 🐦', '<seed>&!"', '🐦'.repeat(12), '4294967296']) {
    const state=createRun(solo,seed);
    assert.equal(state.seed,seed);
    assert.deepEqual(state,createRun(solo,seed));
    const recap=summarizeRun(state,'offline','abandoned');
    assert.equal(recap.seed,seed);
    assert.ok(validOfflineRecap(recap));
    assert.ok(!validOfflineRecap({...recap,seed:'other'}));
  }
  assert.equal(parseSeed(''),undefined);
  assert.throws(()=>parseSeed('🐦'.repeat(13)),/1 to 12/);
  assert.deepEqual(createRun(solo,'42'),createRun(solo,42));
  assert.deepEqual(createRun(solo,'00042').route,createRun(solo,42).route);
  assert.notDeepEqual(createRun(solo,'Myria').reward.rows,createRun(solo,'myria').reward.rows);
});

test('the adventure log groups turns and retains their own visual events', () => {
  const state=encounterFixture('thetwins','BGL2');
  const enemy=state.combat.enemies[0];
  const turn=play(state,'strike',{target:enemy.id});
  const next=resolveChoices(dispatch(turn,{type:'end'}));
  const sections=adventureLogSections(next.log,next.visualEvents);
  assert.deepEqual(sections.slice(0,3).map(section=>section.title),[
    'Round 2 · Hero Turn','Round 1 · Enemy Turn','Round 1 · Hero Turn'
  ]);
  assert.ok(sections[2].events.some(event=>event.label.includes('played Strike')));
  assert.ok(sections[1].events.some(event=>event.label.includes('Twin')));
  const legacy=adventureLogSections(next.log,next.visualEvents.map(({logIndex,...event})=>event));
  assert.ok(legacy[2].events.some(event=>event.label.includes('played Strike')));
});

test('one Adventure Log entry combines a card’s damage, HP change, tokens and follow-up choice', () => {
  const state=encounterFixture('thetwins','BGL2');
  const enemy=state.combat.enemies[0];
  enemy.tokens={};
  const playing=play(state,'RV18',{target:enemy.id});
  const played=resolveChoices(playing);
  const {lines,rows}=adventureLogSections(played.log,[],played.logCardAt,played.logArtAt)[0];
  const artwork=rows.find(row=>row.text.includes('Impale')).art;
  assert.equal(artwork[0].name,'Impale');
  assert.ok(artwork.some(item=>item.name.includes('Twin')));
  assert.deepEqual(adventureLogSections(['Newest','Older'])[0].lines,['Newest','Older']);
  const entries=lines.filter(line=>line.includes('Impale'));
  assert.equal(entries.length,1);
  assert.match(entries[0],/played Impale.*for 2 damage.*23 → 21 HP.*gained 1 bleed.*0 → 1.*Chose/s);
  const motion=played.combat.motionEvents.findLast(event=>event.mode==='hp');
  const {group,...damage}=motion.art[0];
  assert.ok(group);
  assert.deepEqual(damage,{previous:23,hp:21,label:'−2 HP',hit:true,amount:2});
});

test('draft picks transfer and replace within a row, then cleanup discards the temporary board', () => {
  let state = createRun(duo, 242);
  state = dispatch(state, { type: 'pick', hero: 0, row: 0, col: 0 });
  state = dispatch(state, { type: 'pick', hero: 1, row: 0, col: 0 });
  assert.deepEqual(state.reward.picks, [[null, null], [0, null]]);
  state = dispatch(state, { type: 'pick', hero: 1, row: 0, col: 4 });
  assert.deepEqual(state.reward.picks, [[null, null], [4, null]]);
  state = dispatch(state, { type: 'pick', hero: 1, row: 0, col: 4 });
  state = draft(state);
  assert.equal(state.phase, 'map');
  assert.equal(state.reward, null);
  assert.equal(state.virtueDeck.length, 12);
  assert.ok(state.party.every(hero => hero.deck.length >= 10));
  assert.throws(() => dispatch(state, { type: 'travel', id: '3-0' }), /out of reach/);
});

test('rounds resolve, rank changes use Move, and saves replay identically', () => {
  let state = draft(createRun(solo, 242));
  state = dispatch(state, { type: 'travel', id: availableNodes(state)[0].id });
  assert.equal(state.combat.round, 1);
  assert.equal(state.combat.heroes[0].hand.length, 5);
  assert.equal(state.combat.heroes[0].energy.length, 4);
  const next = { type: 'end' };
  assert.deepEqual(dispatch(state, next), dispatch(JSON.parse(JSON.stringify(state)), next));
  state.combat.heroes[0].tokens.move = 1;
  const moved = dispatch(state, { type: 'move', hero: 0, rank: 1 });
  assert.equal(moved.party[0].rank, 1);
  assert.equal(moved.combat.heroes[0].tokens.move, 0);
  assert.equal(state.party[0].rank, 0);
});

test('campfire restores the whole party and can be used once', () => {
  const state = draft(createRun(duo, 242));
  assert.throws(() => dispatch(state, { type: 'campfire' }), /all heroes are at full HP/i);
  assert.equal(state.campfire,false);
  state.party[0].hp = 3;
  const rested = dispatch(state, { type: 'campfire' });
  assert.deepEqual(rested.party.map(hero => hero.hp), [10, 10]);
  assert.throws(() => dispatch(rested, { type: 'campfire' }), /unavailable/);
});

test('the Zenith uses a saved campfire before combat and applies each hero’s difficulty',()=>{
  const state=draft(createRun([solo[0],{...duo[1],modifiers:['heroic']}],242));
  state.node=state.route[2][0];
  state.depth=state.node.depth;
  state.party[0].hp=3;
  state.party[1].hp=2;
  const travel=run=>dispatch(run,{type:'travel',id:availableNodes(run)[0].id});
  const atZenith=travel(state);
  assert.equal(atZenith.node.encounter,'theheartofcorruption');
  assert.deepEqual(atZenith.party.map(hero=>hero.hp),[10,7]);
  assert.equal(atZenith.campfire,true);
  assert.deepEqual(atZenith.combat.campfireHealing,[7,5]);
  assert.equal(atZenith.stats.detail.campfires.length,1);
  assert.match(atZenith.log.join('\n'),/Campfire before the Zenith/);

  const used=dispatch(state,{type:'campfire'});
  used.party[0].hp=4;
  const withoutRest=travel(used);
  assert.equal(withoutRest.party[0].hp,4);
  assert.equal(withoutRest.combat.campfireHealing,undefined);
  assert.equal(withoutRest.stats.detail.campfires.length,1);

  state.party.forEach(hero=>{hero.hp=10;});
  const fullParty=travel(state);
  assert.equal(fullParty.campfire,false);
  assert.equal(fullParty.combat.campfireHealing,undefined);
  assert.equal(fullParty.stats.detail.campfires.length,0);
});

test('actual Twins have two slots each, printed HP and the Planning Tent Tactical effect', () => {
  let state=encounterFixture('thetwins','BGL2');
  const [angrier,angry]=state.combat.enemies;
  assert.deepEqual([angrier.kind,angry.kind],['BG04','BG02']);
  assert.deepEqual([angrier.hp,angry.hp],[23,23]);
  assert.deepEqual([angrier.slot,angry.slot],[0,2]);
  assert.equal(angrier.tokens.tough,1);
  assert.deepEqual([angry.intentions.length,angrier.intentions.length],[2,2]);
  assert.equal(state.combat.location.hp,4);
  angry.intentions=[1,2];angrier.intentions=[1,2];
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.combat.enemies[0].tokens.keen??0,0);
  assert.equal(state.combat.enemies[1].tokens.tough,2);
  assert.equal(state.combat.enemies[1].tokens.keen,2);
});

test('Mazarak summons the Vampire Noble immediately in front of him', () => {
  const initial=encounterFixture('mazaraklordofthemanor','MAL1');
  const [first,second,mazarak]=initial.combat.enemies;
  for (const foe of initial.combat.enemies) foe.intentions=[];
  const next=resolveChoices(dispatch(initial,{type:'end'}));
  const lineup=next.combat.enemies.toSorted((a,b)=>a.slot-b.slot);
  assert.deepEqual(lineup.map(foe=>[foe.kind,foe.slot]),[
    [first.kind,0],[second.kind,1],['MA09',2],[mazarak.kind,4]
  ]);
  const shift=next.combat.motionEvents.find(event=>event.mode==='summon-shift');
  const arrival=next.combat.motionEvents.find(event=>event.mode==='summon');
  assert.deepEqual(shift.art[0].anchors,['target:'+mazarak.id]);
  assert.equal(arrival.to,'target:'+lineup[2].id);
  assert.ok(shift.id<arrival.id);
});

test('Mazarak counts himself and every other living Vampire when cursing each hero', () => {
  const state=encounterFixture('mazaraklordofthemanor','MAL1',duo);
  const [thrall,otherThrall,mazarak]=state.combat.enemies;
  state.combat.enemies=[thrall,{...otherThrall,kind:'MA02'},mazarak];
  for (const foe of state.combat.enemies) foe.intentions=[];
  state.combat.heroes.forEach(hero=>{hero.tokens.ward=0;});
  const serial=state.combat.motionSerial;
  const next=resolveChoices(dispatch(state,{type:'end'}));
  const curses=next.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='curse');
  assert.deepEqual(curses.map(event=>event.art[0].recipient),['hero:0','hero:0','hero:1','hero:1']);
});

test('the Vampire Noble summons a Bat Swarm into the defeated Vampire’s slot', () => {
  for (const kind of ['MA10','MA09','MA07']) {
    const initial=encounterFixture('mazaraklordofthemanor','MAL1');
    for (const foe of initial.combat.enemies) foe.intentions=[];
    const battle=resolveChoices(dispatch(initial,{type:'end'}));
    const vampire=battle.combat.enemies.find(foe=>foe.kind===kind);
    const revised=dispatch(battle,{type:'debug',hero:0,action:'kill-enemy',target:vampire.id});
    const death=revised.combat.motionEvents.find(event=>event.mode==='death'&&event.from==='target:'+vampire.id);
    const firstArrival=revised.combat.motionEvents.find(event=>event.id>death.id&&event.mode==='summon');
    const bat=revised.combat.enemies.find(foe=>'target:'+foe.id===firstArrival.to);
    assert.equal(bat.kind,'MA02');
    assert.equal(bat.slot,vampire.slot);
    if (kind==='MA09') {
      const flip=revised.combat.motionEvents.find(event=>event.id>death.id&&event.mode==='enemy-flip');
      assert.ok(firstArrival.id<flip.id);
    }
  }
});

test('Mazarak summons up to three new Bat Swarms in front of himself on flip even when the reserve is empty', () => {
  for (const [thrallsToClear,expected] of [[0,1],[1,2],[2,3]]) {
    const initial=encounterFixture('mazaraklordofthemanor','MAL1');
    for (const foe of initial.combat.enemies) foe.intentions=[];
    let battle=resolveChoices(dispatch(initial,{type:'end'}));
    const defeat=id=>{battle=dispatch(battle,{type:'debug',hero:0,action:'kill-enemy',target:id});};
    const thralls=battle.combat.enemies.filter(foe=>foe.kind==='MA10').slice(0,thrallsToClear);
    for (const thrall of thralls) defeat(thrall.id);
    for (const bat of battle.combat.enemies.filter(foe=>foe.kind==='MA02'&&foe.hp>0)) defeat(bat.id);
    const noble=battle.combat.enemies.find(foe=>foe.kind==='MA09');
    defeat(noble.id);
    const flip=battle.combat.motionEvents.findLast(event=>event.mode==='enemy-flip');
    const summons=battle.combat.motionEvents.filter(event=>event.id>flip.id&&event.mode==='summon');
    const mazarak=battle.combat.enemies.find(foe=>foe.kind==='MA07+');
    const bats=summons.map(event=>battle.combat.enemies.find(foe=>'target:'+foe.id===event.to));
    assert.equal(bats.length,expected);
    assert.ok(bats.every(bat=>bat.kind==='MA02'));
    assert.deepEqual(bats.map(bat=>bat.slot),Array.from({length:expected},(_,i)=>mazarak.slot-expected+i));
  }
});

test('Reinforcements spends HP only on successful summons and stops at zero', () => {
  const endTurn = state => {
    for (const foe of state.combat.enemies) foe.intentions=[];
    return resolveChoices(dispatch(state,{type:'end'}));
  };
  let state = encounterFixture('thetwins','BGL3');
  assert.equal(state.combat.location.hp,3);
  assert.ok(combatTargets(state,0,cards.TC08,'TC08').includes('location'));
  state = dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target:state.combat.enemies[0].id});
  const grunts = state => state.combat.enemies.filter(foe=>foe.kind==='BG06');
  for (let count=1;count<=3;count++) {
    state = endTurn(state);
    assert.equal(state.combat.location.hp,3-count);
    assert.equal(grunts(state).length,count);
    const last = grunts(state).at(-1);
    assert.equal(last.hp,3);
    assert.equal(last.slot,count+1);
    assert.equal(state.combat.motionEvents.findLast(event=>event.mode==='summon').to,'target:'+last.id);
  }
  state = endTurn(state);
  assert.equal(grunts(state).length,3);
  assert.ok(!combatTargets(state,0,cards.TC08,'TC08').includes('location'));

  const full = encounterFixture('hobgoblin','BGL3');
  full.combat.location.hp=full.combat.location.max=null;
  const after = endTurn(full);
  assert.equal(after.combat.location.hp,3);
  assert.equal(after.combat.location.max,3);
  assert.equal(grunts(after).length,grunts(full).length);
});

test('updated Baleful Spirit faces pay 5 HP once when at least one Mist Walker is summoned', () => {
  for (const [kind, hp, requested] of [['UW01',35,1],['UW01+',45,2]]) {
    for (const slotsFree of [0,1,2]) {
      let state = encounterFixture('balefulspirit','UWL1');
      if (kind==='UW01+') {
        state = dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target:state.combat.enemies[2].id});
        state = dispatch(state,{type:'debug',hero:0,action:'spawn',kind,slot:2});
      }
      for (let slot=4;slot<6-slotsFree;slot++) {
        state = dispatch(state,{type:'debug',hero:0,action:'spawn',kind:'UW05',slot});
      }
      const spirit = state.combat.enemies.find(foe=>foe.kind===kind);
      assert.equal(spirit.hp,hp);
      for (const foe of state.combat.enemies) foe.intentions=[];
      const capacity = Math.min(slotsFree,requested);
      const before = state.combat.enemies.length;
      state = resolveChoices(dispatch(state,{type:'end'}));
      assert.equal(state.combat.enemies.length,before+capacity);
      assert.equal(state.combat.enemies.find(foe=>foe.id===spirit.id).hp,hp-(capacity?5:0));
    }
  }
  assert.equal(enemies['MA05+'].power,3);
  assert.equal(enemies.UW05.power,4);
});

test('status deaths and a later summon record the Spirit moving through each slot', () => {
  const run=encounterFixture('balefulspirit','UWL1');
  const spirit=run.combat.enemies.find(foe=>foe.kind==='UW01');
  for (const foe of run.combat.enemies) {
    foe.intentions=[];
    if (foe!==spirit) Object.assign(foe,{hp:1,tokens:{poison:1}});
  }
  const result=resolveChoices(dispatch(run,{type:'end'}));
  const motion=result.combat.motionEvents.filter(event=>event.id>run.combat.motionSerial);
  const anchor='target:'+spirit.id;
  const moves=motion.flatMap(event=>(event.art[0]?.moves??[]).filter(move=>move.anchor===anchor).map(move=>[event.mode,move.old,move.slot]));
  assert.deepEqual(moves,[['death-advance',2,1],['death-advance',1,0],['summon-shift',0,1]]);
  const summoned=motion.find(event=>event.mode==='summon');
  assert.equal(summoned.art[0].slot,0);
  assert.ok(motion.find(event=>event.mode==='summon-shift').id<summoned.id);
});

test('repeatable enemy tacticals summon into available slots with an empty reserve', () => {
  for (const [encounter,kind,spawn,count] of [
    ['balefulspirit','UW01','UW05',1],
    ['balefulspirit','UW01+','UW05',2],
    ['androminusthewarlord','BG01','BG06',2],
    ['mazaraklordofthemanor','MA07','MA09',1],
    ['fallenstar','CR02','CR01',1],
    ['movingglacier','CR07','CR04',2],
    ['movingglacier','CR07+','CR04',2],
    ['theheartofcorruption','Z18','Z01',2]
  ]) {
    let run=encounterFixture(encounter,'BGL2');
    const source=run.combat.enemies.find(foe=>foe.kind===kind.replace('+',''));
    const keys=new Set();
    run.combat.summons=[];
    for (let round=0;round<4;round++) {
      run.combat.enemies.forEach(foe=>{
        if (foe.id===source.id) Object.assign(foe,{kind,hp:100,max:120,intentions:[],tokens:{power:1}});
        else Object.assign(foe,{dead:true,hp:0,intentions:[]});
      });
      run=resolveChoices(dispatch(run,{type:'end'}));
      const summoned=run.combat.enemies.filter(foe=>!foe.dead&&foe.kind===spawn);
      assert.equal(summoned.length,count,kind);
      assert.deepEqual(run.combat.summons,[]);
      for (const foe of summoned) {
        assert.ok(!keys.has(foe.id),kind);
        keys.add(foe.id);
      }
    }
  }
});

test('Rummage deals all three cards before discarding the Aggressive cards drawn', () => {
  const run=encounterFixture('balefulspirit','UWL1');
  const actor=run.combat.heroes[0];
  const entries=['strike','defend','strike'].map(id=>({id,key:run.nextKey++}));
  actor.draw=entries.slice().reverse();
  const result=play(run,'PF07');
  const motion=result.combat.motionEvents.filter(event=>event.id>run.combat.motionSerial);
  const deals=motion.filter(event=>event.mode==='deal');
  const discard=motion.find(event=>event.mode==='hand-to-pile');
  assert.deepEqual(deals.map(event=>event.to),entries.map(entry=>'hand:0:'+entry.key));
  assert.ok(discard.id>deals.at(-1).id);
  assert.deepEqual(discard.art.map(card=>card.key),[entries[0].key,entries[2].key]);
  assert.ok(result.combat.heroes[0].hand.some(entry=>entry.key===entries[1].key));
});

test('both Hobgoblin faces grant Tough to all surviving enemies for each Grunt death', () => {
  for (const kind of ['BG07','BG07+']) {
    let state = encounterFixture('hobgoblin','BGL2');
    const kill = target => dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target});
    if (kind==='BG07+') {
      state = kill(state.combat.enemies.find(foe=>foe.kind==='BG07').id);
      state = dispatch(state,{type:'debug',hero:0,action:'spawn',kind,slot:4});
    }
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    state = resolveChoices(dispatch(state,{type:'end'}));
    const living = () => state.combat.enemies.filter(foe=>!foe.dead);
    assert.ok(living().every(foe=>!foe.tokens.block));
    const initialTough = new Map(living().map(foe=>[foe.id,foe.tokens.tough??0]));
    for (let deaths=1;deaths<=2;deaths++) {
      const grunt = living().find(foe=>foe.kind==='BG06');
      state = kill(grunt.id);
      assert.ok(living().every(foe=>foe.tokens.tough===initialTough.get(foe.id)+deaths));
      assert.equal(state.combat.enemies.find(foe=>foe.id===grunt.id).tokens.tough??0,initialTough.get(grunt.id)+deaths-1);
    }
    state = kill(living().find(foe=>foe.kind===kind).id);
    const remainingGrunt = living()[0];
    const tough = remainingGrunt.tokens.tough;
    state = kill(living()[1].id);
    assert.equal(living()[0].tokens.tough,tough);
  }
});

test('Improve records both printed forms for Event History', () => {
  let state = createRun(solo, 12);
  state.reward.locked = true;
  state.reward.tasks[0] = ['Improve'];
  const upgrade = state.party[0].deck.find(entry => cards[entry.id].next);
  const next = cards[upgrade.id].next;
  const expected = [cards[upgrade.id].face, cards[next].face].map(faceURL);
  delete state.visualEvents;
  delete state.visualSerial;
  state = dispatch(state, {type:'resolve-reward',hero:0,task:0,option:'c-'+upgrade.key});
  const event = state.visualEvents.at(-1);
  assert.equal(event.kind,'transform');
  assert.deepEqual(event.art.map(card=>card.image),expected);
  assert.equal(state.party[0].deck.find(entry=>entry.key===upgrade.key).id,next);
});

test('Flare of Colors kills the weakest Color and flips back on its Tactical phase', () => {
  let state=encounterFixture('fallenstar','BGL2');
  const star=state.combat.enemies.find(foe=>foe.kind==='CR02');
  const finish=state=>{
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    return resolveChoices(dispatch(state,{type:'end'}));
  };
  state=finish(state);
  const flare=state.combat.enemies.find(foe=>foe.id===star.id);
  assert.equal(flare.kind,'CR02+');
  const colors=state.combat.enemies.filter(foe=>foe.kind==='CR01' && foe.hp>0);
  assert.ok(colors.length>=2);
  colors[1].hp=2;
  flare.hp=37;
  const result=finish(state);
  const returned=result.combat.enemies.find(foe=>foe.id===star.id);
  assert.equal(returned.kind,'CR02');
  assert.equal(returned.hp,37);
  assert.equal(returned.tokens.strength,1);
  assert.ok(!result.combat.enemies.some(foe=>foe.id===colors[1].id && foe.hp>0));
  assert.ok(result.combat.enemies.some(foe=>foe.id===colors[0].id && foe.hp>0));
  const flip=result.visualEvents.findLast(event=>event.kind==='transform');
  assert.equal(flip.label,'Flare of Colors flipped to Fallen Star');

  const noColors=structuredClone(state);
  noColors.combat.enemies=noColors.combat.enemies.filter(foe=>foe.kind!=='CR01');
  const withoutColors=finish(noColors).combat.enemies.find(foe=>foe.id===star.id);
  assert.equal(withoutColors.kind,'CR02');
  assert.equal(withoutColors.hp,37);
  assert.equal(withoutColors.tokens.strength,undefined);
});

test('a Color still spends its Intention before Flare of Colors defeats it',()=>{
  const state=encounterFixture('fallenstar','BGL2');
  const star=state.combat.enemies.find(foe=>foe.kind==='CR02');
  const color=state.combat.enemies.find(foe=>foe.kind==='CR01');
  star.kind='CR02+';
  for (const actor of state.combat.enemies) actor.intentions=[];
  color.hp=2;
  color.tokens={blind:1};
  color.intentions=[state.party[0].rank];
  state.main=[{id:'strike',hit:'Miss'}];
  const result=resolveChoices(dispatch(state,{type:'end'}));
  const events=result.combat.motionEvents.filter(event=>event.id>state.combat.motionSerial);
  const attack=events.findIndex(event=>event.mode==='attack'&&event.from===`intention:${color.id}:0`);
  const hit=events.findIndex(event=>event.mode==='hp'&&event.from===`target:${color.id}`);
  const death=events.findIndex(event=>event.mode==='death'&&event.from===`target:${color.id}`);
  assert.ok(attack>=0&&attack<hit&&hit<death);
  assert.deepEqual(events[attack].art[0].missedTargets,['hero:0']);
});

const trio = [{id:'shifter',rank:0}, {id:'tidecaller',rank:1}, {id:'adept',rank:2}];
function exhaustionFixture(hp=0, attacks=1) {
  const state=encounterFixture('thetwins','BGL2',trio);
  state.party[0].hp=hp;
  state.combat.enemies.forEach((foe,index)=>{
    foe.intentions=index?[]:Array(attacks).fill(state.party[0].rank);
    foe.tokens={};
  });
  state.combat.heroes.forEach(actor=>{actor.tokens={};});
  state.combat.heroes[0].energyDeck=[];
  return state;
}

test('a positive hit on an already exhausted hero makes each hero lose one in-play Energy before the next attack', () => {
  const state=exhaustionFixture(0,2);
  const oldEnergy=state.combat.heroes.map(actor=>actor.energy.map(source=>source.key));
  // Spent Energy is still in play and remains a legal loss choice.
  state.combat.heroes[0].energy[0].ready=false;
  let pending=dispatch(state,{type:'end'});
  assert.equal(pending.combat.round,1);
  assert.equal(pending.combat.enemyTurn,true);
  assert.equal(pending.combat.prompt.label,'Choose an Energy card to lose');
  assert.equal(pending.combat.contexts[pending.combat.prompt.context].hero,0);
  assert.equal(pending.combat.prompt.choices.length,oldEnergy[0].length);
  const motion=pending.combat.motionEvents.filter(event=>event.id>state.combat.motionSerial);
  const strikes=motion.filter(event=>event.mode==='attack');
  const impacts=motion.filter(event=>event.mode==='hp'&&event.from==='hero:0');
  assert.equal(strikes.length,1);
  assert.equal(impacts.length,1);
  assert.ok(strikes[0].id<impacts[0].id);
  assert.ok(impacts[0].art[0].amount>0);
  assert.equal(impacts[0].art[0].hp,-3);
  const choice={type:'choose-effect',option:0};
  assert.deepEqual(dispatch(pending,choice),dispatch(JSON.parse(JSON.stringify(pending)),choice));
  pending=dispatch(pending,choice);
  for(const hero of [1,2,0,1,2]){
    assert.equal(pending.combat.contexts[pending.combat.prompt.context].hero,hero);
    pending=dispatch(pending,choice);
  }
  assert.equal(pending.combat.round,2);
  assert.equal(pending.combat.enemyTurn,undefined);
  for(const [seat,actor] of pending.combat.heroes.entries()){
    assert.deepEqual(actor.energyLoss.map(source=>source.key),oldEnergy[seat].slice(0,2));
    assert.ok(oldEnergy[seat].slice(0,2).every(key=>!actor.energy.some(source=>source.key===key)));
  }
  assert.equal(pending.party[0].hp,-6);
  assert.deepEqual(pending.party.slice(1).map(hero=>hero.hp),[10,10]);
});

test('online exhaustion waits for every choice and groups each hit’s Energy loss', () => {
  const state=exhaustionFixture(0,2);
  state.concurrentChoices=true;
  const oldEnergy=state.combat.heroes.map(actor=>actor.energy.map(source=>source.key));
  const pending=dispatch(state,{type:'end'});
  assert.deepEqual(pending.combat.prompt.partyEnergyLoss,[null,null,null]);
  const submitted=dispatch(pending,{type:'choose-effect',hero:2,option:1});
  assert.deepEqual(submitted.combat.prompt.partyEnergyLoss,[null,null,1]);
  assert.deepEqual(submitted.combat.heroes.map(actor=>actor.energy.map(source=>source.key)),oldEnergy);
  assert.throws(()=>dispatch(submitted,{type:'choose-effect',hero:2,option:0}),/available Energy/);
  const resumed=JSON.parse(JSON.stringify(submitted));
  const waiting=dispatch(resumed,{type:'choose-effect',hero:0,option:0});
  const second=dispatch(waiting,{type:'choose-effect',hero:1,option:0});
  const losses=second.combat.motionEvents.filter(event=>event.partyMotion?.phase.startsWith('party-energy-loss:'));
  assert.deepEqual(losses.map(event=>event.partyMotion.seat),[0,1,2]);
  assert.equal(new Set(losses.map(event=>event.partyMotion.phase)).size,1);
  assert.ok(losses.at(-1).id<second.combat.motionEvents.filter(event=>event.mode==='attack').at(-1).id);
  assert.deepEqual(second.combat.heroes.map(actor=>actor.energyLoss.map(source=>source.key)),
    [[oldEnergy[0][0]],[oldEnergy[1][0]],[oldEnergy[2][1]]]);
  assert.notEqual(second.combat.prompt.context,pending.combat.prompt.context);
});

test('online exhaustion applies all Energy losses before defeat from a last card', () => {
  const state=exhaustionFixture(0,2);
  state.concurrentChoices=true;
  state.combat.heroes[1].energy.splice(1);
  const pending=dispatch(state,{type:'end'});
  assert.deepEqual(pending.combat.prompt.partyEnergyLoss,[null,0,null]);
  const waiting=dispatch(pending,{type:'choose-effect',hero:2,option:0});
  assert.equal(waiting.phase,'combat');
  const result=dispatch(waiting,{type:'choose-effect',hero:0,option:0});
  assert.equal(result.phase,'defeat');
  const losses=result.lastCombatMotion.filter(event=>event.partyMotion?.phase.startsWith('party-energy-loss:'));
  assert.deepEqual(losses.map(event=>event.partyMotion.seat),[0,1,2]);
  assert.equal(result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial&&event.mode==='attack').length,1);
});

test('the exhausting hit, a zero-damage hit, and a missed hit do not remove Energy', () => {
  for (const scenario of ['first exhaustion','blocked','missed']) {
    const state=exhaustionFixture(scenario==='first exhaustion'?1:0);
    if (scenario==='blocked') state.combat.heroes[0].tokens={tough:99};
    if (scenario==='missed') {
      state.combat.enemies[0].tokens.blind=1;
      state.main.push({...state.main.at(-1),hit:'Miss'});
    }
    const result=dispatch(state,{type:'end'});
    assert.equal(result.combat.round,2,scenario);
    assert.ok(result.combat.heroes.every(actor=>!actor.energyLoss?.length),scenario);
    assert.equal(result.party[0].hp,scenario==='first exhaustion'?-2:0,scenario);
  }
});

test('losing a last in-play Energy ends the turn sequence before the next hero loses Energy', () => {
  const state=exhaustionFixture(0,2);
  const soloEnergy=state.combat.heroes[1].energy[0];
  state.combat.heroes[1].energy=[soloEnergy];
  const pending=dispatch(state,{type:'end'});
  assert.equal(pending.combat.contexts[pending.combat.prompt.context].hero,0);
  const result=dispatch(JSON.parse(JSON.stringify(pending)),{type:'choose-effect',option:0});
  assert.equal(result.phase,'defeat');
  assert.deepEqual(result.party.map(hero=>hero.hp),[-3,10,10]);
  assert.equal(result.stats.detail.fights.at(-1).rounds,1);
  assert.equal(result.defeatReason,'A hero has lost their last Energy');
  const motion=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
  const losses=motion.filter(event=>event.mode==='move'&&event.from?.startsWith('energy:'));
  assert.deepEqual(losses.map(event=>event.from.split(':')[1]),['0','1']);
  assert.equal(losses.at(-1).from,`energy:1:${soloEnergy.key}`);
  assert.equal(motion.at(-1),losses.at(-1));
  assert.equal(motion.filter(event=>event.mode==='attack').length,1);
  assert.equal(motion.filter(event=>event.mode==='return-intention').length,1);
});

test('a saved Energy-loss choice stops if another hero has already lost their last Energy', () => {
  const pending=dispatch(exhaustionFixture(0,2),{type:'end'});
  const spent=pending.combat.heroes[1];
  spent.energyLoss=spent.energy.splice(0);
  const resumed=JSON.parse(JSON.stringify(pending));
  const result=dispatch(resumed,{type:'choose-effect',option:0});
  assert.equal(result.phase,'defeat');
  assert.equal(result.defeatReason,'A hero has lost their last Energy');
  assert.equal(result.lastCombatMotion.at(-1).id,resumed.combat.motionSerial);
});

test('exhausting the last hero stops the enemy turn at the lethal hit', () => {
  const state=exhaustionFixture(1,2);
  state.party.slice(1).forEach(hero=>{hero.hp=0;});
  state.combat.heroes[0].energyDeck=['basic'];
  const result=dispatch(state,{type:'end'});
  assert.equal(result.phase,'defeat');
  assert.equal(result.defeatReason,'All heroes exhausted');
  assert.deepEqual(result.party.map(hero=>hero.hp),[-2,0,0]);
  const motion=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
  assert.equal(motion.filter(event=>event.mode==='attack').length,1);
  assert.equal(motion.at(-1).mode,'hp');
  assert.equal(motion.at(-1).art[0].hp,-2);
});

test('seeded Intention deals leave no extra copies and reshuffle the full deck', () => {
  const signature=state=>{
    const battle=state.combat;
    const dealt=battle.enemies.flatMap(foe=>foe.intentions).concat(battle.location.intentions);
    const all=[...dealt,...battle.intentionDeck];
    assert.equal(battle.location.intentions.length,0);
    assert.equal(all.length,9);
    assert.deepEqual(all.slice().sort(),[0,0,0,1,1,1,2,2,2]);
    return all.join(',');
  };
  const simulate=seed=>{
    let state=draft(createRun(trio,seed));
    const node=state.route[0][0];
    node.encounter='thetwins';node.location='UWL3';
    state=dispatch(state,{type:'travel',id:node.id});
    const first=signature(state);
    state.combat.heroes.forEach(actor=>{actor.tokens.tough=99;});
    state=resolveChoices(dispatch(state,{type:'end'}));
    assert.equal(state.combat.round,2);
    return [first,signature(state)];
  };
  const samples=Array.from({length:12},(_,i)=>simulate(241+i));
  assert.deepEqual(simulate(242),samples[1]);
  assert.ok(new Set(samples.map(([first])=>first)).size>5);
  assert.ok(samples.some(([first,second])=>first!==second));
});

test('the Heart summons all four Corrupted Heroes in seeded random order immediately on flipping', () => {
  let state=encounterFixture('theheartofcorruption','ZL01');
  const heart=state.combat.enemies[0];
  state.party[0].hp=30;
  heart.tokens.keen=6;
  heart.intentions=[state.party[0].rank,state.party[0].rank];
  const before=structuredClone(state);
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.combat.enemies[0].kind,'Z18+');
  assert.equal(state.combat.enemies[0].hp,99);
  const instances=state.stats.detail.fights.at(-1).enemyInstances;
  assert.deepEqual(instances[heart.id],{kind:'Z18',hpLost:0,bySeat:{}});
  assert.equal(Object.keys(instances).length,5);
  assert.ok(state.combat.enemies.slice(1).every(foe=>instances[foe.id]?.hpLost===0));
  const flip = state.visualEvents.find(event=>event.kind==='transform' && event.label.includes('flipped'));
  assert.deepEqual(flip.art.map(card=>card.image),[enemies.Z18.face,enemies['Z18+'].face].map(faceURL));
  const lineup=run=>run.combat.enemies.filter(foe=>foe.kind!=='Z18+').sort((a,b)=>a.slot-b.slot).map(foe=>foe.kind);
  assert.deepEqual([...lineup(state)].sort(),['Z06','Z08','Z09','Z14']);
  const motions=state.combat.motionEvents;
  const flipped=motions.find(event=>event.mode==='enemy-flip');
  const strikes=motions.filter(event=>event.mode==='attack'&&event.from.startsWith(`intention:${heart.id}:`));
  assert.deepEqual(strikes.map(event=>event.art[0].anchors),[['hero:0'],['hero:0']]);
  assert.ok(strikes.every(event=>event.id<flipped.id));
  assert.equal(state.party[0].hp,14);
  const shifted=motions.find(event=>event.mode==='summon-shift');
  assert.ok(flipped.id<shifted.id&&shifted.id<motions.find(event=>event.mode==='summon').id);
  assert.deepEqual(shifted.art[0].anchors,[`target:${heart.id}`]);
  const simulate=random=>lineup(resolveChoices(dispatch({...structuredClone(before),random},{type:'end'})));
  assert.deepEqual(simulate(before.random),lineup(state));
  assert.ok(new Set([before.random,123,242,477,896].map(random=>simulate(random).join(','))).size>1);
  state.combat.enemies[0].intentions=[];
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.deepEqual(state.combat.enemies.slice(1).map(foe=>foe.kind).sort(),['Z06','Z08','Z09','Z14']);
});

test('the Heart can resummon defeated Corrupted Heroes from an older save without duplicating survivors',()=>{
  let state=encounterFixture('theheartofcorruption','ZL01');
  state.party[0].infiniteHealth=true;
  state.combat.enemies[0].tokens.keen=6;
  const endTurn=()=>{
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    state=resolveChoices(dispatch(state,{type:'end'}));
  };
  const living=()=>state.combat.enemies.filter(foe=>!foe.dead&&foe.hp>0&&foe.kind!=='Z18+');
  const kind='Z09';
  const kill=target=>{state=dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target},{allowDebug:true});};
  endTurn();
  state.combat.summons=state.combat.summons.filter(id=>!['Z06','Z08','Z09','Z14'].includes(id));
  const survivors=living().filter(foe=>foe.kind!==kind).map(foe=>foe.id).sort();
  for (let cycle=0;cycle<3;cycle++) {
    const earlier=living().find(foe=>foe.kind===kind);
    kill(earlier.id);
    assert.equal(living().length,3);
    state=JSON.parse(JSON.stringify(state));
    endTurn();
    const summoned=living().find(foe=>foe.kind===kind);
    assert.notEqual(summoned.id,earlier.id);
    assert.equal(summoned.hp,enemies[kind].hp);
    assert.deepEqual(living().map(foe=>foe.kind).sort(),['Z06','Z08','Z09','Z14']);
    assert.deepEqual(living().filter(foe=>foe.kind!==kind).map(foe=>foe.id).sort(),survivors);
  }
  kill(state.combat.enemies.find(foe=>foe.kind==='Z18+').id);
  kill(living().find(foe=>foe.kind===kind).id);
  endTurn();
  assert.equal(living().length,3);
  assert.ok(living().every(foe=>foe.kind!==kind));
});

test('card choices stay pending across a serialized save and consume the actual card path', () => {
  let state=encounterFixture('hobgoblin','BGL2');
  state=play(state,'dash');
  assert.match(state.combat.prompt.label,/tracker/i);
  assert.throws(()=>dispatch(state,{type:'end'}),/current card choice/);
  const action={type:'choose-effect',option:1};
  assert.deepEqual(dispatch(state,action),dispatch(JSON.parse(JSON.stringify(state)),action));
  state=dispatch(state,action);
  assert.equal(state.combat.heroes[0].tokens.move,1);
  assert.equal(state.combat.heroes[0].mana,1);
});

test('all published ability definitions have effect programs and can enter resolution', () => {
  const fixture=encounterFixture('hobgoblin','BGL2',duo);
  for (const [id, definition] of Object.entries(cards)) {
    if(id==='curse'||id==='corruption')continue;
    const state=structuredClone(fixture);
    assert.ok(Array.isArray(definition.effects),id);
    state.party[0].rank=definition.positions[0];
    const actor=state.combat.heroes[0];
    actor.focus=10;actor.mana=10;
    actor.tokens={power:3,block:1,focus:0,stealth:1};
    actor.discard.push({id:'strike',key:state.nextKey++},{id:'defend',key:state.nextKey++});
    actor.loss.push({id:'strike',key:state.nextKey++});
    state.combat.enemies[0].tokens={mark:3,weak:1,poison:1,vulnerable:1};
    for(const enemy of state.combat.enemies)enemy.intentions=[state.party[0].rank];
    let played;
    assert.doesNotThrow(()=>{played=resolveChoices(play(state,id));},id+' '+definition.name);
    if(played.phase==='combat'&&abilitiesOnActivate[id]){
      const inPlay=played.combat.heroes[0].played.find(entry=>entry.id===id);
      if(inPlay?.ready)assert.doesNotThrow(()=>resolveChoices(dispatch(played,{type:'enhancement',hero:0,key:inPlay.key})),id+' Activate');
    }
  }
});

test('all mashes load unscaled stats and resolve enemy tactics', () => {
  const namedLocations={battlegrounds:'BGL2',manor:'MAL1',underworld:'UWL1',crater:'CRL2',zenith:'ZL01'};
  for(const [id,mash] of Object.entries(encounters)){
    let state=encounterFixture(id,namedLocations[mash.region]);
    assert.deepEqual(state.combat.enemies.map(foe=>foe.hp),mash.foes.map(kind=>enemies[kind].hp));
    for(const foe of state.combat.enemies)foe.intentions=[];
    assert.doesNotThrow(()=>{state=resolveChoices(dispatch(state,{type:'end'}));},id);
    assert.equal(state.phase,'combat',id);
    assert.equal(state.combat.round,2,id);
  }
});

test('Defeat and Zenith victory resolve through the normal combat entry points', () => {
  let state=encounterFixture('hobgoblin','BGL2');
  for(let round=0;round<35&&state.phase==='combat';round++)state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.phase,'defeat');
  assert.equal(state.combat,null);
  state=encounterFixture('theheartofcorruption','ZL01');
  state.combat.enemies[0].hp=1;
  state=play(state,'strike',{target:state.combat.enemies[0].id});
  assert.equal(state.phase,'victory');
  assert.equal(state.combat,null);
  assert.equal(state.reward,null);
});

test('simultaneous party exhaustion loses even when that attack kills the last enemies',()=>{
  const party=[{id:'reaver',rank:0},{id:'crow',rank:1},{id:'tidecaller',rank:2}];
  const state=encounterFixture('thetwins','CRL3',party);
  state.party.forEach(hero=>{hero.hp=1;});
  state.combat.heroes.forEach(actor=>{actor.tokens={};actor.hand=[];});
  state.combat.enemies.forEach(foe=>{foe.hp=1;foe.tokens={};foe.intentions=[];});
  const result=dispatch(state,{type:'end'});
  assert.equal(result.phase,'defeat');
  assert.deepEqual(result.party.map(hero=>hero.hp),[0,0,0]);
  assert.equal(result.combat,null);
  assert.equal(result.reward,null);
  assert.deepEqual(result.history,state.history);
});

test('the Relic deck has all 18 playable card definitions', () => {
  assert.equal(Object.keys(relics).length,18);
  for(const relic of Object.values(relics)) {
    assert.ok(relic.played||relic.activate||relic.refreshed,relic.name);
    if (relic===relics.R007) assert.equal(relic.file,'public/assets/face/241.webp');
    else assert.match(relic.file,/LOM Cards 2027 12-02-2026\//);
    assert.ok(Number.isInteger(relic.face));
  }
});

test('all 18 Relics can be activated using the latest rules', () => {
  const fixture=encounterFixture('hobgoblin','BGL2');
  fixture.combat.heroes[0].hand.push({id:'curse',key:fixture.nextKey++});
  for(const [id,relic] of Object.entries(relics)){
    let state=structuredClone(fixture);
    const actor=state.combat.heroes[0];
    actor.tokens.power=3;actor.focus=4;actor.mana=4;
    const index=actor.energy.length;
    actor.energy.push({id,name:relic.name,type:'relic',ready:true});
    state=resolveChoices(dispatch(state,{type:'activate',hero:0,index}),()=>0);
    assert.equal(state.combat.heroes[0].energy[index].ready,false,id);
    assert.equal(state.combat.heroes[0].floating,1,id);
  }
});

test('Curse and Corruption cost one Energy and can be lost from play', () => {
  for(const id of ['curse','corruption']){
    let state=encounterFixture('hobgoblin','BGL2');
    state=play(state,id);
    assert.equal(state.combat.heroes[0].loss.at(-1).id,id);
    assert.equal(state.combat.heroes[0].energy[0].ready,false);
  }
});

test('Legendary starts with three Basic Energy and plays one on the first turn', () => {
  const setup=[{...solo[0],modifiers:['legendary','corrupted','heroic']}];
  let state=createRun(setup,242);
  assert.deepEqual(state.party[0].energy,['basic','basic','basic']);
  assert.equal(state.party[0].deck.at(-1).id,'corruption');
  state=draft(state);
  state.party[0].hp=2;
  state=dispatch(state,{type:'campfire'});
  assert.equal(state.party[0].hp,7);
  state=dispatch(createRun(setup,242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'hobgoblin',location:'BGL2'},{allowDebug:true});
  assert.equal(state.combat.heroes[0].energy.length,3);
  assert.equal(state.combat.heroes[0].energy.filter(card=>card.id==='basic').length,1);
  assert.deepEqual(state.combat.heroes[0].energyDeck,['basic','basic']);
});

test('Legendary heroes below zero HP refresh, lose one Energy instead of playing one, then draw five', () => {
  const setup=[
    {id:'spellslinger',mentor:'adept',modifiers:['legendary']},
    {id:'pathfinder',mentor:'shifter'}
  ];
  const state=encounterFixture('hobgoblin','BGL2',setup);
  state.party[0].hp=-2;
  state.combat.enemies.forEach(foe=>{foe.intentions=[];});
  const actor=state.combat.heroes[0];
  actor.energy.forEach(source=>{source.ready=false;});
  const enhancement={id:'SS03',key:state.nextKey++,ready:false};
  actor.played.push(enhancement);
  const energyDeck=[...actor.energyDeck];
  const lostKey=actor.energy[2].key;

  const pending=dispatch(state,{type:'end'});
  const refreshed=pending.combat.heroes[0];
  assert.equal(pending.combat.round,2);
  assert.equal(pending.combat.prompt?.label,'Choose an Energy card to lose');
  assert.ok(refreshed.energy.every(source=>source.ready));
  assert.equal(refreshed.played.find(card=>card.key===enhancement.key).ready,true);
  assert.deepEqual(refreshed.energyDeck,energyDeck);
  assert.equal(refreshed.hand.length,0);

  const resolved=dispatch(pending,{type:'choose-effect',option:2});
  const next=resolved.combat.heroes[0];
  assert.equal(next.energy.length,refreshed.energy.length-1);
  assert.ok(next.energy.every(source=>source.key!==lostKey&&source.ready));
  assert.deepEqual(next.energyDeck,energyDeck);
  assert.equal(next.hand.length,5);
  const fight=resolved.stats.detail.fights.at(-1);
  assert.equal(fight.cardsLostInRed,0);
  assert.equal(fight.actionTotals['Lose Energy'],undefined);
  assert.equal(fight.party[0].actionTotals['Lose Energy'],undefined);
});

test('a generated route reaches the Zenith through opening and post-combat Rewards', () => {
  let state=createRun(solo,242);
  for(let depth=0;depth<4;depth++){
    state=draft(state);
    const node=availableNodes(state)[0];
    state=dispatch(state,{type:'travel',id:node.id});
    // Damage fixture isolates run transitions from winning the encounter.
    for(const foe of state.combat.enemies)if(foe.hp!==null){foe.hp=1;foe.tokens={};}
    state.combat.location.hp=0;
    for(let count=0;state.phase==='combat'&&count<6;count++){
      const foe=state.combat.enemies.find(enemy=>enemy.hp===1&&!enemies[enemy.kind].grey);
      assert.ok(foe);
      state=resolveChoices(play(state,'RVa3',{target:foe.id}));
    }
    assert.equal(state.phase,depth<3?'rewards':'victory',node.encounter+' · '+state.log.slice(0,8).join(' · '));
  }
  assert.equal(state.history.length,4);
});

test('the second combat starts every Elite on its + face with printed HP and innate tokens', () => {
  const harderFaces={
    hobgoblin:['BG07+'], thetwins:['BG04+','BG02+'], movingglacier:['CR07+'],
    infusedursine:['CR05+','CR05+','CR05+'], thedisrupter:['UW07+'],
    balefulspirit:['UW01+'], livingarmor:['MA05+'], darkphantasm:['MA03+']
  };
  const opening=draft(createRun(solo,242));
  for(const [encounter,elites] of Object.entries(harderFaces)){
    for(const depth of [0,1]){
      const state=structuredClone(opening);
      if(depth===1){
        state.depth=0;
        state.node=state.route[0][0];
        state.history.push(state.node.id);
      }
      const node=availableNodes(state)[0];
      node.encounter=encounter;
      const matchup=encounters[encounter].foes;
      const replacements=new Map(elites.map(id=>[id.slice(0,-1),id]));
      const expected=depth===1?matchup.map(id=>replacements.get(id)??id):matchup;
      const saved=JSON.parse(JSON.stringify(state));
      const fought=dispatch(saved,{type:'travel',id:node.id});
      const foes=fought.combat.enemies;
      assert.deepEqual(foes.map(foe=>foe.kind),expected,encounter);
      assert.deepEqual(foes.map(foe=>foe.max),expected.map(id=>enemies[id].hp),encounter);
      for(const foe of foes){
        const innate=enemies[foe.kind].innate;
        for(const token of new Set(innate)) {
          assert.equal(foe.tokens[token],innate.filter(name=>name===token).length,foe.kind);
        }
      }
    }
  }
});

test('a saved second combat upgrades living Elites without resetting actions already taken', () => {
  const legacy=encounterFixture('movingglacier','CRL1');
  legacy.node.depth=0;
  const glacier=legacy.combat.enemies.find(foe=>foe.kind.startsWith('CR07'));
  Object.assign(glacier,{kind:'CR07',hp:53,max:60,tokens:{weak:1,ward:1},intentions:[0]});
  delete legacy.combat.eliteFacesReady;
  const round=legacy.combat.round;
  const hand=structuredClone(legacy.combat.heroes[0].hand);
  restoreBattleState(legacy);
  assert.equal(glacier.kind,'CR07');

  legacy.node.depth=1;
  const saved=JSON.parse(JSON.stringify(legacy));
  restoreBattleState(saved);
  restoreBattleState(saved);
  const resumed=saved.combat.enemies.find(foe=>foe.id===glacier.id);
  assert.equal(resumed.kind,'CR07+');
  assert.equal(resumed.hp,73);
  assert.equal(resumed.max,80);
  assert.deepEqual(resumed.tokens,{weak:1,ward:2});
  assert.deepEqual(resumed.intentions,[0]);
  assert.equal(saved.combat.round,round);
  assert.deepEqual(saved.combat.heroes[0].hand,hand);
});

test('opening the map reveals only reachable slots and upgrades an older unrevealed save', () => {
  const map=draft(createRun(solo,242));
  const reachable=availableNodes(map).map(node=>node.id);
  assert.deepEqual(map.revealedNodes,reachable);
  const reload=JSON.parse(JSON.stringify(map));
  reload.revealedNodes=[];
  restoreBattleState(reload);
  assert.deepEqual(reload.revealedNodes,reachable);
  const battle=dispatch(reload,{type:'travel',id:reachable[0]});
  assert.deepEqual(battle.revealedNodes,reachable);
  assert.ok(!battle.revealedNodes.includes('Zenith'));
  const nextMap=dispatch(dispatch(battle,{type:'debug',hero:0,action:'win'}),{type:'debug',hero:0,action:'next-phase'});
  assert.deepEqual(nextMap.revealedNodes,[...reachable,...availableNodes(nextMap).map(node=>node.id)]);
});

test('debug pile editing separates the permanent deck from ordered live piles', () => {
  const initial = encounterFixture('thetwins','BGL2');
  const debug = (state,command) => dispatch(state,{type:'debug',hero:0,action:'pile',...command});
  let state = debug(initial,{zone:'deck',op:'add',card:'curse',count:2});
  assert.deepEqual(state.party[0].deck.slice(-2).map(entry=>entry.id),['curse','curse']);
  assert.deepEqual(state.combat.heroes[0].draw, initial.combat.heroes[0].draw);
  state = debug(state,{zone:'draw',op:'add',card:'mend',count:1});
  assert.equal(state.combat.heroes[0].draw.at(-1).id,'mend');
  state = debug(state,{zone:'energyDeck',op:'add',card:'basic',count:2});
  assert.deepEqual(state.combat.heroes[0].energyDeck.slice(0,2),['basic','basic']);
  state = debug(state,{zone:'liveEnergy',op:'add',card:'tidecaller',count:1});
  let index = state.combat.heroes[0].energy.length-1;
  const key = state.combat.heroes[0].energy[index].key;
  assert.ok(Number.isInteger(key));
  state = debug(state,{zone:'liveEnergy',op:'ready',index});
  state = debug(state,{zone:'liveEnergy',op:'flip',index});
  assert.deepEqual(state.combat.heroes[0].energy.at(-1),{
    key,id:'tidecaller',type:'heroic',name:'Tidecaller Energy',ready:false,upgraded:true
  });
  assert.throws(()=>debug(state,{zone:'hand',op:'add',card:'unknown',count:1}),/catalog/);
});

test('debug edits can place enemies, set ordered intentions and directly set or clear tokens', () => {
  let state = encounterFixture('thetwins','BGL2');
  const debug = (command) => dispatch(state,{type:'debug',hero:0,...command});
  const kind = Object.keys(enemies).find(id=>enemies[id].hp>1&&!enemies[id].large);
  assert.throws(()=>debug({action:'spawn',kind,slot:0}),/open slot/);
  state = debug({action:'spawn',kind,slot:4});
  const target = state.combat.enemies.at(-1).id;
  state = debug({action:'unit',target,hp:1,slot:5,intentions:'Back, Front, Back'});
  state = debug({action:'token',target,token:'strength',count:3});
  assert.deepEqual(state.combat.enemies.at(-1).intentions,[2,0,2]);
  assert.equal(state.combat.enemies.at(-1).hp,1);
  assert.equal(state.combat.enemies.at(-1).slot,5);
  assert.equal(state.combat.enemies.at(-1).tokens.strength,3);
  state = debug({action:'token',target,token:'strength',count:0});
  assert.equal(state.combat.enemies.at(-1).tokens.strength,undefined);
  state = debug({action:'remove-enemy',target});
  assert.ok(!state.combat.enemies.some(foe=>foe.id===target));
});

test('infinite draw generates distinct instances and infinite Energy allows normal card play', () => {
  let state = encounterFixture('thetwins','BGL2');
  const debug = (command) => dispatch(state,{type:'debug',hero:0,...command});
  for (const zone of ['draw','discard','deck','liveEnergy']) state = debug({action:'pile',zone,op:'clear'});
  state = debug({action:'resources',focus:0,mana:0,floating:0,infiniteDraw:'on',infiniteEnergy:'on'});
  state = debug({action:'draw',count:3});
  const actor = state.combat.heroes[0];
  const drawn = actor.hand.slice(-3);
  assert.deepEqual(drawn.map(entry=>entry.id),['strike','strike','strike']);
  assert.equal(new Set(drawn.map(entry=>entry.key)).size,3);
  assert.equal(playability(state,0,drawn[0]),'');
  const target = combatTargets(state,0,cards.strike,'strike')[1];
  const resolved = dispatch(state,{type:'play',hero:0,key:drawn[0].key,target});
  assert.equal(resolved.combat.heroes[0].energy.length,0);
  assert.equal(resolved.combat.enemies[1].hp,state.combat.enemies[1].hp-1);
});

test('Infinite Health protects only the selected hero and can be toggled off', () => {
  const state = encounterFixture('thetwins','BGL2',duo);
  const toggle = {type:'debug',hero:0,action:'infinite-health'};
  const endTurn = run => resolveChoices(dispatch(run,{type:'end'}));
  state.combat.enemies.forEach(foe => { foe.intentions=[0]; });
  state.combat.heroes.forEach(actor => { actor.tokens={poison:1}; });

  const protectedRun = dispatch(state,toggle);
  const forecast = incomingDamage(protectedRun,{details:true});
  assert.ok(forecast.some(slot=>slot.attacks>0 && slot.damage===0));
  const protectedTurn = endTurn(protectedRun);
  const normalTurn = endTurn(dispatch(protectedRun,toggle));
  assert.equal(protectedTurn.party[0].hp,state.party[0].hp);
  assert.ok(normalTurn.party[0].hp<protectedTurn.party[0].hp);
  assert.ok(protectedTurn.party[1].hp<state.party[1].hp);
  assert.equal(protectedTurn.party[1].hp,normalTurn.party[1].hp);
});

test('debug next phase uses normal reward cleanup and opens the selected reachable encounter', () => {
  const rewards = createRun(solo, 242);
  let state = dispatch(rewards,{type:'debug',hero:0,action:'next-phase'});
  assert.equal(state.phase,'map');
  assert.equal(state.reward,null);
  assert.equal(state.mainDiscard.length,12);
  assert.deepEqual(state.party,rewards.party);
  assert.equal(state.virtueDeck.length,12);
  const destination = availableNodes(state).at(-1);
  assert.throws(()=>dispatch(state,{type:'debug',hero:0,action:'next-phase',node:'missing'}),/out of reach/);
  state = dispatch(state,{type:'debug',hero:0,action:'next-phase',node:destination.id});
  assert.equal(state.phase,'combat');
  assert.equal(state.node.id,destination.id);
  assert.equal(state.combat.round,1);
});

test('debug kill resolves defeat effects and forced wins use normal encounter completion', () => {
  const combat = encounterFixture('thetwins','MAL3');
  const first = combat.combat.enemies[0];
  let state = dispatch(combat,{type:'debug',hero:0,action:'kill-enemy',target:first.id});
  assert.equal(state.phase,'combat');
  assert.equal(state.combat.enemies.find(foe=>foe.id===first.id).dead,true);
  const returned=state.combat.enemies.find(foe=>foe.id!==first.id&&foe.kind===first.kind&&foe.hp===5);
  assert.ok(returned);
  const destruction=state.combat.motionEvents.find(event=>event.mode==='death'&&event.from==='target:location');
  assert.ok(destruction&&destruction.id<state.combat.motionEvents.findLast(event=>event.mode==='summon').id);
  assert.equal(state.combat.motionEvents.findLast(event=>event.mode==='summon').to,'target:'+returned.id);
  state = dispatch(state,{type:'debug',hero:0,action:'kill-all'});
  assert.equal(state.phase,'rewards');
  assert.deepEqual(state.history,[combat.node.id]);
  const won = dispatch(combat,{type:'debug',hero:0,action:'win'});
  assert.equal(won.phase,'rewards');
  assert.equal(won.combat,null);
  assert.equal(won.reward.bonus,encounters[combat.node.encounter].bonus);
  assert.equal(won.log.some(line=>line.includes('Graveyard returned')),false);
  const lost = dispatch(combat,{type:'debug',hero:0,action:'lose'});
  assert.equal(lost.phase,'defeat');
  assert.equal(lost.party[0].hp,0);
  const final = encounterFixture('theheartofcorruption','ZL01');
  assert.equal(dispatch(final,{type:'debug',hero:0,action:'next-phase'}).phase,'victory');
});

test('Debug can start every published encounter directly from opening Rewards', () => {
  const initial = createRun(solo, 242);
  const onRoute = initial.route.flat().map(node=>node.encounter);
  assert.ok(Object.keys(encounters).some(id=>!onRoute.includes(id)));
  for (const [id,encounter] of Object.entries(encounters)) {
    const state = dispatch(initial,{type:'debug',hero:0,action:'jump-encounter',encounter:id});
    assert.equal(state.phase,'combat',id);
    assert.equal(state.node.encounter,id);
    assert.equal(state.route[state.depth][state.node.lane].id,state.node.id);
    assert.ok(regions[encounter.region].locations.includes(state.node.location),id);
    assert.ok(state.revealedNodes.includes(state.node.id),id);
    const expectedFaces=encounter.foes.map(kind=>
      state.node.depth===1&&enemies[kind].elite?enemies[kind].alternate??kind:kind);
    assert.deepEqual(state.combat.enemies.map(enemy=>enemy.kind),expectedFaces,id);
    assert.equal(state.combat.round,1,id);
    assert.equal(state.reward,null,id);
    assert.deepEqual(state.history,[],id);
  }
  assert.equal(initial.phase,'rewards');
});

test('debug jump replaces live combat and can reach Zenith from defeat', () => {
  let state = encounterFixture('thetwins','BGL2');
  state.combat.heroes[0].hand.length = 0;
  state = dispatch(state,{type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins'});
  assert.ok(state.combat.heroes[0].hand.length > 0);
  state = dispatch(state,{type:'debug',hero:0,action:'lose'});
  state = dispatch(state,{type:'debug',hero:0,action:'jump-encounter',encounter:'theheartofcorruption'});
  assert.equal(state.phase,'combat');
  assert.equal(state.node.id,'Zenith');
  assert.equal(state.node.location,'ZL01');
  assert.ok(state.party[0].hp>0);
  assert.equal(dispatch(state,{type:'debug',hero:0,action:'win'}).phase,'victory');
});

test('debug jumps use the selected Location and its rules across regions', () => {
  const initial = encounterFixture('thetwins','BGL2');
  const jump = (state,encounter,location) => dispatch(state,{
    type:'debug',hero:0,action:'jump-encounter',encounter,location
  });
  const tendrils = jump(initial,'thetwins','UWL3');
  assert.equal(tendrils.node.location,'UWL3');
  assert.equal(tendrils.combat.location.hp,locations.UWL3.hp);
  assert.equal(tendrils.combat.location.slot,2*locations.UWL3.range);
  assert.equal(tendrils.combat.location.intentions.length,0);
  assert.equal(initial.node.location,'BGL2');

  const graveyard = jump(tendrils,'thetwins','MAL3');
  const target = graveyard.combat.enemies[0];
  const killed = dispatch(graveyard,{type:'debug',hero:0,action:'kill-enemy',target:target.id});
  assert.equal(killed.combat.location.hp,0);
  assert.ok(killed.combat.enemies.some(foe=>foe.id!==target.id&&foe.kind===target.kind&&foe.hp===5));

  const zenith = jump(initial,'theheartofcorruption','BGL1');
  assert.equal(zenith.node.id,'Zenith');
  assert.equal(zenith.node.location,'BGL1');
  assert.equal(jump(initial,'theheartofcorruption','').node.location,'ZL01');
  assert.throws(()=>jump(initial,'thetwins','invalid'),/Choose a Location/);
});

test('an adjacent occupied rank swaps heroes and spends only the moving hero’s Move token', () => {
  let state = encounterFixture('thetwins','BGL2',duo);
  const move = (state,hero,rank) => dispatch(state,{type:'move',hero,rank});
  assert.throws(()=>move(state,0,1),/Gain a Move/);
  state = dispatch(state,{type:'debug',hero:0,action:'token',target:'hero',token:'move',count:1});
  assert.throws(()=>move(state,0,2),/adjacent/);
  state = move(state,0,1);
  assert.deepEqual(state.party.map(hero=>hero.rank),[1,0]);
  assert.equal(state.combat.heroes[0].tokens.move,0);
  state.combat.location.hp=1;
  state=play(state,'strike',{target:'location'});
  assert.equal(state.combat.location.hp,0);
  assert.ok(state.combat.motionEvents.some(event=>event.mode==='death'&&event.from==='target:location'));
  assert.throws(()=>move(state,1,1),/Gain a Move/);
});

test('lethal start effects remove attacks before forecasting block and movement', () => {
  const state=encounterFixture('thetwins','UWL3',trio);
  const [first,second]=state.combat.enemies;
  first.intentions=[0,0];
  second.intentions=[0];
  first.hp=4;
  first.tokens={bleed:1,poison:2};
  state.combat.heroes[0].tokens={block:1};
  const sources=move=>incomingDamage(state,{details:true,move})[0].sources;
  assert.equal(sources()[0].id,second.id);
  assert.equal(sources()[0].block,true);
  assert.ok(!sources({hero:0,slot:1}).some(source=>source.id===first.id));
  first.hp=5;
  assert.equal(sources()[0].id,first.id);
  state.combat.heroes[0].played.push({id:'SH03'});
  assert.equal(sources()[0].id,second.id);
});

test('incoming damage totals attacks by rank without consuming tokens or changing the battle', () => {
  const state = encounterFixture('thetwins','UWL3',trio);
  const [first,second] = state.combat.enemies;
  first.intentions = [0,0];
  first.tokens = {keen:1,strength:1,blind:1};
  second.intentions = [1,1];
  second.tokens = {weak:1};
  state.combat.heroes[0].tokens = {block:1,tough:1};
  const original = structuredClone(state);
  assert.deepEqual(intentionAttackValues(state,first),[8,4]);
  assert.deepEqual(intentionAttackValues(state,second),[1,3]);
  assert.deepEqual(intentionAttackValues(state,state.combat.location),[]);
  assert.deepEqual(incomingDamage(state),[
    {attacks:2,minDamage:1,damage:6},{attacks:2,minDamage:4,damage:4},{attacks:1,minDamage:3,damage:3}
  ]);
  const [front,middle,back]=incomingDamage(state,{details:true,move:{hero:0,slot:1}});
  assert.equal(front.sources[0].blind,true);
  assert.equal(front.sources[1].blind,false);
  assert.deepEqual(front.sources.map(({minDamage,damage})=>[minDamage,damage]),[[0,8],[4,4]]);
  assert.equal(middle.sources[0].block,true);
  assert.equal(middle.damage,2);
  assert.equal(back.sources[0].id,'location');
  assert.deepEqual(incomingDamage(state,{hiddenIntentions:new Set([
    `intention:${first.id}:1`,`intention:${second.id}:0`,`intention:${second.id}:1`
  ])}).map(total=>total.attacks),[2,1,1]);
  assert.deepEqual(state,original);
});

test('a triggered Sustain becomes spent only after its last choice and is discarded at cleanup', () => {
  let state = encounterFixture('thetwins','BGL2');
  state = play(state,'AD03');
  const key = state.combat.heroes[0].played.find(card=>card.id==='AD03').key;
  state = play(state,'SH04');
  assert.equal(state.combat.prompt.label,'Gain a tracker');
  assert.ok(!state.combat.heroes[0].played.find(card=>card.key===key).done);
  state = dispatch(state,{type:'choose-effect',option:0});
  assert.equal(state.combat.heroes[0].played.find(card=>card.key===key).done,true);
  state = play(state,'LB10');
  assert.equal(state.combat.prompt,null);
  state = resolveChoices(dispatch(state,{type:'end'}));
  assert.ok(!state.combat.heroes[0].played.some(card=>card.key===key));
  assert.ok(state.combat.heroes[0].discard.some(card=>card.key===key));
});

test('Stance attacks choose a Short target only after another Sustain is played', () => {
  for (const id of ['AD06','AD07','ADa1','ADa2','ADa3','ADa4']) {
    let state = encounterFixture('thetwins','BGL2');
    const front = state.combat.enemies[0];
    delete front.tokens.tough;
    state = play(state,id,{target:null});
    const stance = () => state.combat.heroes[0].played.find(entry=>entry.id===id);
    assert.equal(state.combat.prompt,null);
    assert.equal(state.combat.enemies[0].hp,front.hp);
    assert.ok(!stance().done);
    state = play(state,'SH04',{target:null});
    assert.equal(state.combat.prompt.label,'Choose an enemy');
    assert.deepEqual(state.combat.prompt.choices.map(choice=>choice[1]),[['set','target',front.id]]);
    assert.ok(!stance().done);
    state = dispatch(state,{type:'choose-effect',option:0});
    assert.ok(state.combat.enemies[0].hp<front.hp);
    assert.equal(stance().done,true);
  }
});

test('negative-token spreads apply the only option automatically',()=>{
  const state=encounterFixture('thetwins','BGL2');
  state.party[0].rank=0;
  const [target,neighbor]=state.combat.enemies;
  target.tokens={poison:2};
  neighbor.tokens={};
  const spread=play(structuredClone(state),'CW10',{target:target.id});
  assert.equal(spread.combat.prompt,null);
  assert.equal(spread.combat.enemies[1].tokens.poison,1);

  target.tokens.blind=1;
  const choosing=play(state,'CW10',{target:target.id});
  assert.deepEqual(choosing.combat.prompt.choices.map(([name])=>name),['blind','poison']);
  assert.equal(choosing.combat.enemies[1].tokens.poison,undefined);
});

test('activation-only targets are deferred and on-play targets still apply', () => {
  let state = encounterFixture('thetwins','BGL2');
  const activate = id => dispatch(state,{type:'enhancement',hero:0,
    key:state.combat.heroes[0].played.find(card=>card.id===id).key});
  const foe = () => state.combat.enemies[0];
  const activateChoice = () => dispatch(state,{type:'choose-effect',option:0});

  state = play(state,'CW01',{target:null});
  const played = () => state.combat.heroes[0].played.find(card=>card.id==='CW01');
  assert.equal(state.combat.prompt,null);
  assert.equal(foe().tokens.blind??0,0);
  state.combat.enemies[1].tokens.poison=2;
  state = activate('CW01');
  assert.equal(played().ready,false);
  assert.equal(state.combat.prompt.label,'Choose an enemy');
  assert.deepEqual(state.combat.prompt.choices[0][1],['set','target',foe().id]);
  const canceled=dispatch(state,{type:'cancel-card'});
  assert.equal(canceled.combat.heroes[0].played.find(card=>card.id==='CW01').ready,true);
  const targeted=activateChoice();
  assert.equal(targeted.combat.prompt.label,'Creeping Darkness');
  assert.deepEqual(targeted.combat.prompt.choices.map(([label])=>label),['Apply Blind','Copy adjacent tokens']);
  const copied=dispatch(targeted,{type:'choose-effect',option:1});
  assert.equal(copied.combat.prompt,null);
  assert.equal(copied.combat.enemies[0].tokens.poison,1);
  const multiple=structuredClone(state);
  multiple.combat.enemies[1].tokens.weak=1;
  const copyTarget=dispatch(dispatch(multiple,{type:'choose-effect',option:0}),{type:'choose-effect',option:1});
  assert.match(copyTarget.combat.prompt.label,/Copy a token from/);
  assert.deepEqual(copyTarget.combat.prompt.choices.map(([label])=>label),['weak','poison']);

  state = dispatch(targeted,{type:'choose-effect',option:0});
  assert.equal(foe().tokens.blind,1);
  assert.equal(played().ready,false);
  assert.throws(()=>dispatch(state,{type:'cancel-card'}),/No unfinished card action/);

  assert.throws(()=>play(structuredClone(state),'TC02',{target:null}),/Choose a legal target/);
  state = play(state,'TC02',{target:foe().id});
  assert.equal(foe().tokens.weak,1);
  state.combat.heroes[0].discard=[{id:'strike',key:state.nextKey++}];
  state = activate('TC02');
  assert.equal(state.combat.prompt.label,'Under the Sea');
  state = activateChoice();

  state = play(state,'SS04',{target:null});
  state.combat.heroes[0].mana=2;
  const health=state.combat.enemies.map(enemy=>enemy.hp);
  state = activate('SS04');
  assert.equal(state.combat.prompt,null);
  assert.deepEqual(state.combat.enemies.map(enemy=>enemy.hp),health.map(hp=>hp-1));
});

test('Poison and conditional Mark cards select legal targets before play',()=>{
  const fresh=()=>encounterFixture('thetwins','BGL2');
  const targets=(state,id)=>combatTargets(state,0,cards[id],id);
  for (const [id,prepare] of [['PFb1',actor=>{actor.focus=2;}],['LBb1',actor=>{actor.healed=true;}]]) {
    const ready=fresh();
    assert.deepEqual(targets(ready,id),[null],id);
    const idle=play(structuredClone(ready),id);
    assert.equal(idle.combat.prompt,null,id);
    assert.ok(idle.combat.enemies.every(foe=>!foe.tokens.mark),id);
    prepare(ready.combat.heroes[0]);
    const enemy=ready.combat.enemies[0].id;
    assert.ok(targets(ready,id).includes(enemy),id);
    assert.throws(()=>play(structuredClone(ready),id,{target:null}),/Choose a legal target/);
    const marked=play(ready,id,{target:enemy});
    assert.equal(marked.combat.prompt,null,id);
    assert.equal(marked.combat.enemies[0].tokens.mark,1,id);
  }

  const venom=fresh();
  const [first,second]=venom.combat.enemies;
  second.slot=4;
  assert.deepEqual(targets(venom,'SH03'),[first.id]);
  assert.throws(()=>play(structuredClone(venom),'SH03',{target:null}),/Choose a legal target/);
  const applied=play(structuredClone(venom),'SH03',{target:first.id});
  assert.equal(applied.combat.prompt,null);
  assert.equal(applied.combat.enemies[0].tokens.poison,1);
  first.kind='UW03';
  assert.deepEqual(targets(venom,'SH03'),[]);
  assert.throws(()=>play(venom,'SH03'),/No target in range/);

  const dose=fresh();
  const [unmarked,marked]=dose.combat.enemies;
  assert.deepEqual(targets(dose,'SH08'),[null]);
  assert.equal(play(structuredClone(dose),'SH08').combat.prompt,null);
  marked.tokens.mark=1;
  assert.deepEqual(targets(dose,'SH08'),[marked.id]);
  assert.throws(()=>play(structuredClone(dose),'SH08',{target:unmarked.id}),/Choose a legal target/);
  assert.throws(()=>play(structuredClone(dose),'SH08',{target:null}),/Choose a legal target/);
  const poisoned=play(dose,'SH08',{target:marked.id});
  assert.equal(poisoned.combat.prompt,null);
  assert.equal(poisoned.combat.enemies[1].tokens.mark,0);
  assert.equal(poisoned.combat.enemies[1].tokens.poison,1);
});

test('either-or abilities automatically use the only branch that can resolve', () => {
  const state=encounterFixture('thetwins','BGL2');
  const original=state.combat.enemies[0];
  const played=play(state,'TC02',{target:original.id});
  const actor=played.combat.heroes[0];
  actor.discard=[];
  const key=actor.played.find(entry=>entry.id==='TC02').key;
  const power=actor.tokens.power??0;
  const gained=dispatch(played,{type:'enhancement',hero:0,key});
  assert.equal(gained.combat.prompt,null);
  assert.equal(gained.combat.heroes[0].tokens.power,power+1);

  const skills=play(encounterFixture('thetwins','BGL2'),'PF02');
  const ranger=skills.combat.heroes[0];
  ranger.discard=[{id:'strike',key:skills.nextKey++}];
  ranger.draw=[{id:'defend',key:skills.nextKey++}];
  const skillKey=ranger.played.find(entry=>entry.id==='PF02').key;
  const draw=dispatch(skills,{type:'enhancement',hero:0,key:skillKey});
  assert.equal(draw.combat.prompt,null);
  assert.equal(draw.combat.heroes[0].draw.length,0);
  assert.equal(draw.combat.heroes[0].discard.length,1);
});

test('canceling a saved pending card restores its Energy, hand position, and effects', () => {
  const initial = encounterFixture('thetwins','BGL2',duo);
  const entry = {id:'mend',key:initial.nextKey++};
  initial.combat.heroes[0].hand.unshift(entry);
  const pending = dispatch(initial,{type:'play',hero:0,key:entry.key,target:null});
  assert.equal(pending.combat.prompt.label,'Choose a hero');
  assert.ok(pending.combat.heroes[0].energy.some(source=>!source.ready));
  const saved = JSON.parse(JSON.stringify(pending));
  saved.elapsedMs=1234;
  const canceled = dispatch(saved,{type:'cancel-card'});
  assert.ok(pending.combat.motionSerial>initial.combat.motionSerial);
  assert.deepEqual(canceled,{...initial,revision:pending.revision+1,elapsedMs:1234,
    combat:{...initial.combat,motionSerial:pending.combat.motionSerial}});
});

test('resolved draws and discards cannot be canceled while the next choice is open', () => {
  const initial = encounterFixture('thetwins','BGL2');
  const beforeDraw = initial.combat.heroes[0].draw.length;
  const pending = play(initial,'TC04');
  assert.equal(pending.combat.heroes[0].draw.length,beforeDraw-2);
  assert.equal(pending.combat.prompt.label,'Choose 2 cards to discard');
  const saved = JSON.parse(JSON.stringify(pending));
  assert.throws(()=>dispatch(saved,{type:'cancel-card'}),/No unfinished card action/);
  assert.throws(()=>dispatch(saved,{type:'choose-effect',options:[0,0]}),/2 different cards/);
  const next = dispatch(saved,{type:'choose-effect',options:[0,1]});
  assert.equal(next.combat.prompt,null);
  assert.equal(next.combat.heroes[0].discard.length,saved.combat.heroes[0].discard.length+2);
});

test('activation choices stay cancelable until a branch actually resolves', () => {
  const initial = play(encounterFixture('thetwins','BGL2'),'CW01',{target:null});
  initial.combat.enemies[1].tokens.poison=2;
  const key=initial.combat.heroes[0].played.find(card=>card.id==='CW01').key;
  const pending=dispatch(initial,{type:'enhancement',hero:0,key});
  assert.equal(pending.combat.prompt.label,'Choose an enemy');
  const targeting=dispatch(pending,{type:'choose-effect',option:0});
  assert.equal(targeting.combat.prompt.label,'Creeping Darkness');
  const answers=[pending,targeting].map(step=>({
    signature:effectChoiceSignature(step.combat.prompt),command:{type:'choose-effect',option:0}
  }));
  const preview=forecastCard(initial,{type:'enhancement',hero:0,key},answers);
  assert.ok(preview.changes.some(change=>change.id.startsWith('target:')&&change.tokens.some(token=>token.id==='blind'&&token.amount===1)));
  assert.equal(dispatch(targeting,{type:'cancel-card'}).combat.heroes[0].played.find(card=>card.key===key).ready,true);
});

test('floating Energy pays exact fixed and X costs and clears at cleanup', () => {
  let state = encounterFixture('thetwins','BGL2');
  const actor = () => state.combat.heroes[0];
  const activate = index => dispatch(state,{type:'activate',hero:0,index});
  const playFromHand = (id,x) => {
    const entry = {id,key:state.nextKey++};
    actor().hand.push(entry);
    return dispatch(state,{type:'play',hero:0,key:entry.key,target:combatTargets(state,0,cards[id],id)[0],x});
  };
  for (const index of [0,1,2]) state = activate(index);
  assert.equal(actor().floating,3);
  state = playFromHand('defend');
  assert.equal(actor().floating,2);
  const ready = actor().energy.filter(source=>source.ready).length;
  state = playFromHand('TC01');
  assert.equal(actor().floating,2);
  state = playFromHand('CW13',1);
  assert.equal(actor().floating,1);
  assert.equal(actor().energy.filter(source=>source.ready).length,ready);
  state = playFromHand('defend');
  assert.equal(actor().floating,0);
  assert.equal(actor().energy.filter(source=>source.ready).length,ready);
  actor().floating=1;
  state.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  state = resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(actor().floating,0);
});

test('X accepts zero and exact selections even with floating Energy and keeps queued payment fixed',()=>{
  const initial=encounterFixture('thetwins','BGL2');
  const key=initial.nextKey++;
  const target=initial.combat.enemies[0].id;
  initial.combat.heroes[0].hand.push({id:'CW13',key});
  const command={type:'play',hero:0,key,target};
  const ready=state=>state.combat.heroes[0].energy.filter(source=>source.ready).length;
  for (const x of [undefined,0,2]) {
    const played=dispatch(initial,{...command,x});
    assert.equal(ready(played),ready(initial)-(x??0));
    assert.equal(played.combat.enemies[0].tokens.poison,(x??0)+1);
  }
  assert.throws(()=>dispatch(initial,{...command,x:-1}),/how much Energy/);
  const queued=structuredClone(initial);
  queued.combat.heroes[0].floating=2;
  const zero=dispatch(queued,{...command,x:0});
  assert.equal(zero.combat.heroes[0].floating,2);
  assert.equal(zero.combat.enemies[0].tokens.poison,1);
  const payment=reserveCardPayment(queued,{...command,x:2});
  assert.equal(payment.cost,2);
  queued.combat.heroes[0].floating=1;
  const resolved=dispatch(queued,command,{payment});
  assert.equal(resolved.combat.heroes[0].floating,1);
  assert.equal(resolved.combat.enemies[0].tokens.poison,3);
});

test('both faces of Shifter’s Cunning draw one after the first Aggressive card each turn', () => {
  for (const upgraded of [false,true]) {
    let state=encounterFixture('thetwins','BGL2',[{id:'pathfinder',mentor:'shifter',rank:0}]);
    const actor=()=>state.combat.heroes[0];
    actor().energy=actor().energy.filter(source=>source.id!=='R012');
    actor().energy.find(source=>source.id==='shifter').upgraded=upgraded;
    actor().draw=Array.from({length:8},()=>({id:'defend',key:state.nextKey++}));
    state=play(state,'defend');
    assert.equal(actor().draw.length,8);
    state=play(state,'strike');
    assert.equal(actor().draw.length,7);
    state=play(state,'strike');
    assert.equal(actor().draw.length,7);
    for (const foe of state.combat.enemies) foe.intentions=[];
    state=resolveChoices(dispatch(state,{type:'end'}));
    const remaining=actor().draw.length;
    state=play(state,'strike');
    assert.equal(actor().draw.length,remaining-1);
  }
});

test('Spellslinger can downgrade Mastery again when it upgrades in the same fight', () => {
  let state = encounterFixture('thetwins','BGL2',[{id:'spellslinger',mentor:'shifter',rank:2}]);
  const actor = () => state.combat.heroes[0];
  const source = () => actor().energy[0];
  const downgrade = {type:'downgrade',hero:0,index:0};
  assert.equal(source().id,'spellslinger');
  source().upgraded=false;
  assert.throws(()=>dispatch(state,downgrade),/cannot downgrade/);
  state = play(state,'SS03');
  state = play(state,'TC01');

  for (let turn=0;turn<2;turn++) {
    state.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
    state = dispatch(state,{type:'end'});
    assert.equal(source().upgraded,true);
    if (turn===1) actor().downgraded=true; // Older saves may carry the previous limit.
    state = dispatch(state,{type:'activate',hero:0,index:0});
    const floating = actor().floating;
    state = dispatch(state,downgrade);
    assert.equal(source().upgraded,false);
    assert.equal(source().ready,false);
    assert.equal(actor().floating,floating+1);
    assert.throws(()=>dispatch(state,downgrade),/cannot downgrade/);
  }
});

test('both upgraded Heroic Energy cards can downgrade in the same turn', () => {
  let state = encounterFixture('thetwins','BGL2',[{id:'spellslinger',mentor:'shifter',rank:2}]);
  const actor = () => state.combat.heroes[0];
  const round = state.combat.round;
  const firstTwo = () => actor().energy.slice(0,2);
  for (const source of firstTwo()) source.upgraded=true;
  firstTwo()[0].ready=false;

  state = dispatch(state,{type:'downgrade',hero:0,index:0});
  assert.equal(actor().floating,1);
  assert.deepEqual(firstTwo().map(source=>source.upgraded),[false,true]);
  state = dispatch(state,{type:'downgrade',hero:0,index:1});
  assert.equal(actor().floating,2);
  assert.deepEqual(firstTwo().map(source=>source.upgraded),[false,false]);
  assert.deepEqual(firstTwo().map(source=>source.ready),[false,true]);
  assert.equal(state.combat.round,round);
});

test('Spell Flux waits for manual activation, then discounts one Enhancement and discards at cleanup', () => {
  for (const [id, wait, cost] of [['SSb2',0,2],['SSb3',1,1],['SSb4',2,0]]) {
    let state = play(encounterFixture('thetwins','BGL2'),id);
    const actor = () => state.combat.heroes[0];
    const key = actor().played.find(card=>card.id===id).key;
    const inPlay = () => actor().played.find(card=>card.key===key);
    const costNow = () => cardCost(state,0,cards.PF01,'PF01');
    const endTurn = () => {
      state.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
      actor().draw.push(...Array.from({length:5},()=>({id:'defend',key:state.nextKey++})));
      state = resolveChoices(dispatch(state,{type:'end'}));
    };
    for (let turn=0;turn<wait;turn++) {
      assert.equal(costNow(),3);
      endTurn();
      assert.ok(inPlay()?.ready && !inPlay().done);
    }
    assert.equal(costNow(),3);
    const activate = {type:'enhancement',hero:0,key};
    state = dispatch(state,activate);
    assert.equal(state.combat.prompt,null);
    assert.equal(inPlay().done,true);
    assert.equal(inPlay().ready,false);
    assert.throws(()=>dispatch(state,activate),/cannot be activated/);
    assert.equal(costNow(),cost);

    if (wait!==1) {
      state = play(state,'PF01');
      assert.equal(costNow(),3);
      assert.equal(inPlay().done,true);
    }
    endTurn();
    assert.equal(costNow(),3);
    assert.equal(inPlay(),undefined);
    const spentCard = actor().discard.find(card=>card.key===key);
    assert.equal(spentCard.done,true);
    actor().draw=[];
    actor().discard=[spentCard];
    state = dispatch(state,{type:'debug',hero:0,action:'draw',count:1});
    assert.ok(actor().hand.some(card=>card.key===key));
    state = dispatch(state,{type:'play',hero:0,key,target:combatTargets(state,0,cards[id],id)[0]});
    assert.equal(inPlay().ready,true);
    assert.ok(!inPlay().done);
    state = dispatch(state,activate);
    assert.equal(inPlay().done,true);
    assert.equal(costNow(),cost);
  }
});

test('Follow Up clears at this cleanup and Moonstrike clears after the turn it triggers', () => {
  let state = encounterFixture('thetwins','BGL2');
  state.combat.heroes[0].energy=state.combat.heroes[0].energy.filter(source=>source.id!=='R012');
  state.party[0].rank=1;
  state = play(state,'PF17');
  const handSize = state.combat.heroes[0].hand.length;
  state = play(state,'defend');
  assert.equal(state.combat.heroes[0].hand.length,handSize+1);
  state.combat.heroes[0].tokens.move=1;
  state = dispatch(state,{type:'move',hero:0,rank:0});
  state = play(state,'SH17');
  const actor = () => state.combat.heroes[0];
  const followUp = actor().played.find(card=>card.id==='PF17');
  const moonstrike = actor().played.find(card=>card.id==='SH17');
  const endTurn = () => {
    state.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
    actor().draw.push(...Array.from({length:7},()=>({id:'defend',key:state.nextKey++})));
    state = resolveChoices(dispatch(state,{type:'end'}));
  };
  assert.ok(!moonstrike.done);
  endTurn();
  assert.equal(state.combat.round,2);
  assert.ok(actor().discard.some(card=>card.key===followUp.key));
  assert.equal(actor().played.find(card=>card.key===moonstrike.key).done,true);
  assert.equal(actor().hand.length,7);
  endTurn();
  assert.equal(state.combat.round,3);
  assert.ok(!actor().played.some(card=>card.key===moonstrike.key));
  assert.ok(actor().discard.some(card=>card.key===moonstrike.key));
  assert.equal(actor().hand.length,5);
});

test('printed Mark and Power costs apply automatically when available', () => {
  const marked = encounterFixture('thetwins','BGL2');
  delete marked.combat.enemies[0].tokens.tough;
  marked.combat.enemies[0].tokens.mark = 2;
  const hp = marked.combat.enemies[0].hp;
  const markPaid = play(structuredClone(marked),'SH18');
  assert.equal(markPaid.combat.prompt,null);
  assert.equal(markPaid.combat.enemies[0].tokens.mark,1);
  assert.equal(markPaid.combat.enemies[0].hp,hp-4);
  const unmarked = structuredClone(marked);
  delete unmarked.combat.enemies[0].tokens.mark;
  assert.equal(play(unmarked,'SH18').combat.enemies[0].hp,hp-2);

  const powered = encounterFixture('thetwins','BGL2');
  powered.party[0].rank = 2;
  powered.combat.heroes[0].tokens.power = 1;
  const powerPaid = play(powered,'LB16');
  assert.equal(powerPaid.combat.prompt,null);
  assert.equal(powerPaid.combat.heroes[0].tokens.power,0);
  assert.equal(powerPaid.combat.heroes[0].tokens.strength,1);
});

test('Rain of Arrows automatically spends Mark only on the targets it boosts', () => {
  const state = encounterFixture('thetwins','BGL2');
  state.party[0].rank = 1;
  const [first,second] = state.combat.enemies;
  first.tokens = {mark:2};
  second.tokens = {};
  const result = play(state,'PF18');
  const forecast = forecastCard(state,{hero:0,key:state.combat.heroes[0].hand[0].key,target:null,x:3});
  assert.deepEqual(forecast.changes.filter(change=>change.id.startsWith('target:')).map(change=>[
    change.id,change.damage,change.tokens
  ]),[['target:'+first.id,4,[{id:'mark',amount:-1}]],['target:'+second.id,2,[]],['target:location',2,[]]]);
  assert.equal(result.combat.prompt,null);
  assert.equal(result.combat.enemies[0].hp,first.hp-4);
  assert.equal(result.combat.enemies[1].hp,second.hp-2);
  assert.equal(result.combat.enemies[0].tokens.mark,1);
});

test('relic token costs with printed may wording can still be skipped', () => {
  const state = encounterFixture('thetwins','BGL2');
  const actor = state.combat.heroes[0];
  actor.tokens.power = 1;
  const index = actor.energy.length;
  actor.energy.push({id:'R013',type:'relic',name:'Refining Glass',ready:true});
  const choice = dispatch(state,{type:'activate',hero:0,index});
  assert.equal(choice.combat.prompt.label,'Spend power?');
  assert.equal(choice.combat.prompt.source,'Refining Glass');
  const skipped = dispatch(choice,{type:'choose-effect',option:1});
  assert.equal(skipped.combat.heroes[0].tokens.power,1);
  assert.equal(skipped.combat.heroes[0].tokens.keen,0);
  const paid = dispatch(choice,{type:'choose-effect',option:0});
  assert.equal(paid.combat.heroes[0].tokens.power,0);
  assert.equal(paid.combat.heroes[0].tokens.keen,1);
});

test('the updated Neverending Hallway takes card damage and loses 3 HP per Move', () => {
  let state = encounterFixture('livingarmor','MAL2');
  assert.equal(state.combat.location.hp,9);
  state = play(state,'strike',{target:'location'});
  assert.equal(state.combat.location.hp,8);
  state.combat.heroes[0].tokens.move = 1;
  state = dispatch(state,{type:'hallway',hero:0});
  assert.equal(state.combat.location.hp,5);
  assert.equal(state.combat.heroes[0].tokens.move,0);

  const old = encounterFixture('livingarmor','MAL2');
  Object.assign(old.combat.location,{hp:2,max:3});
  old.combat.heroes[0].tokens.move = 1;
  const updated = dispatch(old,{type:'hallway',hero:0});
  assert.equal(updated.combat.location.max,9);
  assert.equal(updated.combat.location.hp,5);
});

test('a solo opening draft adds four distinct pairs and later drafts use two', () => {
  let state=createRun(solo,42);
  const count=state.party[0].deck.length;
  const pick=(row,col)=>{state=dispatch(state,{type:'pick',hero:0,row,col});};
  pick(0,0);pick(1,1);pick(0,2);
  assert.throws(()=>dispatch(state,{type:'claim'}),/Select every/);
  pick(1,3);pick(0,4);
  assert.deepEqual(state.reward.picks,[[4,1,2,3]]);
  state=dispatch(state,{type:'claim'});
  assert.equal(state.reward.tasks[0].length,4);
  assert.equal(state.party[0].deck.length,count+4);
  assert.deepEqual(state.reward.rows.map(row=>row.filter(pair=>pair.taken).length),[2,2]);
  state=dispatch(state,{type:'debug',hero:0,action:'jump-encounter',encounter:'hobgoblin'});
  state=dispatch(state,{type:'debug',hero:0,action:'win'});
  assert.deepEqual(state.reward.picks,[[null,null]]);
});

test('Moving Glacier spends health before counting summons and Cessario heals before cursing every hero', () => {
  let glacier=encounterFixture('movingglacier','CRL1');
  const foe=glacier.combat.enemies.find(actor=>actor.kind==='CR07');
  assert.equal(foe.hp,60);
  assert.equal(foe.tokens.ward,1);
  assert.equal(enemies['CR07+'].hp,80);
  const free=glacier.combat.enemies.filter(actor=>actor!==foe);
  for (const actor of free) glacier=dispatch(glacier,{type:'debug',hero:0,action:'kill-enemy',target:actor.id});
  glacier.combat.enemies.find(actor=>actor.id===foe.id).hp=55;
  glacier.combat.enemies.forEach(actor=>actor.intentions=[]);
  glacier=resolveChoices(dispatch(glacier,{type:'end'}));
  assert.equal(glacier.combat.enemies.find(actor=>actor.id===foe.id).hp,50);
  assert.equal(glacier.combat.enemies.filter(actor=>actor.kind==='CR04'&&!actor.dead).length,1);

  let cessario=encounterFixture('cessariospiritwarden','UWL1',duo);
  const boss=cessario.combat.enemies.find(actor=>actor.kind==='UW04');
  boss.kind='UW04+';
  boss.hp=72;
  cessario.combat.enemies.forEach(actor=>actor.intentions=[]);
  cessario=resolveChoices(dispatch(cessario,{type:'end'}));
  assert.equal(cessario.combat.enemies.find(actor=>actor.id===boss.id).hp,80);
  assert.deepEqual(cessario.combat.heroes.map(hero=>hero.discard.filter(card=>card.id==='curse').length),[3,3]);
  assert.ok(cessario.combat.heroes.every(hero=>![...hero.draw,...hero.hand].some(card=>card.id==='curse')));
});

test('Glacier Pieces regain grey HP and immunity in new and saved fights',()=>{
  let state=encounterFixture('movingglacier','CRL1');
  const boss=state.combat.enemies.find(actor=>actor.kind==='CR07');
  boss.hp-=5;
  boss.intentions=[];
  state=resolveChoices(dispatch(state,{type:'end'}));
  const piece=state.combat.enemies.find(actor=>actor.kind==='CR04'&&!actor.dead);
  assert.ok(piece);
  assert.equal(enemies.CR04.grey,true);
  assert.deepEqual(enemies.CR04.immunity,['bleed','poison']);

  piece.tokens={bleed:1,poison:3,weak:1};
  piece.intentions=[];
  restoreBattleState(state);
  assert.deepEqual(piece.tokens,{weak:1});
  const ended=dispatch(state,{type:'debug',hero:0,action:'kill-enemy',target:boss.id});
  assert.equal(ended.phase,'rewards');
});

test('combat motion records card transfers, hit checks, token costs and the Intention cycle', () => {
  let state=encounterFixture('thetwins','BGL2');
  const enemy=state.combat.enemies[0];
  const events=()=>state.combat.motionEvents;
  const after=id=>events().filter(event=>event.id>id);
  assert.ok(events().some(event=>event.mode==='shuffle-intention'));
  assert.ok(events().some(event=>event.from==='intention-deck'&&event.to.startsWith('intention:')));
  assert.ok(events().some(event=>event.from==='draw:0'&&event.to.startsWith('hand:0:')));
  state.combat.heroes[0].tokens.blind=1;
  state.main=[];
  state.mainDiscard=[{id:'TC04',hit:'Hit'}];
  const serial=state.combat.motionSerial;
  state=resolveChoices(play(state,'strike',{target:enemy.id}));
  const staged=after(serial).find(event=>event.mode==='play-stage');
  const landing=after(serial).find(event=>event.mode==='play-land');
  const key=state.combat.heroes[0].played[0].key;
  assert.equal(staged.from,`hand:0:${key}`);
  assert.equal(staged.to,'hero:0');
  assert.equal(landing.from,'hero:0');
  assert.equal(landing.to,`played:0:${key}`);
  assert.ok(staged.id<after(serial).find(event=>event.mode==='check').id);
  assert.ok(landing.id>after(serial).find(event=>event.mode==='hp').id);
  const blind=after(serial).find(event=>event.mode==='battle-token-update'&&event.art[0].before.blind===1);
  assert.ok(blind&&blind.id>after(serial).find(event=>event.mode==='check').id);
  assert.ok(after(serial).some(event=>event.mode==='shuffle'&&event.to==='main:draw'));
  assert.ok(after(serial).some(event=>event.mode==='check'&&event.art[0]?.image===faceURL(cards.TC04.face)));
  const scales={id:'TC10',key:state.nextKey++};
  state.combat.heroes[0].played.push(scales);
  state.combat.heroes[0].tokens.tough=1;
  state.combat.heroes[0].tokens.block=1;
  state.combat.enemies.forEach((foe,index)=>{foe.intentions=index===0?[0]:[];});
  const end=state.combat.motionSerial;
  const hand=state.combat.heroes[0].hand.map(entry=>entry.key);
  state=resolveChoices(dispatch(state,{type:'end'}));
  const cleanup=after(end).find(event=>event.mode==='cleanup-hand'&&event.from==='hand:0');
  assert.deepEqual(cleanup.art.map(card=>card.key),hand);
  assert.equal(cleanup.to,'discard:0');
  const playedCleanup=after(end).find(event=>event.mode==='cleanup-played'&&event.from==='played:0');
  assert.equal(playedCleanup.to,'discard:0');
  assert.deepEqual(playedCleanup.art.map(card=>card.id),['strike']);
  assert.ok(cleanup.id<after(end).find(event=>event.mode==='turn-banner'&&event.art[0].team==='enemy').id);
  const strike=after(end).find(event=>event.mode==='attack'&&event.to==='rank:0');
  assert.equal(strike?.from,`intention:${state.combat.enemies[0].id}:0`);
  assert.equal(strike.art[0].image,'/assets/intention/Front');
  assert.deepEqual(strike.art[0].anchors,['hero:0']);
  const hit=after(end).find(event=>event.mode==='hp'&&event.from==='hero:0'&&event.art[0].impact?.id===strike.from);
  const block=after(end).find(event=>event.mode==='battle-token-update'&&event.art[0].before.block===1);
  assert.ok(block&&hit&&strike.id<block.id&&block.id<hit.id);
  assert.ok(after(end).some(event=>event.mode==='card-trigger'&&event.from===`played:0:${scales.key}`));
  const nextHero=after(end).find(event=>event.mode==='turn-banner'&&event.art[0].team==='hero');
  const turnDraw=after(end).filter(event=>event.id>nextHero.id&&event.partyMotion?.phase==='draw'&&event.mode==='deal'&&event.from==='draw:0');
  assert.equal(turnDraw.length,5);
  assert.ok(turnDraw.every(event=>event.cardCount===undefined));
  const tough=after(end).find(event=>event.mode==='hero-token-update'&&event.art[0].before.tough===1);
  assert.ok(tough&&tough.id>nextHero.id);
  assert.ok(after(end).some(event=>event.mode==='return-intention'&&event.to==='intention-deck'));
  assert.ok(after(end).some(event=>event.from==='played:0'&&event.to==='discard:0'));
});

test('played cards remain staged through choices and land once in their actual destination',()=>{
  const run=encounterFixture('thetwins','BGL2');
  const serial=run.combat.motionSerial;
  const waiting=play(run,'AD08');
  const initiated=waiting.combat.motionEvents.filter(event=>event.id>serial);
  const staged=initiated.find(event=>event.mode==='play-stage');
  assert.equal(staged.art[0].name,'Trinity');
  assert.equal(waiting.combat.contexts[waiting.combat.prompt.context].stagedPlay,true);
  assert.ok(!initiated.some(event=>event.mode==='play-land'));
  const resolved=dispatch(JSON.parse(JSON.stringify(waiting)),{type:'choose-effect',option:5});
  const landed=resolved.combat.motionEvents.filter(event=>event.mode==='play-land'&&event.id>serial);
  assert.equal(landed.length,1);
  assert.equal(landed[0].art[0].key,staged.art[0].key);
  assert.ok(landed[0].id>resolved.combat.motionEvents.find(event=>event.mode==='gain'&&event.art[0]?.name==='ward').id);
  const curse=play(resolved,'curse');
  const loss=curse.combat.motionEvents.findLast(event=>event.mode==='play-land');
  assert.equal(loss.to,'loss:0');
  assert.ok(!curse.combat.motionEvents.some(event=>event.id>landed[0].id&&event.mode==='move'&&event.to==='loss:0'));
});

test('Manaflow lands in In-Play before its own trigger and draw',()=>{
  const run=encounterFixture('thetwins','BGL2');
  const actor=run.combat.heroes[0];
  const key=run.nextKey++;
  actor.hand=[{id:'SS05',key}];
  actor.draw=[{id:'strike',key:run.nextKey++},{id:'defend',key:run.nextKey++}];
  const played=dispatch(run,{type:'play',hero:0,key,target:null});
  const events=played.combat.motionEvents.filter(event=>event.id>run.combat.motionSerial);
  const land=events.filter(event=>event.mode==='play-land'&&event.art[0]?.key===key);
  assert.equal(land.length,1);
  assert.equal(land[0].to,`played:0:${key}`);
  const trigger=events.find(event=>event.mode==='card-trigger'&&event.from===land[0].to);
  const draws=events.filter(event=>event.mode==='deal'&&event.from==='draw:0');
  assert.equal(draws.length,2);
  assert.ok(land[0].id<trigger.id&&draws.every(event=>trigger.id<event.id));
  assert.deepEqual(played.combat.heroes[0].hand.map(card=>card.id).sort(),['defend','strike']);
});

test('Nerves of Steel stages its real card when played instead of lost',()=>{
  const run=encounterFixture('thetwins','BGL2');
  const nerves={id:'RV06',key:run.nextKey++};
  run.combat.heroes[0].hand=[nerves];
  const waiting=play(run,'RV11');
  assert.equal(waiting.combat.prompt?.label,'Play Nerves of Steel instead?');
  const played=dispatch(waiting,{type:'choose-effect',option:0});
  const events=played.combat.motionEvents.filter(event=>event.id>waiting.combat.motionSerial);
  const cardEvents=events.filter(event=>event.art[0]?.key===nerves.key);
  assert.deepEqual(cardEvents.map(({mode,from,to})=>[mode,from,to]),[
    ['play-stage','loss:0','hero:0'],
    ['play-land','hero:0',`played:0:${nerves.key}`]
  ]);
  const gain=events.find(event=>event.mode==='gain'&&event.art[0]?.name==='block');
  assert.ok(gain&&cardEvents[0].id<gain.id&&gain.id<cardEvents[1].id);
  assert.ok(played.combat.heroes[0].played.some(card=>card.key===nerves.key));
  assert.ok(!played.combat.heroes[0].loss.some(card=>card.key===nerves.key));

  const lost=dispatch(waiting,{type:'choose-effect',option:1});
  assert.ok(lost.combat.heroes[0].loss.some(card=>card.key===nerves.key));
  assert.ok(!lost.combat.motionEvents.some(event=>event.id>waiting.combat.motionSerial&&event.art[0]?.key===nerves.key));
});

test("Death’s Breath offers Nerves of Steel and counts only cards actually lost",()=>{
  const run=encounterFixture('thetwins','BGL2');
  const actor=run.combat.heroes[0];
  const nerves={id:'RV06',key:run.nextKey++};
  const strike={id:'strike',key:run.nextKey++};
  actor.hand=[nerves,strike];
  actor.tokens={};
  const enemy=run.combat.enemies[0];
  enemy.tokens={};
  enemy.hp=20;
  const waiting=play(run,'RV20',{target:enemy.id});
  assert.equal(waiting.combat.prompt?.label,'Play Nerves of Steel instead?');

  const played=dispatch(waiting,{type:'choose-effect',option:0});
  assert.ok(played.combat.heroes[0].played.some(card=>card.key===nerves.key));
  assert.deepEqual(played.combat.heroes[0].loss.map(card=>card.key),[strike.key]);
  assert.equal(played.combat.enemies.find(foe=>foe.id===enemy.id).hp,16);

  const lost=dispatch(waiting,{type:'choose-effect',option:1});
  assert.deepEqual(lost.combat.heroes[0].loss.map(card=>card.key),[nerves.key,strike.key]);
  assert.equal(lost.combat.enemies.find(foe=>foe.id===enemy.id).hp,15);
});

test("Death’s Breath forecasts the damage range across Nerves of Steel choices",()=>{
  const run=encounterFixture('thetwins','BGL2');
  const actor=run.combat.heroes[0];
  const breath={id:'RV20',key:run.nextKey++};
  actor.hand=[breath,...['RV06','strike','RV06'].map(id=>({id,key:run.nextKey++}))];
  actor.floating=3;
  actor.tokens={};
  const enemy=run.combat.enemies[0];
  enemy.tokens={};
  enemy.hp=20;
  const command={type:'play',hero:0,key:breath.key,target:enemy.id};
  const forecast=forecastCard(run,command);
  const damage=forecast.changes.find(change=>change.id==='target:'+enemy.id);
  assert.equal(damage.minDamage,4);
  assert.equal(damage.damage,6);
  assert.equal(forecast.followUp,'Play Nerves of Steel instead?');
  assert.ok(forecast.preselectable);
  assert.equal(forecastCard(run,command,[],undefined,true).changes.some(change=>change.damage!==undefined),false);
  assert.equal(enemy.hp,20);
  assert.equal(actor.hand.length,4);

  enemy.tokens.stealth=1;
  const uncertain=forecastCard(run,command).changes.find(change=>change.id==='target:'+enemy.id);
  assert.equal(uncertain.minDamage,0);
  assert.equal(uncertain.damage,6);
  assert.ok(uncertain.chance>0&&uncertain.chance<1);
});

test('Auto Ready waits for usable Energy, free cards, activations, and movement',()=>{
  const run=encounterFixture('thetwins','MAL2');
  const actor=run.combat.heroes[0];
  actor.hand=[{id:'strike',key:run.nextKey++}];
  actor.energy=[{id:'basic',ready:false}];
  actor.floating=0;
  actor.tokens={};
  actor.played=[];
  assert.equal(canAutoReady(run,0),true);

  actor.energy[0].ready=true;
  assert.equal(canAutoReady(run,0),false);
  actor.energy[0].ready=false;
  actor.floating=1;
  assert.equal(canAutoReady(run,0),false);
  actor.floating=0;

  actor.hand.push({id:'TC01',key:run.nextKey++});
  assert.equal(canAutoReady(run,0),false);
  actor.hand.pop();
  actor.played.push({id:'TC01',ready:true,key:run.nextKey++});
  assert.equal(canAutoReady(run,0),false);
  actor.played.pop();
  actor.tokens.move=1;
  assert.equal(canAutoReady(run,0),false);
});

test('Auto Ready can close a turn with only plain Energy remaining',()=>{
  const run=encounterFixture('thetwins','MAL2');
  const actor=run.combat.heroes[0];
  actor.hand=[];
  actor.energy=[{id:'basic',ready:true}];
  actor.floating=2;
  actor.tokens={};
  actor.played=[];
  assert.equal(canAutoReady(run,0),true);

  const relic={id:'R016',type:'relic',ready:true};
  actor.energy.push(relic);
  assert.equal(canAutoReady(run,0),false);
  relic.ready=false;
  assert.equal(canAutoReady(run,0),true);

  actor.tokens.move=1;
  assert.equal(canAutoReady(run,0),false);
});

test('Turn close activates Warding Web and other plain Energy once before enemy actions',()=>{
  for (const preference of [false,true]) {
    const state=encounterFixture('thetwins','BGL2',[{id:'adept',mentor:'shifter'}]);
    const actor=state.combat.heroes[0];
    const source=(id,type='relic',ready=true)=>({id,type,ready,key:state.nextKey++});
    const web=source('R004'), basic=source('basic','basic'), spent=source('R002','relic',false);
    const alternatives=[source('R005'),source('R007'),source('R010')];
    actor.energy=[web,basic,spent,...alternatives];
    actor.energyDeck=[];
    actor.hand=[];
    actor.tokens={};
    actor.floating=2;
    for (const foe of state.combat.enemies) foe.intentions=[];
    assert.equal(relics[web.id].name,'Warding Web');
    assert.equal(canBatchActivate(web),true);
    assert.deepEqual(relics[web.id].refreshed,[['gain','ward',1,undefined]]);
    const stats=state.stats.detail.fights.at(-1).party[0];
    const next=dispatch(state,{type:'end'},{autoActivateEnergy:[preference]});
    assert.equal(next.combat.round,state.combat.round+1);
    assert.equal(next.stats.turns,state.stats.turns+1);
    assert.equal(next.combat.prompt,null);
    const events=next.combat.motionEvents.filter(event=>event.id>state.combat.motionSerial);
    const enemyAt=events.findIndex(event=>event.mode==='turn-banner'&&event.art[0].team==='enemy');
    const heroAt=events.findIndex(event=>event.mode==='turn-banner'&&event.art[0].team==='hero');
    const gains=events.slice(0,enemyAt).filter(event=>event.mode==='energy-gain');
    assert.deepEqual(gains.map(event=>event.from),[web,basic].map(card=>`energy:0:${card.key}`));
    assert.ok(gains.every(event=>event.art[0].activated&&event.art[0].amount===1&&
      event.art[0].before.available===event.art[0].after.available));
    const refreshAt=events.findIndex(event=>event.mode==='card-trigger'&&event.from===`energy:0:${web.key}`);
    assert.ok(enemyAt<heroAt&&heroAt<refreshAt);
    const current=next.combat.heroes[0];
    assert.equal(current.tokens.ward,1);
    assert.equal(current.energy.find(card=>card.key===web.key).ready,!preference);
    assert.ok(alternatives.every(card=>current.energy.find(source=>source.key===card.key).ready));
    assert.equal(current.floating,preference?3:0);
    assert.equal(next.stats.detail.fights.at(-1).party[0].unusedEnergy,(stats.unusedEnergy??0)+supply(actor));
  }
});

test('Turn close waits for its end choice and activates each seat’s eligible Energy at party close',()=>{
  const state=encounterFixture('thetwins','BGL2',duo);
  const [first,second]=state.combat.heroes;
  const web=()=>({id:'R004',type:'relic',ready:true,key:state.nextKey++});
  const firstWeb=web(), secondWeb=web();
  first.energy.push(firstWeb);
  second.energy.push(secondWeb);
  // Exhaustion permits using in-play Energy under the standard rules.
  state.party[1].hp=0;
  first.hand=[{id:'strike',key:state.nextKey++}];
  for (const foe of state.combat.enemies) foe.intentions=[];
  const waiting=dispatch(state,{type:'end'});
  assert.equal(waiting.combat.round,state.combat.round);
  assert.equal(waiting.combat.prompt.source,'Reaver’s Fervor');
  assert.ok([firstWeb,secondWeb].every((web,seat)=>waiting.combat.heroes[seat].energy.find(source=>source.key===web.key).ready));
  assert.throws(()=>dispatch(waiting,{type:'end'}),/Resolve the current card choice first/);
  const next=dispatch(JSON.parse(JSON.stringify(waiting)),{type:'choose-effect',option:waiting.combat.prompt.choices.length-1});
  const events=next.combat.motionEvents.filter(event=>event.id>waiting.combat.motionSerial);
  const close=events.findIndex(event=>event.mode==='turn-banner'&&event.art[0].team==='enemy');
  for (const [seat,web] of [firstWeb,secondWeb].entries()) {
    assert.equal(events.slice(0,close).filter(event=>event.mode==='energy-gain'&&event.from===`energy:${seat}:${web.key}`).length,1);
  }
  assert.equal(next.combat.round,state.combat.round+1);
  assert.equal(next.stats.turns,state.stats.turns+1);
});

test('Auto Ready skips a hand with no playable cards even when Energy remains',()=>{
  const run=encounterFixture('thetwins','MAL2');
  const actor=run.combat.heroes[0];
  actor.hand=['RV20','PF17'].map(id=>({id,key:run.nextKey++}));
  actor.energy=[{id:'basic',ready:true}];
  actor.floating=0;
  actor.tokens={};
  actor.played=[];
  assert.equal(playability(run,0,actor.hand[0]),'Requires more Energy');
  assert.equal(playability(run,0,actor.hand[1]),'Wrong hero rank');
  assert.equal(canAutoReady(run,0),true);

  actor.hand.push({id:'TC01',key:run.nextKey++});
  assert.equal(canAutoReady(run,0),false);
  actor.hand.pop();
  actor.tokens.move=1;
  assert.equal(canAutoReady(run,0),false);
});

test('Second Wind waits on the stack while Charged Thread pays for it',()=>{
  for (const reserve of [false,true]) {
    const run=encounterFixture('thetwins','BGL2');
    const actor=run.combat.heroes[0];
    const entry={id:'RV05',key:run.nextKey++};
    actor.hand=[entry];
    actor.energy=[{id:'R015',key:run.nextKey++,type:'relic',ready:true}];
    actor.floating=0;
    actor.mana=1;
    run.party[0].hp=8;
    const command={type:'play',hero:0,key:entry.key,target:null};
    const payment=reserve?reserveCardPayment(run,command):undefined;
    const serial=run.combat.motionSerial;
    const waiting=dispatch(run,command,{payment});
    assert.equal(waiting.combat.prompt.source,'Charged Thread');
    assert.equal(waiting.party[0].hp,8);
    assert.ok(!waiting.combat.heroes[0].hand.length);
    assert.ok(!waiting.combat.heroes[0].played.some(card=>card.key===entry.key));
    const events=waiting.combat.motionEvents.filter(event=>event.id>serial);
    const original=events.find(event=>event.mode==='play-stage'&&event.art[0].key===entry.key);
    const pay=events.find(event=>event.mode==='energy-gain');
    const copy=events.find(event=>event.mode==='play-stage'&&event.art[0].copy);
    assert.ok(original.id<pay.id&&pay.id<copy.id);
    assert.equal(copy.art[0].sideways,true);
    assert.equal(resolvingCards(waiting.combat).find(card=>card.key===copy.art[0].key).active,true);
    assert.equal(resolvingCards(waiting.combat).find(card=>card.key===entry.key).active,false);
    assert.ok(!events.some(event=>event.mode==='play-focus'));
    const after=dispatch(waiting,{type:'choose-effect',option:0});
    assert.equal(after.party[0].hp,9);
    const finished=after.combat.motionEvents;
    const fade=finished.find(event=>event.mode==='play-land'&&event.art[0].key===copy.art[0].key);
    const focus=finished.find(event=>event.mode==='play-focus'&&event.art[0].key===entry.key);
    const heal=finished.find(event=>event.mode==='hp'&&event.art[0].label==='+1 HP');
    assert.ok(fade.id<focus.id&&focus.id<heal.id);
  }
});

test('Tidecaller’s Ease stages an Energy copy through targeting and push choices',()=>{
  const state=encounterFixture('thetwins','BGL2',[{id:'lightbringer',mentor:'tidecaller'}]);
  const actor=state.combat.heroes[0];
  const source=actor.energy.find(card=>card.id==='tidecaller');
  actor.discard=actor.draw.splice(0);
  const triggered=dispatch(state,{type:'debug',action:'draw',hero:0,count:1},{allowDebug:true});
  assert.equal(triggered.combat.prompt.source,'Tidecaller’s Ease');
  const staged=triggered.combat.motionEvents.find(event=>event.mode==='play-stage'&&event.from===`energy:0:${source.key}`);
  assert.equal(staged.art[0].copy,true);
  const choose=(run,label)=>dispatch(run,{type:'choose-effect',option:run.combat.prompt.choices.findIndex(([name])=>name===label)});
  const target=triggered.combat.prompt.choices.findIndex(([,step])=>step[2]===triggered.combat.enemies[0].id);
  const push=dispatch(triggered,{type:'choose-effect',option:target});
  assert.ok(push.combat.prompt.choices.some(([label])=>label==='Toward Long'));
  const second=choose(push,'Toward Long');
  assert.equal(second.combat.contexts[second.combat.prompt.context].stagedTrigger.key,staged.art[0].key);
  const resolved=choose(second,'Skip');
  assert.equal(resolved.combat.prompt,null);
  assert.equal(resolved.combat.motionEvents.filter(event=>event.mode==='play-stage'&&event.art[0]?.key===staged.art[0].key).length,1);
  assert.ok(resolved.combat.motionEvents.some(event=>event.mode==='play-land'&&event.art[0]?.key===staged.art[0].key));
});

test('RED reshuffles credit Tidecaller’s Ease damage and final kills without counting the free draw',()=>{
  const run=encounterFixture('livingarmor','MAL2',[{id:'crow',mentor:'tidecaller'}]);
  const actor=run.combat.heroes[0];
  actor.energy=actor.energy.filter(source=>source.id!=='R012');
  const enemy=run.combat.enemies[0];
  run.combat.enemies=[enemy];
  run.combat.location.hp=0;
  enemy.hp=1;
  enemy.intentions=[];
  actor.discard.push(...actor.draw.splice(0));
  const opening=dispatch(run,{type:'end'});
  const ended=resolveChoices(opening);
  assert.equal(ended.phase,'rewards');
  const fight=ended.stats.detail.fights.at(-1);
  assert.equal(fight.damageDealt,1);
  assert.equal(fight.party[0].kills,1);
  assert.equal(fight.enemies[enemy.kind].defeated,1);
  assert.equal(fight.enemyInstances[enemy.id].hpLost,1);
  assert.equal(fight.overkillDamage,1);
  const ease=fight.heroicUses.find(row=>row.id==='tidecaller');
  assert.equal(ease.damage,1);
  assert.equal(ease.kills,1);
  assert.equal(fight.actionTotals.Draw,undefined);
  assert.equal(fight.actionTotals['Refresh Energy'],undefined);
  assert.deepEqual(fight.actionTotals['Deal True Damage'],{count:1,value:1});
});

test('enemy motion targets an entire rank, including empty ranks, and skips missing Tactical actions', () => {
  const party=[...duo,{id:'adept',rank:0},{id:'crow',rank:2},{id:'lightbringer',rank:1}];
  let state=encounterFixture('hobgoblin','BGL2',party);
  const foe=state.combat.enemies.find(actor=>actor.kind.startsWith('BG07'));
  const grunt=state.combat.enemies.find(actor=>actor.kind==='BG06');
  for (const actor of state.combat.enemies) actor.intentions=actor===foe?[0,2]:[];
  for (const [index,hero] of state.party.entries()) {
    hero.rank=index<2?0:1;
    hero.hp=100;
  }
  const serial=state.combat.motionSerial;
  state=resolveChoices(dispatch(state,{type:'end'}));
  const events=state.combat.motionEvents.filter(event=>event.id>serial);
  assert.deepEqual(events.filter(event=>event.mode==='attack').map(event=>event.to),['rank:0','rank:2']);
  assert.deepEqual(events.filter(event=>event.mode==='hp'&&event.art[0].impact?.rank==='rank:0').map(event=>event.from),['hero:0','hero:1']);
  assert.ok(events.every(event=>event.mode!=='hp'||event.art[0].impact?.rank!=='rank:2'));
  const tactical=events.filter(event=>event.mode==='enemy-step'&&event.art[0].label==='Tactical');
  assert.ok(tactical.some(event=>event.from==='target:'+grunt.id));
  assert.ok(tactical.every(event=>event.from!=='target:'+foe.id));
});

test('Tactical summons play before innate tokens and the next Tactical action', () => {
  const state=encounterFixture('balefulspirit','CRL2');
  const spirit=state.combat.enemies.find(foe=>foe.kind==='UW01');
  for (const foe of state.combat.enemies) foe.intentions=[];
  const serial=state.combat.motionSerial;
  const result=resolveChoices(dispatch(state,{type:'end'}));
  const events=result.combat.motionEvents.filter(event=>event.id>serial);
  const focus=events.findIndex(event=>event.mode==='enemy-step'&&event.from==='target:'+spirit.id);
  const summon=events.findIndex(event=>event.mode==='summon');
  const innate=events.findIndex(event=>event.mode==='gain'&&event.to===events[summon].to);
  const location=events.findIndex(event=>event.mode==='enemy-step'&&event.from==='target:location');
  const next=events.findIndex(event=>event.mode==='turn-banner'&&event.art[0].team==='hero');
  assert.ok(focus>=0&&focus<summon&&summon<innate&&innate<location&&location<next);
});

test('a Blind enemy spends attack tokens against an empty rank without drawing a hit check', () => {
  for (const occupied of [false,true]) {
    const state=encounterFixture('thetwins','BGL2');
    const [foe]=state.combat.enemies;
    const hero=state.party[0];
    const rank=occupied?hero.rank:(hero.rank+1)%3;
    for (const enemy of state.combat.enemies) enemy.intentions=enemy===foe?[rank]:[];
    foe.tokens={blind:1,strength:1};
    const card={id:'TC04',hit:'Hit'};
    state.main=[card];
    state.mainDiscard=[];
    const serial=state.combat.motionSerial;
    const next=resolveChoices(dispatch(state,{type:'end'}));
    const events=next.combat.motionEvents.filter(event=>event.id>serial);
    assert.deepEqual(next.main,occupied?[]:[card]);
    assert.deepEqual(next.mainDiscard,occupied?[card]:[]);
    assert.equal(events.filter(event=>event.mode==='check').length,Number(occupied));
    const attack=events.find(event=>event.mode==='attack'&&event.to===`rank:${rank}`);
    const consumed=events.find(event=>event.mode==='battle-token-update'&&event.from===`target:${foe.id}`);
    assert.ok(attack&&consumed&&consumed.id>attack.id);
    assert.equal(Boolean(attack.art[0].empty),!occupied);
    assert.deepEqual(consumed.art[0].after,{blind:0,strength:0});
  }
});

test('Tome of Slicing Fire offers its optional HP cost before enemy targeting', () => {
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const index=actor.energy.length;
  actor.energy.push({id:'R016',type:'relic',name:'Tome of Slicing Fire',ready:true});
  const cost=dispatch(state,{type:'activate',hero:0,index});
  assert.equal(cost.combat.prompt.label,'Lose 1 HP?');
  assert.equal(cost.combat.prompt.source,'Tome of Slicing Fire');
  assert.equal(cost.party[0].hp,10);
  const skipped=dispatch(cost,{type:'choose-effect',option:1});
  assert.equal(skipped.combat.prompt,null);
  assert.equal(skipped.party[0].hp,10);
  assert.equal(skipped.combat.enemies[0].tokens.bleed??0,0);
  const accepted=dispatch(cost,{type:'choose-effect',option:0});
  assert.equal(accepted.combat.prompt.label,'Choose an enemy');
  assert.equal(accepted.party[0].hp,9);
  const target=accepted.combat.prompt.choices[0][1][2];
  const resolved=dispatch(accepted,{type:'choose-effect',option:0});
  assert.equal(resolved.combat.enemies.find(enemy=>enemy.id===target).tokens.bleed,1);
});

test('hero selection resolves automatically for a sole eligible recipient and remains a choice with two', () => {
  const soloFight=encounterFixture('thetwins','BGL2');
  soloFight.party[0].hp=7;
  const healed=play(soloFight,'mend',{target:null});
  assert.equal(healed.combat.prompt,null);
  assert.equal(healed.party[0].hp,8);

  const duoFight=encounterFixture('thetwins','BGL2',duo);
  duoFight.party.forEach(hero=>{hero.hp=7;});
  const choice=play(duoFight,'mend',{target:null});
  assert.equal(choice.combat.prompt.label,'Choose a hero');
  assert.deepEqual(choice.combat.prompt.choices.map(([name])=>name),['Reaver','Tidecaller']);
  const buff=play(soloFight,'LB09',{target:null,x:1});
  assert.equal(buff.combat.prompt,null);
  assert.equal(buff.combat.heroes[0].tokens.strength,1);
});

test('automatic payment saves activation relics until needed and forecasts separate relic choices', () => {
  const fight=encounterFixture('thetwins','BGL2');
  const actor=fight.combat.heroes[0];
  const [first,second]=fight.combat.enemies;
  first.tokens={};

  const entry={id:'strike',key:fight.nextKey++};
  actor.hand=[entry];
  actor.energy=[{id:'R016',name:'Tome of Slicing Fire',ready:true},{id:'basic',name:'Basic Energy',ready:true}];
  actor.floating=0;
  const command={type:'play',hero:0,key:entry.key,target:first.id};
  const normal=dispatch(fight,command);
  assert.deepEqual(normal.combat.heroes[0].energy.map(source=>source.ready),[true,false]);
  assert.equal(normal.combat.enemies[0].hp,first.hp-1);
  assert.equal(normal.combat.prompt,null);

  actor.energy[1].ready=false;
  const forecast=forecastCard(fight,command);
  assert.equal(forecast.changes.find(change=>change.target).damage,1);
  assert.deepEqual(forecast.activations,[{name:'Tome of Slicing Fire',description:'Lose 1 HP to apply Bleed to a chosen enemy.'}]);
  assert.equal(fight.combat.enemies[0].hp,first.hp);

  const paying=dispatch(fight,command);
  assert.equal(paying.combat.prompt.label,'Lose 1 HP?');
  assert.equal(paying.combat.enemies[0].hp,first.hp);
  assert.equal(paying.combat.heroes[0].played.length,0);
  const targeting=dispatch(paying,{type:'choose-effect',option:0});
  assert.equal(targeting.party[0].hp,9);
  const target=targeting.combat.prompt.choices.findIndex(choice=>choice[1][2]===second.id);
  const resolved=dispatch(targeting,{type:'choose-effect',option:target});
  assert.equal(resolved.combat.enemies[1].tokens.bleed,1);
  assert.equal(resolved.combat.enemies[1].hp,second.hp);
  assert.equal(resolved.combat.enemies[0].hp,first.hp-1);
  assert.equal(resolved.combat.heroes[0].played[0].id,'strike');
  const skipped=dispatch(paying,{type:'choose-effect',option:1});
  assert.equal(skipped.combat.enemies[0].hp,first.hp-1);
  assert.equal(skipped.party[0].hp,10);
});

test('either/or Relics can grant a token or floating Energy, while auto-pay uses Energy', () => {
  for (const [id,token] of [['R005','tough'],['R009','keen']]) {
    const state=encounterFixture('thetwins','BGL2');
    const actor=state.combat.heroes[0];
    actor.energy=[{id,type:'relic',ready:true}];
    actor.tokens={};
    const pending=dispatch(state,{type:'activate',hero:0,index:0});
    assert.equal(pending.combat.prompt.choices.length,2);
    const energy=dispatch(pending,{type:'choose-effect',option:0}).combat.heroes[0];
    const gain=dispatch(pending,{type:'choose-effect',option:1}).combat.heroes[0];
    assert.equal(energy.floating,1);
    assert.equal(energy.tokens[token],undefined);
    assert.equal(gain.floating,0);
    assert.equal(gain.tokens[token],1);
    assert.equal(gain.energy[0].ready,false);
    const card={id:'strike',key:state.nextKey++};
    actor.hand=[card];
    const played=dispatch(state,{type:'play',hero:0,key:card.key,target:state.combat.enemies[0].id});
    assert.equal(played.combat.prompt,null);
    assert.equal(played.combat.heroes[0].floating,0);
    assert.equal(played.combat.heroes[0].energy[0].ready,false);
  }
});

test('manual and RED refreshes resolve Relic triggers before later queued effects', () => {
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const entry={id:'AD09',key:state.nextKey++};
  actor.hand=[entry];
  actor.energy=[{id:'R001',type:'relic',ready:false},{id:'R007',type:'relic',ready:false}];
  actor.infiniteEnergy=true;
  actor.floating=2;
  const played=dispatch(state,{type:'play',hero:0,key:entry.key,target:null,x:2});
  assert.equal(played.combat.heroes[0].focus,2);
  assert.equal(played.combat.prompt,null);
  assert.ok(played.combat.enemies.every(foe=>!foe.tokens.mark));
  const activated=dispatch(played,{type:'activate',hero:0,index:1});
  assert.equal(activated.combat.heroes[0].floating,played.combat.heroes[0].floating+1);
  assert.equal(activated.combat.prompt.source,'Half-Marked Staff');
  const marked=dispatch(activated,{type:'choose-effect',option:0});
  assert.equal(marked.combat.enemies[0].tokens.mark,1);
  assert.equal(marked.combat.prompt,null);
  assert.deepEqual(marked.stats.detail.fights.at(-1).party[0].actionTotals['Refresh Energy'],{count:1,value:2,outsideRedCount:1,outsideRedValue:2});

  const red=encounterFixture('thetwins','BGL2',duo);
  red.combat.enemies.forEach(foe=>{foe.intentions=[];});
  const hero=red.combat.heroes[0];
  hero.energy=[{id:'R007',type:'relic',ready:false},{id:'R006',type:'relic',ready:false},
    {id:'R001',type:'relic',ready:true},{id:'R004',type:'relic',ready:false}];
  hero.energyDeck=['R005'];
  hero.hand=[];
  hero.played=[{id:'SS05',ready:false,key:red.nextKey++}];
  const before=hero.focus;
  const opening=dispatch(red,{type:'end'});
  assert.equal(opening.combat.round,2);
  assert.equal(opening.combat.prompt,null);
  assert.ok(opening.combat.enemies.every(foe=>!foe.tokens.mark));
  const resolved=opening;
  const after=resolved.combat.heroes[0];
  assert.ok(after.energy.every(source=>source.ready));
  assert.equal(after.tokens.move,1);
  assert.equal(after.tokens.tough,1);
  assert.equal(after.tokens.ward,1);
  assert.equal(after.focus,before+1);
  assert.equal(after.hand.length,5);
  const totals=resolved.stats.detail.fights.at(-1).party[0].actionTotals;
  for (const action of ['Refresh Energy','Refresh Ability','Draw','Play Energy']) {
    assert.equal(totals[action],undefined,action);
  }
  assert.deepEqual(totals['Gain Token'],{count:4,value:4});
  assert.equal(totals['Apply Token'],undefined);
  assert.equal(resolved.stats.detail.fights.at(-1).party[0].heroTokenGains.move,1);
  const stats=marked.stats.detail.fights.at(-1);
  assert.equal(stats.tokensApplied.mark,1);
  assert.deepEqual(stats.relics.find(row=>row.id==='R007').tokensCreated,{mark:1});
});

test('Pathfinder’s upgraded Perception draws when Sustains and Enhancements are in a hand without Aggressive cards',()=>{
  for (const [last,expected] of [['AD01',6],['strike',5]]) {
    const state=encounterFixture('thetwins','BGL2',[{id:'pathfinder',mentor:'shifter',rank:1}]);
    for (const foe of state.combat.enemies) foe.intentions=[];
    const actor=state.combat.heroes[0];
    actor.energy=actor.energy.filter(source=>source.id!=='R012');
    actor.energy.find(source=>source.id==='pathfinder').upgraded=true;
    actor.hand=[];
    actor.draw=['defend',last,'SS03','PF17','mend','defend'].map(id=>({id,key:state.nextKey++}));
    const next=resolveChoices(dispatch(state,{type:'end'}));
    assert.equal(next.combat.heroes[0].hand.length,expected,last);
  }
});

test('Crow’s Acuity counts Mark toward two negative tokens for each enemy',()=>{
  const run=encounterFixture('thetwins','BGL2',[{id:'crow',mentor:'lightbringer',rank:0}]);
  run.combat.enemies.forEach((enemy,index)=>{
    enemy.intentions=[];
    enemy.tokens=index===0?{mark:1,vulnerable:1}:{mark:1};
  });
  run.combat.heroes[0].energy=run.combat.heroes[0].energy.filter(source=>source.id!=='R012');
  run.party[0].hp=10;
  const serial=run.combat.motionSerial;
  const next=resolveChoices(dispatch(run,{type:'end'}));
  const events=next.combat.motionEvents.filter(event=>event.id>serial);
  const draws=events.filter(event=>event.mode==='deal'&&event.from==='draw:0');
  assert.equal(draws.length,6);
  const acuity=events.find(event=>event.mode==='card-trigger'&&event.art[0]?.name==='Crow Heroic Energy');
  assert.ok(acuity&&acuity.id<draws.at(-1).id);
});

test('Arcane Brilliance waits for an Aggressive or Tactical card and skips Curses and Sustains',()=>{
  let state=encounterFixture('thetwins','BGL2');
  state.combat.heroes[0].played=[{id:'SS01',key:state.nextKey++}];
  assert.equal(cards.curse.type,'Curse');
  assert.equal(cards.AD03.type,'Sustain');
  state=play(state,'curse');
  assert.ok(!state.combat.heroes[0].brilliance);
  state=play(state,'AD03');
  assert.ok(!state.combat.heroes[0].brilliance);
  const brilliance=state.combat.heroes[0].played.find(entry=>entry.id==='SS01');
  const pulses=run=>run.combat.motionEvents.filter(event=>event.mode==='card-trigger'&&event.from===`played:0:${brilliance.key}`);
  assert.equal(pulses(state).length,0);
  const serial=state.combat.motionSerial;
  state=play(state,'defend');
  const events=state.combat.motionEvents.filter(event=>event.id>serial);
  const [original,copy]=events.filter(event=>event.mode==='play-stage'&&event.art[0].name==='Defend');
  assert.equal(original.art[0].copy,undefined);
  assert.equal(copy.art[0].copy,true);
  const originalFocus=events.find(event=>event.mode==='play-focus'&&event.art[0].key===original.art[0].key);
  const copyFocus=events.find(event=>event.mode==='play-focus'&&event.art[0].key===copy.art[0].key);
  assert.ok(copy.id<originalFocus.id&&originalFocus.id<copyFocus.id);
  assert.equal(pulses(state).length,1);
  assert.equal(state.combat.heroes[0].brilliance,true);
  assert.equal(state.combat.heroes[0].tokens.tough,2);
  assert.equal(pulses(play(state,'defend')).length,1);
});

test('foreign and copied attacks identify their exact source card for motion',()=>{
  const run=encounterFixture('thetwins','BGL2',[{id:'crow',mentor:'shifter',rank:0}]);
  const actor=run.combat.heroes[0];
  actor.played.push({id:'SS01',key:run.nextKey++,ready:true});
  actor.tokens={};
  const [foe]=run.combat.enemies;
  Object.assign(foe,{hp:30,slot:0,tokens:{}});
  const serial=run.combat.motionSerial;
  const resolved=play(run,'RV15',{target:foe.id});
  const attacks=resolved.combat.motionEvents.filter(event=>event.id>serial&&event.mode==='sword-attack');
  assert.equal(run.party[0].id,'crow');
  assert.deepEqual(attacks.map(event=>[event.from,event.art[0].attackCard]),[['hero:0','RV15'],['hero:0','RV15']]);
  assert.equal(cardEffectIndex({cardHero:cards[attacks[0].art[0].attackCard].family}),cardEffectIndex({cardHero:'Reaver'}));
  assert.notEqual(cardEffectIndex({cardHero:'Reaver'}),cardEffectIndex({cardHero:'Crow'}));
  const points={from:{x:0,y:0},to:{x:100,y:20},elapsedMs:0};
  assert.equal(drawCardAttack({}, {...points,cardHero:'Reaver'}),true);
  for (const fallback of [{isStrike:true},{isEnemy:true},{cardHero:'Unknown'},{cardHero:undefined}]) {
    assert.equal(drawCardAttack({}, {...points,cardHero:'Reaver',...fallback}),false);
  }
});

test('Arcane Brilliance checks each attack against the Stealth that remains',()=>{
  for (const stealth of [1,2]) {
    const run=encounterFixture('thetwins','BGL2');
    const actor=run.combat.heroes[0];
    actor.played.push({id:'SS01',key:run.nextKey++,ready:true});
    actor.tokens={};
    const foe=run.combat.enemies[0];
    foe.hp=foe.max=30;
    foe.tokens={stealth};
    run.main=[{id:'TC04',hit:'Crit'},{id:'RV05',hit:'Miss'}];
    run.mainDiscard=[];
    const serial=run.combat.motionSerial;
    const resolved=play(run,'strike',{target:foe.id});
    assert.equal(resolved.combat.prompt,null);
    const events=resolved.combat.motionEvents.filter(event=>event.id>serial);
    const checks=events.filter(event=>event.mode==='check');
    const attacks=events.filter(event=>event.mode==='sword-attack');
    assert.deepEqual(attacks.map(event=>event.art[0].attackCard),['strike','strike']);
    assert.equal(checks.length,stealth);
    assert.equal(checks[0].art[0].checkResult,'miss');
    assert.ok(checks[0].id<attacks[0].id);
    if(stealth===2) {
      assert.equal(checks[1].art[0].checkResult,'crit');
      assert.notEqual(checks[0].art[0].playKey,checks[1].art[0].playKey);
      assert.ok(attacks[0].id<checks[1].id&&checks[1].id<attacks[1].id);
    }
    assert.deepEqual(resolved.mainDiscard.map(card=>card.hit),stealth===1?['Miss']:['Miss','Crit']);
    const target=resolved.combat.enemies.find(enemy=>enemy.id===foe.id);
    assert.equal(target.tokens.stealth,0);
    assert.equal(target.hp,29);
  }
});

test('card forecasts name a triggered Stance and tie its damage to the affected enemy',()=>{
  const run=encounterFixture('thetwins','BGL2');
  const actor=run.combat.heroes[0];
  const stance={id:'ADa2',key:run.nextKey++};
  actor.played=[stance];
  actor.energy=[];
  actor.floating=10;
  actor.hand=[{id:'SH17',key:run.nextKey++}];
  const [target,inactive]=run.combat.enemies;
  Object.assign(target,{tokens:{},hp:20});
  Object.assign(inactive,{dead:true,hp:0});
  const preview=forecastCard(run,{type:'play',hero:0,key:actor.hand[0].key,target:target.id});
  assert.deepEqual(preview.triggers,[{name:'Stance of Fury II',slot:`played:0:${stance.key}`}]);
  const change=preview.changes.find(change=>change.id===`target:${target.id}`);
  assert.deepEqual(change.sources,{damage:['Stance of Fury II']});
  assert.ok(change.damage>0);
});

test('Arcane Brilliance asks for a new enemy after the original target dies',()=>{
  for (const location of ['BGL2','MAL2']) {
    const run=encounterFixture('thetwins',location);
    const actor=run.combat.heroes[0];
    actor.played.push({id:'SS01',key:run.nextKey++,ready:true});
    actor.tokens={};
    const [first,survivor]=run.combat.enemies;
    first.slot=0;
    first.hp=1;
    first.tokens={};
    survivor.slot=4;
    survivor.hp=survivor.max=30;
    survivor.tokens={stealth:1};
    run.main=[{id:'TC04',hit:'Crit'}];
    run.mainDiscard=[];
    const pending=play(run,'strike',{target:first.id});
    assert.equal(pending.combat.enemies[0].hp,0);
    assert.equal(pending.combat.enemies[1].hp,30);
    assert.equal(pending.main.length,1);
    if (location==='MAL2') {
      assert.equal(pending.combat.prompt,null);
      continue;
    }
    const {prompt}=pending.combat;
    assert.equal(prompt.source,'Arcane Brilliance · Strike');
    assert.deepEqual(prompt.choices.map(([,step])=>step),[['set','target',survivor.id]]);
    assert.match(enemyPromptLabel(pending),/^Choose an enemy to/);
    assert.equal(resolvingCards(pending.combat).filter(card=>card.active)[0].name,'Strike');
    const resolved=dispatch(pending,{type:'choose-effect',option:0});
    assert.equal(resolved.combat.enemies[1].hp,29);
    assert.deepEqual(resolved.mainDiscard.map(card=>card.hit),['Crit']);
    assert.equal(resolved.combat.prompt,null);
  }
});

test('Plague Wind keeps its paid X on a replay or an Arcane Brilliance copy',()=>{
  for (const double of [false,true]) {
    const run=encounterFixture('thetwins','BGL2');
    const actor=run.combat.heroes[0];
    const [first,second]=run.combat.enemies;
    Object.assign(first,{slot:0,tokens:{}});
    Object.assign(second,{slot:1,tokens:{}});
    actor.played=double?[{id:'SS01',key:run.nextKey++}]:[];
    actor.floating=5;
    const played=play(run,'CW13',{target:first.id,x:4});
    if (!double) {
      assert.equal(played.combat.enemies[0].tokens.poison,5);
      const saved=JSON.parse(JSON.stringify(played));
      saved.combat.heroes[0].played=saved.combat.heroes[0].played.filter(entry=>entry.id!=='CW13');
      const pending=play(saved,'PF14');
      const option=pending.combat.prompt.choices.findIndex(([,step])=>step[2]===second.id);
      const replay=dispatch(pending,{type:'choose-effect',option});
      assert.equal(replay.combat.heroes[0].floating,0);
      assert.equal(replay.combat.enemies[1].tokens.poison,5);
    } else {
      assert.equal(played.combat.prompt,null);
      assert.equal(played.combat.heroes[0].floating,1);
      assert.equal(played.combat.enemies[0].tokens.poison,10);
      assert.equal(played.combat.enemies[1].tokens.poison,undefined);
    }
  }
});

test('Dash can choose a different token when replayed or played twice',()=>{
  const choose=(state,token)=>dispatch(state,{type:'choose-effect',
    option:state.combat.prompt.choices.findIndex(([,step])=>step[1]===token)});
  for (const double of [false,true]) {
    const run=encounterFixture('thetwins','BGL2');
    const actor=run.combat.heroes[0];
    actor.played=double?[{id:'SS01',key:run.nextKey++}]:[];
    actor.tokens={};
    actor.focus=actor.mana=0;
    const first=choose(play(run,'dash'),'focus');
    const second=double?first:play(first,'PF14');
    const resolved=choose(second,'mana');
    assert.equal(resolved.combat.prompt,null);
    assert.equal(resolved.combat.heroes[0].focus,double?1:2);
    assert.equal(resolved.combat.heroes[0].mana,1);
    const fight=resolved.stats.detail.fights.at(-1);
    const dash=fight.cards.find(row=>row.id==='dash');
    const source=fight.cards.find(row=>row.id===(double?'SS01':'PF14'));
    assert.equal(dash.played,1);
    assert.equal(dash.replayed,1);
    assert.equal(dash.tokensCreated.focus,1);
    assert.equal(dash.tokensCreated.mana,undefined);
    assert.equal(source.tokensCreated.mana,1);
    assert.equal(source.extraPlays,1);
    assert.equal(fight.heroTokenGains.mana,1);
  }
});

test('extra attack damage belongs to the card that caused the copy or replay',()=>{
  for (const [driver,attack] of [['SS01','strike'],['PF15','PF15']]) {
    const run=encounterFixture('thetwins','BGL2');
    run.party[0].rank=cards[attack].positions[0];
    const [first,second]=run.combat.enemies;
    for (const [foe,slot] of [[first,0],[second,2]]) Object.assign(foe,{slot,hp:30,max:30, tokens:{}});
    if (driver==='PF15') first.tokens.mark=1;
    if (driver==='SS01') run.combat.heroes[0].played=[{id:driver,key:run.nextKey++,ready:true}];
    let result=play(run,attack,{target:first.id});
    if (driver==='PF15'&&result.combat.prompt) {
      assert.match(result.combat.prompt?.label??'',/replay/i,driver);
      const option=result.combat.prompt.choices.findIndex(([,step])=>step[2]===second.id);
      assert.ok(option>=0);
      result=dispatch(JSON.parse(JSON.stringify(result)),{type:'choose-effect',option});
    }
    const fight=result.stats.detail.fights.at(-1);
    const primary=fight.cards.find(row=>row.id===attack);
    const enabling=fight.cards.find(row=>row.id===driver);
    assert.equal(primary.played,1);
    assert.equal(primary.replayed,1);
    assert.equal(enabling.extraPlays,1);
    assert.ok(enabling.damage>0);
    if (driver==='PF15') assert.ok(result.combat.enemies[1].hp<30);
    assert.equal(fight.damageDealt,fight.cards.reduce((sum,row)=>sum+(row.damage??0),0));
    assert.equal(fight.party[0].damageDealt,fight.damageDealt);
    if (driver!==attack) assert.equal(primary.damage,enabling.damage);
  }
});

test('a doubled area attack records each advance before the next hit',()=>{
  const run=encounterFixture('androminusthewarlord','BGL2');
  run.party[0].rank=2;
  const [first,second,boss]=run.combat.enemies;
  for (const [foe,hp] of [[first,2],[second,4],[boss,20]]) Object.assign(foe,{hp,tokens:{}});
  const actor=run.combat.heroes[0];
  actor.played=[{id:'SS01',key:run.nextKey++,ready:true}];
  const result=play(run,'SS17',{target:null});
  const events=result.combat.motionEvents.filter(event=>event.id>run.combat.motionSerial);
  const advances=events.filter(event=>event.mode==='death-advance');
  assert.deepEqual(advances.map(event=>event.art[0].moves),[
    [{anchor:'target:'+second.id,old:1,slot:0},{anchor:'target:'+boss.id,old:2,slot:1}],
    [{anchor:'target:'+boss.id,old:1,slot:0}]
  ]);
  const secondHit=events.findLast(event=>event.mode==='hp'&&event.from==='target:'+second.id);
  const secondDeath=events.find(event=>event.mode==='death'&&event.from===secondHit.from);
  assert.ok(advances[0].id<secondHit.id&&secondDeath.id<advances[1].id);
});

test('condition highlights use the current fight and count Take Cover as a Tactical card on play',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const cover={id:'PF11',key:state.nextKey++};
  const entry=id=>({id,key:state.nextKey++});
  actor.played=[entry('defend'),entry('SS03'),entry('strike')];
  assert.equal(cardConditionReady(state,0,cover),false);
  actor.played.push(entry('mend'));
  const before=structuredClone(state);
  assert.equal(cardConditionReady(state,0,cover),true);
  assert.deepEqual(state,before);
  const stakeOut=entry('PF08');
  actor.focus=0;
  assert.equal(cardConditionReady(state,0,stakeOut),false);
  actor.focus=1;
  assert.equal(cardConditionReady(state,0,stakeOut),true);
  assert.equal(actor.focus,1);
  assert.equal(cardConditionReady(state,0,entry('strike')),false);
});

test('card readiness detects Mana and Focus breakpoints in damage, draws, and token effects',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const ready=id=>cardConditionReady(state,0,{id,key:state.nextKey});

  actor.mana=1;
  assert.equal(ready('SS12'),false);
  actor.mana=2;
  assert.equal(ready('SS12'),true);
  assert.equal(ready('SSa2'),false);
  actor.mana=3;
  assert.equal(ready('SSa2'),true);
  assert.equal(ready('CW20'),false);
  actor.mana=5;
  assert.equal(ready('CW20'),true);

  actor.focus=2;
  assert.equal(ready('RV13'),false);
  actor.focus=3;
  assert.equal(ready('RV13'),true);
});

test('effects calculated from current totals do not count as conditional bonuses',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const entry=id=>({id,key:state.nextKey++});
  actor.played=[entry('defend'),entry('LB02'),entry('strike')];
  state.combat.enemies[0].tokens={weak:1,poison:2};
  const ready=(id,inPlay=false)=>cardConditionReady(state,0,entry(id),inPlay);
  assert.equal(ready('AD20'),false,'Soul Fist gains both trackers on play but has no threshold');

  actor.focus=6;
  actor.mana=6;
  actor.tokens.block=2;
  for (const id of ['AD20','RV19','SS20','PF16','SS18','SH15','CW04','CW12','CW16','AD06','AD07']) {
    assert.equal(ready(id),false,cards[id].name);
  }
  for (const id of ['CW03','RV02','AD06','AD07']) assert.equal(ready(id,true),false,cards[id].name);
  assert.equal(ready('AD19'),true,'Dragon Blast retains its tracker breakpoints');
  assert.equal(ready('TC14'),true,'A discrete bonus against a Weak target still qualifies');
});

test('conditional glows recognize Power costs and eligible targets without spending tokens',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const [near,far]=state.combat.enemies;
  near.slot=0; far.slot=4;
  state.combat.location.slot=2;
  near.tokens={}; far.tokens={mark:1,bleed:1};
  const ready=(id,inPlay)=>cardConditionReady(state,0,{id,key:state.nextKey},inPlay);
  const relic={id:'R013',ready:true};
  for (const id of ['TC15','TC11','SH13','TC14']) assert.equal(ready(id),false,id);
  assert.equal(energyConditionReady(state,0,relic),false);
  actor.tokens.power=1;
  const prior=structuredClone(state);
  for (const id of ['TC15','TC11']) assert.equal(ready(id),true,id);
  assert.equal(energyConditionReady(state,0,relic),true);
  assert.equal(energyConditionReady(state,0,{...relic,ready:false}),false);
  assert.deepEqual(state,prior);
  delete actor.tokens.power;
  near.tokens={mark:1,bleed:1};
  assert.equal(ready('SH13'),true);
  assert.equal(ready('SH01',true),true);
  assert.equal(ready('TC14'),true);
  assert.equal(ready('PF18'),true);
  near.dead=true;
  assert.equal(ready('SH13'),false);
  assert.equal(ready('SH01',true),false);
  assert.equal(ready('PF18'),false);
});

test('Light of War glows only while Power or a living marked target is available',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const foe=state.combat.enemies[0];
  const entry={id:'LB02',key:state.nextKey++};
  function check(expected) {
    assert.equal(cardConditionReady(state,0,entry),expected);
    assert.equal(cardConditionReady(state,0,entry,true),expected);
  }
  check(false);
  actor.tokens.power=1;
  check(true);
  actor.tokens.power=0;
  foe.slot=4;
  foe.tokens.mark=1;
  check(true);
  foe.hp=0;
  check(false);
  state.combat.location.tokens.mark=1;
  check(true);
  state.combat.location.hp=0;
  check(false);
});

test('batch Energy activates ready cards without activation effects only',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  actor.floating=2;
  actor.energy=[
    {id:'reaver',type:'heroic',ready:true},
    {id:'basic',ready:false},
    {id:'R016',type:'relic',ready:true},
    {id:'basic',ready:true},
    {id:'R001',type:'relic',ready:true}
  ];
  const command={type:'activate-energy',hero:0};
  const next=dispatch(state,command);
  assert.equal(next.combat.heroes[0].floating,5);
  assert.deepEqual(next.combat.heroes[0].energy.map(source=>source.ready),[false,false,true,false,false]);
  assert.equal(next.combat.prompt,null);
  assert.throws(()=>dispatch(next,command),/No ready Energy/);
});

test('Limit Test activates plain Energy before refreshing it, including with reserved payment',()=>{
  for (const reserved of [false,true]) {
    const run=encounterFixture('thetwins','BGL2');
    const actor=run.combat.heroes[0];
    const limit={id:'RV08',key:run.nextKey++};
    const lost={id:'RV09',key:run.nextKey++};
    actor.hand=[limit,lost];
    actor.floating=0;
    actor.energy=[
      {id:'reaver',type:'heroic',name:'Reaver Heroic Energy',key:run.nextKey++,ready:true},
      {id:'basic',type:'basic',name:'Basic Energy',key:run.nextKey++,ready:true},
      {id:'R016',type:'relic',key:run.nextKey++,ready:true}
    ];
    const command={type:'play',hero:0,key:limit.key,target:null};
    const payment=reserved?reserveCardPayment(run,command):undefined;
    const played=resolveChoices(dispatch(run,command,{payment}));
    const after=played.combat.heroes[0];
    assert.equal(after.floating,1);
    assert.deepEqual(after.energy.map(source=>source.ready),[true,true,true]);
    assert.ok(after.loss.some(card=>card.key===lost.key));
    const actions=played.stats.detail.fights.at(-1).party[0].actionTotals;
    assert.equal(actions['Activate Energy'].value,2);
    assert.equal(actions['Refresh Energy'].value,2);
  }
});

test('Meditate activates plain Energy once before choosing which cards to refresh',()=>{
  const run=encounterFixture('thetwins','BGL2');
  const actor=run.combat.heroes[0];
  const meditate={id:'AD09',key:run.nextKey++};
  actor.hand=[meditate];
  actor.floating=2;
  actor.energy=[
    {id:'basic',name:'Basic Energy',key:run.nextKey++,ready:true},
    {id:'basic',name:'Basic Energy',key:run.nextKey++,ready:true},
    {id:'basic',name:'Basic Energy',key:run.nextKey++,ready:true},
    {id:'R016',type:'relic',key:run.nextKey++,ready:true}
  ];
  const command={type:'play',hero:0,key:meditate.key,target:null};

  const zero=dispatch(run,{...command,x:0});
  assert.equal(zero.combat.heroes[0].floating,2);
  assert.ok(zero.combat.heroes[0].energy.every(source=>source.ready));

  const choosing=dispatch(run,{...command,x:2});
  assert.equal(choosing.combat.prompt.label,'Choose Energy to refresh');
  assert.equal(choosing.combat.prompt.choices.length,3);
  assert.deepEqual(choosing.combat.heroes[0].energy.map(source=>source.ready),[false,false,false,true]);
  assert.equal(choosing.combat.heroes[0].floating,3);

  const next=dispatch(choosing,{type:'choose-effect',option:0});
  assert.equal(next.combat.prompt.choices.length,2);
  assert.deepEqual(next.combat.heroes[0].energy.map(source=>source.ready),[true,false,false,true]);
  const finished=dispatch(next,{type:'choose-effect',option:0});
  assert.equal(finished.combat.heroes[0].floating,3);
  assert.deepEqual(finished.combat.heroes[0].energy.map(source=>source.ready),[true,true,false,true]);
});

test('the hit check reveal shows the actual result after Blind and Stealth',()=>{
  for (const [icon,stealth,expected] of [['Hit',0,'hit'],['Hit',1,'miss'],['Crit',0,'crit'],['Crit',1,'crit'],['Miss',0,'miss']]) {
    const state=encounterFixture('thetwins','BGL2');
    const target=state.combat.enemies[0];
    state.combat.heroes[0].tokens.blind=1;
    target.tokens.stealth=stealth;
    state.main=[{id:'TC04',hit:icon}];
    const result=play(state,'strike',{target:target.id});
    assert.equal(result.combat.motionEvents.findLast(event=>event.mode==='check').art[0].verdict,expected);
    assert.deepEqual(result.stats.detail.fights.at(-1).party[0].attackCheckDraws,{[icon.toLowerCase()]:1});
  }

  const area=encounterFixture('thetwins','BGL2');
  area.party[0].rank=1;

  area.combat.heroes[0].tokens.blind=1;
  area.combat.enemies[0].tokens.stealth=1;
  area.main=[{id:'TC04',hit:'Hit'}];
  const result=play(area,'PF18',{target:null});
  assert.equal(result.combat.motionEvents.findLast(event=>event.mode==='check').art[0].verdict,'mixed');
  assert.deepEqual(result.stats.detail.fights.at(-1).party[0].attackCheckDraws,{hit:1});

  const unchecked=encounterFixture('thetwins','BGL2');
  const normal=play(unchecked,'strike',{target:unchecked.combat.enemies[0].id});
  assert.deepEqual(normal.stats.detail.fights.at(-1).party[0].attackCheckDraws,{});
});

test('conditional token previews calculate exact Hit and Crit odds',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const foe=state.combat.enemies[0];
  foe.hp=foe.max=30;
  foe.tokens={stealth:1};
  actor.tokens={};
  actor.infiniteEnergy=true;
  state.party[0].rank=2;
  foe.slot=2;
  const key=state.nextKey++;
  actor.hand=[{id:'TC16',key}];
  const token=(x=1)=>forecastCard(state,{type:'play',hero:0,key,target:foe.id,...(x===null?{}:{x})}).changes
    .find(change=>change.target).tokens.find(({id})=>id==='bleed');
  assert.equal(token().chance,.5);
  actor.tokens.blind=1;
  assert.equal(token().chance,.16);
  assert.equal(token(null).chance,.16);
});

test('Attack token bonuses go to their generating cards while the combat records actual damage',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const target=state.combat.enemies[0];
  target.hp=target.max=30;
  target.tokens={vulnerable:1};
  target.vulnerableOrigins=[{type:'cards',id:'PF19',seat:0}];
  const actor=state.combat.heroes[0];
  actor.focus=3;
  actor.tokens.strength=1;
  actor.strengthOrigins=[{type:'cards',id:'RV05',seat:0}];

  const played=play(state,'RV03');
  const warfiend=played.combat.heroes[0].played.find(card=>card.id==='RV03');
  const activated=dispatch(played,{type:'enhancement',hero:0,key:warfiend.key});
  assert.equal(activated.combat.heroes[0].tokens.keen,2);
  const struck=play(activated,'strike',{target:target.id});
  const fight=struck.stats.detail.fights.at(-1);
  const use=id=>fight.cards.find(card=>card.id===id);
  for (const [id,amount] of [['RV03',2],['RV05',3],['PF19',3]]) {
    assert.equal(use(id).damage,amount);
    assert.deepEqual(use(id).damageByType,{attackToken:amount});
  }
  assert.deepEqual(use('strike').damageByType,{attack:1});
  assert.equal(use('strike').damage,1);
  assert.equal(fight.damageByType.attackToken,8);
  assert.equal(fight.damageDealt,9);
  assert.equal(fight.biggestHit.amount,9);

  const nextTurn=resolveChoices(dispatch(struck,{type:'end'}));
  assert.equal(nextTurn.combat.heroes[0].tokens.keen,0);
  assert.equal(nextTurn.combat.heroes[0].keenOrigins,undefined);
});

test('Blind and Stealth avoidance goes to the cards that created the tokens',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const actor=state.combat.heroes[0];
  const [first,second]=state.combat.enemies;
  actor.tokens={stealth:1};
  actor.stealthOrigins=[{type:'cards',id:'LB10',seat:0}];
  first.intentions=[0];
  first.tokens={blind:1};
  first.blindOrigins=[{type:'cards',id:'LB17',seat:0}];
  second.intentions=[];
  state.main=[{id:'TC04',hit:'Miss'}];
  const next=resolveChoices(dispatch(state,{type:'end'}));
  const fight=next.stats.detail.fights.at(-1);
  for (const id of ['LB10','LB17']) {
    const card=fight.cards.find(card=>card.id===id);
    assert.ok(card.hpSaved>0);
    assert.equal(card.mitigationByType.avoided,card.hpSaved);
  }
});

test('Spent Power and consumed Mark credit the token spent on the attack',()=>{
  for (const [token,attack,generator,base] of [['power','CW15','AD15',2],['mark','LB11','LB12',1]]) {
    const state=encounterFixture('thetwins','BGL2');
    state.party[0].rank=cards[attack].positions[0];
    const actor=state.combat.heroes[0];
    const foe=state.combat.enemies[0];
    foe.tokens={};
    foe.hp=foe.max=30;
    const holder=token==='mark'?foe:actor;
    holder.tokens[token]=2;
    holder[token+'Origins']=[{type:'cards',id:'dash',seat:0},{type:'cards',id:generator,seat:0}];
    const next=play(state,attack,{target:foe.id});
    const fight=next.stats.detail.fights.at(-1);
    assert.deepEqual(fight.cards.find(card=>card.id===generator).damageByType,{attackToken:2});
    assert.deepEqual(fight.cards.find(card=>card.id===attack).damageByType,{attack:base});
    assert.equal(fight.damageDealt,base+2);
  }
});

test('attack motion distinguishes Stealth dodges, full blocks, and damage through defenses',()=>{
  for (const [name,tokens,keen,blind] of [
    ['dodge',{stealth:1},0,false],['miss',{},0,true],['block',{block:1},0,false],
    ['tough',{tough:1},0,false],['combined',{block:1,tough:1},2,false],['damage',{block:1},2,false]
  ]) {
    const state=encounterFixture('thetwins','BGL2');
    const enemy=state.combat.enemies[0];
    enemy.tokens=tokens;
    state.main=[{id:'TC04',hit:'Miss'}];
    state.combat.heroes[0].tokens={keen,blind:Number(blind)};
    const played=play(state,'strike',{target:enemy.id});
    const events=played.combat.motionEvents.filter(event=>event.id>state.combat.motionSerial&&event.from==='target:'+enemy.id);
    assert.equal(events.some(event=>event.mode==='dodge'),name==='dodge',name);
    const impact=events.find(event=>event.mode==='hp')?.art[0];
    assert.equal(Boolean(impact?.blocked),['block','tough','combined'].includes(name),name);
    assert.equal(impact?.amount,name==='damage'?1:impact?0:undefined,name);
  }
});

test('Bleed ticks before Poison and each updates HP separately',()=>{
  for (const [hp,expected] of [
    [8,[[8,4,'bleed',4],[4,2,'poison',2]]],
    [5,[[5,1,'bleed',4],[1,-1,'poison',2]]],
    [4,[[4,0,'bleed',4],[0,-2,'poison',2]]]
  ]) {
    const state=encounterFixture('thetwins','BGL2');
    const target=state.combat.enemies[0];
    target.hp=hp;
    target.tokens={poison:2,bleed:2};
    state.combat.enemies.forEach(foe=>{foe.intentions=[];});
    const next=resolveChoices(dispatch(state,{type:'end'}));
    const changes=next.combat.motionEvents.filter(event=>event.mode==='hp'&&event.from===`target:${target.id}`)
      .map(event=>event.art[0]);
    assert.ok(changes.every(change=>!change.hit&&change.damageParts.length===1));
    assert.equal(new Set(changes.map(change=>change.group)).size,1);
    assert.ok(changes[0].group);
    assert.deepEqual(changes.map(change=>[change.previous,change.hp,change.damageParts[0].type,change.damageParts[0].amount]),expected);
    assert.equal(next.combat.enemies.find(foe=>foe.id===target.id).hp,expected.at(-1)[1]);
  }
});

test('lethal Bleed still allows Poison to tick and credits only the excess of each tick as overkill',()=>{
  const state=encounterFixture('thetwins','BGL2',duo);
  const target=state.combat.enemies[0];
  const bleed={type:'cards',id:'RV17',seat:0};
  const poison={type:'cards',id:'SH01',seat:1};
  Object.assign(target,{hp:1,tokens:{bleed:1,poison:2},bleedOrigins:[bleed],poisonOrigins:[poison,poison]});
  for (const foe of state.combat.enemies) foe.intentions=[];
  const after=resolveChoices(dispatch(state,{type:'end'}));
  const foe=after.combat.enemies.find(foe=>foe.id===target.id);
  assert.equal(foe.hp,-3);
  assert.equal(foe.dead,true);
  const events=after.combat.motionEvents.filter(event=>event.from===`target:${foe.id}`&&['hp','death'].includes(event.mode));
  assert.deepEqual(events.map(event=>event.mode),['hp','hp','death']);
  assert.deepEqual(events.slice(0,2).map(({art:[change]})=>[change.previous,change.hp,change.amount,change.damageParts]),[
    [1,-1,2,[{type:'bleed',amount:2}]],
    [-1,-3,2,[{type:'poison',amount:2}]]
  ]);
  const fight=after.stats.detail.fights.at(-1);
  assert.equal(fight.damageDealt,1);
  assert.equal(fight.overkillDamage,3);
  assert.deepEqual(fight.party.map(hero=>hero.overkillDamage),[1,2]);
  assert.deepEqual(fight.party.map(hero=>hero.kills),[1,0]);
});

test('the winning Cross Cuts groups both strikes for the final-hit presentation',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const [target,...otherEnemies]=state.combat.enemies;
  Object.assign(target,{slot:0,hp:2,tokens:{}});
  for (const foe of otherEnemies) Object.assign(foe,{dead:true,hp:0});
  const result=play(state,'RV17',{target:target.id});
  const sequence=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial&&['sword-attack','hp'].includes(event.mode));
  assert.deepEqual(sequence.map(event=>event.mode),['sword-attack','hp','sword-attack','hp']);
  assert.deepEqual(sequence.filter(event=>event.mode==='sword-attack').map(event=>event.art[0].attackCard),['RV17','RV17']);
  assert.ok(sequence[0].art[0].group);
  assert.ok(sequence.every(event=>event.art[0].group===sequence[0].art[0].group));
  assert.equal(sequence.at(-1).art[0].hp,0);
});

test('enemy-turn victory resolves damage reactions and clears expired cards before combat ends',()=>{
  const state=encounterFixture('thetwins','CRL3',[{id:'adept',mentor:'spellslinger',rank:0}]);
  const [target,...otherEnemies]=state.combat.enemies;
  Object.assign(target,{hp:1,tokens:{},intentions:[0]});
  for (const foe of otherEnemies) Object.assign(foe,{dead:true,hp:0});
  const actor=state.combat.heroes[0];
  actor.mana=2;
  const key=state.nextKey++;
  actor.played=[{id:'CW07',key}];
  const result=resolveChoices(dispatch(state,{type:'end'}));
  const sequence=result.lastCombatMotion.filter(event=>event.id>state.combat.motionSerial);
  const healing=sequence.findIndex(event=>event.mode==='hp'&&event.from==='hero:0'&&event.art[0].hp>event.art[0].previous);
  const death=sequence.findIndex(event=>event.mode==='death'&&event.from===`target:${target.id}`);
  const cleanup=sequence.findIndex(event=>event.mode==='cleanup-played'&&event.art.some(card=>card.key===key));
  assert.ok(healing>=0&&healing<death&&death<cleanup);
  assert.equal(sequence[cleanup].to,'loss:0');
  assert.deepEqual(sequence.filter(event=>event.mode==='turn-banner').map(event=>event.art[0].team),['enemy']);
});

test('a hero exhausted by Bleed does not take a follow-up Poison hit',()=>{
  const state=encounterFixture('thetwins','BGL2',duo);
  state.party[0].hp=1;
  state.combat.heroes[0].tokens={poison:1,bleed:1};
  state.combat.enemies.forEach(foe=>{foe.intentions=[];});
  const next=resolveChoices(dispatch(state,{type:'end'}));
  const changes=next.combat.motionEvents.filter(event=>event.mode==='hp'&&event.from==='hero:0');
  assert.equal(next.party[0].hp,-1);
  assert.deepEqual(changes.map(event=>event.art[0].damageParts),[[{type:'bleed',amount:2}]]);
  assert.ok(next.combat.heroes.every(actor=>actor.energy.length>=state.combat.heroes[0].energy.length));
});

test('attackers spend Strength, Weak and Blind on both hits and misses', () => {
  for (const token of ['strength','weak']) {
    for (const hit of ['Hit','Miss']) {
      const state=encounterFixture('thetwins','BGL2');
      const target=state.combat.enemies[0];
      const actor=state.combat.heroes[0];
      actor.tokens={blind:1,[token]:1,keen:1};
      target.tokens={block:1};
      state.main=[{id:'TC04',hit}];
      const result=play(state,'strike',{target:target.id});
      assert.deepEqual(result.combat.heroes[0].tokens,{blind:0,[token]:0,keen:1});
      assert.equal(result.combat.enemies[0].tokens.block,hit==='Miss'?1:0);
    }
  }
});

test('slot forecasts report hit odds separately from full damage',()=>{
  for (const [blind,stealth,chance] of [[true,false,.5],[false,true,.5],[true,true,.16],[false,false,1]]) {
    const state=encounterFixture('thetwins','BGL2',duo);
    const [first,second]=state.combat.enemies;
    first.intentions=[1]; first.tokens={blind:Number(blind),keen:2};
    second.intentions=[];
    state.combat.heroes[0].tokens={block:1,stealth:Number(stealth)};
    state.combat.heroes[1].tokens={tough:1};
    const move=incomingDamage(state,{details:true,move:{hero:0,slot:1}})[1];
    assert.equal(incomingDamage(state,{details:true})[1].damage,4);
    assert.equal(move.sources[0].chance,chance);
    assert.equal(move.minDamage,chance===1?2:0);
    assert.equal(move.damage,2);
  }
});

test('a guaranteed attack sets the minimum unless a miss restores Stealth',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const [first,second]=state.combat.enemies;
  for (const foe of [first,second]) {
    foe.intentions=[0];
    foe.tokens={};
  }
  const actor=state.combat.heroes[0];
  actor.tokens={tough:2,stealth:1};
  const forecast=()=>incomingDamage(state,{details:true})[0];
  let {minDamage,damage,sources}=forecast();
  assert.deepEqual([minDamage,damage],[1,2]);
  assert.deepEqual(sources.map(source=>source.chance),[.5,1]);
  actor.played.push({id:'LB10',done:false});
  ({minDamage,damage,sources}=forecast());
  assert.deepEqual([minDamage,damage],[0,2]);
  assert.deepEqual([sources[1].chance,sources[1].maxChance],[.5,1]);
});

test('a lone enemy is selected automatically for effects and cannot be pushed',()=>{
  let state=encounterFixture('thetwins','BGL2');
  const [first,second]=state.combat.enemies;
  second.hp=0;
  second.dead=true;
  state.combat.location.hp=0;
  state.combat.heroes[0].energy.push({id:'R016',ready:true,name:'Tome of Slicing Fire'});
  state=dispatch(state,{type:'activate',hero:0,index:state.combat.heroes[0].energy.length-1});
  state=dispatch(state,{type:'choose-effect',option:0});
  assert.equal(state.combat.prompt,null);
  assert.equal(state.combat.enemies[0].tokens.bleed,1);
  state=play(state,'TC08',{target:first.id});
  assert.equal(state.combat.prompt,null);
  assert.equal(state.combat.enemies[0].slot,0);
});

test('a planned Push previews both sides of an enemy swap and retains token changes',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const [front,back]=state.combat.enemies;
  const key=state.nextKey++;
  state.combat.heroes[0].hand.push({id:'TC08',key});
  const command={type:'play',hero:0,key,target:front.id};
  const waiting=forecastCard(state,command,[],undefined,true);
  assert.equal(waiting.preselectable,null);
  assert.deepEqual(waiting.changes.find(change=>change.id==='target:'+front.id).pushMoves,
    [{from:front.slot,to:back.slot,possible:true}]);
  let plan=dispatch(state,command);
  const choose=option=>{
    const command={type:'choose-effect',option};
    const answer={signature:effectChoiceSignature(plan.combat.prompt),command};
    plan=dispatch(plan,command);
    return answer;
  };
  const towardLong=plan.combat.prompt.choices.findIndex(([label])=>label==='Toward Long');
  const move=choose(towardLong);
  const skip=choose(plan.combat.prompt.choices.findIndex(([label])=>label==='Skip'));
  assert.equal(plan.combat.prompt,null);
  const fight=plan.stats.detail.fights.at(-1);
  assert.equal(fight.enemiesPushed,1);
  assert.equal(fight.party[0].control.enemiesPushed,1);
  assert.equal(fight.cards.find(card=>card.id==='TC08').enemiesPushed,1);
  assert.equal(fight.cards.find(card=>card.id==='TC08').pushRanks,1);
  const {changes}=forecastCard(state,command,[move,skip],undefined,true);
  const pushed=changes.find(change=>change.id==='target:'+front.id);
  const swapped=changes.find(change=>change.id==='target:'+back.id);
  assert.deepEqual(pushed.pushMoves,[{from:front.slot,to:back.slot,possible:false}]);
  assert.deepEqual(swapped.pushMoves,[{from:back.slot,to:front.slot,possible:false}]);
  assert.ok(pushed.tokens.some(token=>token.id==='vulnerable'));
  assert.equal(state.combat.enemies[0].slot,0);
});

test('Push can move a Location alongside a lone enemy, and rank effects follow it',()=>{
  let state=encounterFixture('thetwins','BGL2');
  const [front,back]=state.combat.enemies;
  back.hp=0;
  back.dead=true;
  front.tokens={};
  const initialSlot=front.slot;
  state=play(state,'TC08',{target:'location'});
  assert.deepEqual(state.combat.prompt.choices.map(choice=>choice[0]),['Toward Short','Toward Long','Skip']);
  state=dispatch(state,{type:'choose-effect',option:0});
  assert.equal(state.combat.location.slot,0);
  assert.equal(state.combat.enemies[0].slot,initialSlot);
  assert.ok(combatTargets(state,0,cards.strike,'strike').includes('location'));
  assert.deepEqual(state.combat.prompt.choices.map(choice=>choice[0]),['Toward Long','Skip']);
  state=dispatch(state,{type:'choose-effect',option:1});
  const fight=state.stats.detail.fights.at(-1);
  assert.equal(fight.enemiesPushed,0);
  assert.equal(fight.cards.find(card=>card.id==='TC08').pushRanks,1);
  state.combat.enemies[0].intentions=[];
  const keen=state.combat.enemies[0].tokens.keen??0;
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.combat.enemies[0].tokens.keen,keen+1);
});

test('Push previews and moves a Location with no HP one rank at a time',()=>{
  let state=encounterFixture('thetwins','UWL1');
  const key=state.nextKey++;
  state.combat.heroes[0].hand.push({id:'TC08',key});
  state.combat.heroes[0].infiniteEnergy=true;
  const command={type:'play',hero:0,key,target:'location'};
  assert.equal(state.combat.location.hp,null);
  const locationPreview=forecastCard(state,command).changes.find(change=>change.id==='target:location');
  assert.deepEqual(locationPreview?.pushMoves,[{from:0,to:2,possible:true}]);
  const enemySlots=state.combat.enemies.map(enemy=>enemy.slot);

  state=dispatch(state,command);
  assert.equal(state.combat.prompt.label,'Push Thick Mist');
  assert.deepEqual(state.combat.prompt.choices.map(([label])=>label),['Toward Long','Skip']);
  state=dispatch(state,{type:'choose-effect',option:0});
  assert.equal(state.combat.location.slot,2);
  assert.deepEqual(state.combat.prompt.choices.map(([label])=>label),['Toward Short','Toward Long','Skip']);
  state=dispatch(state,{type:'choose-effect',option:1});
  assert.equal(state.combat.location.slot,4);
  assert.equal(state.combat.location.hp,null);
  assert.deepEqual(state.combat.enemies.map(enemy=>enemy.slot),enemySlots);
});

test('The Chapel starts at 9 HP and only grants Ward to enemies at 9 HP or less',()=>{
  let state=encounterFixture('thetwins','MAL1');
  assert.equal(state.combat.location.hp,9);
  state.combat.enemies.forEach((foe,index)=>{
    foe.hp=index?10:9;
    foe.intentions=[];
    foe.tokens={};
  });
  state=resolveChoices(dispatch(state,{type:'end'}));
  assert.equal(state.combat.enemies[0].tokens.ward,1);
  assert.equal(state.combat.enemies[1].tokens.ward,undefined);
});

test('Makeshift Barricade signals blocked hits across ranks only while intact',()=>{
  const state=encounterFixture('hobgoblin','BGL1');
  const large=state.combat.enemies.find(foe=>enemies[foe.kind].large);
  large.slot=1;
  state.combat.enemies=[large];
  const result=play(state,'strike',{target:large.id});
  assert.equal(result.combat.enemies[0].hp,large.hp);
  assert.ok(result.combat.motionEvents.some(e=>e.mode==='hp'&&e.from==='target:'+large.id&&e.art[0].barricade));
  state.combat.location.hp=0;
  assert.ok(play(state,'strike',{target:large.id}).combat.enemies[0].hp<large.hp);
});

test('every party size starts with four Strikes and the Core tier chosen by Devoted',()=>{
  const ids=['reaver','shifter','tidecaller','spellslinger','adept','crow'];
  for (let count=1;count<=6;count++) {
    for (const devoted of [false,true]) {
      const setup=ids.slice(0,count).map((id,index)=>({id,mentor:['pathfinder','lightbringer'][index],
        modifiers:devoted?['heroic','corrupted','devoted','legendary']:[]}));
      const run=createRun(setup,242);
      for(const hero of run.party) {
        const deck=hero.deck.map(card=>card.id);
        assert.equal(deck.filter(id=>id==='strike').length,4,hero.id);
        const core=deck.filter(id=>cards[id].core);
        assert.equal(core.length,2,hero.id);
        assert.ok(core.every(id=>id.endsWith(devoted?'1':'2')),hero.id);
        assert.equal(deck.includes('corruption'),devoted);
        assert.equal(deck.length,devoted?11:10);
        assert.deepEqual(hero.energy,['basic','basic','basic']);
        assert.equal(hero.heroic.length,count<=2?2:1);
      }
    }
  }
});

test('a Weak Strike that connects for zero damage emits an impact on its enemy target',()=>{
  const state=encounterFixture('thetwins','BGL2');
  const [enemy]=state.combat.enemies;
  enemy.slot=0;
  enemy.tokens={};
  state.combat.heroes[0].tokens={weak:1};
  const serial=state.combat.motionSerial;
  const next=play(state,'strike',{target:enemy.id});
  const impact=next.combat.motionEvents.find(event=>event.id>serial&&event.mode==='hp'&&event.from===`target:${enemy.id}`);
  assert.equal(impact.art[0].amount,0);
  assert.equal(impact.art[0].hit,true);
  assert.equal(impact.art[0].blocked,undefined);
  assert.equal(impact.art[0].hp,enemy.hp);
});

test('an Energy-only activation spends a Relic and records one Energy without resolving its effect',()=>{
  for (const id of ['R005','R007','R010','R018']) {
    const state=encounterFixture('thetwins','BGL2');
    const actor=state.combat.heroes[0];
    actor.energy=[{id,key:state.nextKey++,type:'relic',ready:true}];
    actor.focus=2;
    const next=dispatch(state,{type:'activate',hero:0,index:0,energyOnly:true});
    const after=next.combat.heroes[0];
    assert.equal(after.floating,actor.floating+1,id);
    assert.equal(after.energy[0].ready,false,id);
    assert.equal(after.focus,actor.focus,id);
    assert.deepEqual(after.tokens,actor.tokens,id);
    assert.deepEqual(next.combat.enemies.map(foe=>foe.tokens),state.combat.enemies.map(foe=>foe.tokens),id);
    assert.equal(next.combat.prompt,null,id);
    const stats=next.stats.detail.fights.at(-1).relics.find(row=>row.id===id);
    assert.equal(stats.activated,1,id);
    assert.equal(stats.energyGenerated,1,id);
    assert.throws(()=>dispatch(next,{type:'activate',hero:0,index:0,energyOnly:true}),/already spent/);
  }
});

test('Refreshing Bracelet offers healing only when injured and still grants Energy at full HP',()=>{
  for (const hp of [10,9]) {
    const state=encounterFixture('thetwins','BGL2');
    state.party[0].hp=hp;
    const actor=state.combat.heroes[0];
    actor.mana=1;
    actor.energy=[{id:'R011',type:'relic',key:state.nextKey++,ready:true}];
    const next=dispatch(state,{type:'activate',hero:0,index:0});
    const owner=next.combat.heroes[0];
    assert.equal(owner.floating,1);
    assert.equal(owner.energy[0].ready,false);
    assert.equal(owner.mana,1);
    if (hp===10) assert.equal(next.combat.prompt,null);
    else {
      assert.equal(next.combat.prompt.choices.length,2);
      const healed=dispatch(next,{type:'choose-effect',option:0});
      assert.equal(healed.party[0].hp,10);
      assert.equal(healed.combat.heroes[0].mana,0);
      const skipped=dispatch(next,{type:'choose-effect',option:1});
      assert.equal(skipped.party[0].hp,9);
      assert.equal(skipped.combat.heroes[0].mana,1);
    }
  }
});

test('whole-hand discards play each Might of the Sea and keep its draws',()=>{
  for (const id of ['SS01','LB01','TC17']) {
    const state=encounterFixture('thetwins','BGL2');
    state.party[0].rank=cards[id].positions[0];
    state.party[0].hp=6;
    const actor=state.combat.heroes[0];
    const entry=id=>({id,key:state.nextKey++});
    const first=entry('TC06'),second=entry('TC06'),other=entry('defend');
    actor.hand=[first,other,second];
    actor.draw=[entry('strike'),entry('TC06')];
    actor.discard=[];
    actor.tokens={};
    const next=play(state,id);
    const result=next.combat.heroes[0];
    assert.equal(next.combat.prompt,null,id);
    assert.deepEqual(result.played.filter(card=>card.id==='TC06').map(card=>card.key),[first.key,second.key],id);
    assert.deepEqual(result.discard.map(card=>card.key),[other.key],id);
    assert.deepEqual(result.hand.map(card=>card.id).sort(),['TC06','strike'],id);
    assert.equal(next.party[0].hp,8,id);
    assert.equal(result.tokens.power,id==='LB01'?3:id==='TC17'?1:2,id);
  }
});

test('each discarded Might of the Sea is on the stack through its own heal, draw and Power gain',()=>{
  const state=encounterFixture('thetwins','BGL2');
  state.party[0].hp=6;
  const actor=state.combat.heroes[0];
  const entry=id=>({id,key:state.nextKey++});
  const copies=[entry('TC06'),entry('TC06')];
  actor.hand=[...copies];
  actor.draw=[entry('defend'),entry('strike')];
  actor.tokens={};
  const next=play(state,'LB01');
  const events=next.combat.motionEvents.filter(event=>event.id>state.combat.motionSerial);
  let previous=-1;
  for(const {key} of copies){
    const stage=events.findIndex(e=>e.mode==='play-stage'&&e.from==='hand:0:'+key&&e.art[0].key===key);
    const land=events.findIndex(e=>e.mode==='play-land'&&e.to==='played:0:'+key&&e.art[0].key===key);
    assert.ok(stage>previous&&land>stage);
    const effects=events.slice(stage+1,land);
    assert.ok(effects.some(e=>e.mode==='hp'));
    assert.ok(effects.some(e=>e.mode==='deal'));
    assert.ok(effects.some(e=>e.mode==='gain'&&e.art[0].name==='power'));
    previous=land;
  }
});
