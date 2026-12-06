import { cards, enemies, encounters, encounterLabel, faceURL, heroes, locations, negativeTokens, relics, virtueFace } from './content.js?v=v362';
import { formatGameVersion } from './patch-notes.js?v=v433';
import { abilityArt, enemyCardArt, energyArt } from './visual-events.js?v=v23.9';
import { enemyRecapTokens, phaseTimeLabels, phaseTimeRows } from './run-stats.js?v=v433';
import { enemyAttackToken, enemyCanMitigate, enemyGivesCurses, locationGivesCurses } from './enemy-rules.js?v=v413';
import { isRunDevice, runDevices } from './run-history.js?v=v423';
import { actionSymbols } from './player-reference.js?v=v362';

export const statsTabs = {runs:'Runs',phases:'Phase Time',cards:'Cards',fights:'Fights',enemies:'Enemies',locations:'Locations',virtues:'Virtues',relics:'Relics',tokens:'Tokens',actions:'Actions',heroes:'Heroes & Difficulty'};
const outcomes = {victory:'Victory',defeat:'Defeat',abandoned:'Abandoned'};
const finished = run => run.outcome==='victory'||run.outcome==='defeat';
const difficulty = hero => [...(hero.modifiers??[])].sort().join('+')||'normal';
const title = value => value.split('+').map(part=>part[0].toUpperCase()+part.slice(1)).join(' + ');
const total = (list,field) => list.reduce((sum,value)=>sum+(value[field]??0),0);
const mean = values => values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
const percent = (count,base) => base?count/base:null;
const latestBuildFirst = (a,b) => Number(b.startsWith('Beta '))-Number(a.startsWith('Beta ')) ||
  b.localeCompare(a,undefined,{numeric:true});
const formatNumber = (value,digits) => value===null||value===undefined?'—':value.toLocaleString(undefined,{maximumFractionDigits:digits});
const number = value => formatNumber(value,1);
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

export function filterRuns(runs,filters) {
  const matching=runs.filter(run=>
    (filters.abandoned==='include'||run.outcome!=='abandoned')&&
    (filters.sample==='all'||(filters.sample==='assisted'?run.detail?.assisted:!run.detail?.assisted))&&
    (!filters.mode||run.mode===filters.mode)&&
    (!filters.device||runDevice(run)===filters.device)&&
    (!filters.count||run.party.length===Number(filters.count))&&
    (!filters.hero||run.party.some(hero=>hero.id===filters.hero||hero.name===heroes[filters.hero]?.name))&&
    (!filters.difficulty||run.party.some(hero=>difficulty(hero)===filters.difficulty))&&
    (!filters.build||formatGameVersion(run.detail?.build??'legacy')===filters.build));
  return filters.runOrder==='device'?matching.sort((a,b)=>runDevice(a).localeCompare(runDevice(b))||
    b.finishedAt-a.finishedAt):matching;
}

function aggregates(runs) {
  const result=Object.fromEntries(['cards','relics','virtues','fights','locations','matchups','paths','pathAlternatives',
    'enemies','heroes','difficulty','campfires'].map(type=>[type,new Map()]));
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
  const pathStats=node=>row('paths',pathKey(node),{art:artFor('fights',node.encounter),
    name:encounterName(node.encounter,node.depth)+' · '+locationName(node.location)});
  for (const run of runs) {
    for (const hero of run.party) score(row('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name),run);
    for (const name of new Set(run.party.map(difficulty))) score(row('difficulty',name,{name:title(name)}),run);
    if (!run.detail) continue;
    const reveals=new Map();
    for (const fight of run.detail.fights) for (const {id,encounter,location} of [fight,...(fight.alternatives??[])]) {
      reveals.set(id??`${fight.depth}:${encounter}@${location}`,{encounter,location,depth:fight.depth});
    }
    for (const node of run.detail.mapReveals??[]) reveals.set(node.id,node);
    for (const node of reveals.values()) {
      add(row('fights',node.encounter),'offered');
      add(row('locations',node.location),'offered');
      add(pathStats(node),'offered');
    }
    for (const fire of run.detail.campfires) {
      const timing=fire.depth<0?'At Start':`After fight ${fire.depth+1}`;
      const entry=row('campfires',timing,{art:{name:timing,image:'/assets/campfire'}});
      score(entry,run);
      add(entry,'healed',fire.after.reduce((sum,hp,seat)=>sum+hp-fire.before[seat],0));
    }
    const ownedCards=new Set(),ownedRelics=new Set(),usedRelics=new Set(),usedVirtues=new Set();
    const deck=entry=>{
      for (const id of entry.cards??[]) ownedCards.add(id);
      for (const id of entry.energy??[]) if (relics[id]) ownedRelics.add(id);
    };
    run.detail.decks.forEach(deck);
    run.party.forEach(hero=>deck({cards:hero.deckIds,energy:hero.energyIds}));
    for (const draft of run.detail.drafts) {
      if (draft.status!=='claimed') continue;
      for (const pair of draft.pairs.flat()) {
        const card=row('cards',pair.id), virtue=row('virtues',pair.virtue);
        add(card,'offered'); add(virtue,'offered');
        if (pair.seat===null) { add(card,'passed'); add(virtue,'passed'); }
        else { add(card,'picked'); add(virtue,'picked'); ownedCards.add(pair.id); }
      }
      for (const extra of draft.adds) {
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
      if (use.before||use.after) {
        add(entry,'used');
        usedVirtues.add(use.name);
      }
      for (const ref of [use.before,use.after]) {
        if (ref?.type==='card') ownedCards.add(ref.id);
        if (ref?.type==='energy'&&relics[ref.id]) ownedRelics.add(ref.id);
      }
    }
    for (const fight of run.detail.fights) {
      const choices=fight.alternatives??[];
      const chosen=choices.find(node=>node.id===fight.id&&node.id!==undefined)??choices.find(node=>pathKey(node)===pathKey(fight));
      if (chosen||fight.alternatives===undefined) {
        add(row('fights',fight.encounter),'picked');
        add(row('locations',fight.location),'picked');
        add(pathStats(fight),'picked');
        for (const option of choices) {
          if (option===chosen) continue;
          const key=`${fight.depth}:${pathKey(fight)}>${pathKey(option)}`;
          add(row('pathAlternatives',key,{chosen:fight,passed:{...option,depth:fight.depth}}),'picked');
        }
      }
      countFight(row('fights',fight.encounter),fight,run.mode);
      countFight(row('locations',fight.location),fight,run.mode);
      countFight(row('matchups',fight.encounter+'@'+fight.location,{
        art:artFor('fights',fight.encounter),name:encounterName(fight.encounter)+' · '+locationName(fight.location)
      }),fight,run.mode);
      fight.party.forEach(deck);
      addCardFlow(result.cards,fight);

      for (const use of fight.cards) {
        const entry=row('cards',use.id);
        for (const field of ['played','replayed','activated','energy','damage','kills']) add(entry,field,use[field]??0);
        addCardImpact(entry,use,fight);
        ownedCards.add(use.id);
      }
      for (const use of fight.relics) {
        const entry=row('relics',use.id);
        for (const field of ['dealt','triggered','activated','lost','damage','kills']) add(entry,field,use[field]??0);
        addCardImpact(entry,use,fight);
        if (use.triggered||use.activated||use.lost) usedRelics.add(use.id);
        ownedRelics.add(use.id);
      }
    }
    for (const id of ownedCards) score(row('cards',id),run);
    for (const id of usedVirtues) score(row('virtues',id),run);
    for (const id of ownedRelics) score(row('relics',id),run);
    for (const id of usedRelics) {
      const relic=row('relics',id);
      add(relic,'usedRuns');
      if (finished(run)) add(relic,'usedDecided');
      if (run.outcome==='victory') add(relic,'usedWins');
    }
  }
  const opponents=opponentStats(runs.flatMap(run=>run.detail?.fights??[]));
  result.enemies=opponents.enemies;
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
  ...opponentEffectColumns('cursesGiven','Curses given',locationGivesCurses)];
const cardFlowColumns=[
  {key:'drawn',label:'Drawn',get:row=>row.flowFights?row.drawn:null,format:number},
  field('played','Played'),
  {key:'leftInHand',label:'In hand at cleanup',get:row=>row.flowFights?row.leftInHand:null,format:number},
  {key:'flowFights',label:'Fights tracked',get:row=>row.flowFights??0,format:number}
];
const cardImpactColumns=[['dotDamage','Poison and Bleed HP'],['hpSaved','HP saved']].map(([key,label])=>({
  key,label,get:row=>row[key]??(row.cardImpactTracked?0:null),format:number
}));
const tables = {
  cards:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    ...cardFlowColumns,field('replayed','Replayed'),field('activated','Activated'),field('damage','HP dealt'),...cardImpactColumns,
    field('kills','Kills'),field('runs','Runs owned'),wins('Win rate owned')],
  paths:[...pathChoiceColumns,rate('pickRate','Choice rate','picked','offered')],
  fights:[...pathChoiceColumns,...fightColumns],
  locations:[...pathChoiceColumns,...locationColumns,...fightColumns.slice(1).filter(column=>column.key!=='avgDamage')],matchups:fightColumns,
  enemies:[...enemyColumns,...enemyEffectColumns],
  virtues:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    field('bonus','Region resolves'),field('resolved','Resolved'),field('used','Applied'),field('runs','Runs applied'),wins('Win rate applied')],
  relics:[field('dealt','Dealt'),field('triggered','On-deal effects'),field('activated','Activated'),field('lost','Lost for effect'),
    field('damage','HP dealt'),...cardImpactColumns,field('kills','Kills'),
    field('runs','Runs owned'),wins('Win rate owned'),field('usedRuns','Runs used'),rate('usedWinRate','Win rate used','usedWins','usedDecided')],
  heroes:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate')],
  difficulty:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate')],
  campfires:[field('runs','Uses'),field('healed','HP restored'),average('avgHeal','Avg HP restored','healed','runs'),wins('Run win rate')]
};

function table(type,entries,options,columns=tables[type]) {
  const {button=label=>label,escape,preview,sort,sortKind,ascending}=options;
  const rows=[...entries.values()].map(row=>({...row,art:row.art??artFor(type,row.id)}));
  const opponent=type==='enemies'||type==='locations';
  const customSort=!opponent&&type===sortKind;
  const order=columns.find(column=>customSort&&column.key===sort)??columns[0];
  rows.sort((a,b)=>{
    const left=order.get(a),right=order.get(b);
    if (left===null||right===null) return Number(left===null)-Number(right===null);
    return (customSort&&ascending?left-right:right-left)||
      (a.name??a.art.name).localeCompare(b.name??b.art.name);
  });
  if (!rows.length) return '<p class="stats-empty">No matching records yet.</p>';
  if (['cards','relics','locations','enemies','virtues'].includes(type)) {
    const sort=button&&!opponent?`<div class="stats-gallery-sort"><label>Sort by <select data-stats-gallery-sort="${type}">
      ${columns.map(column=>`<option value="${column.key}"${column===order?' selected':''}>${column.label}</option>`).join('')}</select></label>
      ${button(sortKind===type&&ascending?'Low to high':'High to low','stats-sort',{
        value:type+':'+order.key,css:'quiet',pressed:sortKind===type&&ascending, label:'Reverse sort direction'
      })}</div>`:'';
    const items=rows.map(row=>({id:row.id,name:row.name??row.art.name,assets:[row.art],count:opponent?row.seen:1,
      values:columns.filter(column=>!column.visible||column.visible(row))
        .flatMap(column=>{
          const value=column.get(row);
          return opponent&&value===0?[]:[[column.label,column.format(value,row)]];
        })
    }));
    if (type==='enemies') return [['large','Large enemies'],['small','Small enemies']].map(([size,label])=>{
      const group=items.filter(({id})=>Boolean(enemies[id]?.large)===(size==='large'));
      return group.length?`<section class="stats-enemy-group" data-size="${size}">
        <h3>${label}</h3>${statsGallery(group,options,'enemy')}
      </section>`:'';
    }).join('');
    return sort+statsGallery(items,options,type==='locations'?'location':type==='virtues'?'symbol':'card');
  }
  return `<div class="stats-table-wrap"><table class="stats-table"><thead><tr><th scope="col">Name</th>
    ${columns.map(column=>`<th scope="col"${column===order?` aria-sort="${type===sortKind&&ascending?'ascending':'descending'}"`:''}>
      ${button?button(column.label+(column===order?(type===sortKind&&ascending?' ↑':' ↓'):''),'stats-sort',{
        value:type+':'+column.key,css:'quiet'
      }):column.label}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row=>`<tr><th scope="row"><span class="stats-entity">${row.art.image?preview(row.art,'stats-thumb'):''}
      ${escape(row.name??row.art.name)}</span></th>
      ${columns.map(column=>`<td>${column.format(column.get(row),row)}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

function statsGallery(items,{escape,preview},size) {
  const opponent=size==='enemy'||size==='location';
  const heading=['enemy','token','action'].includes(size)?'h4':'h3';
  const artSize=size==='card-usage'?'card':size==='action'?'token':size;
  return `<div class="stats-gallery stats-gallery-${size}${opponent?' stats-gallery-opponents':''}">${items.map(({name,assets=[],symbol,values,count=1})=>
    `<article class="stats-gallery-item">
      ${assets.some(art=>art.image)?`<div class="stats-gallery-art">${assets.filter(art=>art.image).map(art=>preview?.(art,`stats-asset stats-asset-${artSize}`,count)??'').join('')}</div>`:''}
      ${symbol?`<span class="stats-asset stats-asset-symbol stats-action-glyph" style="--symbol-color:${symbol.color}" aria-hidden="true">${escape(symbol.character)}</span>`:''}
      <${heading}>${escape(name)}</${heading}>
      <dl class="stats-gallery-values">${values.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </article>`).join('')}</div>`;
}

function pathAlternativeStats(entries,{escape,preview}) {
  const path=({encounter,location,depth})=>{
    const combat=artFor('fights',encounter), place=artFor('locations',location);
    return `<div class="stats-entity">${combat.image?preview?.(combat,'stats-thumb')??'':''}
      ${escape(encounterName(encounter,depth))}</div><div class="stats-entity">
      ${place.image?preview?.(place,'stats-thumb')??'':''}${escape(locationName(location))}</div>`;
  };
  return `<div class="stats-table-wrap"><table class="stats-table">
    <thead><tr><th scope="col">Picked path</th><th scope="col">Passed path</th><th scope="col">Times picked against</th></tr></thead>
    <tbody>${[...entries.values()].sort((a,b)=>b.picked-a.picked).map(({chosen,passed,picked})=>
      `<tr><td>${path(chosen)}</td><td>${path(passed)}</td><td>${number(picked)}</td></tr>`).join('')}</tbody>
    </table></div>`;
}

const jumpTarget = (id,css='')=>`id="recap-${id}" class="recap-jump-target${css?' '+css:''}" tabindex="-1"`;
const section = (title,body,id) => `<section class="stats-section"><h2${id?' '+jumpTarget(id):''}>${title}</h2>${body}</section>`;

function combatJumps(fights,{button,artImage},combatNumber=(_,index)=>index+1) {
  if (!button||fights.length<2) return '';
  return `<nav class="recap-combat-jumps" aria-label="Jump to combat">${fights.map((fight,index)=>{
    const number=combatNumber(fight,index);
    const name=encounterName(fight.encounter,fight.depth??number-1);
    const art=artFor('fights',fight.encounter);
    const label=encounterLabel(`Combat ${number}`,fight.depth??number-1);
    const image=artImage&&art.image?artImage(art,'recap-combat-jump-art',true):'';
    return button(image+label,'recap-jump',{value:`combat-${index}`,css:'quiet',
      label:`Combat ${number} · ${name}`,nativeTitle:name});
  }).join('')}</nav>`;
}
function recapMetrics(items) {
  return `<dl class="stats-metrics recap-metrics">${items.map(([name,value,digits=1])=>`<div><dt>${name}</dt><dd>${formatNumber(value,digits)}</dd></div>`).join('')}</dl>`;
}


const actNames=['I','II','III','IV'];
function phaseTimingTable(runs,aggregate=false) {
  const timings=runs.filter(run=>run.detail?.phaseTimes?.length);
  if (!timings.length) return '<p class="stats-empty">Phase timing is unavailable for these runs.</p>';
  const phases=Object.entries(phaseTimeLabels);
  const steps=[...phases,['total','Total time']];
  const perRun=timings.map(run=>new Map(phaseTimeRows(run.detail.phaseTimes).map(([act,values])=>[
    act,{...values,total:phases.reduce((sum,[phase])=>sum+(values[phase]??0),0)}
  ])));
  const acts=[...new Set(perRun.flatMap(acts=>[...acts.keys()]))].sort((a,b)=>a-b);
  const row=(label,values)=>`<tr><th scope="row">${label}</th>${steps.map(([step])=>{
    const samples=values(step).filter(Number.isFinite);
    const sum=samples.reduce((total,value)=>total+value,0);
    const value=samples.length?time(sum):'—';
    return `<td>${step==='total'?`<strong>${value}</strong>`:value}${aggregate&&samples.length?`<br><small>${time(mean(samples))} avg</small>`:''}</td>`;
  }).join('')}</tr>`;
  return `${aggregate?`<p class="stats-note">${timings.length} of ${runs.length} filtered runs have phase timing. Averages use runs that reached each phase.</p>`:''}
    ${timings.some(run=>run.detail.phaseTimesPartial)?'<p class="stats-note">Some runs started recording phase time after the adventure began.</p>':''}
    <div class="stats-table-wrap"><table class="stats-table stats-phase-time"><thead><tr><th scope="col">Act</th>${steps.map(([,label])=>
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
  if (!fight.cardFlow) return;
  const uses=fight.cards.filter(use=>seat===null||use.seat===seat);
  const owned=fight.party.flatMap((hero,index)=>seat===null||seat===index?hero.cards??[]:[]);
  for (const id of new Set([...owned,...uses.map(use=>use.id)])) {
    const row=rows.get(id)??{id};
    const entries=uses.filter(use=>use.id===id);
    row.flowFights=(row.flowFights??0)+1;
    row.drawn=(row.drawn??0)+total(entries,'drawn');
    row.leftInHand=(row.leftInHand??0)+total(entries,'leftInHand');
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

function drawsOutsideRed(fights,uses) {
  return fights.some(fight=>fight.abilityUsageTracking)||uses.some(use=>use.drawnOutsideRed>0)
    ?total(uses,'drawnOutsideRed'):null;
}

function runCardUsage(fights,options,seat=null) {
  const uses=fights.flatMap(fight=>fight.cards.filter(use=>seat===null||use.seat===seat));
  const rankTracked=fights.some(fight=>fight.abilityUsageTracking)||uses.some(use=>use.playsByRank);
  const totals=recapMetrics([
    ['Cards played',total(uses,'played')],['Energy spent on cards',total(uses,'energy')],
    ['Cards drawn',drawsOutsideRed(fights,uses)],
    ...['Front','Middle','Back'].map(rank=>[
      'Cards played from '+rank,rankTracked?total(uses.map(use=>use.playsByRank??{}),rank.toLowerCase()):null
    ])
  ]);
  const groups=new Map();
  for (const use of uses) {
    if (!groups.has(use.id)) groups.set(use.id,[]);
    groups.get(use.id).push(use);
  }
  const items=[];
  for (const [id,rows] of groups) {
    const art=artFor('cards',id);
    const values=nonzeroCardStats([
      ['Drawn',total(rows,'drawn')],['Played',total(rows,'played')],
      ['Unplayed',total(rows,'leftInHand')+total(rows,'removedUnplayed')],
      ['Energy generated',total(rows,'energyGenerated')],...cardEffectValues(rows)
    ]);
    if (values.length) items.push({name:art.name,assets:[art],values,played:total(rows,'played')});
  }
  items.sort((a,b)=>b.played-a.played||a.name.localeCompare(b.name));
  return totals+(items.length?statsGallery(items,options,'card-usage'):'<p>No Ability Cards recorded.</p>');
}

const nonzeroCardStats=values=>values.filter(([,value])=>value>0)
  .map(([label,value,digits])=>[label,formatNumber(value,digits??1)]);

function cardEffectValues(rows) {
  const types=rows.map(row=>row.damageByType??{dotToken:row.dotDamage??0});
  const breakdown=Object.entries(damageTypes).map(([key,label])=>[label,total(types,key)]);
  const dealt=total(rows,'damage');
  const unclassified=dealt-breakdown.reduce((sum,[,value])=>sum+value,0);
  const saved=total(rows,'hpSaved'), healed=total(rows,'healed');
  const mitigation=rows.map(use=>use.mitigationByType??{});
  const blocked=total(mitigation,'blocked'),avoided=total(mitigation,'avoided');
  return [
    ['Damage dealt',dealt],...breakdown,['Unclassified damage',unclassified],
    ['Damage mitigated',saved+healed],['Damage blocked',blocked],['Damage avoided',avoided],
    ['HP healed',healed],['Unclassified damage prevented',saved-blocked-avoided],
    ['Cards drawn',total(rows,'cardsDrawn')],['Push ranks',total(rows,'pushRanks')],
    ['Tokens created',cardTokenTotal(rows,'tokensCreated','tokensGenerated')],
    ...abilityUsageFields.map(([key,label])=>[label,total(rows,key)]),
    ['Token interactions',total(rows,'breakpointsMet')+cardTokenTotal(rows,'tokensSpentByType','tokensSpent')+
      cardTokenTotal(rows,'tokensConsumedByType','tokensConsumed')]
  ];
}

function runEnergyUsage(fights,options,seat=null) {
  const forSeat=rows=>seat===null?rows:rows.filter(row=>row.seat===seat);
  const energyRows=fight=>forSeat([...(fight.basicEnergyUses??[]),...(fight.heroicUses??[]),...fight.relics]);
  const uses=fights.flatMap(energyRows);
  const covered=fights.filter(fight=>fight.energyTracking);
  const fromEnergy=total(uses,'energyGenerated');
  const fromAbilities=total(fights.flatMap(fight=>forSeat(fight.cards)),'energyGenerated');
  const tracked=covered.length||fromEnergy||fromAbilities;
  const rateFromEnergy=total(covered.flatMap(energyRows),'energyGenerated');
  const rateGenerated=rateFromEnergy+total(covered.flatMap(fight=>forSeat(fight.cards)),'energyGenerated');
  const rounds=total(covered,'rounds');
  const spending=fights.flatMap(fight=>{
    const cards=forSeat(fight.cards);
    return fight.abilityUsageTracking||cards.some(card=>Number.isFinite(card.energy))?
      [{amount:total(cards,'energy'),rounds:fight.rounds}]:[];
  });
  const unused=fights.flatMap(fight=>{
    const members=fight.party.filter((_,index)=>seat===null||seat===index);
    const tracked=members.filter(member=>Number.isFinite(member.unusedEnergy));
    if (!tracked.length) return [];
    return [{amount:total(tracked,'unusedEnergy'),rounds:Math.max(...tracked.map(member=>member.energyCleanupRounds??0))}];
  });
  const spentTotal=spending.length?total(spending,'amount'):null;
  const unusedTotal=unused.length?total(unused,'amount'):null;
  const totals=recapMetrics([
    ['Total Energy generated',tracked?fromEnergy+fromAbilities:null],
    ['Energy spent',spentTotal],['Unused Energy',unusedTotal],
    ['Energy from Energy cards',tracked?fromEnergy:null],['Energy from Ability Cards',tracked?fromAbilities:null],
    ['Energy per round',perRound(rateGenerated,rounds),2],['Energy per combat',perRound(rateGenerated,covered.length),2],
    ['Energy spent per round',perRound(spentTotal,total(spending,'rounds')),2],
    ['Energy spent per combat',perRound(spentTotal,spending.length),2],
    ['Unused Energy per round',perRound(unusedTotal,total(unused,'rounds')),2],
    ['Unused Energy per combat',perRound(unusedTotal,unused.length),2]
  ]);
  const groups=new Map(), coveredGroups=new Map();
  for (const use of uses) {
    if (!groups.has(use.id)) groups.set(use.id,[]);
    groups.get(use.id).push(use);
  }
  for (const use of covered.flatMap(energyRows)) {
    coveredGroups.set(use.id,(coveredGroups.get(use.id)??0)+(use.energyGenerated??0));
  }
  const items=[];
  for (const [id,rows] of groups) {
    if (id!=='basic'&&!heroes[id]&&!relics[id]) continue;
    const art=energyArt(id);
    const generated=total(rows,'energyGenerated'), trackedGenerated=coveredGroups.get(id)??0;
    const values=nonzeroCardStats([
      ['Energy generated',generated],
      ['Energy per round',perRound(trackedGenerated,rounds),2],
      ['Energy per combat',perRound(trackedGenerated,covered.length),2],
      ['Put in play',total(rows,'dealt')],['Times refreshed',total(rows,'refreshed')],
      ['Effects triggered',total(rows,'triggered')],['Times lost',total(rows,'lost')],
      ['Times downgraded',total(rows,'downgraded')],...cardEffectValues(rows)
    ]);
    if (values.length) items.push({name:art.name,assets:[art],values,generated});
  }
  items.sort((a,b)=>b.generated-a.generated||a.name.localeCompare(b.name));
  return totals+(items.length?statsGallery(items,options,'card-usage'):'<p>No Energy card stats recorded.</p>');
}

const coverage=(rows,key,label)=>{
  const count=rows.filter(row=>typeof key==='function'?key(row):Boolean(row[key])).length;
  return `<p class="stats-note">${count} of ${rows.length} fights have ${label} recorded.</p>`;
};
const cardImpactCoverage=fights=>coverage(fights,'cardImpactTracking','per-card token damage and HP saved')+
  '<p class="stats-note">HP dealt includes Poison and Bleed. HP saved counts incoming attack damage prevented by the card’s tokens.</p>';

function topDamageSources(fights,options,seat=null) {
  const sources=new Map();
  for (const fight of fights) {
    const tokens=seat===null?fight.tokenDamage:fight.party[seat]?.tokenDamage;
    for (const [kind,rows] of [['cards',fight.cards],['relics',fight.relics],['tokens',Object.entries(tokens??{})
      .map(([id,row])=>({id,damage:seat===null?row.dealt:row,seat}))]]) {
      for (const row of rows) {
        if (!(row.damage>0)||seat!==null&&row.seat!==seat) continue;
        const key=kind+':'+row.id;
        sources.set(key,{id:row.id,kind,damage:(sources.get(key)?.damage??0)+row.damage});
      }
    }
  }
  const leaders=[...sources.values()].sort((a,b)=>b.damage-a.damage);
  const rows=['cards','relics','tokens'].flatMap(kind=>{
    const lead=leaders.find(row=>row.kind===kind);
    if (!lead) return [];
    const art=kind==='tokens'?{name:lead.id,image:'/assets/token/'+lead.id}:artFor(kind,lead.id);
    return statsGallery([{name:art.name,assets:[art],values:[[{cards:'Ability',relics:'Relic',tokens:'Token'}[kind]+' damage',number(lead.damage)]]}],
      options,kind==='tokens'?'symbol':'card');
  });
  return rows.length?'<h3>Top damage sources</h3><div class="recap-damage-sources">'+rows.join('')+'</div>':'';
}

function defensiveHighlights(fights,options,seat=null) {
  const cardTotals=new Map(), tokenTotals=new Map();
  for (const fight of fights) {
    for (const kind of ['cards','relics','heroicUses']) for (const row of fight[kind]??[]) {
      if ((seat!==null&&row.seat!==seat)||!(row.hpSaved>0||row.healed>0)) continue;
      const key=kind+':'+row.id;
      const summary=cardTotals.get(key)??{kind,id:row.id,mitigated:0,healed:0};
      summary.mitigated+=row.hpSaved??0;
      summary.healed+=row.healed??0;
      cardTotals.set(key,summary);
    }
    const scope=seat===null?fight:fight.party[seat];
    if (!scope) continue;
    const tokens=scope.heroTokenImpact??(seat===null?fight.tokenDamage:scope.prevented);
    for (const [id,row] of Object.entries(tokens??{})) {
      const amount=scope.heroTokenImpact?row.prevented:seat===null?row.preventedForHeroes:row;
      if (amount>0) tokenTotals.set(id,{id,mitigated:(tokenTotals.get(id)?.mitigated??0)+amount});
    }
  }
  const items=[
    ['Top damage-mitigating card',cardTotals,'mitigated','Damage mitigated','card'],
    ['Top damage-mitigating token',tokenTotals,'mitigated','Damage mitigated','token'],
    ['Top healing card',cardTotals,'healed','HP healed','card']
  ];
  return '<div class="recap-damage-sources">'+items.map(([title,totals,field,label,size])=>{
    const lead=[...totals.values()].filter(row=>row[field]>0).sort((a,b)=>b[field]-a[field])[0];
    const art=lead&&(size==='token'?{name:lead.id[0].toUpperCase()+lead.id.slice(1),image:'/assets/token/'+lead.id}:
      lead.kind==='heroicUses'?energyArt(lead.id):artFor(lead.kind,lead.id));
    return `<div><h3>${title}</h3>${lead
      ?statsGallery([{name:art.name,assets:[art],values:[[label,number(lead[field])]]}],options,size)
      :'<p class="stats-note">No recorded source.</p>'}</div>`;
  }).join('')+'</div>';
}

const damageDealt = fight => fight.damageDealt??total(fight.cards,'damage')+total(fight.relics,'damage');
const totalOverkill = rows => rows.some(row=>row.overkillDamage!==undefined)?total(rows,'overkillDamage'):null;
const perRound = (value,rounds) => rounds>0&&value!=null?value/rounds:null;

const offenseColors={
  'Attack damage':'#ee8078', 'True damage':'#898989', 'Attack token damage':'#f2d65c',
  'DoT token damage':'#f7a873', 'Ability damage':'#ffffff', 'Unsplit token damage':'#c89be8', 'Unclassified damage':'#a4adbf'
};

function recapPie(label,value,entries) {
  const sorted=[...entries].sort(([,a],[,b])=>(b??-Infinity)-(a??-Infinity));
  const sum=sorted.reduce((total,[,amount])=>total+Math.max(0,amount??0),0);
  let angle=0;
  const stops=sorted.flatMap(([,amount,color])=>{
    if (!(amount>0)) return [];
    const start=angle;
    angle+=amount/sum*100;
    return `${color} ${start}% ${angle}%`;
  });
  return `<div class="recap-pie">
    <div class="recap-pie-ring"${stops.length?` style="--pie-fill:conic-gradient(${stops.join(',')})"`:''}>
      <div class="recap-pie-total"><strong>${number(value)}</strong><span>${label}</span></div>
    </div>
    <dl class="recap-pie-legend">${sorted.map(([name,amount,color])=>
      `<div><dt><i style="--slice-color:${color}" aria-hidden="true"></i>${name}</dt><dd>${number(amount)}</dd></div>`).join('')}</dl>
  </div>`;
}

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

function runControl(fights) {
  const pushes=fights.filter(fight=>Number.isFinite(fight.enemiesPushed));
  const move=fights.flatMap(fight=>fight.tokensSpent?[fight.tokensSpent]:[]);
  const energy=fights.filter(fight=>Number.isFinite(fight.energyOutsideRed));
  return `<section class="recap-summary-chart recap-control"><h3>Control</h3>${recapMetrics([
    ['Cards drawn (excluding RED)',drawsOutsideRed(fights,fights.flatMap(fight=>fight.cards))],
    ['Enemies pushed',pushes.length?total(pushes,'enemiesPushed'):null],
    ['Move spent',move.length?total(move,'move'):null],
    ['Energy refreshed or played (excluding RED)',energy.length?total(energy,'energyOutsideRed'):null]
  ])}</section>`;
}

function runSummaryCharts(fights,damage,kills,rounds,includeControl=false) {
  const split=splitDamage(fights,damage);
  const breakdown=split.length?split:damage>0?[['Unclassified damage',damage]]:
    ['attack','true','attackToken','dotToken'].map(id=>[damageTypes[id],null]);
  if (!breakdown.some(([label])=>label===damageTypes.ability)) breakdown.push([damageTypes.ability,null]);
  const {avoided,blocked,healed:trackedHealing,rounds:defenseRounds,trackedFights}=defenseTotals(fights);
  const taken=fights.reduce((sum,fight)=>sum+total(fight.party,'damage'),0);
  const healed=fights.reduce((sum,fight)=>sum+total(fight.party,'healed'),0);
  const offense=recapPie('Damage dealt',damage,breakdown.map(([label,value])=>[label,value,offenseColors[label]]));
  const defense=recapPie('Damage mitigated',(avoided??0)+(blocked??0)+healed,[
    ['Damage avoided',avoided,'#c89be8'],['Damage blocked',blocked,'#76b8ef'],['HP healed',healed,'#79ce9c']
  ]);
  return `<div class="recap-summary-charts">
    <section class="recap-summary-chart"><h3>Offense</h3><div class="recap-summary-chart-body">
      ${offense}${recapMetrics([
        ['Damage per round',perRound(damage,rounds),2],['Enemies defeated',kills],['Overkill damage',totalOverkill(fights)]
      ])}
    </div></section>
    <section class="recap-summary-chart"><h3>Defense</h3><div class="recap-summary-chart-body">
      ${defense}${recapMetrics([
        ['Damage mitigated per round',perRound((avoided??0)+(blocked??0)+trackedHealing,defenseRounds),2],
        ['Damage taken',taken],['Damage taken per round',perRound(taken,rounds),2]
      ])}
    </div>
      ${trackedFights<fights.length?`<p class="stats-note">${trackedFights} of ${fights.length} fights have damage prevention recorded. Mitigation per round uses those fights.</p>`:''}
    </section>
    ${includeControl?runControl(fights):''}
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
  return statsGallery(Object.keys(virtueFace).map(name=>({
    name,assets:[artFor('virtues',name)],values:[
      ['Times seen',number(seen.get(name)??0)],['Times picked',number(picked.get(name)??0)]
    ]
  })),options,'symbol');
}

function encounterStats(fights,options,{seat=null,afterEnemies=''}={}) {
  const opponents=opponentStats(fights,seat);
  const columns=seat===null?tables.enemies:[recorded('defeated','Defeated'),...tables.enemies.slice(1)];
  return `${section('Enemies',table('enemies',opponents.enemies,options,columns))}
    ${afterEnemies}
    ${section('Locations',table('locations',opponents.locations,options,locationColumns))}`;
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

function heroRunDetail(run,seat,options) {
  const {escape}=options;
  const performance=heroPerformance(run,seat);
  const {fights,dps}=performance;
  const combatStats=fights.map(({fight,member})=>({...member,rounds:fight.rounds}));
  const hero=run.party[seat];
  const picks=run.detail.drafts.filter(draft=>draft.status==='claimed')
    .flatMap(draft=>draft.pairs.flat()).filter(pair=>pair.seat===seat);
  const virtues=run.detail.virtues.filter(use=>use.seat===seat);
  const additions=(run.detail.deckChanges??[]).filter(change=>change.seat===seat);
  const biggest=biggestHit(fights.map(({fight,member})=>member.biggestHit??
    (fight.biggestHit?.source.seat===seat?fight.biggestHit:null)));
  return `
    ${section(escape(hero.name)+' · Personal stats',`${heroSummaryCharts(performance)}${recapMetrics([
      ['DPS',dps,2],
      ['Exhaustions',fights.reduce((sum,{fight})=>sum+total(fight.sources.filter(source=>source.seat===seat),'kills'),0)],
      ['Cards played',total(fights.flatMap(row=>row.cards),'played')],['Biggest hit',biggest?.amount]
    ])}
    <p class="stats-note">DPS uses damage in fights with recorded combat time.</p>
    ${fights.some(row=>!row.tracked)?'<p class="stats-note">Older fights show recorded Ability and Relic damage. Other sources may be missing.</p>':''}`)}
    ${section('Damage by fight',combatJumps(fights.map(row=>row.fight),options,fight=>run.detail.fights.indexOf(fight)+1)+
      (fights.length?`<div class="recap-fight-list">${fights.map((record,index)=>
        combatRecap(run,record.fight,index,run.detail.fights.indexOf(record.fight)+1,options,record,seat)).join('')}</div>`:
        '<p>No recorded fights.</p>'),'combats')}
    ${section('Offensive Highlights',hitHighlights(fights.map(({fight,member})=>({
      biggestHit:member.biggestHit??(fight.biggestHit?.source.seat===seat?fight.biggestHit:null),
      biggestAreaHit:member.biggestAreaHit
    })),options)+topDamageSources(fights.map(({fight})=>fight),options,seat))}
    ${section('Defensive Highlights',defensiveHighlights(fights.map(({fight})=>fight),options,seat))}
    ${section('Ability Cards',runCardUsage(fights.map(({fight})=>fight),options,seat),'cards')}
    ${section('Energy',runEnergyUsage(fights.map(({fight})=>fight),options,seat),'energy')}
    ${section('Tokens',tokenStats(combatStats,options,true),'tokens')}
    ${section('Actions',actionTotals(fights.map(({fight})=>fight),options,seat),'actions')}
    ${section('Virtues',virtueTotals(run.detail,options,seat))}
    ${encounterStats(fights.map(({fight})=>fight),options,{seat})}
    ${section('Deck changes',recapMetrics([
      ['Draft picks',picks.length],['Virtues resolved',virtues.length],['Combat additions',additions.length],
      ['Cards removed',virtues.filter(use=>use.before&&!use.after).length],
      ['Cards upgraded or replaced',virtues.filter(use=>use.before&&use.after).length]
    ]),'decks')}`;
}

function heroSummaryCharts({fights,damage,rounds}) {
  const heroFights=fights.map(({fight,member})=>({
    party:[member],rounds:fight.rounds,damageByType:member.damageByType,overkillDamage:member.overkillDamage
  }));
  return runSummaryCharts(heroFights,damage,total(fights,'kills'),rounds);
}

function combatRecap(run,fight,index,combatNumber,{escape,preview,artImage,button,mapHexFaces},personal,seat) {
  const depth=fight.depth??combatNumber-1;
  const name=encounterName(fight.encounter,depth);
  const location=locationName(fight.location);
  const art=artFor('fights',fight.encounter);
  const hex=encounters[fight.encounter]&&mapHexFaces&&button?button(`<span class="map-hex-face">${mapHexFaces({...fight,depth},true)}</span>`,
    'card-face',{css:'recap-hex',label:`Inspect ${name} map hex`}):art.image?preview?.(art,'stats-thumb')??'':'';
  const members=personal?[[seat,personal.member]]:[...fight.party.entries()];
  const hp=members.map(([index,member])=>{
    const hero=run.party[index];
    const portrait=artFor('heroes',hero?.id);
    return `<li>${artImage&&portrait.image?artImage(portrait,'recap-hero-portrait',true):''}
      <div><strong>${escape(hero?.name??'Hero')}</strong><small>HP ${number(member.startHp)} → ${number(member.endHp)}</small></div></li>`;
  }).join('');
  const charts=personal?heroSummaryCharts({fights:[personal],damage:personal.damage,rounds:fight.rounds}):
    runSummaryCharts([fight],damageDealt(fight),total(Object.values(fight.enemies??{}),'defeated'),fight.rounds);
  const result={won:'Won',lost:'Lost',ongoing:'Unfinished'}[fight.result]??fight.result;
  return `<article ${jumpTarget('combat-'+index,'recap-fight')} data-result="${escape(fight.result)}">
    ${hex}<div class="recap-fight-details">
      <header><h3>${encounterLabel(`Combat ${combatNumber}`,depth)} · ${escape(name)}</h3>
        <p>${escape(location)}</p><p><b>${escape(result)}</b> · ${fight.rounds} rounds · ${time(fight.durationMs)}</p></header>
      ${hp?`<ul class="recap-hp" aria-label="Hero starting and ending HP">${hp}</ul>`:''}
      ${charts}
    </div></article>`;
}

const tokenShapes={Circular:['strength','stealth','block','weak','blind','vulnerable'],
  Diamond:['keen','tough','ward','poison','bleed'],Hex:['move','power','mark','focus','mana']};
const specialTokens=new Set(['focus','mana']);
const usedTokens=new Set([...tokenShapes.Circular,'ward']);
const spentTokens=new Set(['move','power',...specialTokens]);
const attackBonusTokens=new Set(['strength','keen','vulnerable']);
const dotTokens=new Set(['poison','bleed']);
const avoidanceTokens=new Set(['blind','stealth']);
const blockingTokens=new Set(['block','weak','tough']);
const tokenType=id=>specialTokens.has(id)?'Special':negativeTokens.includes(id)?'Negative':'Positive';

function tokenStats(fights,options,personal=false) {
  const heroGains=fight=>fight.heroTokenGains??(fight.tokenGains&&Object.fromEntries(
    Object.entries(fight.tokenGains).filter(([id])=>!negativeTokens.includes(id))));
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
  const indirect=(id,fight,field)=>fight.indirectTokenImpact?.[id]?.[field]??0;
  const ids=[...new Set(fights.flatMap(fight=>[
    ...Object.keys(heroGains(fight)??{}),...Object.keys(fight.tokensApplied??{}),
    ...Object.keys(fight.heroTokenUses??fight.tokensUsed??fight.tokensConsumed??{}),...Object.keys(fight.tokenBreakpoints??{}),
    ...Object.keys(fight.heroTokenImpact??fight.tokenImpactByType??fight.tokenDamage??{}),
    ...Object.keys(fight.indirectTokenImpact??{})
  ].filter(id=>gainCount(id,fight)>0||read(fight.tokensApplied,id)>0||usageCount(id,fight)>0||
    read(fight.tokenBreakpoints,id)>0||impact(id,fight,'attack')>0||impact(id,fight,'dot')>0||
    ['damage','prevented','healed'].some(field=>indirect(id,fight,field)>0)||
    ((fight.heroTokenImpact!==undefined||!negativeTokens.includes(id))&&mitigated(id,fight)>0))))];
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
    if (attackBonusTokens.has(id)||attackDealt>0) add('Attack token damage dealt',attackDealt);
    if (dotTokens.has(id)) addCount('DoT token damage dealt',measure(fight=>impact(id,fight,'dot')));
    if (avoidanceTokens.has(id)||blockingTokens.has(id)) {
      const label=avoidanceTokens.has(id)?'Damage avoided':'Damage blocked';
      add(label,measure(fight=>mitigated(id,fight)).value);
    }
    if (id==='ward') add('Effects blocked',measure(wardBlocks).value);
    add('Indirect damage dealt',measure(fight=>indirect(id,fight,'damage')).value);
    add('Indirect damage mitigated',measure(fight=>indirect(id,fight,'prevented')).value);
    add('Indirect HP healed',measure(fight=>indirect(id,fight,'healed')).value);
    if (negative||applied.value>0) add('Peak on an enemy',peak(id,fight=>fight.appliedTokenPeaks));
    if (!negative||gained.value>0) add('Peak held',peak(id,fight=>fight.heroTokenPeaks??(!negative?fight.tokenPeaks:null)));
    const name=id[0].toUpperCase()+id.slice(1);
    return [id,{name,assets:[{name,image:'/assets/token/'+id}],values}];
  }));
  const ordered=Object.values(tokenShapes).flat();
  ordered.push(...ids.filter(id=>!ordered.includes(id)));
  const groups=['Positive','Negative','Special'].map(type=>{
    const itemsOfType=ordered.filter(id=>items.has(id)&&tokenType(id)===type).map(id=>items.get(id));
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
    ${groups||'<p class="stats-empty">No token changes recorded.</p>'}`;
}

const recapActionNames=[
  ['Attack',['Attack'],'Damage dealt'],['Heal',['Heal'],'Healing given'],
  ['Push',['Push'],'Ranks pushed'],['Draw',['Draw'],'Cards drawn'],
  ['Discard',['Discard','Cleanup Discard'],'Cards discarded'],
  ['Loss',['Lose Ability','Lose Energy','Cleanup Loss'],'Cards lost'],
  ['Refresh',['Refresh Energy','Refresh Ability'],'Cards refreshed'],
  ['Downgrade',['Downgrade Heroic Energy'],'Heroic Energy downgraded'],
  ['Gain Curse',['Receive Curse'],'Curses gained']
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
    if (seat===null) return [fight];
    const member=fight.party[seat];
    if (!member) return [];
    return [{...member,biggestHit:member.biggestHit??(fight.biggestHit?.source.seat===seat?fight.biggestHit:null),
      biggestAreaHit:member.biggestAreaHit??(fight.biggestAreaHit?.source.seat===seat?fight.biggestAreaHit:null)}];
  });
  const measured=scopes.some(scope=>scope.actionTotals);
  const members=seat===null?scopes.flatMap(fight=>fight.party):scopes;
  const healing=(field,fallback=null)=>members.some(member=>member[field]!=null)?total(members,field):fallback;
  const sum=keys=>{
    const rows=scopes.flatMap(scope=>keys.flatMap(key=>scope.actionTotals?.[key]?[scope.actionTotals[key]]:[]));
    return rows.length||measured?{count:total(rows,'count'),value:total(rows,'value')}:{count:null,value:null};
  };
  const statsByName=Object.fromEntries(recapActionNames.map(([name,keys])=>[name,sum(keys)]));
  const totalActions=measured?Object.entries(statsByName).reduce((count,[name,row])=>
    count+(name==='Gain Curse'?0:row.count),0):null;
  const maxes=scopes.map(greatestAttack).filter(Number.isFinite);
  const extras={
    Attack:[['Greatest single Attack',maxes.length?Math.max(...maxes):null]],
    Heal:[['Healing received',healing('healed')],['Unused healing',healing('overhealing')]],
    Discard:[['Discarded at cleanup',sum(['Cleanup Discard']).value]],
    Loss:[['Ability cards lost',sum(['Lose Ability','Cleanup Loss']).value],['Energy cards lost',sum(['Lose Energy']).value]],
    Refresh:[['Energy cards refreshed',sum(['Refresh Energy']).value],['Other cards refreshed',sum(['Refresh Ability']).value]]
  };
  const items=recapActionNames.map(([name,,label])=>{
    const {count,value}=statsByName[name];
    const symbol=name==='Downgrade'?{character:'↓',color:'#e0b83f'}:actionSymbols[name==='Loss'?'Lose':name];
    return {
      name,symbol,assets:name==='Gain Curse'?[{name,image:'/assets/curse'}]:[],
      values:[
        ['Times performed',count],[label,name==='Heal'?healing('healingGiven',value):value],
        ...(extras[name]??[])
      ].map(([name,amount])=>[name,number(amount)])
    };
  });
  return recapMetrics([['Total actions performed',totalActions]])+statsGallery(items,options,'action');
}

const biggestHit = hits => hits.filter(Boolean).sort((a,b)=>b.amount-a.amount||(b.totalDamage??b.amount)-(a.totalDamage??a.amount))[0];

function biggestHitMarkup(biggest,{escape,preview},area=false) {
  const card=biggest&&artFor(biggest.source.type,biggest.source.id);
  if (!biggest) return `<p class="stats-note">${area?'No multi-target damage highlight recorded.':'No single-hit highlight recorded.'}</p>`;
  const enemyCount=biggest.enemiesHit??0, locationCount=biggest.locationsHit??0;
  const targets=[enemyCount?`${enemyCount} ${enemyCount===1?'enemy':'enemies'}`:'',locationCount?'1 location':''].filter(Boolean).join(' and ');
  const overkillLabel=amount=>Number.isFinite(amount)?` (${number(amount)} overkill)`:'';
  return `<div class="recap-highlight">${card.image?preview(card,'stats-asset stats-asset-card'):''}
    <div><h3>${area?'Biggest multi-target attack':'Biggest single hit'} · ${number(area?biggest.totalDamage:biggest.amount)} damage${overkillLabel(area?biggest.totalOverkillDamage:biggest.overkillDamage)}</h3><p>${escape(card.name)} → ${escape(enemies[biggest.target]?.name??locationName(biggest.target))}</p>
    ${enemyCount+locationCount>1?`<p>${targets} hit${area?'':` · ${number(biggest.totalDamage)} total damage${overkillLabel(biggest.totalOverkillDamage)}`}</p>`:''}</div></div>`;
}

function hitHighlights(fights,options) {
  const single=biggestHit(fights.map(fight=>fight.biggestHit));
  const area=fights.flatMap(fight=>{
    if (fight.biggestAreaHit) return [fight.biggestAreaHit];
    const hit=fight.biggestHit;
    return (hit?.enemiesHit??0)+(hit?.locationsHit??0)>1?[hit]:[];
  }).sort((a,b)=>b.totalDamage-a.totalDamage||b.amount-a.amount)[0];
  return biggestHitMarkup(single,options)+biggestHitMarkup(area,options,true);
}

export function runDetail(run, options, seat=null) {
  if (!run.detail) return '<p class="stats-empty">Detailed tracking is unavailable for this run.</p>';
  if (seat!==null&&run.party[seat]) return heroRunDetail(run,seat,options);
  const {escape,preview}=options;
  const {fights,virtues,drafts,campfires,deckChanges=[]}=run.detail;
  const show=(art,css='stats-thumb')=>art?.image?preview(art,css):'';
  const hero=seat=>run.party[seat]?.name??'Hero';
  const sourceArt=row=>artFor({enemy:'enemies',location:'locations'}[row.type]??row.type,row.id);
  const picked=drafts.filter(draft=>draft.status==='claimed').flatMap(draft=>draft.pairs.flat().filter(pair=>pair.seat!==null));
  const passed=drafts.filter(draft=>draft.status==='claimed').flatMap(draft=>draft.pairs.flat()).filter(pair=>pair.seat===null).length;
  const added=virtues.filter(use=>use.name==='Add'&&use.after);
  const removed=virtues.filter(use=>use.before&&!use.after);
  const replacements=virtues.filter(use=>use.before&&use.after);
  const kills=fights.reduce((sum,fight)=>sum+total(Object.values(fight.enemies??{}),'defeated'),0);
  const defeats=fights.flatMap(fight=>fight.sources.filter(source=>source.kills));
  const exhausted=defeats.length||fights.some(fight=>fight.party.some(member=>member.startHp>0&&member.endHp!=null&&member.endHp<=0));
  const totalDealt=fights.reduce((sum,fight)=>sum+damageDealt(fight),0);
  const rounds=total(fights,'rounds');
  const chip=(art,label)=>`<div class="recap-chip">${show(art)}<div><b>${escape(art.name)}</b><small>${escape(label)}</small></div></div>`;
  const changeArt=ref=>ref?show(cardRef(ref),'stats-card'):'';
  const exhaustionSection=exhausted?section('What exhausted the heroes',defeats.length?
    `<div class="recap-chips">${defeats.map(row=>chip(sourceArt(row),hero(row.seat)+' · '+row.kills+' KO'+(row.kills===1?'':'s'))).join('')}</div>`:
    '<p>Exhaustion source unavailable.</p>'):'';
  return `
    ${section('Game time',phaseTimingTable([run]))}
    ${section('Run Aspects',`${runSummaryCharts(fights,totalDealt,kills,rounds,true)}
    ${recapMetrics([['Total rounds played',rounds]])}
    ${fights.some(fight=>fight.damageDealt===undefined)?'<p class="stats-note">Older fights include recorded Ability and Relic damage. Other damage sources may be missing.</p>':''}`)}
    ${section('Combats',fights.length?`<div class="recap-fight-list">${fights.map((fight,index)=>
      combatRecap(run,fight,index,index+1,options)).join('')}</div>`:'<p>No fights taken.</p>','combats')}
    ${section('Offensive Highlights',hitHighlights(fights,options)+topDamageSources(fights,options))}
    ${section('Defensive Highlights',defensiveHighlights(fights,options))}
    ${section('Ability Cards',runCardUsage(fights,options),'cards')}
    ${section('Energy',runEnergyUsage(fights,options),'energy')}
    ${section('Tokens',tokenStats(fights,options),'tokens')}
    ${section('Actions',actionTotals(fights,options),'actions')}
    ${section('Virtues',virtueTotals(run.detail,options))}
    ${encounterStats(fights,options,{afterEnemies:exhaustionSection})}
    ${section('Choices by act',actChoices(run,options))}
    ${section('Deck changes',`
      <p>${picked.length} draft picks · ${passed} passed · ${added.length} Add Virtues · ${deckChanges.length} combat additions · ${removed.length} removed · ${replacements.length} upgraded or replaced</p>
      ${run.party.map((member,seat)=>`<article class="recap-deck"><h3>${escape(member.name)}</h3><div class="recap-changes">
        ${picked.filter(pair=>pair.seat===seat).map(pair=>`<div>${changeArt({type:'card',id:pair.id})}<small>Draft pick</small></div>`).join('')}
        ${deckChanges.filter(change=>change.seat===seat).map(change=>`<div>${changeArt({type:'card',id:change.id})}
          <small>Added in combat${change.source?' · '+escape(artFor('cards',change.source).name):''}</small></div>`).join('')}
        ${virtues.filter(use=>use.seat===seat&&(use.before||use.after)).map(use=>`<div>
          <span class="stats-before-after">${changeArt(use.before)}${use.before&&use.after?' → ':''}${changeArt(use.after)}</span>
          <small>${escape(use.name)}${use.before&&!use.after?' · Removed':''}</small></div>`).join('')}
      </div></article>`).join('')}`)}
    ${section('Final decks',`<div class="recap-fights">${run.party.filter(member=>member.deckIds).map(member=>`<article class="recap-deck">
      <h3>${escape(member.name)}</h3><h4>Ability Deck · ${member.deckIds.length}</h4>
      <div class="stats-art-deck">${member.deckIds.map(id=>show(artFor('cards',id),'stats-asset stats-asset-card')).join('')}</div>
      <h4>Energy Deck · ${member.energyIds.length+(member.heroicIds?.length??0)}</h4>
      <div class="stats-art-deck">${member.energyIds.map(id=>show(energyArt(id),'stats-asset stats-asset-card')).join('')}${(member.heroicIds??[]).map(source=>show(energyArt(source.id,source.upgraded),'stats-asset stats-asset-card')).join('')}</div>
      </article>`).join('')}</div>`,'decks')}
    ${section('Campfire',campfires.map(item=>`<p>${escape(encounterName(item.encounter,item.depth))} · ${time(item.elapsedMs)} ·
      ${item.after.map((hp,seat)=>escape(hero(seat))+' '+item.before[seat]+' → '+hp+' HP').join(' · ')}</p>`).join('')||'<p>Campfire unused.</p>')}`;
}

function actChoices(run,{escape}) {
  const {fights,drafts,virtues,deckChanges=[],campfires}=run.detail;
  const cardName=ref=>ref?.type==='card'?cards[ref.id]?.name:ref?energyArt(ref.id,ref.upgraded).name:null;
  const party=seat=>run.party[seat]?.name??'Hero';
  const acts=[...new Set([...drafts.map(draft=>draft.depth+2),...fights.map(fight=>fight.depth+1)])]
    .filter(act=>act>=1&&act<=4).sort((a,b)=>a-b);
  return acts.map(act=>{
    const draftsForAct=drafts.map((draft,index)=>({draft,index})).filter(({draft})=>draft.depth+2===act&&draft.status==='claimed');
    const taken=fights.filter(fight=>fight.depth+1===act);
    const additions=deckChanges.filter(change=>change.depth+1===act||change.depth===undefined&&taken.some(fight=>fight.encounter===change.encounter));
    const fires=campfires.filter(fire=>Math.min(4,fire.depth+2)===act);
    const picks=draftsForAct.flatMap(({draft})=>draft.pairs.flat().filter(pair=>pair.seat!==null));
    const edits=virtues.filter(use=>draftsForAct.some(({index})=>index===use.draft)&& (use.before||use.after));
    return `<article class="recap-deck"><h3>${actNames[act-1]}</h3>
      ${picks.length?`<ul>${picks.map(pick=>`<li>${escape(party(pick.seat))} drafted ${escape(cards[pick.id]?.name??pick.id)} · ${escape(pick.virtue)}</li>`).join('')}</ul>`:''}
      ${edits.length?`<ul>${edits.map(use=>`<li>${escape(party(use.seat))} · ${escape(use.name)} ·
        ${escape([cardName(use.before),cardName(use.after)].filter(Boolean).join(' → '))}</li>`).join('')}</ul>`:''}
      ${fires.map(fire=>`<p><strong>Campfire</strong> · ${number(fire.after.reduce((sum,hp,index)=>sum+hp-fire.before[index],0))} HP restored</p>`).join('')}
      ${taken.map(fight=>`<p><strong>Chosen path</strong> · ${escape(encounterName(fight.encounter,fight.depth))} · ${escape(locationName(fight.location))}</p>
        ${fight.alternatives?.length?`<p class="stats-note">Available · ${fight.alternatives.map(option=>
          `${escape(encounterName(option.encounter,option.depth??fight.depth))} at ${escape(locationName(option.location))}`).join(' · ')}</p>`:''}`).join('')}
      ${additions.length?`<ul>${additions.map(change=>`<li>${escape(party(change.seat))} added ${escape(cards[change.id]?.name??change.id)} in combat</li>`).join('')}</ul>`:''}
    </article>`;
  }).join('')||'<p>No choices recorded.</p>';
}

function filterSelect(label,key,values,filter,escape) {
  const selected=filter[key]??'';
  return `<label>${label}<select data-stats-filter="${key}">
    ${values.map(([value,name])=>`<option value="${escape(value)}" ${value===selected?'selected':''}>${escape(name)}</option>`).join('')}
    </select></label>`;
}

export function statsView({runs,filter,tab,selected,recap,loading,error,historyAccount,historyAccounts,canErase,resultOutcome,...options}) {
  const {button,escape,artImage,runDeviceMark}=options;
  const accountName=historyAccounts?.find(account=>account.id===historyAccount)?.name;
  if (selected) return `<main class="stats-screen" ${resultOutcome?`data-result-outcome="${resultOutcome}"`:''}>
    ${button('← Back',resultOutcome?'result-recap-back':'stats-all',{
      css:'quiet stats-back',label:resultOutcome?'Back to '+resultOutcome:'Back to run history'
    })}
    <div class="stats-heading"><h1 ${jumpTarget('overview')}>Run recap</h1><div class="stats-heading-actions">
      ${button('Replay run','run-replay')}${button('Export Run JSON','stats-export',{css:'quiet'})}
      ${canErase?button('Erase Run','erase-run',{css:'quiet'}):''}
    </div></div>
    ${accountName?`<p class="stats-note">${escape(accountName)}’s run history</p>`:''}
    ${recap(selected,options.recapSeat)}
    ${runDetail(selected,options,options.recapSeat)}</main>`;
  const matching=filterRuns(runs,filter);
  const measured=matching.filter(run=>run.detail);
  const decided=matching.filter(finished);
  const wins=decided.filter(run=>run.outcome==='victory').length;
  const fights=measured.flatMap(run=>run.detail.fights);
  const decks=fights.flatMap(fight=>fight.party);
  const recordedTime=mode=>time(mean(matching.filter(run=>run.mode===mode&&Number.isFinite(run.durationMs)).map(run=>run.durationMs)));
  const groups=[['sample','Run sample',[['standard','Standard'],['assisted','Debug used'],['all','All runs']]],
    ['abandoned','Abandoned runs',[['','Exclude'],['include','Include']]],
    ['mode','Mode',[['','Any mode'],['offline','Offline'],['online','Online']]],
    ['device','Device',[['','Any device'],...Object.entries(runDevices),['unknown','Unknown device']]],
    ...(tab==='runs'?[['runOrder','Sort runs',[['','Newest first'],['device','Device']]]]:[]),
    ['count','Party size',[['','Any size'],...Array.from({length:6},(_,i)=>[String(i+1),String(i+1)])]],
    ['hero','Party contains',[['','Any hero'],...Object.entries(heroes).map(([id,hero])=>[id,hero.name])]],
    ['difficulty','Difficulty',[['','Any difficulty'],...[...new Set(runs.flatMap(run=>run.party.map(difficulty)))].sort().map(id=>[id,title(id)])]],
    ['build','Game version',[['','Any version'],...[...new Set(runs.map(run=>formatGameVersion(run.detail?.build??'legacy')))].sort(latestBuildFirst)
      .map(id=>[id,id==='legacy'?'Earlier recap':id])]]];
  const metrics=[
    ['Runs',`${wins} wins · ${decided.length-wins} losses · ${matching.filter(run=>run.outcome==='abandoned').length} abandoned`],['Run win rate',decided.length?`${number(100*wins/decided.length)}% (${wins}/${decided.length})`:'—'],
    ['Tracked fights',`${fights.length} taken · ${fights.filter(fight=>fight.result==='won').length} won`],
    ['Avg offline play time',recordedTime('offline')],['Avg online elapsed',recordedTime('online')],
    ['Avg deck entering fights',`${number(mean(decks.map(deck=>deck.cards?.length??deck.cardCount).filter(Number.isFinite)))} ability / ${number(mean(decks.map(deck=>deck.energy?.length??deck.energyCount).filter(Number.isFinite)))} Energy`],
    ['Campfire used',measured.length?`${measured.filter(run=>run.detail.campfires.length).length}/${measured.length} tracked runs`:'—']
  ];
  let body;
  if (tab==='runs') body=matching.map(run=>{
    const combat=run.detail?.fights.length??(run.route.length+Number(run.outcome==='defeat'));
    const portraits=run.party.map(hero=>{
      const art=artFor('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name);
      return art.image?artImage(art,'',true):'';
    }).join('');
    return button(`${portraits?`<span class="stats-portraits" aria-hidden="true">${portraits}</span>`:''}
      <span class="stats-run-copy"><strong>${runDeviceMark(run.device)} ${escape(outcomes[run.outcome]??run.outcome)} · ${escape(run.party.map(hero=>hero.name).join(', '))}</strong>
      <small>${escape(new Date(run.finishedAt).toLocaleDateString())} · ${run.mode==='online'?'Online':'Offline'} · ${run.route.length} cleared ·
        ${combat?encounterLabel('Combat '+combat,run.detail?.fights.at(-1)?.depth??combat-1):'No combat'}${run.detail?.build?' · '+escape(formatGameVersion(run.detail.build)):''} ·
        ${time(run.durationMs)}${run.seed===undefined?'':' · Seed '+escape(run.seed)}${run.detail?.assisted?' · Debug':''}</small></span>`,
      'stats-run',{value:run.mode+':'+run.id,css:'stats-run-row'});
  }).join('')||'<p class="stats-empty">No matching runs. Finish an adventure or change the filters.</p>';
  else if (tab==='tokens'||tab==='actions') body=section(statsTabs[tab],tab==='tokens'?tokenStats(fights,options):
    hitHighlights(fights,options)+actionTotals(fights,options));
  else if (tab==='phases') body=section('Time by act and phase',phaseTimingTable(matching,true));
  else {
    const data=aggregates(matching);
    const types=tab==='fights'?['fights','locations','matchups','paths',...(data.pathAlternatives.size?['pathAlternatives']:[]),'campfires']:
      tab==='heroes'?['heroes','difficulty']:[tab];
    body=types.map(type=>section(({fights:'Encounters',locations:'Locations',matchups:'Encounter and Location',paths:'Path choices',
      pathAlternatives:'Picked against',heroes:'Heroes',
      difficulty:'Difficulty combinations',campfires:'Campfire timing'})[type]??statsTabs[type],
      (type==='cards'||type==='relics'?cardImpactCoverage(fights):'')+
      (type==='pathAlternatives'?pathAlternativeStats(data[type],options):table(type,data[type],options)))).join('');
  }
  return `<main class="stats-screen">
    ${button('← Back','menu',{css:'quiet stats-back',label:'Back to main menu'})}
    <div class="stats-heading"><h1 tabindex="-1">Stats &amp; History</h1><div class="stats-heading-actions">
      ${button('Open replay file','replay-import',{css:'quiet'})}
      ${button('Export Filtered JSON','stats-export',{css:'quiet',disabled:!matching.length})}</div>
      <input type="file" accept=".json,application/json" data-run-import hidden></div>
    <div class="stats-filters" aria-label="Filter runs">${historyAccounts?`<label>Run history account
      <select data-history-account><option value="">My history</option>${historyAccounts.map(account=>
        `<option value="${escape(account.id)}" ${account.id===historyAccount?'selected':''}>${escape(account.name)}${account.username&&account.username!==account.name?' (@'+escape(account.username)+')':''}</option>`).join('')}</select>
      </label>`:''}${groups.map(([key,label,values])=>filterSelect(label,key,values,filter,escape)).join('')}</div>
    <dl class="stats-metrics">${metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    <nav class="stats-tabs" aria-label="Statistics categories">${Object.entries(statsTabs).map(([id,name])=>
      button(name,'stats-tab',{value:id,pressed:tab===id})).join('')}</nav>
    <p class="stats-note">${measured.length} ${measured.length===1?'run':'runs'} with detailed tracking. Run win rates use victories and defeats.
      Ability and Relic ownership uses recorded decks, gains, or use. Fight averages use completed fights.</p>
    ${loading?'<p role="status">Loading run history…</p>':''}${error?`<p role="status">${escape(error)}</p>`:''}
    ${body}</main>`;
}
