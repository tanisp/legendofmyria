import { beginReplayEvidence } from './replay-evidence.js?v=v556';
import { dispatchDebug } from './debug-rules.js?v=v500';
import { developerTools } from './access.js?v=1.60';
import { parseSeed, randomSeedValue } from './seed.js';
import { cards, heroes, ranks, heroSlots, heroSlot, ranges, regions, virtues, relics, mainDeck, relicDeck, encounters, encounterName, enemies, locations, generateRoute, negativeTokens } from './content.js?v=v670';
import { abilitiesOnActivate, discounts, stanceTriggers, startOfTurnAbilities } from './effects-2027.js?v=v667';
import { createEffects } from './effect-runtime.js?v=v705';
import { createEnemyRules } from './enemy-rules.js?v=v695';
import { claimDraftStats, closeFightStats, deckStats, discardDraftStats, freshRunStats, openAddStats,
  openDraftStats, openFightStats, recordCampfire, recordDamage, recordEnemy, recordHealing, recordUse, recordVirtue, recordToken,
  recordConsumed, recordAction, recordActionValue, recordHit, recordCardFlow, recordOverkill, recordTokenImpact, trackPhaseTiming, recordCardDraw, recordWardBlock, recordAttackCheck, recordAvoidedAttackEffect, recordOpponentEffect, recordTokenUse, recordIndirectTokenImpact, recordAbilityPlay, recordControl, recordCardEffect, energyCardSource, recordUnusedEnergy, recordCardPresence, recordRoundCardPresence, withoutCombatStats } from './run-stats.js?v=v674';

import { abilityArt, actorArt, enemyArt, energyArt, intentionArt, tokenArt, hpChange, visual, combatMotion, pulseCard, heroMotionAnchor, effectSource, logLine as note, withCardLog, cardLogActive } from './visual-events.js?v=v449';

export const saveVersion = 2;
export function heroTurnOpen(state) {
  const battle=state?.combat;
  return state?.phase==='combat'&&Boolean(battle)&&!battle.enemyTurn&&!battle.turnTransition&&
    !battle.queue?.some(({step})=>step[0]==='hero-turn-start'||step[0]==='end-turn');
}
const oldLocationHP={BGL2:[6],UWL3:[4],MAL1:[6,7],MAL2:[3],CRL2:[10]};
const oldEnemyHP={UW01:[25], 'UW01+':[30], UW06:[7]};

function reviseMaxHP(actor,hp) {
  if (actor.hp>0) actor.hp=Math.max(0,actor.hp+hp-actor.max);
  actor.max=hp;
}

export function restoreLocationHealth(state) {
  const location = state?.combat?.location;
  if (location?.tokens) {
    delete location.tokens.bleed;
    delete location.tokens.poison;
  }
  if (location?.max===null && location.hp===null) {
    location.hp=location.max=locations[state.node.location].hp;
  }
  const id=state?.node?.location;
  if (location&&oldLocationHP[id]?.includes(location.max)) reviseMaxHP(location,locations[id].hp);
}

export function restoreBattleState(state) {
  if (state?.phase==='map') revealReachable(state);
  restoreLocationHealth(state);
  const battle=state?.combat;
  if (battle?.location.intentions?.length&&state.node.location==='UWL3') battle.location.intentions=[];
  for (const foe of battle?.enemies??[]) {
    if (oldEnemyHP[foe.kind]?.includes(foe.max)) reviseMaxHP(foe,enemies[foe.kind].hp);
    if (foe.kind==='CR04'&&foe.tokens) {
      // Pieces saved during the brief regular-HP ruleset may still carry these effects.
      delete foe.tokens.bleed;
      delete foe.tokens.poison;
      delete foe.bleedOrigins;
      delete foe.poisonOrigins;
    }
  }
  const prompt=battle?.prompt;
  const oldMarkChoice=prompt?.choices?.find(([name,,next])=>name==='mark'&&next?.[0]==='crystal-pick');
  if (oldMarkChoice) prompt.choices=prompt.choices.filter(choice=>choice!==oldMarkChoice);
  if (prompt?.handLimit===undefined&&prompt?.choices.length&&battle.contexts?.[prompt.context]?.card==='SS14'&&
      prompt.choices.every(([,step])=>step?.[0]==='remove-hand'&&step[1]==='loss')) {
    const limit=prompt.handCount??1;
    prompt.label=`Choose up to ${limit} ${limit===1?'card':'cards'} to lose`;
    prompt.handLimit=limit;
    delete prompt.handCount;
    prompt.choices=prompt.choices.map(([name,step])=>[name,step]);
  }
  if (state?.phase!=='combat'||!battle) return;
  syncIntentionDeck(state);
  if (state.node?.depth!==1||battle.eliteFacesReady) return;
  const original=encounters[state.node.encounter].foes;
  const lineup=startingEnemies(state.node);
  const upgrades=new Map(original.map((kind,index)=>[kind,lineup[index]]).filter(([kind,face])=>kind!==face));
  for (const foe of battle.enemies) {
    const face=upgrades.get(foe.kind);
    if (!face||!live(foe)) continue;
    const before=enemies[foe.kind];
    const after=enemies[face];
    foe.kind=face;
    // Keep damage already dealt and any special HP set by an encounter effect.
    if (foe.max===before.hp) {
      foe.hp+=after.hp-before.hp;
      foe.max=after.hp;
    }
    for (const token of new Set(after.innate)) {
      const extra=after.innate.filter(name=>name===token).length-before.innate.filter(name=>name===token).length;
      if (extra>0) foe.tokens[token]=(foe.tokens[token]??0)+extra;
    }
  }
  battle.eliteFacesReady=true;
}
export const heroHP = 10;
const curseDeckSize = 30;
const curseZones = ['draw','hand','discard','played','loss'];
const withoutReplay = ({replay,...gameplay}) => gameplay;
const starter = ['defend', 'defend', 'mend', 'dash'];
const copies = (items, count) => Array.from({ length: count }, () => items).flat();
const choice = (items, index) => Number.isInteger(index) && index >= 0 && index < items.length;
const require = (ok, message) => { if (!ok) throw new Error(message); };
const forecasts = new WeakMap();
const autoEnergyPreferences = new WeakMap();
const forecastBoundary = Symbol('forecast boundary');
const forecastNeedsBranches = Symbol('forecast needs individual hit branches');
const hitChance = (blind,stealth) => blind&&stealth ? .16 : blind||stealth ? .5 : 1;

function stopForecast(state, label) {
  const forecast = forecasts.get(state);
  if (forecast) {
    forecast.followUp = label;
    throw forecastBoundary;
  }
}

function rng(state) {
  stopForecast(state,'Random effect follows');
  state.random = (Math.imul(1664525, state.random) + 1013904223) >>> 0;
  return state.random / 4294967296;
}
function shuffle(state, array) {
  for (let index = array.length - 1; index > 0; index--) {
    const other = Math.floor(rng(state) * (index + 1));
    [array[index], array[other]] = [array[other], array[index]];
  }
  return array;
}
function drawMain(state) {
  stopForecast(state,'Draw from the Main Deck');
  if (!state.main.length && state.mainDiscard.length) {
    combatMotion(state,'stack','main:discard','main:draw');
    state.main = shuffle(state, state.mainDiscard.splice(0));
    combatMotion(state,'shuffle','main:draw','main:draw');
  }
  return state.main.pop();
}
function cardInstance(state, id, hit = null) {
  return { key: state.nextKey++, id, hit };
}
function enterPlay(actor, entry) {
  entry.ready=true;
  delete entry.done;
  delete entry.trap;
  delete entry.forceLoss;
  actor.played.push(entry);
}
export const difficultyModifierIds=['heroic','corrupted','legendary','devoted'];

export function startingLoadout(hero) {
  const modifiers = hero.modifiers ?? [];
  const tier=modifiers.includes('devoted')?1:2;
  const core = ['a','b'].map(group=>heroes[hero.id].prefix+group+tier);
  return {
    core, deck:[...Array(4).fill('strike'),...starter,...core,...(modifiers.includes('corrupted')?['corruption']:[])],
    energy:Array(3).fill('basic')
  };
}

export function createRun(setup, seed = Date.now()>>>0, build) {
  require(Array.isArray(setup) && setup.length >= 1 && setup.length <= 6, 'Choose one to six heroes.');
  const selected = new Set(setup.map(hero => hero.id));
  require(selected.size === setup.length, 'Choose distinct heroes.');
  const secondEnergy=setup.length<=2;
  const slots=heroSlots(setup.length);
  if(secondEnergy)require(new Set(setup.map(hero=>hero.mentor)).size===setup.length,'Choose distinct second Heroic Energy cards.');
  const parsedSeed=parseSeed(seed)??0;
  const state = {
    version: saveVersion, seed: parsedSeed, random: randomSeedValue(parsedSeed), nextKey: 1, revision: 0,
    phase: 'rewards', depth: -1, node: null, history: [], revealedNodes: [], campfire: false, log: [], combat: null, reward: null,
    main: [], mainDiscard: [], virtueDeck: [], relicDeck: [], party: [], route: [], stats:{turns:0,detail:freshRunStats()}
  };
  for (const entry of setup) {
    require(Object.hasOwn(heroes,entry.id),'Choose a hero.');
    if(secondEnergy)require(Object.hasOwn(heroes,entry.mentor)&&!selected.has(entry.mentor),'Choose a Heroic Energy from an unplayed class.');
    const free=slots.map((_,slot)=>slot).filter(slot=>!state.party.some(hero=>heroSlot(setup,hero)===slot));
    if (entry.rank!==undefined) require(choice(ranks,entry.rank)&&(setup.length>3||free.includes(entry.rank)),'Choose different starting ranks.');
    const slot=free.find(slot=>slots[slot]===(entry.rank??heroes[entry.id].rank))??free[0];
    const modifiers=[...new Set(entry.modifiers??[])];
    require(modifiers.every(modifier=>difficultyModifierIds.includes(modifier)),'Choose valid difficulty modifiers.');
    const loadout = startingLoadout({...entry,modifiers});
    state.party.push({
      id:entry.id,rank:slots[slot],...(setup.length>3?{slot}:{}),hp:heroHP,modifiers,curseNext:false,
      deck:loadout.deck.map(id=>cardInstance(state,id)),
      energy:loadout.energy,heroic: (secondEnergy?[entry.id,entry.mentor]:[entry.id]).map(id=>({id,upgraded:false}))
    });
    const difficulty = modifiers.length ? modifiers.map(name=>name[0].toUpperCase()+name.slice(1)).join(', ') : 'Normal';
    note(state,`Started with ${heroes[entry.id].name} in ${ranks[slots[slot]]}${secondEnergy?' and '+heroes[entry.mentor].name+' Heroic Energy':''}. Difficulty · ${difficulty}.`);
  }
  state.stats.detail.decks=state.party.map(deckStats);
  if (build) state.stats.detail.build=build;
  const map = generateRoute(() => rng(state));
  state.route = map.route;
  state.mapLetter = map.letter;
  state.main = shuffle(state, structuredClone(mainDeck));
  state.virtueDeck = shuffle(state, copies(Object.keys(virtues), 2));
  state.relicDeck = shuffle(state, [...relicDeck]);
  state.relicDiscard = [];
  openRewards(state);
  return state;
}

function dealRewardRows(state) {
  const rows = [0, 1].map(() => Array.from({ length: 6 }, () => ({ card: drawMain(state), virtue: state.virtueDeck.pop() })));
  require(rows.flat().every(pair => pair.card && pair.virtue), 'The shared supply cannot deal Rewards.');
  return rows;
}

const emptyRewardPicks = state => state.party.map(()=>Array(state.party.length===1&&state.depth===-1?4:2).fill(null));

function openRewards(state, bonus = null) {
  state.phase = 'rewards';
  state.rewardVisualStart = state.visualSerial ?? 0;
  state.reward = {
    rows: dealRewardRows(state), picks: emptyRewardPicks(state), locked: false, bonus, add: null,
    tasks: state.party.map(() => [])
  };
  openDraftStats(state);
  note(state,state.node?'Opened Rewards.':'Opened the opening draft.');
}

function rerollRewards(state) {
  const reward = state.reward;
  require(state.phase==='rewards' && reward && !reward.locked,'Reroll Rewards before claiming them.');
  const oldPairs = reward.rows.flat();
  state.main.push(...oldPairs.map(pair=>pair.card));
  shuffle(state,state.main);
  state.virtueDeck.push(...oldPairs.map(pair=>pair.virtue));
  shuffle(state,state.virtueDeck);
  reward.rows = dealRewardRows(state);
  reward.picks = emptyRewardPicks(state);
  discardDraftStats(state,true);
  openDraftStats(state);
  note(state,'Rerolled Rewards.');
}

export function rewardOptions(state, heroIndex, virtue) {
  const hero = state.party[heroIndex];
  if (virtue === 'Improve') {
    return [
      ...hero.deck.filter(entry => cards[entry.id].next && cards[cards[entry.id].next])
        .map(entry => ({ key: `c-${entry.key}`, label: describeCard(entry).name, art:abilityArt(entry.id) })),
      ...hero.heroic.flatMap((energy, index) => energy.upgraded ? [] : [{ key: `e-${index}`, label: `${heroes[energy.id].name} Heroic Energy`, art:energyArt(energy.id) }])
    ];
  }
  if (virtue === 'Alter' || virtue === 'Refine') {
    return hero.deck.filter(entry=>entry.id!=='curse'&&entry.id!=='corruption'&&!cards[entry.id].core)
      .map(entry=>({key:`c-${entry.key}`,label:describeCard(entry).name,art:abilityArt(entry.id)}));
  }
  return [];
}

export function rewardVirtueRack(reward, seat) {
  if (reward.virtueRack?.[seat]) return reward.virtueRack[seat];
  const pending=reward.tasks[seat];
  const original=reward.picks[seat].flatMap((column,index)=>{
    const pair=reward.rows[index%2][column];
    return pair?[pair.virtue]:[];
  });
  if (reward.bonus) original.push(reward.bonus);
  let task=0;
  const rack=original.map(virtue=>{
    const completed=virtue!==pending[task];
    if (!completed) task++;
    return {virtue,completed};
  });
  return task===pending.length?rack:pending.map(virtue=>({virtue,completed:false}));
}

export const allRewardPairsSelected = reward => !reward.locked&&reward.picks.every(picks=>picks.every(col=>col!==null));

export function completedRewardAction(state) {
  if (state?.phase!=='rewards') return null;
  const {reward}=state;
  if (allRewardPairsSelected(reward)) return 'claim';
  return reward.locked&&reward.tasks.every(tasks=>!tasks.length)?'continue':null;
}

export function holdRewardAdvanceAfterUndo(state) {
  if (completedRewardAction(state)) state.reward={...state.reward,manualAdvance:true};
}

export function rewardReadySeats(state) {
  return state.phase==='rewards'&&state.reward.locked
    ?state.reward.tasks.flatMap((tasks,seat)=>tasks.length?[]:[seat]):[];
}

function claimRewards(state) {
  const {reward}=state;
  require(allRewardPairsSelected(reward), 'Select every required reward pair.');
  delete reward.manualAdvance;
  reward.locked=true;
  claimDraftStats(state);
  reward.picks.forEach((picks,seat)=>{
    reward.tasks[seat]=picks.map((col,index)=>{
      const pair=reward.rows[index%2][col];
      state.party[seat].deck.push(cardInstance(state,pair.card.id,pair.card.hit));
      pair.taken=true;
      return pair.virtue;
    });
    if (reward.bonus) reward.tasks[seat].push(reward.bonus);
    const cards=picks.map((col,index)=>reward.rows[index%2][col].card.id);
    const name=heroes[state.party[seat].id].name;
    note(state,`${name} claimed ${cards.map(id=>describeCard({id}).name).join(' and ')}.`);
    visual(state,`${name} claimed Rewards`,cards.map(abilityArt));
  });
}

function resolveReward(state, { hero: heroIndex, task, option }) {
  const reward = state.reward;
  require(reward.locked && choice(state.party, heroIndex) && choice(reward.tasks[heroIndex], task), 'Choose an unresolved reward.');
  const hero = state.party[heroIndex];
  const virtue = reward.tasks[heroIndex][task];
  const heroName = heroes[hero.id].name;
  let detail,beforeCard,afterCard;
  if (virtue === 'Add') {
    reward.add ??= Array.from({ length: 6 }, () => drawMain(state)).filter(Boolean);
    openAddStats(state);
    let extra;
    if (reward.add.some(Boolean)) {
      require(choice(reward.add, option) && reward.add[option], 'Choose one available card from the Add reveal.');
      extra = reward.add[option];
      reward.add[option] = null;
    } else {
      extra = drawMain(state);
    }
    if (extra) {
      hero.deck.push(cardInstance(state, extra.id, extra.hit));
      visual(state, `${heroName} added a card`, [abilityArt(extra.id)]);
      detail = describeCard(extra).name;
      afterCard={type:'card',id:extra.id};
    }
  }
  if (virtue === 'Discover' || virtue === 'Hone') {
    const basic = hero.energy.indexOf('basic');
    const replacesBasic = virtue === 'Hone' && basic >= 0;
    if (state.relicDeck.length) {
      if (replacesBasic) hero.energy.splice(basic, 1);
      const relic = state.relicDeck.pop();
      hero.energy.push(relic);
      detail = relics[relic].name;
      if (replacesBasic) beforeCard={type:'energy',id:'basic'};
      afterCard={type:'energy',id:relic};
      const action = replacesBasic ? 'honed Energy into a Relic' : virtue === 'Hone' ? 'gained a Relic from Hone' : 'discovered a Relic';
      visual(state, `${heroName} ${action}`,
        replacesBasic ? [energyArt('basic'),energyArt(relic)] : [energyArt(relic)], replacesBasic ? 'transform' : 'relic');
    }
  }
  if (['Improve', 'Alter', 'Refine'].includes(virtue)) {
    const options = rewardOptions(state, heroIndex, virtue);
    if (options.length) {
      const chosen=options.find(candidate=>candidate.key===option);
      require(chosen, 'Choose which card to change.');
      detail = chosen.label;
      const [type, id] = option.split('-');
      if (type === 'e') {
        const energy=hero.heroic[Number(id)];
        beforeCard={type:'heroic',id:energy.id};
        upgradeEnergy(state,energy);
        afterCard={type:'heroic',id:energy.id,upgraded:true};
      } else {
        const index = hero.deck.findIndex(card => card.key === Number(id));
        const entry = hero.deck[index];
        const before = abilityArt(entry.id);
        beforeCard={type:'card',id:entry.id};
        let after;
        if (virtue === 'Improve') {
          entry.id = cards[entry.id].next;
          after = abilityArt(entry.id);
          afterCard={type:'card',id:entry.id};
        } else {
          hero.deck.splice(index,1);
          if (cards[entry.id].hit) state.mainDiscard.push({id:entry.id,hit:entry.hit ?? 'Hit'});
        }
        if (virtue === 'Alter') {
          const replacement = drawMain(state);
          if (replacement) {
            hero.deck.push(cardInstance(state,replacement.id,replacement.hit));
            after = abilityArt(replacement.id);
            afterCard={type:'card',id:replacement.id};
          }
        }
        const action = virtue === 'Improve' ? 'improved a card' : after ? 'altered a card' : 'removed a card';
        visual(state, `${heroName} ${action}`, [before,after], after ? 'transform' : 'action');
      }
    }
  }
  recordVirtue(state,heroIndex,task,virtue,{before:beforeCard,after:afterCard,addIndex:option});
  reward.virtueRack ??= reward.tasks.map((_,seat)=>rewardVirtueRack(reward,seat));
  reward.virtueRack[heroIndex].filter(tile=>!tile.completed)[task].completed=true;
  reward.tasks[heroIndex].splice(task, 1);
  note(state, `${heroName} resolved ${virtue}${detail?` · ${detail}`:''}.`);
}

export function availableNodes(state) {
  const next=state.route[state.depth+1]??[];
  if(state.depth===0)return next.filter(node=>node.lane===state.node.lane||node.lane===state.node.lane+1);
  if(state.depth===1)return next.filter(node=>node.lane===state.node.lane||node.lane===state.node.lane-1);
  return next;
}

function revealReachable(state) {
  const revealed = new Set(state.revealedNodes ?? []);
  const newlyRevealed = availableNodes(state).filter(node=>!revealed.has(node.id));
  state.revealedNodes=[...revealed,...newlyRevealed.map(node=>node.id)];
  if (newlyRevealed.length) note(state,`Revealed ${newlyRevealed.map(encounterName).join(', ')} on the map.`);
}
function upgradeEnergy(state, source) {
  if (source.upgraded) return;
  source.upgraded = true;
  visual(state, `${heroes[source.id].name} upgraded Heroic Energy`,
    [energyArt(source.id),energyArt(source.id,true)], 'transform');
}
function energySource(state,id,item={}) {
  return {key:state.nextKey++,id,type:item.type??(relics[id]?'relic':'basic'),ready:true,
    name:item.type==='heroic'?heroes[id].name+' Energy':relics[id]?.name??'Basic Energy',...item};
}
function startCombat(state,id) {
  const options=availableNodes(state);
  const node=options.find(node=>node.id===id);
  require(node,'That encounter is out of reach.');
  revealReachable(state);
  enterCombat(state,node,options);
}

export function startingEnemies(node) {
  return encounters[node.encounter].foes.map(kind=>
    node.depth===1&&enemies[kind].elite?enemies[kind].alternate??kind:kind);
}

function jumpToEncounter(state,id,location) {
  require(Object.hasOwn(encounters,id),'Choose an encounter from the catalog.');
  require(location===undefined || Object.hasOwn(locations,location),'Choose a Location from the catalog.');
  const encounter = encounters[id];
  const all = state.route.flat();
  let node = all.find(slot=>slot.encounter===id);
  if (!node) {
    const eligible = all.filter(slot=>encounter.boss ? slot.depth===2 : slot.depth<2);
    const open = eligible.filter(slot=>!state.history.includes(slot.id));
    const candidates = open.length ? open : eligible;
    node = candidates.find(slot=>encounters[slot.encounter].region===encounter.region)
      ?? availableNodes(state).find(slot=>candidates.includes(slot))
      ?? candidates[0];
    const validLocations = regions[encounter.region].locations;
    node.encounter = id;
    node.location = validLocations.includes(node.location) ? node.location : validLocations[0];
  }
  if (location!==undefined) node.location = location;
  if (state.phase==='rewards') closeRewards(state);
  if (state.party.every(hero=>hero.hp<=0)) recoverExhaustedHeroes(state);
  state.revealedNodes = [...new Set([...(state.revealedNodes??[]),node.id])];
  enterCombat(state,node);
}

export const campfireNeedsHealing = state => state.party.some(hero=>hero.hp<heroHP);

function restAtCampfire(state,beforeZenith=false) {
  state.campfire=true;
  const before=state.party.map(hero=>hero.hp);
  for (const hero of state.party) {
    hero.hp=hero.modifiers.includes('heroic')?Math.min(heroHP,hero.hp+5):heroHP;
  }
  recordCampfire(state,before);
  const healing=state.party.map((hero,index)=>`${heroes[hero.id].name}: ${hpChange(before[index],hero.hp)}`).join(' · ');
  note(state,`Campfire${beforeZenith?' before the Zenith':''} · ${healing}.`);
  return state.party.map((hero,index)=>hero.hp-before[index]);
}

function enterCombat(state,node,alternatives) {
  const encounter=encounters[node.encounter], location=locations[node.location];
  const campfireHealing=encounter.final&&!state.campfire&&campfireNeedsHealing(state)?restAtCampfire(state,true):null;
  delete state.lastCombatMotion;
  if (state.combat) closeFightStats(state,'interrupted');
  state.depth=node.depth;state.node=node;state.phase='combat';
  openFightStats(state,alternatives);
  const lineup=startingEnemies(node);
  let slot=0;
  state.combat={
    round:0,queue:[],contexts:{},prompt:null,summons:[...encounter.summons],movedRanks:{},eliteFacesReady:true,
    location:{id:'location',hp:location.hp,max:location.hp,slot:2*location.range,tokens:{}},
    enemies:lineup.map(kind=>{
      const foe=enemyRules.makeEnemy(state,kind,slot);
      slot+=enemies[kind].large?2:1;
      return foe;
    }),
    heroes:state.party.map(hero=>({
      draw:shuffle(state,[...hero.deck]),discard:[],hand:[],played:[],loss:[],energyDeck:shuffle(state,[...hero.energy]),
      energy:hero.heroic.map(item=>energySource(state,item.id,{...item,type:'heroic'})),tokens:{},focus:0,mana:0,
      floating:0,discounts:{},aggressive:0,sustains:0
    }))
  };
  if (campfireHealing) state.combat.campfireHealing=campfireHealing;
  state.party.forEach((hero,index)=>{
    for (const source of state.combat.heroes[index].energy) recordCardEffect(state,energyCardSource(source,index),'dealt');
    if(hero.curseNext){curseHero(state,index);hero.curseNext=false;}
  });
  note(state,`Entered ${encounterName(node)}.`);
  state.battleVisualStart = state.visualSerial ?? 0;
  visual(state, `Entered ${encounterName(node)}`, lineup.map(enemyArt));
  nextRound(state);
  effects.pump(state);
}
const live=actor=>!actor.dead&&(actor.hp===null||actor.hp>0);
const active=battle=>battle.enemies.filter(live).sort((a,b)=>a.slot-b.slot);
function targetsInRange(state,range) {
  const battle=state.combat;
  return [...active(battle),...(live(battle.location)?[battle.location]:[])]
    .filter(foe=>Math.floor(foe.slot/2)<=range).sort((a,b)=>a.slot-b.slot);
}
export function tidecallerEaseChoice(state,seat,key) {
  const pending=state.combat?.pendingEase?.find(item=>item.hero===seat&&(key===undefined||item.key===key));
  if (!pending) return null;
  const context={hero:seat,heroic:'tidecaller'};
  const targets=targetsInRange(state,2).map(foe=>[foeName(state,foe),['set','target',foe.id]]);
  return {key:pending.key,context,targets};
}
function logCardToken(state,actor,token,from,to,action) {
  if (!state.combat||!cardLogActive(state)||from===to) return;
  const anchor=heroMotionAnchor(state,actor);
  if (!anchor) return;
  const seat=state.combat.heroes.indexOf(actor);
  const art=actorArt(state,seat<0?actor:state.party[seat]);
  visual(state,`${art.name} ${action} ${Math.abs(to-from)} ${token} · ${from} → ${to}`,[tokenArt(token)],'action',anchor,[art]);
}
function statusOrigins(actor,name,count) {
  const origins=count?(actor[name+'Origins']??[]).slice(-count):[];
  return [...Array(count-origins.length).fill(null),...origins];
}
const trackedTokenOrigins=new Set(['poison','bleed','weak','blind','vulnerable','stealth','block','tough',
  'strength','keen','ward','move','power','mark']);
function trimTokenOrigins(actor,name,count) {
  const key=name+'Origins';
  if (!actor[key]) return;
  if (count) actor[key]=statusOrigins(actor,name,actor.tokens[name]).slice(0,count);
  else delete actor[key];
}
const wardBlocksToken = token => negativeTokens.includes(token);
function showTokenChange(state,actor,mode,name,before,after) {
  const anchor=heroMotionAnchor(state,actor);
  if (anchor) combatMotion(state,mode,mode==='spend'?anchor:null,mode==='gain'?anchor:null,
    [{...tokenArt(name),before:{[name]:before},after:{[name]:after}}]);
}
function addToken(state,actor,name,amount,applied=false,source,deferred,stackSources) {
  if(!amount||!actor||enemies[actor.kind]?.immunity?.includes(name) ||
    actor.id==='location'&&['poison','bleed'].includes(name))return;
  if(name==='focus'||name==='mana'){
    const before=actor[name];
    actor[name]=Math.min(10,before+amount);
    if (source?.tokenCredits?.length||stackSources||actor[name+'Origins']) {
      const gained=actor[name]-before;
      actor[name+'Origins']=[...statusOrigins(actor,name,before),
        ...(stackSources?stackSources.slice(0,gained):Array(gained).fill(source??null))];
    }
    recordToken(state,actor,name,actor[name]-before,applied,source);
    if (actor[name]>before) showTokenChange(state,actor,'gain',name,before,actor[name]);
    logCardToken(state,actor,name,before,actor[name],'gained');
    return;
  }
  let warded=0;
  if(wardBlocksToken(name)&&actor.tokens.ward) {
    const cancelled=Math.min(amount,actor.tokens.ward);
    recordWardBlock(state,actor,name,cancelled);
    recordConsumed(state,actor,'ward',false,undefined,'used',cancelled,statusOrigins(actor,'ward',cancelled));
    logCardToken(state,actor,'ward',actor.tokens.ward,actor.tokens.ward-cancelled,'spent');
    if (deferred) deferred.ward=actor.tokens.ward;
    trimTokenOrigins(actor,'ward',actor.tokens.ward-cancelled);
    actor.tokens.ward-=cancelled;amount-=cancelled;
    warded=cancelled;
    if (!deferred) showTokenChange(state,actor,'spend','ward',actor.tokens.ward+cancelled,actor.tokens.ward);
  }
  const opposite={strength:'weak',weak:'strength',block:'vulnerable',vulnerable:'block'}[name];
  const cancelled=Math.min(amount,actor.tokens[opposite]??0);
  if(cancelled){
    logCardToken(state,actor,opposite,actor.tokens[opposite],actor.tokens[opposite]-cancelled,'lost');
    if (deferred) deferred[opposite]=actor.tokens[opposite];
    trimTokenOrigins(actor,opposite,actor.tokens[opposite]-cancelled);
    actor.tokens[opposite]-=cancelled;
    if (!deferred) showTokenChange(state,actor,'spend',opposite,actor.tokens[opposite]+cancelled,actor.tokens[opposite]);
  }
  if(amount>cancelled){
    const before=actor.tokens[name]??0;
    actor.tokens[name]=before+amount-cancelled;
    if (trackedTokenOrigins.has(name)&&(source||stackSources||actor[name+'Origins'])) {
      actor[name+'Origins']=[...statusOrigins(actor,name,before),
        ...(stackSources?stackSources.slice(warded+cancelled):Array(amount-cancelled).fill(source??null))];
    }
    recordToken(state,actor,name,amount-cancelled,applied,source);
    showTokenChange(state,actor,'gain',name,before,actor.tokens[name]);
    logCardToken(state,actor,name,before,actor.tokens[name],'gained');
  }
}
function keepsPhantasmStealth(state,actor) {
  return actor.kind==='MA03+'&&state.combat.enemies.some(shadow=>
    shadow.kind==='MA08'&&live(shadow)&&(shadow.slot+1===actor.slot||actor.slot+2===shadow.slot));
}

function take(state,actor,token,consumed=false,performer,deferred,usage) {
  if(!actor?.tokens[token])return false;
  if (token==='stealth'&&keepsPhantasmStealth(state,actor)) return false;
  const origin=actor[token+'Origins']?.at(-1);
  trimTokenOrigins(actor,token,actor.tokens[token]-1);
  actor.tokens[token]--;
  recordConsumed(state,actor,token,consumed,performer,usage,1,[origin]);
  if (actor.kind&&!consumed&&Number.isInteger(origin?.seat)) recordTokenUse(state,origin.seat,token);
  if (deferred) deferred[token]??=actor.tokens[token]+1;
  else showTokenChange(state,actor,'spend',token,actor.tokens[token]+1,actor.tokens[token]);
  logCardToken(state,actor,token,actor.tokens[token]+1,actor.tokens[token],consumed?'consumed':'spent');
  return true;
}
export function canMoveHero(state,index,slot) {
  const battle = state.combat;
  return Boolean(heroTurnOpen(state) && !battle.prompt && choice(state.party,index) && choice(heroSlots(state.party.length),slot) &&
    Math.abs(slot-heroSlot(state.party,state.party[index]))===1 && battle.heroes[index].tokens.move>0);
}
function moveHero(state,index,slot) {
  const slots=heroSlots(state.party.length);
  const hero=state.party[index], previous=heroSlot(state.party,hero);
  const other=state.party.find(ally=>ally!==hero&&heroSlot(state.party,ally)===slot);
  if(other) {
    other.rank=slots[previous];
    if (state.party.length>3) other.slot=previous;
  }
  hero.rank=slots[slot];
  if (state.party.length>3) hero.slot=slot;
  if (state.phase!=='combat') return;
  if (previous!==slot) {
    const moves=[{anchor:`hero:${index}`,old:previous,slot}];
    if (other) moves.push({anchor:`hero:${state.party.indexOf(other)}`,old:slot,slot:previous});
    combatMotion(state,'hero-move',null,null,[{anchors:moves.map(move=>move.anchor),moves}]);
    recordActionValue(state,'Move',Math.abs(previous-slot),index);
  }
  const rank=hero.rank;
  note(state,`${heroes[hero.id].name} moved to ${ranks[rank]}.`);
  visual(state, `${heroes[hero.id].name} ${other ? 'swapped into' : 'moved to'} ${ranks[rank]}`, [actorArt(state,hero),tokenArt('move')]);
}
function compact(state,afterDeath=false) {
  if(enemyRules.movementBlocked(state))return;
  let slot=0;
  const moved=[];
  for(const foe of active(state.combat)){
    const old=foe.slot;
    foe.slot=slot;
    if (old!==slot) moved.push({foe,old});
    slot+=enemies[foe.kind].large?2:1;
  }
  if (moved.length) {
    const moves=moved.map(({foe,old})=>({anchor:'target:'+foe.id,old,slot:foe.slot}));
    combatMotion(state,afterDeath?'death-advance':'enemy-advance',null,null,[{anchors:moves.map(move=>move.anchor),moves}]);
  }
  for (const {foe,old} of moved) enemyRules.onMove(state,foe,old);
}
function pushPlan(state,id,direction) {
  if (id==='location') {
    const location=state.combat.location, slot=location.slot+2*direction;
    return live(location)&&slot>=0&&slot<=4?[[location,slot]]:[];
  }
  const sorted=active(state.combat), from=sorted.findIndex(foe=>foe.id===id), target=sorted[from];
  if(from<0||sorted.length===1||enemyRules.movementBlocked(state))return [];
  const width=enemy=>enemies[enemy.kind].large?2:1;
  const other=sorted[from+direction], old=target.slot;
  if (other && (direction<0?other.slot+width(other)===old:old+width(target)===other.slot)) {
    return direction<0?[[target,other.slot],[other,other.slot+width(target)]]:
      [[target,old+width(other)],[other,old]];
  }
  const to=old+direction;
  return to>=0&&to+width(target)<=6?[[target,to]]:[];
}

export const canPushEnemy = (state,id,direction) => pushPlan(state,id,direction).length>0;

function pushEnemy(state,id,direction) {
  const plan=pushPlan(state,id,direction);
  if (!plan.length) return false;
  const [[target,slot], [other,otherSlot]=[]]=plan;
  const old=target.slot, former=other?.slot;
  const pushed=forecasts.get(state)?.pushed;
  target.slot=slot;
  pushed?.add(target);
  const moves=[{anchor:'target:'+target.id,old,slot}];
  if (other) moves.push({anchor:'target:'+other.id,old:former,slot:otherSlot});
  combatMotion(state,'push-move',null,null,[{anchors:moves.map(move=>move.anchor),moves}]);
  if (id==='location') {
    const name=locations[state.node.location].name;
    note(state,`${name} moved to ${ranges[slot/2]}.`);
    visual(state,`${name} moved to ${ranges[slot/2]}`,[actorArt(state,target)],'action','target:location');
    return true;
  }
  if (other) {
    other.slot=otherSlot;
    pushed?.add(other);
  }
  enemyRules.onMove(state,target,old);
  if (other) enemyRules.onMove(state,other,former);
  const slotName=slot=>`${ranges[Math.floor(slot/2)]} ${slot%2+1}`;
  const move=other?`swapped with ${enemies[other.kind].name}`:'moved';
  visual(state,`${enemies[target.kind].name} ${move} · ${slotName(old)} → ${slotName(target.slot)}`,
    [enemyArt(target.kind)],'action','target:'+target.id);
  return true;
}

function possiblePushMoves(state,id,directions) {
  const moves=new Map();
  for (const direction of directions) {
    for (const [actor,to] of pushPlan(state,id,direction)) {
      const choices=moves.get(actor)??[];
      if (!choices.some(move=>move.to===to)) choices.push({from:actor.slot,to,possible:true});
      moves.set(actor,choices);
    }
  }
  return moves;
}

const pendingPushSteps=prompt=>prompt?.choices.flatMap(([,step])=>step?.[0]==='do-push'?[step]:[])??[];

export function pendingPushForecast(state) {
  const steps=pendingPushSteps(state.combat?.prompt);
  if (!steps.length) return null;
  const [,id,,count]=steps[0];
  const changes=[...possiblePushMoves(state,id,steps.map(step=>step[2]))].map(([actor,pushMoves])=>({
    id:'target:'+actor.id,name:foeName(state,actor),tokens:[],push:actor.id===id?count:0,pushMoves
  }));
  return {target:'target:'+id,changes};
}

function damagePortions(source,amount) {
  if (!Array.isArray(source)) return null;
  const portions=[];
  for (const part of source) {
    const loss=Math.min(amount,part.amount);
    if (loss) portions.push({...part,amount:loss});
    amount-=loss;
    if (!amount) break;
  }
  return portions;
}

function damageMotion(state,anchor,change,impact,portions) {
  const detail=new Map();
  for (const {token,amount} of portions??[]) detail.set(token,(detail.get(token)??0)+amount);
  combatMotion(state,'hp',anchor,null,[{...change,...(impact?{impact}:{}),
    ...(detail.size?{damageParts:[...detail].map(([type,amount])=>({type,amount}))}:{})}]);
}

function damage(state,target,amount,fromAttack=false,source,impact,damageStats={},group) {
  const forecast=forecasts.get(state);
  const forecastDamage=forecast?.damage.get(target)??0;
  const previousHP=target.hp;
  const seat=state.party.indexOf(target);
  const enemyDot=target.kind&&Array.isArray(source);
  if (previousHP>0&&amount>0&&protectedByBarricade(state,target)) {
    damageMotion(state,'target:'+target.id,{previous:previousHP,hp:previousHP,amount:0,hit:fromAttack,blocked:true,barricade:true},impact);
    return 0;
  }
  if (previousHP===null||!(amount>0)||
      (seat>=0?target.infiniteHealth:!enemyDot&&previousHP<=0)) return 0;
  const real=seat>=0?amount:Math.min(Math.max(0,previousHP),amount);
  const portions=damagePortions(source,real);
  const shownPortions=enemyDot?source:portions;
  target.hp=previousHP-(enemyDot?amount:real);
  const defeated=previousHP>0&&target.hp<=0;
  const anchor=seat>=0?'hero:'+seat:'target:'+target.id;
  const reported=fromAttack||enemyDot?amount:real;
  damageMotion(state,anchor,{previous:previousHP,hp:target.hp,label:`−${reported} HP`,hit:fromAttack,amount:reported,
    ...(group===undefined?{}:{group}),
    ...(target.kind&&defeated&&!enemies[target.kind].grey?{finisher:{seat:portions?.at(-1)?.target?.seat??source?.seat}}:{}),
    ...((target.kind||target.id==='location')&&defeated&&amount>reported?{lethalDamage:amount}:{}),
    ...(fromAttack&&amount>real?{displayHP:previousHP-amount}:{})},impact,shownPortions);
  if (target.kind&&amount>real) {
    if (portions) {
      let hp=real;
      for (const part of damagePortions(source,amount)) {
        const dealt=Math.min(hp,part.amount);
        recordOverkill(state,part.target,part.amount-dealt);
        hp-=dealt;
      }
    } else recordOverkill(state,source,amount-real);
  }
  if (forecast) {
    forecast.damage.set(target,forecastDamage+real);
    if (fromAttack&&amount>real) forecast.overkill.set(target,(forecast.overkill.get(target)??0)+amount-real);
  }
  const causes=[];
  if (portions) {
    const totals=new Map();
    for (const part of shownPortions) {
      const name=part.token==='poison'?'Poison':'Bleed';
      totals.set(name,(totals.get(name)??0)+part.amount);
    }
    for (const [index,part] of portions.entries()) {
      recordDamage(state,target,part.amount,part.target,defeated&&index===portions.length-1,
        {token:part.token,abilityBonus:part.abilityBonus});
    }
    causes.push(...Array.from(totals,([name,loss])=>`${name} ${loss}`));
  } else {
    recordDamage(state,target,real,source,defeated,{attack:fromAttack,...damageStats});
    if (!fromAttack&&!damageStats.abilityBonus&&seat<0&&Number.isInteger(source?.seat)) {
      recordActionValue(state,'Deal True Damage',real,source.seat);
    }
    if (source) causes.push(cards[source.id]?.name??relics[source.id]?.name??enemies[source.id]?.name??locations[source.id]?.name??source.id);
  }
  if (seat>=0&&previousHP<=0) {
    const name=heroes[target.id].name;
    visual(state,`${name} took ${real} damage while exhausted · each hero loses 1 in-play Energy`,
      [actorArt(state,target)],'exhausted-hit',anchor);
    state.combat.exhaustedHits=(state.combat.exhaustedHits??0)+1;
  } else if (!fromAttack) {
    const art=actorArt(state,target);
    const cause=causes.length?' from '+causes.join(' + '):'';
    visual(state,`${art.name} lost ${reported} HP${cause} · ${hpChange(previousHP,target.hp)}`,[art],'action',anchor,[art]);
  }
  if (defeated&&seat>=0) {
    const actor=state.combat.heroes[seat];
    if (actor.energyDeck.length&&state.party.some(hero=>hero.hp>0)) {
      combatMotion(state,'stack','energyDeck:'+seat,'loss:'+seat,[],null,actor.energyDeck.length);
    }
    actor.energyDeck=[];
    note(state,`${heroes[target.id].name} is exhausted.`);
  }
  if (target.hp===0&&target.id==='location') combatMotion(state,'death',anchor,null,[actorArt(state,target)]);
  enemyRules.onDamage(state,target,real,fromAttack);
  return enemyDot?reported:real;
}
function resolveDeaths(state) {
  const battle=state.combat;
  let defeated=false;
  const scavengers=[];
  for(let count=0;count<40;count++){
    const dead=battle.enemies.find(foe=>foe.hp!==null&&foe.hp<=0&&!foe.dead);
    if(!dead)break;
    dead.dead=true;
    defeated=true;
    combatMotion(state,'death','target:'+dead.id,null,[{...enemyArt(dead.kind),actor:structuredClone(dead)}]);
    recordEnemy(state,dead.kind,'defeated');
    note(state,`${enemies[dead.kind].name} was defeated.`);
    visual(state, `${enemies[dead.kind].name} defeated`, [enemyArt(dead.kind)]);
    enemyRules.onDeath(state,dead);
    if (heroTurnOpen(state)) for (const [hero,actor] of battle.heroes.entries()) {
      if (!actor.tokens.power) continue;
      for (const card of actor.played) {
        if (card.id==='CW02') scavengers.push({hero,card:card.id,key:card.key,enemyDefeatTrigger:true});
      }
    }
  }
  for (const context of scavengers.reverse()) {
    effects.start(state,context,[['optional-spend','power',[['draw',2]],'Spend 1 Power to draw 2 cards?'],['check-combat-end']],true);
  }
  if (defeated) compact(state,true);
}
function finishDefeatIfNeeded(state) {
  const reason=state.party.every(hero=>hero.hp<=0)?'All heroes exhausted':
    state.combat.heroes.some(actor=>!actor.energy.length&&actor.energyLoss?.length)?'A hero has lost their last Energy':null;
  if (!reason) return false;
  stopForecast(state,reason);
  return completeCombat(state,false,reason);
}

function finishIfNeeded(state, resolvePendingEffects=false) {
  if (finishDefeatIfNeeded(state)) return true;
  if (active(state.combat).some(foe=>foe.hp!==null&&!enemies[foe.kind].grey)) {
    delete state.combat.victoryPending;
    return false;
  }
  if (resolvePendingEffects) {
    state.combat.victoryPending=true;
    return false;
  }
  // The final enemy's death still triggers Skull Scavenger before the combat closes.
  if (state.combat.queue.some(({context})=>state.combat.contexts[context]?.enemyDefeatTrigger)) return true;
  stopForecast(state,'Combat won');
  if (state.combat.enemyTurn) {
    cleanupEnemyIntentions(state,true);
    for (const [index] of state.party.entries()) cleanupHeroCards(state,index);
  }
  return completeCombat(state,true);
}

function completeCombat(state, won, defeatReason, endRun=false) {
  const encounter=encounters[state.node.encounter];
  closeFightStats(state,won?'won':'lost');
  if(won) for(const [index,hero] of state.party.entries()) {
    for(const energy of hero.heroic) {
      const source=state.combat.heroes[index].energy.find(item=>item.type==='heroic'&&item.id===energy.id);
      if(source) energy.upgraded=source.upgraded;
    }
  }
  landPlayedCards(state);
  state.lastCombatMotion=state.combat.motionEvents;
  state.combat=null;
  if(!won){
    state.phase='defeat';
    state.defeatReason=defeatReason;
    note(state,'Defeat');
    visual(state,state.defeatReason,startingEnemies(state.node).map(enemyArt),'outcome');
    return true;
  }
  recoverExhaustedHeroes(state);
  if (!state.history.includes(state.node.id)) state.history.push(state.node.id);
  if (encounter.final || endRun) {
    state.phase='victory';
    note(state,'Victory');
    visual(state,endRun?'Run won through Debug':`Defeated ${encounterName(state.node)}`,encounter.foes.map(enemyArt),'outcome');
  } else {
    note(state,`Defeated ${encounterName(state.node)}.`);
    openRewards(state,encounter.bonus);
  }
  return true;
}

function finishDebugRun(state, won) {
  require(['rewards','formation','map','combat'].includes(state.phase),'The run has ended.');
  const reason='Run ended through Debug';
  state.debugOutcome=true;
  if (!won) for (const hero of state.party) hero.hp=0;
  if (state.phase==='combat') return completeCombat(state,won,reason,true);
  if (state.reward) {
    discardDraftStats(state);
    state.reward=null;
  }
  state.phase=won?'victory':'defeat';
  if (!won) state.defeatReason=reason;
  note(state,won?'Victory':'Defeat');
  visual(state,won?'Run won through Debug':reason,[],'outcome');
}

function recoverExhaustedHeroes(state) {
  for(const hero of state.party)if(hero.hp<=0){
    hero.hp=hero.modifiers.includes('heroic')?1:5;
    hero.curseNext=hero.modifiers.includes('corrupted');
  }
}

export function curseCardsRemaining(state) {
  const inPlay = state.combat?.heroes.reduce((total,hero)=>total+curseZones.reduce((count,zone)=>
    count+hero[zone].filter(entry=>entry.id==='curse').length,0),0) ?? 0;
  return Math.max(0,curseDeckSize-inPlay);
}

function curseHero(state,index,zone='discard',count=1,deferred,source) {
  const actor=state.combat.heroes[index];
  let remaining = curseCardsRemaining(state);
  const before=remaining;
  for(let i=0;i<count&&remaining>0;i++){
    if(take(state,actor,'ward',false,undefined,deferred)) {
      recordWardBlock(state,actor,'curse');
      continue;
    }
    stopForecast(state,'A Curse may be added');
    const entry=cardInstance(state,'curse');
    recordCardPresence(state,{type:'cards',id:entry.id,seat:index});
    remaining--;
    if(zone==='discard')actor.discard.push(entry);
    else actor.draw.push(entry);
    combatMotion(state,'curse','curse',(zone==='discard'?'discard':'draw')+':'+index,
      [{...abilityArt('curse'),recipient:'hero:'+index,key:entry.key}]);
    if(zone==='shuffle'){
      shuffle(state,actor.draw);
      combatMotion(state,'shuffle','draw:'+index,'draw:'+index);
    }
    visual(state, `${heroes[state.party[index].id].name} gained a Curse`, [abilityArt('curse')]);
  }
  if (remaining<before) {
    recordActionValue(state,'Receive Curse',before-remaining,index);
    recordOpponentEffect(state,source,index,'cursesGiven',before-remaining);
  }
}
function curse(state,zone='discard',count=1,source) {
  const battle=state.combat;
  const phase='party-curse:'+(battle.motionSerial??0);
  state.party.forEach((_,seat)=>{
    const serial=battle.motionSerial??0;
    curseHero(state,seat,zone,count,undefined,source);
    for (const event of battle.motionEvents??[]) {
      if (event.id>serial) event.partyMotion={phase,seat};
    }
  });
}
function draw(state,index,count,showBadge=true,redPhase,performer=index,source) {
  const actor=state.combat.heroes[index], keys=[], drawn=[];
  if (count>0 && (actor.draw?.length || actor.discard?.length || actor.infiniteDraw || !actor.draw)) {
    stopForecast(state,`Draw up to ${count} ${count===1?'card':'cards'}`);
  }
  for(let i=0;i<count;i++){
    if(!actor.draw.length&&actor.discard.length){
      const discard=actor.discard.splice(0);
      combatMotion(state,'stack','discard:'+index,'draw:'+index,discard.slice(0,3).map(entry=>abilityArt(entry.id)),index,discard.length);
      actor.draw=shuffle(state,discard);
      combatMotion(state,'shuffle','draw:'+index,'draw:'+index);

      if(actor.energy.some(source=>source.type==='heroic'&&source.id==='tidecaller')) {
        if (state.concurrentChoices) (state.combat.pendingEase??=[]).push({hero:index,key:state.nextKey++});
        else effects.start(state,{hero:index,heroic:'tidecaller'},[['trigger-card'],['choose-target',2,[['push',2],['damage',2]]],['finish']]);
      }
    }
    if (actor.infiniteDraw && !actor.draw.length) {
      const templates = state.party[index].deck;
      const template = templates[Math.floor(rng(state)*templates.length)] ?? {id:'strike'};
      actor.draw.push(cardInstance(state,template.id,template.hit));
    }
    const entry=actor.draw.pop();
    if (entry) {
      actor.hand.push(entry);
      recordCardPresence(state,{type:'cards',id:entry.id,seat:index});
      recordCardDraw(state,{type:'cards',id:entry.id,seat:index},redPhase,source);
      keys.push(entry.key);
      const art=abilityArt(entry.id);
      drawn.push(art);
      combatMotion(state,'deal','draw:'+index,`hand:${index}:${entry.key}`,[art],index);
    }
  }
  if (drawn.length) {
    if (showBadge) state.combat.motionEvents.at(-1).cardCount=drawn.length;
    if (redPhase!=='draw') recordActionValue(state,'Draw',drawn.length,index,1,redPhase);
    if (!redPhase) recordControl(state,'cardsDrawnOutsideRed',drawn.length,performer);
    visual(state, `${heroes[state.party[index].id].name} drew ${drawn.length === 1 ? 'a card' : drawn.length+' cards'}`, drawn,'action','hero:'+index);
  }
  return keys;
}
function playEnergy(state,index,count,redPhase) {
  const actor=state.combat.heroes[index];
  if (count>0 && (actor.energyDeck?.length || !actor.energyDeck)) stopForecast(state,'Play Energy from the Energy Deck');
  const dealt=actor.energyDeck.splice(0,count);
  for(const id of dealt){
    const source=energySource(state,id);
    actor.energy.push(source);
    combatMotion(state,'deal','energyDeck:'+index,`energy:${index}:${source.key}`,[{...energyArt(id),id}]);
    const statSource=energyCardSource(source,index);
    recordCardDraw(state,statSource,redPhase);
    recordCardEffect(state,statSource,'dealt');
    if (relics[id]?.played?.length) recordUse(state,'relics',id,index,'triggered');
    for(const [,token,amount] of relics[id]?.played??[])addToken(state,actor,token,amount,false,{type:'relics',id,seat:index});
  }
  if (dealt.length) {
    if (redPhase!=='energy') recordActionValue(state,'Play Energy',dealt.length,index);
    if (!redPhase) recordControl(state,'energyOutsideRed',dealt.length,index);
    visual(state, `${heroes[state.party[index].id].name} drew Energy`, dealt.map(id=>energyArt(id)),'action','hero:'+index);
  }
  return dealt.length;
}
function startEffects(state,target,actor,isHero=false) {
  const anchor=isHero?'hero:'+state.party.indexOf(target):heroMotionAnchor(state,actor);
  if (!isHero&&actor.tokens.tough) {
    combatMotion(state,'battle-token-update',anchor,null,[{before:{tough:actor.tokens.tough},after:{tough:0}}]);
    delete actor.toughOrigins;
    actor.tokens.tough=0;
  }
  const poison=actor.tokens.poison??0,bleed=actor.tokens.bleed??0;
  const group=`status:${state.combat.round}:${anchor}`;
  if (bleed) {
    const origins=statusOrigins(actor,'bleed',bleed);
    const dealt=damage(state,target,2*bleed,false,origins.map(source=>({
      token:'bleed',amount:2,target:source??{type:'status',id:'Bleed'}
    })),undefined,undefined,group);
    if (dealt>0) for (const source of origins) recordTokenUse(state,source?.seat,'bleed');
    if (isHero) {
      if (target.hp<=0&&finishDefeatIfNeeded(state)) return;
      enemyRules.onHeroBleed(state);
    }
    actor.tokens.bleed=Math.floor(bleed/2);
    if (!isHero) {
      for (const [index,hero] of state.combat.heroes.entries()) {
        const source=hero.played.find(card=>card.id==='RV18');
        if (source) {
          pulseCard(state,index,source);
          actor.tokens.bleed=bleed;
        }
      }
    }
    if (actor.bleedOrigins) actor.bleedOrigins=actor.tokens.bleed?origins.slice(-actor.tokens.bleed):[];
    if (actor.tokens.bleed!==bleed) {
      combatMotion(state,'battle-token-update',anchor,null,[{before:{bleed},after:{bleed:actor.tokens.bleed},afterDamage:true}]);
    }
  }
  if (!poison||(isHero&&target.hp<=0)) return;
  const origins=statusOrigins(actor,'poison',poison);
  const portions=origins.map(source=>({
    token:'poison',amount:1,target:source??{type:'status',id:'Poison'}
  }));
  if (!isHero) {
    for (const [index,hero] of state.combat.heroes.entries()) {
      for (const source of hero.played.filter(boostsPoison)) {
        pulseCard(state,index,source);
        for (const origin of origins) portions.push({token:'poison',amount:1,abilityBonus:true,
          target:{type:'cards',id:source.id,seat:index,tokenCredits:origin?.tokenCredits}});
      }
    }
  }
  const dealt=damage(state,target,portions.reduce((sum,part)=>sum+part.amount,0),false,portions,undefined,undefined,group);
  if (dealt>0) for (const source of origins) recordTokenUse(state,source?.seat,'poison');
  if (isHero&&target.hp<=0) finishDefeatIfNeeded(state);
}
const intentionCopies = (heroCount, short) => heroCount<=2&&short?2:3;
export const buildIntentionDeck = (heroCount, short=false) =>
  ranks.flatMap((_,rank)=>copies([rank],intentionCopies(heroCount,short)));

function syncIntentionDeck(state) {
  const battle=state.combat;
  const copiesPerRank=intentionCopies(state.party.length,state.shortIntentionDeck);
  if (!Array.isArray(battle.intentionDeck)||battle.intentionDeckSize===copiesPerRank*ranks.length) return;
  // Preserve assigned Intentions. A third copy already on the board leaves with the next shuffle.
  const assigned=[...battle.enemies,battle.location].flatMap(actor=>actor.intentions??[]);
  const remaining=ranks.map((_,rank)=>Math.max(0,copiesPerRank-assigned.filter(card=>card===rank).length));
  battle.intentionDeck=battle.intentionDeck.filter(rank=>{
    if (!(remaining[rank]>0)) return false;
    remaining[rank]--;
    return true;
  });
  remaining.forEach((count,rank)=>{
    if (count>0) battle.intentionDeck.push(...copies([rank],count));
  });
  battle.intentionDeckSize=copiesPerRank*ranks.length;
}

function nextRound(state) {
  const battle=state.combat;
  battle.turnTransition=true;
  battle.round++;
  recordRoundCardPresence(state);
  combatMotion(state,'turn-banner',null,null,[{team:'hero',round:battle.round}]);
  combatMotion(state,'shuffle-intention','intention-deck','intention-deck');
  const intentions=battle.intentionDeck=shuffle(state,buildIntentionDeck(state.party.length,state.shortIntentionDeck));
  battle.intentionDeckSize=intentions.length;
  for(const foe of active(battle)){
    foe.intentions=enemies[foe.kind].power===null?[]:intentions.splice(0,enemies[foe.kind].large?2:1);
  }
  battle.location.intentions=[];
  for (const source of active(battle)) source.intentions.forEach((rank,index)=>
    combatMotion(state,'deal','intention-deck',`intention:${source.id}:${index}`,[intentionArt(rank)]));
  note(state,`Round ${battle.round} · Hero Turn`);
  combatMotion(state,'red-start',null,null);
  for (const [index] of state.party.entries()) {
    const actor=battle.heroes[index];
    actor.floating=0;actor.aggressive=0;actor.sustains=0;actor.brilliance=false;
    actor.tacticalPlays=[];
    actor.healed=false;actor.discounts={};
    const before=Object.fromEntries(['tough','keen'].filter(token=>actor.tokens[token]>0).map(token=>[token,actor.tokens[token]]));
    if (Object.keys(before).length) combatMotion(state,'hero-token-update',null,null,[{hero:index,before}]);
    delete actor.toughOrigins;
    delete actor.keenOrigins;
    actor.tokens.tough=0;actor.tokens.keen=0;
    for(const card of actor.played)if(!card.done)card.ready=true;
    const energyToRefresh=actor.energy.flatMap((source,offset)=>source.ready?[]:[offset]);
    effects.start(state,{hero:index,redPhase:'refresh'},energyToRefresh.map((offset,i)=>['ready',offset,i===0]));
  }
  for(const [index,hero] of state.party.entries()){
    const legendary=hero.modifiers.includes('legendary');
    const energy=legendary&&hero.hp<=0 ? ['choose-energy-loss'] : ['play-energy',battle.round===1&&!legendary?2:1];
    effects.start(state,{hero:index,redPhase:'energy',...(energy[0]==='choose-energy-loss'?{effectName:'Legendary · Energy'}:{})},[energy]);
  }
  for (const [index] of state.party.entries()) {
    effects.start(state,{hero:index,redPhase:'draw'},[['draw',5,null,false]]);
  }
  effects.start(state,{hero:0},[['hero-turn-start']]);
}
function heroTurnStart(state) {
  const battle=state.combat;
  for(const [index,hero] of state.party.entries()){
    const actor=battle.heroes[index];
    if (hero.hp>0) {
      startEffects(state,hero,actor,true);
      if (!state.combat) return;
    }
    for(const card of actor.played){
      const steps=startOfTurnAbilities[card.id];
      if(steps&&!card.done){
        effects.start(state,{hero:index,card:card.id,key:card.key,trap:card.trap},[['trigger-card'],...steps,['spend-sustain'],['finish']]);
      }
      if(['LB10','SH08','RV18','TC10'].includes(card.id))card.done=true;
    }
    for(const source of actor.energy.filter(source=>source.type==='heroic')){
      if(source.id==='lightbringer') effects.start(state,{hero:index,heroic:'lightbringer'},
        [['heal',1,'lowest-hp']]);
      if(source.id==='crow'){
        const count=active(battle).filter(foe=>negativeTokens.reduce((n,t)=>n+(foe.tokens[t]??0),0)>=2).length;
        if (count) {
          pulseCard(state,index,source,'energy');
          recordCardEffect(state,energyCardSource(source,index),'cardsDrawn',draw(state,index,count).length);
        }
      }
      if(source.id==='spellslinger'){
        const inPlay=actor.played.length;
        if(source.upgraded&&inPlay>=3) {
          pulseCard(state,index,source,'energy');
          recordCardEffect(state,energyCardSource(source,index),'cardsDrawn',draw(state,index,1).length);
        } else if(!source.upgraded&&inPlay>=2) {
          pulseCard(state,index,source,'energy');
          upgradeEnergy(state,source);
        }
      }
      if(source.id==='pathfinder'&&source.upgraded&&!actor.hand.some(card=>cards[card.id].type==='Aggressive')) {
        pulseCard(state,index,source,'energy');
        recordCardEffect(state,energyCardSource(source,index),'cardsDrawn',draw(state,index,1).length);
      }
    }
  }
  if (!finishIfNeeded(state)) effects.start(state,{hero:0},[['hero-turn-open']]);
}

function openHeroTurn(state) {
  // A start-of-turn effect can append more work, including a player choice.
  if (state.combat.queue.length) {
    effects.start(state,{hero:0},[['hero-turn-open']]);
    return;
  }
  const battle=state.combat;
  delete battle.turnTransition;
  const preferences=autoEnergyPreferences.get(state);
  if (preferences?.some(Boolean)&&battle.pendingEase?.some(({hero,key})=>tidecallerEaseChoice(state,hero,key).targets.length)) {
    battle.autoEnergyPending=true;
    return;
  }
  delete battle.autoEnergyPending;
  battle.heroes.forEach((actor,index)=>{
    if (!preferences?.[index]) return;
    const sources=actor.energy.filter(canBatchActivate);
    if (sources.length) combatMotion(state,'auto-energy',null,null,[{seat:index,keys:sources.map(source=>source.key)}]);
    activateBatch(state,index,sources);
  });
}

function modifiedAttack(power,strong,weak) {
  return strong ? power*2 : weak ? Math.floor(power/2) : power;
}

function spendAttackTokens(state,attacker,strength,deferred) {
  const spend=token=>take(state,attacker,token,false,undefined,deferred);
  return {strong:strength??spend('strength'),weak:spend('weak'),blind:spend('blind')};
}

function forecastAttacks(state,actor,base,count) {
  const attacker = {tokens:{...actor.tokens}};
  const power = base+(attacker.tokens.keen??0);
  return Array.from({length:count},()=>({power,...spendAttackTokens(state,attacker)}));
}

export function intentionAttackValues(state,actor) {
  const base = actor.kind ? enemyRules.attackValue(state,actor) : 3;
  return forecastAttacks(state,actor,base,actor.intentions.length).map(({power,strong,weak})=>modifiedAttack(power,strong,weak));
}

function attackDamageValue(modified,{strong,weak,block,vulnerable,tough}) {
  const value=modifiedAttack(modified,strong,weak);
  const final=vulnerable?(strong?modified*3:value*2):block?(weak&&value>3?1:Math.floor(value/2)):value;
  return Math.max(0,final-tough);
}

function damageOnHit(state,modified,strong,weak,defender,deferred) {
  const spend=token=>take(state,defender,token,false,undefined,deferred);
  return attackDamageValue(modified,{strong,weak,block:spend('block'),
    vulnerable:spend('vulnerable'),tough:defender.tokens.tough??0});
}

function attackTokenImpact(state,target,actor,base,keen,strong,weak,hit,blind,stealth,performer,bonuses,defenseSources,offenseSources,covered) {
  if (target.hp===null||target.infiniteHealth||enemyRules.damageImmune(state,target)) return;
  const heroTarget=state.party.includes(target);
  const cap=heroTarget?Infinity:target.hp;
  if (cap<=0) return;
  const block=Boolean(actor.tokens.block), vulnerable=Boolean(actor.tokens.vulnerable), tough=actor.tokens.tough??0;
  const damageWith=(power,modifiers)=>Math.min(cap,attackDamageValue(power,modifiers));
  const actual=damageWith(base+keen,{strong,weak,block,vulnerable,tough});
  const saved=(token,value,sources)=>recordTokenImpact(state,target,token,value,true,undefined,'attack',sources);
  if (!hit) {
    // A shared miss is split so a single prevented hit is counted once.
    const avoided=actual/(Number(blind)+Number(stealth));
    if (blind) saved('blind',avoided,[defenseSources.blind]);
    if (stealth) saved('stealth',avoided,[defenseSources.stealth]);
    return;
  }
  const tokenDamageSources=[];
  const fromToken=(source,amount)=>{
    if (!heroTarget&&source&&amount>0) tokenDamageSources.push({source,amount});
  };
  const boost=(token,amount,sources)=>{
    recordTokenImpact(state,target,token,amount,false,performer,'attack',sources,covered);
    fromToken(sources[0],amount);
  };
  let power=base-bonuses.reduce((sum,[,value])=>sum+value,0);
  const unboosted=damageWith(power,{weak,block,tough});
  let previous=unboosted;
  for (const [token,value,sources=[]] of bonuses) {
    power+=value;
    const next=damageWith(power,{weak,block,tough});
    boost(token,next-previous,sources);
    previous=next;
  }
  const withKeen=damageWith(base+keen,{weak,block,tough});
  const withStrength=damageWith(base+keen,{strong,weak,block,tough});
  if (keen) recordTokenImpact(state,target,'keen',withKeen-previous,false,performer);
  if (!heroTarget&&Number.isInteger(performer)&&keen) {
    let partial=previous;
    for (const [index,source] of offenseSources.keen.entries()) {
      const next=damageWith(base+index+1,{weak,block,tough});
      fromToken(source,next-partial);
      recordIndirectTokenImpact(state,source?.tokenCredits,'damage',next-partial,['keen',...covered]);
      partial=next;
    }
  }
  if (strong) boost('strength',withStrength-withKeen,[offenseSources.strength]);
  if (vulnerable) boost('vulnerable',actual-withStrength,[actor.vulnerableOrigins?.at(-1)]);
  // Mitigation follows the game rule order and uses actual HP, including overkill limits.
  const withoutDefense=damageWith(base+keen,{strong,vulnerable,tough:0});
  const afterWeak=damageWith(base+keen,{strong,weak,vulnerable,tough:0});
  const afterBlock=damageWith(base+keen,{strong,weak,vulnerable,block,tough:0});
  if (weak) saved('weak',withoutDefense-afterWeak,[defenseSources.weak]);
  if (block) saved('block',afterWeak-afterBlock,statusOrigins(actor,'block',actor.tokens.block).slice(-1));
  if (tough) saved('tough',afterBlock-actual,statusOrigins(actor,'tough',tough));
  return {tokenBonus:Math.max(0,actual-unboosted),tokenDamageSources};
}

function rememberDamage(outcomes,tokens,minDamage,damage) {
  const key=['block','vulnerable','ward','stealth'].map(token=>tokens[token]??0).join(':');
  const outcome=outcomes.get(key);
  if (outcome) {
    outcome.minDamage=Math.min(outcome.minDamage,minDamage);
    outcome.damage=Math.max(outcome.damage,damage);
  } else outcomes.set(key,{tokens,minDamage,damage});
}

const boostsPoison=card=>card.id==='SH03'||card.id==='SH08';

export function enemyStartDamage(state,enemy) {
  if (!state.combat||state.combat.enemyTurn||enemy.dead) return 0;
  const {bleed=0,poison=0}=enemy.tokens??{};
  if (!(bleed||poison)||enemyRules.damageImmune(state,enemy)) return 0;
  const bonus=poison?state.combat.heroes.reduce((count,hero)=>count+hero.played.filter(boostsPoison).length,0):0;
  return 2*bleed+poison*(1+bonus);
}

export function lethalStartDamage(state,enemy) {
  return enemy.hp>0&&enemyStartDamage(state,enemy)>=enemy.hp;
}

export function incomingDamage(state, {details=false,move,hiddenIntentions}={}) {
  const battle = state.combat;
  const slots = heroSlots(state.party.length);
  const totals = slots.map(()=>details?{attacks:0,minDamage:0,damage:0,sources:[]}:{attacks:0,minDamage:0,damage:0});
  const occupants = slots.map((_,slot)=>state.party.findIndex(hero=>heroSlot(state.party,hero)===slot));
  if (move) {
    const from = occupants.indexOf(move.hero);
    [occupants[from],occupants[move.slot]]=[occupants[move.slot],occupants[from]];
  }
  const defenders=occupants.map(index=>index>=0?battle.heroes[index]:null);
  const dodges=defenders.map(actor=>actor?.played.some(card=>card.id==='LB10'&&!card.done));
  const defenses=defenders.map(actor=>[{tokens:{...actor?.tokens},minDamage:0,damage:0}]);
  const forecast = (attackRanks,actor,base,status,targetChance) => {
    for (const [index,{power,strong,weak,blind}] of forecastAttacks(state,actor,base,attackRanks.length).entries()) {
      slots.forEach((rank,slot)=>{
        if (!attackRanks[index].includes(rank)) return;
        const total=totals[slot];
        total.attacks++;
        const outcomes=new Map();
        let minDamage=Infinity, damage=0, chance=1, maxChance=0, block=false;
        for (const previous of defenses[slot]) {
          const targeting=targetChance?.(slot,previous)??'always';
          if (targeting!=='always') {
            rememberDamage(outcomes,previous.tokens,previous.minDamage,previous.damage);
            minDamage=0;
            chance=0;
            if (targeting==='never') continue;
          }
          const defender={tokens:{...previous.tokens}};
          const stealth=take(state,defender,'stealth');
          const odds=hitChance(blind,stealth);
          chance=Math.min(chance,odds);
          maxChance=Math.max(maxChance,odds);
          if (odds<1) {
            const missed={...defender.tokens};
            if (dodges[slot]) missed.stealth=(missed.stealth??0)+1;
            rememberDamage(outcomes,missed,previous.minDamage,previous.damage);
            minDamage=0;
          }
          block||=defender.tokens.block>0;
          const adjusted=damageOnHit(state,power,strong,weak,defender);
          const hit=state.party[occupants[slot]]?.infiniteHealth?0:adjusted;
          if (defenders[slot]&&(status==='curse'||wardBlocksToken(status))&&!take(state,defender,'ward')&&status==='vulnerable') {
            if (!take(state,defender,'block')) defender.tokens.vulnerable=(defender.tokens.vulnerable??0)+1;
          }
          rememberDamage(outcomes,defender.tokens,previous.minDamage+hit,previous.damage+hit);
          minDamage=Math.min(minDamage,hit);
          damage=Math.max(damage,hit);
        }
        if (!maxChance) total.attacks--;
        defenses[slot]=[...outcomes.values()];
        if (details&&maxChance) total.sources.push({
          id:actor.id,name:actorArt(state,actor).name,blind,block,chance,maxChance,minDamage,damage
        });
      });
    }
  };
  const visibleRanks=actor=>actor.intentions.flatMap((rank,index)=>
    hiddenIntentions?.has(`intention:${actor.id}:${index}`)||
    battle.returnedIntentions?.includes(`intention:${actor.id}:${index}`)?[]:[[rank]]);
  for (const foe of active(battle)) {
    if (hiddenIntentions?.has('target:'+foe.id)||lethalStartDamage(state,foe)) continue;
    forecast(visibleRanks(foe),foe,enemyRules.attackValue(state,foe),enemyRules.attackToken(foe.kind));
  }
  const location = battle.location;
  if (location.hp>0&&!hiddenIntentions?.has('target:location')&&state.node.location==='UWL3') {
    const {attack,status}=locations.UWL3;
    const hpAfter=(slot,damage)=>state.party[occupants[slot]].hp-damage;
    const hpBounds=defenses.map((outcomes,slot)=>defenders[slot]?{
      low:hpAfter(slot,Math.max(...outcomes.map(row=>row.damage))),
      high:hpAfter(slot,Math.min(...outcomes.map(row=>row.minDamage)))
    }:null);
    // Tied heroes are all targets. An earlier miss can change who shares the highest HP.
    const targetChance=(slot,previous)=>{
      if (!defenders[slot]) return 'never';
      const highest=(hp,key)=>hpBounds.every((bounds,other)=>!bounds||other===slot||hp>=bounds[key]);
      if (!highest(hpAfter(slot,previous.minDamage),'low')) return 'never';
      return highest(hpAfter(slot,previous.damage),'high')?'always':'possible';
    };
    forecast([ranks.map((_,index)=>index)],location,attack,status,targetChance);
  }
  if (location.hp>0&&!hiddenIntentions?.has('target:location')&&state.node.location==='CRL3') forecast([ranks.map((_,index)=>index)],location,1);
  totals.forEach((total,slot)=>{
    total.minDamage=Math.min(...defenses[slot].map(outcome=>outcome.minDamage));
    total.damage=Math.max(...defenses[slot].map(outcome=>outcome.damage));
  });
  return totals;
}

const passesHitCheck = (icon,blind,stealth) => icon==='Crit'||(icon==='Hit'&&!(blind&&stealth));

function attack(state,attacker,from,targets,base,flags={}) {
  const attackerTokens=flags.attackerTokens??{};
  const weakSource=attacker.weakOrigins?.at(-1);
  const blindSource=attacker.blindOrigins?.at(-1);
  const strengthSource=flags.strength===undefined?attacker.strengthOrigins?.at(-1):flags.strengthSource;
  const {strong,weak,blind}=spendAttackTokens(state,attacker,flags.strength,attackerTokens);
  const showConsumed=(anchor,before,actor)=>{
    const names=Object.keys(before);
    if (anchor&&names.length) combatMotion(state,'battle-token-update',anchor,null,
      [{before,after:Object.fromEntries(names.map(name=>[name,actor.tokens[name]??0])),attack:true}]);
  };
  const source = flags.card ? abilityArt(flags.card) : attacker.kind || attacker.id === 'location' ? actorArt(state,attacker) : undefined;
  const intention = flags.intention === undefined ? undefined : intentionArt(flags.intention);
  const attackArt = [source, intention];
  const impact=intention&&flags.intentionIndex!==undefined?{
    id:`intention:${attacker.id}:${flags.intentionIndex}`,rank:`rank:${flags.intention}`
  }:undefined;
  if (!targets.length) {
    const miss=`${from} attacked an empty rank and missed.`;
    note(state,miss);
    visual(state,miss,attackArt,'action',undefined,attackArt);
    if (impact) combatMotion(state,'attack',impact.id,impact.rank,[{...intention,empty:true}]);
    showConsumed(heroMotionAnchor(state,attacker),attackerTokens,attacker);
    if (!attacker.kind&&attacker.id!=='location') recordActionValue(state,'Attack',0,flags.statsSource?.seat);
    return [];
  }
  if (attacker.tokens.keen) recordTokenUse(state,state.combat.heroes.indexOf(attacker),'keen',attacker.tokens.keen);
  const continuedAttack=flags.continuedHP!==undefined;
  const targetHasStealth=actor=>!continuedAttack&&Boolean(actor.tokens.stealth);
  const needsCheck=!flags.guaranteed&&(blind||targets.some(({actor})=>targetHasStealth(actor)));
  const forecast=forecasts.get(state);
  let forecastIcon;
  if (forecast&&needsCheck) {
    if (forecast.extreme) {
      if (targets.length!==1||targets[0].target.id!==forecast.extremeTarget) throw forecastNeedsBranches;
      const chance=hitChance(blind,targetHasStealth(targets[0].actor));
      forecast.checkIndex++;
      forecast.missChance*=1-chance;
      forecastIcon=forecast.extreme==='miss'?'Miss':chance===.16?'Crit':'Hit';
    } else forecastIcon=forecast.icons[forecast.checkIndex++];
  }
  if(forecast&&needsCheck&&!forecastIcon) {
    if (forecast.checkIndex>5) stopForecast(state,'More attacks follow');
    const odds=targets.map(({actor})=>hitChance(blind,targetHasStealth(actor)));
    const crit=odds.includes(.16);
    const hit=odds.includes(.5);
    forecast.nextCheck=crit&&hit?[['Crit',.16],['Hit',.34],['Miss',.5]]:
      crit?[['Crit',.16],['Miss',.84]]:[['Hit',.5],['Miss',.5]];
    throw forecastBoundary;
  }
  const check=needsCheck&&!forecast?drawMain(state):null;
  const statsSource=attacker.kind?{type:'enemy',id:attacker.kind}:attacker.id==='location'?
    {type:'location',id:state.node.location}:flags.statsSource;
  if(check){
    const results=targets.map(({target,actor,index})=>{
      const stealth=targetHasStealth(actor);
      const checked=Boolean(blind||stealth);
      return {anchor:index===undefined?'target:'+target.id:'hero:'+index,checked,
        hit:!checked||passesHitCheck(check.hit,blind,stealth)};
    });
    const hits=results.filter(result=>result.hit).length;
    const verdict=check.hit==='Crit'?'crit':hits===0?'miss':hits===results.length?'hit':'mixed';
    const checked=results.filter(result=>result.checked);
    const checkResult=check.hit==='Crit'?'crit':checked.every(result=>result.hit)?'hit':
      checked.every(result=>!result.hit)?'miss':check.hit.toLowerCase();
    recordAttackCheck(state,!attacker.kind&&attacker.id!=='location'?statsSource?.seat:undefined,check.hit.toLowerCase(),check.id,statsSource);
    combatMotion(state,'check','main:draw','main:discard',[{...abilityArt(check.id),verdict,checkResult,results,playKey:flags.playKey,group:flags.group}]);
    state.mainDiscard.push(check);
    note(state,`Hit check: ${check.name??cards[check.id].name} · ${check.hit}.`);
    visual(state, `Hit check · ${check.hit}`, [abilityArt(check.id)]);
  }
  const attackValues={};
  const missedTargets=[];
  if (impact) combatMotion(state,'attack',impact.id,impact.rank,[
    {...intention,anchors:targets.map(({index})=>'hero:'+index),attackValues,missedTargets}]);
  else {
    const breath=attacker.id==='location'&&state.node.location==='CRL3';
    const anchors=targets.flatMap(({target,index})=>breath&&index!==undefined?[]:
      [index===undefined?'target:'+target.id:'hero:'+index]);
    if (breath) anchors.unshift(...ranks.map((_,index)=>'rank:'+index));
    const continuation=continuedAttack?{overkillTargets:anchors}:{};
    combatMotion(state,breath?'dragon-breath':'sword-attack',heroMotionAnchor(state,attacker),null,[
      {anchors,attackValues,missedTargets,group:flags.group,...continuation,
        ...(flags.card ? {attackCard:flags.card}: {})}]);
  }
  const attackerAnchor=heroMotionAnchor(state,attacker);
  showConsumed(attackerAnchor,attackerTokens,attacker);
  let blindShown=false;
  const resolveTarget=({target,actor,name,index})=>{
    const targetAnchor=index===undefined?'target:'+target.id:'hero:'+index;
    const weapon=flags.card?` with ${cards[flags.card].name}`:'';
    const defenderTokens={};
    const stealth=targetHasStealth(actor);
    const stealthSource=actor.stealthOrigins?.at(-1);
    if (stealth) take(state,actor,'stealth',false,undefined,defenderTokens);
    const hit=flags.guaranteed||(!blind&&!stealth)||passesHitCheck(forecastIcon??check?.hit,blind,stealth);
    const markBonus=flags.targetBonuses?.[target.id]??0;
    const blindBonus=actor.tokens.blind?flags.blindBonus??0:0;
    const attackBase=base+markBonus+blindBonus;
    const keen=attacker.tokens.keen??0;
    const modified=attackBase+keen;
    const attackValue=modifiedAttack(modified,strong,weak);
    attackValues[targetAnchor]=attackValue;
    if (continuedAttack) {
      if (!hit) missedTargets.push(targetAnchor);
      const overkill=hit?attackValue:0;
      if (overkill>0) {
        recordOverkill(state,statsSource,overkill);
        damageMotion(state,targetAnchor,{previous:0,hp:0,displayPreviousHP:flags.continuedHP,
          displayHP:flags.continuedHP-overkill,label:`−${overkill} HP`,
          hit:true,amount:overkill,group:flags.group,continuedAttack:true});
      }
      return {target,hit,damage:0,overkill};
    }
    const bonuses=[...(flags.tokenBonuses??[])];
    if (markBonus) bonuses.push(['mark',markBonus,[flags.targetBonusOrigins?.[target.id]]]);
    if (blindBonus) bonuses.push(['blind',blindBonus,[actor.blindOrigins?.at(-1)]]);
    const attackTokens=forecast?undefined:attackTokenImpact(state,target,actor,attackBase,keen,strong,weak,hit,blind,stealth,statsSource?.seat,bonuses,
      {weak:weakSource,blind:blindSource,stealth:stealthSource},
      {strength:strengthSource,keen:statusOrigins(attacker,'keen',keen)},statsSource?.tokenCredits?.map(credit=>credit.id)??[]);
    if (forecast) forecast.hits.set(target,Boolean(forecast.hits.get(target)||hit));
    const targetArt=[...attackArt,actorArt(state,target)];
    if(!hit){
      if (blind&&!blindShown) {
        combatMotion(state,'blind-miss',attackerAnchor,null);
        blindShown=true;
      }
      showConsumed(targetAnchor,defenderTokens,actor);
      if (stealth) combatMotion(state,'dodge',targetAnchor,null);
      else missedTargets.push(targetAnchor);
      const checkReason=[blind?'Blind':'',stealth?'Stealth':''].filter(Boolean).join(' + ');
      visual(state,`${from} missed ${name}${weapon} · ${checkReason} · 0 damage`,
        targetArt,'action',targetAnchor,targetArt);
      if(index!==undefined){
        if (!forecast&&(flags.status==='curse'?curseCardsRemaining(state)>0:wardBlocksToken(flags.status))) {
          recordAvoidedAttackEffect(state,index,flags.status,blind,stealth,statsSource);
        }
        const dodge=actor.played.find(card=>card.id==='LB10'&&!card.done);
        if(dodge) {
          pulseCard(state,index,dodge);
          addToken(state,actor,'stealth',1,false,{type:'cards',id:dodge.id,seat:index});
        }
      }
      const reflex=index!==undefined&&actor.played.find(card=>card.id==='PF01');
      if(reflex) {
        pulseCard(state,index,reflex);
        addToken(state,actor,'focus',1);
      }
      return {target,hit:false,damage:0};
    }
    const beforeHP=target.hp;
    const hasDefense=actor.tokens.block>0||actor.tokens.tough>0;
    const vulnerable=Boolean(actor.tokens.vulnerable);
    const adjusted=damageOnHit(state,modified,strong,weak,actor,defenderTokens);
    showConsumed(targetAnchor,defenderTokens,actor);
    const lost=damage(state,target,adjusted,true,statsSource,impact,attackTokens,flags.group);
    const afterHP=target.hp;
    const blocked=adjusted===0&&hasDefense&&attackDamageValue(modified,{strong,weak,vulnerable,tough:0})>0;
    if (lost===0&&(blocked||index!==undefined||adjusted===0&&beforeHP!==null)) {
      combatMotion(state,'hp',targetAnchor,null,[{
        previous:beforeHP,hp:afterHP,label:blocked?'Blocked':'0 HP',hit:true,amount:0,
        ...(blocked?{blocked:true}:{}),...(impact?{impact}:{})
      }]);
    }
    const defense=adjusted===attackValue?'':` · Attack ${attackValue} → ${adjusted} after target modifiers`;
    const outcome=beforeHP===null?' · No HP to lose':` for ${lost} damage · ${hpChange(beforeHP,afterHP)}${defense}`;
    visual(state,`${from} hit ${name}${weapon}${outcome}`,
      targetArt,'action',targetAnchor,targetArt);
    const result={target,hit:true,damage:lost,overkill:lost>0?Math.max(0,adjusted-lost):0};
    if(index!==undefined){
      if (beforeHP>0&&afterHP<=0&&finishDefeatIfNeeded(state)) return result;
      const statusTokens={};
      if(flags.status==='curse')curseHero(state,index,'discard',1,statusTokens,statsSource);
      else if(flags.status) {
        const previous = actor.tokens[flags.status] ?? 0;
        addToken(state,actor,flags.status,1,false,statsSource,statusTokens);
        if (actor.tokens[flags.status]>previous) visual(state, `${name} gained ${flags.status}`, [actorArt(state,target),tokenArt(flags.status)],'action','hero:'+index);
      }
      showConsumed(targetAnchor,statusTokens,actor);
      const scales=attacker.kind&&actor.played.find(card=>card.id==='TC10'&&!card.done);
      if(scales) {
        pulseCard(state,index,scales);
        addToken(state,attacker,'bleed',1,true,{type:'cards',id:'TC10',seat:index});
      }
      if(lost&&actor.played.some(card=>card.id==='CW07'&&!card.done)){
        const armor=actor.played.find(card=>card.id==='CW07'&&!card.done);
        pulseCard(state,index,armor);
        if (target.hp>0) {
          const previous=target.hp;
          target.hp=Math.min(heroHP,target.hp+actor.mana);
          recordHealing(state,index,target.hp-previous,index,actor.mana,{type:'cards',id:armor.id,seat:index,
            tokenCredits:[{id:'mana',seat:index}]});
          const recovered=target.hp-previous;
          if (recovered>0) {
            combatMotion(state,'hp',targetAnchor,null,[{previous,hp:target.hp,label:`+${actor.mana} HP`,hit:false}]);
            visual(state,`${name} recovered ${recovered} HP from ${cards.CW07.name} · ${hpChange(previous,target.hp)}`,
              [actorArt(state,target),abilityArt('CW07')],'action',targetAnchor);
          }
        }
        armor.done=true;
      }
    }
    return result;
  };
  const results=[];
  const battle=state.combat;
  const phase=flags.simultaneous&&targets.length>1?'party-impact:'+(battle.motionSerial??0):null;
  for (const target of targets) {
    const serial=battle.motionSerial??0;
    results.push(resolveTarget(target));
    if (phase) for (const event of battle.motionEvents??[]) {
      if (event.id>serial) event.partyMotion={phase,seat:target.index,atImpact:true};
    }
    if (!state.combat) return results;
  }
  if (!attacker.kind&&attacker.id!=='location') {
    recordHit(state,results,statsSource);
    recordActionValue(state,'Attack',results.reduce((sum,result)=>sum+result.damage,0),statsSource?.seat);
  }
  return results;
}
const foeName=(state,foe)=>foe.kind?enemies[foe.kind].name:locations[state.node.location].name;
function foeAttack(state,actor,name,foes,amount,flags) {
  return attack(state,actor,name,
    foes.map(foe=>({target:foe,actor:foe,name:foeName(state,foe)})),amount,flags);
}
// Queue each attack separately so Energy losses resolve before the next attack
// and the game can save/restore while a player is choosing a card.
function queueExhaustionLoss(state) {
  const battle=state.combat, hits=battle.exhaustedHits??0;
  if (!hits) return;
  delete battle.exhaustedHits;
  const steps=[];
  for(let hit=0;hit<hits;hit++){
    if (state.concurrentChoices&&state.party.length>1) {
      steps.push([{hero:0,effectName:'Exhausted hero damaged'},[['choose-party-energy-loss']]]);
    } else for (const [hero] of state.party.entries()) {
      steps.push([{hero,effectName:'Exhausted hero damaged'},[['choose-energy-loss']]]);
    }
    steps.push([{hero:0},[['check-combat-end']]]);
  }
  for(const [context,queue] of steps.reverse())effects.start(state,context,queue,true);
}
function enemyTurn(state) {
  state.combat.enemyTurn=true;
  state.combat.returnedIntentions=[];
  combatMotion(state,'turn-banner',null,null,[{team:'enemy',round:state.combat.round}]);
  note(state,`Round ${state.combat.round} · Enemy Turn`);
  effects.start(state,{hero:0},[['enemy-stage','start']]);
}
function returnEnemyIntention(state,actor,index,rank) {
  const slot=`intention:${actor.id}:${index}`;
  (state.combat.returnedIntentions??=[]).push(slot);
  combatMotion(state,'return-intention',`rank:${rank}`,'intention-deck',[intentionArt(rank)]);
}

function cleanupEnemyIntentions(state,animate=false) {
  const battle=state.combat;
  const returned=new Set(battle.returnedIntentions);
  for (const actor of [...battle.enemies,battle.location]) {
    for (const [index,rank] of (actor.intentions??[]).entries()) {
      const slot=`intention:${actor.id}:${index}`;
      battle.intentionDeck.push(rank);
      if (animate&&live(actor)&&!returned.has(slot)) {
        combatMotion(state,'cleanup-intention',slot,'intention-deck',[intentionArt(rank)]);
      }
    }
    actor.intentions=[];
  }
  delete battle.returnedIntentions;
}
function enemyStage(state,stage,id,offset) {
  const battle=state.combat;
  const wrap=(rank)=>state.party.flatMap((hero,index)=>hero.rank===rank||rank===null?
    [{target:hero,actor:battle.heroes[index],name:heroes[hero.id].name,index}]:[]);
  const focus=(foe,label)=>combatMotion(state,'enemy-step',`target:${foe.id}`,null,[{...actorArt(state,foe),label}]);
  const add=steps=>effects.start(state,{hero:0},steps);
  const foe=id===undefined?null:battle.enemies.find(enemy=>enemy.id===id);
  if (stage==='start') {
    for(const actor of active(battle)){
      if (!live(actor)) continue;
      if (actor.tokens.poison || actor.tokens.bleed || actor.tokens.tough) focus(actor,'Status effects');
      startEffects(state,actor,actor);resolveDeaths(state);
      if(finishIfNeeded(state))return;
    }
    compact(state);
    add([...active(battle).flatMap(actor=>actor.intentions.map((_,i)=>['enemy-stage','attack',actor.id,i])),
      ['enemy-stage','location-attacks']]);
  } else if (stage==='attack') {
    if(!foe||!live(foe))return;
    focus(foe,'Aggressive');
    const intention=foe.intentions[offset];
    const hits=attack(state,foe,enemies[foe.kind].name,wrap(intention),enemyRules.attackValue(state,foe),
      {status:enemyRules.attackToken(foe.kind),intention,intentionIndex:offset});
    if (!state.combat) return;
    returnEnemyIntention(state,foe,offset,intention);
    if(hits.some(hit=>hit.damage>0))enemyRules.afterDealingDamage(state,foe);
    resolveDeaths(state);
    if(!battle.exhaustedHits)finishIfNeeded(state);
  } else if (stage==='location-attacks') {
    const id=state.node.location;
    const attacks=battle.location.hp>0&&['UWL3','CRL3'].includes(id)?[['enemy-stage','location-attack']]:[];
    add([...attacks,['enemy-stage','tactical-start']]);
  } else if (stage==='location-attack') {
    const id=state.node.location;
    const location=battle.location;
    focus(location,'Aggressive');
    if(id==='UWL3'){
      const targets=wrap(null);
      const highestHP=Math.max(...targets.map(({target})=>target.hp));
      const definition=locations[id];
      attack(state,location,definition.name,targets.filter(({target})=>target.hp===highestHP),definition.attack,
        {status:definition.status,simultaneous:true,group:`location:${battle.round}:tendrils`});
      if (!state.combat) return;
    } else {
      attack(state,location,locations[id].name,[...wrap(null),...active(battle).map(actor=>({target:actor,actor,name:foeName(state,actor)}))],1,
        {group:`location:${battle.round}:dragon-breath`});
      if (!state.combat) return;
    }
    resolveDeaths(state);
    if(!battle.exhaustedHits)finishIfNeeded(state);
  } else if (stage==='tactical-start') {
    compact(state);
    add([...active(battle).map(actor=>['enemy-stage','tactical',actor.id]),['enemy-stage','tactical-location']]);
  } else if (stage==='tactical') {
    if(!foe||!live(foe))return;
    enemyRules.tactical(state,foe,()=>focus(foe,'Tactical'));resolveDeaths(state);
    if(!battle.exhaustedHits)finishIfNeeded(state);
  } else {
    enemyRules.locationTactical(state,()=>focus(battle.location,'Tactical'));resolveDeaths(state);
    if(!battle.exhaustedHits&&finishIfNeeded(state))return;
    add([['next-round']]);
  }
}
function endEnemyRound(state) {
  if (finishIfNeeded(state)) return;
  cleanupEnemyIntentions(state);
  delete state.combat.enemyTurn;
  nextRound(state);
}
export const darkPhantasm = battle => active(battle).find(foe=>foe.kind.startsWith('MA03'));

function cleanupHeroCards(state,index) {
  const actor=state.combat.heroes[index];
  const hand=actor.hand.splice(0);
  if (hand.length) combatMotion(state,'cleanup-hand','hand:'+index,'discard:'+index,
    hand.map(entry=>({...abilityArt(entry.id),id:entry.id,key:entry.key})),index,hand.length);
  actor.discard.push(...hand);
  for (const entry of hand) recordCardFlow(state,index,entry.id,'removedUnplayed');
  const removed={discard:[],loss:[]};
  actor.played=actor.played.filter(entry=>{
    const {type,trait}=cards[entry.id];
    if(type==='Enhancement'||type==='Sustain'&&!entry.done)return true;
    const zone=trait==='Loss'||entry.forceLoss?'loss':'discard';
    actor[zone].push(entry);
    removed[zone].push({...abilityArt(entry.id),id:entry.id,key:entry.key});
    return false;
  });
  for (const [zone,items] of Object.entries(removed)) {
    if (items.length) combatMotion(state,'cleanup-played','played:'+index,zone+':'+index,items,null,items.length);
  }
  actor.floating=0;
}
function completeHeroTurn(state) {
  if (state.stats) state.stats.turns++;
  const phantasm=darkPhantasm(state.combat);
  for(const [index,actor] of state.combat.heroes.entries()){
    if (phantasm) {
      const hero=state.party[index];
      const lost=withoutCombatStats(state,()=>damage(state,hero,
        actor.hand.filter(card=>cards[card.id].type==='Curse').length,false,{type:'enemy',id:phantasm.kind}));
      if (lost&&hero.hp<=0&&finishDefeatIfNeeded(state)) return;
    }
  }
  for (const [index,actor] of state.combat.heroes.entries()) {
    // End choices are resolved. Convert the remaining plain Energy before cleanup
    // so cards with refresh effects can refresh normally in RED.
    activateBatch(state,index,actor.energy.filter(canBatchActivate));
    recordUnusedEnergy(state,index,supply(actor));
    for (const source of actor.energy) {
      if (source.ready) recordCardEffect(state,energyCardSource(source,index),'readyAtCleanup');
    }
    cleanupHeroCards(state,index);
  }
  if(state.combat.exhaustedHits||!finishIfNeeded(state))enemyTurn(state);
}
export function planEndTurn(state,seat,selected={}) {
  const actor=state.combat.heroes[seat];
  const choices={...selected};
  const has=heroic=>actor.energy.some(source=>source.type==='heroic'&&source.id===heroic);
  const pending=(heroic,label,options,values)=>({choices,values,heroic,context:{hero:seat,heroic},
    prompt:{context:'ready',label,source:heroes[heroic].energyName,choices:options,cancelable:true}});
  if (has('reaver')&&!Object.hasOwn(choices,'reaver')) {
    if (actor.hand.length) return pending('reaver','Choose a card in your hand to lose or skip.',
      [...actor.hand.map(({id,key})=>[cards[id].name,['remove-hand','loss',key]]),['Skip']],
      [...actor.hand.map(card=>card.key),null]);
    choices.reaver=null;
  }
  return {choices};
}

function endHeroTurn(state,plans) {
  const battle=state.combat;
  battle.turnTransition=true;
  for(const [index,actor] of battle.heroes.entries()){
    for(const source of actor.energy.filter(source=>source.type==='heroic')){
      const plan=plans?.[index];
      if(source.id==='reaver'&&actor.hand.length) {
        const context={hero:index,heroic:'reaver'};
        if (Object.hasOwn(plan??{},'reaver')) {
          if (actor.hand.some(card=>card.key===plan.reaver)) {
            effects.start(state,context,[['stage-choice-card'],['remove-hand','loss',plan.reaver]]);
          }
        } else {
          const {label,choices}=planEndTurn(state,index).prompt;
          effects.start(state,context,[['choice',label,choices]]);
        }
      }
      if(source.id==='pathfinder'&&!source.upgraded&&!actor.aggressive) {
        pulseCard(state,index,source,'energy');
        upgradeEnergy(state,source);
      }
    }
    for(const entry of actor.played)if(entry.id==='PF17')entry.done=true;
  }
  effects.start(state,{hero:0},[['end-turn']]);
}

export const describeCard=entry=>cards[entry.id];
export function supply(actor){return actor.floating+actor.energy.filter(item=>item.ready).length;}
export const maximumX = actor => actor.infiniteEnergy ? Math.max(999,supply(actor)) : supply(actor);
export const canDowngradeHeroicEnergy = source => source?.type==='heroic' && source.upgraded;
export function cardCost(state,heroIndex,definition,id) {
  if(definition.cost==='X')return 'X';
  const actor=state.combat.heroes[heroIndex];
  const arsenal=definition.type==='Aggressive'&&actor.played.some(entry=>entry.id==='RV09'&&!entry.done);
  return Math.max(0,definition.cost-(actor[discounts[id]]??0)-(actor.discounts[definition.type]??0)-(arsenal?99:0));
}
const areaOnly = new Set(['RV14','CW14','LB04','LB19','PF04','PF05','PF06','PF18','PF20','SS17','SS20']);
const targetedOnPlayAndActivatable = new Set(['TC02','SSb2','SSb3','SSb4']);
export function combatTargets(state,heroIndex,definition,id) {
  if(definition.range===null || areaOnly.has(id) || stanceTriggers[id] ||
    abilitiesOnActivate[id]&&!targetedOnPlayAndActivatable.has(id))return [null];

  const targets=targetsInRange(state,definition.range);
  if (id==='SH03') {
    return targets.filter(foe=>foe.kind&&!enemies[foe.kind].immunity?.includes('poison')).map(foe=>foe.id);
  }
  if (id==='SH08') {
    const marked=targets.filter(foe=>foe.tokens.mark>0);
    return marked.length?marked.map(foe=>foe.id):[null];
  }
  if (id==='LBb1'&&(!state.combat.heroes[heroIndex].healed||!targets.length)) return [null];
  // Conceal I gains 1 Focus before checking its 3 Focus requirement.
  if (id==='PFb1'&&(state.combat.heroes[heroIndex].focus<2||!targets.length)) return [null];
  return targets.map(foe=>foe.id);
}
export function cardConditionReady(state,hero,entry,inPlay=false) {
  if (entry.id==='LB02') {
    return state.combat.heroes[hero].tokens.power>0||targetsInRange(state,ranges.length-1).some(foe=>foe.tokens.mark>0);
  }
  const def=describeCard(entry);
  const steps=inPlay?abilitiesOnActivate[entry.id]:def?.effects;
  return Boolean(steps?.length&&effects.hasReadyCondition(state,hero,entry,steps,inPlay,
    inPlay?[null]:combatTargets(state,hero,def,entry.id)));
}
export function energyConditionReady(state,hero,source) {
  const relic=relics[source.id];
  if (!relic) return false;
  const targets=relic.range===undefined?[null]:targetsInRange(state,relic.range).map(foe=>foe.id);
  return [source.ready?relic.activate:null,relic.loss].some(steps=>
    steps?.length&&effects.hasReadyCondition(state,hero,source,steps,true,targets));
}
export function playability(state,heroIndex,entry,prepaid=false) {
  const hero=state.party[heroIndex], definition=describeCard(entry);
  if(definition.cost===null)return 'Curse';
  if(!definition.effects)return 'Rules unavailable';
  if(!definition.positions.includes(hero.rank))return 'Wrong hero rank';
  const actor=state.combat.heroes[heroIndex];
  if(!prepaid&&!actor.infiniteEnergy && cardCost(state,heroIndex,definition,entry.id)>supply(actor))return 'Requires more Energy';
  if(!combatTargets(state,heroIndex,definition,entry.id).length)return 'No target in range';
  return '';
}
export const canBatchActivate = source => source.ready&&!relics[source.id]?.activate;

function refreshEnergy(state,index,source,redPhase,first=true) {
  if (!source || source.ready) return;
  source.ready=true;
  if (redPhase!=='refresh') {
    recordActionValue(state,'Refresh Energy',1,index,Number(first),redPhase);
    recordCardEffect(state,energyCardSource(source,index),'refreshed');
  }
  if (!redPhase) recordControl(state,'energyOutsideRed',1,index);
  delete source.pendingPayment;
  const relic=relics[source.id];
  const announce=()=>visual(state,`${relic?.name??source.name} refreshed`,[energyArt(source.id,source.upgraded)]);
  if (relic?.refreshed) {
    recordUse(state,'relics',source.id,index,'triggered');
    const context={hero:index,relic:source.id,redPhase};
    const id=effects.start(state,{...context,energyKey:source.key},[['trigger-card'],...relic.refreshed],true);
    withCardLog(state,id,context,announce);
  } else announce();
}

const energySnapshot=actor=>({floating:actor.floating,available:supply(actor)});

function gainFloatingEnergy(state,index,amount,source,options={}) {
  if (!amount) return;
  const actor=state.combat.heroes[index];
  const before=options.before??energySnapshot(actor);
  if (!options.prepaid) actor.floating+=amount;
  if (amount<0) return;
  recordCardEffect(state,options.statSource??(source&&energyCardSource(source,index)),'energyGenerated',amount);
  const zone=options.zone??'energy';
  const anchor=source?`${zone}:${index}:${source.key}`:'hero:'+index;
  const art=source?(zone==='energy'?energyArt(source.id,source.upgraded):abilityArt(source.id)):null;
  const after=options.prepaid?{floating:before.floating+amount,available:before.available+amount}:energySnapshot(actor);
  combatMotion(state,'energy-gain',anchor,'energy-meter:'+index,[{...art,amount,before,after,...(options.activated?{activated:true}:{}),
    ...(options.previousImage?{previousImage:options.previousImage}:{})}]);
  return after;
}

function activate(state,index,source,{automatic=false,prepaid=false,priorEnergy,energyOnly=false}={}) {
  const before=priorEnergy??energySnapshot(state.combat.heroes[index]);
  if (!prepaid) {
    source.ready=false;
    delete source.pendingPayment;
  }
  const relic=relics[source.id];
  const chooseEnergy=relic?.activationAlternative&&!automatic&&!energyOnly;
  if (chooseEnergy) {
    const slot=`energy:${index}:${source.key}`;
    combatMotion(state,'energy-activate',slot,slot,[energyArt(source.id,source.upgraded)]);
  }
  const awarded=chooseEnergy?before:gainFloatingEnergy(state,index,1,source,{before,prepaid,activated:true});
  recordAction(state,'Energy activations');
  recordActionValue(state,'Activate Energy',1,index);
  recordCardEffect(state,energyCardSource(source,index),'activated');
  const announce=()=>visual(state,`${heroes[state.party[index].id].name} activated ${relic?.name??source.name}`,[energyArt(source.id,source.upgraded)]);
  // Automatic payment must use the Energy branch of an either/or relic.
  // Refreshing Bracelet still supplies Energy when its wearer cannot heal.
  const canBenefit=source.id!=='R011'||(state.party[index].hp>0&&state.party[index].hp<heroHP);
  if (!energyOnly&&canBenefit&&relic?.activate&&(!relic.activationAlternative||chooseEnergy)) {
    const forecast=forecasts.get(state);
    if (forecast) forecast.activations.push({name:relic.name,description:relic.activationPreview,
      ...(source.key===undefined?{}:{slot:`energy:${index}:${source.key}`})});
    if (!forecast||forecast.planChoices) {
      const context={hero:index,relic:source.id,energyKey:source.key,activated:true};
      const steps=relic.range===undefined?relic.activate:[['choose-target',relic.range,relic.activate]];
      const id=effects.start(state,context,[['stage-choice-card'],...steps]);
      withCardLog(state,id,context,announce);
    }
  } else if (!automatic||relic?.activate) announce();
  return awarded;
}

function activateBatch(state,index,sources) {
  if (!sources.length) return;
  for (const source of sources) activate(state,index,source,{automatic:true});
  visual(state,`${heroes[state.party[index].id].name} activated ${sources.length} Energy`,
    sources.map(source=>energyArt(source.id,source.upgraded)),'action','hero:'+index);
}
function checkCardPlay(state,{hero:index,key,target,x},payment) {
  require(choice(state.party,index),'Choose a hero.');
  const actor=state.combat.heroes[index];
  const position=actor.hand.findIndex(entry=>entry.key===key);
  require(position>=0,'That card is no longer in hand.');
  const entry=actor.hand[position], definition=describeCard(entry);
  const blocked=playability(state,index,entry,Boolean(payment));
  require(!blocked,blocked);
  require(combatTargets(state,index,definition,entry.id).includes(target),'Choose a legal target.');
  let cost=payment?.cost??cardCost(state,index,definition,entry.id);
  if(cost==='X'){
    cost=x??0;
    require(Number.isInteger(cost)&&cost>=0&&cost<=maximumX(actor),'Choose how much Energy to spend.');
  }
  return {actor,position,entry,definition,cost};
}

function orderedPayment(actor,cost) {
  const ready=actor.energy.filter(source=>source.ready);
  return [...ready.filter(source=>!relics[source.id]?.activate),...ready.filter(source=>relics[source.id]?.activate)]
    .slice(0,Math.max(0,cost-actor.floating));
}

function cardDiscounts(actor, definition) {
  return {cardType:definition.type,discount:actor.discounts[definition.type],
    arsenal:definition.type==='Aggressive'?actor.played.find(entry=>entry.id==='RV09'&&!entry.done)?.key:undefined};
}

function useCardDiscounts(actor,{cardType,subtype,discount,arsenal}) {
  if (discount) delete actor.discounts[cardType??subtype];
  const card=arsenal===undefined?null:actor.played.find(entry=>entry.key===arsenal);
  if (card) card.done=true;
}

function holdCardPayment(state,payment) {
  const actor=state.combat.heroes[payment.hero];
  const sources=payment.sources.map(({key})=>actor.energy.find(source=>source.key===key));
  require(actor.floating>=payment.floating&&sources.every(source=>source?.ready),'That Energy is already committed.');
  actor.floating-=payment.floating;
  for (const source of sources) {
    source.ready=false;
    source.pendingPayment=payment.key;
  }
  useCardDiscounts(actor,payment);
  (state.combat.heldCardPayments??={})[payment.key]=payment;
}

export function reserveCardPayment(state,command) {
  const {actor,definition,cost}=checkCardPlay(state,command);
  const payment={key:command.key,hero:command.hero,cost,...cardDiscounts(actor,definition),
    floating:actor.infiniteEnergy?0:Math.min(cost,actor.floating),
    sources:actor.infiniteEnergy?[]:structuredClone(orderedPayment(actor,cost))};
  if (state.cardCheckpoint?.combat) holdCardPayment(state.cardCheckpoint,payment);
  holdCardPayment(state,payment);
  return payment;
}

export function refundCardPayment(state,payment) {
  if (!state?.combat?.heldCardPayments?.[payment.key]) return;
  const actor=state.combat.heroes[payment.hero];
  actor.floating+=payment.floating;
  for (const source of actor.energy) {
    if (source.pendingPayment!==payment.key) continue;
    source.ready=true;
    delete source.pendingPayment;
  }
  const type=payment.cardType??payment.subtype;
  if (payment.discount&&actor.discounts[type]===undefined) actor.discounts[type]=payment.discount;
  const arsenal=payment.arsenal===undefined?null:actor.played.find(entry=>entry.key===payment.arsenal);
  if (arsenal) arsenal.done=false;
  delete state.combat.heldCardPayments[payment.key];
  if (state.cardCheckpoint?.combat) refundCardPayment(state.cardCheckpoint,payment);
}

const arcaneBrilliance=(actor,definition)=>!actor.brilliance&&['Aggressive','Tactical'].includes(definition.type)&&
  actor.played.find(entry=>entry.id==='SS01');

function playCard(state,command,payment) {
  const {hero:index,key,target,x}=command;
  const {actor,position,entry,definition,cost}=checkCardPlay(state,command,payment);
  actor.hand.splice(position,1);
  combatMotion(state,'play-stage',`hand:${index}:${key}`,`hero:${index}`,[
    {...abilityArt(entry.id),id:entry.id,key,awaitFocus:true}
  ]);
  const brilliance=arcaneBrilliance(actor,definition);
  const brillianceCopy=brilliance?{...abilityArt(entry.id),id:entry.id,hero:index,key:`brilliance-${key}`,copy:true,awaitFocus:true}:null;
  if (brillianceCopy) combatMotion(state,'play-stage',null,`hero:${index}`,[brillianceCopy]);
  if (payment) {
    require(state.combat.heldCardPayments?.[key],'That card’s payment is no longer reserved.');
    let beforeSpend=energySnapshot(actor);
    for (const saved of payment.sources) {
      const source=actor.energy.find(item=>item.key===saved.key);
      if (source?.pendingPayment===key) delete source.pendingPayment;
      beforeSpend=activate(state,index,saved,{automatic:true,prepaid:true,priorEnergy:beforeSpend});
    }
    if (payment.sources.length) combatMotion(state,'energy-spend',null,'energy-meter:'+index,
      [{before:beforeSpend,after:energySnapshot(actor)}]);
    delete state.combat.heldCardPayments[key];
  } else {
    if (!actor.infiniteEnergy) {
      for (const source of orderedPayment(actor,cost)) activate(state,index,source,{automatic:true});
      const beforeSpend=energySnapshot(actor);
      actor.floating-=cost;
      if (cost) combatMotion(state,'energy-spend',null,'energy-meter:'+index,[{before:beforeSpend,after:energySnapshot(actor)}]);
    }
    useCardDiscounts(actor,cardDiscounts(actor,definition));
  }
  const energySpent=payment?payment.floating+payment.sources.length:actor.infiniteEnergy?0:cost;
  effects.start(state,{hero:index,card:entry.id,key,target,playedTarget:target,x:definition.cost==='X'?cost:x,entry,cost,energySpent,stagedPlay:true,brillianceCopy},
    [['commit-play'],...definition.effects,['after-play'],['finish']]);
}
function commitPlay(state,context) {
  const {hero:index,entry,cost}=context;
  const actor=state.combat.heroes[index], definition=describeCard(entry);
  if (definition.type==='Tactical') {
    actor.tacticalPlays??=actor.played.filter(card=>cards[card.id]?.type==='Tactical').map(({id,key})=>({id,key}));
    actor.tacticalPlays.push({id:entry.id,key:entry.key,...(definition.cost==='X'?{x:context.x}:{})});
  }
  enterPlay(actor,entry);
  const art={...abilityArt(entry.id),id:entry.id,key:entry.key};
  if (context.stagedPlay) combatMotion(state,'play-focus',null,`hero:${index}`,[{key:entry.key}]);
  else combatMotion(state,'play-stage',`hand:${index}:${entry.key}`,`hero:${index}`,[art]);
  context.stagedPlay=true;
  recordAbilityPlay(state,index,entry.id,context.energySpent??cost);
  const message=`${heroes[state.party[index].id].name} played ${definition.name} · ${cost} Energy`;
  note(state,message+'.');
  visual(state,message,[abilityArt(entry.id)]);
}
export function effectChoiceCard(battle,context,key) {
  if (!context||context.entry) return null;
  const {hero,heroic,relic,energyKey}=context;
  const card=context.choiceCard??context.card;
  const actor=battle.heroes[hero];
  if (!actor) return null;
  const id=heroic??relic??card;
  const energy=Boolean(heroic||relic);
  const zone=energy?'energy':'played';
  const source=energy
    ?[...actor.energy,...(actor.energyLoss??[])].find(item=>energyKey===undefined?item.id===id:item.key===energyKey)
    :actor.played.find(item=>item.key===(context.choiceCardKey??context.key))??actor.played.find(item=>item.id===card);
  if (!source&&!heroic&&!relic&&!context.replayDepth) return null;
  const art=energy?energyArt(id,source?.upgraded):abilityArt(id);
  if (!art) return null;
  const origin=source&&actor[zone].includes(source)?`${zone}:${hero}:${source.key}`:null;
  return {...art,name:context.choiceCard?art.name:effectSource(context)??art.name,hero,id,key,copy:true,sideways:Boolean(context.activated),origin};
}

export function resolvingCards(battle) {
  return battle.playingAbilities??Object.entries(battle.contexts).flatMap(([contextId,context])=>{
    const active=battle.prompt?.context===contextId;
    if(context.stagedTrigger) return [{...context.stagedTrigger,active}];
    if(context.stagedPlay) {
      const {hero,entry:{id,key}}=context;
      return [{...abilityArt(id),hero,id,key,active},...(context.brillianceCopy?[context.brillianceCopy]:[])];
    }
    return [];
  });
}

function landPlayedCard(state,context) {
  if (!context.stagedPlay) return;
  if (context.brillianceCopy) {
    combatMotion(state,'play-land',`hero:${context.hero}`,null,[context.brillianceCopy]);
    delete context.brillianceCopy;
  }
  const {hero:seat,entry}=context;
  const actor=state.combat.heroes[seat];
  const zone=['played','hand','loss','discard','draw'].find(zone=>actor[zone].some(card=>card.key===entry.key));
  const to=zone==='played'||zone==='hand'?`${zone}:${seat}:${entry.key}`:zone?`${zone}:${seat}`:null;
  combatMotion(state,'play-land',`hero:${seat}`,to,[{...abilityArt(entry.id),id:entry.id,key:entry.key}]);
  delete context.stagedPlay;
}

function landPlayedCards(state,triggerContext) {
  for (const context of triggerContext?[triggerContext]:Object.values(state.combat.contexts)) {
    if (context.stagedTrigger) {
      const card=context.stagedTrigger;
      combatMotion(state,'play-land',`hero:${card.hero}`,card.origin,[card]);
      delete context.stagedTrigger;
    }
    if (!triggerContext) landPlayedCard(state,context);
  }
}
function useRelicLoss(state,index,offset) {
  const actor=state.combat.heroes[index], source=actor.energy[offset];
  const relic=relics[source?.id];
  require(relic?.loss,'This Energy has no loss action.');
  if (source.ready) activate(state,index,source);
  actor.energy.splice(offset,1);
  (actor.energyLoss??=[]).push(source);
  combatMotion(state,'move',`energy:${index}:${source.key}`,'loss:'+index,[energyArt(source.id,source.upgraded)]);
  const statSource=energyCardSource(source,index);
  recordCardEffect(state,statSource,'lost');
  recordCardEffect(state,statSource,'cardsLost');
  recordActionValue(state,'Lose Energy',1,index);
  visual(state, `${relic.name} lost to activate its effect`, [energyArt(source.id)]);
  if (!actor.energy.length&&finishDefeatIfNeeded(state))return;
  effects.start(state,{hero:index,relic:source.id,energyKey:source.key},[...(relic.range===undefined?relic.loss:[['choose-target',relic.range,relic.loss]]),['finish']]);
}
function activateAbility(state,index,key) {
  const actor=state.combat.heroes[index], entry=actor.played.find(card=>card.key===key);
  require(entry?.ready&&!entry.done&&abilitiesOnActivate[entry.id],'This ability cannot be activated.');
  entry.ready=false;
  entry.activating=true;
  const anchor=`played:${index}:${key}`;
  combatMotion(state,'ability-activate',anchor,anchor,[{...abilityArt(entry.id),deferStack:true}]);
  recordUse(state,'cards',entry.id,index,'activated');
  recordActionValue(state,'Activate Ability',1,index);
  visual(state, `${cards[entry.id].name} activated`, [abilityArt(entry.id)]);
  const {type}=cards[entry.id], steps=abilitiesOnActivate[entry.id];
  const spend=type==='Sustain' ? [['spend-sustain']] : [];
  effects.start(state,{hero:index,key,card:entry.id,activated:true},[['stage-choice-card'],...steps,...spend,['finish'],['stack-ability']]);
}
export const protectedByBarricade=(state,enemy)=>Boolean(enemyRules.damageImmune(state,enemy));
const enemyRules=createEnemyRules({active,addToken,take,log:note,shuffle,loseHP:damage,curse,resolveDeaths});
function previewPush(state,target,count,source) {
  const forecast=forecasts.get(state);
  if (!forecast||forecast.planChoices) return false;
  forecast.pushes.set(target,(forecast.pushes.get(target)??0)+count);
  for (const [actor,moves] of possiblePushMoves(state,target.id,[-1,1])) {
    forecast.possiblePushes.set(actor,moves);
  }
  forecast.followUp??='Push '+foeName(state,target);
  forecast.source??=source;
  return true;
}
const effects=createEffects({active,targetsInRange,combatTargets,addToken,take,damage,hit:foeAttack,draw,playEnergy,refreshEnergy,resolveDeaths,heroHP,
  finishIfNeeded,finishDefeatIfNeeded,pushEnemy,canPushEnemy,previewPush,moveHero,drawMain,cardInstance,enterPlay,enemyRules,compact,completeHeroTurn,heroTurnStart,openHeroTurn,
  commitPlay,landPlayedCard,landPlayedCards,effectChoiceCard,arcaneBrilliance,gainFloatingEnergy,queueExhaustionLoss,enemyStage,endEnemyRound,log:note,
  activatePlainEnergy:(state,index)=>activateBatch(state,index,state.combat.heroes[index].energy.filter(canBatchActivate)),
  recordForecastSources,
  requirePushDirection:state=>{if (forecasts.get(state)?.pushes.size) stopForecast(state,'Choose a push direction to determine remaining targets');}});

function openMap(state) {
  state.phase = 'map';
  note(state,`Opened the map at ${encounterName(state.node)??'Start'}.`);
  revealReachable(state);
}

function closeRewards(state, chooseFormation=false) {
  const reward = state.reward;
  discardDraftStats(state);
  for (const pair of reward.rows.flat()) {
    if (!pair.taken) state.mainDiscard.push(pair.card);
    state.virtueDeck.push(pair.virtue);
  }
  state.mainDiscard.push(...(reward.add ?? []).filter(Boolean));
  shuffle(state, state.virtueDeck);
  state.reward = null;
  if (chooseFormation) {
    state.phase = 'formation';
    note(state,'Choose the party’s starting ranks.');
  } else openMap(state);
}

function advancePhase(state, node) {
  if (state.phase==='rewards') closeRewards(state);
  else if (state.phase==='formation') confirmFormation(state);
  else if (state.phase==='map') startCombat(state,node ?? availableNodes(state)[0]?.id);
  else if (state.phase==='combat') completeCombat(state,true);
  else throw Error('The run has ended.');
}

function confirmFormation(state) {
  note(state,`Starting ranks · ${state.party.map(hero=>`${heroes[hero.id].name} in ${ranks[hero.rank]}`).join(', ')}.`);
  openMap(state);
}

function killEnemies(state, target) {
  const foes = active(state.combat).filter(enemy=>target===undefined || enemy.id===target);
  require(foes.length,'Choose a living enemy.');
  for (const foe of foes) foe.hp = 0;
  resolveDeaths(state);
  if (!finishIfNeeded(state)) compact(state);
}

function runCombatAction(state, command, payment) {
  if(command.type==='play')playCard(state,command,payment);
  else if(command.type==='end')endHeroTurn(state,command.endPlans);
  else {
    const index=command.hero;
    require(choice(state.party,index),'Choose a hero.');
    const actor=state.combat.heroes[index];
    if(command.type==='tidecaller-ease'){
      const plan=tidecallerEaseChoice(state,index,command.key);
      require(plan?.targets.some(([,step])=>step[2]===command.target),'Choose a living target for Tidecaller’s Ease.');
      state.combat.pendingEase=state.combat.pendingEase.filter(item=>item.key!==plan.key);
      effects.start(state,{...plan.context,target:command.target},[[plan.targets.length>1?'stage-choice-card':'trigger-card'],
        ['push',2],['damage',2],['finish']]);
    }else if(command.type==='move'){
      const slot=command.slot??command.rank;
      require(canMoveHero(state,index,slot),'Gain a Move and choose an adjacent slot.');
      take(state,actor,'move',false,undefined,undefined,'spent');
      moveHero(state,index,slot);
    }else if(command.type==='activate'){
      const source=actor.energy[command.index];
      require(source?.ready,'That Energy is already spent.');
      activate(state,index,source,{energyOnly:command.energyOnly===true});
    }else if(command.type==='activate-energy'){
      const sources=actor.energy.filter(canBatchActivate);
      require(sources.length,'No ready Energy without an activation effect.');
      activateBatch(state,index,sources);
    }else if(command.type==='lose-relic')useRelicLoss(state,index,command.index);
    else if(command.type==='enhancement')activateAbility(state,index,command.key);
    else if(command.type==='downgrade'){
      const source=actor.energy[command.index];
      require(canDowngradeHeroicEnergy(source),'That Heroic Energy cannot downgrade now.');
      const previousImage=energyArt(source.id,true).image;
      source.upgraded=false;
      gainFloatingEnergy(state,index,1,source,{previousImage});
      recordCardEffect(state,energyCardSource(source,index),'downgraded');
      recordActionValue(state,'Downgrade Heroic Energy',1,index);
      visual(state, `${source.name} downgraded`, [energyArt(source.id,true),energyArt(source.id)], 'transform');
    }else if(command.type==='hallway'){
      require(state.node.location==='MAL2'&&state.combat.location.hp>0&&take(state,actor,'move',false,undefined,undefined,'spent'),'Spend a Move to damage the Hallway.');
      damage(state,state.combat.location,3,false,{type:'hero',id:'Move',seat:index});
    }else require(false,'That action is unavailable during Combat.');
  }
}

// Preview possible hit checks without reading hidden cards or changing the saved fight.
export const effectChoiceSignature = prompt => prompt?JSON.stringify(prompt.partyEnergyLoss?[prompt.label,prompt.source,prompt.choices,prompt.context]:
  [prompt.label,prompt.source,prompt.choices]):null;

export function enemyPromptLabel(state,battle=state.combat) {
  const prompt=battle?.prompt;
  if (prompt?.context==='ease') return 'Choose an enemy to push up to 2 times and deal 2 damage to';
  if (prompt?.label!=='Choose an enemy') return prompt?.label;
  const context=battle.contexts[prompt.context];
  if (!context) return prompt.label;
  const purpose=includeAmounts=>new Set(prompt.choices.flatMap(([,first,...steps])=>
    first?.[0]==='set'&&first[1]==='target'?[effects.describeEnemyEffects(state,{...context,target:first[2]},steps,includeAmounts)]:[]));
  const specific=purpose(true);
  const common=specific.size===1?specific:purpose(false);
  const description=common.size===1?[...common][0]:null;
  return description?`${prompt.label} to ${description}`:prompt.label;
}

export function cardTargetPrompt(state,hero,entry) {
  const card=describeCard(entry);
  const purpose=entry.id==='SH08'?'consume Mark and apply Poison to':
    ['LBb1','PFb1'].includes(entry.id)?'apply Mark to':
    effects.describeEnemyEffects(state,{hero,card:entry.id,key:entry.key},card.effects,false);
  return purpose?`Choose an enemy to ${purpose}`:`Choose an enemy for ${card.name}`;
}

function forecastRepeatChoice(prompt) {
  const repeats=new Map([
    ['refresh',['Energy card','Energy cards']],
    ['buff-distinct',['hero to gain Strength','heroes to gain Strength']]
  ]);
  const step=prompt?.choices[0]?.at(-1);
  const labels=repeats.get(step?.[0]);
  if (!labels||!Number.isInteger(step[1])) return;
  const available=prompt.choices.filter(([, ...steps])=>steps.at(-1)?.[0]===step[0]).length;
  const count=Math.min(step[1]+1,available);
  return `Choose ${count} ${labels[count===1?0:1]}${step[0]==='refresh'?' to refresh':''}`;
}

export function matchEffectChoice(prompt,{signature,command}) {
  if (!prompt) return null;
  if (effectChoiceSignature(prompt)===signature) return command;
  const [label,source,choices]=JSON.parse(signature);
  if (label!==prompt.label||source!==(prompt.source??null)) return null;
  const multi=Array.isArray(command.options);
  const original=multi?command.options:[command.option];
  const available=new Set(prompt.choices.map((_,index)=>index));
  const options=[];
  for (const index of original) {
    if (!choices[index]) return null;
    const chosen=JSON.stringify(choices[index]);
    const matched=[...available].find(candidate=>JSON.stringify(prompt.choices[candidate])===chosen);
    if (matched===undefined) return null;
    available.delete(matched);
    options.push(matched);
  }
  return multi?{...command,options}:{...command,option:options[0]};
}

function recordForecastSources(state,battle,context,serial) {
  const forecast=forecasts.get(state);
  if (!forecast||serial===battle.motionSerial) return;
  const actor=battle.heroes[context?.hero];
  const energy=context?.relic||context?.heroic;
  const key=energy?context.energyKey??actor?.energy.find(item=>item.id===energy)?.key:context?.choiceCardKey??context?.key;
  const slot=key===undefined?null:`${energy?'energy':'played'}:${context.hero}:${key}`;
  let trigger=forecast.triggers.get(slot)??forecast.activations.find(entry=>entry.slot===slot);
  const mark=(anchor,effect)=>{
    if (!anchor||!trigger||!effect) return;
    const effects=forecast.sources.get(anchor)??new Map();
    const names=effects.get(effect)??new Set();
    names.add(trigger.name);
    effects.set(effect,names);
    forecast.sources.set(anchor,effects);
  };
  for (const event of battle.motionEvents.filter(event=>event.id>serial)) {
    const {mode,from,to,art:[item]}=event;
    if (mode==='card-trigger'&&item?.name) {
      if (from===forecast.originalSlot) continue;
      trigger={slot:from,name:energy&&from===slot?effectSource(context)??item.name:item.name};
      forecast.triggers.set(from,trigger);
    } else if (mode==='hp') mark(from,item.hp>item.previous?'healing':'damage');
    else if (mode==='sword-attack') for (const anchor of item.anchors) mark(anchor,'damage');
    else if (mode==='gain') mark(to,item.name);
    else if (mode==='spend') mark(from,item.name);
    else if (mode==='push-move') for (const anchor of item.anchors) mark(anchor,'push');
    else if (mode==='energy-gain') mark(to?.replace('energy-meter:','hero:'),'energy');
  }
}

export function forecastCard(state, command, answers=[], payment, planChoices=false) {
  const outcomes=[];
  const gainChoices=new Map();
  // Each hit-check branch starts from the same combat. Only collect new motion
  // events for attribution, and leave saved history and stats out of the clone.
  const {replay,stats,log,logCardAt,logArtAt,visualEvents,cardCheckpoint,lastCombatMotion,...gameplay}=state;
  const snapshot={...gameplay,log:[],combat:{...state.combat,motionEvents:[]}};
  const entry=state.combat.heroes[command.hero]?.hand?.find(item=>item.key===command.key);
  const target=entry?.id==='AD17'&&!planChoices&&!answers.length&&!state.combat.queue?.length&&
    (command.type===undefined||command.type==='play')&&
    state.combat.enemies.find(foe=>foe.id===command.target);
  const useExtremes=target?.hp>0&&target.tokens.stealth&&!target.tokens.vulnerable&&!target.tokens.block&&
    keepsPhantasmStealth(state,target)&&!state.combat.heroes[command.hero].played.some(card=>['TC03','SS01'].includes(card.id));
  const maxX=command.x===undefined&&!payment&&(command.type===undefined||command.type==='play')&&
    cards[entry?.id]?.cost==='X'?maximumX(state.combat.heroes[command.hero]):0;
  // Ordinary pools are small. Debug pools can be huge, and repeated effects cap at 20.
  const costs=maxX>20?[...Array.from({length:21},(_,cost)=>cost),maxX]:
    Array.from({length:maxX+1},(_,cost)=>cost);
  function simulate(icons,weight,x,choiceIndex,extreme) {
    const simulated=structuredClone(snapshot);
    const forecast={icons,planChoices,checkIndex:0,damage:new Map(),overkill:new Map(),hits:new Map(),pushes:new Map(),pushed:new Set(),
      possiblePushes:new Map(),activations:[],triggers:new Map(),sources:new Map(),
      originalSlot:entry?`played:${command.hero}:${entry.key}`:null,
      ...(extreme?{extreme,extremeTarget:target.id,missChance:1}:{})};
    forecasts.set(simulated,forecast);
    restoreBattleState(simulated);
    const battle=simulated.combat;
    battle.queue ??= [];
    let chosenGain;
    try {
      if (command.type==='choose-effect') effects.choose(simulated,command.options??command.option);
      else {
        runCombatAction(simulated,{type:'play',...command,...(maxX?{x}:{})},payment);
        effects.pump(simulated);
      }
      for (const answer of answers) {
        const chosen=matchEffectChoice(simulated.combat?.prompt,answer);
        if (!chosen) break;
        effects.choose(simulated,chosen.options??chosen.option);
      }
      // Nerves of Steel only changes how many cards Death’s Breath loses.
      // Playing every copy and losing every copy give the two damage endpoints.
      while (!planChoices&&battle.prompt&&battle.contexts[battle.prompt.context]?.card==='RV20'&&
          battle.prompt.choices[0]?.[1]?.[0]==='recover-lost-card') {
        if (choiceIndex===undefined) {
          for (const option of [0,1]) simulate(icons,weight,x,option);
          return;
        }
        forecast.previewPrompt??=battle.prompt;
        effects.choose(simulated,choiceIndex);
      }
      const prompt=battle.prompt;
      const context=prompt&&battle.contexts[prompt.context];
      const seat=context?.ally??context?.hero;
      const variants=prompt?.choices.map(([,step,...rest])=>!rest.length&&(
        step?.[0]==='convert-defense'||step?.[0]==='gain'&&Number.isFinite(step[2])&&step[2]>0&&!step[3])?step:null);
      if (!planChoices&&!forecast.previewPrompt&&!maxX&&seat!=null&&variants?.length>1&&variants.every(Boolean)&&(choiceIndex!==undefined||!icons.length)) {
        if (extreme) throw forecastNeedsBranches;
        const actor=battle.heroes[seat];
        if (choiceIndex===undefined) {
          if (variants.every(([op])=>op==='gain')) gainChoices.set(seat,variants.map(([,id,amount])=>({id,amount})));
          variants.forEach((_,option)=>simulate(icons,weight,x,option));
          return;
        }
        const [op,id]=variants[choiceIndex];
        if (op==='gain') chosenGain={seat,id,count:actor[id]??actor.tokens[id]??0};
        effects.choose(simulated,choiceIndex);
      }
    } catch (error) {
      if (error!==forecastBoundary) throw error;
    }
    if (forecast.nextCheck) {
      for (const [icon,chance] of forecast.nextCheck) simulate([...icons,icon],weight*chance,x,choiceIndex);
      return;
    }
    const steps=pendingPushSteps(simulated.combat?.prompt);
    if (steps.length) {
      const [,id,,count]=steps[0];
      for (const [actor,moves] of possiblePushMoves(simulated,id,steps.map(step=>step[2]))) {
        forecast.possiblePushes.set(actor,moves);
        if (actor.id===id) forecast.pushes.set(actor,count);
      }
    }
    const optionalGains=new Map();
    const prompt=simulated.combat?.prompt;
    if (maxX&&prompt&&!prompt.handCount) {
      const context=simulated.combat.contexts[prompt.context];
      for (const [, ...steps] of prompt.choices) {
        let seat=context?.ally??context?.hero;
        for (const [op,token,amount] of steps) {
          if (op==='set'&&token==='ally') seat=amount??context?.hero;
          if (op!=='gain'||typeof amount!=='number') continue;
          const actor=simulated.combat.heroes[seat];
          if (!actor) continue;
          const gain=token==='focus'||token==='mana'?Math.min(amount,10-actor[token]):amount;
          const tokens=optionalGains.get(actor)??{};
          tokens[token]=Math.max(tokens[token]??0,gain);
          optionalGains.set(actor,tokens);
        }
      }
    }
    const outcome={simulated,forecast,weight,x,optionalGains,choiceIndex,chosenGain};
    if (extreme) return outcome;
    outcomes.push(outcome);
  }
  for (const x of costs) {
    if (useExtremes) {
      try {
        // Flurry hits the same enemy repeatedly. While it survives with Stealth
        // and no hit-triggered modifiers, mixed rolls cannot widen this range.
        const hit=simulate([],1,x,undefined,'hit');
        const foe=hit.simulated.combat.enemies.find(enemy=>enemy.id===target.id);
        if (foe?.hp>0&&(hit.forecast.damage.get(foe)??0)<target.hp) {
          const miss=simulate([],1,x,undefined,'miss');
          miss.weight=miss.forecast.missChance;
          hit.weight=1-miss.weight;
          outcomes.push(miss);
          if (hit.weight>0) outcomes.push(hit);
          continue;
        }
      } catch (error) {
        if (error!==forecastNeedsBranches) throw error;
      }
    }
    simulate([],1,x);
  }

  const changes=[];
  function compare(id,name,before,oldHP,target,read,seat) {
    const gainOptions=gainChoices.get(seat);
    const results=outcomes.map(({simulated,forecast,weight,x,optionalGains,choiceIndex,chosenGain})=>{
      const {actor,damageTarget}=read(simulated);
      const lostHP=forecast.damage.get(damageTarget);
      const damage=lostHP===undefined?undefined:lostHP+(forecast.overkill.get(damageTarget)??0);
      const transformed=actor.kind!==before.kind?foeName(simulated,actor):undefined;
      return {
        actor,damage,weight,x,choiceIndex,chosenGain:chosenGain?.seat===seat?chosenGain:null,
        awaitsChoice:Boolean(simulated.combat?.prompt),
        transformed,optional:optionalGains.get(actor),hit:forecast.hits.get(damageTarget),
        healing:transformed?0:Math.max(0,damageTarget.hp-oldHP+(lostHP??0)),
        defeated:oldHP>0&&damageTarget.hp===0,
        push:forecast.pushes.get(actor)??0,
        destination:forecast.pushed.has(actor)&&actor.slot!==before.slot&&damageTarget.hp!==0?actor.slot:null,
        possiblePushes:forecast.possiblePushes.get(actor)??[]
      };
    });
    const groups=costs.flatMap(x=>[...new Set(results.filter(result=>result.x===x).map(result=>result.choiceIndex))]
      .map(option=>results.filter(result=>result.x===x&&result.choiceIndex===option)));
    const odds=(group,predicate)=>Number(group.reduce((sum,result)=>sum+(predicate(result)?result.weight:0),0).toFixed(10));
    const oddsByCost=predicate=>groups.map(group=>odds(group,predicate));
    const oneChance=values=>values.every(value=>value===values[0])?values[0]:undefined;
    const tokenIds=new Set(results.flatMap(({actor,optional})=>[...Object.keys(actor.tokens),...Object.keys(optional??{})]).concat(Object.keys(before.tokens),'focus','mana'));
    const tokens=[...tokenIds].flatMap(id=>{
      const count=actor=>actor[id]??actor.tokens[id]??0;
      const difference=({actor,chosenGain})=>(chosenGain?.id===id?chosenGain.count:count(actor))-count(before);
      const deltas=results.flatMap(result=>{
        const {optional}=result;
        const delta=difference(result);
        return optional?.[id]>0?[delta,delta+optional[id]]:[delta];
      });
      const amounts=[Math.min(...deltas),Math.max(...deltas)];
      if (amounts[0]===amounts[1]) return amounts[0]?[{id,amount:amounts[0]}]:[];
      if (maxX) {
        // X is chosen. Only compare odds across payments that can produce the effect.
        const chance=oneChance(oddsByCost(({actor})=>count(actor)!==count(before)).filter(odds=>odds>0));
        return [{id,minAmount:amounts[0],amount:amounts[1],...(chance<1?{chance}:{})}];
      }
      if (amounts[0]>0) {
        const [guaranteed,maximum]=amounts;
        // A pending choice can delay an extra gain without making it a failed roll.
        const singleUncertainGain=results.every(result=>{
          const amount=difference(result);
          return amount===maximum||amount===guaranteed&&!result.awaitsChoice;
        });
        const chance=singleUncertainGain?oneChance(oddsByCost(result=>difference(result)===maximum)):undefined;
        return [{id,amount:guaranteed},{id,amount:maximum-guaranteed,additional:true,
          ...(chance===undefined?{}:{chance})}];
      }
      return amounts.filter(amount=>amount!==0).map(amount=>({id,amount,conditional:true,
        chance:oneChance(oddsByCost(result=>difference(result)===amount))}));
    });
    const attacks=results.some(result=>result.hit!==undefined);
    const damage=attacks||results.some(result=>result.damage!==undefined)
      ?Math.max(...results.map(result=>result.damage??0)):undefined;
    const minDamage=damage===undefined?undefined:Math.min(...results.map(result=>result.damage??0));
    const hitOdds=attacks?groups.filter(group=>group.some(result=>result.hit!==undefined))
      .map(group=>odds(group,result=>result.hit)):[];
    const chance=hitOdds.length&&hitOdds.every(odds=>odds===hitOdds[0])?hitOdds[0]:undefined;
    const healing=Math.max(...results.map(result=>result.healing));
    const energy=seat===undefined?0:Math.max(0,...results.map(({actor})=>actor.floating-before.floating));
    const push=Math.max(...results.map(result=>result.push));
    const destinations=[...new Set(results.flatMap(({destination})=>destination===null?[]:[destination]))];
    const pushMoves=destinations.map(to=>({from:before.slot,to,possible:results.some(result=>result.destination!==to)}));
    for (const result of results) {
      for (const move of result.possiblePushes) {
        if (move.from===before.slot&&!pushMoves.some(entry=>entry.to===move.to)) pushMoves.push(move);
      }
    }
    const defeated=results.every(result=>result.defeated);
    const mayDefeat=!defeated&&results.some(result=>result.defeated);
    const defeatChance=mayDefeat?oneChance(oddsByCost(result=>result.defeated)):undefined;
    const transformed=results.find(result=>result.transformed)?.transformed;
    const transformChance=transformed?oneChance(oddsByCost(result=>result.transformed===transformed)):undefined;
    const sources={};
    for (const {forecast} of outcomes) {
      for (const [effect,names] of forecast.sources.get(id)??[]) {
        sources[effect]=[...new Set([...(sources[effect]??[]),...names])];
      }
    }
    if (damage!==undefined||healing||energy||tokens.length||gainOptions||defeated||mayDefeat||transformed||push||pushMoves.length) {
      changes.push({id,name,damage,minDamage,chance,healing,tokens,defeated,mayDefeat,target,transformed,push,
        ...(Object.keys(sources).length?{sources}:{}),
        ...(defeatChance===undefined?{}:{defeatChance}),...(transformChance===undefined||transformChance===1?{}:{transformChance}),
        ...(pushMoves.length?{pushMoves}:{}),...(gainOptions?{gainOptions}:{}),...(energy?{energy}:{})});
    }
  }
  for (const foe of [...state.combat.enemies,state.combat.location]) {
    compare('target:'+foe.id,foeName(state,foe),foe,foe.hp,foe.id===command.target,simulated=>{
      const actor=foe.id==='location'?simulated.combat.location:simulated.combat.enemies.find(enemy=>enemy.id===foe.id);
      return {actor,damageTarget:actor};
    });
  }
  state.party.forEach((hero,index)=>compare('hero:'+index,heroes[hero.id].name,state.combat.heroes[index],hero.hp,false,
    simulated=>({actor:simulated.combat.heroes[index],damageTarget:simulated.party[index]}),index));
  changes.sort((a,b)=>Number(b.target)-Number(a.target));
  const {forecast,simulated}=outcomes[0];
  const prompt=forecast.previewPrompt??simulated.combat.prompt;
  const signature=effectChoiceSignature(prompt);
  const preselectable=signature&&!pendingPushSteps(prompt).length&&outcomes.every(outcome=>!outcome.forecast.followUp&&
    effectChoiceSignature(outcome.forecast.previewPrompt??outcome.simulated.combat?.prompt)===signature)?signature:null;
  const exactX=command.x!==undefined&&cards[entry?.id]?.cost==='X';
  const followUp=maxX?`Spend 0–${maxX} Energy`:forecast.followUp??
    (exactX?forecastRepeatChoice(prompt):undefined)??forecast.previewPrompt?.label??enemyPromptLabel(simulated);
  const options=!maxX&&!forecast.followUp&&prompt?.choices.length<=3&&
    prompt.choices.every(([,step,...rest])=>!rest.length&&['gain','heal','add-energy','draw'].includes(step?.[0]))
    ?prompt.choices.map(([label])=>label):undefined;
  const triggers=[...new Map(outcomes.flatMap(({forecast})=>[...forecast.triggers])).values()];
  return {changes,targetGroups:prompt?.targetGroups,targetOptions:prompt?.targetOptions,check:outcomes.some(({forecast})=>forecast.extreme?forecast.checkIndex:forecast.icons.length),followUp,...(maxX?{maxX}:{}),
    source:forecast.source??prompt?.source,activations:forecast.activations,triggers,preselectable,...(options?{options}:{})};
}

export function canAutoReady(state,seat) {
  if (!canReady(state,seat,{type:'end'})) return false;
  const battle=state.combat, actor=battle.heroes[seat];
  if (!actor?.hand) return false;
  return !actor.hand.some(entry=>!playability(state,seat,entry))&&
    !actor.played.some(entry=>entry.ready&&!entry.done&&abilitiesOnActivate[entry.id])&&
    !actor.energy.some(source=>canDowngradeHeroicEnergy(source)||relics[source.id]?.loss||
      source.ready&&relics[source.id]?.activate)&&
    !heroSlots(state.party.length).some((_,slot)=>canMoveHero(state,seat,slot))&&
    !(actor.tokens.move>0&&state.node.location==='MAL2'&&battle.location.hp>0);
}

export function canReady(state, seat, command) {
  switch (command.type) {
    case 'end': return heroTurnOpen(state)&&!state.combat.autoEnergyPending&&!state.combat.prompt&&!state.combat.pendingEase?.some(item=>item.hero===seat);
    case 'claim': return state.phase==='rewards'&&!state.reward.locked&&state.reward.picks[seat].every(pick=>pick!==null);
    case 'continue': return state.phase==='rewards'&&state.reward.locked&&!state.reward.tasks[seat].length;
    case 'confirm-formation': return state.phase==='formation';
    case 'travel': return state.phase==='map'&&state.revealedNodes?.includes(command.id)&&!state.history?.includes(command.id)&&
      availableNodes(state).some(node=>node.id===command.id);
    default: return false;
  }
}

export function unchangedRewardVotes(ready,previous,next) {
  return ready.filter(index=>previous.reward.picks[index].every((pick,slot)=>next.reward.picks[index][slot]===pick));
}

export const isProceed = command => ['end','claim','continue','confirm-formation','travel'].includes(command.type);
export function readinessVote(votes, command, seat) {
  const travel=command.type==='travel'?command.id:null;
  const ready=votes.travel===travel?votes.ready:[];
  return {travel,ready:ready.includes(seat)?ready.filter(index=>index!==seat):[...ready,seat]};
}

export function copyGameplay(game) {
  if(!game.concurrentChoices)return structuredClone(game);
  const {log,logCardAt,logArtAt,visualEvents,lastCombatMotion,stats,...active}=game;
  const fights=stats?.detail?.fights;
  const recent=fights?.length?{...stats,detail:{...stats.detail,fights:[fights.at(-1)]}}:stats;
  const next=structuredClone({...active,stats:recent});
  if(fights?.length>1)next.stats.detail.fights.unshift(...fights.slice(0,-1));
  if(log)next.log=log.slice();
  if(logCardAt)next.logCardAt={...logCardAt};
  if(logArtAt)next.logArtAt={...logArtAt};
  if(visualEvents)next.visualEvents=visualEvents.slice();
  if(lastCombatMotion)next.lastCombatMotion=lastCombatMotion;
  return next;
}

export function dispatch(previous, command, {allowDebug=developerTools,elapsedMs,payment,phaseCheckpoint,autoActivateEnergy}={}) {
  if (command.type==='debug'&&command.action==='previous-phase') {
    require(allowDebug,'Debug commands require developer access.');
    require(phaseCheckpoint,'There is no previous phase to restore.');
    const restored=structuredClone(phaseCheckpoint);
    restored.shortIntentionDeck=previous.shortIntentionDeck===true;
    restoreBattleState(restored);
    restored.revision=previous.revision+1;
    if (previous.replay) beginReplayEvidence(restored,phaseCheckpoint.revision);
    restored.elapsedMs=elapsedMs??previous.elapsedMs;
    trackPhaseTiming(previous,restored);
    if (restored.stats?.detail) restored.stats.detail.assisted=true;
    return restored;
  }
  if (command.type==='cancel-card') {
    require(previous.phase==='combat'&&previous.combat.prompt?.cancelable&&previous.cardCheckpoint,'No unfinished card action to cancel.');
    const restored=structuredClone(previous.cardCheckpoint);
    restoreBattleState(restored);
    // Discard the canceled action's events without rewinding the combat animation clock.
    restored.combat.motionSerial=previous.combat.motionSerial;
    restored.revision=previous.revision+1;
    if (previous.replay) beginReplayEvidence(restored,previous.cardCheckpoint.revision);
    restored.elapsedMs=elapsedMs??previous.elapsedMs;
    trackPhaseTiming(previous,restored);
    return restored;
  }
  const gameplay = withoutReplay(previous);
  const state = copyGameplay(gameplay);
  if (previous.replay) beginReplayEvidence(state);
  if (autoActivateEnergy) autoEnergyPreferences.set(state,autoActivateEnergy);
  if (!state.combat?.prompt?.cancelable) delete state.cardCheckpoint;
  if (elapsedMs!==undefined) state.elapsedMs=elapsedMs;
  restoreBattleState(state);
  for(const hero of state.party) hero.modifiers??=[];
  const { phase } = state;
  if (command.type==='debug') {
    require(allowDebug,'Debug commands require developer access.');
    if (state.stats?.detail) state.stats.detail.assisted=true;
    dispatchDebug(state,command,{
      cardInstance,energySource,moveHero:(run,index,rank)=>moveHero(run,index,heroSlots(run.party.length).indexOf(rank)),
      draw,pump:effects.pump,makeEnemy:enemyRules.makeEnemy,
      advancePhase,jumpToEncounter,completeCombat,finishDebugRun,killEnemies,rerollRewards,
      syncIntentionDeck
    });
  } else if (command.type === 'campfire') {
    require(['rewards', 'map', 'formation'].includes(phase) && !state.campfire, 'The campfire is unavailable.');
    require(campfireNeedsHealing(state), 'All heroes are at full HP.');
    restAtCampfire(state);
  } else if (phase === 'rewards') {
    const reward = state.reward;
    if (command.type === 'pick') {
      const { hero, row, col } = command;
      require(!reward.locked && choice(state.party, hero) && choice(reward.rows, row) && choice(reward.rows[row], col), 'Choose a reward pair.');
      const chosen=reward.picks[hero];
      const slots=chosen.map((_,index)=>index).filter(index=>index%2===row);
      const selected=slots.find(index=>chosen[index]===col);
      const slot=selected??slots.find(index=>chosen[index]===null)??slots[0];
      const pair=reward.rows[row][col];
      const formerOwner=reward.picks.findIndex((picks,index)=>index!==hero&&picks.some((pick,i)=>i%2===row&&pick===col));
      if (formerOwner>=0) {
        const picks=reward.picks[formerOwner];
        picks[picks.findIndex((pick,i)=>i%2===row&&pick===col)]=null;
      }
      const action=selected!==undefined?'deselected':formerOwner>=0?'took':chosen[slot]===null?'selected':'changed their pick to';
      const from=formerOwner>=0?' from '+heroes[state.party[formerOwner].id].name:'';
      chosen[slot]=selected===undefined?col:null;
      delete reward.manualAdvance;
      note(state,`${heroes[state.party[hero].id].name} ${action} ${describeCard(pair.card).name} · ${pair.virtue}${from}.`);
    } else if (command.type === 'claim') {
      claimRewards(state);
    } else if (command.type === 'reveal-add') {
      const { hero, task } = command;
      require(reward.locked && choice(state.party, hero) && reward.tasks[hero][task] === 'Add', 'Choose an Add reward.');
      reward.add ??= Array.from({ length: 6 }, () => drawMain(state)).filter(Boolean);
      openAddStats(state);
      note(state,`${heroes[state.party[hero].id].name} revealed cards for Add.`);
    } else if (command.type === 'resolve-reward') resolveReward(state, command);
    else if (command.type === 'continue') {
      require(reward.locked && reward.tasks.every(tasks => !tasks.length), 'Resolve every Virtue to continue.');
      closeRewards(state,state.depth===-1);
    } else require(false, 'That action is unavailable during Rewards.');
  } else if (phase === 'formation') {
    if (command.type==='formation-move') {
      const {hero:index,slot=command.rank} = command;
      require(choice(state.party,index)&&choice(heroSlots(state.party.length),slot),'Choose a hero and a starting rank.');
      moveHero(state,index,slot);
    } else if (command.type==='confirm-formation') confirmFormation(state);
    else require(false, 'Choose or confirm the starting ranks.');
  } else if (phase === 'map' && command.type === 'reveal-map') revealReachable(state);
  else if (phase === 'map' && command.type === 'travel') startCombat(state, command.id);
  else if (phase === 'combat') {
    if(command.type==='choose-effect') {
      const prompt = state.combat.prompt;
      const selection=command.options??command.option;
      const chosen=Array.isArray(selection)?selection:[selection];
      const labels=chosen.map(index=>prompt?.choices[index]?.[0]).filter(Boolean);
      if (labels.length) withCardLog(state,prompt.context,state.combat.contexts[prompt.context],
        ()=>note(state,`${prompt.label} · Chose ${labels.join(', ')}.`));
      if (prompt?.partyEnergyLoss) effects.choosePartyEnergyLoss(state,command.hero,selection);
      else effects.choose(state,selection);
    }
    else {
      require(!state.combat.prompt,'Resolve the current card choice first.');
      require(heroTurnOpen(state),'Wait for the next Hero Turn to start.');
      if (['play','activate','enhancement','lose-relic'].includes(command.type)) {
        state.cardCheckpoint=copyGameplay(gameplay);
        if (payment) refundCardPayment(state.cardCheckpoint,payment);
      }
      runCombatAction(state,command,payment);
      effects.pump(state);
    }
  } else require(false, 'That action is unavailable here.');
  if (state.phase==='combat'&&state.combat.autoEnergyPending&&!state.combat.prompt&&!state.combat.queue.length) openHeroTurn(state);
  if (state.phase!=='combat'||!state.combat.prompt) delete state.cardCheckpoint;
  else if (state.cardCheckpoint) state.combat.prompt.cancelable=true;
  state.revision++;
  trackPhaseTiming(previous,state);
  return state;
}
