import { cards, enemies, encounters, faceURL, heroes, locations, relics, virtueFace } from './content.js?v=1.60';
import { abilityArt, enemyArt, energyArt } from './visual-events.js?v=1.60';

export const statsTabs = {runs:'Runs',cards:'Cards',fights:'Fights',enemies:'Enemies',virtues:'Virtues',relics:'Relics',heroes:'Heroes & Difficulty'};
const outcomes = {victory:'Victory',defeat:'Defeat',abandoned:'Abandoned'};
const finished = run => run.outcome==='victory'||run.outcome==='defeat';
const difficulty = hero => [...(hero.modifiers??[])].sort().join('+')||'normal';
const title = value => value.split('+').map(part=>part[0].toUpperCase()+part.slice(1)).join(' + ');
const total = (list,field) => list.reduce((sum,value)=>sum+(value[field]??0),0);
const mean = values => values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
const percent = (count,base) => base?count/base:null;
const number = value => value===null||value===undefined?'—':value.toLocaleString(undefined,{maximumFractionDigits:1});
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
const damageSource = row => artFor({enemy:'enemies',location:'locations'}[row.type]??row.type,row.id).name;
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
    (!filters.build||(run.detail?.build??'legacy')===filters.build));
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
export function runDetail(run,{button,escape,preview}) {
  if (!run.detail) return '<p class="stats-empty">This run predates detailed tracking. Its original recap is above.</p>';
  const detail=run.detail;
  const show = (art,css='stats-thumb') => art?.image?preview(art,css):'';
  const label = (art,css) => `<span class="stats-entity">${show(art,css)}${escape(art?.name??'')}</span>`;
  const hero = seat => run.party[seat]?.name??'Hero';
  return `
    ${section('Run details',`<p>${escape(detail.build?'Beta '+detail.build:'Version unavailable')} · ${detail.assisted?'Debug used':'Standard run'} ·
      ${detail.fights.length} fights taken · ${detail.fights.filter(fight=>fight.result==='won').length} won ·
      ${detail.fights.reduce((sum,fight)=>sum+total(fight.party,'damage'),0)} HP lost in combat</p>
      <p>${detail.campfires.map(item=>`Campfire · ${escape(encounterName(item.encounter))} · ${time(item.elapsedMs)} ·
        ${item.after.map((hp,seat)=>escape(hero(seat))+' '+item.before[seat]+' → '+hp+' HP').join(' · ')}`).join('')||'Campfire unused'}</p>
      ${button('Export Run JSON','stats-export',{css:'quiet'})}`)}
    ${section('Final decks',run.party.filter(member=>member.deckIds).map(member=>`<details class="run-recap">
      <summary>${escape(member.name)} · ${member.deckIds.length} Ability / ${member.energyIds.length} Energy</summary>
      <div class="recap-details"><h3>Ability Deck</h3>
      <div class="stats-art-deck">${member.deckIds.map(id=>show(artFor('cards',id),'stats-card')).join('')}</div>
      <h3>Energy Deck</h3><div class="stats-art-deck">${member.energyIds.map(id=>show(energyArt(id),'stats-card')).join('')}</div>
      <h3>Heroic Energy</h3><div class="stats-art-deck">${member.heroicIds.map(source=>show(energyArt(source.id,source.upgraded),'stats-card')).join('')}</div>
      </div></details>`).join(''))}
    ${section('Fights',detail.fights.map(fight=>`<details class="run-recap"><summary>${escape(encounterName(fight.encounter))} ·
      ${escape(locationName(fight.location))} · ${escape(fight.result)} · ${fight.rounds} rounds · ${total(fight.party,'damage')} HP lost</summary>
      <div class="recap-details"><p>${time(fight.durationMs)} ${run.mode==='online'?'elapsed':'active'}</p>
      ${fight.alternatives.length>1?`<p>Other routes · ${escape(fight.alternatives.filter(node=>node.id!==fight.id)
        .map(node=>encounterName(node.encounter)+' / '+locationName(node.location)).join(' · '))}</p>`:''}
      ${fight.party.map((member,seat)=>`<p><b>${escape(hero(seat))}</b> · ${member.startHp} → ${member.endHp??'—'} HP ·
        ${member.damage} lost · ${member.healed} healed · ${member.cards?.length??member.cardCount??'—'} ability cards ·
        ${member.energy?.length??member.energyCount??'—'} Energy cards</p>`).join('')}
      ${fight.sources.length?`<h3>Damage sources</h3><ul>${fight.sources.map(source=>`<li>${escape(damageSource(source))} → ${escape(hero(source.seat))} · ${source.damage} HP${source.kills?' · KO':''}</li>`).join('')}</ul>`:''}
      ${Object.keys(fight.enemies).length?`<h3>Enemies</h3><div class="stats-use-grid">${Object.entries(fight.enemies).map(([id,count])=>
        `<span>${label(artFor('enemies',id))}<small>${count.seen} seen · ${count.defeated} defeated</small></span>`).join('')}</div>`:''}
      ${['cards','relics'].map(type=>fight[type].length?`<h3>${type==='cards'?'Abilities played':'Relic use'}</h3>
        <div class="stats-use-grid">${fight[type].map(use=>`<span>${label(artFor(type,use.id))}<small>${escape(hero(use.seat))} ·
          ${['played','replayed','dealt','triggered','activated','lost','damage','kills'].filter(field=>use[field])
            .map(field=>use[field]+' '+(field==='damage'?'HP dealt':field)).join(' · ')}</small></span>`).join('')}</div>`:'').join('')}
      </div></details>`).join('')||'<p>No fights taken.</p>')}
    ${section('Drafts and Virtues',detail.drafts.map((draft,index)=>{
      const option = (pair,closed) => `<div class="stats-draft-option">${show(artFor('cards',pair.id),'stats-card')}
        ${pair.virtue?show(artFor('virtues',pair.virtue)) : ''}
        <small>${pair.seat!==null?'Picked by '+escape(hero(pair.seat)):closed?'Passed':'Unclaimed'}</small></div>`;
      return `<details class="run-recap"><summary>${escape(encounterName(draft.encounter))} · ${index+1} ·
        ${escape(draft.status)}${draft.bonus?' · '+escape(draft.bonus)+' region bonus':''}</summary><div class="recap-details">
        ${draft.pairs.map((row,i)=>`<h3>${i===0?'Top row':'Bottom row'}</h3><div class="stats-draft-grid">${row.map(pair=>option(pair,draft.status==='claimed')).join('')}</div>`).join('')}
        ${draft.adds.length?`<h3>Add reveal</h3><div class="stats-draft-grid">${draft.adds.map(pair=>option(pair,draft.addClosed)).join('')}</div>`:''}
        <h3>Virtues applied</h3><div class="stats-use-grid">${detail.virtues.filter(use=>use.draft===index).map(use=>`<span>
          ${label(artFor('virtues',use.name))}<small>${escape(hero(use.seat))} · ${escape(use.origin)}</small>
          <span class="stats-before-after">${use.before?label(cardRef(use.before)):''}${use.before&&use.after?' → ':''}
            ${use.after?label(cardRef(use.after)):use.before?'Removed':'No eligible result'}</span></span>`).join('')}</div>
        </div></details>`;
    }).join(''))}`;
}

function filterSelect(label,key,values,filter,escape) {
  return `<label>${label}<select data-stats-filter="${key}">
    ${values.map(([value,name])=>`<option value="${escape(value)}" ${value===(filter[key]??'')?'selected':''}>${escape(name)}</option>`).join('')}
    </select></label>`;
}

export function statsView({runs,filter,tab,selected,recap,loading,error,...options}) {
  const {button,escape,preview}=options;
  if (selected) return `<main class="stats-screen">
    <div class="stats-heading"><h1 tabindex="-1">Run details</h1>${button('← All runs','stats-all',{css:'quiet'})}</div>
    ${recap(selected,true)}${runDetail(selected,options)}</main>`;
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
    ['build','Game version',[['','Any version'],...[...new Set(runs.map(run=>run.detail?.build??'legacy'))].sort().reverse()
      .map(id=>[id,id==='legacy'?'Earlier recap':'Beta '+id])]]];
  const metrics=[
    ['Runs',`${matching.length} · ${wins} wins`],['Run win rate',decided.length?`${number(100*wins/decided.length)}% (${wins}/${decided.length})`:'—'],
    ['Tracked fights',`${fights.length} taken · ${fights.filter(fight=>fight.result==='won').length} won`],
    ['Avg offline play time',recordedTime('offline')],['Avg online elapsed',recordedTime('online')],
    ['Avg deck entering fights',`${number(mean(decks.map(deck=>deck.cards?.length??deck.cardCount).filter(Number.isFinite)))} ability / ${number(mean(decks.map(deck=>deck.energy?.length??deck.energyCount).filter(Number.isFinite)))} Energy`],
    ['Campfire used',measured.length?`${measured.filter(run=>run.detail.campfires.length).length}/${measured.length} tracked runs`:'—']
  ];
  let body;
  if (tab==='runs') body=matching.map(run=>`<div class="stats-run-row">
    <div class="stats-portraits">${run.party.map(hero=>{
      const art=artFor('heroes',hero.id??Object.keys(heroes).find(id=>heroes[id].name===hero.name)??hero.name);
      return art.image?preview(art,'stats-thumb'):'';
    }).join('')}</div>
    ${button(`<strong>${escape(outcomes[run.outcome]??run.outcome)} · ${escape(run.party.map(hero=>hero.name).join(', '))}</strong>
      <small>${escape(new Date(run.finishedAt).toLocaleDateString())} · ${run.mode==='online'?'Online':'Offline'} · ${run.route.length} cleared ·
        ${time(run.durationMs)}${run.seed===undefined?'':' · Seed '+escape(run.seed)}${run.detail?.assisted?' · Debug':''}</small>`,
      'stats-run',{value:run.mode+':'+run.id,css:'quiet'})}</div>`).join('')||'<p class="stats-empty">No matching runs. Finish an adventure or change the filters.</p>';
  else {
    const data=aggregates(matching,includeAbandoned);
    const types=tab==='fights'?['fights','locations','matchups','campfires']:tab==='heroes'?['heroes','difficulty']:[tab];
    body=types.map(type=>section(({fights:'Encounters',locations:'Locations',matchups:'Encounter and Location',heroes:'Heroes',
      difficulty:'Difficulty combinations',campfires:'Campfire timing'})[type]??statsTabs[type],table(type,data[type],options))).join('');
  }
  return `<main class="stats-screen">
    <div class="stats-heading"><h1 tabindex="-1">Stats &amp; History</h1>${button('Export Filtered JSON','stats-export',{css:'quiet',disabled:!matching.length})}</div>
    <div class="stats-filters" aria-label="Filter runs">${groups.map(([key,label,values])=>filterSelect(label,key,values,filter,escape)).join('')}</div>
    <dl class="stats-metrics">${metrics.map(([label,value])=>`<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    <nav class="stats-tabs" aria-label="Statistics categories">${Object.entries(statsTabs).map(([id,name])=>
      button(name,'stats-tab',{value:id,pressed:tab===id})).join('')}</nav>
    <p class="stats-note">${measured.length} ${measured.length===1?'run':'runs'} with detailed tracking. ${includeAbandoned?'Run win rates count abandoned runs as non-wins.':'Win rates use completed samples.'}
      Ability and Relic ownership uses recorded decks, gains, or use. Fight averages use completed fights.</p>
    ${loading?'<p role="status">Loading run history…</p>':''}${error?`<p role="status">${escape(error)}</p>`:''}
    ${body}</main>`;
}
