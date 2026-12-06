import { cards, encounterName, encounterLabel, enemies, faceURL, heroes, locations, ranks, ranges } from './content.js?v=v448';
import { abilityArt, enemyArt, energyArt } from './visual-events.js?v=v448';

const phases={rewards:'Rewards',formation:'Starting formation',map:'Map',combat:'Battlefield',victory:'Victory',defeat:'Defeat',abandoned:'Abandoned'};
const list=value=>Array.isArray(value)?value:[];
const rankLabel=rank=>ranks[rank]??'';
const rangeLabel=slot=>Number.isInteger(slot)?ranges[Math.floor(slot/2)]:null;
const knownArt=(id,source,art)=>Object.hasOwn(source,id)?art(id):null;

export function replayView(run,replay,index,{button,escape,portrait,preview}) {
  const frame=replay.frames[index];
  const party=list(frame.party);
  const fights=run.detail?.fights??[];
  const fightIndex=fights.findIndex(fight=>fight.encounter===frame.encounter&&fight.location===frame.location);
  const depth=frame.depth??fights[fightIndex]?.depth??fightIndex;
  const title=frame.title?.startsWith('Traveled to ')?encounterLabel(frame.title,depth):frame.title;
  const reward=frame.rewards;
  const showArt=(art,css='replay-card')=>art?.image?preview(art,css):'';
  const showCard=id=>showArt(knownArt(id,cards,abilityArt));
  const cardsIn=(title,ids,empty='')=>list(ids).length||empty
    ?`<div class="replay-pile"><h4>${title}</h4><div class="replay-cards">${list(ids).map(showCard).join('')||escape(empty)}</div></div>`
    :'';
  const tokenLine=tokens=>Object.entries(tokens??{}).map(([name,count])=>escape(name)+' '+escape(count)).join(' · ');
  const intentions=values=>list(values).map(rankLabel).filter(Boolean).map(escape).join(' · ');
  const activeParty=party.map((hero,seat)=>{
    const name=heroes[hero.id]?.name??run.party[seat]?.name??'Hero';
    const hp=hero.hp<0?`Exhausted (${hero.hp} HP)`:hero.hp===0?'Exhausted':Number.isFinite(hero.hp)?hero.hp+' HP':'';
    const role=[rankLabel(hero.rank),hp,list(frame.ready).includes(seat)?'Ready':''].filter(Boolean).join(' · ');
    const trackers=[['Focus',hero.focus],['Mana',hero.mana],['Floating Energy',hero.floating]].flatMap(([label,value])=>Number.isFinite(value)?[label+' '+value]:[]);
    const piles=list(hero.piles);
    return `<article class="replay-hero">
      <header>${Object.hasOwn(heroes,hero.id)?portrait(hero.id):''}<div><h3>${escape(name)}</h3><p>${escape(role)}</p></div></header>
      ${trackers.length?`<p>${escape(trackers.join(' · '))}</p>`:''}
      ${hero.tokens&&tokenLine(hero.tokens)?`<p>${tokenLine(hero.tokens)}</p>`:''}
      ${cardsIn('Hand',hero.hand,hero.hand===undefined&&Number.isFinite(hero.handCount)?hero.handCount+' cards':hero.hand?.length===0?'Empty':'')}
      ${list(hero.energy).length?`<div class="replay-pile"><h4>Energy</h4><div class="replay-cards">${hero.energy.map(source=>
        `<span class="${source.ready===false?'replay-spent':''}">${showArt(energyArt(source.id,Boolean(source.upgraded)))}</span>`).join('')}</div></div>`:''}
      ${cardsIn('In Play',hero.inPlay)}
      ${piles.length===3?`<p>Deck ${escape(piles[0])} · Discard ${escape(piles[1])} · Loss ${escape(piles[2])}</p>`:''}
      ${Number.isFinite(hero.abilityCount)?`<p>${hero.abilityCount} ability · ${escape(hero.energyCount)} Energy cards</p>`:''}
    </article>`;
  }).join('');
  const opponent=(art,entry)=>`<article class="replay-opponent">${showArt(art,'replay-enemy')}
    <div><h3>${escape(art?.name??'Enemy')}</h3>
    <p>${[rangeLabel(entry.slot),Number.isFinite(entry.hp)?entry.hp+' HP':null].filter(Boolean).map(escape).join(' · ')}</p>
    ${intentions(entry.intentions)?`<p>Intentions · ${intentions(entry.intentions)}</p>`:''}
    ${tokenLine(entry.tokens)?`<p>${tokenLine(entry.tokens)}</p>`:''}</div></article>`;
  const foes=list(frame.foes).map(foe=>opponent(knownArt(foe.id,enemies,enemyArt),foe)).join('');
  const location=locations[frame.location];
  const locationCard=frame.locationState&&location?opponent({name:location.name,image:faceURL(location.face)},frame.locationState):'';
  const optionList=list(frame.destinations).map(node=>`<li>${escape(encounterName({...node,depth:node.depth??depth+1})??'Unrevealed hex')}${locations[node.location]?' · '+escape(locations[node.location].name):''}</li>`).join('');
  const rewardPairs=reward?list(reward.rows).map((row,r)=>`<div class="replay-pairs">${list(row).map((pair,c)=>{
    const owners=list(reward.picks).flatMap((picks,seat)=>list(picks).some((pick,i)=>reward.summary
      ?Array.isArray(pick)&&pick[0]===r&&pick[1]===c:i%2===r&&pick===c)?[heroes[party[seat]?.id]?.name]:[]).filter(Boolean);
    return `<div class="${owners.length?'replay-picked':''}">${showCard(pair.id)}
      <span><b>${escape(pair.virtue)}</b>${owners.length?'<br>'+escape(owners.join(', ')):''}</span></div>`;
  }).join('')}</div>`).join(''):'';
  const context=[phases[frame.phase],encounterName({...frame,depth}),location?.name,frame.round?'Round '+frame.round:null].filter(Boolean).join(' · ');
  const max=replay.frames.length-1;
  return `<main class="stats-screen replay-screen">
    <div>${button('← Back','replay-exit',{css:'quiet',label:'Back to run history or recap'})}</div>
    <div class="stats-heading"><h1 tabindex="-1">Run Replay</h1></div>
    <div class="replay-controls" aria-label="Replay navigation">
      ${button('← Previous','replay-back',{disabled:index===0,keyshortcuts:'ArrowLeft',label:'Previous decision'})}
      <label class="replay-scrubber"><span>${index+1} / ${max+1}</span><input aria-label="Jump to a replay step" type="range" min="0" max="${max}" value="${index}" data-replay-step ${max?'':'disabled'}></label>
      ${button('Forward →','replay-forward',{disabled:index===max,keyshortcuts:'ArrowRight'})}
    </div>
    ${replay.summary?'<p class="stats-note">Recap timeline. This run predates decision recording.</p>':
      replay.partial?'<p class="stats-note">Partial replay. Only captured decisions and states are available.</p>':''}
    <section class="replay-step" aria-live="polite">
      <p>${escape(context)}${run.seed===undefined?'':' · Seed '+escape(run.seed)}</p>
      <h2>${escape(title)}</h2>
      ${frame.before?'<p>Snapshot before this decision</p>':''}
      ${frame.prompt?`<p>Pending choice · ${escape(frame.prompt)}</p>`:''}
    </section>
    ${frame.card||list(frame.cards).length?`<div class="replay-cards replay-decision-cards">${[frame.card,...list(frame.cards)].filter(Boolean).map(showCard).join('')}</div>`:''}
    ${foes||locationCard?`<section><h2>Battlefield</h2><div class="replay-opponents">${foes}${locationCard}</div></section>`:''}
    ${optionList?`<section class="replay-step"><h2>Travel options</h2><ul>${optionList}</ul></section>`:''}
    ${rewardPairs?`<section><h2>${reward.locked?'Claimed Rewards':'Reward pairs'}</h2>${rewardPairs}
      ${reward.bonus?`<p>Region Virtue · ${escape(reward.bonus)}</p>`:''}
      ${list(reward.tasks).flatMap((tasks,seat)=>list(tasks).length
        ?[`<p>${escape(heroes[party[seat]?.id]?.name)} · Pending ${escape(tasks.join(', '))}</p>`]:[]).join('')}
      ${cardsIn('Add choices',reward.adds)}</section>`:''}
    ${activeParty?`<section><h2>Party${frame.campfire?' · Campfire used':''}</h2><div class="replay-party">${activeParty}</div></section>`:''}
    ${list(frame.notes).length?`<details class="replay-events" open><summary>${frame.before?'Recent log':'Decision events'}</summary><ol>${frame.notes.map(note=>`<li>${escape(note)}</li>`).join('')}</ol></details>`:''}
  </main>`;
}
