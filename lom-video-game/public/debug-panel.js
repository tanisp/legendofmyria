import { encounters, enemies, heroes, locations, ranks, ranges, regions } from './content.js?v=v449';
import { abilityArt, energyArt } from './visual-events.js?v=v449';
import { debugCatalog, debugPile, debugTokens, debugZones } from './debug-rules.js?v=v499';

const option = (value,label,selected,escape) =>
  `<option value="${escape(value)}"${String(value)===String(selected)?' selected':''}>${escape(label)}</option>`;
const numberField = (label,name,value,min,max) =>
  `<label>${label}<input name="${name}" type="number" value="${value}" min="${min}" max="${max}" step="1" required></label>`;
const submit = (label,op,disabled=false) =>
  `<button class="btn quiet" type="submit"${op?` name="op" value="${op}"`:''}${disabled?' disabled':''}>${label}</button>`;
const hidden = (name,value) => `<input type="hidden" name="${name}" value="${value}">`;
const form = (action,body) => `<form class="debug-form" data-debug-command="${action}">${body}</form>`;
const checkbox = (label,name,value) =>
  `<label class="debug-checkbox"><input type="checkbox" name="${name}"${value?' checked':''}>${label}</label>`;

function piles(state,view,escape) {
  const zones = Object.entries(debugZones).filter(([key])=>debugPile(state,view.hero,key));
  const zone = zones.some(([key])=>key===view.zone)?view.zone:'deck';
  const pile = debugPile(state,view.hero,zone);
  const isDrawing = zone==='energyDeck'||zone==='draw';
  const indices = pile.map((_,index)=>index);
  if (zone==='draw') indices.reverse();
  const catalog = Object.entries(debugCatalog(zone))
    .sort(([id,a],[other,b])=>a.name.localeCompare(b.name)||id.localeCompare(other));
  const query = view.filter.trim().toLowerCase();
  const first = catalog.find(([id,item])=>`${item.name} ${id}`.toLowerCase().includes(query))?.[0];
  const choices = catalog.map(([id,item])=>option(id,`${item.name} · ${id}`,first,escape)
    .replace('<option ',`<option ${`${item.name} ${id}`.toLowerCase().includes(query)?'':'hidden disabled '}`)).join('');
  const entries = indices.map((index,position)=>{
    const item = pile[index], id = item.id ?? item;
    const art = abilityArt(id) ?? energyArt(id,item.upgraded);
    const hero = zone==='heroic'||zone==='liveEnergy'&&item.type==='heroic';
    const ready = ['liveEnergy','played'].includes(zone);
    return form('pile',`${hidden('index',index)}<img src="${escape(art.image)}" alt="" loading="lazy">
      <span class="debug-card-name">${escape(art.name)}${hero&&item.upgraded?' · Upgraded':''}${ready?` · ${item.ready?'Ready':'Spent'}`:''}</span>
      <div class="debug-row-actions">
      ${submit('↑',zone==='draw'?'later':'earlier',position===0).replace('type="submit"','type="submit" aria-label="Move up"')}
      ${submit('↓',zone==='draw'?'earlier':'later',position===indices.length-1).replace('type="submit"','type="submit" aria-label="Move down"')}
      ${ready?submit(item.ready?'Spend':'Ready','ready'):''}
      ${hero?submit(item.upgraded?'Downgrade':'Upgrade','flip'):''}
      ${submit('Remove','remove')}</div>`);
  }).join('');
  return `<label class="debug-selector">Pile <select data-debug-field="zone">${zones.map(([key,label])=>option(key,label,zone,escape)).join('')}</select></label>
    ${form('pile',`<label>Search cards<input type="search" data-debug-search value="${escape(view.filter)}" placeholder="Name or card ID"></label>
      <label>Card <select name="card" required data-debug-catalog>${choices}</select></label>
      ${numberField('Copies','count',1,1,99)}${submit('Add','add',!first)}`)}
    <div class="debug-list-heading"><h3>${debugZones[zone]} · ${pile.length}</h3>
      ${form('pile',submit('Clear pile','clear',!pile.length))}</div>
    ${isDrawing?'<p class="sub">The first card shown is drawn next.</p>':''}
    <div class="debug-pile-list">${entries||'<p class="sub">Empty pile</p>'}</div>`;
}

function battlefield(state,view,escape) {
  const hero = state.party[view.hero];
  const battle = state.combat;
  const actor = battle?.heroes[view.hero];
  const heroForm = `<section class="debug-block"><h3>${heroes[hero.id].name}</h3>
    ${form('hero',`${numberField('HP','hp',hero.hp,0,10)}<label>Rank<select name="rank">${ranks.map((rank,i)=>option(i,rank,hero.rank,escape)).join('')}</select></label>${submit('Set hero')}`)}
    ${form('infinite-health', `<button class="btn quiet" type="submit" aria-pressed="${Boolean(hero.infiniteHealth)}">Infinite Health</button>`)}
    ${actor?form('resources',`${numberField('Focus','focus',actor.focus,0,10)}${numberField('Mana','mana',actor.mana,0,10)}
      ${numberField('Floating Energy','floating',actor.floating,0,999)}
      ${checkbox('Infinite Energy','infiniteEnergy',actor.infiniteEnergy)}${checkbox('Infinite draw','infiniteDraw',actor.infiniteDraw)}
      ${submit('Apply resources')}`)+form('draw',`${numberField('Cards','count',1,1,99)}${submit('Draw now',null,Boolean(battle.prompt))}`):''}</section>`;
  if (!battle) return heroForm+'<p class="sub">Enter a battlefield to edit enemies, Intentions, and combat resources.</p>';
  const units = [['hero',heroes[hero.id].name,actor],['location',locations[state.node.location].name,battle.location],
    ...battle.enemies.map(foe=>[foe.id,`${enemies[foe.kind].name} · Slot ${foe.slot+1}${foe.dead?' · Defeated':''}`,foe])];
  const [id,,unit] = units.find(([key])=>view.target===key) ?? units[0];
  const slotOptions = selected => Array.from({length:6},(_,slot)=>option(slot,`${slot+1} · ${ranges[Math.floor(slot/2)]}`,selected,escape)).join('');
  const enemyOptions = Object.entries(enemies).sort(([,a],[,b])=>a.name.localeCompare(b.name))
    .map(([kind,enemy])=>option(kind,`${enemy.name} · ${kind}${enemy.large?' · Large':''}`,null,escape)).join('');
  const tokenList = debugTokens.filter(token=>unit.tokens[token]).map(token=>`${token} ${unit.tokens[token]}`).join(' · ');
  return `<div class="debug-board-grid">${heroForm}
    <section class="debug-block"><h3>Battlefield</h3>
      ${form('spawn',`<label>Enemy <select name="kind">${enemyOptions}</select></label>
        <label>Open slot <select name="slot">${slotOptions(null)}</select></label>${submit('Place enemy')}`)}
      ${form('round',`${numberField('Round','round',battle.round,1,999)}${submit('Set round')}`)}
      ${battle.prompt?form('clear-effect',submit('Clear pending effect')):''}
    </section>
    <section class="debug-block debug-unit"><h3>Unit editor</h3>
      <label class="debug-selector">Unit <select data-debug-field="target">${units.map(([key,label])=>option(key,label,id,escape)).join('')}</select></label>
      ${id==='hero'?'':form('unit',`${hidden('target',id)}${unit.max===null?'<span class="sub">No HP on this unit</span>':numberField('HP','hp',unit.hp,0,unit.max)}
        ${unit.kind?`<label>Slot <select name="slot">${slotOptions(unit.slot)}</select></label>`:''}
        <label>Intentions in order <input name="intentions" value="${(unit.intentions??[]).map(rank=>ranks[rank]).join(', ')}" placeholder="Front, Middle, Back"></label>
        ${submit('Apply unit')}`)}
      ${unit.kind?`<div class="debug-row-actions">
        ${form('kill-enemy',hidden('target',id)+submit('Kill enemy',null,unit.dead))}
        ${form('remove-enemy',hidden('target',id)+submit('Remove enemy'))}</div>`:''}
      <p class="sub">${escape(tokenList || 'No tokens')}</p>
      ${form('token',`${hidden('target',id)}<label>Token <select name="token" data-debug-token>${debugTokens.map(token=>option(token,token,view.token,escape)).join('')}</select></label>
        ${numberField('Count (0 removes)','count',unit.tokens[view.token]??0,0,99)}${submit('Set token')}`)}
    </section></div>`;
}

function jumpControl(state, escape) {
  const groups = Object.entries(regions).map(([region,definition])=>{
    const options = Object.entries(encounters).filter(([,fight])=>fight.region===region)
      .sort(([,left],[,right])=>left.name.localeCompare(right.name))
      .map(([id,fight])=>option(id,fight.name,state.node?.encounter,escape)).join('');
    return `<optgroup label="${escape(definition.name)}">${options}</optgroup>`;
  }).join('');
  const locationGroups = Object.values(regions).map(region=>
    `<optgroup label="${escape(region.name)}">${region.locations.map(id=>option(id,locations[id].name,null,escape)).join('')}</optgroup>`
  ).join('');
  return form('jump-encounter',`<label>Jump to encounter<select name="encounter" required>
    <option value="" disabled ${state.node?'':'selected'}>Choose any encounter</option>${groups}</select></label>
    <label>Location<select name="location"><option value="">Automatic Location</option>${locationGroups}</select></label>
    ${submit('Start encounter')}`);
}

function runProgress(state, nextNodes, escape, canGoBack) {
  const onMap=state.phase==='map';
  const active=['rewards','formation','map','combat'].includes(state.phase);
  const destinations=nextNodes.map(node=>option(node.id,encounters[node.encounter].name,null,escape)).join('');
  let actions = '';
  if (state.phase==='rewards') {
    actions = form('reroll-rewards',submit('Reroll Rewards',null,state.reward.locked));
  } else if (state.phase==='combat') {
    actions = `<div class="debug-row-actions">
      ${form('win',submit('Win combat'))}
      ${form('kill-all',submit('Kill all enemies',null,!state.combat.enemies.some(foe=>foe.hp===null||foe.hp>0)))}
      ${form('lose',submit('Lose combat'))}
    </div><p class="sub">Win combat and Next Phase skip remaining enemy effects. Kill applies defeat effects.</p>`;
  }
  return `<section class="debug-block debug-progress"><h3>Run progress</h3>
    ${onMap?`<label class="debug-selector">Next encounter <select name="node" form="debug-next-phase" required>${destinations}</select></label>`:''}
    <div class="debug-row-actions">
      ${form('previous-phase',submit('Previous Phase',null,!canGoBack))}
      <form id="debug-next-phase" class="debug-form" data-debug-command="next-phase">
        ${submit('Next Phase',null,!active||onMap&&!nextNodes.length)}
      </form>
    </div>
    <div class="debug-row-actions">
      ${form('lose-run',submit('Lose Run',null,!active))}
      ${form('win-run',submit('Win Run',null,!active))}
    </div>
    ${state.party.length<=2&&active?form('toggle-intention-deck',`<button class="btn quiet" type="submit"
      aria-pressed="${Boolean(state.shortIntentionDeck)}">Use 6 Intentions</button>
      <span class="sub">Deck size ${state.shortIntentionDeck?6:9}</span>`):''}
    ${jumpControl(state,escape)}${actions}</section>`;
}

export function debugPanel(state,view,escape,button,error,nextNodes,canGoBack) {
  return `<div class="debug-toolbar">
    <label>Hero <select data-debug-field="hero">${state.party.map((hero,index)=>option(index,heroes[hero.id].name,view.hero,escape)).join('')}</select></label>
    <div class="debug-tabs" aria-label="Debug views">
      ${button('Piles','debug-tab',{value:'piles',pressed:view.tab==='piles'})}
      ${button('Battlefield','debug-tab',{value:'battlefield',pressed:view.tab==='battlefield'})}
    </div>
  </div>${error?`<p class="debug-error" role="alert">${escape(error)}</p>`:''}
  ${runProgress(state,nextNodes,escape,canGoBack)}
  ${view.tab==='piles'?piles(state,view,escape):battlefield(state,view,escape)}`;
}
