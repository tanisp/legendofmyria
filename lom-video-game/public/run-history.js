import { cards, encounterName, encounters, heroes, negativeTokens, relics } from './content.js?v=v449';
import { abilitiesOnActivate, stanceTriggers, startOfTurnAbilities } from './effects-2027.js?v=v23.45';
import { replayForSeat } from './run-replay.js?v=v556';
import { runId } from './seed.js';
import { recordActionValue, recordCardEffect, recordControl, recordDamage, recordEnemy, recordOverkill, summarizePhaseTiming } from './run-stats.js?v=v607';

// Restores the missing Ease effects verified against the saved v663 replay's
// surviving branch. The original totals guard against reapplying the repair.
const tidecallerRecapRepairs=[
  {encounter:'livingarmor',total:37,hits:[
    ['enemy-19','MA05',2,3],['enemy-18','MA01',2,5],['enemy-16','MA01',2,6],['enemy-16','MA01',1,7,true]
  ]},
  {encounter:'hobgoblin',total:58,hits:[
    ['enemy-135','BG06',2,3],['enemy-135','BG06',2,4],['enemy-136','BG06',2,5],
    ['location',null,2,6,true],['enemy-134','BG06',2,7],['enemy-133','BG06',2,8]
  ],pushes:[2,1]},
  {encounter:'androminusthewarlord',total:106,hits:[
    ['location',null,2,4,true],['enemy-279','BG01+',2,8],['enemy-279','BG01+',2,9]
  ]},
  {encounter:'theheartofcorruption',total:223,hits:[
    ['enemy-474','Z01',2,3],['enemy-473','Z01',2,5],['enemy-643','Z06',2,10],
    ['enemy-456','Z18+',2,12],['enemy-697','Z06',1,14,true]
  ],pushes:[1,1,2]}
];
const repairedTidecallerRecaps=new WeakMap();

export function restoreTidecallerRecap(run) {
  if (run.id!=='3971702016:1797041372335'||run.finishedAt!==1797045209246||
      run.mode!=='offline'||run.detail?.build!=='Beta v663'||run.party.length!==1) return run;
  if (repairedTidecallerRecaps.has(run)) return repairedTidecallerRecaps.get(run);
  const source={type:'hero',id:'tidecaller',seat:0};
  const party=[{id:run.party[0].id,heroic:[{id:source.id}]}];
  const fights=run.detail.fights.map((original,index)=>{
    const repair=tidecallerRecapRepairs[index];
    if (!repair||original.encounter!==repair.encounter||original.damageDealt!==repair.total) return original;
    const fight=structuredClone(original);
    const state={party,node:{location:fight.location},combat:{heroes:[],round:1},stats:{detail:{fights:[fight]}}};
    fight.result='ongoing';
    for (const [id,kind,amount,round,defeated=false] of repair.hits) {
      state.combat.round=round;
      recordDamage(state,{id,kind},amount,source,defeated);
      recordActionValue(state,'Deal True Damage',amount,source.seat);
      if (defeated&&kind) {
        recordEnemy(state,kind,'defeated');
        recordOverkill(state,source,2-amount);
      }
    }
    for (const ranks of repair.pushes??[]) {
      recordActionValue(state,'Push',ranks,source.seat);
      recordControl(state,'enemiesPushed',1,source.seat);
      recordCardEffect(state,source,'enemiesPushed');
      recordCardEffect(state,source,'pushRanks',ranks);
    }
    fight.result=original.result;
    return fight;
  });
  const repaired={...run,detail:{...run.detail,fights}};
  repairedTidecallerRecaps.set(run,repaired);
  return repaired;
}

export const runDevices={computer:'Computer',mobile:'Mobile'};
export const isRunDevice=value=>typeof value==='string'&&Object.hasOwn(runDevices,value);

// Use the v478 commit time as a cutoff so a run started on an old build
// and finished with live attribution cannot have the same credit moved twice.
const attackCreditCutoff=Date.parse('2026-12-06T02:56:32-05:00');
const genericAttackBonuses=new Set(['keen','strength','vulnerable']);
const documentedAttackBonuses=new Set(['keen','strength','power','mark','vulnerable','focus','mana','stealth','blind','weak','bleed','poison']);
const historicalCreditCache=new WeakMap();

function mayScaleAttackWith(row,token) {
  const card=cards[row.id];
  if (!card||!documentedAttackBonuses.has(token)||genericAttackBonuses.has(token)) return true;
  const usesToken=expression=>{
    if (!Array.isArray(expression)) return false;
    const [op,name]=expression;
    if (['per','half-up','stat','enemy-has'].includes(op)) return name===token;
    if (op==='enemy-negatives'||op==='enemy-negative-count') return negativeTokens.includes(token);
    return expression.some(usesToken);
  };
  const mentions=step=>Array.isArray(step)&&(
    step[0]==='hit'&&(usesToken(step[1])||step[2]?.spend?.[0]===token||
      token==='mark'&&step[2]?.markEach||token==='blind'&&step[2]?.blindBonus)||
    step.some(mentions)
  );
  return [card.effects,abilitiesOnActivate[row.id],stanceTriggers[row.id],startOfTurnAbilities[row.id]].some(mentions);
}

function attackTokenSources(fight,rows,build) {
  const sources=new Map();
  for (const token of documentedAttackBonuses) {
    if (build<453&&!['keen','strength','power','mark','vulnerable'].includes(token)) continue;
    const applied=negativeTokens.includes(token);
    // Animated Objects also puts Weak on itself. Older summaries cannot tie that
    // stack to a hit. Likewise, separate applications to enemies from hero gains.
    if (applied&&(fight.heroTokenGains?.[token]>0||token==='weak'&&fight.enemies?.MA01)) continue;
    const total=(applied?fight.tokensApplied:fight.tokenGains)?.[token]??0;
    const creators=rows.filter(row=>row.tokensCreated?.[token]>0);
    if (creators.length===1&&creators[0].tokensCreated[token]===total) sources.set(token,creators[0]);
  }
  return sources;
}

function reserveUnattributedBonuses(donors,bonuses,movable,build) {
  const groups=new Map();
  for (const {token,amount} of bonuses) {
    const possible=donors.filter(row=>build<453||mayScaleAttackWith(row,token));
    const key=possible.map(row=>donors.indexOf(row)).join(',');
    const group=groups.get(key)??{possible,amount:0};
    group.amount+=amount;
    groups.set(key,group);
  }
  while (groups.size) {
    let resolved=false;
    for (const [key,{possible,amount}] of groups) {
      const candidates=possible.filter(row=>movable.get(row)>0);
      const capacity=candidates.reduce((sum,row)=>sum+movable.get(row),0);
      if (amount>capacity) return false;
      if (candidates.length===1) {
        const [row]=candidates;
        movable.set(row,capacity-amount);
      } else if (amount===capacity) {
        for (const row of candidates) movable.set(row,0);
      } else continue;
      groups.delete(key);
      resolved=true;
    }
    if (!resolved) return false;
  }
  return true;
}

function restoreFightAttackCredit(fight,build) {
  if (!fight.cardImpactTracking||!fight.heroTokenImpact||!fight.party?.length) return fight;
  const rowGroups=['cards','relics','heroicUses','basicEnergyUses'];
  const rows=rowGroups.flatMap(group=>fight[group]??[]);
  const originals=attackTokenSources(fight,rows,build);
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
    if (!reserveUnattributedBonuses(donors,bonuses.filter(({source})=>!source),movable,build)) continue;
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

export function keepRunHistory(run,outcome=run.outcome??run.phase) {
  if (outcome!=='abandoned') return true;
  return (run.history??run.route??[]).length>0||
    Boolean((run.detail??run.stats?.detail)?.fights?.some(fight=>fight.result==='won'));
}

export function summarizeRun(run, mode, outcome=run.phase, seat=null, {includeReplay=true,device=run.device,accountNames=[]}={}) {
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
      ...(mode==='online'&&accountNames[index]?{accountName:accountNames[index]}:{}),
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
