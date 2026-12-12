import { rewardArtWindow } from './public/scene-art.js';
import { castRouteBallot, drawRoute, routeBallots, routeVoters, tallyRouteBallots } from './public/route-vote.js';
import { multiplayerName, playerNameLimit } from './public/player-name.js';
import { createPcHistorySync } from './pc-history-sync.mjs';
import {openRoomStore} from './room-store.mjs';
import { gzipSync } from 'node:zlib';
import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { partyEnergyLossPrompt } from './public/effect-runtime.js';
import { createRun, difficultyModifierIds, copyGameplay, dispatch, curseCardsRemaining, restoreBattleState, canReady, isProceed, readinessVote, unchangedRewardVotes, rewardReadySeats, forecastCard, pendingPushForecast, planEndTurn, tidecallerEaseChoice, heroTurnOpen, supply, effectChoiceSignature as promptSignature, enemyPromptLabel, reserveCardPayment, refundCardPayment, matchEffectChoice, resolvingCards } from './public/engine.js';
import { encounters, encounterName, heroes } from './public/content.js';
import { backfillRedDraws } from './public/red-draw-history.js';
import { historyDetail, isRunDevice, keepRunHistory, summarizeRun } from './public/run-history.js';
import { parseSeed, runId } from './public/seed.js';
import { recordDecision, startReplay } from './public/run-replay.js';
import { abilityArt, effectSource, energyArt } from './public/visual-events.js';
import { patchNotes } from './public/patch-notes.js';
import { adventureActNumber, heroRunAspects } from './public/run-stats.js';
import { eraseOfflineRecap, erasedOfflineRecaps, offlineHistory, offlineHistoryAccounts, offlineHistoryId, removeOfflineRecap, storeOfflineRecap, validOfflineRecap } from './history-sync.mjs';
import { onlineProtocol } from './public/online-protocol.js';

const cookieName = 'myria_session';
const guestCookie = 'myria_guest';
const sessionLife = 30 * 24 * 60 * 60 * 1000;
const terminal = new Set(['victory','defeat']);
const runOutcome = run => run?.abandoned ? 'abandoned' : terminal.has(run?.phase)?run.phase:null;
const globalActions = new Set(['reveal-map','campfire']);
const easeType='tidecaller-ease';
const autoEnergyEnabled=player=>(player?.autoActivateEnergy??player?.autoActivateRelics)===true;
const seatActions = new Set(['pick','reveal-add','resolve-reward','formation-move','play','move','activate','activate-energy','enhancement','downgrade','lose-relic','hallway',easeType]);
const combatActions = new Set(['play','move','activate','activate-energy','enhancement','downgrade','lose-relic','hallway','end',easeType]);
const gameActions = new Set([...seatActions,...globalActions,'end','claim','continue','confirm-formation','travel']);
const actionNames = {
  move:'Move',hallway:'Spend Move',end:'Ready for Enemy Turn',claim:'Claim Rewards',continue:'Leave Rewards',
  'formation-move':'Choose starting rank','confirm-formation':'Confirm ranks','activate-energy':'Activate Energy',
  'reveal-map':'Reveal Map',campfire:'Use Campfire',travel:'Travel'
};
const energyIndexActions = new Set(['activate','downgrade','lose-relic']);
const promptActions = new Set(['choose-effect','cancel-card']);
const sameCombat = (state,context) => state?.phase==='combat'&&context?.startedAt===state.startedAt&&
  context?.node===state.node.id&&context?.round===state.combat.round;
const actionStage = state => ({startedAt:state.startedAt,phase:state.phase,depth:state.depth,
  node:state.node?.id??null,round:state.combat?.round??null,locked:state.reward?.locked??null});
const sameStage = (state,stage) => Boolean(state&&stage&&Object.entries(actionStage(state)).every(([key,value])=>stage[key]===value));
const rewardPair = (state,input) => Number.isInteger(input.row)&&Number.isInteger(input.col)?
  state.reward?.rows?.[input.row]?.[input.col]:null;
const pairSignature = pair => pair?[pair.card.id,pair.card.hit,pair.virtue].join('/'):'';
function actionFace(state,seat,input) {
  const actor=state.combat?.heroes[seat];
  const pair=input.type==='pick'?rewardPair(state,input):null;
  const entry=input.type==='play'?actor?.hand.find(card=>card.key===input.key):
    input.type==='enhancement'?actor?.played.find(card=>card.key===input.key):null;
  const source=energyIndexActions.has(input.type)?(Object.hasOwn(input,'sourceKey')?
    actor?.energy.find(energy=>energy.key===input.sourceKey):actor?.energy[input.index]):null;
  const art=entry?abilityArt(entry.id):source?energyArt(source.id,source.upgraded):pair?abilityArt(pair.card.id):
    input.type===easeType?{...energyArt('tidecaller'),name:heroes.tidecaller.energyName}:null;
  const virtue=state.reward?.tasks[seat]?.[input.task];
  const destination=input.type==='travel'?state.route.flat().find(node=>node.id===input.id&&state.revealedNodes.includes(node.id)):null;
  const name=source?({
    activate:input.energyOnly===true?'Activate for Energy':'Activate',downgrade:'Downgrade','lose-relic':'Lose'
  }[input.type]+' '+art.name):pair?art.name+' · '+pair.virtue:art?.name??(
    input.type==='resolve-reward'?virtue:input.type==='reveal-add'?'Reveal Add':
    destination&&encounters[destination.encounter]? 'Travel to '+encounterName(destination):null
  )??actionNames[input.type]??'Card action';
  return {seat,name,image:art?.image??null};
}
const plannedTypes=new Set(['play','activate','activate-energy','enhancement','lose-relic','downgrade']);
function ownedCommand(state,seat,input) {
  if (!energyIndexActions.has(input.type)||!Object.hasOwn(input,'sourceKey')) return {...input,hero:seat};
  const index=state.combat?.heroes[seat].energy.findIndex(source=>source.key===input.sourceKey);
  check(index>=0,409,'That Energy card is no longer in play.');
  return {...input,hero:seat,index};
}
function planningState(state) {
  if (!state.combat?.prompt) return state;
  return {...state,cardCheckpoint:null,combat:{...state.combat,prompt:null,queue:[],contexts:{}}};
}
function simulateAction(state,seat,input,answers=[],payment,matched) {
  let next=dispatch(planningState(state),ownedCommand(state,seat,input),{payment});
  for (const answer of answers) {
    const prompt=next.combat?.prompt;
    const chosen=matchEffectChoice(prompt,answer);
    check(chosen&&next.combat.contexts[prompt.context]?.hero===seat,409,'The chosen option for this card is no longer available.');
    next=dispatch(next,chosen);
    matched?.push(chosen);
  }
  return next;
}
function selectionIsAvailable(room,seat,plan) {
  const state=room.run;
  if (!heroTurnOpen(state)||!sameStage(state,plan.stage)||room.ready.includes(seat)) return false;
  try {
    if (plan.input.type==='end') {
      const current=planEndTurn(state,seat,plan.choices);
      return current.heroic===plan.heroic&&promptSignature(current.prompt)===promptSignature(plan.prompt);
    }
    const simulated=simulateAction(state,seat,plan.input,plan.answers);
    const prompt=simulated.combat?.prompt;
    return Boolean(prompt&&simulated.combat.contexts[prompt.context]?.hero===seat&&
      promptSignature(prompt)===promptSignature(plan.prompt)&&
      ['effectCount','handCount','handLimit'].every(key=>prompt[key]===plan.prompt[key]));
  } catch {
    return false;
  }
}

function discardUnavailableSelections(room,previous=room.selectionPlans) {
  for (const [owner,plan] of Object.entries(previous??{})) {
    if (room.selectionPlans?.[owner]?.id===plan.id&&!selectionIsAvailable(room,Number(owner),plan)) {
      delete room.selectionPlans[owner];
    }
  }
}

const forecastActions=new Set(['play','enhancement','activate','lose-relic',easeType]);
function stackCardForecast(state,seat,input,answers=[],payment) {
  if (state?.phase!=='combat'||!forecastActions.has(input.type)) return null;
  const target=input.target?'target:'+input.target:null;
  try {
    const {changes,followUp}=forecastCard(planningState(state),ownedCommand(state,seat,input),answers,payment,answers.length>0);
    return {target,changes,followUp:Boolean(followUp)};
  } catch {
    return target?{target,changes:[],unavailable:true}:null;
  }
}
function boardState(state) {
  const battle=state.combat;
  return JSON.stringify([state.phase,state.depth,battle?.round,state.party.map(hero=>[hero.hp,hero.rank]),
    battle?.enemies,battle?.location,battle?.heroes.map(actor=>actor.tokens)]);
}
function isIndependent(state,next,seat) {
  return !next.combat?.prompt&&boardState(state)===boardState(next)&&
    JSON.stringify([state.main,state.mainDiscard,state.relicDeck,state.party,state.combat?.heroes.filter((_,i)=>i!==seat)])===
    JSON.stringify([next.main,next.mainDiscard,next.relicDeck,next.party,next.combat?.heroes.filter((_,i)=>i!==seat)]);
}
function resolvingAction(room,includePrivate=false) {
  const battle=room.run?.combat;
  const prompt=battle?.prompt;
  if (!prompt||!includePrivate&&room.resolvingAction===false) return null;
  const context=battle.contexts[prompt.context];
  const origin=room.resolvingAction;
  const art=context?.card?abilityArt(context.card):context?.relic?energyArt(context.relic):
    context?.heroic?energyArt(context.heroic,battle.heroes[context.hero]?.energy.find(source=>source.id===context.heroic)?.upgraded):null;
  const name=prompt.source??effectSource(context)??origin?.name??'Combat effect';
  const forecast=pendingPushForecast(room.run)??((origin?.image===art?.image||origin?.name===name)?origin?.forecast:null);
  const chooser=prompt.partyEnergyLoss?prompt.partyEnergyLoss.indexOf(null):context?.hero??null;
  return {seat:origin?.seat??chooser,chooser,name,
    label:enemyPromptLabel(room.run),image:art?.image??origin?.image??null,
    ...(forecast?{forecast}:{}),
    ...(origin&&origin.name!==name?{origin:origin.name}:{})};
}
export const digest = value => createHash('sha256').update(value).digest('hex');
const easeQueued = (room,key) => room.actionQueue?.some(job=>job.input.type===easeType&&job.input.key===key);
function currentSelection(room,seat) {
  if (!heroTurnOpen(room.run)) return null;
  if (room.selectionPlans?.[seat]) return room.selectionPlans[seat];
  const pending=room.run?.combat?.pendingEase?.find(item=>item.hero===seat&&!easeQueued(room,item.key));
  if (!pending) return null;
  const {key,context,targets}=tidecallerEaseChoice(room.run,seat,pending.key);
  if (targets.length<2) return null;
  return {id:`ease:${key}:${digest(JSON.stringify(targets)).slice(0,12)}`,stage:actionStage(room.run),context,
    input:{type:easeType,key},prompt:{context:'ease',label:'Choose an enemy',source:heroes.tidecaller.energyName,choices:targets}};
}

function queueAutomaticEase(room) {
  const state=room.run;
  if (!heroTurnOpen(state)||!state.combat.pendingEase?.length) return;
  state.combat.pendingEase=state.combat.pendingEase.filter(({key,hero})=>{
    if (easeQueued(room,key)) return true;
    const {targets}=tidecallerEaseChoice(state,hero,key);
    if (targets.length&&room.ready.includes(hero)) {
      room.ready=room.ready.filter(seat=>seat!==hero);
      delete room.readyChoices?.[hero];
    }
    if (targets.length===1) {
      const input={type:easeType,key,target:targets[0][1][2]};
      (room.actionQueue??=[]).push({seat:hero,input,face:actionFace(state,hero,input),context:actionStage(state)});
    }
    return targets.length>0;
  });
}
const secret = () => randomBytes(24).toString('base64url');
const fail = (status,message) => { throw Object.assign(new Error(message),{status}); };
const check = (condition,status,message) => { if (!condition) fail(status,message); };
function presenceScope(room) {
  if (room.seats.length<2) return null;
  if (!room.run) return 'lobby';
  const {phase,depth,reward}=room.run;
  return `${phase}:${depth}:${reward?.locked??false}`;
}
function hoverScope(room,kind,target) {
  if (room.seats.length<2 || typeof target!=='string') return null;
  if (!room.run&&kind==='board'&&target==='lobby') return presenceScope(room);
  if (!room.run) return (kind==='hero'||kind==='mentor'&&room.seats.length===2)&&Object.hasOwn(heroes,target)?'lobby':null;
  const {phase,depth,reward}=room.run;
  if (kind==='board') return (target==='map'||target===phase&&['combat','formation','rewards'].includes(target)||
    target==='hand'&&phase==='combat')?presenceScope(room):null;
  if (phase!=='rewards') return null;
  const pair=/^([01]),([0-5]),(ability|virtue)$/.exec(target);
  if (kind==='reward'&&!reward.locked&&pair) {
    const entry=reward.rows[pair[1]][pair[2]];
    return `${depth}:${entry.card.id}:${entry.virtue}`;
  }
  if (kind==='add'&&reward.locked&&/^[0-5]$/.test(target)&&reward.add?.[target]) {
    return `${depth}:${reward.add[target].id}`;
  }
  return null;
}
export function readRoomHovers(room,readHover,now=Date.now()) {
  const phase=presenceScope(room);
  if (!phase) return [];
  return room.seats.flatMap((player,seat)=>{
    const entry=readHover(player.user);
    if (entry?.phase!==phase||entry.expires<=now) return [];
    const hover=hoverScope(room,entry.kind,entry.target)===entry.scope&&entry.scope;
    const hero=room.run?.party[seat]?.id??entry.hero??player.id;
    return hover||entry.pointer?[{seat,kind:hover?entry.kind:null,target:hover?entry.target:null,
      pointer:entry.pointer,offset:hover?entry.offset:null,hero:hero??null}]:[];
  });
}

export function roomHoverEntry(room,{target,kind,pointer=null,offset=null,hero=null},now=Date.now()) {
  if (target===null&&pointer===null) return null;
  const phase=presenceScope(room);
  const scope=hoverScope(room,kind,target);
  check(phase&&(target===null||scope),400,'Choose a visible hero or reward to preview.');
  const point=value=>value===null||Array.isArray(value)&&value.length===2&&
    value.every(coordinate=>Number.isInteger(coordinate)&&coordinate>=0&&coordinate<=1000);
  check(point(pointer)&&point(offset),400,'Invalid cursor position.');
  check(hero===null||typeof hero==='string'&&Object.hasOwn(heroes,hero),400,'Choose an available hero.');
  return {kind,target,pointer,offset,hero,phase,scope,expires:now+5500};
}

const accountName = value => typeof value==='string' ? value.trim().toLowerCase() : '';
const validUsername = value => /^[a-z0-9][a-z0-9_-]{2,23}$/.test(value);
const validHistoryAccount = value => typeof value==='string'&&/^(?:studio:\d+|player:[a-z0-9][a-z0-9_-]{2,23})$/.test(value);
const historyUser = account => account.replace(/^player:/,'');
const validPassword = (value,minimum=4) => typeof value==='string'&&value.length>=minimum&&value.length<=128;
const obj = value => value && typeof value==='object' && !Array.isArray(value);

export async function readOnlineBody(request,limit=16384) {
  check(request.headers['content-type']?.split(';')[0]==='application/json',415,'Use JSON for this request.');
  const chunks=[];
  let size=0;
  for await (const chunk of request) {
    const bytes=Buffer.from(chunk);
    size+=bytes.length;
    check(size<=limit,413,'That request is too large.');
    chunks.push(bytes);
  }
  let parsed;
  try { parsed=JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { fail(400,'Invalid request.'); }
  check(obj(parsed),400,'Invalid request.');
  return parsed;
}

// Keep text only until the current decision has been recorded. Replays
// own their notes. Recaps need just reward lines, not the adventure log.
function finishNotes(run){
  if(!run)return;
  if(run.log?.length){
    run.lastAnnouncement=run.log[0];
    const rewards=run.log.filter(line=>/ claimed .+ and | resolved /.test(line)).reverse();
    if(rewards.length)run.rewardSummary=[...(run.rewardSummary??[]),...rewards];
  }
  run.log=[];
  delete run.logCardAt;
  delete run.logArtAt;
  if(typeof run.cardCheckpoint==="object"&&run.cardCheckpoint)finishNotes(run.cardCheckpoint);
}

function commonProjection(run,developer) {
  if (!run) return null;
  const {replay,...gameplay}=run;
  // The detailed run history is private and grows with each fight. Project
  // it only for the final recap, instead of cloning and discarding it per seat.
  if(gameplay.stats?.detail){
    gameplay.stats={...gameplay.stats};
    delete gameplay.stats.detail;
  }
  // Project read-only history by reference. Only clone branches changed by
  // restoreBattleState, sorting or seat filtering. Map reveal can log a note.
  const view=gameplay;
  if(run.phase==='map'){
    view.log=run.log.slice();
    if(run.logCardAt)view.logCardAt={...run.logCardAt};
    if(run.logArtAt)view.logArtAt={...run.logArtAt};
    if(run.visualEvents)view.visualEvents=run.visualEvents.slice();
  }
  view.party=run.party.map(hero=>({...hero}));
  view.main=run.main.slice();
  view.relicDeck=run.relicDeck.slice();
  if(run.combat){
    const {motionEvents,...battle}=run.combat;
    view.combat=structuredClone(battle);
    if(motionEvents)view.combat.motionEvents=motionEvents;
    view.cardCheckpoint=Boolean(run.cardCheckpoint);
  }
  restoreBattleState(view);
  if (!terminal.has(run.phase)) delete view.seed;
  const activeTurn=heroTurnOpen(run);
  view.heroAspects=run.party.map((_,index)=>heroRunAspects(run,index,activeTurn?supply(run.combat.heroes[index]):null));
  if (run.stats?.detail?.phaseTiming) view.phaseTiming=structuredClone(run.stats.detail.phaseTiming);

  delete view.random;
  view.curseCount=curseCardsRemaining(run);
  if (run.phase==='rewards'&&!run.reward.locked) view.rewardArt=rewardArtWindow(run);
  if (!developer) {
    view.main.sort((a,b)=>a.id.localeCompare(b.id)||a.hit-b.hit);
    view.relicDeck.sort();
  }
  delete view.virtueDeck;
  const revealed=new Set([...(view.revealedNodes??[]),...run.history,run.node?.id]);
  view.route=view.route.map(row=>row.map(node=>{
    if (revealed.has(node.id)||developer) return node;
    const {region,boss,final}=encounters[node.encounter];
    return {id:node.id,depth:node.depth,lane:node.lane,region,boss,final};
  }));
  // Older rooms may still contain historical text. Never publish it.
  finishNotes(view);
  if(!terminal.has(run.phase))delete view.rewardSummary;
  return view;
}

// Only the synchronous broadcast shares this base. Seat filtering, hands,
// queue choices and private art always operate on separate objects.
function project(run,seat,developer,plan,queue,batch) {
  if(!run)return null;
  const shared=batch?(batch.base??=commonProjection(run,developer)):commonProjection(run,developer);
  const view={...shared,party:shared.party.map(hero=>({...hero}))};
  if (run.stats?.detail&&terminal.has(run.phase))view.stats={...shared.stats,detail:historyDetail(run,seat)};
  if(shared.combat){
    view.combat={...shared.combat,heroes:shared.combat.heroes.map((hero,index)=>({
      ...hero,energy:hero.energy.map(source=>({...source})),
      ...(index===seat?{played:hero.played.map(entry=>({...entry})),
        ...(hero.draw?{draw:hero.draw.slice()}:{}),...(hero.energyDeck?{energyDeck:hero.energyDeck.slice()}:{})}:{})
    }))};
  }
  view.party.forEach((hero,index)=>{
    if (index!==seat&&!developer) { hero.deck=[]; hero.energy=[]; hero.heroic=[]; }
  });
  // Public hit checks expose the revealed card, while private draws only publish their count.
  const own=heroes[run.party[seat].id].name;
  view.visualEvents=view.visualEvents?.map(event=>{
    const privateArt=/(?: drew | returned .* to hand| put .* (?:on top|into their deck))/.test(event.label);
    return privateArt&&!event.label.startsWith(own+' ') ? {...event,art:[]} : event;
  });
  const visibleMotion=events=>events?.map(event=>event.privateSeat!=null&&event.privateSeat!==seat
    ?{...event,art:[],to:event.to?.split(':').slice(0,2).join(':')??null}:event);
  if (view.lastCombatMotion) view.lastCombatMotion=visibleMotion(view.lastCombatMotion);
  if (view.combat) {
    const battle=view.combat;
    battle.motionEvents=visibleMotion(battle.motionEvents);
    delete battle.heldCardPayments;
    battle.heroes.forEach((hero,index)=>{
      for (const source of hero.energy) delete source.pendingPayment;
      if (index!==seat&&!developer) for (const zone of ['hand','draw','discard','loss','energyDeck']) delete hero[zone];
      if (index===seat && hero.draw && !developer) hero.draw.sort((a,b)=>a.id.localeCompare(b.id)||a.key-b.key);
      if (index===seat && hero.energyDeck && !developer) hero.energyDeck.sort((a,b)=>String(a?.id??a).localeCompare(String(b?.id??b)));
    });
    battle.playingAbilities=resolvingCards(battle);
    if (battle.prompt?.partyEnergyLoss) {
      const pending=battle.prompt;
      battle.prompt=partyEnergyLossPrompt(battle,seat);
      if (battle.prompt) battle.contexts[pending.context]={...battle.contexts[pending.context],hero:seat};
      else {
        battle.waitingFor=pending.partyEnergyLoss.indexOf(null);
        battle.waitingSource=pending.source;
      }
    }
    const promptOwner=battle.contexts[battle.prompt?.context]?.hero;
    if (battle.prompt && promptOwner!==seat) {
      battle.waitingFor=promptOwner;
      battle.waitingSource=battle.prompt.source;
      battle.prompt=null;
    }
    const turning=new Set((queue??[]).filter(job=>job.seat===seat&&job.input.type==='enhancement').map(job=>job.input.key));
    if (plan?.input.type==='enhancement'&&sameStage(run,plan.stage)) turning.add(plan.input.key);
    for (const entry of battle.heroes[seat].played) if (turning.has(entry.key)) {
      entry.ready=false;
      entry.activating=true;
    }
    const context=battle.prompt?.context;
    battle.contexts=context?{[context]:battle.contexts[context]}:{};
    delete battle.queue;
    view.cardCheckpoint=Boolean(view.cardCheckpoint&&battle.prompt);
    if (plan&&!battle.prompt&&sameStage(run,plan.stage)) {
      battle.prompt=structuredClone(plan.prompt);
      battle.contexts={[plan.prompt.context]:structuredClone(plan.context)};
      battle.planId=plan.id;
      delete battle.waitingFor;
      delete battle.waitingSource;
      view.cardCheckpoint=true;
    }
  }
  return view;
}

function teammateViews(run,seat,queue) {
  if (!run) return [];
  return run.party.map((hero,index)=>{
    if (index===seat) return null;
    const actor=run.combat?.heroes[index];
    if (actor) return {
      hand:actor.hand.filter(entry=>!queue?.some(job=>job.seat===index&&job.input.type==='play'&&job.input.key===entry.key)).map(({id,key})=>({id,key})),
      piles:Object.fromEntries(['draw','energyDeck','discard','loss'].map(pile=>[pile,actor[pile].length+(pile==='loss'?(actor.energyLoss?.length??0):0)]))
    };
    return {deck:hero.deck.map(({id})=>({id})),energy:hero.energy,heroic:hero.heroic};
  });
}

export const playerCookieName=cookieName;
export const guestCookieName=guestCookie;
export const requestCookie=(request,name)=>request.headers.cookie?.split(/;\s*/)
  .find(field=>field.startsWith(name+'='))?.slice(name.length+1);

const connectionTimeout=30000;
const activeRooms=new Map();
let lastConnectionSweep=0;

export function roomConnections(id,users,viewer,now=Date.now()) {
  if (now-lastConnectionSweep>connectionTimeout) {
    for (const [key,room] of activeRooms) {
      if (now-room.latest>connectionTimeout*4) activeRooms.delete(key);
    }
    lastConnectionSweep=now;
  }
  if (!activeRooms.has(id)) activeRooms.set(id,{started:now,latest:now,seen:new Map()});
  const room=activeRooms.get(id);
  room.latest=now;
  room.seen.set(viewer,now);
  return users.map(user=>now-(room.seen.get(user)??room.started)<connectionTimeout);
}

export function createOnlineService({directory,origin,allowsOrigin,developers='',developerPassword,creators='',storage,websiteLoginKey,localHostRequest=()=>false}) {
  const local=storage?null:openRoomStore(directory);
  const data=storage?.data??local.data;
  const developerNames=new Set(developers.split(',').map(accountName).filter(Boolean));
  const creatorNames=new Set(creators.split(',').map(accountName).filter(Boolean));
  data.attempts??={};
  data.hostLobbies??={};
  data.guestSessions??={};
  function limit(key,count,window) {
    const now=Date.now();
    for (const [name,entry] of Object.entries(data.attempts)) if (entry.until<=now) delete data.attempts[name];
    const entry=data.attempts[key]??{count:0,until:now+window};
    check(entry.count<count,429,'Too many attempts. Try again shortly.');
    entry.count++;
    data.attempts[key]=entry;
    commit();
  }
  function commit(rooms=[],metadata=rooms.length===0) {
    if (storage) return storage.commit();
    local.commit(rooms,metadata);
  }
  if (developerPassword) {
    check(developerNames.size===1&&developerPassword.length>=14&&developerPassword.length<=128,500,
      'Set one developer username and a 14–128 character bootstrap password.');
    const [name]=developerNames;
    check(/^[a-z0-9][a-z0-9_-]{2,23}$/.test(name),500,'Choose a valid developer username.');
    if (!Object.hasOwn(data.users,name)) {
      const salt=secret();
      data.users[name]={salt,hash:scryptSync(developerPassword,salt,64).toString('hex'),developer:true};
      commit();
    }
  }
  function playerSession(request) {
    const token=requestCookie(request,cookieName);
    const key=token&&digest(token);
    const record=key&&data.sessions[key];
    if (!(record?.expires>Date.now()&&Object.hasOwn(data.users,record.user)&&data.users[record.user].active!==false)) return null;
    const account=data.users[record.user];
    const localOwner=localHostRequest(request);
    if (record.privateOnly&&!localOwner) return null;
    return {user:record.user,key,localOwner,privateOnly:record.privateOnly===true,...(account.websiteName?{name:account.websiteName,linked:true}:{})};
  }
  function session(request) {
    const studio=request.studio?.identity;
    if (studio) return {user:'studio:'+studio.id,name:studio.name,displayName:studio.displayName,
      developer:studio.developer,creator:studio.creator,studio:true,linked:request.studio.linked===true};
    return playerSession(request);
  }
  function guestSession(request) {
    const token=requestCookie(request,guestCookie);
    const record=token&&data.guestSessions[digest(token)];
    return record?.expires>Date.now()?{user:record.user,guest:true}:null;
  }
  function createGuestSession(response) {
    const now=Date.now(), token=secret(), user='guest:'+secret();
    for (const [key,record] of Object.entries(data.guestSessions)) {
      if (record.expires<=now) delete data.guestSessions[key];
    }
    data.guestSessions[digest(token)]={user,expires:now+sessionLife};
    const secure=origin?.startsWith('https:');
    response.setHeader('Set-Cookie',
      `${guestCookie}=${token}; Path=${secure?'/lom/game/':'/'}; HttpOnly; SameSite=Lax; Max-Age=${sessionLife/1000}${secure?'; Secure':''}`);
    return {user,guest:true};
  }
  function setSession(response,user,privateOnly=false) {
    const now=Date.now(),token=secret();
    for (const [key,record] of Object.entries(data.sessions)) if (record.expires<=now) delete data.sessions[key];
    data.sessions[digest(token)]={user,expires:now+sessionLife,...(privateOnly?{privateOnly:true}:{})};
    response.setHeader('Set-Cookie',privateOnly
      ?`${cookieName}=${token}; Path=/lom/game/; HttpOnly; SameSite=Strict; Max-Age=${sessionLife/1000}`
      :cookie(token,sessionLife/1000));
  }
  function cookie(value,seconds) {
    return `${cookieName}=${value}; Path=${origin?.startsWith('https:')?'/lom/':'/'}; HttpOnly; SameSite=Strict; Max-Age=${seconds}${origin?.startsWith('https:')?'; Secure':''}`;
  }
  function expirePlayerSession(response,request,studioCookie) {
    const old=playerSession(request);
    if (old) { delete data.sessions[old.key]; commit(); }
    const cookies=[cookie('',0)];
    if (old?.privateOnly) cookies.push(`${cookieName}=; Path=/lom/game/; HttpOnly; SameSite=Strict; Max-Age=0`);
    if (origin?.startsWith('https:')) {
      cookies.push(cookies[0].replace('Path=/lom/','Path=/lom/game/'));
      cookies.push('lom_team_session=; Path=/lom/studio/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    }
    if (studioCookie) cookies.push(studioCookie);
    response.setHeader('Set-Cookie',cookies);
  }
  function isDeveloper(login) {
    return login.studio ? login.developer===true : !login.guest&&
      (login.localOwner&&data.localCreator===login.user||developerNames.has(login.user)&&data.users[login.user]?.developer===true);
  }
  const isCreator=login=>login.studio?login.creator===true:
    Boolean(login.localOwner&&data.localCreator===login.user)||creatorNames.has(login.user)&&isDeveloper(login);
  function playerAccount(username) {
    return Object.hasOwn(data.users,username)?data.users[username]:null;
  }
  function makePassword(password) {
    const salt=secret();
    return {salt,hash:scryptSync(password,salt,64).toString('hex')};
  }
  function checksPassword(account,password) {
    const computed=scryptSync(password,account?.salt??'invalid-salt',64);
    return timingSafeEqual(computed,account?Buffer.from(account.hash,'hex'):Buffer.alloc(64));
  }
  function displayName(value) {
    check(typeof value==='string'&&value.trim().length<=100,400,'Use a display name of up to 100 characters.');
    return value.trim();
  }
  function revoke(user) {
    for (const [key,record] of Object.entries(data.sessions)) if (record.user===user) delete data.sessions[key];
  }
  function playerDirectory() {
    return Object.entries(data.users).map(([username,record])=>({
      id:username,kind:'player',username,displayName:record.displayName??'',active:record.active!==false,
      developer:isDeveloper({user:username}),creator:isCreator({user:username})
    }));
  }
  function historyAccount(user) {
    return user.startsWith('studio:')?user:'player:'+user;
  }
  function* completedRooms(skip=()=>false) {
    if (storage) return yield* storage.archives.values();
    const folder=resolve(directory,'completed');
    for (const file of existsSync(folder)?readdirSync(folder):[]) {
      if (!/^[\w-]{12}-\d+\.json$/.test(file)) continue;
      const path=resolve(folder,file);
      if (!skip(path)) yield {...JSON.parse(readFileSync(path,'utf8')),path};
    }
  }
  const scannedArchives=new Map();
  const pcHistory=createPcHistorySync(directory,(user,sent,limit)=>{
    const output=[],seen=new Set(sent);
    const add=(run,seats)=>{
      if (output.length>=limit||seats[0]?.user!==user) return;
      const outcome=runOutcome(run);
      if (!outcome||!keepRunHistory(run,outcome)) return;
      const id=runId(run);
      if (seen.has(id)) return;
      seen.add(id);
      const accountNames=seats.map(player=>playerAccountName(player)??(player.user.startsWith('guest:')?player.name||'Guest':null));
      const summary=summarizeRun(run,'online',outcome,0,{includeReplay:true,device:seats[0].device,accountNames});
      output.push(backfillRedDraws(summary,run.replay,0).run);
    };
    for (const room of Object.values(data.rooms)) add(room.run,room.seats);
    const skip=path=>{
      const entry=scannedArchives.get(path);
      return entry&&(entry.user!==user||!entry.id||sent.has(entry.id));
    };
    if (output.length<limit) for (const archive of completedRooms(skip)) {
      scannedArchives.set(archive.path,{user:archive.players[0]?.user,id:runOutcome(archive.run)?runId(archive.run):null});
      add(archive.run,archive.players);
      if (output.length>=limit) break;
    }
    return output;
  });
  let tickTimer;
  function scheduleHistorySync() {
    clearTimeout(tickTimer);
    tickTimer=setTimeout(async()=>{
      await pcHistory.tick();
      if (tickTimer) scheduleHistorySync();
    },30_000);
    tickTimer.unref();
  }
  scheduleHistorySync();
  function historyDirectory(studioAccounts=[]) {
    const accounts=new Map();
    const add=(id,name,username)=>{ if(name&&!accounts.has(id)) accounts.set(id,{id,name,username}); };
    for (const account of [...playerDirectory(),...studioAccounts]) {
      add(account.kind+':'+account.id,account.displayName||account.username,account.username);
    }
    const addPlayers=players=>{ for (const seat of players) {
      if (!seat.user.startsWith('guest:')) add(historyAccount(seat.user),playerName(seat),seat.username);
    } };
    for (const room of Object.values(data.rooms)) addPlayers(room.seats);
    for (const archive of completedRooms()) addPlayers(archive.players);
    for (const account of storage?.offlineAccounts??offlineHistoryAccounts(directory)) add(historyAccount(account.user),account.name);
    return [...accounts.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  }
  function updatePlayer(login,response,payload) {
    const record=playerAccount(login.user);
    const name=displayName(payload.displayName);
    if (payload.password) {
      check(validPassword(payload.password),400,'Use a password of 4–128 characters.');
      check(typeof payload.currentPassword==='string'&&payload.currentPassword.length<=128
        &&checksPassword(record,payload.currentPassword),403,'Your current password is incorrect.');
      Object.assign(record,makePassword(payload.password));
      revoke(login.user);
      setSession(response,login.user);
    }
    record.displayName=name;
    commit();
  }
  function managePlayer(login,payload,studio) {
    const username=accountName(payload.action==='create'?payload.username:payload.id);
    check(validUsername(username),400,'Use 3–24 letters, numbers, underscores or hyphens for the username.');
    const record=playerAccount(username);
    if (payload.action==='create') {
      check(!record&&!developerNames.has(username)&&!studio?.reserved,409,'That username is unavailable.');
      check(validPassword(payload.password),400,'Use a password of 4–128 characters.');
      data.users[username]={...makePassword(payload.password),displayName:displayName(payload.displayName)};
      return commit();
    }
    check(record,404,'That player account could not be found.');
    if (payload.action==='update') {
      const name=displayName(payload.displayName);
      if (payload.password) {
        check(username!==login.user,400,'Use your own Account Settings to change your password.');
        check(validPassword(payload.password),400,'Use a password of 4–128 characters.');
        Object.assign(record,makePassword(payload.password));
        revoke(username);
      }
      record.displayName=name;
    } else if (payload.action==='delete'||payload.action==='restore') {
      check(username!==login.user,409,'You cannot delete your own account.');
      record.active=payload.action==='restore';
      if (!record.active) revoke(username);
    } else fail(400,'Choose an available account action.');
    commit();
  }
  function hostLobby(user) {
    const saved=Object.hasOwn(data.hostLobbies,user)&&data.rooms[data.hostLobbies[user]];
    if (saved) return saved;
    const hosted=Object.values(data.rooms).filter(room=>room.seats[0].user===user).reverse();
    return hosted.find(room=>room.run&&!terminal.has(room.run.phase)) ??
      hosted.find(room=>!room.run&&!room.closedAt) ?? hosted[0];
  }
  const isClosed = room => Boolean(room.closedAt || !room.run && hostLobby(room.seats[0].user)?.id!==room.id);
  const playerName=player=>playerAccount(player.user)?.displayName||player.name||player.user;
  const isListedLobby=room=>room.listed===true&&!room.run&&!isClosed(room)&&room.seats.length<6;
  function listedLobbies(user) {
    return Object.values(data.rooms).filter(room=>isListedLobby(room)&&!room.seats.some(player=>player.user===user))
      .map(room=>({id:room.id,host:playerName(room.seats[0]),players:room.seats.length,capacity:6})).reverse();
  }
  const playerAccountName=(player,login)=>player.user.startsWith('guest:')?null:player.user.startsWith('studio:')?
    (player.user===login?.user?login.name:player.username??player.name):playerAccount(player.user)?.privateHost?playerName(player):player.user;
  function lobbySeatReady(room,player) {
    if (!player.id||player.unready) return false;
    if (room.seats.length>2) return true;
    return Object.hasOwn(heroes,player.mentor)&&
      room.seats.every(other=>other.id!==player.mentor&&(other===player||other.mentor!==player.mentor));
  }
  const hoverFile=(room,member)=>resolve(directory,`hover-${room.id}-${digest(member)}.json`);
  function readHover(room,member) {
    if (storage) return storage.hovers.get(member);
    try { return JSON.parse(readFileSync(hoverFile(room,member),'utf8')); }
    catch { return undefined; }
  }
  function writeHover(room,member,entry) {
    if (storage) {
      if (entry) storage.hovers.set(member,entry);
      else storage.hovers.delete(member);
      return;
    }
    const file=hoverFile(room,member);
    if (!entry) {
      if (existsSync(file)) unlinkSync(file);
      return;
    }
    writeFileSync(file+'.new',JSON.stringify(entry),{mode:0o600});
    renameSync(file+'.new',file);
  }
  const roomHovers=room=>readRoomHovers(room,user=>readHover(room,user));
  function answer(login,room=null,hovers=room?roomHovers(room):[],batch) {
    const {user}=login, developer=isDeveloper(login);
    const creator=isCreator(login);
    const seat=room?.seats.findIndex(player=>player.user===user);
    const hosted=login.guest?null:hostLobby(user);
    const stackOpen=heroTurnOpen(room?.run);
    const mapBallots=room?.run?.phase==='map'?routeBallots(room,canReady):undefined;
    const nextAction=room?.actionQueue?.[0];
    const stackWaiting=Boolean(stackOpen&&nextAction&&!room.run.combat.prompt);
    return {
      protocol:onlineProtocol,
      user:login.guest?null:{name:login.name??user,displayName:login.displayName??playerAccount(user)?.displayName??'',
        developer,creator,studio:Boolean(login.studio),...(login.linked?login.studio?{linkedStudio:true}:{linkedWebsite:true}:{})},
      hostLobby:hosted ? {
        id:hosted.id,open:!isClosed(hosted)&&!terminal.has(hosted.run?.phase),
        running:Boolean(hosted.run&&!isClosed(hosted)&&!runOutcome(hosted.run))
      } : null,
      rooms:Object.values(data.rooms).filter(candidate=>!isClosed(candidate)&&candidate.seats.some(player=>player.user===user))
        .map(candidate=>{
          const {run,seats}=candidate;
          const player=seats.find(player=>player.user===user);
          return {id:candidate.id,host:playerName(seats[0]),phase:run?.phase??'Lobby',
            act:run?adventureActNumber(run):null,hero:player.id??null,heroCount:seats.length,
            modifiers:player.modifiers??[],encounter:run?.phase==='combat'?encounterName(run.node??run)??null:null};
        }).reverse(),
      room:room&&{
        id:room.id,revision:room.revision,seat,capacity:room.run?room.seats.length:6,device:room.seats[seat]?.device,
        runId:room.run?.startedAt??null,
        listed:room.listed===true,canKickPlayers:seat===0&&!room.run,
        autoActivateEnergy:autoEnergyEnabled(room.seats[seat]),
        ready:room.run?.phase==='rewards'&&room.run.reward.locked?rewardReadySeats(room.run):mapBallots?routeVoters(mapBallots):room.ready,travelProposal:room.travelProposal??null,
        travelBallots:mapBallots,
        travelRoll:room.run?.phase==='combat'&&room.travelRoll?.winner===room.run.node?.id?room.travelRoll:undefined,
        ping:room.ping,hovers,queuedActions:(room.actionQueue??[]).filter(job=>job.seat===seat).length,
        readyQueued:(room.actionQueue??[]).some(job=>job.seat===seat&&job.input.type==='end'),
        stackWaiting,
        ...(stackWaiting&&nextAction.seat===seat?{stackWaitMs:0}:{}),
        stack:room.run?{active:stackOpen?resolvingAction(room):null,queued:(stackOpen?room.actionQueue??[]:[]).filter(job=>job.face!==false).map(job=>({
          ...(job.face??actionFace(room.run,job.seat,job.input)),
          forecast:stackCardForecast(room.run,job.seat,job.input,job.answers,job.payment),
          ...(job.seat===seat&&job.input.type==='play'?{cardKey:job.input.key}:{})
        }))}:null,
        resolvingEffect:resolvingAction(room,true),actionNotice:room.actionNotices?.[seat],undoAvailable:false,previousPhaseAvailable:false,
        teammateViews:teammateViews(room.run,seat,room.actionQueue),
        players:room.seats.map(player=>{
          const {user:owner,username,device,...visible}=player;
          const accountName=playerAccountName(player,login);
          return {...visible,user:playerName(player),accountName,confirmed:lobbySeatReady(room,player)};
        }),run:project(room.run,seat,false,currentSelection(room,seat),room.actionQueue,batch)
      }
    };
  }
  function runHistory(user,offset,id,mode) {
    const results=user.startsWith('guest:')||mode==='online'?[]:
      storage?storage.offlineHistory(user,id):offlineHistory(directory,user,id);
    const add=(run,seats)=>{
      const seat=seats.findIndex(player=>player.user===user);
      const outcome=runOutcome(run);
      if (seat!==-1 && outcome && keepRunHistory(run,outcome) && (!id||id===runId(run))) {
        const accountNames=seats.map(player=>playerAccountName(player)??(player.user.startsWith('guest:')?player.name||'Guest':null));
        const summary=summarizeRun(run,'online',outcome,seat,{includeReplay:Boolean(id),device:seats[seat].device,accountNames});
        results.push(backfillRedDraws(summary,run.replay,seat).run);
      }
    };
    if (mode!=='offline') {
      for (const room of Object.values(data.rooms)) add(room.run,room.seats);
      for (const archive of completedRooms()) add(archive.run,archive.players);
    }
    results.sort((a,b)=>b.finishedAt-a.finishedAt||a.id.localeCompare(b.id));
    if (id) return {run:results[0]??null};
    return {runs:results.slice(offset,offset+50),next:results.length>offset+50?offset+50:null};
  }
  function eraseHistory(login,{account,id,mode}) {
    check(isDeveloper(login),403,'Developer access is required.');
    check(offlineHistoryId(id)&&['offline','online'].includes(mode),400,'Choose a run to erase.');
    check(account==null||validHistoryAccount(account),400,'Invalid history account.');
    const user=account==null?login.user:historyUser(account);
    if (mode==='offline') {
      check(user===login.user||(storage?storage.offlineHistory(user,id):offlineHistory(directory,user,id)).length||
        (storage?storage.erasedOfflineRecaps(user):erasedOfflineRecaps(directory,user)).includes(id),
        404,'This run is no longer available.');
      if (storage) storage.eraseOfflineRecap(user,id);
      else eraseOfflineRecap(directory,user,id);
      return user===login.user;
    }
    const matches=(run,seats)=>runOutcome(run)&&id===runId(run)&&seats.some(seat=>seat.user===user);
    const rooms=Object.values(data.rooms).filter(room=>matches(room.run,room.seats));
    const archives=[...completedRooms()].filter(entry=>matches(entry.run,entry.players));
    for (const room of rooms) {
      room.run=null;
      delete room.previous;
      delete room.phaseHistory;
      room.closedAt??=Date.now();
      room.revision++;
    }
    if (rooms.length) commit(rooms);
    for (const entry of archives) {
      if (storage) storage.archives.delete(entry.path);
      else unlinkSync(entry.path);
    }
    return user===login.user;
  }
  function ping(room,seat,target) {
    const run=room.run;
    const destination=typeof target==='string'&&target;
    const rank=/^rank:([0-5])$/.exec(destination);
    const reward=/^reward:([01]),([0-5])$/.exec(destination);
    const combat=run?.phase==='combat';
    const hero=/^hero:([0-5])$/.exec(destination);
    const card=/^(hand|energy|played):([0-5]):([0-9]+)$/.exec(destination);
    const actor=card&&combat?run.combat.heroes[Number(card[2])]:null;
    const key=card?Number(card[3]):null;
    const entry=actor&&Number.isSafeInteger(key)?actor[card[1]].find(item=>item.key===key):null;
    const queued=card?.[1]==='hand'&&(room.actionQueue??[]).some(job=>
      job.seat===Number(card[2])&&job.input.type==='play'&&job.input.key===key);
    const location=combat&&destination==='target:location'&&run.combat.location.hp!==0;
    const enemy=combat&&destination&&run.combat.enemies.some(foe=>(foe.hp===null||foe.hp>0)&&destination==='target:'+foe.id);
    const reminder=destination==='ready-reminder'&&run&&room.ready.includes(seat);
    check(reminder||enemy||location||combat&&hero&&run.party[Number(hero[1])]||
      combat&&rank&&Number(rank[1])<Math.max(3,room.seats.length)||entry&&!queued||
      run?.phase==='rewards'&&!run.reward.locked&&reward,400,'Choose a visible card, hero, board piece, or reward pair.');
    const name=entry?(card[1]==='energy'?energyArt(entry.id,entry.upgraded):abilityArt(entry.id))?.name:undefined;
    room.ping={id:(room.ping?.id??0)+1,seat,target,name,phase:run.phase,depth:run.depth,round:run.combat?.round,at:Date.now()};
  }
  function act(room,seat,developer,input,independent,payment) {
    check(obj(input)&&typeof input.type==='string',400,'Choose a game action.');
    const state=room.run;
    check(state,409,'Start the adventure first.');
    restoreBattleState(state);
    const {type}=input;
    check(type!=='debug'&&type!=='undo',403,'Undo and Debug are offline only.');
    if (type==='reveal-map') check(seat===0,403,'The room host advances the party.');
    const owners=state.combat?.contexts;
    const promptSeat=owners?.[state.combat.prompt?.context]?.hero;
    if (promptActions.has(type)) {
      const allowed=state.combat?.prompt?.partyEnergyLoss?type==='choose-effect'&&partyEnergyLossPrompt(state.combat,seat):promptSeat===seat;
      check(allowed,403,'That choice belongs to another hero.');
    }
    const combat=state.phase==='combat';
    let travel=room.travelProposal??null;
    let ballots=routeBallots(room,canReady);
    let roll=null;
    let replayCommand=type==='choose-effect'&&state.combat?.prompt?.partyEnergyLoss?{...input,hero:seat}:input;
    let ready=[...room.ready];
    const readyChoices={...room.readyChoices};
    let next=state;
    const elapsedMs=state.startedAt?Math.max(0,Date.now()-state.startedAt):undefined;
    const autoActivateEnergy=room.seats.map(autoEnergyEnabled);
    if (type==='claim'||type==='continue') {
      next=dispatch(state,input,{elapsedMs,autoActivateEnergy});
      ready=[];
      travel=null;
    } else if (type==='travel') {
      check(canReady(state,seat,input),409,'That route is unavailable.');
      ballots=castRouteBallot(ballots,seat,input.id,input.ready);
      ready=routeVoters(ballots);
      const choices=tallyRouteBallots(ballots);
      travel=choices.length===1?choices[0].id:null;
      roll=drawRoute(ballots,randomInt);
      if (roll) {
        replayCommand={type:'travel',id:roll.winner,routeRoll:roll};
        next=dispatch(state,replayCommand,{elapsedMs,autoActivateEnergy});
        ready=[];
        travel=null;
      }
    } else if (isProceed(input)) {
      check(canReady(state,seat,input),409,'That hero cannot ready for this step yet.');
      if (typeof input.ready==='boolean') {
        ready=ready.filter(index=>index!==seat);
        if (input.ready) ready.push(seat);
        travel=null;
      } else ({ready,travel}=readinessVote({ready,travel},input,seat));
      if (type==='end'&&ready.includes(seat)) readyChoices[seat]=input.readyChoices;
      if (ready.length===state.party.length) {
        const command=type==='end'?{type,endPlans:readyChoices}:input;
        next=dispatch(state,command,{elapsedMs,autoActivateEnergy});
        ready=[];
        travel=null;
      }
    } else {
      check(seatActions.has(type)||globalActions.has(type)||['choose-effect','cancel-card'].includes(type),400,'Unknown game action.');
      if (combat&&seatActions.has(type)) check(!ready.includes(seat),409,'Unready your hero before acting.');
      const command=ownedCommand(state,seat,input);
      next=independent??dispatch(state,command,{allowDebug:false,elapsedMs,payment,autoActivateEnergy});
      if (independent&&elapsedMs!==undefined) next.elapsedMs=elapsedMs;
    }
    if (next!==state) {
      if (type==='formation-move'||type==='campfire'||next.phase!==state.phase||next.combat?.round!==state.combat?.round) { ready=[]; travel=null; }
      else if (type==='pick') ready=unchangedRewardVotes(ready,state,next);
      else if (!isProceed(input)&&!promptActions.has(type)) ready=ready.filter(index=>index!==seat);
      if (next.phase==='rewards'&&next.reward.locked) ready=rewardReadySeats(next);
      if (terminal.has(next.phase)&&!next.finishedAt) next.finishedAt=Date.now();
      recordDecision(state,next,replayCommand,seat,{ready});
      finishNotes(next);
      room.run=next;
    } else if (isProceed(input)) {
      if (type==='travel') {
        recordDecision(state,state,{type:'route-ballot',id:ballots[seat],hero:seat},seat,{ready});
      } else recordDecision(state,state,{type:'ready',ready:ready.includes(seat)},seat,{ready});
    }
    room.ready=ready;
    room.readyChoices=Object.fromEntries(ready.flatMap(index=>readyChoices[index]?[[index,readyChoices[index]]]:[]));
    room.travelProposal=ready.length?travel:null;
    if (next.phase==='map'&&ready.length) room.travelBallots=ballots;
    else delete room.travelBallots;
    if (roll) room.travelRoll=roll;
    else if (next.phase!=='combat'||room.travelRoll?.winner!==next.node?.id) delete room.travelRoll;
  }
  function resolveAction(room,seat,developer,input,face,independent,payment) {
    const before=room.run;
    let previous=room.resolvingAction??resolvingAction(room);
    const effect=resolvingAction(room,true);
    act(room,seat,developer,input,independent,payment);
    if (previous===false&&effect&&boardState(before)!==boardState(room.run)) previous=effect;
    if (room.run?.combat?.prompt) room.resolvingAction=face??previous;
    else delete room.resolvingAction;
    queueAutomaticEase(room);
  }

  function resolvePlanned(room,seat,developer,input,face,answers,payment) {
    // Revalidate the entire plan before committing its first step.
    const matched=[];
    if (answers.length) simulateAction(room.run,seat,input,answers,payment,matched);
    const forecast=face&&stackCardForecast(room.run,seat,input,answers,payment);
    resolveAction(room,seat,developer,input,forecast?{...face,forecast}:face,undefined,payment);
    for (const command of matched) resolveAction(room,seat,developer,command);
  }

  function submitAction(room,seat,developer,input) {
    const state=room.run;
    check(input?.type!==easeType,400,'Choose a target for Tidecaller’s Ease first.');
    let answers=[];
    let readyChoices;
    if (input?.plan) {
      const plan=currentSelection(room,seat);
      check(plan?.id===input.plan&&sameStage(state,plan.stage)&&promptActions.has(input.type),409,'That card selection has changed.');
      delete room.selectionPlans?.[seat];
      if (input.type==='cancel-card') return;
      const {option,options}=input;
      if (plan.input.type===easeType) {
        check(Number.isInteger(option)&&plan.prompt.choices[option],400,'Choose an available target.');
        input={...plan.input,target:plan.prompt.choices[option][1][2]};
        (room.actionQueue??=[]).push({seat,input,context:actionStage(state),face:actionFace(state,seat,input)});
        drainStack(room);
        return;
      } else if (plan.input.type==='end') {
        check(Number.isInteger(option)&&Object.hasOwn(plan.values,option),400,'Choose an available option.');
        const selected=plan.values[option];
        const current=planEndTurn(state,seat,plan.choices);
        readyChoices=current.heroic===plan.heroic&&current.values.includes(selected)
          ? {...plan.choices,[plan.heroic]:selected}:plan.choices;
      } else {
        answers=[...plan.answers,{signature:promptSignature(plan.prompt),command:{type:'choose-effect',option,options}}];
      }
      input=plan.input;
    }

    if (state?.phase==='combat'&&combatActions.has(input?.type)) {
      check(heroTurnOpen(state),409,'Wait for the next Hero Turn to start.');
    }
    if (state?.phase==='combat'&&input?.type==='end') {
      if (room.ready.includes(seat)||input.ready===false) {
        input={type:'end',ready:input.ready};
      } else {
        const plan=planEndTurn(state,seat,readyChoices);
        if (plan.prompt) {
          check(!room.selectionPlans?.[seat],409,'Finish your current selection first.');
          (room.selectionPlans??={})[seat]={...plan,id:secret(),stage:actionStage(state),input:{type:'end',ready:input.ready}};
          return;
        }
        input={type:'end',ready:input.ready,readyChoices:plan.choices};
      }
    }
    let face=state&&gameActions.has(input?.type)?actionFace(state,seat,input):null;
    let independentAction=false;
    if (state?.phase==='combat'&&plannedTypes.has(input?.type)) {
      check(!room.ready.includes(seat),409,'Unready your hero before acting.');
      if (energyIndexActions.has(input.type)&&!Object.hasOwn(input,'sourceKey')) {
        const source=state.combat.heroes[seat].energy[input.index];
        check(source,409,'That Energy card is no longer in play.');
        input={...input,sourceKey:source.key};
      }

      const simulated=simulateAction(state,seat,input,answers);
      const choice=simulated.combat?.prompt;
      const pushChoice=Boolean(pendingPushForecast(simulated));
      const context=choice&&simulated.combat.contexts[choice.context];
      if (context?.hero===seat&&!pushChoice&&!(input.type==='play'&&context.activated)) {
        let canChooseNow=choice.cancelable;
        if (!canChooseNow&&forecastActions.has(input.type)) {
          try {
            const {preselectable}=forecastCard(planningState(state),ownedCommand(state,seat,input),answers,undefined,true);
            canChooseNow=preselectable===promptSignature(choice);
          } catch {}
        }
        if (canChooseNow) {
          check(!room.selectionPlans?.[seat],409,'Finish your other card selection first.');
          (room.selectionPlans??={})[seat]={id:secret(),stage:actionStage(state),input,answers,
            prompt:{...choice,cancelable:true},context};
          return;
        }
      }

      const touchesBoard=pushChoice||boardState(state)!==boardState(simulated);
      if (!touchesBoard) face=false;
      independentAction=!touchesBoard&&isIndependent(state,simulated,seat);
      if (state.combat.prompt&&independentAction) {
        const checkpoint=state.cardCheckpoint;
        let updatedCheckpoint;
        if (checkpoint) {
          try {
            const updated=simulateAction(checkpoint,seat,input,answers);
            if (isIndependent(checkpoint,updated,seat)) updatedCheckpoint=updated;
          } catch (error) {
            if (!(error instanceof Error)) throw error;
          }
        }
        if (!checkpoint||updatedCheckpoint) {
          const {prompt,queue,contexts}=state.combat;
          Object.assign(simulated.combat,{prompt,queue,contexts});
          simulated.cardCheckpoint=updatedCheckpoint;
          return resolveAction(room,seat,developer,input,null,simulated);
        }
      }
    }
    if (input?.type==='end'||input?.type==='resolve-reward'&&state.reward?.tasks[seat]?.[input.task]!=='Add') face=false;
    const hasBlockingStack=state?.combat?.prompt||room.actionQueue?.length&&!independentAction;
    if (hasBlockingStack&&combatActions.has(input?.type)) {
      check(!room.ready.includes(seat)||input.type==='end',409,'Unready your hero before acting.');
      const queue=room.actionQueue??=[];
      const owned=queue.filter(job=>job.seat===seat);
      check(owned.length<5,409,'You have five actions queued.');
      if (input.type==='play') {
        check(!owned.some(job=>job.input.type==='play'&&job.input.key===input.key),409,'That card is already on the stack.');
        check(state.combat.heroes[seat].hand.some(card=>card.key===input.key),409,'That card is no longer in hand.');
      }
      check(!owned.some(job=>job.input.type==='end'),409,'Your Ready action is already queued.');
      const payment=input.type==='play'?reserveCardPayment(state,ownedCommand(state,seat,input)):null;
      queue.push({seat,input,context:actionStage(state),face,answers,payment});
      drainStack(room);
      return;
    }
    resolvePlanned(room,seat,false,input,face,answers);
    drainStack(room);
  }

  function drainStack(room) {
    const queue=room.actionQueue;
    if (!queue?.length) return false;
    const messages=new Map();
    let processed=false;
    while (queue.length) {
      const job=queue[0];
      const sameTurn=job.context.phase?sameStage(room.run,job.context):sameCombat(room.run,job.context);
      if (sameTurn&&(!heroTurnOpen(room.run)||room.run.combat.prompt)) break;
      queue.shift();
      processed=true;
      try {
        check(sameTurn,409,'The turn ended before it could resolve.');
        resolvePlanned(room,job.seat,false,job.input,job.face??actionFace(room.run,job.seat,job.input),job.answers??[],job.payment);
      } catch (error) {
        if (sameTurn&&job.payment) refundCardPayment(room.run,job.payment);
        if (sameTurn&&job.input.type===easeType) queueAutomaticEase(room);
        const errors=messages.get(job.seat)??[];
        const retained=job.input.type==='play'&&room.run.combat?.heroes[job.seat]?.hand.some(card=>card.key===job.input.key);
        errors.push(retained?`${job.face?.name??actionFace(room.run,job.seat,job.input).name} returned to your hand. ${error.message}`:error.message);
        messages.set(job.seat,errors);
      }
    }
    for (const [owner,errors] of messages) {
      (room.actionNotices??={})[owner]={id:room.revision+1,message:'Queued action skipped. '+[...new Set(errors)].join(' ')};
    }
    return processed;
  }
  function view(request,id,mode,batch) {
    const member=session(request)??guestSession(request);
    const room=data.rooms[id];
    if (!member||!room||isClosed(room)||!room.seats.some(s=>s.user===member.user)) return null;
    if(mode==='auth')return true;
    if(mode==='hover')return {hovers:roomHovers(room)};
    if(mode==='heartbeat')return {heartbeat:true};
    return answer(member,room,undefined,batch);
  }
  async function handle(request,response,url,path) {
    const started=performance.now();
    const route=/^\/rooms\/([\w-]{12})\/(\S+)$/.exec(path);
    if(request.method==='POST'&&route&&handle.changed) response.once('finish',()=>{
      if(response.statusCode<300 && (response.statusCode!==204||route[2]==='hover'))
        handle.changed(route[1],route[2]);
    });
    response.setHeader('Cache-Control','no-store');
    response.setHeader('X-Myria-Build',patchNotes[0].version);
    response.setHeader('Content-Type','application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options','nosniff');
    let saveMs;
    const send=(status,value)=>{
      const json=JSON.stringify(value);
      if(value?.ack&&!value.room)response.setHeader('Server-Timing',
        (saveMs==null?'':'save;dur='+saveMs.toFixed(2)+', ')+'room;dur='+(performance.now()-started).toFixed(2));
      // Only room snapshots duplicate the large state sent on the live stream.
      // Compress before finish so that the next revision cannot overtake this one.
      if (value?.room && json.length>=1024) {
        response.appendHeader('Vary','Accept-Encoding');
        const reply=body=>{
          response.setHeader('Server-Timing','room;dur='+(performance.now()-started).toFixed(2));
          return response.writeHead(status).end(body);
        };
        const gzip=(request.headers['accept-encoding']??'').split(',').some(token=>{
          const match=/^\s*gzip\s*(?:;\s*q=([0-9.]+)\s*)?$/i.exec(token);
          return match && Number(match[1]??1)>0 && Number(match[1]??1)<=1;
        });
        if (gzip) {
          const body=gzipSync(json,{level:1});
          response.setHeader('Content-Encoding','gzip');
          return reply(body);
        }
        return reply(json);
      }
      response.writeHead(status).end(json);
    };
    try {
      if (request.method==='POST') {
        const expected=origin??`http://${request.headers.host}`;
        check(allowsOrigin?allowsOrigin(request.headers.origin):request.headers.origin===expected,403,'This request must come from the game website.');
        const login=session(request);
        if (path==='/host-session') {
          check(localHostRequest(request)&&request.headers.origin===`http://${request.headers.host}`,404,
            'Open the game using Host Adventure on the host PC.');
          const {name}=await readOnlineBody(request);
          const display=multiplayerName(name);
          check(display,400,`Enter a name of 1–${playerNameLimit} characters.`);
          const user=data.localCreator??(login&&!login.studio?login.user:'host-'+randomBytes(8).toString('hex'));
          if (!Object.hasOwn(data.users,user)) data.users[user]={...makePassword(secret()),privateHost:true};
          check(data.users[user].active!==false,403,'The local host is disabled.');
          if (login?.key) delete data.sessions[login.key];
          data.localCreator=user;
          data.users[user].displayName=display;
          setSession(response,user,true);
          commit([],true);
          return send(200,answer({user,localOwner:true}));
        }
        if (path==='/history-link') {
          check(request.pcHistoryLocal,404,'Open the game on the host PC.');
          check(login,401,'Start hosting on this PC first.');
          const {action,key}=await readOnlineBody(request);
          if (action==='connect') return send(200,await pcHistory.connect(login.user,key));
          if (action==='disconnect') return send(200,await pcHistory.disconnect(login.user));
          check(action==='status',400,'Choose a link action.');
          return send(200,await pcHistory.info(login.user));
        }
        if (path==='/history') {
          check(login,401,'Sign in to sync run history.');
          const payload=request.onlinePayload??await readOnlineBody(request,8*1024*1024);
          if (payload.action==='erase') {
            return send(200,{erased:true,own:eraseHistory(login,payload)});
          }
          const name=login.name??login.user;
          const owner=(login.studio?'studio:':'player:')+name;
          check(payload.owner===owner,403,'The signed-in account changed.');
          if (payload.action==='delete') {
            check(offlineHistoryId(payload.id),400,'Invalid run ID.');
            if (storage) storage.removeOfflineRecap(login.user,payload.id);
            else removeOfflineRecap(directory,login.user,payload.id);
          } else {
            check(validOfflineRecap(payload.run),400,'Invalid offline recap.');
            const display=login.displayName||playerAccount(login.user)?.displayName||name;
            const saved=storage?storage.storeOfflineRecap(login.user,display,payload.run):
              storeOfflineRecap(directory,login.user,display,payload.run);
            check(saved,
              410,'This run has been erased.');
          }
          return send(200,{synced:true});
        }
        const payload=request.onlinePayload??await readOnlineBody(request);
        if (path==='/website-session') {
          check(!storage&&websiteLoginKey?.length===64,404,'Website sign-in is unavailable.');
          const {ticket,signature}=payload;
          check(typeof ticket==='string'&&/^[A-Za-z0-9_-]{1,1000}$/.test(ticket)&&
            typeof signature==='string'&&/^[a-f0-9]{64}$/.test(signature),401,'Invalid website sign-in.');
          const expected=createHmac('sha256',Buffer.from(websiteLoginKey,'hex')).update(ticket).digest();
          check(timingSafeEqual(expected,Buffer.from(signature,'hex')),401,'Invalid website sign-in.');
          const {aud,realm,name,displayName,expires,nonce}=JSON.parse(Buffer.from(ticket,'base64url').toString());
          const now=Date.now();
          check(aud===origin&&['studio','player'].includes(realm)&&typeof name==='string'&&name.length>0&&name.length<=150&&
            typeof displayName==='string'&&displayName.length<=150&&Number.isSafeInteger(expires)&&expires>now&&expires<=now+45000&&
            typeof nonce==='string'&&/^[a-f0-9]{32}$/.test(nonce),401,'Website sign-in expired.');
          const seen=data.websiteClaims??={};
          for (const [id,until] of Object.entries(seen)) if (until<=now) delete seen[id];
          check(!Object.hasOwn(seen,nonce),401,'Website sign-in already used.');
          seen[nonce]=expires;
          const user='website:'+digest(realm+':'+name).slice(0,32);
          data.users[user]={websiteName:name,displayName:displayName||name};
          if (login?.key) delete data.sessions[login.key];
          setSession(response,user);
          commit();
          return send(200,answer({user,name,linked:true}));
        }
        if (path==='/session') {
          const studio=request.studio;
          if (studio?.status) fail(studio.status,studio.error);
          if (studio?.signedIn) {
            expirePlayerSession(response,request,studio.cookie);
            return send(200,answer(login));
          }
          const name=accountName(payload.username), password=payload.password;
          const registering=payload.mode==='register';
          limit('auth:'+(request.onlineClientAddress??request.socket.remoteAddress),30,15*60*1000);
          check(validUsername(name)&&validPassword(password,registering?4:1),
            400,registering?'Use a username of 3–24 letters or numbers and a password of 4–128 characters.':
              'Enter a valid username and password.');
          limit('user:'+name,12,15*60*1000);
          const existing=playerAccount(name);
          if (registering) {
            check(!existing&&!developerNames.has(name),409,'That username is unavailable.');
            data.users[name]=makePassword(password);
          } else {
            check(!existing?.privateHost&&checksPassword(existing,password)&&existing&&existing.active!==false,401,'The username or password is incorrect.');
          }
          if (login?.key) delete data.sessions[login.key];
          setSession(response,name);
          commit();
          return send(200,answer({user:name,localOwner:localHostRequest(request)}));
        }
        if (path==='/logout') {
          if (request.studio?.status) fail(request.studio.status,request.studio.error);
          expirePlayerSession(response,request,request.studio?.cookie);
          return send(200,{user:null});
        }
        if (!path.startsWith('/rooms/')) {
          check(login,401,path==='/rooms'?'Sign in to host an online adventure.':'Sign in to manage your account.');
        }
        const user=login?.user;
        if (path==='/account'||path==='/accounts') {
          const studio=request.studio;
          if (studio?.status) fail(studio.status,studio.error);
          if (path==='/account') {
            if (login.linked&&!login.studio) fail(403,'Manage this account on the website.');
            if (login.studio) {
              check(studio?.updated,503,'Studio account settings are unavailable.');
              if (studio.cookie) response.setHeader('Set-Cookie',studio.cookie);
            } else {
              limit('profile:'+user,15,60000);
              updatePlayer(login,response,payload);
            }
            return send(200,answer(login));
          }
          check(isDeveloper(login),403,'Developer access is required.');
          if (payload.kind==='studio') check(studio?.updated,403,'Use a Studio administrator account.');
          else if (payload.kind==='player') managePlayer(login,payload,studio);
          else fail(400,'Choose an account type.');
          return send(200,{accounts:[...playerDirectory(),...studio?.accounts??[]]});
        }
        if (path==='/rooms') {
          if (Object.hasOwn(payload,'listed')) {
            check(typeof payload.listed==='boolean'&&typeof payload.id==='string'&&/^[\w-]{12}$/.test(payload.id),400,'Choose a lobby visibility.');
            const room=data.rooms[payload.id];
            check(room&&room.seats[0].user===user,403,'Only the host can change lobby visibility.');
            check(!room.run&&!isClosed(room),409,'This lobby is no longer open.');
            if (room.listed!==payload.listed) {
              room.listed=payload.listed;
              room.revision++;
              commit([room]);
            }
            return send(200,answer(login,room));
          }
          if (!data.localCreator&&!login.studio&&localHostRequest(request)&&
              request.headers.origin===`http://${request.headers.host}`) data.localCreator=user;
          const player=login.studio?{user,name:login.displayName||login.name,username:login.name}:{user};
          const hosted=hostLobby(user);
          const id=hosted?.id??randomBytes(9).toString('base64url');
          const closed=[];
          data.hostLobbies[user]=id;
          for (const room of Object.values(data.rooms)) {
            if (room.id!==id&&room.seats[0].user===user&&!room.run&&!room.closedAt) {
              room.closedAt=Date.now();
              closed.push(room);
              room.revision++;
            }
          }
          if (hosted&&!isClosed(hosted)&&!terminal.has(hosted.run?.phase)) {
            commit(closed,true);
            return send(200,answer(login,hosted));
          }
          if (hosted?.run&&keepRunHistory(hosted.run,runOutcome(hosted.run))) {
            const key=`${id}-${hosted.revision}.json`;
            const record={players:hosted.seats,run:hosted.run};
            if (storage) storage.archives.set(key,{...record,path:key});
            else {
              const completed=resolve(directory,'completed');
              mkdirSync(completed,{recursive:true,mode:0o700});
              const archive=resolve(completed,key);
              writeFileSync(archive+'.new',JSON.stringify(record),{mode:0o600});
              renameSync(archive+'.new',archive);
            }
          }
          const room={id,capacity:6,seats:[player],revision:hosted?hosted.revision+1:0,ready:[],run:null,
            lastRunStartedAt:hosted?.run?.startedAt??hosted?.lastRunStartedAt??0};
          data.rooms[id]=room;
          commit([...closed,room],true);
          return send(hosted?200:201,answer(login,room));
        }
        const match=/^\/rooms\/([\w-]{12})\/(join|hero|unready|start|leave|kick|close|action|ping|hover|energy-preference|relic-preference)$/.exec(path);
        check(match,404,'Room endpoint not found.');
        const [,id,operation]=match;
        let member=login??guestSession(request);
        if (operation==='join') limit(login?'join:'+user:'guest-join:'+(request.onlineClientAddress??request.socket.remoteAddress),20,60000);
        else check(member,401,'Open the invite link to join as a guest.');
        const room=data.rooms[id];
        check(room,404,'That invite room could not be found.');
        check(!isClosed(room),410,room.run?.abandoned?'The host abandoned this run.':'The host closed this lobby.');
        const seat=room.seats.findIndex(player=>player.user===member?.user);
        if (operation==='join') {
          if (seat!==-1) return send(200,answer(member,room));
          if (payload.listed===true) check(isListedLobby(room),409,'This lobby is no longer listed or has no open seats.');
          check(!room.run,409,'This adventure has already started.');
          check(room.seats.length<6,409,'This lobby has six players.');
          const namedGuest=!login&&Object.hasOwn(payload,'guestName');
          const guestName=namedGuest?multiplayerName(payload.guestName):null;
          check(!namedGuest||guestName,400,`Enter a name of 1–${playerNameLimit} characters.`);
          member??=createGuestSession(response);
          const player={user:member.user};
          if (member.guest) {
            room.guestNumber=(room.guestNumber??0)+1;
            player.name=guestName??('Guest '+room.guestNumber);
          } else if (member.studio) {
            player.name=member.displayName||member.name;
            player.username=member.name;
          }
          room.seats.push(player);
        } else {
          check(seat!==-1,403,'Join the room first.');
          if (operation==='energy-preference'||operation==='relic-preference') {
            check(typeof payload.enabled==='boolean',400,'Choose whether to auto-activate Energy.');
            room.seats[seat].autoActivateEnergy=payload.enabled;
            commit([room]);
            return response.writeHead(204).end();
          }
          if (operation==='hover') {
            writeHover(room,member.user,roomHoverEntry(room,payload));
            return response.writeHead(204).end();
          }
          const input=payload.command;
          const type=input?.type;
          if(operation==='action')check(type!=='undo'&&type!=='debug',403,'Undo and Debug are offline only.');
          if (operation==='action'&&type==='resolve-stack') {
            if (Object.hasOwn(payload,'protocol')) {
              check(payload.protocol===onlineProtocol,426,'Reload to update the online game.');
              if (payload.runId!==room.run?.startedAt||payload.revision!==room.revision) return response.writeHead(204).end();
            }
            if (!drainStack(room)) return response.writeHead(204).end();
            discardUnavailableSelections(room);
            room.revision++;
            commit([room]);
            return send(200,answer(member,room));
          }
          const wantsAck=operation==='action'&&Object.hasOwn(payload,'protocol');
          let actionKey, fingerprint;
          const acknowledge=(revision,duplicate)=>({id:payload.actionId,runId:payload.runId,revision,duplicate,status:'accepted'});
          const receiptResponse=(revision,duplicate)=>send(200,{...(payload.ackOnly===true?{}:answer(member,room)),ack:acknowledge(revision,duplicate)});
          if (wantsAck) {
            check(payload.protocol===onlineProtocol,426,'Reload to update the online game.');
            check(typeof payload.actionId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(payload.actionId),400,'Send a valid action ID.');
            check(room.run&&payload.runId===room.run.startedAt,409,'This is a different adventure.');
            if (isProceed(input??{})&&!['claim','continue'].includes(type)) {
              check(typeof input.ready==='boolean',400,'Choose whether your hero is ready.');
            }
            actionKey=seat+':'+payload.actionId;
            fingerprint=digest(JSON.stringify([input,payload.stage??null,payload.defer===true]));
            const accepted=room.actionReceipts?.[actionKey];
            if (accepted) {
              check(accepted.fingerprint===fingerprint,409,'This action ID already belongs to a different command.');
              return receiptResponse(accepted.revision,true);
            }
          }
          const context=payload.stage??payload.combat;
          const sameStep=operation==='action'&&(payload.stage?sameStage(room.run,context):sameCombat(room.run,context));
          if (operation==='action'&&room.run&&context?.phase==='rewards'&&context.startedAt===room.run.startedAt&&
              context.depth===room.run.depth&&(
                type==='continue'&&['formation','map'].includes(room.run.phase)||
                type==='claim'&&room.run.phase==='rewards'&&room.run.reward.locked)) {
            if (actionKey) {
              (room.actionReceipts??={})[actionKey]={fingerprint,revision:room.revision};
              commit([room]);
              return receiptResponse(room.revision,false);
            }
            return send(200,answer(member,room));
          }
          const savedPlan=room.selectionPlans?.[seat];
          if (operation==='action'&&promptActions.has(type)&&savedPlan&&savedPlan.id===input.plan&&
              !selectionIsAvailable(room,seat,savedPlan)) {
            // A preselection has not committed its effects or reserved its payment.
            delete room.selectionPlans[seat];
            room.revision++;
            if (actionKey) (room.actionReceipts??={})[actionKey]={fingerprint,revision:room.revision};
            commit([room]);
            return actionKey?receiptResponse(room.revision,false):send(200,answer(member,room));
          }
          const liveChoice=sameStep&&promptActions.has(type)&&(
            input.plan?currentSelection(room,seat)?.id===input.plan:
              context.choice?context.choice===promptSignature(room.run.combat?.prompt?.partyEnergyLoss?
                partyEnergyLossPrompt(room.run.combat,seat):room.run.combat?.prompt):context.revision===room.run.revision
          );
          if (operation==='action'&&context) {
            check(sameStep&&(!promptActions.has(type)||liveChoice),409,'That phase or choice has already changed.');
            if (payload.stage&&type==='pick') check(context.pair===pairSignature(rewardPair(room.run,input)),409,'That reward pair has changed.');
            if (payload.stage&&['resolve-reward','reveal-add'].includes(type)) {
              check(context.tasks===room.run.reward?.tasks[seat]?.join('/'),409,'Your available Virtues have changed.');
            }
          }
          const concurrent=sameStep&&Number.isInteger(payload.revision)&&payload.revision<=room.revision&&
            (gameActions.has(type)||liveChoice);
          check(concurrent||payload.revision===room.revision,409,'The room has updated. Try that action again.');
          const legacyVote=!wantsAck&&operation==='action'&&sameStep&&isProceed(input??{})&&
            !['claim','continue'].includes(type)&&input.ready===undefined;
          const voteStage=legacyVote?JSON.stringify(actionStage(room.run)):null;
          const voteKey=legacyVote?JSON.stringify([seat,payload.revision,type,input.id??null]):null;
          if (legacyVote&&room.legacyVotes?.stage===voteStage&&room.legacyVotes.keys.includes(voteKey)) {
            return send(200,answer(member,room));
          }
          if (operation==='ping') {
            check(!room.ping||room.ping.seat!==seat||Date.now()-room.ping.at>=500,429,'Wait a moment before pinging again.');
            ping(room,seat,payload.target);
            commit([room]);
            return send(200,answer(member,room));
          }
          if (operation==='close') {
            check(seat===0,403,'Only the host can close the lobby.');
            if (payload.abandon===true) {
              check(room.run&&!runOutcome(room.run),409,'This adventure is already over.');
              room.run.abandoned=true;
              room.run.finishedAt=Date.now();
              room.run.elapsedMs=room.run.finishedAt-room.run.startedAt;
            } else check(!room.run,409,'This adventure has already started.');
            data.hostLobbies[user]=room.id;
            room.closedAt=Date.now();
            room.revision++;
            commit([room],true);
            return send(200,answer(member));
          }
          if (operation==='leave'||operation==='kick') {
            const kicking=operation==='kick';
            if (kicking) check(seat===0,403,'Only the host can kick a player.');
            else check(seat!==0,403,'The host can close the lobby.');
            check(!room.run,409,'This adventure has already started.');
            const removedSeat=kicking?payload.seat:seat;
            check(Number.isInteger(removedSeat)&&removedSeat>0&&removedSeat<room.seats.length,400,'Choose a player to kick.');
            const removed=room.seats[removedSeat];
            writeHover(room,removed.user,null);
            room.seats.splice(removedSeat,1);
            room.ping=null;
            room.revision++;
            commit([room]);
            return send(200,answer(member,kicking?room:null));
          } else if (operation==='hero') {
            check(!room.run&&typeof payload.id==='string'&&Object.hasOwn(heroes,payload.id),400,'Choose an available hero.');
            const others=room.seats.filter((_,index)=>index!==seat);
            const mentor=room.seats.length<=2?payload.mentor:null;
            check(!others.some(player=>player.id===payload.id),409,'Another player chose that hero.');
            if (room.seats.length<=2) check(typeof mentor==='string'&&Object.hasOwn(heroes,mentor)&&mentor!==payload.id&&
              !others.some(player=>player.id===mentor||player.mentor===mentor),409,'Choose a second Heroic Energy from an unplayed hero.');
            const modifiers=payload.modifiers??[];
            check(Array.isArray(modifiers)&&modifiers.length<=difficultyModifierIds.length&&modifiers.every(modifier=>difficultyModifierIds.includes(modifier)),400,'Choose valid difficulty modifiers.');
            check(payload.device===undefined||isRunDevice(payload.device),400,'Choose a valid run device.');
            for (const other of others) if (other.mentor===payload.id) other.mentor=null;
            Object.assign(room.seats[seat],{id:payload.id,mentor,modifiers,unready:false},
              payload.device===undefined?{}:{device:payload.device});
          } else if (operation==='unready') {
            check(!room.run,409,'This adventure has already started.');
            room.seats[seat].unready=true;
          } else if (operation==='start') {
            check(seat===0,403,'Only the host can begin the adventure.');
            check(!room.run,409,'This adventure has already started.');
            check(room.seats.every(player=>lobbySeatReady(room,player)),409,'Wait for every player to confirm their hero.');
            let seed;
            try { seed=parseSeed(payload.seed); } catch (error) { fail(400,error.message); }
            room.run=createRun(room.seats,seed??randomBytes(4).readUInt32LE(),patchNotes[0].version);
            room.run.concurrentChoices=true;
            room.run.elapsedMs=0;
            room.run.startedAt=Math.max(Date.now(),(room.lastRunStartedAt??0)+1);
            startReplay(room.run);
            finishNotes(room.run);
            room.capacity=room.seats.length;
          } else {
            const {replay,...gameplay}=room.run??{};
            const {actionReceipts,phaseHistory,previous,...roomState}=room;
            // Dispatch clones gameplay before executing it. Keep the candidate's
            // read-only archive separate from the mutable battle and queues.
            const candidate=structuredClone({...roomState,run:null});
            if(room.run){
              candidate.run=copyGameplay({...gameplay,concurrentChoices:true});
              finishNotes(candidate.run);
              if (replay) candidate.run.replay=replay;
            }
            try { submitAction(candidate,seat,false,payload.command); }
            catch (error) { if (error.status) throw error; fail(400,error.message); }
            discardUnavailableSelections(candidate,room.selectionPlans);
            finishNotes(candidate.run);
            Object.assign(room,candidate);
            // Retire old multiplayer checkpoints on the next successful move.
            // cardCheckpoint belongs to normal choice cancellation and stays.
            delete room.previous;
            delete room.phaseHistory;
            delete room.undoNotice;
            delete room.phaseRewindRevision;
            if (legacyVote) {
              if (room.legacyVotes?.stage!==voteStage) room.legacyVotes={stage:voteStage,keys:[]};
              room.legacyVotes.keys.push(voteKey);
            }
            if (actionKey) (room.actionReceipts??={})[actionKey]={fingerprint,revision:room.revision+1};
          }
        }
        room.revision++;
        const saving=performance.now();
        commit([room],operation==='join'&&member.guest===true);
        saveMs=performance.now()-saving;
        if (operation==='action'&&payload.protocol===onlineProtocol) {
          return send(200,{...(payload.ackOnly===true?{}:answer(member,room)),ack:{id:payload.actionId,runId:payload.runId,
            revision:room.revision,duplicate:false,status:'accepted'}});
        }
        return send(200,answer(member,room));
      }
      check(request.method==='GET',405,'That method is unavailable.');
      const login=session(request);
      const member=login??guestSession(request);
      if (path==='/session') {
        if (url.searchParams.has('lobbies')) {
          return send(200,{lobbies:listedLobbies(member?.user)});
        }
        return send(200,member?answer(member):{protocol:onlineProtocol,user:null,rooms:[]});
      }
      if (path==='/history') {
        const account=url.searchParams.get('account');
        if (account!==null||url.searchParams.has('accounts')) {
          check(login,401,'Sign in to view account history.');
          check(isDeveloper(login),403,'Developer access is required.');
        }
        if (url.searchParams.has('accounts')) return send(200,{accounts:historyDirectory(request.studio?.accounts)});
        const offset=Number(url.searchParams.get('offset')??0);
        check(Number.isSafeInteger(offset)&&offset>=0,400,'Invalid history offset.');
        const id=url.searchParams.get('run');
        const mode=url.searchParams.get('mode');
        if (id!==null) check(offlineHistoryId(id),400,'Invalid run ID.');
        if (mode!==null) check(['online','offline'].includes(mode),400,'Invalid run mode.');
        if (account!==null) check(validHistoryAccount(account),400,'Invalid history account.');
        const user=account===null?member?.user:historyUser(account);
        const records=user?runHistory(user,offset,id,mode):id?{run:null}:{runs:[],next:null};
        if (login&&user===login.user&&offset===0&&!id&&mode!=='online') {
          records.erased=storage?storage.erasedOfflineRecaps(user):erasedOfflineRecaps(directory,user);
        }
        return send(200,records);
      }
      if (path==='/accounts') {
        check(login,401,'Sign in to manage your account.');
        check(isDeveloper(login),403,'Developer access is required.');
        return send(200,{accounts:[...playerDirectory(),...request.studio?.accounts??[]]});
      }
      check(member,401,'Open the invite link to join as a guest.');
      const match=/^\/rooms\/([\w-]{12})$/.exec(path);
      const room=match&&data.rooms[match[1]];
      check(room,404,'That invite room could not be found.');
      check(room.seats.some(player=>player.user===member.user),403,'You are no longer in this lobby.');
      check(!isClosed(room),410,room.run?.abandoned?'The host abandoned this run.':'The host closed this lobby.');
      const hovers=roomHovers(room);
      const connections=roomConnections(room.id,room.seats.map(player=>player.user),member.user);
      const reportConnections=url.searchParams.has('connections')&&
        url.searchParams.get('connections')!==JSON.stringify(connections);
      if (url.searchParams.get('revision')===String(room.revision)&&
          (!url.searchParams.has('ping')||url.searchParams.get('ping')===String(room.ping?.id??0))) {
        if (!url.searchParams.has('hover')||url.searchParams.get('hover')===JSON.stringify(hovers)) {
          return reportConnections?send(200,{connections}):response.writeHead(204).end();
        }
        if (url.searchParams.get('presence')==='1') return send(200,reportConnections?{hovers,connections}:{hovers});
      }
      const snapshot=answer(member,room,hovers);
      snapshot.room.connections=connections;
      return send(200,snapshot);
    } catch (error) {
      if (error.status) return send(error.status,{error:error.message});
      console.error('Myria online request failed',error);
      return send(500,{error:'The room service could not save this request.'});
    }
   }
  handle.closeStore=()=>{clearTimeout(tickTimer);tickTimer=null;pcHistory.stop();local?.close();};
  handle.view=view;
  return handle;
}
