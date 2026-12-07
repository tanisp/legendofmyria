import { cards, enemies, heroes, ranks, relics } from './content.js?v=v449';

export const debugTokens = ['bleed','blind','block','keen','mark','move','poison','power','stealth','strength','tough','vulnerable','ward','weak'];
export const debugZones = {
  deck:'Ability deck', energy:'Energy deck', heroic:'Heroic Energy',
  draw:'Ability draw pile', hand:'Hand', discard:'Discard', played:'Abilities in play', loss:'Loss',
  energyDeck:'Energy draw pile', liveEnergy:'Energy in play'
};
const persistentZones = ['deck','energy','heroic'];
const abilityZones = ['deck','draw','hand','discard','played','loss'];
const valid = (ok,message) => { if (!ok) throw new Error(message); };
const number = (value,min,max) => {
  valid(value !== '' && value != null && Number.isInteger(Number(value)) && Number(value)>=min && Number(value)<=max,
    `Enter a whole number from ${min} to ${max}.`);
  return Number(value);
};

export function debugPile(state,index,zone) {
  if (!Object.hasOwn(debugZones,zone)) return undefined;
  if (persistentZones.includes(zone)) return state.party[index]?.[zone];
  return state.combat?.heroes[index]?.[zone==='liveEnergy'?'energy':zone];
}
export const debugCatalog = zone => abilityZones.includes(zone) ? cards :
  zone==='heroic' ? heroes : zone==='liveEnergy' ? {basic:{name:'Basic Energy'},...relics,...heroes} : {basic:{name:'Basic Energy'},...relics};

export function dispatchDebug(state,command,api) {
  const { action, zone, card, kind, target, op } = command;
  const index = number(command.hero,0,state.party.length-1);
  const hero = state.party[index];
  const battle = state.combat;
  const actor = battle?.heroes[index];
  const checkSlot = (slot, enemyKind, ignore) => {
    const width = id => enemies[id].large ? 2 : 1;
    valid(slot+width(enemyKind)<=6 && !battle.enemies.some(enemy=>
      enemy!==ignore && (enemy.hp===null||enemy.hp>0) && slot<enemy.slot+width(enemy.kind) && enemy.slot<slot+width(enemyKind)),
    'This enemy needs an open slot. Large enemies need two consecutive slots.');
  };

  if (action==='pile') {
    const pile = debugPile(state,index,zone);
    valid(pile,'Choose an available pile.');
    if (op==='add') {
      const catalog = debugCatalog(zone);
      valid(Object.hasOwn(catalog,card),'Choose a card from the catalog.');
      const copies = number(command.count,1,99);
      const create = () => {
        if (abilityZones.includes(zone)) {
          const entry = api.cardInstance(state,card,cards[card].hit);
          if (zone==='played') entry.ready = true;
          return entry;
        }
        if (zone==='heroic') return {id:card,upgraded:false};
        if (zone==='liveEnergy') return api.energySource(state,card,Object.hasOwn(heroes,card)?{type:'heroic',upgraded:false}:{});
        return card;
      };
      const added = Array.from({length:copies},create);
      // Ability draws pop from the end. Energy draws from the start.
      if (zone==='energyDeck') pile.unshift(...added);
      else pile.push(...added);
      return;
    }
    if (op==='clear') { pile.length=0; return; }
    const position = number(command.index,0,pile.length-1);
    const item = pile[position];
    if (op==='remove') pile.splice(position,1);
    else if (op==='earlier'||op==='later') {
      const destination = number(position+(op==='earlier'?-1:1),0,pile.length-1);
      [pile[position],pile[destination]] = [pile[destination],item];
    } else if (op==='ready' && ['liveEnergy','played'].includes(zone)) item.ready = !item.ready;
    else if (op==='flip' && (zone==='heroic'||zone==='liveEnergy'&&item.type==='heroic')) item.upgraded = !item.upgraded;
    else throw Error('Choose an available card edit.');
    return;
  }

  if (action==='hero') {
    hero.hp = number(command.hp,0,10);
    const rank = number(command.rank,0,ranks.length-1);
    if (rank!==hero.rank) api.moveHero(state,index,rank);
    return;
  }
  if (action==='infinite-health') {
    hero.infiniteHealth = !hero.infiniteHealth;
    return;
  }
  if (action==='jump-encounter') { api.jumpToEncounter(state,command.encounter,command.location || undefined); return; }
  if (action==='next-phase') { api.advancePhase(state,command.node); return; }
  if (action==='win-run'||action==='lose-run') { api.finishDebugRun(state,action==='win-run'); return; }
  if (action==='toggle-intention-deck') {
    valid(state.party.length<=2,'Only solo and duo runs can use six Intentions.');
    state.shortIntentionDeck=!state.shortIntentionDeck;
    if (state.phase==='combat') api.syncIntentionDeck(state);
    return;
  }
  if (action==='reroll-rewards') { api.rerollRewards(state); return; }
  valid(battle,'Enter a battlefield to edit combat.');
  if (action==='win') { api.completeCombat(state,true); return; }
  if (action==='lose') {
    for (const member of state.party) member.hp = 0;
    api.completeCombat(state,false);
    return;
  }
  if (action==='kill-enemy') {
    valid(typeof target==='string' && target.length,'Choose a living enemy.');
    api.killEnemies(state,target);
    return;
  }
  if (action==='kill-all') { api.killEnemies(state); return; }
  if (action==='resources') {
    actor.focus = number(command.focus,0,10);
    actor.mana = number(command.mana,0,10);
    actor.floating = number(command.floating,0,999);
    actor.infiniteEnergy = command.infiniteEnergy==='on';
    actor.infiniteDraw = command.infiniteDraw==='on';
    return;
  }
  if (action==='draw') {
    valid(!battle.prompt,'Resolve or clear the pending choice before drawing.');
    api.draw(state,index,number(command.count,1,99));
    api.pump(state);
    return;
  }
  if (action==='round') { battle.round = number(command.round,1,999); return; }
  if (action==='clear-effect') {
    battle.prompt = null;
    battle.queue = [];
    battle.contexts = {};
    return;
  }
  if (action==='spawn') {
    valid(Object.hasOwn(enemies,kind),'Choose an enemy.');
    const slot = number(command.slot,0,5);
    checkSlot(slot,kind);
    battle.enemies.push(api.makeEnemy(state,kind,slot));
    return;
  }
  const foe = battle.enemies.find(enemy=>enemy.id===target);
  const unit = target==='hero' ? actor : target==='location' ? battle.location : foe;
  valid(unit,'Choose a target on the battlefield.');
  if (action==='token') {
    valid(debugTokens.includes(command.token),'Choose a token.');
    const count = number(command.count,0,99);
    if (count) unit.tokens[command.token] = count;
    else delete unit.tokens[command.token];
    return;
  }
  if (action==='unit') {
    valid(unit!==actor,'Use Hero to edit hero HP.');
    if (unit.max!==null) unit.hp = number(command.hp,0,unit.max);
    if (foe) {
      const slot = number(command.slot,0,5);
      if (foe.hp===null||foe.hp>0) checkSlot(slot,foe.kind,foe);
      foe.slot = slot;
      foe.dead = foe.hp===0;
    }
    const text = String(command.intentions ?? '').trim();
    const intentions = text ? text.split(',').map(rank=>rank.trim().toLowerCase()) : [];
    const rankNames = ranks.map(rank=>rank.toLowerCase());
    const sequence = intentions.map(rank=>rankNames.findIndex(name=>name===rank || name[0]===rank));
    valid(sequence.length<=6 && sequence.every(rank=>rank>=0),'Enter up to six intentions using Front, Middle, or Back, separated by commas.');
    unit.intentions = sequence;
    return;
  }
  if (action==='remove-enemy' && foe) {
    battle.enemies.splice(battle.enemies.indexOf(foe),1);
    return;
  }
  throw Error('Choose an available debug action.');
}
