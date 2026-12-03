export function freshRunStats() {
  return {schema:3, deckChanges:[], assisted:false, decks:[], drafts:[], virtues:[], fights:[], campfires:[],
    phaseTiming:{startMs:0,entries:[]}};
}

export function deckStats(hero) {
  return {cards:hero.deck.map(card=>card.id), energy:[...hero.energy], heroic:hero.heroic.map(card=>card.id)};
}

const data = state => state.stats?.detail;
const draft = state => data(state)?.drafts.at(-1);
const fight = state => {
  const current=data(state)?.fights.at(-1);
  return current?.result==='ongoing'?current:null;
};
const playablePhase = run => ['rewards','formation','map','combat'].includes(run.phase);
export function adventureActNumber({phase,depth}) {
  const betweenFights=['rewards','formation','map'].includes(phase);
  return Math.max(1,Math.min(4,depth+(betweenFights?2:1)));
}
const phaseStep = run => run.phase==='rewards'?(run.reward?.locked?'virtues':'draft'):run.phase;
export const phaseTimeLabels = {rewards:'Rewards',map:'Map',combat:'Combat'};

export function phaseTimeRows(entries) {
  const acts=new Map();
  for (const {act,phase,durationMs} of entries??[]) {
    const column=phase==='formation'?'rewards':phase;
    if (!acts.has(act)) acts.set(act,{});
    const row=acts.get(act);
    row[column]=(row[column]??0)+durationMs;
  }
  return [...acts].sort(([a],[b])=>a-b);
}

function phaseEntry(run,startMs,endMs) {
  const act=adventureActNumber(run);
  return {phase:run.phase,step:phaseStep(run),act,durationMs:Math.max(0,endMs-startMs)};
}

export function trackPhaseTiming(previous,next) {
  if (!data(next)||!Number.isFinite(next.elapsedMs)) return;
  const timing=data(previous)?.phaseTiming??{startMs:previous.elapsedMs??next.elapsedMs,entries:[],partial:true};
  if (previous.phase===next.phase&&previous.depth===next.depth&&phaseStep(previous)===phaseStep(next)) {
    data(next).phaseTiming=timing;
    return;
  }
  const entries=playablePhase(previous)?[...timing.entries,phaseEntry(previous,timing.startMs,next.elapsedMs)]:timing.entries;
  data(next).phaseTiming={...timing,startMs:next.elapsedMs,entries};
}

export function summarizePhaseTiming(run,elapsedMs=run.elapsedMs) {
  const timing=run.phaseTiming??data(run)?.phaseTiming;
  if (!timing||!Number.isFinite(elapsedMs)) return;
  return {phaseTimes:playablePhase(run)?[...timing.entries,phaseEntry(run,timing.startMs,elapsedMs)]:timing.entries,
    phaseTimesPartial:Boolean(timing.partial)};
}

const freshDamage = () => ({attack:0,true:0,token:0});

export function openDraftStats(state) {
  if (!data(state)) return;
  data(state).drafts.push({
    depth:state.depth, encounter:state.node?.encounter??null, bonus:state.reward.bonus,
    status:'open', pairs:state.reward.rows.map(row=>row.map(pair=>({id:pair.card.id,virtue:pair.virtue,seat:null}))),
    adds:[], addClosed:false, origins:[]
  });
}

export function claimDraftStats(state) {
  const current=draft(state);
  if (!current) return;
  current.status='claimed';
  current.origins=state.reward.picks.map((picks,seat)=>{
    picks.forEach((column,row)=>{ current.pairs[row%2][column].seat=seat; });
    return [...picks.map(()=> 'pair'),...(current.bonus?['region']:[])];
  });
}

export function openAddStats(state) {
  const current=draft(state);
  if (current && !current.adds.length) current.adds=state.reward.add.map(card=>({id:card.id,seat:null}));
}

export function recordVirtue(state,seat,index,name,{before=null,after=null,addIndex}={}) {
  const current=draft(state);
  if (!current) return;
  const [origin]=current.origins[seat]?.splice(index,1)??[];
  if (name==='Add' && current.adds[addIndex]) current.adds[addIndex].seat=seat;
  data(state).virtues.push({draft:data(state).drafts.length-1,seat,name,origin:origin??'unknown',before,after});
}

export function discardDraftStats(state, rerolled=false) {
  const current=draft(state);
  if (current?.status==='open') current.status=rerolled?'rerolled':'abandoned';
  if (current?.status==='claimed') current.addClosed=true;
}

export function openFightStats(state,alternatives=[]) {
  if (!data(state)) return;
  const {id,encounter,location,depth}=state.node;
  data(state).fights.push({
    id, encounter, location, depth, alternatives:alternatives.map(node=>({
      id:node.id,encounter:node.encounter,location:node.location
    })),
    startMs:state.elapsedMs??null, result:'ongoing', rounds:0,
    party:state.party.map(hero=>({...deckStats(hero),startHp:hero.hp,damage:0,healed:0,damageDealt:0,kills:0,
      damageByType:freshDamage(),tokenDamage:{},tokenGains:{},tokensApplied:{},tokensConsumed:{},actionTotals:{}})),
    cards:[], relics:[], enemies:{}, sources:[], damageDealt:0, damageByType:freshDamage(), tokenDamage:{},
    tokenGains:{}, tokensApplied:{}, tokensConsumed:{}, biggestHit:null, actions:{}, actionTotals:{}
  });
}

export function closeFightStats(state,result) {
  const current=fight(state);
  if (!current) return;
  current.result=result;
  current.rounds=state.combat.round;
  current.durationMs=current.startMs===null||state.elapsedMs===undefined?null:Math.max(0,state.elapsedMs-current.startMs);
  current.party.forEach((hero,seat)=>{hero.endHp=state.party[seat].hp;});
}

export function recordEnemy(state,id,field) {
  const current=fight(state);
  if (!current) return;
  const enemy=current.enemies[id]??={seen:0,defeated:0};
  enemy[field]++;
}

export function recordUse(state,type,id,seat,field,amount=1) {
  const rows=fight(state)?.[type];
  if (!rows || !id) return;
  const row=rows.find(entry=>entry.id===id&&entry.seat===seat)??{id,seat};
  if (!rows.includes(row)) rows.push(row);
  row[field]=(row[field]??0)+amount;
}

export function recordHealing(state,seat,amount,performer=seat) {
  const hero=fight(state)?.party[seat];
  if (hero) hero.healed+=amount;
  recordActionValue(state,'Heal',amount,performer);
}

function addCount(row,field,id,amount) {
  if (!row) return;
  const counts=row[field]??={};
  counts[id]=(counts[id]??0)+amount;
}

export function recordToken(state,actor,id,amount,applied,source) {
  const current=fight(state);
  if (!current||!state.combat||amount<=0) return;
  const recipient=state.combat.heroes.indexOf(actor);
  if (recipient>=0) {
    addCount(current,'tokenGains',id,amount);
    addCount(current.party[recipient],'tokenGains',id,amount);
    if (!['enemy','location'].includes(source?.type)) recordActionValue(state,'Gain Token',amount,recipient);
  } else if (applied) {
    addCount(current,'tokensApplied',id,amount);
    addCount(current.party[source?.seat],'tokensApplied',id,amount);
    recordActionValue(state,'Apply Token',amount,source?.seat);
  }
}

export function recordConsumed(state,actor,id,consumed=false,performer) {
  const current=fight(state);
  const seat=performer??state.combat?.heroes.indexOf(actor);
  if (!current?.tokensConsumed||!(consumed||seat>=0)) return;
  addCount(current,'tokensConsumed',id,1);
  addCount(current.party[seat],'tokensConsumed',id,1);
  recordActionValue(state,'Consume Token',1,seat);
}

export function recordAction(state,name,amount=1) {
  const current=fight(state);
  if (current?.actions) {
    const actions=current.actions;
    actions[name]=(actions[name]??0)+amount;
  }
}

export function recordActionValue(state,name,value,seat,count=1) {
  const current=fight(state);
  if (!current||(!count&&!value)) return;
  for (const scope of [current,current.party[seat]]) {
    if (!scope) continue;
    const row=(scope.actionTotals??={})[name]??={count:0,value:0};
    row.count+=count;
    row.value+=value;
  }
}

export function recordTokenImpact(state,target,token,value,prevented=false,performer) {
  const current=fight(state);
  if (!current||!(value>0)) return;
  const hero=state.party.includes(target);
  const key=prevented?(hero?'preventedForHeroes':'preventedForEnemies'):(hero?'taken':'dealt');
  const row=(current.tokenDamage??={})[token]??={};
  row[key]=(row[key]??0)+value;
  if (key==='dealt') addCount(current.party[performer],'tokenDamage',token,value);
}

export function recordHit(state,amount,source,target) {
  const current=fight(state);
  if (!current?.actions||!amount||!['cards','relics','hero'].includes(source?.type)) return;
  const hit={amount,source,target:target.kind??state.node.location};
  if (amount>(current.biggestHit?.amount??0)) current.biggestHit=hit;
  const hero=current.party[source.seat];
  if (hero?.damageDealt!==undefined&&amount>(hero.biggestHit?.amount??0)) hero.biggestHit=hit;
}

export function recordDeckChange(state,seat,id,source) {
  const detail=data(state);
  if (detail) (detail.deckChanges??=[]).push({seat,id,source,encounter:state.node.encounter});
}

export function recordDamage(state,target,amount,source,defeated=false,{attack=false,token,tokenBonus=0}={}) {
  const current=fight(state);
  if (!current||!amount) return;
  if (token) recordTokenImpact(state,target,token,amount,false,source?.seat);
  const seat=state.party.indexOf(target);
  if (seat!==-1) {
    current.party[seat].damage+=amount;
    const {type,id}=source??{type:'other',id:'Unattributed'};
    const row=current.sources.find(row=>row.type===type&&row.id===id&&row.seat===seat)??{type,id,seat,damage:0,kills:0};
    if (!current.sources.includes(row)) current.sources.push(row);
    row.damage+=amount;
    if (defeated) row.kills++;
  }
  if (seat===-1&&current.damageDealt!==undefined&&['cards','relics','status','hero'].includes(source?.type)) {
    current.damageDealt+=amount;
    const hero=current.party[source.seat];
    for (const scope of [current,hero]) if (scope?.damageByType) {
      const kind=token?'token':attack?'attack':'true';
      scope.damageByType[kind]+=amount-tokenBonus;
      scope.damageByType.token+=tokenBonus;
    }
    if (hero?.damageDealt!==undefined) {
      hero.damageDealt+=amount;
      if (defeated&&target.kind) hero.kills++;
    }
  }
  if (seat===-1&&['cards','relics'].includes(source?.type)) {
    recordUse(state,source.type,source.id,source.seat,'damage',amount);
    if (defeated&&target.kind) recordUse(state,source.type,source.id,source.seat,'kills');
  }
}

export function recordCampfire(state,before) {
  data(state)?.campfires.push({
    depth:state.depth, encounter:state.node?.encounter??null, phase:state.phase, elapsedMs:state.elapsedMs??null,
    before, after:state.party.map(hero=>hero.hp)
  });
}
