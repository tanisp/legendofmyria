import { recordReplayEvidence, replaySource, replayTarget } from './replay-evidence.js?v=v556';

export function freshRunStats() {
  return {schema:5, deckChanges:[], assisted:false, decks:[], drafts:[], virtues:[], fights:[], campfires:[],
    phaseTiming:{startMs:0,entries:[]}};
}

export function deckStats(hero) {
  return {cards:hero.deck.map(card=>card.id), energy:[...hero.energy], heroic:hero.heroic.map(card=>card.id)};
}

const data = state => state.stats?.detail;
const draft = state => data(state)?.drafts.at(-1);
const ongoingFight = state => {
  const current=data(state)?.fights.at(-1);
  return current?.result==='ongoing'?current:null;
};
const automaticSteps=new WeakSet();
export const combatStatsPaused=state=>automaticSteps.has(state);
const fight=state=>combatStatsPaused(state)?null:ongoingFight(state);

export function withoutCombatStats(state,perform) {
  if (combatStatsPaused(state)) return perform();
  automaticSteps.add(state);
  try {
    return perform();
  } finally {
    automaticSteps.delete(state);
  }
}
const playablePhase = run => ['rewards','formation','map','combat'].includes(run.phase);
export function adventureActNumber({phase,depth}) {
  const betweenFights=['rewards','formation','map'].includes(phase);
  return Math.max(1,Math.min(4,depth+(betweenFights?2:1)));
}
const phaseStep = run => run.phase==='rewards'?(run.reward?.locked?'virtues':'draft'):run.phase;
export const phaseTimeLabels = {rewards:'Rewards',map:'Map',combat:'Combat'};
export const enemyRecapTokens = new Set(['weak','blind','vulnerable']);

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

const freshDamage = () => ({attack:0,true:0,token:0,attackToken:0,dotToken:0,ability:0});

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
  recordReplayEvidence(state,{kind:'virtue',field:name,category:origin??'unknown',target:replayTarget(state,state.party[seat]),
    before:before??undefined,after:after??undefined});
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
  recordReplayEvidence(state,{kind:'fight',field:'opened'});
  data(state).fights.push({
    id, encounter, location, depth, alternatives:alternatives.map(node=>({
      id:node.id,encounter:node.encounter,location:node.location
    })),
    startMs:state.elapsedMs??null, result:'ongoing', rounds:0,
    cardFlow:true, abilityUsageTracking:true, energyTracking:true, nonRedActionTracking:true, actionPhaseTracking:true, energyOutsideRed:0, enemiesPushed:0, cardsLostInRed:0, supportTracking:true, areaHitTracking:true, cardImpactTracking:true,
    enemyEffectsTracking:true, locationEffectsTracking:true, enemyMitigationTracking:true, enemyTokensGenerated:0,
    party:state.party.map(hero=>({...deckStats(hero),startHp:hero.hp,damage:0,healed:0,damageDealt:0,overkillDamage:0,kills:0,
      healingGiven:0,overhealing:0,defenseProvided:0,combatDamageByRound:{},combatCursesByRound:{},combatEnemyCursesByRound:{},control:{},unusedEnergy:0,energyCleanupRounds:0,prevented:{},wardBlocks:{},attackCheckDraws:{},
      damageByType:freshDamage(),tokenDamage:{},tokenImpactByType:{},tokenGains:{},tokensApplied:{},tokensConsumed:{},
      heroTokenGains:{},heroTokenPeaks:{},heroTokenUses:{},heroTokenImpact:{},tokensUsed:{},tokensSpent:{},marksConsumed:{},tokenBreakpoints:{},
      tokenPeaks:{},appliedTokenPeaks:{},actionTotals:{}})),
    cards:[], relics:[], enemies:{}, enemyInstances:{}, sources:[], damageDealt:0, overkillDamage:0, damageByType:freshDamage(), tokenDamage:{}, tokenImpactByType:{},
    tokenGains:{}, tokensApplied:{}, tokensConsumed:{}, tokenPeaks:{}, appliedTokenPeaks:{},
    heroTokenGains:{},heroTokenPeaks:{},heroTokenUses:{},heroTokenImpact:{},tokensUsed:{},tokensSpent:{},marksConsumed:{},tokenBreakpoints:{},
    locationStats:{damageTaken:0,damageMitigated:0,defeated:0,bySeat:{},tokensCreated:0,...(location==='CRL3'?{damageToEnemies:0}:{})},
    biggestHit:null, actions:{}, actionTotals:{}
  });
}

export function closeFightStats(state,result) {
  const current=ongoingFight(state);
  if (!current) return;
  recordReplayEvidence(state,{kind:'fight',field:'closed',outcome:result});
  current.result=result;
  current.rounds=state.combat.round;
  current.durationMs=current.startMs===null||state.elapsedMs===undefined?null:Math.max(0,state.elapsedMs-current.startMs);
  current.party.forEach((hero,seat)=>{hero.endHp=state.party[seat].hp;});
}

export function recordEnemy(state,id,field,amount=1) {
  const current=fight(state);
  if (!current) return;
  const enemy=current.enemies[id]??={seen:0,defeated:0,flipped:0};
  enemy[field]=(enemy[field]??0)+amount;
  if (field==='flipped') enemy.seen+=amount;
}

export function recordEnemyInstance(state,enemy) {
  const instances=fight(state)?.enemyInstances;
  if (instances) instances[enemy.id]={kind:enemy.kind,hpLost:0,bySeat:{}};
}

function useRow(current,type,id,seat) {
  const rows=current?.[type];
  if (!rows || !id) return;
  const row=rows.find(entry=>entry.id===id&&entry.seat===seat)??{id,seat};
  if (!rows.includes(row)) rows.push(row);
  return row;
}

export function recordUse(state,type,id,seat,field,amount=1) {
  const row=useRow(fight(state),type,id,seat);
  if (!row) return;
  if (field==='triggered'||field==='activated') {
    recordReplayEvidence(state,{kind:'card-stat',source:{type,id,seat},field,amount});
  }
  row[field]=(row[field]??0)+amount;
}

export function recordControl(state,field,amount,seat) {
  const current=fight(state);
  if (!current||!(amount>0)) return;
  current[field]=(current[field]??0)+amount;
  addCount(current.party[seat],'control',field,amount);
}

export function recordUnusedEnergy(state,seat,amount) {
  const member=fight(state)?.party[seat];
  if (!member) return;
  recordReplayEvidence(state,{kind:'energy-cleanup',target:replayTarget(state,state.party[seat]),amount,
    floating:state.combat.heroes[seat].floating});
  member.unusedEnergy=(member.unusedEnergy??0)+amount;
  member.energyCleanupRounds=(member.energyCleanupRounds??0)+1;
}

// Older runs recorded a Curse moving itself to loss as a Lose Ability action.
export function playedCurseLosses(rows,seat=null) {
  return (rows??[]).reduce((sum,row)=>sum+(
    (seat===null||row.seat===seat)&&(row.id==='curse'||row.id==='corruption')?row.cardsLost??0:0
  ),0);
}

export function heroRunAspects(run,seat,availableEnergy=null) {
  const totals={offense:0,defense:0,control:0,energy:0};
  for (const fight of data(run)?.fights??[]) {
    const member=fight.party[seat];
    if (!member) continue;
    const sumCards=(rows,key)=>rows.reduce((sum,row)=>sum+(row.seat===seat?row[key]??0:0),0);
    const {control,actionTotals}=member;
    const losses=cardLossActions.reduce((sum,name)=>sum+(actionTotals?.[name]?.value??0),0);
    totals.offense+=member.damageDealt??(sumCards(fight.cards,'damage')+sumCards(fight.relics??[],'damage'));
    totals.defense+=(member.defenseProvided??Object.values(member.prevented??{}).reduce((sum,value)=>sum+value,0))+
      (member.healingGiven??actionTotals?.Heal?.value??0);
    totals.control+=(control?.cardsDrawnOutsideRed??(fight.nonRedActionTracking?0:sumCards(fight.cards,'drawnOutsideRed')))+
      (control?.enemiesPushed??0)+(control?.energyOutsideRed??0)+(member.heroTokenGains?.move??member.tokenGains?.move??0)+
      Math.max(0,losses-playedCurseLosses(fight.cards,seat)-(fight.actionPhaseTracking?0:control?.cardsLostInRed??0));
    totals.energy+=sumCards(fight.cards,'energy')+(member.unusedEnergy??0);
  }
  if (availableEnergy!==null) {
    totals.energy+=availableEnergy;
    for (const payment of Object.values(run.combat?.heldCardPayments??{})) {
      if (payment.hero===seat) totals.energy+=payment.floating+payment.sources.length;
    }
  }
  return totals;
}

export function energyCardSource(card,seat) {
  const type=card.type==='heroic'?'hero':card.type==='relic'?'relics':'basicEnergyUses';
  return {type,id:card.id,seat};
}

function cardUseType(state,source) {
  if (['cards','relics','basicEnergyUses'].includes(source?.type)) return source.type;
  if (source?.type==='hero'&&state.party[source.seat]?.heroic?.some(card=>card.id===source.id)) return 'heroicUses';
}

export function recordCardPresence(state,source) {
  const current=fight(state), round=state.combat?.round;
  if (!current||!round) return;
  const type=cardUseType(state,source);
  if (!type) return;
  current[type]??=[];
  const row=useRow(current,type,source.id,source.seat);
  if (!row) return;
  const rounds=row.presentRounds??=[];
  if (!rounds.includes(round)) rounds.push(round);
}

export function recordRoundCardPresence(state) {
  const current=fight(state);
  if (!current) return;
  current.presenceTrackedFromRound??=state.combat.round;
  for (const [seat,actor] of state.combat.heroes.entries()) {
    for (const card of [...actor.draw,...actor.hand,...actor.discard,...actor.played]) recordCardPresence(state,{type:'cards',id:card.id,seat});
    for (const id of actor.energyDeck) recordCardPresence(state,{type:id==='basic'?'basicEnergyUses':'relics',id,seat});
    for (const source of actor.energy) recordCardPresence(state,energyCardSource(source,seat));
  }
}

export function recordCardEffect(state,source,field,amount=1,category,redPhase=false) {
  if (!(amount>0)&&!(field==='overhealing'&&amount===0)) return;
  const current=fight(state), type=cardUseType(state,source);
  if (!current||!type) return;
  current[type]??=[];
  const row=useRow(current,type,source.id,source.seat);
  if (!row) return;
  recordReplayEvidence(state,{kind:'card-stat',source:replaySource(source),field,amount,category,red:Boolean(redPhase)});
  if (category) addCount(row,field,category,amount);
  else {
    row[field]=(row[field]??0)+amount;
    if (!redPhase&&(field==='cardsDrawn'||field==='energyRefreshed')) {
      const outsideRed=field+'OutsideRed';
      row[outsideRed]=(row[outsideRed]??0)+amount;
    }
  }
}

export function recordAbilityPlay(state,seat,id,energy=0) {
  recordUse(state,'cards',id,seat,'played');
  recordUse(state,'cards',id,seat,'energy',energy);
  const row=useRow(fight(state),'cards',id,seat);
  const rank=['front','middle','back'][state.party[seat]?.rank];
  if (row) recordReplayEvidence(state,{kind:'card-play',source:{type:'cards',id,seat},amount:energy,rank});
  if (rank) addCount(row,'playsByRank',rank,1);
  recordActionValue(state,'Play Ability',1,seat);
}

export function recordHealing(state,seat,amount,performer=seat,attempted=amount,source,count=1) {
  const current=fight(state);
  const hero=current?.party[seat], healer=current?.party[performer];
  const unused=Math.max(0,attempted-amount);
  if (current) recordReplayEvidence(state,{kind:'healing',source:replaySource(source)??replayTarget(state,state.party[performer]),
    target:replayTarget(state,state.party[seat]),amount,attempted,count});
  if (hero) hero.healed+=amount;
  if (current?.supportTracking&&healer) {
    healer.healingGiven+=amount;
    healer.overhealing+=unused;
  }
  recordCardEffect(state,source,'healed',amount);
  recordCardEffect(state,source,'overhealing',unused);
  recordIndirectTokenImpact(state,source?.tokenCredits,'healed',amount);
  recordActionValue(state,'Heal',amount,performer,count);
}

export function recordCardDraw(state,{type,id,seat},redPhase,source) {
  // Every draw into hand counts toward the card's usage, including automatic draws.
  const current=ongoingFight(state);
  if (!current?.cardFlow) return;
  if (!type||!id) return;
  current[type]??=[];
  const row=useRow(current,type,id,seat);
  recordReplayEvidence(state,{kind:'card-draw',source:replaySource(source),target:{type,id,seat},amount:1,red:Boolean(redPhase)});
  row.drawn=(row.drawn??0)+1;
  if (type==='cards'&&!redPhase&&!combatStatsPaused(state)) row.drawnOutsideRed=(row.drawnOutsideRed??0)+1;
}

export function recordCardFlow(state,seat,id,field) {
  if (!fight(state)?.cardFlow) return;
  recordReplayEvidence(state,{kind:'card-stat',target:{type:'cards',id,seat},field,amount:1});
  recordUse(state,'cards',id,seat,field);
}

export function recordWardBlock(state,actor,id,amount=1) {
  const current=fight(state);
  if (current?.supportTracking) addCount(current.party[state.combat.heroes.indexOf(actor)],'wardBlocks',id,amount);
}

export function recordAttackCheck(state,seat,result,id,source) {
  const current=fight(state);
  if (!current) return;
  recordReplayEvidence(state,{kind:'attack-check',source:replaySource(source)??replayTarget(state,state.party[seat]),
    target:{type:'main-deck',id},result});
  const hero=current.party[seat];
  if (current.supportTracking&&hero) addCount(hero,'attackCheckDraws',result,1);
}

export function recordAvoidedAttackEffect(state,seat,status,blind,stealth,source) {
  const hero=fight(state)?.party[seat];
  if (!hero||combatStatsPaused(state)) return;
  const causes=[...(blind?['blind']:[]),...(stealth?['stealth']:[])];
  const amount=1/causes.length;
  for (const token of causes) {
    const byToken=(hero.effectsAvoided??={});
    const effects=(byToken[token]??={});
    effects[status]=(effects[status]??0)+amount;
    recordReplayEvidence(state,{kind:'effect-avoided',source:replaySource(source),
      target:replayTarget(state,state.party[seat]),token,field:status,amount});
  }
}

function addCount(row,field,id,amount) {
  if (!row) return;
  const counts=row[field]??={};
  counts[id]=(counts[id]??0)+amount;
}

function fightSource(current,{type,id},seat) {
  const existing=current.sources.find(row=>row.type===type&&row.id===id&&row.seat===seat);
  if (existing) return existing;
  const row={type,id,seat,damage:0,kills:0};
  current.sources.push(row);
  return row;
}

export function recordOpponentEffect(state,source,seat,field,amount) {
  const current=fight(state);
  if (!current||!['enemy','location'].includes(source?.type)||amount<=0) return;
  recordReplayEvidence(state,{kind:'opponent-effect',source:replaySource(source),
    target:replayTarget(state,state.party[seat]),field,amount});
  const row=fightSource(current,source,seat);
  row[field]=(row[field]??0)+amount;
  const member=current.party[seat];
  const round=state.combat?.round;
  if (field==='cursesGiven'&&member?.combatCursesByRound&&round>=1&&round<=5) {
    addCount(member,'combatCursesByRound',round,amount);
    if (source.type==='enemy'&&member.combatEnemyCursesByRound) addCount(member,'combatEnemyCursesByRound',round,amount);
  }
}

const heroGenerated=(source,heroHolder=false)=>source
  ? !['enemy','location'].includes(source.type) : heroHolder;
const spentTokens=new Set(['move','power','focus','mana']);

export function recordToken(state,actor,id,amount,applied,source) {
  const current=fight(state);
  if (!current||!state.combat||amount<=0) return;
  recordReplayEvidence(state,{kind:'token-created',source:replaySource(source),target:replayTarget(state,actor),
    token:id,amount,applied:Boolean(applied)});
  const recipient=state.combat.heroes.indexOf(actor);
  if (source?.type==='location'&&source.id===current.location&&current.locationStats) {
    const location=current.locationStats;
    location.tokensCreated=(location.tokensCreated??0)+amount;
  }
  if (current.enemyTokensGenerated!==undefined&&
      (source?.type==='enemy'||!source&&state.combat.enemies.includes(actor))) {
    current.enemyTokensGenerated+=amount;
  }
  const stack=actor.tokens[id]??actor[id]??0;
  const peak=(row,field)=>{
    if (row?.[field]) row[field][id]=Math.max(row[field][id]??0,stack);
  };
  if (recipient>=0) {
    if (enemyRecapTokens.has(id)) recordOpponentEffect(state,source,recipient,'heroDebuffsApplied',amount);
    addCount(current,'tokenGains',id,amount);
    addCount(current.party[recipient],'tokenGains',id,amount);
    peak(current,'tokenPeaks');
    peak(current.party[recipient],'tokenPeaks');
    if (heroGenerated(source,true)) {
      for (const scope of [current,current.party[recipient]]) {
        if (!scope) continue;
        addCount(scope,'heroTokenGains',id,amount);
        scope.heroTokenPeaks??={};
        const origins=actor[id+'Origins'];
        const heroStack=origins?stack-origins.filter(origin=>!heroGenerated(origin,true)).length:stack;
        scope.heroTokenPeaks[id]=Math.max(scope.heroTokenPeaks[id]??0,heroStack);
      }
      recordActionValue(state,'Gain Token',amount,recipient);
      recordCardEffect(state,source,'tokensCreated',amount,id);
    }
  } else if (applied&&heroGenerated(source,true)) {
    addCount(current,'tokensApplied',id,amount);
    addCount(current.party[source?.seat],'tokensApplied',id,amount);
    peak(current,'appliedTokenPeaks');
    peak(current.party[source?.seat],'appliedTokenPeaks');
    recordActionValue(state,'Apply Token',amount,source?.seat);
    recordCardEffect(state,source,'tokensCreated',amount,id);
  }
}

export function recordConsumed(state,actor,id,consumed=false,performer,usage='used',amount=1,origins=[]) {
  const current=fight(state);
  const holder=state.combat?.heroes.indexOf(actor)??-1;
  const seat=performer??holder;
  if (current) recordReplayEvidence(state,{kind:'token-used',source:replayTarget(state,state.party[seat]),
    target:replayTarget(state,actor),token:id,amount,usage,consumed:Boolean(consumed),
    credits:origins.filter(Boolean).map(replaySource)});
  const sources=origins.length?origins:[null];
  if (current?.heroTokenUses&&(!spentTokens.has(id)||usage==='spent')) {
    for (const source of sources) {
      if (!heroGenerated(source,holder>=0)) continue;
      const credited=current.party[seat>=0?seat:source?.seat];
      if (!credited) continue;
      const count=origins.length?1:amount;
      addCount(current,'heroTokenUses',id,count);
      addCount(credited,'heroTokenUses',id,count);
    }
  }
  if (!current?.tokensConsumed||!(consumed||seat>=0)) return;
  addCount(current,'tokensConsumed',id,amount);
  addCount(current.party[seat],'tokensConsumed',id,amount);
  recordTokenUse(state,seat,id,amount,usage);
  recordActionValue(state,'Consume Token',amount,seat);
}

export function recordTokenUse(state,seat,id,amount=1,usage='used') {
  const current=fight(state);
  if (!current?.party[seat]||amount<=0) return;
  const field=id==='mark'?'marksConsumed':usage==='spent'&&!['power','focus','mana'].includes(id)?'tokensSpent':'tokensUsed';
  addCount(current,field,id,amount);
  addCount(current.party[seat],field,id,amount);
}

export function recordTokenBreakpoints(state,seat,token,amount) {
  const current=fight(state);
  if (!current||amount<=0) return;
  addCount(current,'tokenBreakpoints',token,amount);
  addCount(current.party[seat],'tokenBreakpoints',token,amount);
}

export function recordAction(state,name,amount=1) {
  const current=fight(state);
  if (current?.actions) {
    const actions=current.actions;
    actions[name]=(actions[name]??0)+amount;
  }
}

export const redActionNames=new Set(['Draw','Discard','Refresh Energy','Refresh Ability']);
export const cardLossActions=['Lose Ability','Lose Energy'];

export function recordActionValue(state,name,value,seat,count=1,redPhase=false) {
  const current=fight(state);
  if (!current||(!count&&!value)) return;
  recordReplayEvidence(state,{kind:'action',source:replayTarget(state,state.party[seat]),field:name,
    amount:value,count,red:Boolean(redPhase)});
  if (redPhase&&cardLossActions.includes(name)) recordControl(state,'cardsLostInRed',value,seat);
  for (const scope of [current,current.party[seat]]) {
    if (!scope) continue;
    const row=(scope.actionTotals??={})[name]??={count:0,value:0};
    row.count+=count;
    row.value+=value;
    if (name==='Attack') row.max=Math.max(row.max??0,value);
    if (redActionNames.has(name)&&!redPhase) {
      row.outsideRedCount=(row.outsideRedCount??0)+count;
      row.outsideRedValue=(row.outsideRedValue??0)+value;
    }
  }
}

export function mergeTokenCredits(...groups) {
  return [...new Map(groups.flat().filter(Boolean).map(credit=>[`${credit.id}:${credit.seat}`,credit])).values()];
}

export function recordIndirectTokenImpact(state,credits,field,amount,excluded=[]) {
  const current=fight(state);
  if (!current||!credits?.length||!(amount>0)) return;
  const seen=new Set(excluded);
  const add=(scope,id)=>{
    const impact=(scope.indirectTokenImpact??={})[id]??={};
    impact[field]=(impact[field]??0)+amount;
  };
  for (const {id,seat} of mergeTokenCredits(credits)) {
    const member=current.party[seat];
    if (!member||excluded.includes(id)) continue;
    add(member,id);
    if (!seen.has(id)) add(current,id);
    seen.add(id);
  }
}

export function recordTokenImpact(state,target,token,value,prevented=false,performer,origin='attack',sources=[],covered=[]) {
  const current=fight(state);
  if (!current||!(value>0)) return;
  recordReplayEvidence(state,{kind:'token-impact',source:replayTarget(state,state.party[performer]),
    target:replayTarget(state,target),token,amount:value,category:origin,prevented:Boolean(prevented),
    credits:sources.filter(Boolean).map(replaySource)});
  const recipient=state.party.indexOf(target);
  const hero=recipient>=0;
  const key=prevented?(hero?'preventedForHeroes':'preventedForEnemies'):(hero?'taken':'dealt');
  const row=(current.tokenDamage??={})[token]??={};
  row[key]=(row[key]??0)+value;
  if (prevented&&target.kind) {
    let remaining=value;
    for (const source of sources) {
      if (!remaining) break;
      const saved=token==='tough'?Math.min(1,remaining):remaining;
      recordEnemy(state,source?.type==='enemy'?source.id:target.kind,'damageMitigated',saved);
      remaining-=saved;
    }
    if (remaining>0) recordEnemy(state,target.kind,'damageMitigated',remaining);
  }
  if (prevented&&target.id==='location'&&current.locationStats) {
    current.locationStats.damageMitigated=(current.locationStats.damageMitigated??0)+value;
  }
  if (prevented&&hero&&current.supportTracking) addCount(current.party[recipient],'prevented',token,value);
  if (prevented&&hero&&token==='tough') recordTokenUse(state,recipient,'tough',Math.ceil(value));
  if (prevented&&hero) {
    const heroHeld=token!=='weak'&&token!=='blind';
    let remaining=value;
    for (const source of sources) {
      if (!remaining) break;
      const saved=token==='tough'?Math.min(1,remaining):remaining;
      const defender=current.party[source?.seat??recipient];
      if (defender&&heroGenerated(source,heroHeld)) defender.defenseProvided=(defender.defenseProvided??0)+saved;
      recordCardEffect(state,source,'hpSaved',saved);
      recordCardEffect(state,source,'mitigationByType',saved,['blind','stealth'].includes(token)?'avoided':'blocked');
      recordIndirectTokenImpact(state,source?.tokenCredits,'prevented',saved,[token]);
      remaining-=saved;
    }
    if (remaining>0&&heroHeld) {
      const defender=current.party[recipient];
      defender.defenseProvided=(defender.defenseProvided??0)+remaining;
    }
  }
  const heroStats=current.party[performer];
  if (key==='dealt') addCount(heroStats,'tokenDamage',token,value);
  const heroImpact=(scope,field,amount)=>{
    if (!scope?.heroTokenImpact||amount<=0) return;
    const entry=scope.heroTokenImpact[token]??={};
    entry[field]=(entry[field]??0)+amount;
  };
  if (key==='dealt'&&heroStats) {
    heroImpact(current,origin+'dealt',value);
    heroImpact(heroStats,origin+'dealt',value);
    recordIndirectTokenImpact(state,mergeTokenCredits(...sources.map(source=>source?.tokenCredits)),
      'damage',value,[token,...covered]);
  }
  if (prevented&&hero) {
    const heroHolder=token!=='weak'&&token!=='blind';
    const credited=sources.reduce((sum,source,index)=>sum+(heroGenerated(source,heroHolder)
      ? token==='tough'?Math.max(0,Math.min(1,value-index)):value
      : 0),0);
    heroImpact(current,'prevented',credited);
    heroImpact(current.party[recipient],'prevented',credited);
  }
  if (!prevented) {
    for (const scope of [current,hero?current.party[recipient]:heroStats]) if (scope?.tokenImpactByType) {
      const breakdown=scope.tokenImpactByType[token]??={};
      const field=origin+key;
      breakdown[field]=(breakdown[field]??0)+value;
    }
  }
}

export function recordHit(state,results,source) {
  const current=fight(state);
  if (!current?.actions||!['cards','relics','hero'].includes(source?.type)) return;
  const landed=results.filter(result=>result.hit);
  const fullDamage=result=>result.damage+(result.overkill??0);
  const strongest=landed.reduce((best,result)=>fullDamage(result)>(best?fullDamage(best):0)?result:best,null);
  if (!strongest) return;
  const hit={amount:fullDamage(strongest),overkillDamage:strongest.overkill??0,source,
    target:strongest.target.kind??state.node.location,
    totalDamage:landed.reduce((sum,result)=>sum+fullDamage(result),0),
    totalOverkillDamage:landed.reduce((sum,result)=>sum+(result.overkill??0),0),
    enemiesHit:landed.filter(result=>result.target.kind).length,
    locationsHit:Number(landed.some(result=>result.target.id==='location'))};
  const better=previous=>hit.amount>(previous?.amount??0)||
    hit.amount===previous?.amount&&hit.totalDamage>(previous.totalDamage??previous.amount);
  if (better(current.biggestHit)) current.biggestHit=hit;
  const hero=current.party[source.seat];
  if (hero?.damageDealt!==undefined&&better(hero.biggestHit)) hero.biggestHit=hit;
  if (current.areaHitTracking&&hit.enemiesHit+hit.locationsHit>1) {
    const betterArea=previous=>hit.totalDamage>(previous?.totalDamage??0)||
      hit.totalDamage===previous?.totalDamage&&hit.amount>previous.amount;
    if (betterArea(current.biggestAreaHit)) current.biggestAreaHit=hit;
    if (hero&&betterArea(hero.biggestAreaHit)) hero.biggestAreaHit=hit;
  }
}

export function recordDeckChange(state,seat,id,source) {
  const detail=data(state);
  if (detail) recordReplayEvidence(state,{kind:'deck-change',source:{type:'cards',id:source,seat},
    target:{type:'cards',id,seat},field:'added'});
  if (detail) (detail.deckChanges??=[]).push({seat,id,source,encounter:state.node.encounter,depth:state.node.depth});
}

export function recordOverkill(state,source,amount) {
  if (!(amount>0)||!['cards','relics','status','hero'].includes(source?.type)) return;
  const current=fight(state);
  if (!current) return;
  recordReplayEvidence(state,{kind:'overkill',source:replaySource(source),amount});
  current.overkillDamage=(current.overkillDamage??0)+amount;
  const hero=current.party[source.seat];
  if (hero) hero.overkillDamage=(hero.overkillDamage??0)+amount;
}

export function recordDamage(state,target,amount,source,defeated=false,{
  attack=false,token,tokenBonus=0,tokenDamageSources=[],abilityBonus=false
}={}) {
  const current=fight(state);
  if (!current||!amount) return;
  recordReplayEvidence(state,{kind:'damage',source:replaySource(source),target:replayTarget(state,target),amount,
    category:abilityBonus?'ability':token?'dot':attack?'attack':'true',token,bonus:tokenBonus,defeated:Boolean(defeated)});
  if (token&&!abilityBonus) recordTokenImpact(state,target,token,amount,false,source?.seat,'dot');
  const seat=state.party.indexOf(target);
  if (seat===-1) recordIndirectTokenImpact(state,source?.tokenCredits,'damage',amount,token?[token]:[]);
  const enemy=current.enemyInstances?.[target.id];
  if (enemy) {
    enemy.hpLost+=amount;
    if (Number.isInteger(source?.seat)) enemy.bySeat[source.seat]=(enemy.bySeat[source.seat]??0)+amount;
  }
  if (target.kind&&source?.type==='location'&&source.id===current.location&&current.locationStats) {
    const stats=current.locationStats;
    stats.damageToEnemies=(stats.damageToEnemies??0)+amount;
  }
  if (seat!==-1) {
    const member=current.party[seat];
    member.damage+=amount;
    const round=state.combat?.round;
    if (member.combatDamageByRound&&round>=1&&round<=5&&['enemy','location','status'].includes(source?.type)) {
      addCount(member,'combatDamageByRound',round,amount);
    }
    const row=fightSource(current,source??{type:'other',id:'Unattributed'},seat);
    row.damage+=amount;
    if (defeated) row.kills++;
  }
  if (seat===-1&&current.damageDealt!==undefined&&['cards','relics','status','hero'].includes(source?.type)) {
    current.damageDealt+=amount;
    const hero=current.party[source.seat];
    for (const scope of [current,hero]) if (scope?.damageByType) {
      const kind=abilityBonus?'ability':token?'token':attack?'attack':'true';
      scope.damageByType[kind]=(scope.damageByType[kind]??0)+amount-tokenBonus;
      scope.damageByType.token+=tokenBonus;
      if (scope.damageByType.attackToken!==undefined) {
        scope.damageByType.attackToken+=tokenBonus;
        scope.damageByType.dotToken+=token&&!abilityBonus?amount:0;
      }
    }
    if (hero?.damageDealt!==undefined) {
      hero.damageDealt+=amount;
      if (defeated&&target.kind) {
        hero.kills++;
        const enemy=current.enemies[target.kind]??={seen:0,defeated:0,flipped:0};
        addCount(enemy,'defeatedBy',source.seat,1);
      }
    }
  }
  if (target.id==='location'&&current.locationStats) {
    const location=current.locationStats;
    location.damageTaken+=amount;
    if (defeated) {
      location.defeated=1;
      location.destroyedRound=state.combat.round;
    }
    if (Number.isInteger(source?.seat)) {
      const member=location.bySeat[source.seat]??={damageTaken:0,defeated:0};
      member.damageTaken+=amount;
      if (defeated) member.defeated=1;
    }
  }
  if (seat===-1) {
    // Move the token portion between card rows. Combat and hero totals still
    // describe the actual hit, including any portion whose source is unknown.
    let remainingBonus=tokenBonus;
    for (const {source:origin,amount:bonus} of tokenDamageSources) {
      if (!cardUseType(state,origin)) continue;
      const attributed=Math.min(bonus,remainingBonus);
      recordCardEffect(state,origin,'damage',attributed);
      recordCardEffect(state,origin,'damageByType',attributed,'attackToken');
      remainingBonus-=attributed;
    }
    recordCardEffect(state,source,'damage',amount-tokenBonus+remainingBonus);
    const subtype=abilityBonus?'ability':token?'dotToken':attack?'attack':'true';
    recordCardEffect(state,source,'damageByType',amount-tokenBonus,subtype);
    recordCardEffect(state,source,'damageByType',remainingBonus,'attackToken');
    if (token&&!abilityBonus) recordCardEffect(state,source,'dotDamage',amount);
    if (defeated&&target.kind) recordCardEffect(state,source,'kills');
  }
}

export function recordCampfire(state,before) {
  state.party.forEach((hero,seat)=>recordReplayEvidence(state,{kind:'campfire',target:replayTarget(state,hero),
    amount:hero.hp-before[seat]}));
  data(state)?.campfires.push({
    depth:state.depth, encounter:state.node?.encounter??null, phase:state.phase, elapsedMs:state.elapsedMs??null,
    before, after:state.party.map(hero=>hero.hp)
  });
}
