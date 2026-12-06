import { cards, encounterName, encounters, heroes, relics } from './content.js?v=v449';
import { abilitiesOnActivate, stanceTriggers, startOfTurnAbilities } from './effects-2027.js?v=v23.45';
import { replayForSeat } from './run-replay.js?v=v450';
import { runId } from './seed.js';
import { summarizePhaseTiming } from './run-stats.js?v=v20';

export const runDevices={computer:'Computer',mobile:'Mobile'};
export const isRunDevice=value=>typeof value==='string'&&Object.hasOwn(runDevices,value);

// Use the v478 commit time as a cutoff so a run started on an old build
// and finished with live attribution cannot have the same credit moved twice.
const attackCreditCutoff=Date.parse('2026-12-06T02:56:32-05:00');
const creditedTokens=new Map([
  ['keen','tokenGains'],['strength','tokenGains'],['power','tokenGains'],
  ['mark','tokensApplied'],['vulnerable','tokensApplied']
]);
const historicalCreditCache=new WeakMap();

function mayScaleAttackWith(row,token) {
  const card=cards[row.id];
  if (!card) return true;
  const mentions=step=>Array.isArray(step)&&(
    step[0]==='hit'&&(Array.isArray(step[1])&&step[1].flat(Infinity).includes(token)||step[2]?.spend?.[0]===token)||
    step.some(mentions)
  );
  return [card.effects,abilitiesOnActivate[row.id],stanceTriggers[row.id],startOfTurnAbilities[row.id]].some(mentions);
}

function restoreFightAttackCredit(fight,build) {
  if (!fight.cardImpactTracking||!fight.heroTokenImpact||!fight.party?.length) return fight;
  const rowGroups=['cards','relics','heroicUses','basicEnergyUses'];
  const rows=rowGroups.flatMap(group=>fight[group]??[]);
  const originals=new Map();
  for (const [token,field] of creditedTokens) {
    const creators=rows.filter(row=>row.tokensCreated?.[token]>0);
    if (creators.length===1&&creators[0].tokensCreated[token]===(fight[field]?.[token]??0)) {
      originals.set(token,creators[0]);
    }
  }
  const changes=new Map();
  const change=(row,amount)=>changes.set(row,(changes.get(row)??0)+amount);
  for (const [seat,member] of fight.party.entries()) {
    const donors=rows.filter(row=>row.seat===seat&&row.damageByType?.attackToken>0);
    if (!donors.length||!member.heroTokenImpact) continue;
    const bonuses=Object.entries(member.heroTokenImpact).flatMap(([token,impact])=>
      impact.attackdealt>0?[{token,source:originals.get(token),amount:impact.attackdealt}]:[]);
    const recorded=donors.reduce((sum,row)=>sum+row.damageByType.attackToken,0);
    if (recorded!==bonuses.reduce((sum,{amount})=>sum+amount,0)) continue;
    if (donors.some(row=>!(row.damage>=row.damageByType.attackToken))) continue;
    const known=bonuses.filter(({source})=>source);
    if (!known.length) continue;
    const movable=new Map(donors.map(row=>[row,row.damageByType.attackToken]));
    // A fixed-damage attack can benefit from Keen but cannot contribute to a
    // Focus or Mana damage subtotal. Keep those bonuses on their sole possible attack.
    const reconciled=bonuses.filter(({source})=>!source).every(({token,amount})=>{
      const possible=donors.length===1?donors:build>=453&&['focus','mana'].includes(token)
        ?donors.filter(row=>mayScaleAttackWith(row,token)):[];
      const [row]=possible;
      if (possible.length!==1||movable.get(row)<amount) return false;
      movable.set(row,movable.get(row)-amount);
      return true;
    });
    if (!reconciled) continue;
    for (const {source,amount} of known) change(source,amount);
    for (const [row,amount] of movable) change(row,-amount);
  }
  if (![...changes.values()].some(Boolean)) return fight;
  const result={...fight};
  for (const field of rowGroups) if (fight[field]) {
    result[field]=fight[field].map(row=>{
      const delta=changes.get(row);
      if (!delta) return row;
      return {...row,damage:(row.damage??0)+delta,
        damageByType:{...row.damageByType,attackToken:(row.damageByType?.attackToken??0)+delta}};
    });
  }
  return result;
}

export function restoreHistoricalAttackCredit(run) {
  const detail=run.detail;
  const build=Number(/^Beta v(\d+)$/.exec(detail?.build)?.[1]);
  if (!(build>=429&&build<478&&run.finishedAt<attackCreditCutoff)||
      detail.assisted||detail.attackTokenCreditsRestored||!detail.fights?.length) return run;
  if (historicalCreditCache.has(run)) return historicalCreditCache.get(run);
  const fights=detail.fights.map(fight=>restoreFightAttackCredit(fight,build));
  const corrected=fights.some((fight,index)=>fight!==detail.fights[index])
    ?{...run,detail:{...detail,attackTokenCreditsRestored:true,fights}}:run;
  historicalCreditCache.set(run,corrected);
  return corrected;
}

export function onlineAccountSeat(run) {
  if (run.mode!=='online') return null;
  if (Number.isInteger(run.accountSeat)&&run.party[run.accountSeat]) return run.accountSeat;
  const visible=run.party.flatMap((hero,seat)=>Array.isArray(hero.deckIds)?[seat]:[]);
  return visible.length===1?visible[0]:null;
}

export function secondHeroicEnergyHero(hero) {
  const id=hero.secondHeroicEnergyHeroId??hero.heroicIds?.[1]?.id;
  if (Object.hasOwn(heroes,id)) return id;
  const name=hero.heroic?.[1]?.replace(/\+$/,'');
  return name&&Object.keys(heroes).find(id=>heroes[id].energyName===name);
}

export function adventureLogSections(log,events=[],cardAt={},artAt={}) {
  const chronological=[...log].reverse();
  const eventLines=new Map();
  let cursor=chronological.length-1;
  for (const event of [...events].reverse()) {
    let index=event.logIndex;
    if (index===undefined) {
      index=cursor;
      while (index>=0&&chronological[index].replace(/\.$/,'')!==event.label) index--;
    }
    if (index<0) continue;
    cursor=Math.min(cursor,index-1);
    if (!eventLines.has(index)) eventLines.set(index,[]);
    eventLines.get(index).unshift(event);
  }
  const sections=[{title:'Adventure Setup',rows:[],events:[]}];
  const cardLines=new Map();
  for (const [index,line] of chronological.entries()) {
    const title=/^Round \d+ · (Hero|Enemy) Turn$/.test(line)||line==='Defeat'||line==='Victory' ? line
      : line==='Opened the opening draft.'?'Opening Rewards'
      : line==='Opened Rewards.'?'Rewards'
      : line==='Choose the party’s starting ranks.'?'Starting Ranks'
      : line.startsWith('Opened the map at ')?'Map'
      : line.startsWith('Entered ')?'Combat · '+line.slice(8).replace(/\.$/,'')
      : null;
    if (title) {
      sections.push({title,rows:[],events:[]});
      cardLines.clear();
    }
    const section=sections.at(-1);
    if (title!==line) {
      const card=cardAt[index];
      const phrase=card?line.replace(/\.$/,''):line;
      let row=card&&cardLines.get(card.id);
      if (row) row.text+=' · '+phrase;
      else {
        row={text:card?.name&&!phrase.includes(card.name)?card.name+' · '+phrase:phrase,art:[]};
        section.rows.push(row);
        if (card) cardLines.set(card.id,row);
      }
      const art=[card?.art,...(artAt[index]??[]),...(eventLines.get(index)??[]).flatMap(event=>event.art??[])];
      for (const item of art) if (item?.image&&!row.art.some(existing=>existing.image===item.image)) row.art.push(item);
    }
    if (eventLines.has(index)) section.events.push(...eventLines.get(index));
  }
  return sections.filter(section=>section.rows.length||section.title!=='Adventure Setup').reverse().map(section=>{
    section.rows.reverse();
    return {...section,lines:section.rows.map(row=>row.text)};
  });
}

export function summarizeRun(run, mode, outcome=run.phase, seat=null, {includeReplay=true,device=run.device}={}) {
  const route = new Map(run.route.flat().map(node=>[node.id,node]));
  const finishedAt = run.finishedAt ?? Date.now();
  return {
    id: runId({...run,finishedAt}),
    seed:run.seed, mode, outcome, finishedAt,...(isRunDevice(device)?{device}:{}),
    ...(mode==='online'&&Number.isInteger(seat)&&run.party[seat]?{accountSeat:seat}:{}),
    durationMs:mode==='offline'?run.elapsedMs:run.startedAt?finishedAt-run.startedAt:null,
    turns:run.stats?.turns,
    campfire:run.campfire,
    route:run.history.map(id=>encounterName(route.get(id))).filter(Boolean),
    lastEncounter:encounterName(run.node),
    party:run.party.map((hero,index)=>({
      id:hero.id, name:heroes[hero.id].name, hp:hero.hp, modifiers:hero.modifiers,
      ...(run.party.length<=2&&hero.heroic[1]?{secondHeroicEnergyHeroId:hero.heroic[1].id}:{}),
      ...(seat===null||seat===index?{
        abilities:hero.deck.map(card=>cards[card.id].name),
        energy:hero.energy.map(id=>relics[id]?.name??'Basic Energy'),
        heroic:hero.heroic.map(source=>heroes[source.id].energyName+(source.upgraded?'+':'')),
        deckIds:hero.deck.map(card=>card.id), energyIds:[...hero.energy], heroicIds:hero.heroic.map(source=>({...source}))
      }:{})
    })),
    ...(run.stats?.detail?{detail:historyDetail(run,seat)}:{}),
    ...(run.replay?{replayAvailable:true,...(includeReplay?{replay:replayForSeat(run.replay,seat)}:{})}:{}),
    rewards:run.log.filter(line=>/ claimed .+ and | resolved /.test(line)).reverse()
  };
}

export function historyDetail(run,seat) {
  const detail=structuredClone(run.stats.detail);
  Object.assign(detail,summarizePhaseTiming(run));
  delete detail.phaseTiming;
  if (run.revealedNodes) {
    const revealed=new Set(run.revealedNodes);
    detail.mapReveals=run.route.flat().filter(node=>revealed.has(node.id))
      .map(({id,encounter,location,depth})=>({id,encounter,location,depth}));
    detail.mapVirtuesSeen=detail.mapReveals
      .map(node=>encounters[node.encounter]?.bonus).filter(Boolean);
  }
  if (seat!==null) {
    const hideDeck=(deck,index)=>{
      if (index===seat||!deck.cards) return;
      deck.cardCount=deck.cards.length;
      deck.energyCount=deck.energy.length;
      delete deck.cards;
      delete deck.energy;
      delete deck.heroic;
    };
    detail.decks.forEach(hideDeck);
    for (const fight of detail.fights) fight.party.forEach(hideDeck);
  }
  const last=detail.fights.at(-1);
  if (last?.result==='ongoing'&&run.combat) {
    last.rounds=run.combat.round;
    last.durationMs=last.startMs===null||run.elapsedMs===undefined?null:Math.max(0,run.elapsedMs-last.startMs);
    last.party.forEach((hero,index)=>{hero.endHp=run.party[index].hp;});
  }
  return detail;
}
