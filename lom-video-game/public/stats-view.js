import { cards, enemies, encounters, faceURL, heroes, locations, relics, virtueFace } from './content.js?v=v18';
import { formatGameVersion } from './patch-notes.js?v=v18';
import { abilityArt, enemyArt, energyArt } from './visual-events.js?v=v18';
import { phaseTimeLabels, phaseTimeRows } from './run-stats.js?v=v20.1';

export const statsTabs = {runs:'Runs',phases:'Phase Time',cards:'Cards',fights:'Fights',enemies:'Enemies',virtues:'Virtues',relics:'Relics',tokens:'Tokens',actions:'Actions',heroes:'Heroes & Difficulty'};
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
  if (type==='enemies'&&enemies[id]) return enemyArt(id);
  if (type==='relics'&&relics[id]) return energyArt(id);
  if (type==='virtues'&&virtueFace[id]) return {name:id,image:'/assets/virtue/'+virtueFace[id]};
  if (type==='fights'&&encounters[id]) return {name:encounters[id].name,image:encounters[id].hex};
  if (type==='locations'&&locations[id]) return {name:locations[id].name,image:faceURL(locations[id].face)};
  if (type==='heroes'&&heroes[id]) return {name:heroes[id].name,image:'/assets/hero/'+id};
  return {name:id};
};
const cardRef = ref => ref?.type==='card'?artFor('cards',ref.id):
  ref?energyArt(ref.id,ref.upgraded):null;
const encounterName = id => encounters[id]?.name??'Start';
const locationName = id => locations[id]?.name??id;

export function filterRuns(runs,filters) {
  return runs.filter(run=>
    (filters.abandoned==='include'||run.outcome!=='abandoned')&&
    (filters.sample==='all'||(filters.sample==='assisted'?run.detail?.assisted:!run.detail?.assisted))&&
    (!filters.mode||run.mode===filters.mode)&&
    (!filters.count||run.party.length===Number(filters.count))&&
    (!filters.hero||run.party.some(hero=>hero.id===filters.hero||hero.name===heroes[filters.hero]?.name))&&
    (!filters.difficulty||run.party.some(hero=>difficulty(hero)===filters.difficulty))&&
    (!filters.build||formatGameVersion(run.detail?.build??'legacy')===formatGameVersion(filters.build)));
}

function aggregates(runs,includeAbandoned) {
  const result=Object.fromEntries(['cards','relics','virtues','fights','locations','matchups','enemies','heroes','difficulty','campfires'].map(type=>[type,new Map()]));
  const row=(type,id,extra={})=>{
    const rows=result[type];
    if (!rows.has(id)) rows.set(id,{id,...extra});
    return rows.get(id);
  };
  const add=(entry,key,n=1)=>{ entry[key]=(entry[key]??0)+n; };
  const score=(entry,run)=>{
    add(entry,'runs');
    if (finished(run)||includeAbandoned&&run.outcome==='abandoned') add(entry,'decided');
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
  for (const run of runs) {
    for (const hero of run.party) score(row('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name),run);
    for (const name of new Set(run.party.map(difficulty))) score(row('difficulty',name,{name:title(name)}),run);
    if (!run.detail) continue;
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
      countFight(row('fights',fight.encounter),fight,run.mode);
      countFight(row('locations',fight.location),fight,run.mode);
      countFight(row('matchups',fight.encounter+'@'+fight.location,{
        art:artFor('fights',fight.encounter),name:encounterName(fight.encounter)+' · '+locationName(fight.location)
      }),fight,run.mode);
      fight.party.forEach(deck);
      for (const use of fight.cards) {
        const entry=row('cards',use.id);
        for (const field of ['played','replayed','activated','energy','damage','kills']) add(entry,field,use[field]??0);
        ownedCards.add(use.id);
      }
      for (const use of fight.relics) {
        const entry=row('relics',use.id);
        for (const field of ['dealt','triggered','activated','lost','damage','kills']) add(entry,field,use[field]??0);
        if (use.triggered||use.activated||use.lost) usedRelics.add(use.id);
        ownedRelics.add(use.id);
      }
      for (const [id,actors] of Object.entries(fight.enemies)) {
        const entry=row('enemies',id);
        add(entry,'seen',actors.seen); add(entry,'defeated',actors.defeated); add(entry,'fights');
      }
      for (const source of fight.sources) if (source.type==='enemy') {
        const entry=row('enemies',source.id);
        add(entry,'damage',source.damage); add(entry,'kills',source.kills);
      }
    }
    for (const id of ownedCards) score(row('cards',id),run);
    for (const id of usedVirtues) score(row('virtues',id),run);
    for (const id of ownedRelics) score(row('relics',id),run);
    for (const id of usedRelics) {
      const relic=row('relics',id);
      add(relic,'usedRuns');
      if (finished(run)||includeAbandoned&&run.outcome==='abandoned') add(relic,'usedDecided');
      if (run.outcome==='victory') add(relic,'usedWins');
    }
  }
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
const tables = {
  cards:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    field('played','Played'),field('replayed','Replayed'),field('activated','Activated'),field('damage','HP dealt'),field('kills','Kills'),field('runs','Runs owned'),wins('Win rate owned')],
  fights:fightColumns,locations:fightColumns,matchups:fightColumns,
  enemies:[field('seen','Seen'),field('defeated','Defeated'),field('fights','Fights'),field('damage','Hero HP lost'),
    average('avgDamage','Avg HP lost / fight','damage','fights'),field('kills','Hero KOs')],
  virtues:[field('offered','Offered'),field('picked','Picked'),field('passed','Passed'),rate('pickRate','Pick rate','picked','offered'),
    field('bonus','Region resolves'),field('resolved','Resolved'),field('used','Applied'),field('runs','Runs applied'),wins('Win rate applied')],
  relics:[field('dealt','Dealt'),field('triggered','On-deal effects'),field('activated','Activated'),field('lost','Lost for effect'),field('damage','HP dealt'),field('kills','Kills'),
    field('runs','Runs owned'),wins('Win rate owned'),field('usedRuns','Runs used'),rate('usedWinRate','Win rate used','usedWins','usedDecided')],
  heroes:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate')],
  difficulty:[field('runs','Runs'),field('wins','Wins'),wins('Run win rate')],
  campfires:[field('runs','Uses'),field('healed','HP restored'),average('avgHeal','Avg HP restored','healed','runs'),wins('Run win rate')]
};

function table(type,entries,options) {
  const {button,escape,preview,sort,sortKind,ascending}=options;
  const columns=tables[type];
  const order=columns.find(column=>type===sortKind&&column.key===sort)??columns[0];
  const rows=[...entries.values()].map(row=>({...row,art:row.art??artFor(type,row.id)}));
  rows.sort((a,b)=>{
    const left=order.get(a),right=order.get(b);
    if (left===null||right===null) return Number(left===null)-Number(right===null);
    return (type===sortKind&&ascending?left-right:right-left)||
      (a.name??a.art.name).localeCompare(b.name??b.art.name);
  });
  if (!rows.length) return '<p class="stats-empty">No matching records yet.</p>';
  return `<div class="stats-table-wrap"><table class="stats-table"><thead><tr><th scope="col">Name</th>
    ${columns.map(column=>`<th scope="col"${column===order?` aria-sort="${type===sortKind&&ascending?'ascending':'descending'}"`:''}>
      ${button(column.label+(column===order?(type===sortKind&&ascending?' ↑':' ↓'):''),'stats-sort',{
        value:type+':'+column.key,css:'quiet'
      })}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row=>`<tr><th scope="row"><span class="stats-entity">${row.art.image?preview(row.art,'stats-thumb'):''}
      ${escape(row.name??row.art.name)}</span></th>
      ${columns.map(column=>`<td>${column.format(column.get(row),row)}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}

const section = (title,body) => `<section class="stats-section"><h2>${title}</h2>${body}</section>`;
function recapMetrics(items) {
  return `<dl class="stats-metrics recap-metrics">${items.map(([name,value,digits=1])=>`<div><dt>${name}</dt><dd>${formatNumber(value,digits)}</dd></div>`).join('')}</dl>`;
}

function countAcross(fights,field) {
  const counts=new Map();
  for(const fight of fights) for(const [id,count] of Object.entries(fight[field]??{})) counts.set(id,(counts.get(id)??0)+count);
  return counts;
}

const actNames=['I','II','III','IV'];
function phaseTimingTable(runs,aggregate=false) {
  const timings=runs.filter(run=>run.detail?.phaseTimes?.length);
  if (!timings.length) return '<p class="stats-empty">Phase timing is unavailable for these runs.</p>';
  const steps=Object.entries(phaseTimeLabels);
  const perRun=timings.map(run=>new Map(phaseTimeRows(run.detail.phaseTimes)));
  const acts=[...new Set(perRun.flatMap(acts=>[...acts.keys()]))].sort((a,b)=>a-b);
  const row=(label,values)=>`<tr><th scope="row">${label}</th>${steps.map(([step])=>{
    const samples=values(step).filter(Number.isFinite);
    const sum=samples.reduce((total,value)=>total+value,0);
    return `<td>${samples.length?time(sum):'—'}${aggregate&&samples.length?`<br><small>${time(mean(samples))} avg</small>`:''}</td>`;
  }).join('')}</tr>`;
  return `${aggregate?`<p class="stats-note">${timings.length} of ${runs.length} filtered runs have phase timing. Averages use runs that reached each phase.</p>`:''}
    ${timings.some(run=>run.detail.phaseTimesPartial)?'<p class="stats-note">Some runs started recording phase time after the adventure began.</p>':''}
    <div class="stats-table-wrap"><table class="stats-table"><thead><tr><th scope="col">Act</th>${steps.map(([,label])=>
      `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
    ${acts.map(act=>row(actNames[act-1],step=>perRun.map(run=>run.get(act)?.[step]))).join('')}
    ${row('All acts',step=>perRun.map(run=>{
      const samples=[...run.values()].map(row=>row[step]).filter(Number.isFinite);
      return samples.length?samples.reduce((sum,value)=>sum+value,0):undefined;
    }))}</tbody></table></div>`;
}

const damageTypes={attack:'Attack damage',true:'True damage',token:'Token damage'};
function splitDamage(rows,allDamage) {
  const recorded=rows.filter(row=>row.damageByType);
  if (!recorded.length) return [];
  const breakdown=Object.entries(damageTypes).map(([id,label])=>[label,
    recorded.reduce((sum,row)=>sum+(row.damageByType[id]??0),0)]);
  const unclassified=allDamage-breakdown.reduce((sum,[,value])=>sum+value,0);
  return unclassified>0?[...breakdown,['Unclassified damage',unclassified]]:breakdown;
}

const damageDealt = fight => fight.damageDealt??total(fight.cards,'damage')+total(fight.relics,'damage');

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
  return {fights,damage:fights.length?total(fights,'damage'):null,
    dps:milliseconds?total(timed,'damage')*1000/milliseconds:null};
}

function heroRunDetail(run,seat,options) {
  const {escape,preview}=options;
  const {fights,damage,dps}=heroPerformance(run,seat);
  const combatStats=fights.map(row=>row.member);
  const hero=run.party[seat];
  const picks=run.detail.drafts.filter(draft=>draft.status==='claimed')
    .flatMap(draft=>draft.pairs.flat()).filter(pair=>pair.seat===seat);
  const virtues=run.detail.virtues.filter(use=>use.seat===seat);
  const additions=(run.detail.deckChanges??[]).filter(change=>change.seat===seat);
  const usage=new Map();
  for (const row of fights) {
    for (const type of ['cards','relics']) for (const used of row[type]) {
      const key=type+':'+used.id;
      const entry=usage.get(key)??{type,id:used.id,plays:0,damage:0};
      entry.plays+=(type==='cards'?used.played:used.activated)??0;
      entry.damage+=used.damage??0;
      usage.set(key,entry);
    }
  }
  const uses=[...usage.values()].filter(entry=>entry.plays||entry.damage).sort((a,b)=>b.damage-a.damage||b.plays-a.plays);
  const biggest=fights.map(({fight,member})=>member.biggestHit??
    (fight.biggestHit?.source.seat===seat?fight.biggestHit:null)).filter(Boolean).sort((a,b)=>b.amount-a.amount)[0];
  return `
    ${section(escape(hero.name)+' · Personal stats',`${recapMetrics([
      ['Damage dealt',damage],...splitDamage(combatStats,damage),['DPS',dps,2],['Damage taken',total(combatStats,'damage')],
      ['HP healed',total(fights.map(row=>row.member),'healed')],['Enemies defeated',total(fights,'kills')],
      ['Exhaustions',fights.reduce((sum,{fight})=>sum+total(fight.sources.filter(source=>source.seat===seat),'kills'),0)],
      ['Cards played',total(fights.flatMap(row=>row.cards),'played')],['Biggest hit',biggest?.amount]
    ])}
    <p class="stats-note">DPS uses damage in fights with recorded combat time.</p>
    ${fights.some(row=>!row.tracked)?'<p class="stats-note">Older fights show recorded Ability and Relic damage. Other sources may be missing.</p>':''}`)}
    ${section('Damage by fight',fights.length?`<div class="stats-table-wrap"><table class="stats-table">
      <thead><tr><th scope="col">Encounter</th><th scope="col">Damage dealt</th>${Object.values(damageTypes).map(label=>
        `<th scope="col">${label}</th>`).join('')}<th scope="col">DPS</th><th scope="col">HP lost</th><th scope="col">HP healed</th></tr></thead>
      <tbody>${fights.map(({fight,member,damage})=>`<tr><th scope="row">${escape(encounterName(fight.encounter))}</th>
        <td>${number(damage)}</td>${Object.keys(damageTypes).map(type=>`<td>${number(member.damageByType?.[type])}</td>`).join('')}
        <td>${formatNumber(fight.durationMs>0?damage*1000/fight.durationMs:null,2)}</td>
        <td>${number(member.damage)}</td><td>${number(member.healed)}</td></tr>`).join('')}</tbody>
    </table></div>`:'<p>No recorded fights.</p>')}
    ${section('Actions',actionTotalsTable(combatStats,options))}
    ${section('Tokens',tokenStats(combatStats,options,true))}
    ${section('Cards and Relics',uses.length?`<div class="stats-table-wrap"><table class="stats-table">
      <thead><tr><th scope="col">Card</th><th scope="col">Plays or activations</th><th scope="col">Damage recorded</th></tr></thead>
      <tbody>${uses.map(({type,id,plays,damage})=>{
        const art=artFor(type,id);
        return `<tr><th scope="row"><span class="stats-entity">${art.image?preview(art,'stats-thumb'):''}${escape(art.name)}</span></th>
          <td>${number(plays)}</td><td>${number(damage)}</td></tr>`;
      }).join('')}</tbody>
    </table></div>`:'<p>No cards played or Relics activated.</p>')}
    ${section('Deck changes',recapMetrics([
      ['Draft picks',picks.length],['Virtues resolved',virtues.length],['Combat additions',additions.length],
      ['Cards removed',virtues.filter(use=>use.before&&!use.after).length],
      ['Cards upgraded or replaced',virtues.filter(use=>use.before&&use.after).length]
    ]))}`;
}

function tokenStats(fights,{escape,preview},personal=false) {
  const fields=['tokenGains','tokensApplied','tokensConsumed'];
  const columns=fields.map(field=>countAcross(fights,field));
  const impacts=personal?['Damage dealt']:['Damage to enemies','Damage to heroes','HP saved for heroes','HP saved for enemies'];
  const impactKeys=['dealt','taken','preventedForHeroes','preventedForEnemies'];
  const ids=[...new Set([...columns.flatMap(counts=>[...counts.keys()]),
    ...fights.flatMap(fight=>Object.keys(fight.tokenDamage??{}))])].sort();
  const tracked=fights.filter(fight=>fight.tokenGains!==undefined).length;
  const measured=fights.some(fight=>fight.tokenDamage);
  const combined=column=>tracked?[...column.values()].reduce((sum,count)=>sum+count,0):null;
  const impact=(id,i)=>measured?fights.reduce((sum,fight)=>sum+(personal?fight.tokenDamage?.[id]??0:
    fight.tokenDamage?.[id]?.[impactKeys[i]]??0),0):null;
  return `${recapMetrics([['Total gained',combined(columns[0])],['Total applied',combined(columns[1])],['Total consumed',combined(columns[2])]])}
    <p class="stats-note">${tracked} of ${fights.length} fights have token counts. Damage columns use fights with token impact tracking.</p>${ids.length?`
    <div class="stats-table-wrap"><table class="stats-table"><thead><tr>
      <th scope="col">Token</th><th scope="col">Gained</th><th scope="col">Applied</th><th scope="col">Consumed</th>
      ${impacts.map(label=>`<th scope="col">${label}</th>`).join('')}
    </tr></thead><tbody>${ids.map(id=>`<tr><th scope="row"><span class="stats-entity">${preview({name:id,image:'/assets/token/'+id},'recap-token')}${escape(id)}</span></th>
      ${columns.map(counts=>`<td>${number(tracked?counts.get(id)??0:null)}</td>`).join('')}
      ${impacts.map((_,i)=>`<td>${number(impact(id,i))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    :'<p class="stats-empty">No token changes recorded.</p>'}`;
}

const valueUnits={Attack:'HP damage',Heal:'HP healed',Push:'steps',Move:'slots',
  'Deal True Damage':'HP damage','Add Floating Energy':'Energy','Gain Token':'tokens','Apply Token':'tokens',
  'Consume Token':'tokens','Set Trap':'traps','Receive Curse':'Curses'};
function actionTotalsTable(fights,{escape}) {
  const sums=new Map();
  for (const fight of fights) for (const [action,{count,value}] of Object.entries(fight.actionTotals??{})) {
    const row=sums.get(action)??{count:0,value:0};
    row.count+=count;
    row.value+=value;
    sums.set(action,row);
  }
  if (!sums.size) return '<p class="stats-empty">No measured action totals.</p>';
  return `<div class="stats-table-wrap"><table class="stats-table"><thead><tr>
    <th scope="col">Action</th><th scope="col">Times performed</th><th scope="col">Total value</th>
    </tr></thead><tbody>${[...sums].sort(([a],[b])=>a.localeCompare(b)).map(([action,{count,value}])=>
      `<tr><th scope="row">${escape(action)}</th><td>${number(count)}</td><td>${number(value)} ${valueUnits[action]??'cards'}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function actionStats(fights,{escape,preview}) {
  const counts=countAcross(fights,'actions');
  const biggest=fights.map(fight=>fight.biggestHit).filter(Boolean).sort((a,b)=>b.amount-a.amount)[0];
  const card=biggest&&artFor(biggest.source.type,biggest.source.id);
  return `${biggest?`<div class="recap-highlight">${card.image?preview(card,'stats-thumb'):''}
    <div><h3>Biggest hit · ${number(biggest.amount)} HP</h3><p>${escape(card.name)} → ${escape(enemies[biggest.target]?.name??locationName(biggest.target))}</p></div></div>`
    :'<p class="stats-note">No biggest hit recorded for this sample.</p>'}
    ${recapMetrics([
      ['Cards played',fights.reduce((sum,fight)=>sum+total(fight.cards,'played'),0)],
      ['Relic activations',fights.reduce((sum,fight)=>sum+total(fight.relics,'activated'),0)],
      ...['Energy activations','Hits landed','Hits missed'].map(name=>[name,counts.get(name)]),
      ...[['Tokens gained','tokenGains'],['Tokens applied','tokensApplied'],['Tokens consumed','tokensConsumed']].map(([name,field])=>[
        name,fights.some(fight=>fight[field])?[...countAcross(fights,field).values()].reduce((sum,count)=>sum+count,0):null
      ])
    ])}${actionTotalsTable(fights,{escape})}`;
}

export function runDetail(run, options, seat=null) {
  if (!run.detail) return '<p class="stats-empty">Detailed tracking is unavailable for this run.</p>';
  if (seat!==null&&run.party[seat]) return heroRunDetail(run,seat,options);
  const {button,escape,preview}=options;
  const {fights,virtues,drafts,campfires,deckChanges=[]}=run.detail;
  const show=(art,css='stats-thumb')=>art?.image?preview(art,css):'';
  const hero=seat=>run.party[seat]?.name??'Hero';
  const sourceArt=row=>artFor({enemy:'enemies',location:'locations'}[row.type]??row.type,row.id);
  const picked=drafts.filter(draft=>draft.status==='claimed').flatMap(draft=>draft.pairs.flat().filter(pair=>pair.seat!==null));
  const passed=drafts.filter(draft=>draft.status==='claimed').flatMap(draft=>draft.pairs.flat()).filter(pair=>pair.seat===null).length;
  const added=virtues.filter(use=>use.name==='Add'&&use.after);
  const removed=virtues.filter(use=>use.before&&!use.after);
  const replacements=virtues.filter(use=>use.before&&use.after);
  const kills=new Map();
  for(const fight of fights) for(const [id,item] of Object.entries(fight.enemies)) {
    if(item.defeated) kills.set(id,(kills.get(id)??0)+item.defeated);
  }
  const defeats=fights.flatMap(fight=>fight.sources.filter(source=>source.kills));
  const maxDamage=Math.max(1,...fights.flatMap(fight=>[total(fight.party,'damage'),damageDealt(fight)]));
  const totalDealt=fights.reduce((sum,fight)=>sum+damageDealt(fight),0);
  const chip=(art,label)=>`<div class="recap-chip">${show(art)}<div><b>${escape(art.name)}</b><small>${escape(label)}</small></div></div>`;
  const changeArt=ref=>ref?show(cardRef(ref),'stats-card'):'';
  return `
    ${section('Run summary',`${recapMetrics([
      ['Damage dealt',totalDealt],...splitDamage(fights,totalDealt),
      ['Damage taken',fights.reduce((sum,fight)=>sum+total(fight.party,'damage'),0)],
      ['Fights won',fights.filter(fight=>fight.result==='won').length],
      ['Fights lost',fights.filter(fight=>fight.result==='lost').length],
      ['Enemies defeated',[...kills.values()].reduce((sum,count)=>sum+count,0)],
      ['Hero exhaustions',total(defeats,'kills')],
      ['Ability cards added',picked.length+added.length+deckChanges.length],
      ['Cards removed',removed.length]
    ])}
    ${fights.some(fight=>fight.damageDealt===undefined)?'<p class="stats-note">Older fights include recorded Ability and Relic damage. Other damage sources may be missing.</p>':''}
    <div>${button('Export Run JSON','stats-export',{css:'quiet'})}</div>`)}
    ${section('Phase time',phaseTimingTable([run]))}
    ${section('Fight route',fights.length?`<div class="recap-fights">${fights.map(fight=>`<article class="recap-fight" data-result="${escape(fight.result)}">
      <header>${show(artFor('fights',fight.encounter),'recap-hex')}<div><h3>${escape(encounterName(fight.encounter))}</h3>
        <p>${escape(locationName(fight.location))}</p><p><b>${escape({won:'Won',lost:'Lost',ongoing:'Unfinished'}[fight.result]??fight.result)}</b>
         · ${fight.rounds} rounds · ${time(fight.durationMs)}</p></div></header>
      <div class="recap-bars">${[['Dealt',damageDealt(fight)],['Taken',total(fight.party,'damage')]].map(([name,value])=>
        `<div><span>${name}</span><meter min="0" max="${maxDamage}" value="${value}" aria-label="Damage ${name.toLowerCase()}"></meter><b>${number(value)}</b></div>`).join('')}</div>
      <ul class="recap-hp">${fight.party.map((member,seat)=>`<li><b>${escape(hero(seat))}</b> ${member.startHp} → ${member.endHp??'—'} HP
        <small>${member.damage} lost · ${member.healed} healed</small></li>`).join('')}</ul>
      </article>`).join('')}</div>`:'<p>No fights taken.</p>')}
    ${section('Enemies defeated',`<div class="recap-chips">${[...kills].sort((a,b)=>b[1]-a[1]).map(([id,count])=>chip(artFor('enemies',id),count+' defeated')).join('')||'<p>No recorded defeats.</p>'}</div>`)}
    ${section('What exhausted the heroes',`<div class="recap-chips">${defeats.map(row=>chip(sourceArt(row),hero(row.seat)+' · '+row.kills+' KO'+(row.kills===1?'':'s'))).join('')||'<p>No recorded exhaustions.</p>'}</div>`)}
    ${section('Actions',actionStats(fights,options))}
    ${section('Tokens',tokenStats(fights,options))}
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
      <div class="stats-art-deck">${member.deckIds.map(id=>show(artFor('cards',id))).join('')}</div>
      <h4>Energy Deck · ${member.energyIds.length+(member.heroicIds?.length??0)}</h4>
      <div class="stats-art-deck">${member.energyIds.map(id=>show(energyArt(id))).join('')}${(member.heroicIds??[]).map(source=>show(energyArt(source.id,source.upgraded))).join('')}</div>
      </article>`).join('')}</div>`)}
    ${section('Campfire',campfires.map(item=>`<p>${escape(encounterName(item.encounter))} · ${time(item.elapsedMs)} ·
      ${item.after.map((hp,seat)=>escape(hero(seat))+' '+item.before[seat]+' → '+hp+' HP').join(' · ')}</p>`).join('')||'<p>Campfire unused.</p>')}`;
}

function filterSelect(label,key,values,filter,escape) {
  const selected=key==='build'?formatGameVersion(filter[key]??''):filter[key]??'';
  return `<label>${label}<select data-stats-filter="${key}">
    ${values.map(([value,name])=>`<option value="${escape(value)}" ${value===selected?'selected':''}>${escape(name)}</option>`).join('')}
    </select></label>`;
}

export function statsView({runs,filter,tab,selected,recap,loading,error,historyAccount,historyAccounts,canErase,...options}) {
  const {button,escape,preview}=options;
  const accountName=historyAccounts?.find(account=>account.id===historyAccount)?.name;
  if (selected) return `<main class="stats-screen">
    <div>${button('← Back','stats-all',{css:'quiet',label:'Back to run history'})}</div>
    <div class="stats-heading"><h1 tabindex="-1">Run recap</h1><div class="stats-heading-actions">
      ${button('Replay run','run-replay')}${button('Export Run JSON','stats-export',{css:'quiet'})}
      ${canErase?button('Erase Run','erase-run',{css:'quiet'}):''}
    </div></div>
    ${accountName?`<p class="stats-note">${escape(accountName)}’s run history</p>`:''}
    ${recap(selected,options.recapSeat)}${runDetail(selected,options,options.recapSeat)}</main>`;
  const matching=filterRuns(runs,filter);
  const includeAbandoned=filter.abandoned==='include';
  const measured=matching.filter(run=>run.detail);
  const decided=matching.filter(run=>finished(run)||includeAbandoned&&run.outcome==='abandoned');
  const wins=decided.filter(run=>run.outcome==='victory').length;
  const fights=measured.flatMap(run=>run.detail.fights);
  const decks=fights.flatMap(fight=>fight.party);
  const recordedTime=mode=>time(mean(matching.filter(run=>run.mode===mode&&Number.isFinite(run.durationMs)).map(run=>run.durationMs)));
  const groups=[['sample','Run sample',[['standard','Standard'],['assisted','Debug used'],['all','All runs']]],
    ['abandoned','Abandoned runs',[['','Exclude'],['include','Include']]],
    ['mode','Mode',[['','Any mode'],['offline','Offline'],['online','Online']]],
    ['count','Party size',[['','Any size'],...Array.from({length:6},(_,i)=>[String(i+1),String(i+1)])]],
    ['hero','Party contains',[['','Any hero'],...Object.entries(heroes).map(([id,hero])=>[id,hero.name])]],
    ['difficulty','Difficulty',[['','Any difficulty'],...[...new Set(runs.flatMap(run=>run.party.map(difficulty)))].sort().map(id=>[id,title(id)])]],
    ['build','Game version',[['','Any version'],...[...new Set(runs.map(run=>formatGameVersion(run.detail?.build??'legacy')))].sort(latestBuildFirst)
      .map(id=>[id,id==='legacy'?'Earlier recap':id])]]];
  const metrics=[
    ['Runs',`${matching.length} · ${wins} wins`],['Run win rate',decided.length?`${number(100*wins/decided.length)}% (${wins}/${decided.length})`:'—'],
    ['Tracked fights',`${fights.length} taken · ${fights.filter(fight=>fight.result==='won').length} won`],
    ['Avg offline play time',recordedTime('offline')],['Avg online elapsed',recordedTime('online')],
    ['Avg deck entering fights',`${number(mean(decks.map(deck=>deck.cards?.length??deck.cardCount).filter(Number.isFinite)))} ability / ${number(mean(decks.map(deck=>deck.energy?.length??deck.energyCount).filter(Number.isFinite)))} Energy`],
    ['Campfire used',measured.length?`${measured.filter(run=>run.detail.campfires.length).length}/${measured.length} tracked runs`:'—']
  ];
  let body;
  if (tab==='runs') body=matching.map(run=>{
    const combat=run.detail?.fights.length??(run.route.length+Number(run.outcome==='defeat'));
    return `<div class="stats-run-row">
    <div class="stats-portraits">${run.party.map(hero=>{
      const art=artFor('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name);
      return art.image?preview(art,'stats-thumb'):'';
    }).join('')}</div>
    ${button(`<strong>${escape(outcomes[run.outcome]??run.outcome)} · ${escape(run.party.map(hero=>hero.name).join(', '))}</strong>
      <small>${escape(new Date(run.finishedAt).toLocaleDateString())} · ${run.mode==='online'?'Online':'Offline'} · ${run.route.length} cleared ·
        ${combat?'Combat '+combat:'No combat'}${run.detail?.build?' · '+escape(formatGameVersion(run.detail.build)):''} ·
        ${time(run.durationMs)}${run.seed===undefined?'':' · Seed '+escape(run.seed)}${run.detail?.assisted?' · Debug':''}</small>`,
      'stats-run',{value:run.mode+':'+run.id,css:'quiet'})}</div>`;
  }).join('')||'<p class="stats-empty">No matching runs. Finish an adventure or change the filters.</p>';
  else if (tab==='tokens'||tab==='actions') body=section(statsTabs[tab],tab==='tokens'?tokenStats(fights,options):actionStats(fights,options));
  else if (tab==='phases') body=section('Time by act and phase',phaseTimingTable(matching,true));
  else {
    const data=aggregates(matching,includeAbandoned);
    const types=tab==='fights'?['fights','locations','matchups','campfires']:tab==='heroes'?['heroes','difficulty']:[tab];
    body=types.map(type=>section(({fights:'Encounters',locations:'Locations',matchups:'Encounter and Location',heroes:'Heroes',
      difficulty:'Difficulty combinations',campfires:'Campfire timing'})[type]??statsTabs[type],table(type,data[type],options))).join('');
  }
  return `<main class="stats-screen">
    <div>${button('← Back','menu',{css:'quiet',label:'Back to main menu'})}</div>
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
    <p class="stats-note">${measured.length} ${measured.length===1?'run':'runs'} with detailed tracking. ${includeAbandoned?'Run win rates count abandoned runs as non-wins.':'Win rates use completed samples.'}
      Ability and Relic ownership uses recorded decks, gains, or use. Fight averages use completed fights.</p>
    ${loading?'<p role="status">Loading run history…</p>':''}${error?`<p role="status">${escape(error)}</p>`:''}
    ${body}</main>`;
}
