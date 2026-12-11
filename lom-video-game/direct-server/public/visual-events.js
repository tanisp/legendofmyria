import { cards, enemies, faceURL, heroes, locations, ranks, relics } from './content.js?v=v449';

export const abilityArt = id => {
  const card = cards[id];
  return card && {name:card.name, image:card.image ?? faceURL(card.face)};
};
const printed = (card, name = card.name, face = card.face) => ({name,image:faceURL(face)});
export const enemyArt = kind => printed(enemies[kind]);
export const enemyCardArt = kind => {
  const art=enemyArt(kind);
  if (enemies[kind].tray) art.image=`/art/map-enemies/${enemies[kind].face}.jpg`;
  return art;
};
export const intentionArt = rank => ({name:`${ranks[rank]} Intention`,image:'/assets/intention/'+ranks[rank]});
export function energyArt(id, upgraded = false) {
  if (heroes[id]) return printed(heroes[id], `${heroes[id].name} Heroic Energy`, heroes[id].face + Number(upgraded));
  return relics[id] ? printed(relics[id]) : printed({name:'Basic Energy',face:235});
}
export const actorArt = (state, actor) => actor.kind ? enemyArt(actor.kind) :
  actor.id === 'location' ? printed(locations[state.node.location]) : {name:heroes[actor.id].name,image:'/assets/hero-mat/'+actor.id};
export const tokenArt = token => ({name:token,image:'/assets/token/'+token});
export const hpChange = (before,after) => `${before} → ${after} HP`;
export const effectSource = context => context?.effectName ?? cards[context?.card]?.name ??
  relics[context?.relic]?.name ?? heroes[context?.heroic]?.energyName;
const activeLogCard = new WeakMap();
export const cardLogActive = state => activeLogCard.has(state);
export function withCardLog(state,id,context,operation) {
  if (!(context?.card||context?.relic||context?.heroic)) return operation();
  const previous=activeLogCard.get(state);
  const art=context.card?abilityArt(context.card):energyArt(context.relic??context.heroic);
  activeLogCard.set(state,{id,name:effectSource(context),art});
  try { return operation(); }
  finally {
    if (previous) activeLogCard.set(state,previous);
    else activeLogCard.delete(state);
  }
}
export function logLine(state,line) {
  const card=activeLogCard.get(state);
  if (card&&!state.concurrentChoices) (state.logCardAt??={})[state.log.length]=card;
  state.log.unshift(line);
}
export function visual(state, label, art, kind = 'action', anchor, publicLogArt = null) {
  state.visualSerial = (state.visualSerial ?? 0) + 1;
  if (state.log[0]?.replace(/\.$/,'')!==label) logLine(state,label+'.');
  if (publicLogArt&&!state.concurrentChoices) (state.logArtAt??={})[state.log.length-1]=publicLogArt.filter(Boolean);
  (state.visualEvents ??= []).push({
    id:state.visualSerial, phase:state.phase, logIndex:state.log.length-1, label, art:art.filter(Boolean), kind, ...(anchor?{anchor}:{})
  });
  if (state.visualEvents.length > 80) state.visualEvents.shift();
}

// Presentation events never change combat resolution or enter the adventure log.
export function combatMotion(state, mode, from, to, art=[], privateSeat=null, cardCount) {
  if (state.phase!=='combat'||!state.combat) return;
  const battle=state.combat;
  battle.motionSerial=(battle.motionSerial??0)+1;
  const events=battle.motionEvents??=[];
  events.push({id:battle.motionSerial,mode,from,to,art:art.filter(Boolean),privateSeat,...(cardCount===undefined?{}:{cardCount})});
  if (events.length>140) events.shift();
}

export function pulseCard(state,index,source,zone='played') {
  if (!source) return;
  const art=zone==='energy'?energyArt(source.id,source.upgraded):abilityArt(source.id);
  const trigger=zone==='played'&&Number.isInteger(source.trap)?{...art,trapRank:source.trap}:art;
  combatMotion(state,'card-trigger',`${zone}:${index}:${source.key}`,`hero:${index}`,[trigger]);
}

export const heroMotionAnchor = (state,actor) => {
  const seat=state.combat?.heroes.indexOf(actor)??-1;
  return seat>=0?'hero:'+seat:actor.id?'target:'+actor.id:null;
};
