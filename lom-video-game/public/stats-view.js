import { cards, enemies, encounters, encounterLabel, faceURL, heroColors, heroes, locations, negativeTokens, regions, relics, virtueFace } from './content.js?v=v449';
import { formatGameVersion } from './patch-notes.js?v=v610';
import { abilityArt, enemyCardArt, energyArt } from './visual-events.js?v=v449';
import { adventureActNumber, cardLossActions, enemyRecapTokens, phaseTimeLabels, phaseTimeRows, playedCurseLosses, redActionNames } from './run-stats.js?v=v674';
import { enemyAttackToken, enemyCanMitigate, enemyGivesCurses, locationCreatesTokens, locationGivesCurses } from './enemy-rules.js?v=v556';
import { isRunDevice, keepRunHistory, onlineAccountSeat, runDevices, secondHeroicEnergyHero } from './run-history.js?v=v556';
import { actionSymbols, abilityTypeHelp } from './player-reference.js?v=v362';
import { pageControls } from './page-controls.js?v=v556';

export const statsTabs = {stats:'Stats',history:'History'};
export const allOnlineMode='online-all';
const outcomes = {victory:'Victory',defeat:'Defeat',abandoned:'Abandoned'};
const finished = run => run.outcome==='victory'||run.outcome==='defeat';
const difficulty = hero => [...(hero.modifiers??[])].sort().join('+')||'normal';
const title = value => value.split('+').map(part=>part[0].toUpperCase()+part.slice(1)).join(' + ');
const total = (list,field) => list.reduce((sum,value)=>sum+(value[field]??0),0);
const mean = values => values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
const percent = (count,base) => base?count/base:null;
const actNames=['I','II','III','IV'];
const statsTrackingStart='Beta v446';
const structuredEventsStart='Beta v519';
const recordedBuild = build => formatGameVersion(build??'legacy');
const buildNumber = build => {
  const match=/^Beta v(\d+)$/.exec(build);
  return match?Number(match[1]):null;
};
const latestBuildFirst = (a,b) => (buildNumber(b)??-1)-(buildNumber(a)??-1)||b.localeCompare(a,undefined,{numeric:true});
const matchesBuild = (build,minimum) => {
  if (!minimum) return true;
  const version=recordedBuild(build);
  const floor=buildNumber(minimum);
  return floor===null?version===minimum:(buildNumber(version)??-1)>=floor;
};
const formatNumber = (value,digits) => value===null||value===undefined?'—':value.toLocaleString(undefined,{maximumFractionDigits:digits});
const number = value => formatNumber(value,1);
// Some metrics already contain a formatted rate or a sample count.
const hasStat = value => typeof value==='number'?Number.isFinite(value)&&value!==0:
  typeof value==='string'&&value.trim()!==''&&!/^(?:—$|0(?:$|[% /]))/.test(value.trim());
const emptyStat = value => hasStat(value)?'':' data-empty-stat';
const statCell = (value,label,content=number(value)) => `<td data-stat-label="${label}">${hasStat(value)?content:''}</td>`;
const time = ms => {
  if (!Number.isFinite(ms)) return '—';
  const seconds=Math.floor(ms/1000);
  return `${Math.floor(seconds/60)}m ${String(seconds%60).padStart(2,'0')}s`;
};
const artFor = (type,id) => {
  if (type==='cards'&&cards[id]) return abilityArt(id);
  if (type==='enemies'&&enemies[id]) return enemyCardArt(id);
  if (type==='relics'&&relics[id]) return energyArt(id);
  if (type==='virtues'&&virtueFace[id]) return {name:id,image:'/assets/virtue/'+virtueFace[id]};
  if (type==='fights'&&encounters[id]) return {name:encounters[id].name,image:encounters[id].hex};
  if (type==='locations'&&locations[id]) return {name:locations[id].name,image:faceURL(locations[id].face)};
  if (type==='heroes'&&heroes[id]) return {name:heroes[id].name,image:'/assets/hero/'+id};
  return {name:id};
};
const cardRef = ref => ref?.type==='card'?artFor('cards',ref.id):
  ref?energyArt(ref.id,ref.upgraded):null;
const encounterName = (id,depth) => encounterLabel(encounters[id]?.name??'Start',depth);
const locationName = id => locations[id]?.name??id;
const bossFaces = new Map(Object.values(encounters).filter(encounter=>encounter.boss).flatMap(({foes})=>
  foes.filter(id=>enemies[id]?.alternate&&enemies[id].hp!==null&&!enemies[id].grey)
    .map(id=>[enemies[id].alternate,id])));
const corruptedHero = Object.keys(enemies).find(id=>enemies[id].name==='Corrupted Hero');
const enemyGroup = id => enemies[id]?.name==='Corrupted Hero'?corruptedHero:bossFaces.get(id)??id;
const enemyTypes=Object.keys(enemies);
const tokenEnemyGroups=new Set(enemyTypes.filter(id=>enemyRecapTokens.has(enemyAttackToken(id))).map(enemyGroup));
const curseEnemyGroups=new Set(enemyTypes.filter(enemyGivesCurses).map(enemyGroup));
const mitigationEnemyGroups=new Set(enemyTypes.filter(enemyCanMitigate).map(enemyGroup));

function opponentStats(fights,seat=null) {
  const enemiesSeen=new Map(), places=new Map();
  const enemy=id=>{
    if (!enemiesSeen.has(id)) enemiesSeen.set(id,{id,seen:0,defeated:0,rounds:0,damage:0,kills:0,tokensApplied:0,cursesGiven:0,effectRounds:0});
    return enemiesSeen.get(id);
  };
  for (const fight of fights) {
    const groups=new Map();
    for (const [id,face] of Object.entries(fight.enemies??{})) {
      const group=enemyGroup(id);
      if (!groups.has(group)) groups.set(group,[]);
      groups.get(group).push({id,...face});
    }
    for (const [group,faces] of groups) {
      const row=enemy(group);
      // Older recaps counted both faces when a boss flipped. Each such encounter has one instance of its boss.
      const paired=Object.hasOwn(enemies[group]??{},'alternate')&&bossFaces.get(enemies[group].alternate)===group;
      row.seen+=paired&&faces.some(face=>face.flipped===undefined)
        ?Math.max(...faces.map(face=>face.seen))
        :faces.reduce((sum,face)=>sum+face.seen-(paired?(face.flipped??0):0),0);
      if (fight.enemyMitigationTracking||faces.some(face=>face.damageMitigated!==undefined)) {
        row.damageMitigated=(row.damageMitigated??0)+total(faces,'damageMitigated');
        row.mitigationRounds=(row.mitigationRounds??0)+(fight.rounds??0);
      }
      if (seat===null) row.defeated+=total(faces,'defeated');
      else if (fight.locationStats) {
        row.defeatsTracked=true;
        row.defeated+=faces.reduce((sum,face)=>sum+(face.defeatedBy?.[seat]??0),0);
      }
    }
    const encountered=new Set(groups.keys());
    const effects=new Set();
    const place=places.get(fight.location)??{id:fight.location,seen:0,locationRounds:0,directDamage:0,kills:0,
      defeated:0,cursesGiven:0,effectRounds:0};
    places.set(fight.location,place);
    place.seen++;
    place.locationRounds+=fight.rounds??0;
    let locationEffectsTracked=fight.locationEffectsTracking;
    if (fight.locationStats) {
      const result=seat===null?fight.locationStats:fight.locationStats.bySeat?.[seat];
      place.defeatsTracked=true;
      place.defeated+=result?.defeated??0;
      if (fight.locationStats.tokensCreated!==undefined) {
        place.tokensCreated=(place.tokensCreated??0)+fight.locationStats.tokensCreated;
      }
      if (fight.locationStats.damageToEnemies!==undefined) {
        place.damageToEnemies=(place.damageToEnemies??0)+fight.locationStats.damageToEnemies;
        place.enemyDamageRounds=(place.enemyDamageRounds??0)+(fight.rounds??0);
      }
    }
    for (const source of fight.sources??[]) {
      let tokensApplied=0;
      if (source.type==='enemy') {
        const group=enemyGroup(source.id);
        encountered.add(group);
        tokensApplied=source.heroDebuffsApplied??(enemyRecapTokens.has(enemyAttackToken(source.id))?(source.tokensApplied??0):0);
        if (tokensApplied||source.cursesGiven) effects.add(group);
      }
      if (source.type==='location'&&source.id===fight.location&&source.cursesGiven) locationEffectsTracked=true;
      if (seat!==null&&source.seat!==seat) continue;
      const row=source.type==='enemy'?enemy(enemyGroup(source.id)):source.type==='location'?places.get(source.id):null;
      if (!row) continue;
      if (source.type==='enemy') {
        row.damage+=source.damage;
        row.tokensApplied+=tokensApplied;
        row.cursesGiven+=source.cursesGiven??0;
      }
      else {
        row.directDamage+=source.damage;
        row.cursesGiven+=source.cursesGiven??0;
      }
      row.kills+=source.kills;
    }
    if (locationEffectsTracked) {
      place.effectsTracked=true;
      place.effectRounds+=fight.rounds??0;
    }
    for (const group of encountered) {
      const row=enemy(group);
      row.rounds+=fight.rounds??0;
      if (fight.enemyEffectsTracking||effects.has(group)) {
        row.effectsTracked=true;
        row.effectRounds+=fight.rounds??0;
      }
    }
  }
  return {enemies:enemiesSeen,locations:places};
}

const runDevice=run=>isRunDevice(run.device)?run.device:'unknown';

const accountOnly=(run,filter)=>run.mode==='online'&&filter.mode!==allOnlineMode;
const filteredParty=(run,filter)=>accountOnly(run,filter)?run.party.filter((_,seat)=>seat===onlineAccountSeat(run)):run.party;

export function filterRuns(runs,filters) {
  const matching=runs.filter(run=>
    keepRunHistory(run)&&
    (filters.abandoned==='include'||run.outcome!=='abandoned')&&
    (!filters.outcome||filters.outcome==='all'||run.outcome===filters.outcome)&&
    (filters.sample==='all'||(filters.sample==='assisted'?run.detail?.assisted:!run.detail?.assisted))&&
    (!filters.mode||run.mode===(filters.mode===allOnlineMode?'online':filters.mode))&&
    (!filters.device||runDevice(run)===filters.device)&&
    (!filters.count||run.party.length===Number(filters.count))&&
    (!filters.hero||filteredParty(run,filters).some(hero=>hero.id===filters.hero||hero.name===heroes[filters.hero]?.name))&&
    (!filters.secondHeroic||run.party.length<=2&&filteredParty(run,filters).some(hero=>secondHeroicEnergyHero(hero)===filters.secondHeroic))&&
    (!filters.difficulty||filteredParty(run,filters).some(hero=>difficulty(hero)===filters.difficulty))&&
    matchesBuild(run.detail?.build,filters.build));
  return filters.runOrder==='device'?matching.sort((a,b)=>runDevice(a).localeCompare(runDevice(b))||
    b.finishedAt-a.finishedAt):matching;
}

function accountFight(fight,seat) {
  const member=fight.party[seat];
  const ownRows=rows=>seat===null?[]:(rows??[]).filter(row=>row.seat===seat).map(row=>({...row,seat:0}));
  const ownHit=key=>{
    const hit=member?.[key]??(seat!==null&&fight[key]?.source?.seat===seat?fight[key]:null);
    return hit?{...hit,source:{...hit.source,seat:0}}:null;
  };
  const tokenIds=new Set([...Object.keys(member?.tokenDamage??{}),...Object.keys(member?.prevented??{})]);
  return {
    id:fight.id,encounter:fight.encounter,location:fight.location,depth:fight.depth,alternatives:fight.alternatives,
    startMs:fight.startMs,result:fight.result,rounds:fight.rounds,durationMs:fight.durationMs,
    ...member,
    cardFlow:Boolean(member&&fight.cardFlow),abilityUsageTracking:Boolean(member&&fight.abilityUsageTracking),
    energyTracking:Boolean(member&&fight.energyTracking),nonRedActionTracking:Boolean(member&&fight.nonRedActionTracking),
    actionPhaseTracking:Boolean(member&&fight.actionPhaseTracking),
    cardImpactTracking:Boolean(member&&fight.cardImpactTracking),
    enemyEffectsTracking:Boolean(member&&fight.enemyEffectsTracking),locationEffectsTracking:Boolean(member&&fight.locationEffectsTracking),
    party:member?[member]:[],cards:ownRows(fight.cards),relics:ownRows(fight.relics),
    heroicUses:ownRows(fight.heroicUses),basicEnergyUses:ownRows(fight.basicEnergyUses),sources:ownRows(fight.sources),
    biggestHit:ownHit('biggestHit'),biggestAreaHit:ownHit('biggestAreaHit'),
    tokenDamage:member?.tokenDamage||member?.prevented?Object.fromEntries([...tokenIds].map(id=>[id,{
      dealt:member.tokenDamage?.[id]??0,preventedForHeroes:member.prevented?.[id]??0
    }])):undefined,
    enemiesPushed:member?.control?member.control.enemiesPushed??0:undefined,
    energyOutsideRed:member?.control?member.control.energyOutsideRed??0:undefined,
    cardsDrawnOutsideRed:member?.control?member.control.cardsDrawnOutsideRed??0:undefined,
    enemyTokensGenerated:fight.enemyTokensGenerated,
    cardsLostInRed:member&&fight.cardsLostInRed!==undefined?member.control?.cardsLostInRed??0:member?.control?.cardsLostInRed,
    enemies:Object.fromEntries(Object.entries(fight.enemies??{}).map(([id,face])=>[id,{
      seen:face.seen,flipped:face.flipped,defeated:face.defeatedBy?.[seat]??0
    }])),
    locationStats:fight.locationStats?{
      ...fight.locationStats.bySeat?.[seat],damageToEnemies:fight.locationStats.damageToEnemies,tokensCreated:fight.locationStats.tokensCreated,
      destroyedRound:fight.locationStats.destroyedRound
    }:undefined
  };
}

function combatActionTotals(fight,seat,name) {
  const scope=seat===null?fight:fight.party[seat];
  const entry=scope?.actionTotals?.[name];
  if (redActionNames.has(name)) {
    return {count:entry?.outsideRedCount??(fight.nonRedActionTracking?0:null),
      value:entry?.outsideRedValue??(fight.nonRedActionTracking?0:null)};
  }
  if (!entry) return scope?.actionTotals?{count:0,value:0}:{};
  if (name==='Lose Ability') {
    const selfLosses=playedCurseLosses(fight.cards,seat);
    if (selfLosses) return {...entry,count:Math.max(0,entry.count-selfLosses),value:Math.max(0,entry.value-selfLosses)};
  }
  if (name!=='Lose Energy'||fight.actionPhaseTracking) return entry;
  // Earlier RED losses were Energy cards, lost one at a time.
  const red=seat===null?fight.cardsLostInRed:scope.control?.cardsLostInRed??(fight.cardsLostInRed==null?null:0);
  return red==null?{}:{count:Math.max(0,entry.count-red),value:Math.max(0,entry.value-red)};
}

function cardsLostOutsideRed(fight,seat) {
  const rows=cardLossActions.map(name=>combatActionTotals(fight,seat,name));
  return rows.some(row=>Number.isFinite(row.value))?total(rows,'value'):null;
}

export function statsRunForFilter(run,filter) {
  if (!accountOnly(run,filter)) return run;
  const seat=onlineAccountSeat(run);
  const {accountSeat,replay,replayAvailable,rewards,detail,...summary}=run;
  const own=rows=>rows?.filter(row=>row.seat===seat&&seat!==null).map(row=>({...row,seat:0}));
  const pick=row=>({...row,seat:row.seat===seat&&seat!==null?0:null});
  const ownSlot=rows=>rows.filter((_,index)=>index===seat);
  return {...summary,partySize:run.party.length,party:filteredParty(run,filter),...(seat!==null?{accountSeat:0}:{}),rewards:[],...(detail?{detail:{
    ...detail,
    decks:ownSlot(detail.decks),
    fights:detail.fights.map(fight=>accountFight(fight,seat)),
    drafts:detail.drafts.map(draft=>({...draft,pairs:draft.pairs.map(row=>row.map(pick)),adds:draft.adds?.map(pick)})),
    virtues:own(detail.virtues),deckChanges:own(detail.deckChanges),
    campfires:detail.campfires.map(fire=>({...fire,before:ownSlot(fire.before),after:ownSlot(fire.after)}))
  }}:{})};
}

function aggregates(runs) {
  const result=Object.fromEntries(['cards','virtues','fights','locations','paths','pathAlternatives',
    'heroes','difficulty','campfires','regions','regionMatchups'].map(type=>[type,new Map()]));
  const row=(type,id,extra={})=>{
    const rows=result[type];
    if (!rows.has(id)) rows.set(id,{id,...extra});
    return rows.get(id);
  };
  const add=(entry,key,n=1)=>{ entry[key]=(entry[key]??0)+n; };
  const score=(entry,run)=>{
    add(entry,'runs');
    if (finished(run)) add(entry,'decided');
    if (run.outcome==='victory') add(entry,'wins');
  };
  const countFight=(entry,fight,mode)=>{
    add(entry,'attempts');
    if (fight.result==='won'||fight.result==='lost') {
      add(entry,'decided');
      if (fight.result==='won') add(entry,'wins');
      add(entry,'rounds',fight.rounds);
      add(entry,'damage',total(fight.party,'damage'));
      if (fight.durationMs!=null) {
        add(entry,mode+'Duration',fight.durationMs);
        add(entry,mode+'Timed');
      }
    }
  };
  const pathKey=node=>node.encounter+'@'+node.location;
  const pathStats=({encounter,location,depth})=>{
    return row('paths',`${depth}:${pathKey({encounter,location})}`,{encounter,location,depth});
  };
  const regionStats=({encounter})=>{
    const region=encounters[encounter]?.region;
    return region?row('regions',region,{fights:[]}):null;
  };
  const combatStats=({encounter,depth})=>{
    return row('fights',`${depth}:${encounter}`,{encounter,depth,fights:[]});
  };
  const trackedVirtueRuns=[];
  for (const run of runs) {
    for (const hero of run.party) score(row('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name),run);
    if ((run.partySize??run.party.length)<=2) {
      const chosen=new Set(run.party.map(secondHeroicEnergyHero).filter(Boolean));
      for (const id of chosen) score(row('heroes',id).secondHeroic??={},run);
    }
    for (const name of new Set(run.party.map(difficulty))) score(row('difficulty',name,{name:title(name)}),run);
    if (!run.campfire&&(run.detail?.campfires?.length===0||!run.detail&&run.campfire===false)) {
      score(row('campfires','unused',{name:'Not Used',art:{name:'Not Used',image:'/assets/campfire'}}),run);
    }
    if (!run.detail) continue;
    const reveals=new Map(), regionsSeen=new Set(), regionsVisited=new Set(), regionalPicks=new Map();
    const offeredByAct=new Map(), pickedByAct=new Map();
    const hexKey=node=>`${node.depth}:${pathKey(node)}`;
    for (const [index,fight] of run.detail.fights.entries()) for (const alternative of [fight,...(fight.alternatives??[])]) {
      const node={...alternative,depth:fight.depth??index};
      reveals.set(hexKey(node),node);
    }
    for (const node of run.detail.mapReveals??[]) reveals.set(hexKey(node),node);
    for (const node of reveals.values()) {
      const region=regionStats(node);
      if (region) {
        regionsSeen.add(region);
        add(region,'offered');
        if (!offeredByAct.has(node.depth)) offeredByAct.set(node.depth,new Set());
        offeredByAct.get(node.depth).add(region.id);
      }
      add(combatStats(node),'offered');
      add(row('locations',node.location),'offered');
      add(pathStats(node),'offered');
    }
    for (const region of regionsSeen) add(region,'runsSeen');
    for (const fire of run.detail.campfires) {
      const timing=fire.depth<0?'At Start':`After fight ${fire.depth+1}`;
      const entry=row('campfires',timing,{depth:fire.depth,art:{name:timing,image:'/assets/campfire'}});
      score(entry,run);
      add(entry,'healed',fire.after.reduce((sum,hp,seat)=>sum+hp-fire.before[seat],0));
    }
    const ownedCards=new Set(),resolvedVirtues=new Set(),virtuePicks=new Map();
    let recordedVirtueChoices=false;
    const deck=entry=>{
      for (const id of entry.cards??[]) ownedCards.add(id);
    };
    run.detail.decks.forEach(deck);
    run.party.forEach(hero=>deck({cards:hero.deckIds}));
    for (const draft of run.detail.drafts) {
      if (draft.status!=='claimed') continue;
      for (const pair of draft.pairs.flat()) {
        const card=row('cards',pair.id), virtue=row('virtues',pair.virtue);
        add(card,'offered'); add(virtue,'offered');
        const act=Number.isInteger(draft.depth)?adventureActNumber({phase:'rewards',depth:draft.depth})-1:null;
        if (act!==null) add(virtue,'offeredAct'+act);
        recordedVirtueChoices=true;
        if (!Number.isInteger(pair.seat)) { add(card,'passed'); add(virtue,'passed'); }
        else {
          add(card,'picked'); add(virtue,'picked'); ownedCards.add(pair.id);
          if (act!==null) add(virtue,'pickedAct'+act);
          virtuePicks.set(pair.virtue,(virtuePicks.get(pair.virtue)??0)+1);
        }
      }
      for (const extra of draft.adds??[]) {
        if (extra.seat===null&&!draft.addClosed) continue;
        const card=row('cards',extra.id);
        add(card,'offered');
        if (extra.seat===null) add(card,'passed');
        else { add(card,'picked'); ownedCards.add(extra.id); }
      }
    }
    for (const use of run.detail.virtues) {
      const entry=row('virtues',use.name);
      add(entry,'resolved');
      if (use.origin==='region') add(entry,'bonus');
      resolvedVirtues.add(use.name);
      for (const ref of [use.before,use.after]) {
        if (ref?.type==='card') ownedCards.add(ref.id);
      }
    }
    for (const [index,record] of run.detail.fights.entries()) {
      const fight=record.depth==null?{...record,depth:index}:record;
      const combat=combatStats(fight);
      const region=regionStats(fight);
      if (region) {
        region.fights.push(fight);
        regionsVisited.add(region);
      }
      const choices=fight.alternatives??[];
      const chosen=choices.find(node=>node.id===fight.id&&node.id!==undefined)??choices.find(node=>pathKey(node)===pathKey(fight));
      if (chosen||fight.alternatives===undefined) {
        add(combat,'picked');
        add(row('locations',fight.location),'picked');
        add(pathStats(fight),'picked');
        if (region) {
          if (!regionalPicks.has(region)) regionalPicks.set(region,new Set());
          regionalPicks.get(region).add(hexKey(fight));
          if (!pickedByAct.has(fight.depth)) pickedByAct.set(fight.depth,new Set());
          pickedByAct.get(fight.depth).add(region.id);
        }
        for (const option of choices) {
          if (option===chosen) continue;
          const key=`${fight.depth}:${pathKey(fight)}>${pathKey(option)}`;
          add(row('pathAlternatives',key,{chosen:fight,passed:{...option,depth:fight.depth}}),'picked');
        }
      }
      combat.fights.push(fight);
      countFight(combat,fight,run.mode);
      const location=row('locations',fight.location);
      (location.fights??=[]).push(fight);
      countFight(location,fight,run.mode);
      countFight(pathStats(fight),fight,run.mode);
      fight.party.forEach(deck);
      addCardFlow(result.cards,fight);

      for (const use of fight.cards) {
        const entry=row('cards',use.id);
        for (const field of ['played','replayed','extraPlays','activated','energy','damage','kills']) add(entry,field,use[field]??0);
        addCardImpact(entry,use,fight);
        ownedCards.add(use.id);
      }
    }
    for (const [depth,offered] of offeredByAct) {
      const picks=pickedByAct.get(depth);
      const selected=picks?.size===1?[...picks][0]:null;
      for (const picked of offered) for (const passed of offered) {
        if (picked===passed) continue;
        const matchup=row('regionMatchups',`${picked}:${passed}`);
        add(matchup,'offered');
        if (picked===selected) add(matchup,'picked');
      }
    }
    for (const region of regionsVisited) score(region,run);
    for (const [region,hexes] of regionalPicks) {
      add(region,'picked',hexes.size);
      add(region,'picked'+hexes.size);
    }
    for (const id of ownedCards) score(row('cards',id),run);
    for (const id of resolvedVirtues) score(row('virtues',id),run);
    if (recordedVirtueChoices&&finished(run)) trackedVirtueRuns.push({run,virtuePicks});
  }
  for (const entry of result.virtues.values()) for (const {run,virtuePicks} of trackedVirtueRuns) {
    const picks=virtuePicks.get(entry.id)??0;
    for (const [bucket,applies] of [[0,picks===0],[2,picks>=2],[3,picks>=3]]) {
      if (!applies) continue;
      add(entry,'decidedPicks'+bucket);
      if (run.outcome==='victory') add(entry,'winsPicks'+bucket);
    }
  }
  const opponents=opponentStats(runs.flatMap(run=>run.detail?.fights??[]));
  for (const [id,place] of opponents.locations) Object.assign(row('locations',id),place);
  return result;
}

const field = (key,label) => ({key,label,get:row=>row[key]??0,format:number});
const average = (key,label,amount,count,format=number) => ({key,label,get:row=>(row[count]??0)?(row[amount]??0)/row[count]:null,format});
const rate = (key,label,amount,count) => ({
  key,label,get:row=>percent(row[amount]??0,row[count]??0),
  format:(value,row)=>value===null?'—':`${number(value*100)}% <small>${row[amount]??0}/${row[count]}</small>`
});
const wins = label => rate('winRate',label,'wins','decided');
const fightColumns = [
  field('attempts','Taken'),field('wins','Won'),wins('Fight win rate'),
  average('avgRounds','Avg rounds','rounds','decided'),average('avgDamage','Avg HP lost','damage','decided'),
  average('avgOffline','Avg offline active','offlineDuration','offlineTimed',time),
  average('avgOnline','Avg online elapsed','onlineDuration','onlineTimed',time)
];
const pathChoiceColumns=[field('offered','Times seen'),field('picked','Times picked')];
const recorded = (key,label) => ({key,label,get:row=>row.defeatsTracked?row[key]:null,format:number});
const enemyMitigationApplies=row=>mitigationEnemyGroups.has(row.id)||row.damageMitigated>0;
const enemyColumns=[field('defeated','Defeated'),field('damage','Damage'),
  average('avgDamage','Damage per round','damage','rounds',value=>formatNumber(value,2)),
  {key:'damageMitigated',label:'Damage mitigated',get:row=>row.damageMitigated,format:number,visible:enemyMitigationApplies},
  {...average('mitigationPerRound','Damage mitigated per round','damageMitigated','mitigationRounds',value=>formatNumber(value,2)),
    visible:enemyMitigationApplies},field('kills','Exhaustions')];
function opponentEffectColumns(key,label,applies) {
  const visible=row=>applies(row.id)||row[key]>0;
  return [
    {key,label,get:row=>row.effectsTracked?row[key]:null,format:number,visible},
    {...average(key+'PerRound',label+' per round',key,'effectRounds',value=>formatNumber(value,2)),visible}
  ];
}
const enemyEffectColumns=[...opponentEffectColumns('tokensApplied','Tokens applied',id=>tokenEnemyGroups.has(id)),
  ...opponentEffectColumns('cursesGiven','Curses given',id=>curseEnemyGroups.has(id))];
const locationDealsDamage=row=>row.id==='UWL3'||row.id==='CRL3'||row.directDamage>0;
const isVilkatrax=row=>row.id==='CRL3';
const otherDamagingLocation=row=>!isVilkatrax(row)&&locationDealsDamage(row);
const locationColumns=[{...recorded('defeated','Destroyed'),get:row=>row.defeatsTracked&&locations[row.id]?.hp!==null?row.defeated:null},
  {...field('directDamage','Damage'),visible:otherDamagingLocation},
  {...average('locationDamagePerRound','Damage per round','directDamage','locationRounds',value=>formatNumber(value,2)),visible:otherDamagingLocation},
  {...field('directDamage','Damage to heroes'),visible:isVilkatrax},
  {...average('heroDamagePerRound','Damage to heroes per round','directDamage','locationRounds',value=>formatNumber(value,2)),visible:isVilkatrax},
  {key:'damageToEnemies',label:'Damage to enemies',get:row=>row.damageToEnemies,format:number,visible:isVilkatrax},
  {...average('enemyDamagePerRound','Damage to enemies per round','damageToEnemies','enemyDamageRounds',value=>formatNumber(value,2)),visible:isVilkatrax},
  {...field('kills','Exhaustions'),visible:locationDealsDamage},
  {key:'tokensCreated',label:'Tokens created',get:row=>row.tokensCreated,format:number,
    visible:row=>locationCreatesTokens(row.id)||row.tokensCreated>0},
  ...opponentEffectColumns('cursesGiven','Curses given',locationGivesCurses)];
const locationThreatColumns=[
  {key:'destructionRate',label:'Destruction rate',get:row=>{
    const tracked=row.fights?.filter(fight=>fight.locationStats?.defeated!=null)??[];
    return percent(tracked.filter(fight=>fight.locationStats.defeated).length,tracked.length);
  },format:value=>value==null?'—':number(value*100)+'%',visible:row=>row.defeatsTracked&&locations[row.id]?.hp!==null},
  {key:'roundsToDestroy',label:'Avg rounds to destroy',get:row=>mean((row.fights??[])
    .map(fight=>fight.locationStats?.destroyedRound).filter(Number.isFinite)),format:number,
    visible:row=>row.fights?.some(fight=>Number.isFinite(fight.locationStats?.destroyedRound))},
  {...average('avgLocationDamage','Avg damage to heroes','directDamage','attempts'),visible:locationDealsDamage},
  {key:'avgLocationEnemyDamage',label:'Avg damage to enemies',get:row=>mean((row.fights??[])
    .map(fight=>fight.locationStats?.damageToEnemies).filter(Number.isFinite)),format:number,visible:isVilkatrax},
  {key:'avgLocationTokens',label:'Avg tokens generated',get:row=>mean((row.fights??[])
    .map(fight=>fight.locationStats?.tokensCreated).filter(Number.isFinite)),format:number,
    visible:row=>locationCreatesTokens(row.id)||row.tokensCreated>0},
  {key:'avgLocationCurses',label:'Avg curses given',get:row=>mean((row.fights??[])
    .filter(fight=>fight.locationEffectsTracking||fight.sources?.some(source=>source.type==='location'&&source.cursesGiven))
    .map(fight=>total((fight.sources??[]).filter(source=>source.type==='location'),'cursesGiven'))),format:number,
    visible:row=>locationGivesCurses(row.id)||row.cursesGiven>0}
];
const cardFlowColumns=[
  {key:'drawn',label:'Drawn',get:row=>row.flowFights?row.drawn:null,format:number},
  field('played','Played'),
  {key:'flowFights',label:'Fights tracked',get:row=>row.flowFights??0,format:number}
];
const cardImpactColumns=[['dotDamage','Poison and Bleed HP'],['hpSaved','HP saved']].map(([key,label])=>({
  key,label,get:row=>row[key]??(row.cardImpactTracked?0:null),format:number
}));
const tables = {
  cards:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    ...cardFlowColumns,field('replayed','Replayed'),field('extraPlays','Extra plays'),field('activated','Activated'),field('damage','HP dealt'),...cardImpactColumns,
    field('kills','Kills'),field('runs','Runs owned'),wins('Win rate owned')],
  paths:[...pathChoiceColumns,rate('pickRate','Choice rate','picked','offered'),...fightColumns],
  fights:[...pathChoiceColumns,...fightColumns],
  locations:[...pathChoiceColumns,...locationColumns,...locationThreatColumns,...fightColumns.slice(1).filter(column=>column.key!=='avgDamage')],
  enemies:[...enemyColumns,...enemyEffectColumns],
  virtues:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    ...actNames.map((act,index)=>rate('pickRateAct'+index,`Act ${act} pick rate`,'pickedAct'+index,'offeredAct'+index)),
    field('bonus','Region resolves'),field('resolved','Resolved'),field('runs','Runs resolved'),wins('Win rate when resolved'),
    ...[[0,'0'],[2,'2+'],[3,'3+']].map(([bucket,label])=>
      rate('winRatePicks'+bucket,`Win rate when picked ${label}`,'winsPicks'+bucket,'decidedPicks'+bucket))],
  heroes:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate'),{
    key:'secondHeroic',label:'Second Heroic Energy',get:row=>row.secondHeroic?.runs??0,
    format:(runs,{secondHeroic})=>runs?[
      `${number(runs)} run${runs===1?'':'s'}`,
      secondHeroic.wins?`${number(secondHeroic.wins)} win${secondHeroic.wins===1?'':'s'}`:'',
      secondHeroic.wins&&secondHeroic.decided?`${number(100*secondHeroic.wins/secondHeroic.decided)}% win rate`:''
    ].filter(Boolean).join(' · '):'—'
  }],
  difficulty:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate')],
  campfires:[field('runs','Runs'),field('healed','HP restored'),
    {...average('avgHeal','Avg HP restored','healed','runs'),get:row=>row.id==='unused'?null:perRound(row.healed,row.runs)},
    wins('Run win rate')]
};

const galleryValues=(row,columns,hideZeros=false)=>columns.filter(column=>!column.visible||column.visible(row))
  .flatMap(column=>{
    const value=column.get(row);
    return hideZeros&&value===0?[]:[[column.label,column.format(value,row)]];
  });

function table(type,entries,options,columns=tables[type]) {
  const {button=label=>label,escape,preview,sort,sortKind,ascending}=options;
  const rows=[...entries.values()].map(row=>({...row,art:row.art??artFor(type,row.id)}));
  const opponent=type==='enemies'||type==='locations';
  const chronological=type==='campfires';
  const customSort=!opponent&&!chronological&&type===sortKind;
  const sortKey=customSort?sort:type==='virtues'?'picked':null;
  const order=columns.find(column=>column.key===sortKey)??columns[0];
  rows.sort((a,b)=>{
    if (chronological) return (a.depth??Infinity)-(b.depth??Infinity);
    const left=order.get(a),right=order.get(b);
    if (left===null||right===null) return Number(left===null)-Number(right===null);
    return (customSort&&ascending?left-right:right-left)||
      (a.name??a.art.name).localeCompare(b.name??b.art.name);
  });
  if (!rows.length) return '<p class="stats-empty">No matching records yet.</p>';
  if (['cards','locations','enemies','virtues'].includes(type)) {
    const sort=button&&!opponent?`<div class="stats-gallery-sort"><label>Sort by <select data-stats-gallery-sort="${type}">
      ${columns.map(column=>`<option value="${column.key}"${column===order?' selected':''}>${column.label}</option>`).join('')}</select></label>
      ${button(sortKind===type&&ascending?'Low to high':'High to low','stats-sort',{
        value:type+':'+order.key,css:'quiet',pressed:sortKind===type&&ascending, label:'Reverse sort direction'
      })}</div>`:'';
    const items=rows.map(row=>({id:row.id,name:row.name??row.art.name,assets:[row.art],count:opponent?row.seen:1,
      values:galleryValues(row,columns,opponent)
    }));
    if (type==='enemies') return [['large','Large enemies'],['small','Small enemies']].map(([size,label])=>{
      const group=items.filter(({id})=>Boolean(enemies[id]?.large)===(size==='large'));
      return group.length?`<section class="stats-enemy-group" data-size="${size}">
        <h3>${label}</h3>${statsGallery(group,options,'enemy')}
      </section>`:'';
    }).join('');
    return sort+statsGallery(items,options,type==='locations'?'location':type==='virtues'?'action':'card-usage');
  }
  columns=columns.filter(column=>rows.some(row=>hasStat(column.get(row))));
  return `<div class="stats-table-wrap"><table class="stats-table stats-responsive-table"><thead><tr><th scope="col">Name</th>
    ${columns.map(column=>`<th scope="col"${!chronological&&column===order?` aria-sort="${type===sortKind&&ascending?'ascending':'descending'}"`:''}>
      ${!chronological&&button?button(column.label+(column===order?(type===sortKind&&ascending?' ↑':' ↓'):''),'stats-sort',{
        value:type+':'+column.key,css:'quiet'
      }):column.label}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row=>`<tr><th scope="row"><span class="stats-entity">${row.art.image?preview(row.art,'stats-thumb'):''}
      ${escape(row.name??row.art.name)}</span></th>
      ${columns.map(column=>{
        const value=column.get(row);
        return statCell(value,column.label,column.format(value,row));
      }).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

function statsValueRows(values,css='') {
  return `<dl class="stats-gallery-values${css?' '+css:''}">${values.map(([label,value,digits])=>
    `<div${emptyStat(value)}><dt>${label}</dt><dd>${typeof value==='string'?value:formatNumber(value,digits??1)}</dd></div>`).join('')}</dl>`;
}

function cardOwnerTags(owners,escape) {
  return owners.length?`<ul class="stats-card-owners" aria-label="Heroes who had this card">
    ${owners.map(({id,name})=>`<li${heroColors[id]?` style="--owner-color:${heroColors[id]}"`:''}>${escape(name)}</li>`).join('')}
  </ul>`:'';
}

function statsGallery(items,{escape,preview},size) {
  const opponent=['enemy','location','combat-enemy'].includes(size);
  const heading=size==='combat-enemy'?'h5':['enemy','token','action'].includes(size)?'h4':'h3';
  const artSize=size==='card-usage'?'card':size==='action'?'token':size==='combat-enemy'?'enemy':size;
  return `<div class="stats-gallery stats-gallery-${size}${opponent?' stats-gallery-opponents':''}">${items.map(({name,assets=[],symbol,values,count=1,owners=[],metricGroups})=>
    `<article class="stats-gallery-item">
      ${assets.some(art=>art.image)?`<div class="stats-gallery-art">${assets.filter(art=>art.image).map(art=>preview?.(art,`stats-asset stats-asset-${artSize}`,count)??'').join('')}</div>`:''}
      ${symbol?`<span class="stats-asset stats-asset-symbol stats-action-glyph" style="--symbol-color:${symbol.color}" aria-hidden="true">${escape(symbol.character)}</span>`:''}
      ${owners.length?`<div class="stats-card-label"><${heading}>${escape(name)}</${heading}>
        ${cardOwnerTags(owners,escape)}</div>`:`<${heading}>${escape(name)}</${heading}>`}
      ${metricGroups?`<div class="stats-card-type-values">${values.length?statsValueRows(values):''}
        ${metricGroups.map(group=>statsValueRows(group,'stats-card-type-metrics')).join('')}</div>`:statsValueRows(values)}
    </article>`).join('')}</div>`;
}

function pathAlternativeStats(entries,{escape,preview}) {
  const path=({encounter,location,depth})=>{
    const combat=artFor('fights',encounter), place=artFor('locations',location);
    return `<div class="stats-entity">${combat.image?preview?.(combat,'stats-thumb')??'':''}
      ${escape(encounterName(encounter,depth))}</div><div class="stats-entity">
      ${place.image?preview?.(place,'stats-thumb')??'':''}${escape(locationName(location))}</div>`;
  };
  return `<div class="stats-table-wrap"><table class="stats-table stats-responsive-table">
    <thead><tr><th scope="col">Picked path</th><th scope="col">Passed path</th><th scope="col">Times picked against</th></tr></thead>
    <tbody>${[...entries.values()].sort((a,b)=>b.picked-a.picked).map(({chosen,passed,picked})=>
      `<tr><td data-stat-label="Picked path">${path(chosen)}</td><td data-stat-label="Passed path">${path(passed)}</td>
        ${statCell(picked,'Times picked against')}</tr>`).join('')}</tbody>
    </table></div>`;
}

const jumpTarget = (id,css='')=>`id="recap-${id}" class="recap-jump-target${css?' '+css:''}" tabindex="-1"`;
const section = (title,body,id) => `<section class="stats-section"><h2${id?' '+jumpTarget(id):''}>${title}</h2>${body}</section>`;

function recapMetrics(items) {
  return `<dl class="stats-metrics recap-metrics">${items.map(([name,value,digits=1,rate])=>
    `<div${emptyStat(value)}><dt>${name}</dt><dd>${formatNumber(value,digits)}${rate==null?'':` <span class="recap-rate">(${formatNumber(rate,2)} per round)</span>`}</dd></div>`
  ).join('')}</dl>`;
}


function phaseTimingTable(runs,aggregate=false) {
  const timings=runs.filter(run=>run.detail?.phaseTimes?.length);
  if (!timings.length) return '<p class="stats-empty">Phase timing is unavailable for these runs.</p>';
  const phases=Object.entries(phaseTimeLabels);
  const steps=[...phases,['total','Total time']];
  const perRun=timings.map(run=>new Map(phaseTimeRows(run.detail.phaseTimes).map(([act,values])=>[
    act,{...values,total:phases.reduce((sum,[phase])=>sum+(values[phase]??0),0)}
  ])));
  const acts=[...new Set(perRun.flatMap(acts=>[...acts.keys()]))].sort((a,b)=>a-b);
  const row=(label,values)=>`<tr><th scope="row">${label}</th>${steps.map(([step,heading])=>{
    const samples=values(step).filter(Number.isFinite);
    const sum=samples.reduce((total,value)=>total+value,0);
    const value=samples.length?time(sum):'—';
    if (aggregate) return statCell(sum,heading,
      `${step==='total'?`<strong>${value}</strong>`:value}<br><small>${time(mean(samples))} avg</small>`);
    return `<td>${step==='total'?`<strong>${value}</strong>`:value}</td>`;
  }).join('')}</tr>`;
  return `${aggregate?`<p class="stats-note">${timings.length} of ${runs.length} filtered runs have phase timing. Averages use runs that reached each phase.</p>`:''}
    ${timings.some(run=>run.detail.phaseTimesPartial)?'<p class="stats-note">Some runs started recording phase time after the adventure began.</p>':''}
    <div class="stats-table-wrap"><table class="stats-table stats-phase-time${aggregate?' stats-responsive-table':''}"><thead><tr><th scope="col">Act</th>${steps.map(([,label])=>
      `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
    ${acts.map(act=>row(actNames[act-1],step=>perRun.map(run=>run.get(act)?.[step]))).join('')}
    ${row('All acts',step=>perRun.map(run=>{
      const samples=[...run.values()].map(row=>row[step]).filter(Number.isFinite);
      return samples.length?samples.reduce((sum,value)=>sum+value,0):undefined;
    }))}</tbody></table></div>`;
}

const damageTypes={attack:'Attack damage',true:'True damage',attackToken:'Attack token damage',dotToken:'DoT token damage',ability:'Ability damage',token:'Unsplit token damage'};
function damageTypeValue(row,id) {
  const damage=row.damageByType;
  if (id!=='token') return damage?.[id];
  return damage?.attackToken===undefined?damage?.token:undefined;
}
function splitDamage(rows,allDamage) {
  const recorded=rows.filter(row=>row.damageByType);
  if (!recorded.length) return [];
  const breakdown=Object.entries(damageTypes).filter(([id])=>recorded.some(row=>id==='token'?damageTypeValue(row,id)>0:
    damageTypeValue(row,id)!==undefined)).map(([id,label])=>[label,recorded.reduce((sum,row)=>sum+(damageTypeValue(row,id)??0),0)]);
  const unclassified=allDamage-breakdown.reduce((sum,[,value])=>sum+value,0);
  return unclassified>0?[...breakdown,['Unclassified damage',unclassified]]:breakdown;
}

function addCardFlow(rows,fight,seat=null) {
  if (!fight.cardFlow&&!fight.abilityUsageTracking) return;
  const uses=fight.cards.filter(use=>seat===null||use.seat===seat);
  const owned=fight.party.flatMap((hero,index)=>seat===null||seat===index?hero.cards??[]:[]);
  for (const id of new Set([...owned,...uses.map(use=>use.id)])) {
    const row=rows.get(id)??{id};
    const entries=uses.filter(use=>use.id===id);
    row.flowFights=(row.flowFights??0)+1;
    row.drawn=(row.drawn??0)+cardDrawTotal(entries);
    if (fight.cardImpactTracking) row.cardImpactTracked=true;
    rows.set(id,row);
  }
}

function addCardImpact(row,use,fight) {
  if (fight.cardImpactTracking) row.cardImpactTracked=true;
  for (const {key} of cardImpactColumns) {
    if (use[key]!==undefined) row[key]=(row[key]??0)+use[key];
  }
}

const abilityUsageFields=[
  ['activated','Times activated'],['energyRefreshed','Energy refreshed'],['cardsLost','Cards lost'],
  ['cardsDiscarded','Cards discarded']
];

function cardTokenTotal(rows,byType,legacy) {
  return rows.reduce((sum,row)=>sum+(row[legacy]??0)+
    Object.values(row[byType]??{}).reduce((count,value)=>count+value,0),0);
}

const cardDrawTotal=uses=>uses.reduce((sum,use)=>sum+(use.drawn??use.drawnOutsideRed??0),0);

function drawsOutsideRed(fights,uses) {
  return fights.some(fight=>fight.abilityUsageTracking)||uses.some(use=>use.drawnOutsideRed>0)
    ?total(uses,'drawnOutsideRed'):null;
}

const recapAbilityTypes=['Aggressive','Tactical','Enhancement','Sustain','Curse'];

function recapCardTypes(run,fights,options,seat=null) {
  const types=[...recapAbilityTypes.slice(0,-1),'Energy','Curse'];
  const rows=new Map(types.map(type=>[type,{
    added:0,drawn:0,played:0,energy:0,activated:0,tokens:0,offensive:0,defensive:0,damage:0,mitigated:0,control:0
  }]));
  const offensiveTokens=new Set([...attackBonusTokens,...dotTokens,'mark']);
  const defensiveTokens=new Set([...avoidanceTokens,...blockingTokens,'ward']);
  const included=index=>seat===null||seat===index;
  const add=(id,type=cards[id]?.type,amount=1)=>{
    const row=rows.get(type);
    if (row) row.added+=amount;
  };
  for (const draft of run.detail.drafts) if (draft.status==='claimed') {
    for (const pick of draft.pairs.flat()) if (Number.isInteger(pick.seat)&&included(pick.seat)) add(pick.id);
  }
  for (const use of run.detail.virtues) {
    if (!included(use.seat)||!use.after||use.name==='Improve') continue;
    add(use.after.id,use.after.type==='card'?cards[use.after.id]?.type:'Energy');
  }
  for (const change of run.detail.deckChanges??[]) if (included(change.seat)) add(change.id);
  const countUsage=(use,type,fight)=>{
    if (!included(use.seat)) return;
    const row=rows.get(type);
    if (!row) return;
    row.drawn+=cardDrawTotal([use]);
    row.played+=use.played??0;
    row.energy+=use.energy??0;
    row.activated+=use.activated??0;
    row.tokens+=cardTokenTotal([use],'tokensCreated','tokensGenerated');
    for (const [token,amount] of Object.entries(use.tokensCreated??{})) {
      if (offensiveTokens.has(token)) row.offensive+=amount;
      if (defensiveTokens.has(token)) row.defensive+=amount;
    }
    row.damage+=use.damage??0;
    row.mitigated+=(use.hpSaved??0)+(use.healed??0);
    if (type==='Curse') return;
    const drawn=use.cardsDrawnOutsideRed??(!fight.nonRedActionTracking&&type!=='Energy'?use.cardsDrawn??0:0);
    const refreshed=use.energyRefreshedOutsideRed??(!fight.nonRedActionTracking&&type!=='Energy'?use.energyRefreshed??0:0);
    row.control+=drawn+refreshed+(use.enemiesPushed??0)+(use.tokensCreated?.move??0)+
      (use.energyPlayedOutsideRed??0)+(use.cardsLost??0);
  };
  for (const fight of fights) {
    const scope=seat===null?fight:fight.party[seat];
    const energy=rowsForSeat([...(fight.basicEnergyUses??[]),...fight.relics,...(fight.heroicUses??[])],seat);
    rows.get('Energy').played+=Math.max(energyCardsPlayed(fight,seat),total(energy,'drawn'));
    add('curse','Curse',scope?.actionTotals?.['Receive Curse']?.value??0);
    for (const use of fight.cards) countUsage(use,cards[use.id]?.type,fight);
    for (const use of energy) countUsage(use,'Energy',fight);
  }
  const rounds=total(fights,'rounds');
  const items=[...rows].flatMap(([type,row])=>{
    const values=nonzeroCardStats([
      ['Added',row.added],['Drawn',row.drawn],['Played',row.played],['Energy spent',row.energy],['Times activated',row.activated],
      ['Tokens generated',row.tokens],['Offensive tokens generated',row.offensive],['Defensive tokens generated',row.defensive]
    ]);
    const aspects=[['Offense',row.damage],['Defense',row.mitigated],['Control',row.control]];
    const metricGroups=[
      aspects,
      aspects.map(([label,value])=>[label+' (per round)',perRound(value,rounds),2]),
      aspects.map(([label,value])=>[label+' (per energy)',perEnergy(value,row.energy),2])
    ].map(nonzeroCardStats).filter(group=>group.length);
    if (!values.length&&!metricGroups.length) return [];
    const source=abilityTypeHelp[type]?.[2];
    const image=type==='Tactical'?'/art/reference/Trait_Tactical.png':
      type==='Energy'?'/assets/back/energy':type==='Curse'?'/assets/curse':source?.image??source;
    return [{name:type,assets:image?[{name:type,image}]:[],values,metricGroups}];
  });
  return items.length?statsGallery(items,options,'action'):'<p>No card type stats recorded.</p>';
}

function abilityUsageCategory(id) {
  const card=cards[id];
  if (card?.type==='Curse') return 'Curses';
  if (card?.core) return 'Core Cards';
  if (card?.family==='Colorless') return 'Starter Cards';
  return 'Main Deck Cards';
}

const coreCardLineages=new Map();
const coreCardIds=Object.keys(cards).filter(id=>cards[id].core);
const coreUpgradeIds=new Set(coreCardIds.map(id=>cards[id].next));
for (const root of coreCardIds.filter(id=>!coreUpgradeIds.has(id))) {
  let tier=0;
  for (let id=root;cards[id]?.core;id=cards[id].next) {
    coreCardLineages.set(id,{root,tier});
    tier++;
  }
}

const abilityLineage = id => coreCardLineages.get(id)?.root??id;

function statsCardAppearances(runs) {
  const maps={ability:new Map(),energy:new Map()};
  for (const run of runs) {
    const seen={ability:new Set(),energy:new Set()};
    const mark=(kind,id,field)=>{
      if (!id) return;
      const key=kind==='ability'?abilityLineage(id):id;
      const row=maps[kind].get(key)??{};
      maps[kind].set(key,row);
      seen[kind].add(key);
      if (kind==='ability'&&(!row.face||coreCardLineages.get(id)?.tier>coreCardLineages.get(row.face)?.tier)) row.face=id;
      if (field) row[field]=(row[field]??0)+1;
      return key;
    };
    const recordDeck=(deck,record=mark)=>{
      for (const id of deck.cards??[]) record('ability',id);
      for (const id of [...(deck.energy??[]),...(deck.heroic??[])]) record('energy',id);
    };
    for (const hero of run.party) recordDeck({
      cards:hero.deckIds,energy:hero.energyIds,heroic:hero.heroicIds?.map(({id})=>id)
        ??(hero.heroic??[]).map(name=>Object.keys(heroes).find(id=>heroes[id].energyName===name.replace(/\+$/,'')))
    });
    const detail=run.detail;
    for (const deck of detail?.decks??[]) recordDeck(deck);
    for (const fight of detail?.fights??[]) {
      const combat={ability:new Set(),energy:new Set()};
      const present=(kind,id)=>{
        const key=mark(kind,id);
        if (key) combat[kind].add(key);
      };
      for (const deck of fight.party) recordDeck(deck,present);
      for (const use of fight.cards) present('ability',use.id);
      for (const use of fightEnergyRows(fight,null)) present('energy',use.id);
      for (const kind of Object.keys(combat)) for (const key of combat[kind]) {
        const row=maps[kind].get(key);
        row.combats=(row.combats??0)+1;
      }
    }
    // Add is stored on the choice and on the resolved Virtue. Match both records by draft and seat.
    const resolvedAdds=new Map();
    const addKey=(draft,seat,id)=>`${draft}:${seat}:${id}`;
    for (const {draft,seat,name,before,after} of detail?.virtues??[]) {
      if (before) mark(before.type==='card'?'ability':'energy',before.id,
        {Alter:'alteredOut',Refine:'removed',Hone:'removed'}[name]);
      if (!after) continue;
      const kind=after.type==='card'?'ability':'energy';
      const field={Add:'added',Alter:'alteredIn',Improve:'upgraded',Discover:'discovered',Hone:'honed'}[name];
      mark(kind,after.id,field);
      if (name==='Add') {
        const key=addKey(draft,seat,after.id);
        resolvedAdds.set(key,(resolvedAdds.get(key)??0)+1);
      }
    }
    for (const [index,draft] of (detail?.drafts??[]).entries()) if (draft.status==='claimed') {
      for (const pick of draft.pairs.flat()) if (Number.isInteger(pick.seat)) mark('ability',pick.id,'drafted');
      for (const pick of draft.adds??[]) if (Number.isInteger(pick.seat)) {
        const key=addKey(index,pick.seat,pick.id);
        const resolved=resolvedAdds.get(key)??0;
        if (resolved) resolvedAdds.set(key,resolved-1);
        else mark('ability',pick.id,'added');
      }
    }
    for (const change of detail?.deckChanges??[]) mark('ability',change.id,'randomlyGained');
    for (const kind of Object.keys(seen)) for (const key of seen[kind]) {
      const row=maps[kind].get(key);
      row.runs=(row.runs??0)+1;
      if (finished(run)) row.decided=(row.decided??0)+1;
      if (run.outcome==='victory') row.wins=(row.wins??0)+1;
    }
  }
  return maps;
}

function cardAppearanceValues(row) {
  if (!row) return [];
  return [['Runs appeared in',row.runs],['Combats present',row.combats??0],
    ['Win rate',row.decided?`${number(100*(row.wins??0)/row.decided)}% (${row.wins??0}/${row.decided})`:'—'],
    ...[
      ['Drafted','drafted'],['Added','added'],['Gained through Alter','alteredIn'],['Randomly gained','randomlyGained'],
      ['Discovered','discovered'],['Gained through Hone','honed'],
      ['Upgraded','upgraded'],['Removed','removed'],['Altered out','alteredOut']
    ].flatMap(([label,key])=>row[key]>0?[[label,row[key]]]:[])
  ];
}

function recapCardOwners(run,seat) {
  if (run.party.length<2) return {};
  const abilities=new Map(), energy=new Map();
  const record=(owners,id,index)=>{
    if (!id||!run.party[index]||seat!==null&&index!==seat) return;
    if (!owners.has(id)) owners.set(id,new Set());
    owners.get(id).add(index);
  };
  const recordAbility=(id,index)=>record(abilities,abilityLineage(id),index);
  const recordEnergy=(id,index)=>record(energy,id,index);
  const recordDeck=(deck,index)=>{
    for (const id of deck.cards??[]) recordAbility(id,index);
    for (const id of [...(deck.energy??[]),...(deck.heroic??[])]) recordEnergy(id,index);
  };
  run.detail.decks?.forEach(recordDeck);
  run.party.forEach((hero,index)=>recordDeck({
    cards:hero.deckIds,energy:hero.energyIds,heroic:hero.heroicIds?.map(({id})=>id)
  },index));
  for (const fight of run.detail.fights) {
    fight.party.forEach(recordDeck);
    for (const use of fight.cards) recordAbility(use.id,use.seat);
    for (const use of [...fight.relics,...(fight.heroicUses??[]),...(fight.basicEnergyUses??[])]) recordEnergy(use.id,use.seat);
  }
  for (const draft of run.detail.drafts) if (draft.status==='claimed') {
    for (const pick of [...draft.pairs.flat(),...(draft.adds??[])]) recordAbility(pick.id,pick.seat);
  }
  for (const use of run.detail.virtues) {
    for (const card of [use.before,use.after]) if (card) {
      (card.type==='card'?recordAbility:recordEnergy)(card.id,use.seat);
    }
  }
  for (const change of run.detail.deckChanges??[]) recordAbility(change.id,change.seat);
  const cardOwners=owners=>cardId=>run.party.flatMap(({id,name},index)=>owners.get(cardId)?.has(index)?[{id,name}]:[]);
  return {abilities:cardOwners(abilities),energy:cardOwners(energy)};
}

const cardUsageSorts=[
  ['played','Played'],['name','Name'],['drawn','Drawn'],['energy','Energy spent'],['damage','Damage dealt'],
  ['mitigated','Damage mitigated'],['tokens','Tokens generated'],['extraPlays','Extra plays']
];
const tokenUsageSorts=[
  ['shape','Shape'],['name','Name'],['generated','Generated'],['gained','Gained'],['applied','Applied to enemies'],
  ['used','Used, spent, or consumed'],['damage','Damage dealt'],['mitigated','Damage mitigated'],['peak','Peak stack']
];

function usageSort(kind,choices,options) {
  const saved=options.statsUsageOrder?.[kind];
  const key=choices.some(([value])=>value===saved?.sort)?saved.sort:choices[0][0];
  const ascending=saved?.sort===key?saved.ascending:key==='name';
  const direction=key==='name'?(ascending?'A to Z':'Z to A'):(ascending?'Low to high':'High to low');
  return {
    controls:`<div class="stats-gallery-sort"><label>Sort by <select data-stats-gallery-sort="${kind}"
      aria-label="Sort ${kind==='ability-usage'?'Ability Cards':'Tokens'} by">
      ${choices.map(([value,label])=>`<option value="${value}"${value===key?' selected':''}>${label}</option>`).join('')}</select></label>
      ${key==='shape'?'':options.button?.(direction,'stats-sort',{
        value:kind+':'+key,css:'quiet',pressed:ascending,label:'Reverse sort direction'
      })??''}</div>`,
    compare:(a,b)=>{
      if (key==='shape') return 0;
      const order=ascending?1:-1;
      if (key==='name') return order*a.name.localeCompare(b.name);
      const left=a.sortValues[key],right=b.sortValues[key];
      if (left==null||right==null) return Number(left==null)-Number(right==null)||a.name.localeCompare(b.name);
      return order*(left-right)||a.name.localeCompare(b.name);
    }
  };
}

function runCardUsage(fights,options,seat=null,owners) {
  const uses=fights.flatMap(fight=>rowsForSeat(fight.cards,seat).map(use=>withCardActionStats(use,fight)));
  const rankTracked=fights.some(fight=>fight.abilityUsageTracking)||uses.some(use=>use.playsByRank);
  const totals=recapMetrics([
    ['Cards played',total(uses,'played')],['Energy spent on cards',total(uses,'energy')],
    ['Cards drawn',fights.some(fight=>fight.cardFlow||fight.abilityUsageTracking)||cardDrawTotal(uses)>0?cardDrawTotal(uses):null],
    ...['Front','Middle','Back'].map(rank=>[
      'Cards played from '+rank,rankTracked?total(uses.map(use=>use.playsByRank??{}),rank.toLowerCase()):null
    ])
  ]);
  const groups=new Map();
  for (const use of uses) {
    const id=abilityLineage(use.id);
    if (!groups.has(id)) groups.set(id,{rows:[],face:use.id});
    const group=groups.get(id);
    group.rows.push(use);
    if (coreCardLineages.get(use.id)?.tier>coreCardLineages.get(group.face)?.tier) group.face=use.id;
  }
  const appearances=options.cardAppearances?.ability;
  for (const [id,{face}] of appearances??[]) {
    if (!groups.has(id)) groups.set(id,{rows:[],face});
    else if (coreCardLineages.get(face)?.tier>coreCardLineages.get(groups.get(id).face)?.tier) groups.get(id).face=face;
  }
  const items=[];
  for (const [id,{rows,face}] of groups) {
    const art=artFor('cards',face);
    const name=coreCardLineages.has(id)?cards[id].name.replace(/ (?:IV|III|II|I)$/,''):art.name;
    const values=cardAppearanceValues(appearances?.get(id)).concat(nonzeroCardStats([
      ['Drawn',cardDrawTotal(rows)],['Played',total(rows,'played')],
      ['Unplayed',total(rows,'removedUnplayed')],
      ['Energy generated',total(rows,'energyGenerated')],...cardEffectValues(rows)
    ]));
    if (values.length) items.push({name,assets:[art],values,owners:owners?.(id),category:abilityUsageCategory(id),sortValues:{
      played:total(rows,'played'),drawn:cardDrawTotal(rows),energy:total(rows,'energy'),damage:total(rows,'damage'),
      mitigated:total(rows,'hpSaved')+total(rows,'healed'),tokens:cardTokenTotal(rows,'tokensCreated','tokensGenerated'),
      extraPlays:total(rows,'extraPlays')
    }});
  }
  const sort=usageSort('ability-usage',cardUsageSorts,options);
  items.sort(sort.compare);
  const sections=['Main Deck Cards','Core Cards','Starter Cards','Curses'].map(category=>{
    const cards=items.filter(item=>item.category===category);
    return cards.length?`<section class="recap-ability-group"><h3>${category}</h3>${statsGallery(cards,options,'card-usage')}</section>`:'';
  }).join('');
  return totals+(sections?sort.controls+sections:'<p>No Ability Cards recorded.</p>');
}

const nonzeroCardStats=values=>values.filter(([,value])=>value>0)
  .map(([label,value,digits])=>[label,formatNumber(value,digits??1)]);

function cardEffectValues(rows) {
  const types=rows.map(row=>row.damageByType??{dotToken:row.dotDamage??0});
  const damageBreakdown=Object.entries(damageTypes).map(([key,label])=>[label,total(types,key)]);
  const dealt=total(rows,'damage');
  const unclassified=dealt-damageBreakdown.reduce((sum,[,value])=>sum+value,0);
  damageBreakdown.push(['Unclassified damage',unclassified]);
  const saved=total(rows,'hpSaved'), healed=total(rows,'healed');
  const mitigation=rows.map(use=>use.mitigationByType??{});
  const blocked=total(mitigation,'blocked'),avoided=total(mitigation,'avoided');
  const mitigationBreakdown=[
    ['Damage blocked',blocked],['Damage avoided',avoided],['HP healed',healed],
    ['Unclassified damage prevented',saved-blocked-avoided]
  ];
  const combined=(label,value,breakdown)=>breakdown.filter(([,amount])=>amount>0).length>1
    ? [[label,value],...breakdown] : breakdown;
  return [
    ...combined('Damage dealt',dealt,damageBreakdown),
    ['Enemies defeated',total(rows,'kills')],
    ...combined('Damage mitigated',saved+healed,mitigationBreakdown),
    ['Unused healing',total(rows,'overhealing')],
    ['Extra plays',total(rows,'extraPlays')],
    ['Cards drawn',total(rows,'cardsDrawn')],['Push ranks',total(rows,'pushRanks')],
    ['Tokens created',cardTokenTotal(rows,'tokensCreated','tokensGenerated')],
    ...abilityUsageFields.map(([key,label])=>[label,total(rows,key)-(key==='cardsLost'?playedCurseLosses(rows):0)]),
    ['Token interactions',total(rows,'breakpointsMet')+cardTokenTotal(rows,'tokensSpentByType','tokensSpent')+
      cardTokenTotal(rows,'tokensConsumedByType','tokensConsumed')]
  ];
}

const rowsForSeat=(rows,seat)=>seat===null?rows:rows.filter(row=>row.seat===seat);
const fightEnergyRows=(fight,seat)=>rowsForSeat([
  ...(fight.basicEnergyUses??[]),...(fight.heroicUses??[]),...fight.relics
],seat);

const energyCardCategory=id=>id==='basic'?'Basics':heroes[id]?'Heroics':relics[id]?'Relics':null;

function withCardActionStats(use,fight,energy=false) {
  if (fight.actionPhaseTracking) return use;
  return {...use,cardsDrawn:use.cardsDrawnOutsideRed,energyRefreshed:use.energyRefreshedOutsideRed,
    ...(energy?{dealt:undefined,refreshed:undefined,triggered:undefined,lost:undefined}:{})};
}

function energyCardsPlayed(fight,seat) {
  const scope=seat===null?fight:fight.party[seat];
  if (fight.actionPhaseTracking) return scope?.actionTotals?.['Play Energy']?.value??0;
  const energy=seat===null?fight.energyOutsideRed:scope?.control?.energyOutsideRed;
  const refreshed=combatActionTotals(fight,seat,'Refresh Energy').value;
  return Number.isFinite(energy)&&Number.isFinite(refreshed)?Math.max(0,energy-refreshed):0;
}

function energyBudget(fights,seat) {
  const spending=[],unused=[],samples=[];
  for (const fight of fights) {
    const cards=rowsForSeat(fight.cards,seat);
    const tracksSpending=fight.abilityUsageTracking||cards.some(card=>Number.isFinite(card.energy));
    if (tracksSpending) spending.push({amount:total(cards,'energy'),rounds:fight.rounds});
    const members=fight.party.filter((_,index)=>seat===null||seat===index);
    const tracked=members.filter(member=>Number.isFinite(member.unusedEnergy));
    if (tracked.length) {
      unused.push({amount:total(tracked,'unusedEnergy'),rounds:Math.max(...tracked.map(member=>member.energyCleanupRounds??0))});
      if (tracksSpending&&tracked.length===members.length) {
        samples.push({fight,amount:total(cards,'energy')+total(tracked,'unusedEnergy'),rounds:fight.rounds});
      }
    }
  }
  const spentTotal=spending.length?total(spending,'amount'):null;
  const unusedTotal=unused.length?total(unused,'amount'):null;
  const available=samples.length?total(samples,'amount'):null;
  return {spending,unused,spentTotal,unusedTotal,available,samples};
}

function runEnergyUsage(fights,options,seat=null,owners) {
  const appearances=options.cardAppearances?.energy;
  const uses=fights.flatMap(fight=>fightEnergyRows(fight,seat).map(use=>{
    const effects=withCardActionStats(use,fight,true);
    return appearances?{...effects,dealt:use.dealt,triggered:use.triggered,refreshed:use.refreshed,lost:use.lost}:effects;
  }));
  const {spending,unused,spentTotal,unusedTotal,available,samples}=energyBudget(fights,seat);
  const totals=recapMetrics([
    ['Total Energy',available],
    ['Energy spent',spentTotal],['Unused Energy',unusedTotal],
    ['Energy per round',perRound(available,total(samples,'rounds')),2],['Energy per combat',perRound(available,samples.length),2],
    ['Energy spent per round',perRound(spentTotal,total(spending,'rounds')),2],
    ['Energy spent per combat',perRound(spentTotal,spending.length),2],
    ['Unused Energy per round',perRound(unusedTotal,total(unused,'rounds')),2],
    ['Unused Energy per combat',perRound(unusedTotal,unused.length),2]
  ]);
  const groups=new Map();
  for (const use of uses) {
    if (!groups.has(use.id)) groups.set(use.id,[]);
    groups.get(use.id).push(use);
  }
  for (const id of appearances?.keys()??[]) if (!groups.has(id)) groups.set(id,[]);
  const items=[];
  for (const [id,rows] of groups) {
    const category=energyCardCategory(id);
    if (!category) continue;
    const art=energyArt(id);
    const values=cardAppearanceValues(appearances?.get(id)).concat(nonzeroCardStats([
      ...(appearances?[
        ['Drawn',cardDrawTotal(rows)],['Played',total(rows,'dealt')],
        ['Unactivated at cleanup',total(rows,'readyAtCleanup')],['Energy generated',total(rows,'energyGenerated')]
      ]:[]),
      ['Times refreshed',total(rows,'refreshed')],
      ['Effects triggered',total(rows,'triggered')],
      ['Times lost',total(rows,'lost')],['Times downgraded',total(rows,'downgraded')],
      ...cardEffectValues(rows)
    ]));
    if (values.length) items.push({name:art.name,assets:[art],values,category,owners:owners?.(id),
      generated:total(rows,'energyGenerated')});
  }
  items.sort((a,b)=>b.generated-a.generated||a.name.localeCompare(b.name));
  if (!items.length) return totals+'<p>No Energy card stats recorded.</p>';
  if (!appearances) return totals+statsGallery(items,options,'card-usage');
  return totals+['Heroics','Relics','Basics'].map(category=>{
    const cards=items.filter(item=>item.category===category);
    return cards.length?`<section class="recap-ability-group"><h3>${category}</h3>${statsGallery(cards,options,'card-usage')}</section>`:'';
  }).join('');
}

const coverage=(rows,key,label)=>{
  const count=rows.filter(row=>typeof key==='function'?key(row):Boolean(row[key])).length;
  return `<p class="stats-note"${emptyStat(count)}>${count} of ${rows.length} fights have ${label} recorded.</p>`;
};
const cardImpactCoverage=fights=>coverage(fights,'cardImpactTracking','per-card token damage and HP saved')+
  '<p class="stats-note">HP dealt includes Poison and Bleed. HP saved counts incoming attack damage prevented by the card’s tokens.</p>';

const bestBy=(rows,key)=>rows.reduce((best,row)=>row[key]>(best?.[key]??0)?row:best,null);
const heroTokenGains=scope=>scope.heroTokenGains??(scope.tokenGains&&Object.fromEntries(
  Object.entries(scope.tokenGains).filter(([id])=>!negativeTokens.includes(id))));

function sourceHighlightStandings(fights,seat=null) {
  const cardTotals=new Map(), tokenTotals=new Map();
  for (const fight of fights) {
    for (const kind of ['cards','relics','heroicUses','basicEnergyUses']) for (const row of fight[kind]??[]) {
      if (seat!==null&&row.seat!==seat) continue;
      const key=kind+':'+row.id;
      const entry=cardTotals.get(key)??{kind,id:row.id,uses:[],plays:0,damage:0,mitigated:0,healed:0,drawn:0,refreshed:0,pushed:0};
      entry.uses.push(row);
      entry.plays+=kind==='cards'?(row.played??0)+(row.replayed??0):withCardActionStats(row,fight,true).dealt??0;
      entry.damage+=row.damage??0;
      entry.mitigated+=row.hpSaved??0;
      entry.healed+=row.healed??0;
      entry.drawn+=row.cardsDrawnOutsideRed??(!fight.nonRedActionTracking&&kind==='cards'?row.cardsDrawn??0:0);
      entry.refreshed+=row.energyRefreshedOutsideRed??(!fight.nonRedActionTracking&&kind==='cards'?row.energyRefreshed??0:0);
      entry.pushed+=row.enemiesPushed??0;
      cardTotals.set(key,entry);
    }
    const scope=seat===null?fight:fight.party[seat];
    if (!scope) continue;
    const damage=scope.tokenDamage??{};
    const impact=scope.heroTokenImpact??scope.tokenImpactByType;
    const prevented=(seat===null?fight.tokenDamage:scope.prevented)??{};
    const indirect=scope.indirectTokenImpact??{};
    const gained=heroTokenGains(scope)??{}, applied=scope.tokensApplied??{};
    for (const id of new Set([damage,impact??prevented,indirect,gained,applied].flatMap(Object.keys))) {
      const entry=tokenTotals.get(id)??{id,damage:0,mitigated:0,gained:0,applied:0,created:0,
        attack:0,dot:0,indirectDamage:0,directMitigation:0,indirectMitigation:0};
      const direct=impact?.[id];
      entry.attack+=direct?.attackdealt??0;
      entry.dot+=direct?.dotdealt??0;
      entry.indirectDamage+=indirect[id]?.damage??0;
      entry.damage+=(impact?(direct?.attackdealt??0)+(direct?.dotdealt??0):
        (seat===null?damage[id]?.dealt:damage[id])??0)+(indirect[id]?.damage??0);
      const directMitigation=(scope.heroTokenImpact?direct?.prevented:
        seat===null?prevented[id]?.preventedForHeroes:prevented[id])??0;
      entry.directMitigation+=directMitigation;
      entry.indirectMitigation+=indirect[id]?.prevented??0;
      entry.mitigated+=directMitigation+(indirect[id]?.prevented??0);
      entry.gained+=gained[id]??0;
      entry.applied+=applied[id]??0;
      entry.created=entry.gained+entry.applied;
      tokenTotals.set(id,entry);
    }
  }
  const cardRows=[...cardTotals.values()].map(row=>({...row,deckControl:Math.max(row.drawn,row.refreshed)}));
  return {cardRows,tokenRows:[...tokenTotals.values()]};
}

function heroHighlightStandings(run,fights,seat) {
  return run.party.flatMap((hero,index)=>{
    if (seat!==null&&index!==seat) return [];
    const turns=fights.flatMap(fight=>{
      const member=fight.party[index];
      if (!member) return [];
      const controls=member.control;
      return [{
        taken:member.damage,
        mitigated:member.defenseProvided??Object.values(member.prevented??{}).reduce((sum,value)=>sum+value,0),
        healed:member.healingGiven??member.actionTotals?.Heal?.value??0,
        drawn:controls?.cardsDrawnOutsideRed??(fight.nonRedActionTracking?0:
          total(fight.cards.filter(card=>card.seat===index),'drawnOutsideRed')),
        pushed:controls?.enemiesPushed??0,
        energy:controls?.energyOutsideRed??0,
        move:heroTokenGains(member)?.move??0,
        cardsLost:cardsLostOutsideRed(fight,index)
      }];
    });
    const mitigated=total(turns,'mitigated'),healed=total(turns,'healed');
    const drawn=total(turns,'drawn'),pushed=total(turns,'pushed'),energy=total(turns,'energy'),move=total(turns,'move');
    return [{
      id:hero.id, name:hero.name, damage:heroPerformance(run,index).damage,
      taken:total(turns,'taken'),tank:mitigated+healed,control:drawn+pushed+energy+move+total(turns,'cardsLost')
    }];
  });
}

function highlightAward({escape,preview,artImage},title,art,values,kind,featured=false,owners=[]) {
  if (!art) return '';
  const picture=art.image&&(kind==='hero'
    ?artImage?.(art,featured?'recap-award-portrait':'recap-hero-portrait',true)
    :preview?.(art,'stats-asset stats-asset-'+(kind==='token'?'token':'card')));
  return `<article class="recap-award${featured?' recap-award-featured':''}"><h4>${title}</h4><div class="recap-award-body">
    ${picture?`<div class="recap-award-art" data-kind="${kind}">${picture}</div>`:''}
    <div class="recap-award-stats"><strong>${escape(art.name)}</strong>${cardOwnerTags(owners,escape)}
    <dl class="stats-gallery-values">${values.filter(([,value])=>hasStat(value)).map(([label,value])=>
      `<div${typeof value==='string'?' class="recap-award-text"':''}><dt>${label}</dt><dd>${typeof value==='string'?escape(value):number(value)}</dd></div>`).join('')}</dl></div>
    </div></article>`;
}

function hitAward(options,title,hit,area=false,owners=[]) {
  if (!hit) return '';
  const {enemiesHit=0,locationsHit=0}=hit;
  const values=[[area?'AOE damage':'Hit damage',area?(hit.totalDamage??hit.amount):hit.amount]];
  const overkill=area?hit.totalOverkillDamage:hit.overkillDamage;
  if (overkill!=null) values.push(['Overkill damage',overkill]);
  values.push(['Target',enemies[hit.target]?.name??locationName(hit.target)]);
  if (area||enemiesHit+locationsHit>1) {
    values.push(['Enemies hit',enemiesHit],['Locations hit',locationsHit]);
    if (!area) {
      values.push(['Total attack damage',hit.totalDamage]);
      if (hit.totalOverkillDamage!=null) values.push(['Total attack overkill',hit.totalOverkillDamage]);
    }
  }
  const art=hit.source.type==='hero'&&heroes[hit.source.id]?energyArt(hit.source.id):artFor(hit.source.type,hit.source.id);
  return highlightAward(options,title,art,values,'card',false,owners);
}

const highlightMetrics=(row,fields)=>fields.map(([label,key])=>[label,row[key]]);

function sourceHighlightAwards(fights,options,seat=null,owners={}) {
  const {cardRows,tokenRows}=sourceHighlightStandings(fights,seat);
  const positive=values=>values.filter(([,value])=>value>0);
  const cardAward=(title,key,fields,extra=()=>[])=>{
    const row=bestBy(cardRows,key);
    const art=row&&(row.kind==='cards'?artFor('cards',row.id):energyArt(row.id));
    const cardOwners=row&&(row.kind==='cards'?owners.abilities?.(abilityLineage(row.id)):owners.energy?.(row.id));
    return highlightAward(options,title,art,row?[...highlightMetrics(row,fields),...extra(row)]:[],'card',false,cardOwners??[]);
  };
  const tokenAward=(title,key,values)=>{
    const row=bestBy(tokenRows,key);
    const art=row&&{name:row.id[0].toUpperCase()+row.id.slice(1),image:'/assets/token/'+row.id};
    return highlightAward(options,title,art,row?positive(values(row)):[],'token');
  };
  return {cardAward,
    damageCard:cardAward('Top Damage Card','damage',[['Damage dealt','damage']],row=>[
      ...positive(splitDamage(row.uses.map(use=>use.damageByType?use:{
        ...use,damageByType:{dotToken:use.dotDamage??0}
      }),row.damage)),['Plays',row.plays],...positive([['Extra plays',total(row.uses,'extraPlays')]])
    ]),
    defenseCard:cardAward('Top Defensive Card','mitigated',[['Damage mitigated','mitigated']]),
    healingCard:cardAward('Top Healing Card','healed',[['HP healed','healed']],row=>[
      ['Unused healing',row.uses.some(use=>Number.isFinite(use.overhealing))?total(row.uses,'overhealing'):null]
    ]),
    damageToken:tokenAward('Top Damage Token','damage',row=>[
      ['Damage dealt',row.damage],['Attack token damage',row.attack],['DoT token damage',row.dot],
      ['Indirect damage',row.indirectDamage],['Unclassified damage',row.damage-row.attack-row.dot-row.indirectDamage]
    ]),
    defenseToken:tokenAward('Top Defensive Token','mitigated',row=>[
      ['Damage mitigated',row.mitigated],
      [['blind','stealth'].includes(row.id)?'Damage avoided':'Damage blocked',row.directMitigation],
      ['Indirect mitigation',row.indirectMitigation]
    ]),
    createdToken:tokenAward('Most Gained or Applied Token','created',row=>[['Gained',row.gained],['Applied to enemies',row.applied]])
  };
}

function recapHighlights(run,fights,options,seat,owners) {
  const heroRows=heroHighlightStandings(run,fights,seat);
  const {single,area}=selectHighlights(fights,seat);
  const {cardAward,damageCard,damageToken,defenseCard,healingCard,defenseToken}=sourceHighlightAwards(fights,options,seat,owners);
  const hitOwners=hit=>{
    if (!hit||run.party.length<2) return [];
    const {type,id,seat}=hit.source;
    if (type!=='cards'&&type!=='relics'&&!(type==='hero'&&heroes[id])) return [];
    const hero=run.party[seat];
    return hero?[hero]:(type==='cards'?owners.abilities?.(abilityLineage(id)):owners.energy?.(id))??[];
  };
  const heroAward=(title,key,fields,featured=false)=>{
    const row=bestBy(heroRows,key);
    const art=row&&{...artFor('heroes',row.id),name:row.name};
    return highlightAward(options,title,art,row?highlightMetrics(row,fields):[],'hero',featured);
  };
  const group=(name,items)=>{
    const awards=items.join('');
    return awards?`<div class="recap-highlight-group"><h3>${name}</h3><div class="recap-highlight-grid">${awards}</div></div>`:'';
  };
  const leaders=run.party.length>1?[
    heroAward('Damage Leader','damage',[['Damage Dealt','damage']],true),
    heroAward('The Tank','tank',[['Damage Mitigated','tank']],true),
    heroAward('CC King','control',[['Total Control','control']],true)
  ].join(''):'';
  return (leaders?`<div class="recap-highlight-grid recap-featured-awards">${leaders}</div>`:'')+
    group('Offensive Highlights',[
      hitAward(options,'Biggest Single-Hit',single,false,hitOwners(single)),
      hitAward(options,'Biggest AOE-Hit',area,true,hitOwners(area)),
      damageCard,damageToken
    ])+group('Defensive Highlights',[
      defenseCard,
      healingCard,
      defenseToken,
      run.party.length>1?heroAward('Most Damage Taken','taken',[['Damage taken','taken']]):''
    ])+group('Control Highlights',[
      cardAward('Deck Control','deckControl',[['Cards drawn','drawn'],['Energy refreshed','refreshed']]),
      cardAward('Battlefield Control','pushed',[['Enemies pushed','pushed']])
    ]);
}

const damageDealt = fight => fight.damageDealt??total(fight.cards,'damage')+total(fight.relics,'damage');
const totalOverkill = rows => rows.some(row=>row.overkillDamage!==undefined)?total(rows,'overkillDamage'):null;
const perRound = (value,rounds) => rounds>0&&value!=null?value/rounds:null;
const perEnergy = (value,energy) => energy>0&&value!=null?value/energy:null;

const offenseColors={
  'Attack damage':'#ee8078', 'True damage':'#898989', 'Attack token damage':'#f2d65c',
  'DoT token damage':'#f7a873', 'Ability damage':'#ffffff', 'Unsplit token damage':'#c89be8', 'Unclassified damage':'#a4adbf'
};

function recapPie(label,value,entries,runCount=null,extraEntry=null) {
  const sorted=[...entries].sort(([,a],[,b])=>(b??-Infinity)-(a??-Infinity));
  const sum=sorted.reduce((total,[,amount])=>total+Math.max(0,amount??0),0);
  let angle=0;
  const stops=sorted.flatMap(([,amount,color])=>{
    if (!(amount>0)) return [];
    const start=angle;
    angle+=amount/sum*100;
    return `${color} ${start}% ${angle}%`;
  });
  const display=amount=>formatNumber(runCount===null?amount:perRound(amount,runCount),runCount===null?1:2);
  if (extraEntry&&hasStat(extraEntry[1])) sorted.push(extraEntry);
  return `<div class="recap-pie"${emptyStat(hasStat(value)?value:extraEntry?.[1])}>
    <div class="recap-pie-ring"${emptyStat(value)}${stops.length?` style="--pie-fill:conic-gradient(${stops.join(',')})"`:''}>
      <div class="recap-pie-total"><strong>${display(value)}</strong><span>${label}${runCount===null?'':' per run'}</span></div>
    </div>
    <dl class="recap-pie-legend">${sorted.map(([name,amount,color])=>
      `<div${emptyStat(amount)}><dt><i style="--slice-color:${color}" aria-hidden="true"></i>${name}</dt><dd>${display(amount)}</dd></div>`).join('')}</dl>
  </div>`;
}

const runMetric=(label,value,runCount)=>runCount===null
  ?[label,value]:[label+' per run',perRound(value,runCount),2];

function defenseTotals(fights) {
  let avoided=0,blocked=0,healed=0,rounds=0,trackedFights=0;
  for (const fight of fights) {
    const members=fight.party.map(member=>member.prevented);
    const older=Object.entries(fight.tokenDamage??{});
    const tracked=members.length>0&&members.every(Boolean);
    if (!tracked&&!older.some(([,row])=>row.preventedForHeroes!==undefined)) continue;
    const prevented=token=>tracked?total(members,token):fight.tokenDamage[token]?.preventedForHeroes??0;
    avoided+=prevented('blind')+prevented('stealth');
    blocked+=prevented('weak')+prevented('block')+prevented('tough');
    healed+=total(fight.party,'healed');
    rounds+=fight.rounds??0;
    trackedFights++;
  }
  return {avoided:trackedFights?avoided:null,blocked:trackedFights?blocked:null,healed,rounds,trackedFights};
}

function negativeEffectsNegated(fights) {
  let count=null;
  for (const fight of fights) for (const member of fight.party) {
    if (!member.wardBlocks&&!member.effectsAvoided) continue;
    const avoided=Object.values(member.effectsAvoided??{});
    const effects=[member.wardBlocks??{},...avoided];
    count=(count??0)+effects.reduce((sum,byStatus)=>
      sum+Object.values(byStatus).reduce((subtotal,amount)=>subtotal+amount,0),0);
  }
  return count;
}

function recordedEnergyRatio(samples,read) {
  const known=samples.flatMap(({fight,amount})=>{
    const value=read(fight);
    return Number.isFinite(value)?[{value,amount}]:[];
  });
  return perEnergy(total(known,'value'),total(known,'amount'));
}

const controlMeasurements={
  draws:(fight,scope,seat)=>(seat===null?scope.cardsDrawnOutsideRed:scope.control?.cardsDrawnOutsideRed)??
    drawsOutsideRed([fight],rowsForSeat(fight.cards,seat)),
  pushes:(_,scope,seat)=>seat===null?scope.enemiesPushed:scope.control?scope.control.enemiesPushed??0:null,
  moves:(_,scope)=>heroTokenGains(scope)?.move??(heroTokenGains(scope)?0:null),
  energy:(_,scope,seat)=>seat===null?scope.energyOutsideRed:scope.control?scope.control.energyOutsideRed??0:null,
  losses:(fight,_,seat)=>cardsLostOutsideRed(fight,seat)
};

function runControl(fights,seat,energySamples,runCount,runGroups) {
  const measure=read=>{
    const recorded=fights.flatMap(fight=>{
      const scope=seat===null?fight:fight.party[seat];
      const amount=scope&&read(fight,scope,seat);
      return Number.isFinite(amount)?[{amount,rounds:fight.rounds}]:[];
    });
    const amount=recorded.length?total(recorded,'amount'):null;
    return {amount,rate:perRound(amount,total(recorded,'rounds'))};
  };
  const {draws,pushes,moves,energy,losses}=Object.fromEntries(Object.entries(controlMeasurements)
    .map(([key,read])=>[key,measure(read)]));
  const controlPerEnergy=recordedEnergyRatio(energySamples,fight=>{
    const scope=seat===null?fight:fight.party[seat];
    if (!scope) return null;
    const measured=Object.values(controlMeasurements).map(read=>read(fight,scope,seat));
    return measured.every(Number.isFinite)?measured.reduce((sum,amount)=>sum+amount,0):null;
  });
  const amount=(key,value)=>runGroups?mean(runGroups.flatMap(group=>{
    const recorded=group.map(fight=>{
      const scope=seat===null?fight:fight.party[seat];
      return scope?controlMeasurements[key](fight,scope,seat):null;
    }).filter(Number.isFinite);
    return recorded.length?[recorded.reduce((sum,value)=>sum+value,0)]:[];
  })):value;
  const entries=[
    ['Cards drawn',amount('draws',draws.amount),'#72c8df'],
    ['Enemies pushed',amount('pushes',pushes.amount),'#f4a459'],
    ['Move gained',amount('moves',moves.amount),'#898989'],
    ['Energy refreshed or played',amount('energy',energy.amount),'#f2d65c'],
    ['Cards Lost',amount('losses',losses.amount),'#ee8078']
  ];
  const known=entries.map(([,amount])=>amount).filter(Number.isFinite);
  const totalControl=known.length?known.reduce((sum,amount)=>sum+amount,0):null;
  return `<section class="recap-summary-chart recap-control"><h3>Control</h3><div class="recap-summary-chart-body">
    ${recapPie('Control actions',totalControl,entries,runGroups?1:runCount)}
    ${recapMetrics([
      ['Cards drawn per round',draws.rate,2],['Move gained per round',moves.rate,2],['Cards lost per round',losses.rate,2],
      ['Control per energy',controlPerEnergy,2]
    ])}</div></section>`;
}

function runSummaryCharts(fights,damage,kills,rounds,{energyFights=fights,seat=null,includeControl=false,runCount=null,runGroups=null}={}) {
  const {samples:energySamples}=energyBudget(energyFights,seat);
  const damagePerEnergy=recordedEnergyRatio(energySamples,fight=>(seat===null?fight:fight.party[seat])?.damageDealt);
  const defensePerEnergy=recordedEnergyRatio(energySamples,fight=>{
    const scoped=fights[energyFights.indexOf(fight)];
    const {avoided,blocked,healed,trackedFights}=defenseTotals([scoped]);
    return trackedFights?avoided+blocked+healed:null;
  });
  const split=splitDamage(fights,damage);
  const breakdown=split.length?split:damage>0?[['Unclassified damage',damage]]:
    ['attack','true','attackToken','dotToken'].map(id=>[damageTypes[id],null]);
  if (!breakdown.some(([label])=>label===damageTypes.ability)) breakdown.push([damageTypes.ability,null]);
  const {avoided,blocked,healed:trackedHealing,rounds:defenseRounds,trackedFights}=defenseTotals(fights);
  const taken=fights.reduce((sum,fight)=>sum+total(fight.party,'damage'),0);
  const healed=fights.reduce((sum,fight)=>sum+total(fight.party,'healed'),0);
  const mitigated=(avoided??0)+(blocked??0)+healed;
  const offense=recapPie('Damage dealt',damage,breakdown.map(([label,value])=>[label,value,offenseColors[label]]),runCount);
  const recordedDefense=runGroups?.map(defenseTotals).filter(sample=>sample.trackedFights);
  const defenseValues=recordedDefense?['avoided','blocked','healed'].map(key=>mean(recordedDefense.map(row=>row[key]))):[avoided,blocked,healed];
  const defenseTotal=recordedDefense?(recordedDefense.length?defenseValues.reduce((sum,value)=>sum+value,0):null):mitigated;
  const negated=runGroups?mean(runGroups.map(negativeEffectsNegated).filter(Number.isFinite)):negativeEffectsNegated(fights);
  const defense=recapPie('Damage mitigated',defenseTotal,[
    ['Damage avoided',defenseValues[0],'#c89be8'],['Damage blocked',defenseValues[1],'#76b8ef'],
    ['HP healed',defenseValues[2],'#79ce9c']
  ],recordedDefense?1:runCount,['Negative effects negated',negated,'#f299c4']);
  return `<div class="recap-summary-charts">
    <section class="recap-summary-chart"><h3>Offense</h3><div class="recap-summary-chart-body">
      ${offense}${recapMetrics([
        ['Damage per round',perRound(damage,rounds),2],runMetric('Enemies defeated',kills,runCount),
        runMetric('Overkill damage',totalOverkill(fights),runCount),
        ['Damage per energy',damagePerEnergy,2]
      ])}
    </div></section>
    <section class="recap-summary-chart"><h3>Defense</h3><div class="recap-summary-chart-body">
      ${defense}${recapMetrics([
        ['Damage mitigated per round',perRound((avoided??0)+(blocked??0)+trackedHealing,defenseRounds),2],
        runMetric('Damage taken',taken,runCount),['Damage taken per round',perRound(taken,rounds),2],
        ['Defense per energy',defensePerEnergy,2]
      ])}
    </div>
      ${trackedFights<fights.length?`<p class="stats-note"${emptyStat(trackedFights)}>${trackedFights} of ${fights.length} fights have damage prevention recorded. Mitigation per round uses those fights.</p>`:''}
    </section>
    ${includeControl?runControl(energyFights,seat,energySamples,runCount,runGroups):''}
  </div>`;
}

function virtueTotals({drafts,fights,mapVirtuesSeen},options,seat=null) {
  const picked=new Map(), seen=new Map();
  const increment=(counts,name)=>counts.set(name,(counts.get(name)??0)+1);
  const legacyReveals=new Map();
  for (const fight of fights) {
    const bonus=encounters[fight.encounter]?.bonus;
    if (bonus) {
      increment(picked,bonus);
      legacyReveals.set(fight.id??`${fight.depth}:${fight.encounter}`,bonus);
    }
    for (const node of fight.alternatives??[]) {
      const offered=encounters[node.encounter]?.bonus;
      if (offered) legacyReveals.set(node.id??`${fight.depth}:${node.encounter}`,offered);
    }
  }
  for (const name of mapVirtuesSeen??legacyReveals.values()) increment(seen,name);
  for (const draft of drafts) {
    for (const row of draft.pairs) for (const pair of row) {
      increment(seen,pair.virtue);
      if (draft.status==='claimed'&&Number.isInteger(pair.seat)&&(seat===null||pair.seat===seat)) increment(picked,pair.virtue);
    }
  }
  const names=Object.keys(virtueFace).sort((a,b)=>(picked.get(b)??0)-(picked.get(a)??0));
  return statsGallery(names.map(name=>({
    name,assets:[artFor('virtues',name)],values:[
      ['Times seen',number(seen.get(name)??0)],['Times picked',number(picked.get(name)??0)]
    ]
  })),options,'symbol');
}

export function heroPerformance(run,seat) {
  const fights=(run.detail?.fights??[]).flatMap(fight=>{
    const member=fight.party[seat];
    if (!member) return [];
    const cards=fight.cards.filter(card=>card.seat===seat);
    const relics=fight.relics.filter(relic=>relic.seat===seat);
    const tracked=member.damageDealt!==undefined;
    return [{fight,member,cards,relics,tracked,
      damage:member.damageDealt??total(cards,'damage')+total(relics,'damage'),
      kills:member.kills??total(cards,'kills')+total(relics,'kills')}];
  });
  const timed=fights.filter(({fight})=>fight.durationMs>0);
  const milliseconds=timed.reduce((sum,{fight})=>sum+fight.durationMs,0);
  return {fights,damage:fights.length?total(fights,'damage'):null,rounds:total(fights.map(({fight})=>fight),'rounds'),
    dps:milliseconds?total(timed,'damage')*1000/milliseconds:null};
}

function heroChartFights(fights) {
  return fights.map(({fight,member})=>({
    party:[member],rounds:fight.rounds,damageByType:member.damageByType,overkillDamage:member.overkillDamage
  }));
}

function recapHex(path,{button,mapHexFaces,preview},topOnly=false) {
  const name=encounterName(path.encounter,path.depth);
  if (encounters[path.encounter]&&mapHexFaces&&button) return button(
    `<span class="map-hex-face">${mapHexFaces(path,true,topOnly)}</span>`,'card-face',{
      css:topOnly?'recap-hex recap-hex-top':'recap-hex',label:`Inspect ${name} map hex`
    });
  const art=artFor('fights',path.encounter);
  return art.image?preview?.(art,'stats-thumb')??'':'';
}

function statsCombatRow(entry,columns,options,extraMetrics=[],details='') {
  const {escape}=options;
  const name=encounterLabel(encounters[entry.encounter]?.name??entry.encounter,entry.depth);
  const location=locations[entry.location]?.name;
  const metrics=columns.map(column=>[column.label,column.format(column.get(entry),entry)]);
  return `<article class="recap-fight stats-combat-row">
    ${recapHex(entry,options,Boolean(entry.fights))}
    <div class="recap-fight-details">
      <header><h4>${escape(name)}</h4>${location?`<p>${escape(location)}</p>`:''}</header>
      ${statsValueRows([...metrics,...extraMetrics],'stats-region-lines stats-region-combat-lines')}
      ${details}
    </div>
  </article>`;
}

function mostCommonRound(rounds) {
  const counts=new Map();
  for (const round of rounds) counts.set(round,(counts.get(round)??0)+1);
  const highest=Math.max(0,...counts.values());
  return highest?[...counts.keys()].filter(round=>counts.get(round)===highest).sort((a,b)=>a-b).join(', '):null;
}

const enemySources=fight=>(fight.sources??[]).filter(source=>source.type==='enemy');
const enemyCurses=fight=>total(enemySources(fight),'cursesGiven');
const locationCurses=fight=>total((fight.sources??[]).filter(source=>source.type==='location'),'cursesGiven');

function combatThreatMetrics(fights) {
  const finished=fights.filter(fight=>fight.result==='won'||fight.result==='lost');
  const roundsOf=result=>finished.filter(fight=>fight.result===result&&fight.rounds>0).map(fight=>fight.rounds);
  const wins=roundsOf('won'), losses=roundsOf('lost');
  const fromEnemies=finished.map(fight=>total(enemySources(fight),'damage'));
  const toEnemies=finished.flatMap(fight=>fight.enemyInstances?[total(Object.values(fight.enemyInstances),'hpLost')]:[]);
  const tokenCounts=finished.map(fight=>fight.enemyTokensGenerated).filter(Number.isFinite);
  const effectCounts=finished.filter(fight=>fight.enemyEffectsTracking);
  const mitigation=fight=>total(Object.values(fight.enemies??{}),'damageMitigated');
  const curses=finished.filter(fight=>fight.enemyEffectsTracking||enemyCurses(fight)>0).map(enemyCurses);
  const curseTotal=curses.reduce((sum,count)=>sum+count,0);
  return [
    ['Avg rounds to win',mean(wins),2],['Avg round of death',mean(losses),2],
    ['Most common round of death',mostCommonRound(losses)],
    ['Avg damage to enemies',mean(toEnemies),2],['Avg damage from enemies',mean(fromEnemies),2],
    ['Damage from enemies per round',perRound(fromEnemies.reduce((sum,value)=>sum+value,0),total(finished,'rounds')),2],
    ['Avg enemy tokens generated',mean(tokenCounts),2],
    ...(tokenCounts.length?[['Fights with enemy token totals',tokenCounts.length]]:[]),
    ['Avg enemy tokens applied to heroes',mean(effectCounts.map(fight=>total(enemySources(fight),'heroDebuffsApplied'))),2],
    ...(curseTotal?[['Curses given to heroes',curseTotal],['Avg curses given to heroes',mean(curses),2]]:[]),
    ['Avg hero exhaustions from enemies',mean(finished.map(fight=>total(enemySources(fight),'kills'))),2],
    ['Avg damage mitigated by enemies',mean(finished.filter(fight=>fight.enemyMitigationTracking||
      Object.values(fight.enemies??{}).some(row=>row.damageMitigated!==undefined)).map(mitigation)),2]
  ];
}

function combatRoundAverages(fights) {
  const completed=fights.filter(fight=>['won','lost'].includes(fight.result)&&fight.party.length);
  const samplesFor=read=>completed.flatMap(fight=>{
    const maps=fight.party.map(hero=>read(hero,fight));
    return maps.every(Boolean)?[{rounds:fight.rounds,maps}]:[];
  });
  const damage=samplesFor(hero=>hero.combatDamageByRound);
  const curses=samplesFor((hero,fight)=>hero.combatEnemyCursesByRound??
    (fight.locationEffectsTracking&&!locationCurses(fight)?hero.combatCursesByRound:null));
  const showDamage=damage.some(sample=>sample.maps.some(map=>Object.values(map).some(value=>value>0)));
  const showCurses=curses.some(sample=>sample.maps.some(map=>Object.values(map).some(value=>value>0)));
  const cell=(values,label)=>statCell(mean(values),label,
    `${formatNumber(mean(values),2)} <small class="recap-rate">(${values.length} ${values.length===1?'fight':'fights'})</small>`);
  const valuesAt=(samples,round)=>samples.filter(sample=>sample.rounds>=round).map(sample=>total(sample.maps,round));
  if (!showDamage&&!showCurses) return '';
  const rows=[1,2,3,4,5].map(round=>{
    const incoming=showDamage?valuesAt(damage,round):[];
    const given=showCurses?valuesAt(curses,round):[];
    return hasStat(mean(incoming))||hasStat(mean(given))?`<tr><th scope="row">Round ${round}</th>
      ${showDamage?cell(incoming,'Damage taken'):''}${showCurses?cell(given,'Curses from enemies'):''}</tr>`:'';
  }).join('');
  return rows?`<div class="stats-table-wrap stats-combat-rounds"><table class="stats-table stats-responsive-table">
    <caption>Averages by Round</caption><thead><tr><th scope="col">Round</th>
      ${showDamage?'<th scope="col">Damage taken</th>':''}${showCurses?'<th scope="col">Curses from enemies</th>':''}</tr></thead>
    <tbody>${rows}</tbody></table></div>`:'';
}

function combatStatsRow(entry,options) {
  const {fights}=entry;
  const enemies=[...opponentStats(fights).enemies.values()].map(row=>{
    const art=artFor('enemies',row.id);
    return {name:art.name,assets:[art],count:row.seen,values:galleryValues(row,tables.enemies,true)};
  });
  const lost=(entry.decided??0)-(entry.wins??0);
  const unfinished=fights.length-(entry.decided??0);
  const {avoided,blocked}=defenseTotals(fights);
  const metrics=fights.length?[
    ['Lost',lost],...(unfinished?[['Unfinished',unfinished]]:[]),
    ...combatThreatMetrics(fights),
    ['Total rounds',total(fights,'rounds')],['Damage dealt',fights.reduce((sum,fight)=>sum+damageDealt(fight),0)],
    ['Damage taken',fights.reduce((sum,fight)=>sum+total(fight.party,'damage'),0)],
    ['Damage blocked',blocked],['Damage avoided',avoided],
    ['HP healed',fights.reduce((sum,fight)=>sum+total(fight.party,'healed'),0)]
  ]:[];
  return statsCombatRow(entry,tables.fights,options,metrics,
    (fights.length?combatRoundAverages(fights):'')+(enemies.length?statsGallery(enemies,options,'combat-enemy'):''));
}

const regionRate=(successes,attempts)=>attempts?`${number(100*successes/attempts)}% (${successes}/${attempts})`:null;

function regionThreat(entry) {
  const fights=entry.fights.filter(fight=>fight.result==='won'||fight.result==='lost');
  const won=fights.filter(fight=>fight.result==='won');
  const damageFights=fights.filter(fight=>fight.party.length&&fight.party.every(member=>Number.isFinite(member.damage)));
  const averageDamage=sample=>mean(sample.map(fight=>total(fight.party,'damage')));
  const exhaustions=entry.fights.flatMap(fight=>{
    const measured=fight.party.filter(member=>member.startHp>0&&Number.isFinite(member.endHp));
    const recorded=(fight.sources??[]).filter(source=>Number.isFinite(source.kills));
    if (!measured.length&&!recorded.length) return [];
    return [Math.max(total(recorded,'kills'),measured.filter(member=>member.endHp<=0).length)];
  });
  return {
    fights,won,
    pickRate:regionRate(entry.picked??0,entry.offered??0),
    runWinRate:regionRate(entry.wins??0,entry.decided??0),
    combatWinRate:regionRate(won.length,fights.length),
    damage:averageDamage(damageFights),
    damageByAct:actNames.map((_,depth)=>averageDamage(damageFights.filter(fight=>fight.depth===depth))),
    exhaustions:exhaustions.length?exhaustions.reduce((sum,count)=>sum+count,0):null,
    avgExhaustions:mean(exhaustions)
  };
}

function regionOverview(samples,matchups,{artImage},hidden) {
  const metrics=[
    ['Pick rate',threat=>threat.pickRate],['Run win rate after visiting',threat=>threat.runWinRate],
    ['Combat win rate',threat=>threat.combatWinRate],
    ['Avg damage taken per combat',threat=>threat.damage],
    ...actNames.map((act,depth)=>[`Avg damage taken · Act ${act}`,threat=>threat.damageByAct[depth]]),
    ['Hero exhaustions',threat=>threat.exhaustions],['Avg exhaustions per combat',threat=>threat.avgExhaustions]
  ].filter(([,read])=>samples.some(([, , ,threat])=>hasStat(read(threat))));
  const selection=(picked,passed)=>{
    const matchup=matchups.get(`${picked}:${passed}`);
    if (!matchup?.offered) return '';
    const count=matchup.picked??0;
    if (!count) return `${number(matchup.offered)} ${matchup.offered===1?'offer':'offers'}`;
    return `${number(count)} / ${number(matchup.offered)} <small>(${number(100*count/matchup.offered)}%)</small>`;
  };
  return `<div id="stats-region-panel-overview" class="stats-region-overview" role="tabpanel" aria-labelledby="stats-region-tab-overview"
    ${hidden?'hidden':''}>
    <div class="stats-table-wrap stats-region-table-wrap" tabindex="0" role="region" aria-label="Region comparison">
      <table class="stats-table stats-region-overview-table stats-responsive-table"><thead><tr><th scope="col">Stat</th>
        ${samples.map(([id,region])=>`<th scope="col">${artImage?.({name:region.name,image:`/art/${id}.jpg`},'stats-region-overview-art',true)??''}
          <span>${region.name}</span></th>`).join('')}</tr></thead><tbody>
        ${metrics.map(([label,read])=>`<tr><th scope="row">${label}</th>
          ${samples.map(([,region, ,threat])=>{
            const value=read(threat);
            return statCell(value,region.name,typeof value==='string'?value:formatNumber(value,2));
          }).join('')}</tr>`).join('')}
      </tbody></table>
    </div>
    <div class="stats-region-selection-heading"><h3>Region Selection</h3>
      <p class="stats-note">Each cell shows picks out of times offered together, followed by the pick rate.</p></div>
    <div class="stats-table-wrap stats-region-table-wrap" tabindex="0" role="region" aria-label="Region Selection">
      <table class="stats-table stats-region-matchups stats-responsive-table"><thead><tr><th scope="col">Picked region →<br><small>Passed-over region ↓</small></th>
        ${samples.map(([,region])=>`<th scope="col">${region.name}</th>`).join('')}</tr></thead><tbody>
        ${samples.map(([passed,region])=>`<tr><th scope="row">${region.name}</th>
          ${samples.map(([picked,pickedRegion])=>{
            const value=selection(picked,passed);
            return statCell(value,pickedRegion.name,value);
          }).join('')}</tr>`).join('')}
      </tbody></table>
    </div>
  </div>`;
}

function regionCombats(combats,options) {
  return actNames.map((act,depth)=>{
    const entries=combats.filter(entry=>entry.depth===depth);
    return entries.length?`<section class="stats-combat-act" data-combat-act="${depth+1}"><h5>Act ${act}</h5>
      <div class="recap-fight-list">${entries.map(entry=>combatStatsRow(entry,options)).join('')}</div></section>`:'';
  }).join('');
}

function regionPairings(id,pairs,pickedAgainst,options) {
  return (id==='zenith'?[3]:[0,1,2]).map(depth=>{
    const actPairs=pairs.filter(entry=>entry.depth===depth);
    const alternatives=new Map([...pickedAgainst].filter(([,entry])=>entry.chosen.depth===depth));
    return `<section class="stats-pairing-act" data-pairing-act="${depth+1}"><h5>Act ${actNames[depth]}</h5>
      ${actPairs.length?`<div class="stats-pairing-grid">${actPairs.map(entry=>statsCombatRow(entry,tables.paths,options)).join('')}</div>`
        :'<p class="stats-empty">No pairings recorded.</p>'}
      ${alternatives.size?`<h6>Picked Against</h6>${pathAlternativeStats(alternatives,options)}`:''}
    </section>`;
  }).join('');
}

function regionSummaries(data,options) {
  const columns=Object.entries(regions).map(([id,region])=>{
    const entry=data.regions.get(id)??{fights:[]};
    return [id,region,entry,regionThreat(entry)];
  });
  const choices=[['overview',{name:'Overview'}],...columns];
  const selected=Object.hasOwn(regions,options.region)?options.region:'overview';
  const name=entry=>encounters[entry.encounter]?.name??entry.encounter;
  const compare=(a,b)=>name(a).localeCompare(name(b))||a.depth-b.depth||
    (locationName(a.location)??'').localeCompare(locationName(b.location)??'');
  const inRegion=(entry,id)=>encounters[entry.encounter]?.region===id;
  const group=(label,body)=>`<section class="stats-region-group"><h4>${label}</h4>
    ${body||'<p class="stats-empty">No matching records yet.</p>'}</section>`;
  const tabs=`<div class="recap-roster stats-region-tabs" data-recap-tab-group="regions" role="tablist" aria-label="Regions">
    ${choices.map(([id,region])=>`<button type="button" class="btn" id="stats-region-tab-${id}" role="tab" data-act="region-tab"
      data-val="${id}" aria-controls="stats-region-panel-${id}" aria-selected="${id===selected}" tabindex="${id===selected?0:-1}">${region.name}</button>`).join('')}
  </div>`;
  const panels=columns.map(([id,region,entry,threat])=>{
    const combats=[...data.fights.values()].filter(entry=>inRegion(entry,id)).sort(compare);
    const places=new Map([...data.locations].filter(([place])=>region.locations.includes(place)));
    const pairs=[...data.paths.values()].filter(entry=>inRegion(entry,id)).sort(compare);
    const pickedAgainst=new Map([...data.pathAlternatives].filter(([,entry])=>inRegion(entry.chosen,id)));
    const enemies=opponentStats(entry.fights).enemies;
    const curses=threat.fights.filter(fight=>fight.enemyEffectsTracking||enemyCurses(fight)>0).map(enemyCurses);
    const metrics=[
      ['Hexes seen',entry.offered??0],['Hexes picked',entry.picked??0],
      ['Runs seen',entry.runsSeen??0],['Runs visited',entry.runs??0],
      ['Runs picking 1 hex',entry.picked1??0],['Runs picking 2 hexes',entry.picked2??0],
      ['Runs picking 3 hexes',entry.picked3??0],
      ['Run win rate after visiting',threat.runWinRate],
      ['Combats played',entry.fights.length],['Combat win rate',threat.combatWinRate],
      ['Hero exhaustions',threat.exhaustions],
      ['Avg exhaustions per combat',threat.avgExhaustions,2],
      ['Avg damage taken per combat',threat.damage,2],
      ['Avg rounds to win',mean(threat.won.map(fight=>fight.rounds).filter(rounds=>rounds>0)),2],
      ...(curses.some(count=>count>0)?[['Avg enemy curses per combat',mean(curses),2]]:[])
    ];
    const art=options.artImage?.({name:region.name,image:`/art/${id}.jpg`},'stats-region-art',true)??'';
    return `<div id="stats-region-panel-${id}" class="stats-region" data-region="${id}" style="--region-color:${region.color}"
      role="tabpanel" aria-labelledby="stats-region-tab-${id}"${id===selected?'':' hidden'}>
      <div class="stats-region-summary">
        ${art}<div class="stats-region-metrics"><h3>${region.name}</h3>${statsValueRows(metrics,'stats-region-lines stats-region-summary-lines')}</div>
      </div>
      ${group('Combats',regionCombats(combats,options))}
      ${group('Locations',`<div class="stats-region-locations">${table('locations',places,options)}</div>`)}
      ${group('Pairings',regionPairings(id,pairs,pickedAgainst,options))}
      ${group('Enemies',table('enemies',enemies,options))}
    </div>`;
  }).join('');
  return tabs+regionOverview(columns,data.regionMatchups,options,selected!=='overview')+panels;
}

function recapMapPath({fights,mapReveals=[]},options) {
  const pathKey=path=>path.id??`${path.encounter}@${path.location}`;
  const groups=[0,1,2].flatMap(depth=>{
    const chosen=fights.find((fight,index)=>(fight.depth??index)===depth);
    const alternatives=chosen?.alternatives?.length?chosen.alternatives:mapReveals.filter(path=>path.depth===depth);
    const paths=new Map(alternatives.map(path=>[pathKey(path),{...path,depth,taken:false}]));
    if (chosen) {
      const key=paths.has(pathKey(chosen))?pathKey(chosen):[...paths].find(([,path])=>
        path.encounter===chosen.encounter&&path.location===chosen.location)?.[0]??pathKey(chosen);
      paths.set(key,{...chosen,depth,taken:true});
    }
    if (!paths.size) return [];
    return [`<article class="recap-map-act"><h3>Act ${actNames[depth]}</h3>
      <div class="recap-map-options" style="--map-path-count:${paths.size}">
      ${[...paths.values()].map(path=>`<div class="recap-map-option" data-taken="${path.taken}">
        ${recapHex(path,options)}<small>${path.taken?'Taken':'Not taken'}</small></div>`).join('')}</div></article>`];
  });
  return groups.length?`<div class="recap-map-path">${groups.join('')}</div>`:'<p>No map paths recorded.</p>';
}

function combatRecap(run,fight,index,combatNumber,options,personal,seat) {
  const {escape,artImage}=options;
  const depth=fight.depth??combatNumber-1;
  const name=encounterName(fight.encounter,depth);
  const location=locationName(fight.location);
  const hex=recapHex({...fight,depth},options);
  const members=personal?[[seat,personal.member]]:[...fight.party.entries()];
  const hp=members.map(([index,member])=>{
    const hero=run.party[index];
    const portrait=artFor('heroes',hero?.id);
    return `<li>${artImage&&portrait.image?artImage(portrait,'recap-hero-portrait',true):''}
      <div><strong>${escape(hero?.name??'Hero')}</strong><small>HP ${number(member.startHp)} → ${number(member.endHp)}</small></div></li>`;
  }).join('');
  const damage=personal?.damage??damageDealt(fight);
  const locationDamage=personal
    ? fight.locationStats?.bySeat && (fight.locationStats.bySeat[seat]?.damageTaken??0)
    : fight.locationStats?.damageTaken;
  const completeDamage=personal?personal.tracked:Number.isFinite(fight.damageDealt);
  const enemyDamage=completeDamage&&Number.isFinite(locationDamage)?damage-locationDamage:null;
  const enemyMitigated=personal?null:total(Object.values(fight.enemies??{}),'damageMitigated');
  const locationMitigated=personal?null:fight.locationStats?.damageMitigated;
  const damageSplit=[
    ['Damage to enemies',enemyDamage],
    ['Enemy Damage Mitigated',enemyMitigated],
    ['Damage to locations',locationDamage],
    ['Location Damage Mitigated',locationMitigated]
  ].flatMap(([label,value])=>value>0?[`${label} <b>${number(value)}</b>`]:[]).join(' · ');
  const charts=runSummaryCharts(personal?heroChartFights([personal]):[fight],damage,
    personal?.kills??total(Object.values(fight.enemies??{}),'defeated'),fight.rounds,{energyFights:[fight],seat,includeControl:true});
  const result={won:'Won',lost:'Lost',ongoing:'Unfinished'}[fight.result]??fight.result;
  return `<article ${jumpTarget('combat-'+index,'recap-fight')} data-result="${escape(fight.result)}">
    ${hex}<div class="recap-fight-details">
      <header><h3>${encounterLabel(`Combat ${combatNumber}`,depth)} · ${escape(name)}</h3>
        <p>${escape(location)}</p><p><b>${escape(result)}</b> · ${fight.rounds} rounds · ${time(fight.durationMs)}</p>
        ${damageSplit?`<p class="recap-combat-damage">${damageSplit}</p>`:''}</header>
      ${hp?`<ul class="recap-hp" aria-label="Hero starting and ending HP">${hp}</ul>`:''}
      ${charts}
    </div></article>`;
}

const tokenShapes={Circular:['strength','stealth','block','weak','blind','vulnerable'],
  Diamond:['keen','tough','ward','poison','bleed'],Hex:['move','power','mark','focus','mana']};
const specialTokens=new Set(['focus','mana']);
const circularTokens=new Set(tokenShapes.Circular);
const usedTokens=new Set([...circularTokens,'ward']);
const spentTokens=new Set(['move','power',...specialTokens]);
const attackBonusTokens=new Set(['strength','keen','vulnerable']);
const dotTokens=new Set(['poison','bleed']);
const avoidanceTokens=new Set(['blind','stealth']);
const blockingTokens=new Set(['block','weak','tough']);
const indirectRateTokens=new Set(['power','mark','charge','focus']);
const tokenType=id=>specialTokens.has(id)?'Special':negativeTokens.includes(id)?'Negative':'Positive';

function tokenStats(fights,options,personal=false) {
  const heroGains=heroTokenGains;
  const measure=get=>{
    let value=null,rounds=0;
    for (const fight of fights) {
      const sample=get(fight);
      if (sample===undefined) continue;
      value=(value??0)+sample;
      rounds+=fight.rounds??0;
    }
    return {value,rounds};
  };
  const read=(counts,id)=>counts===undefined?undefined:counts[id]??0;
  const gainCount=(id,fight)=>negativeTokens.includes(id)?read(fight.heroTokenGains,id):read(heroGains(fight),id);
  const usageCount=(id,fight)=>{
    if (fight.heroTokenUses!==undefined) return read(fight.heroTokenUses,id);
    const gained=gainCount(id,fight);
    if (negativeTokens.includes(id)&&gained===undefined&&fight.tokenGains===undefined) return undefined;
    if ((fight.tokenGains?.[id]??0)>(gained??0)) return undefined;
    if (id==='mark') return read(fight.marksConsumed??fight.tokensConsumed,id);
    if (id==='move') return read(fight.tokensSpent,id);
    if (spentTokens.has(id)) return read(fight.tokensUsed??fight.tokensConsumed,id);
    return read(fight.tokensUsed??fight.tokensConsumed,id);
  };
  const impact=(id,fight,origin)=>{
    if (fight.heroTokenImpact!==undefined) return fight.heroTokenImpact[id]?.[origin+'dealt']??0;
    if (fight.tokenImpactByType) return fight.tokenImpactByType[id]?.[origin+'dealt']??0;
    if (!fight.tokenDamage) return undefined;
    if ((origin==='dot')!==dotTokens.has(id)) return 0;
    return (personal?fight.tokenDamage[id]:fight.tokenDamage[id]?.dealt)??0;
  };
  const mitigated=(id,fight)=>{
    if (fight.heroTokenImpact!==undefined) return fight.heroTokenImpact[id]?.prevented??0;
    return personal?read(fight.prevented,id):fight.tokenDamage&& (fight.tokenDamage[id]?.preventedForHeroes??0);
  };
  const wardBlocks=fight=>{
    if (fight.heroTokenUses!==undefined) return read(fight.heroTokenUses,'ward');
    const measured=(personal?[fight]:fight.party).filter(member=>member.wardBlocks);
    return measured.length?measured.flatMap(member=>Object.values(member.wardBlocks)).reduce((sum,count)=>sum+count,0):undefined;
  };
  const avoidedEffects=(id,fight,curse)=> (personal?[fight]:fight.party).reduce((sum,member)=>
    sum+Object.entries(member.effectsAvoided?.[id]??{}).reduce((subtotal,[status,count])=>
      subtotal+((status==='curse')===curse?count:0),0),0);
  const indirect=(id,fight,field)=>fight.indirectTokenImpact?.[id]?.[field]??0;
  const impactPerToken=(id,readImpact,indirectOnly)=>{
    const circular=circularTokens.has(id);
    let effect=0,tokens=0;
    for (const fight of fights) {
      const count=circular?usageCount(id,fight):gainCount(id,fight);
      const applied=circular?undefined:read(fight.tokensApplied,id);
      if (circular?!(count>0):count===undefined&&applied===undefined) continue;
      const value=readImpact(fight);
      if (!Number.isFinite(value)||indirectOnly&&fight.indirectTokenImpact===undefined&&fight.heroTokenImpact===undefined) continue;
      effect+=value;
      tokens+=(count??0)+(applied??0);
    }
    return perEnergy(effect,tokens);
  };
  const ids=[...new Set(fights.flatMap(fight=>[
    ...Object.keys(heroGains(fight)??{}),...Object.keys(fight.tokensApplied??{}),
    ...Object.keys(fight.heroTokenUses??fight.tokensUsed??fight.tokensConsumed??{}),...Object.keys(fight.tokenBreakpoints??{}),
    ...Object.keys(fight.heroTokenImpact??fight.tokenImpactByType??fight.tokenDamage??{}),
    ...Object.keys(fight.indirectTokenImpact??{})
  ].filter(id=>gainCount(id,fight)>0||read(fight.tokensApplied,id)>0||usageCount(id,fight)>0||
    read(fight.tokenBreakpoints,id)>0||impact(id,fight,'attack')>0||impact(id,fight,'dot')>0||
    ['damage','prevented','healed'].some(field=>indirect(id,fight,field)>0)||
    ((fight.heroTokenImpact!==undefined||!negativeTokens.includes(id))&&mitigated(id,fight)>0))))];
  for (const id of avoidanceTokens) if (!ids.includes(id)&&fights.some(fight=>avoidedEffects(id,fight,true)||avoidedEffects(id,fight,false))) ids.push(id);
  if (!ids.includes('ward')&&fights.some(fight=>wardBlocks(fight)>0)) ids.push('ward');
  const peak=(id,get)=>{
    const counts=fights.map(get).filter(Boolean);
    return counts.length?Math.max(...counts.map(count=>count[id]??0)):null;
  };
  const items=new Map(ids.map(id=>{
    const gained=measure(fight=>gainCount(id,fight));
    const applied=measure(fight=>read(fight.tokensApplied,id));
    const negative=negativeTokens.includes(id);
    const values=[];
    const add=(label,value)=>{ if (value!==0) values.push([label,number(value)]); };
    const addCount=(label,{value,rounds})=>{
      add(label,value);
      if (value!==0) values.push([label+' per round',formatNumber(perRound(value,rounds),2)]);
    };
    if (!negative||gained.value>0) addCount('Gained',gained);
    if (negative||applied.value>0) addCount('Applied to enemies',applied);
    const usage=measure(fight=>usageCount(id,fight));
    if (id==='mark') addCount('Consumed',usage);
    if (usedTokens.has(id)) addCount('Used',usage);
    if (spentTokens.has(id)) addCount('Spent',usage);
    if (specialTokens.has(id)) addCount('Breakpoints met',measure(fight=>read(fight.tokenBreakpoints,id)));
    const attackDealt=measure(fight=>impact(id,fight,'attack')).value;
    const dotDealt=measure(fight=>impact(id,fight,'dot'));
    const directMitigation=measure(fight=>mitigated(id,fight)).value;
    if (attackBonusTokens.has(id)||attackDealt>0) add('Attack token damage dealt',attackDealt);
    if (dotTokens.has(id)) addCount('DoT token damage dealt',dotDealt);
    if (avoidanceTokens.has(id)||blockingTokens.has(id)) {
      const label=avoidanceTokens.has(id)?'Damage avoided':'Damage blocked';
      add(label,directMitigation);
    }
    if (avoidanceTokens.has(id)) {
      const curses=measure(fight=>avoidedEffects(id,fight,true)).value;
      const tokens=measure(fight=>avoidedEffects(id,fight,false)).value;
      add('Negative effects avoided',curses+tokens);
      add('Curses avoided',curses);
      add('Negative tokens avoided',tokens);
    }
    if (id==='ward') add('Effects blocked',measure(wardBlocks).value);
    const indirectDamage=measure(fight=>indirect(id,fight,'damage')).value;
    const indirectMitigation=measure(fight=>indirect(id,fight,'prevented')).value;
    const indirectHealing=measure(fight=>indirect(id,fight,'healed')).value;
    add('Indirect damage dealt',indirectDamage);
    add('Indirect damage mitigated',indirectMitigation);
    add('Indirect HP healed',indirectHealing);
    const indirectOnly=indirectRateTokens.has(id);
    const addRate=(label,readImpact)=>{
      const rate=impactPerToken(id,readImpact,indirectOnly);
      if (hasStat(rate)) values.push([circularTokens.has(id)?label+' used':label,rate,2]);
    };
    if (indirectOnly||attackBonusTokens.has(id)||dotTokens.has(id)) {
      addRate('Damage dealt per token',fight=>{
        const attack=impact(id,fight,'attack'), dot=impact(id,fight,'dot');
        return attack===undefined&&dot===undefined&&!indirectOnly?null:
          (attack??0)+(dot??0)+indirect(id,fight,'damage');
      });
    }
    if (indirectOnly||avoidanceTokens.has(id)||blockingTokens.has(id)) {
      addRate('Damage mitigated per token',fight=>{
        const direct=mitigated(id,fight);
        return direct==null&&!indirectOnly?null:(direct??0)+indirect(id,fight,'prevented');
      });
    }
    const peakApplied=peak(id,fight=>fight.appliedTokenPeaks);
    const peakHeld=peak(id,fight=>fight.heroTokenPeaks??(!negative?fight.tokenPeaks:null));
    if (negative||applied.value>0) add('Peak on an enemy',peakApplied);
    if (!negative||gained.value>0) add('Peak held',peakHeld);
    const sum=(...amounts)=>amounts.some(Number.isFinite)?amounts.reduce((total,amount)=>total+(amount??0),0):null;
    const name=id[0].toUpperCase()+id.slice(1);
    return [id,{name,assets:[{name,image:'/assets/token/'+id}],values,sortValues:{
      generated:sum(gained.value,applied.value),gained:gained.value,applied:applied.value,used:usage.value,
      damage:sum(attackDealt,dotDealt.value,indirectDamage),mitigated:sum(directMitigation,indirectMitigation,indirectHealing),
      peak:peakApplied==null&&peakHeld==null?null:Math.max(peakApplied??0,peakHeld??0)
    }}];
  }));
  const sort=usageSort('token-usage',tokenUsageSorts,options);
  const ordered=Object.values(tokenShapes).flat();
  ordered.push(...ids.filter(id=>!ordered.includes(id)));
  const groups=['Positive','Negative','Special'].map(type=>{
    const itemsOfType=ordered.filter(id=>items.has(id)&&tokenType(id)===type).map(id=>items.get(id)).sort(sort.compare);
    return itemsOfType.length?`<section class="stats-token-group"><h3>${type} tokens</h3>${statsGallery(itemsOfType,options,'token')}</section>`:'';
  }).join('');
  const sumCounts=(values,include=()=>true)=>values&&Object.entries(values).reduce((sum,[id,count])=>sum+(include(id)?count:0),0);
  const totals=[
    ['Gained',measure(fight=>sumCounts(heroGains(fight)))],
    ['Applied to enemies',measure(fight=>sumCounts(fight.tokensApplied))]
  ];
  const metrics=totals.filter(([,row])=>row.value!==0)
    .flatMap(([label,{value,rounds}])=>[[label,value],[label+' per round',perRound(value,rounds),2]]);
  return `${metrics.length?recapMetrics(metrics):''}
    ${groups?sort.controls+groups:'<p class="stats-empty">No token changes recorded.</p>'}`;
}

const recapActionNames=[
  ['Attack',['Attack'],'Damage dealt'],['Heal',['Heal'],'Healing given'],
  ['Push',['Push'],'Ranks pushed'],['Draw',['Draw'],'Cards drawn'],
  ['Discard',['Discard'],'Cards discarded'],
  ['Loss',cardLossActions,'Cards lost'],
  ['Refresh',['Refresh Energy','Refresh Ability'],'Cards refreshed'],
  ['Downgrade',['Downgrade Heroic Energy'],'Heroic Energy downgraded']
];

function greatestAttack(fight) {
  const recorded=fight.actionTotals?.Attack;
  const values=[fight.biggestHit,fight.biggestAreaHit].filter(Boolean).map(hit=>
    (hit.totalDamage??hit.amount)-(hit.totalOverkillDamage??hit.overkillDamage??0));
  if (recorded?.max!==undefined) values.push(recorded.max);
  return values.length?Math.max(...values):recorded?.value===0?0:null;
}

function actionTotals(fights,options,seat=null) {
  const scopes=fights.flatMap(fight=>{
    const drawn=drawsOutsideRed([fight],fight.cards.filter(card=>seat===null||card.seat===seat));
    if (seat===null) return [{...fight,fight,drawn}];
    const member=fight.party[seat];
    if (!member) return [];
    return [{...member,fight,drawn,biggestHit:member.biggestHit??(fight.biggestHit?.source.seat===seat?fight.biggestHit:null),
      biggestAreaHit:member.biggestAreaHit??(fight.biggestAreaHit?.source.seat===seat?fight.biggestAreaHit:null)}];
  });
  const measured=scopes.some(scope=>scope.actionTotals);
  const members=seat===null?scopes.flatMap(fight=>fight.party):scopes;
  const healing=(field,fallback=null)=>members.some(member=>member[field]!=null)?total(members,field):fallback;
  const sum=keys=>{
    const rows=scopes.flatMap(scope=>keys.map(key=>{
      const row=combatActionTotals(scope.fight,seat,key);
      return key==='Draw'&&scope.drawn!==null?{...row,value:scope.drawn}:row;
    }));
    const recorded=field=>rows.some(row=>Number.isFinite(row[field]))?total(rows,field):null;
    return {count:recorded('count'),value:recorded('value')};
  };
  const statsByName=Object.fromEntries(recapActionNames.map(([name,keys])=>[name,sum(keys)]));
  const totalActions=measured?total(Object.values(statsByName),'count'):null;
  const maxes=scopes.map(greatestAttack).filter(Number.isFinite);
  const extras={
    Attack:[['Greatest single Attack',maxes.length?Math.max(...maxes):null]],
    Heal:[['Healing received',healing('healed')],['Unused healing',healing('overhealing')]],
    Loss:[['Ability cards lost',sum(['Lose Ability']).value],['Energy cards lost',sum(['Lose Energy']).value]],
    Refresh:[['Energy cards refreshed',sum(['Refresh Energy']).value],['Other cards refreshed',sum(['Refresh Ability']).value]]
  };
  const items=recapActionNames.flatMap(([name,,label])=>{
    const {count,value}=statsByName[name];
    const values=[
      ['Times performed',count],[label,name==='Heal'?healing('healingGiven',value):value],
      ...(extras[name]??[])
    ].filter(([,amount])=>amount!==0);
    if (!values.some(([,amount])=>amount>0)) return [];
    const symbol=name==='Downgrade'?{character:'↓',color:'#e0b83f'}:actionSymbols[name==='Loss'?'Lose':name];
    return [{name,symbol,values:values.map(([label,amount])=>[label,number(amount)])}];
  });
  if (!items.length) return '<p class="stats-empty">No actions recorded.</p>';
  const summary=totalActions>0?recapMetrics([['Total actions performed',totalActions]]):'';
  return summary+statsGallery(items,options,'action');
}

const biggestHit = hits => hits.filter(Boolean).sort((a,b)=>b.amount-a.amount||(b.totalDamage??b.amount)-(a.totalDamage??a.amount))[0];

function selectHighlights(fights,seat=null) {
  const hitFor=(fight,key)=>seat===null?fight[key]:fight.party[seat]?.[key]??
    (fight[key]?.source.seat===seat?fight[key]:null);
  const single=biggestHit(fights.map(fight=>hitFor(fight,'biggestHit')));
  const area=fights.flatMap(fight=>{
    const top=hitFor(fight,'biggestAreaHit');
    if (top) return [top];
    const hit=hitFor(fight,'biggestHit');
    return (hit?.enemiesHit??0)+(hit?.locationsHit??0)>1?[hit]:[];
  }).sort((a,b)=>(b.totalDamage??b.amount)-(a.totalDamage??a.amount)||b.amount-a.amount)[0];
  return {single,area};
}

function statsHighlights(fights,options) {
  const {single,area}=selectHighlights(fights);
  const {cardAward,damageCard,defenseCard,healingCard,damageToken,defenseToken,createdToken}=sourceHighlightAwards(fights,options);
  const groups=[
    ['Offensive Highlights',[hitAward(options,'Biggest Single Hit',single),
      hitAward(options,'Biggest Multi-Target Attack',area,true),damageCard,damageToken]],
    ['Defensive Highlights',[defenseCard,healingCard,defenseToken]],
    ['Control Highlights',[
      cardAward('Deck Control','deckControl',[['Cards drawn','drawn'],['Energy refreshed','refreshed']]),
      cardAward('Battlefield Control','pushed',[['Enemies pushed','pushed']]),createdToken
    ]]
  ].map(([name,items])=>{
    const awards=items.join('');
    return awards?`<section class="stats-highlights-group"><h3>${name}</h3><div class="stats-highlights-grid">${awards}</div></section>`:'';
  }).join('');
  return groups?`<div class="stats-highlights">${groups}</div>`:
    '<p class="stats-empty">No recorded highlights.</p>';
}

function recapRunTotals(fights,rounds,seat,runCount=null,energyRunCount=runCount) {
  const plays=fights.reduce((sum,fight)=>sum+total(rowsForSeat(fight.cards,seat),'played')+energyCardsPlayed(fight,seat),0);
  const tokens=fights.flatMap(fight=>{
    const scope=seat===null?fight:fight.party[seat];
    return scope?.heroTokenGains||scope?.tokensApplied?[{scope,rounds:fight.rounds}]:[];
  });
  const created=tokens.length?tokens.reduce((sum,{scope})=>sum+
    Object.values(scope.heroTokenGains??{}).reduce((count,value)=>count+value,0)+
    Object.values(scope.tokensApplied??{}).reduce((count,value)=>count+value,0),0):null;
  const {available,samples}=energyBudget(fights,seat);
  if (runCount!==null) return recapMetrics([
    runMetric('Rounds played',rounds,runCount),runMetric('Card plays',plays,runCount),
    runMetric('Tokens created by heroes',created,runCount),runMetric('Energy',available,energyRunCount)
  ]);
  return recapMetrics([
    ['Total rounds played',rounds],
    ['Total card plays',plays,1,perRound(plays,rounds)],
    ['Total tokens created by heroes',created,1,perRound(created,total(tokens,'rounds'))],
    ['Total Energy',available,1,perRound(available,total(samples,'rounds'))]
  ]);
}

function recapSections(run,options,seat=null) {
  if (!run.detail) return [];
  if (!run.party[seat]) seat=null;
  const {escape,preview}=options;
  const personal=seat===null?null:heroPerformance(run,seat);
  const records=new Map(personal?.fights.map(record=>[record.fight,record]));
  const fights=personal?personal.fights.map(({fight})=>fight):run.detail.fights;
  const scoped=personal?heroChartFights(personal.fights):fights;
  const show=(art,css='stats-thumb')=>art?.image?preview(art,css):'';
  const hero=seat=>run.party[seat]?.name??'Hero';
  const sourceArt=row=>artFor({enemy:'enemies',location:'locations'}[row.type]??row.type,row.id);
  const kills=personal?total(personal.fights,'kills'):fights.reduce((sum,fight)=>sum+total(Object.values(fight.enemies??{}),'defeated'),0);
  const defeats=fights.flatMap(fight=>fight.sources.filter(source=>source.kills&&(seat===null||source.seat===seat)));
  const exhausted=defeats.length||scoped.some(fight=>fight.party.some(member=>member.startHp>0&&member.endHp!=null&&member.endHp<=0));
  const totalDealt=personal?(personal.damage??0):fights.reduce((sum,fight)=>sum+damageDealt(fight),0);
  const rounds=total(fights,'rounds');
  const owners=recapCardOwners(run,seat);
  const highlights=recapHighlights(run,fights,options,seat,owners);
  const chip=(art,label)=>`<div class="recap-chip">${show(art)}<div><b>${escape(art.name)}</b><small>${escape(label)}</small></div></div>`;
  const exhaustion=defeats.length?
    `<div class="recap-chips">${defeats.map(row=>chip(sourceArt(row),hero(row.seat)+' · '+row.kills+' KO'+(row.kills===1?'':'s'))).join('')}</div>`:
    '<p>Exhaustion source unavailable.</p>';
  const opponents=opponentStats(fights,seat);
  const enemyColumns=seat===null?tables.enemies:[recorded('defeated','Defeated'),...tables.enemies.slice(1)];
  const legacy=personal?personal.fights.some(row=>!row.tracked):fights.some(fight=>fight.damageDealt===undefined);
  const combatList=fights.length?`<div class="recap-fight-list">${fights.map(fight=>{
    const index=run.detail.fights.indexOf(fight);
    return combatRecap(run,fight,index,index+1,options,records.get(fight),seat);
  }).join('')}</div>`:'<p>No fights taken.</p>';
  return [
    ...(highlights?[['Highlights',highlights,'highlights']]:[]),
    ['Run Aspects',`${runSummaryCharts(scoped,totalDealt,kills,rounds,{energyFights:fights,seat,includeControl:true})}
      ${recapRunTotals(fights,rounds,seat)}
      ${legacy?'<p class="stats-note">Older fights include recorded Ability and Relic damage. Other damage sources may be missing.</p>':''}`,'aspects'],
    ['Combats',combatList,'combats'],
    ['Ability Cards',runCardUsage(fights,options,seat,owners.abilities),'cards'],
    ['Card Types',recapCardTypes(run,fights,options,seat),'card-types'],
    ['Energy',runEnergyUsage(fights,options,seat,owners.energy),'energy'],
    ['Tokens',tokenStats(personal?personal.fights.map(({fight,member})=>({...member,rounds:fight.rounds})):fights,options,Boolean(personal)),'tokens'],
    ['Actions',actionTotals(fights,options,seat),'actions'],
    ['Virtues',virtueTotals(run.detail,options,seat),'virtues'],
    ['Enemies',table('enemies',opponents.enemies,options,enemyColumns),'enemies'],
    ...(exhausted?[['Exhausts',exhaustion,'exhaustions']]:[]),
    ['Locations',table('locations',opponents.locations,options,locationColumns),'locations'],
    ['Rewards',rewardsRecap(run,options,seat),'rewards'],
    ['Map Path',recapMapPath(run.detail,options),'map-path'],
    ['Final Decks',finalDecks(run.party,options,seat),'decks'],
    ['Campfire',campfireRecap(run,options,seat),'campfire'],
    ['Game Time',phaseTimingTable([run]),'time']
  ];
}

const renderRecapSections=sections=>sections.map(fields=>section(...fields)).join('')||
  '<p class="stats-empty">Detailed tracking is unavailable for this run.</p>';

export function runDetail(run,options,seat=null) {
  return renderRecapSections(recapSections(run,options,seat));
}

function recapNavigation(sections,button,label='Run recap sections') {
  return sections.length?`<nav class="recap-section-nav" aria-label="${label}">
    ${sections.map(([title,,id])=>button(title,'recap-jump',{value:id,css:'quiet'})).join('')}
  </nav>`:'';
}

function campfireRecap(run,{escape,artImage},seat=null) {
  const {campfires}=run.detail;
  if (!campfires.length&&!run.campfire) return '<p>Campfire unused.</p>';
  const included=run.party.flatMap((_,index)=>seat===null||seat===index?[index]:[]);
  const healing=included.map(index=>{
    const restores=campfires.flatMap(({before,after})=>Number.isFinite(before[index])&&Number.isFinite(after[index])
      ?[Math.max(0,after[index]-before[index])]:[]);
    return {name:run.party[index].name,healed:restores.length?restores.reduce((sum,hp)=>sum+hp,0):null};
  });
  const healed=healing.some(hero=>hero.healed!==null)?total(healing,'healed'):null;
  return `<div class="recap-campfire">${artImage?.({name:'Campfire',image:'/assets/campfire'},'recap-campfire-icon',true)??''}
    <div>${recapMetrics([['HP restored',healed],['Average HP per hero',perRound(healed,included.length),2],
      ...healing.map(hero=>[escape(hero.name)+' HP restored',hero.healed])])}
    ${campfires.map(item=>`<p>${escape(encounterName(item.encounter,item.depth))} · ${time(item.elapsedMs)} ·
      ${included.map(index=>escape(run.party[index]?.name??'Hero')+' '+item.before[index]+' → '+item.after[index]+' HP').join(' · ')}</p>`).join('')}</div></div>`;
}

function recapHeroTabs(tabs,group,label,selection,{escape,artImage},render) {
  const selected=tabs.find(tab=>tab.seat===selection)?.seat??tabs[0].seat;
  return `<div class="recap-roster recap-hero-tabs" data-recap-tab-group="${group}" role="tablist" aria-label="${label}">
    ${tabs.map(({hero,seat})=>`<button type="button" class="btn" id="recap-${group}-tab-${seat}" data-act="recap-hero-tab" data-val="${seat}"
      role="tab" aria-selected="${seat===selected}" aria-controls="recap-${group}-panel-${seat}" tabindex="${seat===selected?0:-1}">
      ${artImage?.(artFor('heroes',hero.id),'',true)??''}<b>${escape(hero.name)}</b></button>`).join('')}
    </div>${tabs.map(({hero,seat})=>`<div class="recap-hero-tab-panel" id="recap-${group}-panel-${seat}" role="tabpanel"
      aria-labelledby="recap-${group}-tab-${seat}"${seat===selected?'':' hidden'}>${render(hero,seat)}</div>`).join('')}`;
}

function finalDecks(party,options,seat=null) {
  const {preview,recapDeckSeat,abilityTypeCounts}=options;
  const decks=party.flatMap((hero,index)=>hero.deckIds&&(seat===null||seat===index)?[{hero,seat:index}]:[]);
  if (!decks.length) return '<p>Final decks unavailable.</p>';
  const cardsInOrder=art=>`<div class="stats-art-deck">${art.map(item=>
    item.image?preview?.(item,'stats-asset stats-asset-card')??'':'').join('')}</div>`;
  return recapHeroTabs(decks,'deck','Final Decks by hero',recapDeckSeat,options,hero=>{
    const abilities=hero.deckIds;
    const energy=hero.energyIds??[],heroic=hero.heroicIds??[];
    return `<article class="recap-deck recap-final-deck">
      <h4>Ability Deck <span class="sub">${abilities.length} cards</span> ${abilityTypeCounts?.(abilities)??''}</h4>
      ${cardsInOrder(abilities.map(id=>artFor('cards',id)))}
      <h4>Energy Deck <span class="sub">${energy.length+heroic.length} cards</span></h4>
      ${cardsInOrder([...energy.map(id=>energyArt(id)),...heroic.map(source=>energyArt(source.id,source.upgraded))])}</article>`;
  });
}

function rewardsRecap(run,options,seat=null) {
  const {escape,preview,recapRewardsSeat}=options;
  const {drafts,virtues,deckChanges=[]}=run.detail;
  const phases=drafts.flatMap((draft,index)=>draft.status==='claimed'||virtues.some(use=>use.draft===index)?[{draft,index}]:[]);
  const tabs=run.party.flatMap((hero,index)=>seat===null||seat===index?[{hero,seat:index}]:[]);
  if (!tabs.length||(!phases.length&&!deckChanges.length)) return '<p>No rewards recorded.</p>';
  const card=(art,kind='card')=>art?.image?preview?.(art,'stats-asset stats-asset-'+kind)??'':'';
  const face=ref=>card(cardRef(ref));
  const virtueIcon=name=>card(artFor('virtues',name),'token');
  const virtueEdit=use=>`<div class="recap-reward-item"><h6>${escape(use.name)}</h6>
    <div class="recap-reward-edit"${use.before&&use.after?' data-comparison="true"':''}>${virtueIcon(use.name)}${face(use.before)}
      ${use.before&&use.after?'<span aria-label="changed to">→</span>':''}${face(use.after)}
    </div></div>`;
  return recapHeroTabs(tabs,'rewards','Rewards by hero',recapRewardsSeat,options,(_,index)=>{
    const rewards=phases.map(({draft,index:draftIndex})=>{
      const pairs=draft.pairs.flat().filter(pair=>pair.seat===index);
      const edits=virtues.filter(use=>use.draft===draftIndex&&use.seat===index);
      const knownAdds=edits.filter(use=>use.name==='Add'&&use.after).map(use=>use.after.id);
      for (const pick of (draft.adds??[]).filter(pick=>pick.seat===index)) {
        const known=knownAdds.indexOf(pick.id);
        if (known>=0) knownAdds.splice(known,1);
        else edits.push({name:'Add',after:{type:'card',id:pick.id}});
      }
      const heading=draft.depth<0||!draft.encounter?'Opening Rewards':`Rewards after ${encounterName(draft.encounter,draft.depth)}`;
      const regionEdits=edits.filter(use=>use.origin==='region');
      const pairEdits=edits.filter(use=>use.origin!=='region');
      const bonus=draft.bonus===undefined?encounters[draft.encounter]?.bonus:draft.bonus;
      const bonuses=regionEdits.length?regionEdits:bonus?[{name:bonus}]:[];
      const act=actNames[draft.depth];
      return `<article class="recap-deck recap-reward-phase"><h4>${escape(heading)}</h4>
        ${pairs.length?`<div><h5>Drafted pairs</h5><div class="recap-reward-items">${pairs.map(pair=>`
          <div class="recap-reward-item recap-reward-pair">${card(artFor('cards',pair.id))}${virtueIcon(pair.virtue)}</div>`).join('')}</div></div>`:''}
        ${pairEdits.length?`<div><h5>Virtues resolved</h5><div class="recap-reward-items">${pairEdits.map(virtueEdit).join('')}</div></div>`:''}
        ${bonuses.length?`<div><h5>${act?'Act '+act+' ':''}Region Bonus</h5>
          <div class="recap-reward-items">${bonuses.map(virtueEdit).join('')}</div></div>`:''}
        ${!pairs.length&&!edits.length&&!bonuses.length?'<p>No drafted pairs or resolved Virtues.</p>':''}
      </article>`;
    }).join('');
    const additions=deckChanges.filter(change=>change.seat===index);
    return rewards+(additions.length?`<article class="recap-deck recap-reward-phase"><h4>Cards gained in combat</h4>
      <div class="recap-reward-items">${additions.map(change=>`<div class="recap-reward-item">${card(artFor('cards',change.id))}
        ${change.source?`<small>From ${escape(artFor('cards',change.source).name)}</small>`:''}</div>`).join('')}</div></article>`:'')||
      '<p>No rewards recorded for this hero.</p>';
  });
}

function virtuePhaseStats(runs,{escape,preview}) {
  const phases=new Map();
  const add=(phase,depth,name,field)=>{
    if (!name||!Number.isInteger(depth)) return;
    const order=phase==='map'?depth*2+1:depth*2+2;
    const rows=phases.get(order)??new Map();
    const row=rows.get(name)??{name,seen:0,picked:0};
    row[field]++;
    rows.set(name,row);
    phases.set(order,rows);
  };
  for (const {detail} of runs) {
    if (!detail) continue;
    for (const draft of detail.drafts) for (const pair of draft.pairs.flat()) {
      add('rewards',draft.depth,pair.virtue,'seen');
      if (draft.status==='claimed'&&Number.isInteger(pair.seat)) add('rewards',draft.depth,pair.virtue,'picked');
    }
    const revealed=new Map();
    for (const node of detail.mapReveals??[]) revealed.set(node.id,node);
    for (const fight of detail.fights) {
      const {depth,encounter,location}=fight;
      for (const node of fight.alternatives??[fight]) {
        const id=node.id??`${depth}:${node.encounter}@${node.location}`;
        if (!revealed.has(id)) revealed.set(id,{encounter:node.encounter,depth});
      }
      const picked=fight.alternatives===undefined||fight.alternatives.some(node=>
        (node.id!==undefined&&node.id===fight.id)||(node.encounter===encounter&&node.location===location));
      if (picked) add('map',depth,encounters[encounter]?.bonus,'picked');
    }
    for (const node of revealed.values()) add('map',node.depth,encounters[node.encounter]?.bonus,'seen');
  }
  if (!phases.size) return '<p>No phase details recorded.</p>';
  const nameFor=order=>order===0?'Opening Rewards':order%2?
    `Map before Combat ${(order+1)/2}`:`Rewards after Combat ${order/2}`;
  const virtues=Object.keys(virtueFace);
  return `<div class="stats-table-wrap"><table class="stats-table stats-virtue-phases stats-responsive-table">
    <caption>Times seen and picked</caption>
    <thead><tr><th scope="col">Phase</th>${virtues.map(name=>`<th scope="col"><span class="stats-virtue-heading">
      ${preview?.(artFor('virtues',name),'stats-virtue-icon')??''}<span>${escape(name)}</span></span></th>`).join('')}</tr></thead>
    <tbody>${[...phases].sort(([a],[b])=>a-b).map(([order,rows])=>
      `<tr><th scope="row">${nameFor(order)}</th>${virtues.map(name=>{
        const row=rows.get(name);
        if (!row) return statCell(null,escape(name));
        return `<td data-virtue="${escape(name)}" data-stat-label="${escape(name)}">${[
          row.seen?`${number(row.seen)} seen`:'',row.picked?`<strong>${number(row.picked)} picked</strong>`:''
        ].filter(Boolean).join(' / ')}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

function versionFilterOptions(runs) {
  const builds=new Set([statsTrackingStart,structuredEventsStart,...runs.map(run=>recordedBuild(run.detail?.build))]);
  return [['','Any version'],...[...builds].sort(latestBuildFirst).map(build=>{
    const tracking=matchesBuild(build,structuredEventsStart)?'Structured Events Tracking':
      matchesBuild(build,statsTrackingStart)?'Detailed Tracking':'Earlier Versions';
    const label=build==='legacy'?'Earlier recap':build+(buildNumber(build)===null?'':' and newer');
    return [build,label,tracking];
  })];
}

const filterValue=(filter,key)=>filter[key]??(key==='sample'?'standard':'');

function filterSelect(label,key,values,filter,escape,preview=false) {
  const selected=filterValue(filter,key);
  const option=([value,name])=>`<option value="${escape(value)}"${value===selected?' selected':''}>${escape(name)}</option>`;
  const groups=new Map();
  const plain=[];
  for (const entry of values) {
    const group=entry[2];
    if (!group) plain.push(entry);
    else {
      if (!groups.has(group)) groups.set(group,[]);
      groups.get(group).push(entry);
    }
  }
  const target=key==='account'?'data-history-account':`data-stats-filter="${key}"`;
  const select=`<select ${target}${preview?` aria-label="${escape(label)}"`:''}>${plain.map(option).join('')}
    ${[...groups].map(([group,entries])=>`<optgroup label="${escape(group)}">${entries.map(option).join('')}</optgroup>`).join('')}
    </select>`;
  if (!preview) return `<label>${escape(label)}${select}</label>`;
  const value=values.find(([id])=>id===selected)?.[1]??values[0]?.[1];
  const text=key==='abandoned'?(selected==='include'?'Abandoned included':'Abandoned excluded'):
    key==='secondHeroic'&&selected?`${label} · ${value}`:value;
  const active=Boolean(selected)&&selected!=='all';
  return `<label class="stats-filter-chip${active?' stats-filter-active':''}"><span aria-hidden="true">${escape(text)}</span>${select}</label>`;
}

function runHistoryList(runs,{button,escape,artImage,runDeviceMark}) {
  return runs.map(run=>{
    const party=run.party;
    const accountNames=run.mode==='online'?party.map(hero=>hero.accountName).filter(Boolean):[];
    const secondHeroics=run.party.length<=2?party.flatMap(hero=>{
      const energyHero=heroes[secondHeroicEnergyHero(hero)];
      return energyHero?[`${hero.name} → ${energyHero.name}`]:[];
    }):[];
    const combat=run.detail?.fights.length??(run.route.length+Number(run.outcome==='defeat'));
    const portraits=party.map(hero=>{
      const art=artFor('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name);
      return art.image?artImage(art,'',true):'';
    }).join('');
    const status=[
      run.mode==='online'?'Online':'Offline',...(run.imported?['Imported']:[]),`${run.route.length} cleared`,
      combat?encounterLabel('Combat '+combat,run.detail?.fights.at(-1)?.depth??combat-1):'No combat',
      time(run.durationMs)
    ];
    const details=[
      new Date(run.finishedAt).toLocaleDateString(),run.detail?.build&&formatGameVersion(run.detail.build),
      run.seed!==undefined&&'Seed '+run.seed,run.detail?.assisted&&'Debug'
    ].filter(Boolean);
    const outcome=outcomes[run.outcome];
    return button(`${portraits?`<span class="stats-portraits" aria-hidden="true">${portraits}</span>`:''}
      <span class="stats-run-copy">
        <span class="stats-run-title"><strong class="stats-run-outcome">${escape(outcome??run.outcome)}</strong>
          <span>${escape(party.map(hero=>hero.name).join(', '))}</span></span>
        <small>${runDeviceMark(run.device)} ${escape(status.join(' · '))}</small>
        <small>${escape(details.join(' · '))}</small>
        ${accountNames.length?`<small>Accounts · ${escape(accountNames.join(' · '))}</small>`:''}
        ${secondHeroics.length?`<small>Second Heroic Energy · ${escape(secondHeroics.join(' · '))}</small>`:''}
      </span>`,
      'stats-run',{value:run.mode+':'+run.id,css:'stats-run-row'+(outcome?' run-outcome-'+run.outcome:'')});
  }).join('')||'<p class="stats-empty">No matching runs. Finish an adventure or change the filters.</p>';
}

function detailedActionStats(fights,options) {
  const members=fights.flatMap(fight=>fight.party);
  const values=(label,key)=>[label,members.some(member=>Number.isFinite(member[key]))?total(members,key):null];
  const sums=key=>{
    const counts=new Map();
    for (const member of members) for (const [name,count] of Object.entries(member[key]??{})) {
      counts.set(name,(counts.get(name)??0)+count);
    }
    return [...counts].sort(([a],[b])=>a.localeCompare(b)).map(([name,count])=>[options.escape(title(name)),count]);
  };
  const outcomes=[['Hit','hit'],['Miss','miss'],['Crit','crit']].map(([label,key])=>[
    label,members.reduce((sum,member)=>sum+(member.attackCheckDraws?.[key]??0),0)
  ]);
  const flips=outcomes.reduce((sum,[,count])=>sum+count,0);
  const checks=outcomes.filter(([,count])=>count>0).map(([label,count])=>[label,`${number(count)} (${number(100*count/flips)}%)`]);
  const ward=sums('wardBlocks');
  const mitigation=sums('prevented');
  const usedActions=new Map();
  for (const fight of fights) for (const [action,count] of Object.entries(fight.actions??{})) {
    if (action==='Hits landed'||action==='Hits missed') continue;
    usedActions.set(action,(usedActions.get(action)??0)+count);
  }
  const totals=new Map();
  for (const fight of fights) for (const name of Object.keys(fight.actionTotals??{})) {
    if (name.startsWith('Cleanup ')||name==='Play Energy'&&!fight.actionPhaseTracking) continue;
    const entry=combatActionTotals(fight,null,name);
    if (!entry.count&&!entry.value) continue;
    const action=totals.get(name)??{count:null,value:null};
    for (const field of ['count','value']) {
      if (Number.isFinite(entry[field])) action[field]=(action[field]??0)+entry[field];
    }
    totals.set(name,action);
  }
  const breakdown=totals.size?`<div><h3>Recorded Action Totals</h3>
    <div class="stats-table-wrap"><table class="stats-table stats-responsive-table">
      <thead><tr><th scope="col">Action</th><th scope="col">Times recorded</th><th scope="col">Total value</th></tr></thead>
      <tbody>${[...totals].sort(([a],[b])=>a.localeCompare(b)).map(([name,row])=>`<tr><th scope="row">${options.escape(name)}</th>
        ${statCell(row.count,'Times recorded')}${statCell(row.value,'Total value')}</tr>`).join('')}</tbody>
    </table></div></div>`:'';
  const metrics=(label,rows)=>rows.length?`<div><h3>${label}</h3>${recapMetrics(rows)}</div>`:'';
  if (!members.length&&!totals.size) return '';
  return `<details class="stats-detail-group stats-action-details"${options.actionDetailsOpen?' open':''}>
    <summary>More Detailed Actions</summary><div class="stats-action-detail-body">${recapMetrics([
    values('Healing given','healingGiven'),values('Healing received','healed'),values('Unused healing','overhealing')
  ])+metrics('Blind and Stealth Checks',checks)+metrics('Damage Prevented by Token',mitigation)+metrics('Effects Blocked by Ward',ward)+
    metrics('Combat Activity',[...usedActions].sort(([a],[b])=>a.localeCompare(b)).map(([name,count])=>[options.escape(name),count]))+breakdown}
    </div></details>`;
}

function combatAspectTabs(selection,total,average) {
  const selected=selection==='total'?'total':'average';
  const tabs=[['average','Average',average],['total','Total',total]];
  return `<div class="recap-roster combat-aspect-tabs" data-recap-tab-group="combat-aspects" role="tablist" aria-label="Combat Aspects">
    ${tabs.map(([id,label])=>`<button type="button" class="btn" id="combat-aspect-tab-${id}" role="tab" data-act="combat-aspect-tab"
      data-val="${id}" aria-controls="combat-aspect-panel-${id}" aria-selected="${id===selected}" tabindex="${id===selected?0:-1}">${label}</button>`).join('')}
    </div>${tabs.map(([id,,body])=>`<div class="recap-hero-tab-panel" id="combat-aspect-panel-${id}" role="tabpanel"
      aria-labelledby="combat-aspect-tab-${id}"${id===selected?'':' hidden'}>${body}</div>`).join('')}`;
}

function actReached(run) {
  if (run.outcome==='victory') return 5;
  const fight=run.detail?.fights.at(-1);
  if (Number.isInteger(fight?.depth)) return Math.min(4,fight.depth+1);
  if (run.detail?.fights.length) return Math.min(4,run.detail.fights.length);
  const cleared=run.route.length;
  const inCombat=run.outcome==='defeat'||Boolean(run.lastEncounter&&run.lastEncounter!==run.route.at(-1));
  return Math.min(4,cleared+Number(inCombat));
}

function perActStats(runs) {
  return actNames.map((act,depth)=>{
    const fights=runs.flatMap(run=>{
      const matches=run.detail?.fights.filter((fight,index)=>(fight.depth??index)===depth);
      return matches?.length?[matches.at(-1)]:[];
    });
    let body='<p class="stats-empty">No combat stats recorded for this act.</p>';
    if (fights.length) {
      const rounds=total(fights,'rounds');
      const damage=fights.reduce((sum,fight)=>sum+damageDealt(fight),0);
      const kills=fights.reduce((sum,fight)=>sum+(fight.kills??total(Object.values(fight.enemies??{}),'defeated')),0);
      const heroes=fights.flatMap(fight=>fight.party);
      const won=fights.filter(fight=>fight.result==='won').length;
      const lost=fights.filter(fight=>fight.result==='lost').length;
      const rate=percent(won,won+lost);
      body=recapMetrics([
        ['Combats recorded',fights.length],['Combats won',won],['Combats lost',lost],
        ['Combat win rate',rate===null?null:`${number(100*rate)}%`],
        ['Average rounds',perRound(rounds,fights.length),2],
        ['Average starting HP per hero',mean(heroes.map(hero=>hero.startHp).filter(Number.isFinite)),2],
        ['Average ending HP per hero',mean(heroes.map(hero=>hero.endHp).filter(Number.isFinite)),2]
      ])+runSummaryCharts(fights,damage,kills,rounds,{includeControl:true,runCount:fights.length,runGroups:fights.map(fight=>[fight])})+
        recapRunTotals(fights,rounds,null,fights.length,energyBudget(fights,null).samples.length);
    }
    return `<article class="stats-combat-region" data-stats-act="${depth+1}"><h4>Act ${act}</h4>${body}</article>`;
  }).join('');
}

function statsOverviewSections(runs,options) {
  const decided=runs.filter(finished);
  const wins=decided.filter(run=>run.outcome==='victory').length;
  const measured=runs.filter(run=>run.detail);
  const fightRuns=measured.filter(run=>run.detail.fights.length);
  const fights=fightRuns.flatMap(run=>run.detail.fights);
  const decks=fights.flatMap(fight=>fight.party);
  const averageTime=mode=>time(mean(runs.filter(run=>run.mode===mode&&Number.isFinite(run.durationMs)).map(run=>run.durationMs)));
  const percentWon=decided.length?`${number(100*wins/decided.length)}% (${wins}/${decided.length})`:'—';
  const summary=recapMetrics([
    ['Runs',runs.length],['Victories',wins],['Defeats',decided.length-wins],
    ['Abandoned',runs.filter(run=>run.outcome==='abandoned').length],['Run win rate',percentWon],
    ['Average Act Reached',mean(runs.map(actReached)),2],
    ['Average offline play time',averageTime('offline')],['Average online elapsed time',averageTime('online')],
    ['Campfire used',measured.length?`${measured.filter(run=>run.campfire||run.detail.campfires.length).length}/${measured.length} tracked runs`:'—'],
    ['Runs with detailed tracking',measured.length]
  ]);
  const damage=fights.reduce((sum,fight)=>sum+damageDealt(fight),0);
  const rounds=total(fights,'rounds');
  const kills=fights.reduce((sum,fight)=>sum+(fight.kills??total(Object.values(fight.enemies??{}),'defeated')),0);
  const totalAspects=fights.length?`
    ${recapMetrics([
      ['Combats recorded',fights.length],['Combats won',fights.filter(fight=>fight.result==='won').length],
      ['Average rounds per run',perRound(rounds,fightRuns.length),2],
      ['Average damage per run',perRound(damage,fightRuns.length),2],
      ['Average deck entering combat',`${number(mean(decks.map(deck=>deck.cards?.length??deck.cardCount).filter(Number.isFinite)))}
        Ability / ${number(mean(decks.map(deck=>deck.energy?.length??deck.energyCount).filter(Number.isFinite)))} Energy`]
    ])}
    ${runSummaryCharts(fights,damage,kills,rounds,{includeControl:true})}
    ${recapRunTotals(fights,rounds,null)}`:'';
  const combatTabs=fights.length?combatAspectTabs(options.combatAspect,totalAspects,
    runSummaryCharts(fights,damage,kills,rounds,{includeControl:true,runCount:fightRuns.length,
      runGroups:fightRuns.map(run=>run.detail.fights)})+
    recapRunTotals(fights,rounds,null,fightRuns.length,
      fightRuns.filter(run=>energyBudget(run.detail.fights,null).samples.length).length)):'<p class="stats-empty">No combat stats recorded.</p>';
  if (!runs.length) return [['Overview',summary+'<p class="stats-empty">No matching runs. Finish an adventure or change the filters.</p>','overview']];
  const data=aggregates(runs);
  const cardOptions={...options,cardAppearances:statsCardAppearances(runs)};
  const breakdown=type=>table(type,data[type],cardOptions);
  const combinedRewards={detail:{
    drafts:measured.flatMap(run=>run.detail.drafts),virtues:measured.flatMap(run=>run.detail.virtues),
    deckChanges:measured.flatMap(run=>run.detail.deckChanges??[])
  }};
  return [
    ['Overview',summary,'overview'],
    ['Combat Aspects',combatTabs+`<section class="stats-per-act" aria-labelledby="recap-per-act">
      <h3 id="recap-per-act">Per Act</h3>${perActStats(fightRuns)}</section>`,'combat-aspects'],
    ['Heroes',breakdown('heroes'),'heroes'],
    ['Difficulty',breakdown('difficulty'),'difficulty'],
    ['Highlights',statsHighlights(fights,options),'highlights'],
    ['Ability Cards',runCardUsage(fights,cardOptions)+
      `<details class="stats-detail-group stats-card-detail"${options.cardDetailsOpen?' open':''}><summary>Card Drafting and Run Results</summary>
        ${cardImpactCoverage(fights)}${breakdown('cards')}</details>`,'cards'],
    ['Card Types',recapCardTypes(combinedRewards,fights,options),'card-types'],
    ['Energy',runEnergyUsage(fights,cardOptions),'energy'],
    ['Tokens',tokenStats(fights,options),'tokens'],
    ['Actions',actionTotals(fights,options)+detailedActionStats(fights,options),'actions'],
    ['Virtues',breakdown('virtues')+`<div class="stats-virtue-phase-group"><h3>Virtues by Phase</h3>
      ${virtuePhaseStats(runs,options)}</div>`,'virtues'],
    ['Regions',regionSummaries(data,options),'regions'],
    ['Campfire',breakdown('campfires'),'campfire'],
    ['Game Time',phaseTimingTable(runs,true),'time']
  ];
}

export function statsView({runs,filter={sample:'all'},tab='stats',selected,recap,loading,error,historyAccount,historyAccounts,canErase,resultOutcome,historyTransfer,historyTransferNotice,...options}) {
  const {button,escape}=options;
  const transferStatus=historyTransferNotice?`<p class="stats-note" role="status">${escape(historyTransferNotice)}</p>`:'';
  const accountName=historyAccounts?.find(account=>account.id===historyAccount)?.name;
  if (selected) {
    const sections=recapSections(selected,options,options.recapSeat);
    const actionLabel=(full,short)=>`<span class="recap-action-full">${full}</span><span class="recap-action-short">${short}</span>`;
    return `${pageControls(button,{
      back:resultOutcome?'result-recap-back':'stats-all',
      backLabel:resultOutcome?'Back to '+resultOutcome:'Back to run history'
    })}
    <main class="stats-screen" ${resultOutcome?`data-result-outcome="${resultOutcome}"`:''}>
    <div class="recap-top-menu">
    <div class="stats-heading"><h1 ${jumpTarget('overview')}>Run Recap</h1><div class="stats-heading-actions">
      ${button(actionLabel('Replay run','Replay'),'run-replay',{label:'Replay run'})}
      ${button(actionLabel('Export Run JSON','Export'),'stats-export',{css:'quiet',label:'Export Run JSON',disabled:loading||historyTransfer})}
      ${canErase?button(actionLabel('Erase Run','Erase'),'erase-run',{css:'quiet',label:'Erase Run'}):''}
    </div></div></div>
    ${accountName?`<p class="stats-note">${escape(accountName)}’s run history</p>`:''}
    ${transferStatus}
    ${recapNavigation(sections,button)}
    ${recap(selected,options.recapSeat)}
    ${renderRecapSections(sections)}</main>`;
  }
  const matching=filterRuns(runs,filter);
  const groups=[['sample','Run sample',[['standard','No debug actions'],['assisted','Debug used'],['all','All samples']]],
    ['outcome','Result',[['all','All Results'],['victory','Wins'],['defeat','Losses']]],
    ['abandoned','Abandoned runs',[['','Exclude'],['include','Include']]],
    ['mode','Mode',[['','Any mode'],['offline','Offline'],['online','Online'],[allOnlineMode,'Online Only — All Accounts']]],
    ['device','Device',[['','Any device'],...Object.entries(runDevices),['unknown','Unknown device']]],
    ...(tab==='history'?[['runOrder','Sort runs',[['','Newest first'],['device','Device']]]]:[]),
    ['count','Party size',[['','Any size'],...Array.from({length:6},(_,i)=>[String(i+1),i===0?'1 hero':`${i+1} heroes`])]],
    ['hero','Party contains',[['','Any hero'],...Object.entries(heroes).map(([id,hero])=>[id,hero.name])]],
    ['secondHeroic','Second Heroic Energy',[['','Any second Heroic Energy'],...Object.entries(heroes).map(([id,hero])=>[id,hero.name])]],
    ['difficulty','Difficulty',[['','Any difficulty'],...[...new Set(runs.flatMap(run=>run.party.map(difficulty)))].sort().map(id=>[id,title(id)])]],
    ['build','Game version',versionFilterOptions(runs)]];
  if (historyAccounts) groups.unshift(['account','Run history account',[['','My history'],...historyAccounts.map(account=>[
    account.id,account.name+(account.username&&account.username!==account.name?' (@'+account.username+')':'')
  ])]]);
  const filters={...filter,account:historyAccount};
  const surface={...options,button,escape};
  const sections=tab==='stats'?statsOverviewSections(matching.map(run=>statsRunForFilter(run,filter)),surface):null;
  const body=sections?recapNavigation(sections,button,'Stats sections')+renderRecapSections(sections):runHistoryList(matching,surface);
  return `${pageControls(button)}
    <main class="stats-screen"${tab==='stats'?' data-aggregate-stats':''}>
    <div class="stats-heading"><h1 tabindex="-1">Stats &amp; History</h1><div class="stats-heading-actions">
      ${options.historyLink&&!historyAccount?`<a class="btn quiet" href="${escape(options.historyLink)}" target="_blank" rel="noopener">Link Run History</a>`:''}
      ${historyAccount?'':button('Import Runs','stats-import',{css:'quiet',disabled:loading||historyTransfer})}
      ${button('Export Filtered Runs','stats-export',{css:'quiet',disabled:loading||historyTransfer||!matching.length})}</div>
      <input type="file" accept=".json,application/json" data-run-import multiple hidden></div>
    ${transferStatus}
    <div class="stats-tabs" role="tablist" aria-label="Stats &amp; History">${Object.entries(statsTabs).map(([id,name])=>
      `<button type="button" id="stats-tab-${id}" class="btn" role="tab" aria-selected="${tab===id}" tabindex="${tab===id?0:-1}"
        aria-controls="stats-panel-${id}" data-act="stats-tab" data-val="${id}">${name}</button>`).join('')}</div>
    <div class="stats-detail-group stats-filter-group">
      <div class="stats-filter-heading">
        ${button('Filter runs','stats-filter-toggle',{css:'quiet',expanded:Boolean(options.filtersOpen),controls:'stats-filter-controls'})}
        <div class="stats-filter-preview">${groups.map(([key,label,values])=>filterSelect(label,key,values,filters,escape,true)).join('')}</div>
      </div>
      <div class="stats-filters" id="stats-filter-controls" aria-label="Filter runs"${options.filtersOpen?'':' hidden'}>
        ${groups.map(([key,label,values])=>filterSelect(label,key,values,filters,escape)).join('')}
      </div>
    </div>
    ${loading?'<p role="status">Loading run history…</p>':''}${error?`<p role="status">${escape(error)}</p>`:''}
    ${Object.keys(statsTabs).map(id=>`<div class="stats-view-panel" id="stats-panel-${id}" role="tabpanel"
      aria-labelledby="stats-tab-${id}"${tab===id?'':' hidden'}>${tab===id?body:''}</div>`).join('')}</main>`;
}
