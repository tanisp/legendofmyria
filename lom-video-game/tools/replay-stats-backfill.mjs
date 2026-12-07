import {committedReplayEvidence, validReplayEvidence} from '../public/replay-evidence.js';
import {enemies, locations} from '../public/content.js';
import {backfillRedDraws} from '../public/red-draw-history.js';

const buildNumber=run=>Number(/^Beta v(\d+)$/.exec(run.detail?.build)?.[1]);
const fightKey=({depth,encounter,location})=>JSON.stringify([depth,encounter,location]);
const isRewind=frame=>/^(Undid the previous action|Canceled the card action|Debug · (Restored previous phase|jump-encounter|next-phase))$/.test(frame.title);
const flipNote=/^Hit check: .+ · (Hit|Miss|Crit)\.$/;
const flipVisual=/^Hit check · (Hit|Miss|Crit)\.$/;
const attackLine=/^(.+?) (?:hit|missed) /;

function checkedAttacker(notes,index,next,heroNames,opponentNames) {
  for (let i=index+2;i<next;i++) {
    const match=attackLine.exec(notes[i]);
    if (!match) continue;
    const name=match[1];
    if (heroNames.has(name)) return heroNames.get(name);
    if (opponentNames.has(name)) return -1;
    return null;
  }
  return null;
}

function collectCheckDraws(notes,counts,heroNames,opponentNames) {
  const starts=notes.flatMap((line,index)=>flipNote.test(line)?[index]:[]);
  if (notes.filter(line=>flipVisual.test(line)).length!==starts.length) return false;
  return starts.every((start,index)=>{
    const outcome=flipNote.exec(notes[start])[1];
    if (flipVisual.exec(notes[start+1])?.[1]!==outcome) return false;
    const seat=checkedAttacker(notes,start,starts[index+1]??notes.length,heroNames,opponentNames);
    if (seat===null) return false;
    if (seat>=0) {
      const key=outcome.toLowerCase();
      counts[seat][key]=(counts[seat][key]??0)+1;
    }
    return true;
  });
}

function backfillAttackChecks(run) {
  const fights=run.detail.fights;
  const pending=fights.filter(fight=>fight.party.some(member=>member.attackCheckDraws===undefined)).length;
  const result={key:'attack-check-draws',eligible:pending>0,complete:pending===0,recovered:0,fights:0};
  if (!pending) return {run,result};
  const replay=run.replay;
  // Online replay exports can hide notes. A resumed recording can omit earlier combats.
  if (run.mode!=='offline'||replay?.version!==1||replay.partial||replay.summary||!replay.frames?.length) {
    return {run,result};
  }
  const heroNames=new Map(run.party.map((hero,seat)=>[hero.name,seat]));
  const opponentNames=new Set([...Object.values(enemies),...Object.values(locations)].map(actor=>actor.name));
  if (heroNames.size!==run.party.length||run.party.some(hero=>!hero.name||opponentNames.has(hero.name))) return {run,result};

  const samples=new Map();
  let prior=null;
  for (const frame of replay.frames) {
    const key=frame.phase==='combat'?fightKey(frame):null;
    if (key!==prior&&key!==null) {
      const old=samples.get(key);
      if (old) old.uncertain=true;
      else samples.set(key,{counts:run.party.map(()=>({})),opened:frame.round===1,closed:false,uncertain:false});
    }
    if (key!==prior&&prior!==null) samples.get(prior).closed=true;
    const sample=samples.get(prior??key);
    if (sample&&(isRewind(frame)||!Array.isArray(frame.notes)||
        !collectCheckDraws(frame.notes,sample.counts,heroNames,opponentNames))) sample.uncertain=true;
    if (isRewind(frame)&&key!==null) samples.get(key).uncertain=true;
    prior=key;
  }

  const keys=fights.map(fightKey);
  const updated=fights.map((fight,index)=>{
    const key=keys[index], sample=samples.get(key);
    if (!sample?.opened||!sample.closed||sample.uncertain||keys.indexOf(key)!==keys.lastIndexOf(key)||
        !['won','lost'].includes(fight.result)||fight.party.length!==sample.counts.length) return fight;
    // The earlier counters tracked actual attack verdicts, so the buckets may differ.
    // Their total for each hero must match the replay before we trust its icons.
    if (!fight.party.every((member,seat)=>member.attackChecks&&
      Object.values(member.attackChecks).reduce((a,b)=>a+b,0)===
      Object.values(sample.counts[seat]).reduce((a,b)=>a+b,0))) return fight;
    let changed=false;
    const party=fight.party.map((member,seat)=>{
      if (member.attackCheckDraws!==undefined) return member;
      changed=true;
      result.recovered+=Object.values(sample.counts[seat]).reduce((a,b)=>a+b,0);
      return {...member,attackCheckDraws:sample.counts[seat]};
    });
    if (!changed) return fight;
    result.fights++;
    return {...fight,party};
  });
  result.complete=result.fights===pending;
  return {run:result.fights?{...run,detail:{...run.detail,fights:updated}}:run,result};
}

function backfillStructuredCardStats(run) {
  const result={key:'structured-card-stats',eligible:false,complete:true,recovered:0,fights:0};
  if (!run.replay?.frames?.some(frame=>frame.evidence)||
      !run.replay.frames.every(frame=>!frame.evidence||validReplayEvidence(frame.evidence))) return {run,result};

  const cardTypes=new Map([['cards','cards'],['hero','heroicUses'],['relics','relics'],['basicEnergyUses','basicEnergyUses']]);
  const tracked=new Set(['overhealing','readyAtCleanup']);
  const fights=new Map();
  for (const event of committedReplayEvidence(run.replay)) {
    const key=JSON.stringify([event.node,fightKey(event)]);
    if (event.kind==='fight'&&event.field==='opened') {
      if (fights.has(key)) fights.set(key,null);
      else fights.set(key,{rows:new Map(),outcome:null});
    }
    const fight=fights.get(key);
    if (!fight) continue;
    if (event.kind==='fight'&&event.field==='closed') fight.outcome=event.outcome;
    const source=event.source;
    const type=cardTypes.get(source?.type);
    if (fight.outcome||event.kind!=='card-stat'||!tracked.has(event.field)||!type||
        !source.id||!Number.isInteger(source.seat)||source.seat>=run.party.length||
        !Number.isFinite(event.amount)||event.amount<0) continue;
    const rowKey=JSON.stringify([type,source.id,source.seat]);
    const row=fight.rows.get(rowKey)??{id:source.id,seat:source.seat,type,values:{}};
    row.values[event.field]=(row.values[event.field]??0)+event.amount;
    fight.rows.set(rowKey,row);
  }

  const updated=run.detail.fights.map(fight=>{
    const recorded=fights.get(JSON.stringify([fight.id,fightKey(fight)]));
    if (!recorded?.outcome||recorded.outcome!==fight.result) return fight;
    let next=fight;
    for (const {type,id,seat,values} of recorded.rows.values()) {
      const entries=next[type]??[];
      const existing=entries.find(row=>row.id===id&&row.seat===seat);
      const missing=Object.entries(values).filter(([field])=>existing?.[field]===undefined);
      if (!missing.length) continue;
      const row={...existing,id,seat,...Object.fromEntries(missing)};
      next={...next,[type]:existing?entries.map(entry=>entry===existing?row:entry):[...entries,row]};
      result.recovered+=missing.reduce((sum,[,amount])=>sum+amount,0);
    }
    if (next!==fight) result.fights++;
    return next;
  });
  result.eligible=result.fights>0;
  return {run:result.fights?{...run,detail:{...run.detail,fights:updated}}:run,result};
}

const rules=[
  (run)=>{
    const {run:updated,...result}=backfillRedDraws(run,run.replay,run.mode==='online'?run.accountSeat??null:null);
    return {run:updated,result:{key:'red-draws',...result}};
  },
  backfillAttackChecks,
  backfillStructuredCardStats
];

export function auditReplayStats(run) {
  const build=buildNumber(run);
  if (!Number.isInteger(build)||build<446||!run.detail.fights?.length) {
    return {run,results:[],skipped:'outside full tracking'};
  }
  if (run.mode==='online'&&!Number.isInteger(run.accountSeat)) return {run,results:[],skipped:'online seat unknown'};
  const results=[];
  let updated=run;
  for (const rule of rules) {
    const patch=rule(updated);
    updated=patch.run;
    results.push(patch.result);
  }
  return {run:updated,results};
}
