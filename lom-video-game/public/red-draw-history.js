import {cards} from './content.js?v=v449';

// v472 stopped recording RED card draws. v512 records them again.
export function needsRedDrawBackfill(run) {
  const build=Number(/^Beta v(\d+)$/.exec(run.detail?.build)?.[1]);
  return build>=472&&build<512&&Boolean(run.detail.fights?.length);
}

const fightKey=({depth,encounter,location})=>JSON.stringify([depth,encounter,location]);
const turnNote=/^Round (\d+) · Hero Turn$/;
const drawNote=/^(.+) drew (a card|(\d+) cards)\.$/;

function openingDraws(frame,notes,hero,seat) {
  const actor=frame.party?.[seat];
  if (actor?.id!==hero.id||!Array.isArray(actor.hand)||!actor.hand.every(id=>Object.hasOwn(cards,id))) return null;
  const draws=notes.flatMap(note=>{
    const match=drawNote.exec(note);
    return match?.[1]===hero.name?[Number(match[3]??1)]:[];
  });
  const regular=draws.indexOf(5);
  if (regular<0||regular!==draws.lastIndexOf(5)||draws.reduce((a,b)=>a+b,0)!==actor.hand.length) return null;
  // Vase of Infinity can draw during Refresh, before the regular five-card deal.
  // Later start-of-turn draws are appended to the same hand and already counted separately.
  const refreshDraws=draws.slice(0,regular);
  if (refreshDraws.some(count=>count!==1)||
      refreshDraws.length>(actor.energy??[]).filter(card=>card.id==='R012').length) return null;
  return actor.hand.slice(0,refreshDraws.length+5);
}

export function backfillRedDraws(run,replay=run.replay,seat=null) {
  const eligible=needsRedDrawBackfill(run);
  if (!eligible) return {run,eligible,complete:true,recovered:0};
  if (replay?.version!==1||replay.summary||!Array.isArray(replay.frames)) {
    return {run,eligible,complete:false,recovered:0};
  }
  const fights=run.detail.fights;
  const keys=fights.map(fightKey);
  const unique=new Set(keys.filter((key,index)=>keys.indexOf(key)===index&&keys.lastIndexOf(key)===index));
  const seats=run.party.flatMap((hero,index)=>
    seat!==null&&index!==seat?[]:[{index,hero,unique:run.party.filter(person=>person.name===hero.name).length===1}]);
  const rounds=new Map();
  const uncertain=new Set();
  let previous=null;
  for (const frame of replay.frames) {
    const key=frame.phase==='combat'?fightKey(frame):null;
    if (/^(Undid the previous action|Debug · Restored previous phase)$/.test(frame.title??'')) {
      if (previous) uncertain.add(previous);
      if (key) uncertain.add(key);
    }
    previous=key;
    if (!unique.has(key)||!Number.isInteger(frame.round)||frame.round<1) continue;
    const notes=frame.notes??[];
    const openings=notes.flatMap((note,index)=>{
      const match=turnNote.exec(note);
      return match?[{round:Number(match[1]),index}]:[];
    });
    if (openings.length!==1||openings[0].round!==frame.round) continue;
    if (!rounds.has(key)) rounds.set(key,new Map());
    const entries=rounds.get(key);
    if (entries.has(frame.round)) {
      // A second opening of the same round cannot establish which branch survived.
      entries.set(frame.round,null);
      continue;
    }
    const phaseNotes=notes.slice(openings[0].index+1);
    if (phaseNotes.some(note=>/ (discarded|lost|played) .*cards?\b| (returned .*to hand|put a card on top)/.test(note))) continue;
    entries.set(frame.round,seats.map(({index,hero,unique})=>unique?openingDraws(frame,phaseNotes,hero,index):null));
  }

  let complete=seats.length>0, recovered=0;
  const updated=fights.map((fight,index)=>{
    const key=keys[index];
    const draws=uncertain.has(key)?null:rounds.get(key);
    const counts=new Map();
    for (let round=1;round<=fight.rounds;round++) {
      for (const [position,{index:seat}] of seats.entries()) {
        const hand=draws?.get(round)?.[position];
        if (!hand) {
          complete=false;
          continue;
        }
        if (!counts.has(seat)) counts.set(seat,new Map());
        const totals=counts.get(seat);
        for (const id of hand) totals.set(id,(totals.get(id)??0)+1);
      }
    }
    if (!counts.size) return fight;
    const rows=new Map(fight.cards.map(row=>[`${row.seat}:${row.id}`,row]));
    let changed=false;
    for (const [seat,totals] of counts) for (const [id,red] of totals) {
      const key=`${seat}:${id}`;
      const existing=rows.get(key)??{seat,id};
      const known=existing.drawn??existing.drawnOutsideRed??0;
      // A save resumed under a newer patch can already include some RED draws.
      // Use the greater established total so the backfill can never add those twice.
      const drawn=(existing.drawnOutsideRed??0)+red;
      if (drawn<=known) continue;
      rows.set(key,{...existing,drawn});
      changed=true;
      recovered+=drawn-known;
    }
    return changed?{...fight,cards:[...rows.values()]}:fight;
  });
  return {run:recovered?{...run,detail:{...run.detail,fights:updated}}:run,eligible,complete,recovered};
}

const cache=new WeakMap();
export function restoreHistoricalRedDraws(run) {
  if (!run.replay||!needsRedDrawBackfill(run)) return run;
  if (!cache.has(run)) {
    const seat=run.mode==='online'?run.accountSeat:null;
    const corrected=run.mode==='online'&&!Number.isInteger(seat)?run:backfillRedDraws(run,run.replay,seat).run;
    cache.set(run,corrected);
  }
  return cache.get(run);
}

export function mergeHistoricalRedDraws(run,other) {
  if (!other||!needsRedDrawBackfill(run)||run.detail.build!==other.detail?.build||
      run.finishedAt!==other.finishedAt||run.outcome!==other.outcome) return run;
  const now=run.detail.fights, earlier=other.detail.fights;
  if (now.length!==earlier.length) return run;
  let changed=false;
  const fights=now.map((fight,index)=>{
    const prior=earlier[index];
    if (fightKey(fight)!==fightKey(prior)||fight.result!==prior.result||fight.rounds!==prior.rounds) return fight;
    const rows=new Map(fight.cards.map(row=>[`${row.seat}:${row.id}`,row]));
    let added=false;
    for (const sample of prior.cards) {
      if (!(sample.drawn>(sample.drawnOutsideRed??0))) continue;
      const key=`${sample.seat}:${sample.id}`, row=rows.get(key)??{id:sample.id,seat:sample.seat};
      if (sample.drawn<=(row.drawn??row.drawnOutsideRed??0)) continue;
      rows.set(key,{...row,drawn:sample.drawn});
      added=true;
    }
    if (!added) return fight;
    changed=true;
    return {...fight,cards:[...rows.values()]};
  });
  return changed?{...run,detail:{...run.detail,fights}}:run;
}
