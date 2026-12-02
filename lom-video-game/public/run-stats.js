export function freshRunStats() {
  return {schema:2, deckChanges:[], assisted:false, decks:[], drafts:[], virtues:[], fights:[], campfires:[]};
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
    party:state.party.map(hero=>({...deckStats(hero),startHp:hero.hp,damage:0,healed:0,damageDealt:0,kills:0})),
    cards:[], relics:[], enemies:{}, sources:[], damageDealt:0, tokenGains:{}, tokensApplied:{}, tokensConsumed:{}, biggestHit:null, actions:{}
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

export function recordHealing(state,seat,amount) {
  const hero=fight(state)?.party[seat];
  if (hero) hero.healed+=amount;
}

export function recordToken(state,actor,id,amount,applied) {
  const current=fight(state);
  if (!current||!state.combat||amount<=0) return;
  const field=state.combat.heroes.includes(actor)?'tokenGains':applied?'tokensApplied':null;
  if (!field||!current[field]) return;
  const counts=current[field];
  counts[id]=(counts[id]??0)+amount;
}

export function recordConsumed(state,actor,id,consumed=false) {
  const current=fight(state);
  if (!current?.tokensConsumed||!(consumed||state.combat?.heroes.includes(actor))) return;
  const counts=current.tokensConsumed;
  counts[id]=(counts[id]??0)+1;
}

export function recordAction(state,name,amount=1) {
  const current=fight(state);
  if (current?.actions) {
    const actions=current.actions;
    actions[name]=(actions[name]??0)+amount;
  }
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

export function recordDamage(state,target,amount,source,defeated=false) {
  const current=fight(state);
  if (!current||!amount) return;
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
