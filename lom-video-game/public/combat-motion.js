import { drawCardAttack, attackPose, cardEffectIndex, POSE_LEAD_MS, SWORD_FLIGHT_MS } from './card-attack-fx.js?v=v700';
import { sound, soundFor, heroicFlipMs, enemyDeathCue } from './audio.js?v=v699';
import { cards, enemies, heroes, heroColors, relics } from './content.js?v=v449';
import { enemySlot, locationSlot } from './board-layout.js?v=1.60';

import { animateEnemyDeath, enemyDeathStyle } from './enemy-death.js?v=v614';

let motionScale=1;
export function setSlowMotion(enabled) { motionScale=enabled?1.5:1; }
export const motionTime=milliseconds=>milliseconds*motionScale;
export function animateMotion(element,frames,timing) {
  return element?.animate(frames,{...timing,duration:motionTime(timing.duration),delay:motionTime(timing.delay??0)});
}

let spotlightOrdering=false;
export function promoteSpotlight(scene,delay=0) {
  if (!spotlightOrdering) {
    spotlightOrdering=true;
    document.addEventListener('toggle',keepSpotlightsOnTop,true);
  }
  const show=()=>{
    if (!scene.isConnected) return;
    scene.dataset.gameSpotlight='';
    scene.popover='manual';
    scene.showPopover();
  };
  if (delay>0) setTimeout(show,motionTime(delay));
  else show();
}

// Newly opened previews and dialogs use the same browser top layer.
function keepSpotlightsOnTop(event) {
  if (event.newState!=='open'||!event.target.matches?.('[popover],dialog')||event.target.hasAttribute('data-game-spotlight')) return;
  for (const scene of document.querySelectorAll('[data-game-spotlight]:popover-open')) {
    scene.hidePopover();
    scene.showPopover();
  }
}

const selectorForPile = {
  hand: '.hand',
  energy: '.energy-area',
  played: '.play-area .resource-cards, .in-play-preview-trigger, .piles'
};
const clampedPoint = (x,y) => [
  Math.min(innerWidth-24,Math.max(24,x)),
  Math.min(innerHeight-35,Math.max(35,y))
];
const intentionSelector = id => {
  const [,source,offset]=id.split(':');
  return `.intention-${CSS.escape(source)}-${offset}`;
};
const pileID = id => id?.startsWith('played:')?id.split(':').slice(0,2).join(':'):id;

function pileControl(id) {
  const [zone,seat]=id.split(':');
  if (zone==='played') return document.querySelector(`[data-preview-pile="played"][data-party-hero="${CSS.escape(seat)}"]`);
  if (zone==='main'||zone==='relic') return document.querySelector(`[data-act="shared-deck"][data-val="${CSS.escape(id)}"]`);
  if (zone==='curse') return document.querySelector('.curse-tracker');
  if (zone==='intention-deck') return document.querySelector('.intention-pile');
  return document.querySelector(`[data-act="view-pile"][data-val="${CSS.escape(id)}"]`);
}

function cardAction({mode,from,to,art,cardCount}) {
  if (mode==='deal'&&from?.startsWith('draw:')&&to?.startsWith('hand:')&&cardCount) {
    return {seat:to.split(':')[1],name:'draw',count:cardCount};
  }
  if (mode==='hand-to-pile'&&to?.startsWith('draw:')) {
    return {seat:to.split(':')[1],name:'topdeck',count:cardCount??art.length};
  }
  const pile=to?.match(/^(discard|loss):(\d+)$/);
  if (!pile||!from?.includes(':')||!['hand-to-pile','stack','move','play-land'].includes(mode)) return null;
  if (mode==='stack'&&from.startsWith('played:')&&pile[1]==='discard') return null;
  return {seat:pile[2],name:pile[1],count:cardCount??art.length};
}

function cardActionAnchors(event) {
  const action=cardAction(event);
  return action?.count?['hero:'+action.seat]:[];
}

export function captureCombatAnchors(events) {
  const positions = new Map();
  const activating=new Set(events.filter(event=>event.mode==='ability-activate'&&!event.art[0]?.deferStack).map(event=>event.from));
  const stacking=new Set(events.filter(event=>['ability-stack','energy-gain','energy-activate'].includes(event.mode)).map(event=>event.from));
  const playDestinations=new Set(events.filter(event=>event.mode==='play-land'&&!event.art[0]?.copy).map(event=>event.to));
  const hitCheckDecks=new Set(events.filter(event=>event.mode==='check').map(event=>event.from));
  const ids = new Set(events.flatMap(event=>[event.from,event.to,event.art[0]?.impact?.rank,event.art[0]?.recipient,
    ...(event.art[0]?.anchors??[]),
    ...(event.mode==='energy-gain'?['hero:'+event.to.split(':')[1]]:[]),
    ...(event.mode==='attack'&&event.from?.startsWith('intention:')?['target:'+event.from.split(':')[1]]:[]),
    ...(['cleanup-hand','cleanup-played','hand-to-pile'].includes(event.mode)?event.art.map(item=>`${event.from}:${item.key}`):[]),
    ...cardActionAnchors(event),
    ...(event.art[0]?.results??[]).map(result=>result.anchor)]).filter(Boolean));
  for (const id of ids) {
    const [zone, seat] = id.split(':');
    if (zone==='rank') {
      const slots=[...document.querySelectorAll(`[data-motion-rank="${CSS.escape(seat)}"]`)]
        .map(slot=>slot.getBoundingClientRect()).filter(slot=>slot.width&&slot.height);
      if (slots.length) {
        const left=Math.min(...slots.map(slot=>slot.left)), right=Math.max(...slots.map(slot=>slot.right));
        const top=Math.min(...slots.map(slot=>slot.top)), bottom=Math.max(...slots.map(slot=>slot.bottom));
        positions.set(id,{point:[(left+right)/2,(top+bottom)/2],
          box:{left,top,width:right-left,height:bottom-top}});
      }
      continue;
    }
    const displayed = document.querySelector(`[data-act="view-pile"][data-val="draw:${seat}"]`);
    const actor = document.querySelector(`[data-event-anchor="hero:${seat}"]`);
    const pile=pileControl(id);
    if (pile) {
      const box=pile.getBoundingClientRect();
      if (box.width&&box.height&&(zone==='intention-deck'||box.right>0&&box.left<innerWidth&&box.bottom>0&&box.top<innerHeight)) {
        positions.set('pile:'+pileID(id),{anchor:pile,box});
      }
    }
    const selector = zone==='hero'||zone==='target' ? `[data-event-anchor="${CSS.escape(id)}"]`
      : zone==='intention' ? intentionSelector(id)
      : zone==='intention-deck' ? '.intention-pile'
      : zone==='main' ? `[data-act="shared-deck"][data-val="${id}"]`
      : zone==='curse' ? '.curse-tracker'
      : displayed ? selectorForPile[zone]??`[data-act="view-pile"][data-val="${id}"]`
      : null;
    const precise = document.querySelector(`[data-motion-slot="${CSS.escape(id)}"]`);
    const candidates = selector ? [...document.querySelectorAll(selector)] : [];
    if (pile&&zone==='played'&&playDestinations.has(id)) {
      const index=candidates.indexOf(pile);
      if (index>=0) candidates.splice(index,1);
      candidates.unshift(pile);
    } else if (pile&&!candidates.includes(pile)) candidates.push(pile);
    if (precise) candidates.unshift(precise);
    if (actor && zone!=='target' && zone!=='intention') candidates.push(actor);
    for (const element of candidates) {
      const enlarged=(zone==='hand'||activating.has(id))&&element===precise?document.querySelector(
        `.hover-card-face[data-source-slot="${CSS.escape(id)}"]:popover-open .hover-card-art > img`):null;
      const checkDeck=hitCheckDecks.has(id)?element.querySelector('img')?.getBoundingClientRect():null;
      const sprite=enlarged??(zone==='hero'?element.querySelector('.hero-mat')??element:
        element===precise||zone==='intention'?element.querySelector('img')??element:element);
      const artBox=sprite.getBoundingClientRect();
      const box=artBox.width&&artBox.height?artBox:element.getBoundingClientRect();
      const resourceFlight=(activating.has(id)||stacking.has(id))&&element===precise;
      const exactDestination=element===precise&&playDestinations.has(id);
      const boardPiece=['hero','target','intention','intention-deck'].includes(zone);
      if (box.width&&box.height&&(boardPiece||resourceFlight||exactDestination||element.hasAttribute('data-transient-hand')||
          box.right>0&&box.left<innerWidth&&box.bottom>0&&box.top<innerHeight)) {
        const exact=element===precise||zone==='intention';
        const face=zone==='target'?element.querySelector('.enemy-face,.board-location > button')?.getBoundingClientRect():null;
        const resourceCard=exact&&(zone==='energy'||zone==='played')&&sprite.matches('img')?
          {width:enlarged?box.width:sprite.offsetWidth,height:enlarged?box.height:sprite.offsetHeight,angle:enlarged?0:parseFloat(getComputedStyle(sprite).rotate)||0}:null;
        const x=box.left+box.width/2, y=box.top+box.height/2;
        positions.set(id,{point:boardPiece||resourceFlight&&resourceCard?[x,y]:clampedPoint(x,y),box,face,resourceCard,
          checkDeck:checkDeck?.width?{point:[checkDeck.left+checkDeck.width/2,checkDeck.top+checkDeck.height/2],width:checkDeck.width}:null,
          preservePose:zone==='hand'&&Boolean(enlarged),element:exact?element:null,anchor:element});
        break;
      }
    }
  }
  const location=positions.get('target:location');
  if (location) location.brace=location.anchor.closest('.tabletop-mat')?.querySelector('.barricade-frame');
  return positions;
}

const cardBack = {image:'/assets/back/main'};
const intentionBack = {image:'/assets/back/intention'};
const energyBack = {image:'/assets/back/energy'};
const rapidHitDuration = 220;
const tokenMotionDuration = 600;
const damageTokenStagger = 90;
const triggerDuration = 600;
const triggerGlow = 'drop-shadow(0 0 3px #ffc94d) drop-shadow(0 0 8px #ffbe4788)';
const triggerGlowOff = 'drop-shadow(0 0 3px #ffc94d00) drop-shadow(0 0 8px #ffbe4700)';
const pileGlowTail = 320;
const resourceTurnDuration = 170;
const resourceSlideDuration = 235;
const inPlaySlideDuration = 290;
const impactMultiplier = (damage,step) => 1+Math.max(0,damage-1)*step;
const heavyHitThreshold=10;
const landingShakeDuration=320;
function finishingPace(from,to) {
  const stretch=2/(from+to);
  return {stretch,easing:`cubic-bezier(.333333,${from*stretch/3},.666667,${1-to*stretch/3})`};
}
const shakePattern = [[0,0],[1,-.28],[-.96,.38],[.87,-.44],[-.77,.32],[.70,-.26],[-.62,.19],[.54,-.12],[-.42,.08],[.30,-.06],[-.20,.03],[0,0]];
function animateBoard(element,frames,timing,cleanup) {
  const animation=animateMotion(element,frames,timing);
  boardAnimations.add(animation);
  const finish=()=>{boardAnimations.delete(animation);cleanup?.();};
  animation.finished.then(finish,finish);
  return animation;
}

function shakeDuration(duration,enhanced,amount=1) {
  return enhanced?duration*1.5*impactMultiplier(amount,.02):duration;
}

function shake(element,{amount,duration,delay,easing},strength,enhanced=false) {
  const distance=strength*impactMultiplier(amount,enhanced?.50:.10);
  const frames=shakePattern.map(([x,y],index)=>{
    const progress=index/(shakePattern.length-1);
    const amplitude=distance*(1-progress)**1.45;
    return {translate:`${x*amplitude}px ${y*amplitude}px`};
  });
  return animateBoard(element,frames,{duration:shakeDuration(duration,enhanced,amount),delay,easing,composite:'add'});
}

function shakeLanding(board,anchor,delay,enhanced,{boss=true,actorReady=()=>true}={}) {
  if (!board) return;
  if (boss) {
    const timer=setTimeout(()=>{
      turnTimers.delete(timer);
      sound('boss-thud');
    },motionTime(delay));
    turnTimers.add(timer);
  }
  const strength=boss?8:3.2;
  const boost=enhanced&&boss?5:1;
  const impact={amount:1,duration:landingShakeDuration,delay};
  shake(board,impact,strength*boost,enhanced);
  const screen=enhanced?board.closest('.combat-viewport'):null;
  if (screen) shake(screen,impact,5*boost,enhanced);
  for (const actor of board.querySelectorAll('.enemy-piece, .board-hero:has(.hero-mat)')) {
    const other=actor.dataset.eventAnchor;
    if (other!==anchor&&actorReady(other)) {
      shake(actor,{...impact,delay:delay+25,duration:landingShakeDuration-25},5*boost,enhanced);
    }
  }
}

const translate = ([x,y]) => `translate(${x}px,${y}px)`;
const frame = (point, pose, opacity, offset) => ({
  transform:`${translate(point)} translate(-50%,-50%) ${pose}`,opacity,offset
});

let layer;
const playedAbilityStages=new Map();
let playedNameBadge, topPlayedAbility;
let stackFocusOrder=0;
const battlefieldEffects=new Map();
const enemyReactions=new Map();
let battlefieldEffectFrame=0;
const livePileHighlights=new Map();
const livePileFlights=new Map();
const flightPiles=new Set(['draw','discard','loss','energyDeck','main','relic','curse']);
let pileMotionFrame=0;

function followPileMotion() {
  pileMotionFrame=0;
  const positions=new Map();
  const get=(id,icon=false)=>{
    if (!id) return null;
    const key=icon?id+':icon':id;
    if (!positions.has(key)) {
      const control=pileControl(id);
      const node=icon?control?.querySelector('img')??control:control;
      const box=node?.getBoundingClientRect();
      positions.set(key,box?.width&&box.height?{node,box}:null);
    }
    return positions.get(key);
  };
  for (const [pulse,id] of livePileHighlights) {
    const position=get(id);
    pulse.toggleAttribute('hidden',!position);
    if (!position) continue;
    const {node,box}=position;
    const style={
      left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',
      borderRadius:getComputedStyle(node).borderRadius
    };
    for (const [property,value] of Object.entries(style)) {
      if (pulse.style[property]!==value) pulse.style[property]=value;
    }
  }
  const center=position=>position&&[position.box.left+position.box.width/2,position.box.top+position.box.height/2];
  for (const [animation,flight] of livePileFlights) {
    const origin=center(get(flight.from,flight.fromIcon))??flight.lastOrigin;
    const destination=center(get(flight.to))??flight.lastDestination;
    if (origin[0]===flight.lastOrigin[0]&&origin[1]===flight.lastOrigin[1]&&
        destination[0]===flight.lastDestination[0]&&destination[1]===flight.lastDestination[1]) continue;
    flight.lastOrigin=origin;
    flight.lastDestination=destination;
    animation.effect.setKeyframes(flight.frames(origin,destination));
  }
  if (livePileHighlights.size||livePileFlights.size) pileMotionFrame=requestAnimationFrame(followPileMotion);
}

function trackPileFlight(animation,frames,{from,to,origin,destination,fromIcon}) {
  const source=flightPiles.has(from?.split(':')[0])?from:null;
  const target=flightPiles.has(to?.split(':')[0])?to:null;
  if (!source&&!target) return;
  livePileFlights.set(animation,{from:source,to:target,fromIcon,frames,lastOrigin:origin,lastDestination:destination});
  const remove=()=>livePileFlights.delete(animation);
  animation.finished.then(remove,remove);
  if (!pileMotionFrame) followPileMotion();
}

const liveBattlefield=()=>document.querySelector('#combat-tabletop .tabletop-mat');
function battlefieldHoverArt(anchor) {
  return document.querySelector(anchor
    ?`.hover-card-face[data-board-anchor="${CSS.escape(anchor)}"]:popover-open .hover-card-art`
    :'.hover-card-face[data-board-anchor]:popover-open .hover-card-art');
}
function placeBattlefieldEffects() {
  battlefieldEffectFrame=0;
  const mat=liveBattlefield();
  const enemyTargets=new Map();
  for (const [animation,{anchor,face,decoration}] of enemyReactions) {
    if (!enemyTargets.has(anchor)) {
      // The live tray is hidden as soon as a flip is staged, while the outgoing tray still takes hits.
      const flip=stagedFlips.get(anchor);
      const hover=flip?null:battlefieldHoverArt(anchor);
      const piece=flip?(flip.animation.currentTime<flip.edgeAt?flip.front:flip.back):
        hover??mat?.querySelector(`[data-event-anchor="${CSS.escape(anchor)}"]`);
      enemyTargets.set(anchor,{piece,face:hover??piece?.querySelector('.enemy-face')});
    }
    const targets=enemyTargets.get(anchor);
    const target=face?targets.face:targets.piece;
    if (animation.effect.target===target) continue;
    animation.effect.target=target??null;
    if (decoration&&target) (targets.face??target).append(decoration);
  }
  const board=mat?.getBoundingClientRect();
  const windowBox=mat?.parentElement.getBoundingClientRect();
  const boardClip=windowBox&&mat.offsetWidth>mat.parentElement.clientWidth
    ?`inset(0 ${Math.max(0,innerWidth-windowBox.right)}px 0 ${Math.max(0,windowBox.left)}px)`:'none';
  const actors=new Map();
  const poses=[];
  for (const [wrapper,{anchor,box,node,badge,boardOrigin,clip}] of battlefieldEffects) {
    if (anchor&&!actors.has(anchor)) {
      const art=battlefieldHoverArt(anchor);
      const selector=CSS.escape(anchor);
      const piece=mat?.querySelector(`[data-event-anchor="${selector}"]`) ??
        document.querySelector(`[data-death-anchor="${selector}"]`);
      const actor=anchor.startsWith('hero:')?piece?.querySelector('.hero-mat'):piece;
      actors.set(anchor,{art,live:(art??actor)?.getBoundingClientRect()});
    }
    const {art,live}=actors.get(anchor)??{};
    const current=live?.width&&live.height?live:board;
    const original=current===live?box:boardOrigin;
    let transform='';
    if (current?.width&&original?.width) {
      const scale=badge?1:Math.min(current.width/original.width,current.height/original.height);
      const x=current.left+current.width/2-(original.left+original.width/2)*scale;
      let y=current.top-original.top*scale;
      if (badge&&node.style.top) y+=Math.max(0,node.offsetHeight+8-(parseFloat(node.style.top)+y));
      if (x||y||scale!==1) transform=`translate(${x}px,${y}px) scale(${scale})`;
    }
    poses.push({wrapper,transform,clip,clipPath:art?'none':boardClip});
  }
  for (const {wrapper,transform,clip,clipPath} of poses) {
    if (wrapper.style.transform!==transform) wrapper.style.transform=transform;
    if (clip&&clip.style.clipPath!==clipPath) clip.style.clipPath=clipPath;
  }
  if (battlefieldEffects.size||enemyReactions.size) battlefieldEffectFrame=requestAnimationFrame(placeBattlefieldEffects);
}

function followEnemyReaction(animation,anchor,piece,face=false,decoration) {
  if (!anchor?.startsWith('target:enemy-')||!piece.matches('.enemy-piece[data-event-anchor],.hover-card-art')) return;
  enemyReactions.set(animation,{anchor,face,decoration});
  const release=()=>enemyReactions.delete(animation);
  animation.finished.then(release,release);
  if (!battlefieldEffectFrame) battlefieldEffectFrame=requestAnimationFrame(placeBattlefieldEffects);
}

export function syncBattlefieldHoverMotion() {
  if (!layer?.isConnected) return;
  const hovering=battlefieldHoverArt();
  if (hovering) {
    if (layer.matches(':popover-open')) layer.hidePopover();
    layer.popover='manual';
    layer.showPopover();
    if (!battlefieldEffectFrame&&battlefieldEffects.size) placeBattlefieldEffects();
  } else {
    if (layer.matches(':popover-open')) layer.hidePopover();
    layer.removeAttribute('popover');
  }
}

function reserveHealingBadgeSpace() {
  for (const {node,anchor,badge} of battlefieldEffects.values()) {
    if (!badge||!node.matches('.motion-hp-healed')) continue;
    const room=anchor===topPlayedAbility?.anchor&&playedNameBadge?
      Math.min(playedNameBadge.offsetHeight+5,Math.max(0,parseFloat(node.style.top)-node.offsetHeight-6)):0;
    node.style.marginTop=room?`-${room}px`:'';
  }
}

function attachBattlefieldEffect(node,anchor,box,{badge=false,boardOrigin,scene=layer,clipped=true}={}) {
  boardOrigin??=liveBattlefield()?.getBoundingClientRect();
  if (!boardOrigin?.width||anchor&&(!box?.width||!box.height)) {
    scene.append(node);
    return ()=>node.remove();
  }
  const wrapper=document.createElement('div');
  wrapper.className='motion-follow-piece';
  wrapper.append(node);
  const clip=clipped?document.createElement('div'):null;
  if (clip) {
    clip.className='motion-board-clip';
    clip.append(wrapper);
  }
  scene.append(clip??wrapper);
  battlefieldEffects.set(wrapper,{node,anchor,box,badge,boardOrigin,clip});
  if (!battlefieldEffectFrame) placeBattlefieldEffects();
  return ()=>{
    battlefieldEffects.delete(wrapper);
    (clip??wrapper).remove();
  };
}

function ensureCombatLayer() {
  if (layer?.isConnected) return;
  layer=document.createElement('div');
  layer.className='combat-motion';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  if (battlefieldHoverArt()) syncBattlefieldHoverMotion();
}

function positionPlayedAbility(stage) {
  const anchor=document.querySelector(`[data-event-anchor="${CSS.escape(stage.anchor)}"]`);
  const box=(anchor?.querySelector('.hero-mat')??anchor)?.getBoundingClientRect();
  if (!box?.width||!box.height) return false;
  const tracker=anchor.querySelector('.rank-threat');
  if (stage===topPlayedAbility&&playedNameBadge) {
    playedNameBadge.style.minHeight=tracker?.offsetHeight?tracker.offsetHeight+'px':'';
    Object.assign(playedNameBadge.style,{left:box.left+box.width/2+'px',
      top:Math.max(3,box.top-playedNameBadge.offsetHeight-4)+'px'});
    reserveHealingBadgeSpace();
  }
  const forecastBottom=[...document.querySelectorAll(`.card-forecast[data-forecast-for="${CSS.escape(stage.anchor)}"]`)]
    .map(forecast=>forecast.getBoundingClientRect().bottom);
  const top=Math.max(box.bottom,tracker?.getBoundingClientRect().bottom??0,...forecastBottom)+8+stage.depth*6;
  stage.node.style.setProperty('--hero-tray-width',box.width+'px');
  const available=Math.max(1,innerHeight-top-12);
  stage.node.style.maxWidth=(stage.sideways?available:available*5/7)+'px';
  const width=parseFloat(getComputedStyle(stage.node).width)||box.width;
  const height=width*(stage.sideways?5/7:7/5);
  const left=Math.max(4,Math.min(box.left+(box.width-width)/2+stage.depth*width*.16,innerWidth-width-4));
  stage.box={left,top,width,height};
  Object.assign(stage.node.style,{height:height+'px',transform:`translate(${left}px,${top}px)`});
  return true;
}

function retargetStackMotion(animation,index,transform) {
  if (!animation) return;
  const frames=animation.effect.getKeyframes();
  frames.at(index).transform=transform;
  animation.effect.setKeyframes(frames);
}

function advancePlayedStack(anchor) {
  const stack=[...playedAbilityStages.values()].filter(stage=>stage.anchor===anchor&&!stage.departed)
    .sort((a,b)=>(b.focusOrder??0)-(a.focusOrder??0));
  layer.prepend(...stack.slice().reverse().map(stage=>stage.node));
  stack.forEach((stage,depth)=>{
    if (stage.depth===depth) return;
    const before=stage.node.getBoundingClientRect();
    stage.depth=depth;
    if (!positionPlayedAbility(stage)) return;
    const transform=stage.node.style.transform;
    const arriving=stage.arrival?.playState==='running'||stage.arrival?.pending;
    if (!stage.copy) {
      retargetStackMotion(stage.arrival,-1,transform);
      retargetStackMotion(stage.departure,0,transform);
    }
    if (arriving) return;
    stage.reflow?.cancel();
    const {left,top}=stage.box;
    stage.reflow=animateMotion(stage.node,[{translate:`${before.left-left}px ${before.top-top}px`},{translate:'0 0'}],
      {duration:150,easing:'ease-out'});
  });
}

function stackBadgeColor(id,name) {
  if (cards[id]?.type==='Curse'||name==='Curse') return '#c982f1';
  if (Object.hasOwn(heroes,id)||Object.hasOwn(relics,id)||id==='basic') return '#55cfa5';
  return heroColors[cards[id]?.family?.toLowerCase()]??'#aeb7c2';
}

function focusPlayedAbility(stage) {
  if (stage===topPlayedAbility) return;
  topPlayedAbility=stage;
  if (!stage) {
    playedNameBadge?.remove();
    playedNameBadge=null;
    reserveHealingBadgeSpace();
    return;
  }
  if (!playedNameBadge) {
    playedNameBadge=document.createElement('span');
    playedNameBadge.className='motion-played-name';
    layer.append(playedNameBadge);
  }
  stage.focusOrder=++stackFocusOrder;
  playedNameBadge.textContent=stage.name;
  playedNameBadge.style.setProperty('--stack-badge-color',stage.badgeColor);
  advancePlayedStack(stage.anchor);
  positionPlayedAbility(stage);
}

function releasePlayedFocus(stage) {
  if (stage!==topPlayedAbility) return;
  const next=[...playedAbilityStages.values()].filter(item=>item.focusOrder&&!item.departed)
    .sort((a,b)=>b.focusOrder-a.focusOrder)[0];
  focusPlayedAbility(next);
}

function createPlayedAbility(anchor,item,path) {
  const depth=Math.max(-1,...[...playedAbilityStages.values()].filter(stage=>stage.anchor===anchor&&!stage.departed).map(stage=>stage.depth))+1;
  const node=document.createElement('div');
  node.className='motion-played-ability';
  node.toggleAttribute('data-sideways',Boolean(item.sideways));
  const art=document.createElement('img');
  art.src=path(item.image);
  art.alt='';
  node.append(art);
  const stage={node,anchor,depth,key:item.key,copy:item.copy,queued:item.queued,sideways:item.sideways,
    name:item.name,badgeColor:stackBadgeColor(item.id,item.name)};
  ensureCombatLayer();
  layer.prepend(node);
  if (!positionPlayedAbility(stage)) {
    node.remove();
    return null;
  }
  const origin=item.queuedFrom;
  if (origin?.width&&origin.height) {
    const {width,height}=stage.box;
    stage.arrival=animateMotion(node,[{transform:`translate(${origin.left}px,${origin.top}px) scale(${origin.width/width},${origin.height/height})`},
      {transform:node.style.transform}],{duration:220,easing:'ease-out'});
  }
  playedAbilityStages.set(item.key,stage);
  return stage;
}

export function syncPlayedAbilityMotion(pending,path,motion=true) {
  const live=new Set(pending.map(item=>item.key));
  const vacated=new Set();
  for (const [key,stage] of playedAbilityStages) {
    if (stage.waiting&&!live.has(key)&&!stage.leaving) {
      stage.node.remove();
      stage.departed=true;
      playedAbilityStages.delete(key);
      releasePlayedFocus(stage);
      vacated.add(stage.anchor);
    }
  }
  for (const item of pending) {
    const existing=playedAbilityStages.get(item.key);
    const origin=!existing&&motion&&!item.copy&&item.origin?
      document.querySelector(`main [data-motion-slot="${CSS.escape(item.origin)}"] img`)?.getBoundingClientRect():null;
    const stage=existing??createPlayedAbility(item.anchor,{...item,queuedFrom:item.queuedFrom??origin},path);
    if (stage) {
      stage.waiting=true;
      stage.previewOrigin=item.copy?null:item.origin;
      if (!existing&&item.copy&&motion) stage.arrival=animateMotion(stage.node,[{opacity:0},{opacity:1}],
        {duration:140,fill:'backwards',easing:'ease-out'});
      if (item.active&&!stage.focusScheduled&&!stage.departed) focusPlayedAbility(stage);
    }
  }
  for (const anchor of vacated) advancePlayedStack(anchor);
  for (const node of document.querySelectorAll('.motion-play-destination')) node.classList.remove('motion-play-destination');
  for (const stage of playedAbilityStages.values()) {
    if (!stage.leaving) positionPlayedAbility(stage);
    if (stage.copy) continue;
    if (stage.previewOrigin) document.querySelector(`main [data-motion-slot="${CSS.escape(stage.previewOrigin)}"]`)?.classList.add('motion-play-destination');
    const seat=stage.anchor.split(':')[1];
    const slot=stage.destination??`played:${seat}:${stage.key}`;
    document.querySelector(`main [data-motion-slot="${CSS.escape(slot)}"]`)?.classList.add('motion-play-destination');
  }
}

export function repositionPlayedAbilities() {
  for (const stage of playedAbilityStages.values()) {
    if (stage.departed||stage.departure&&stage.departure.currentTime>=stage.departure.effect.getTiming().delay) continue;
    const previous=stage.node.style.transform;
    if (!positionPlayedAbility(stage)||stage.copy||previous===stage.node.style.transform) continue;
    const pose=stage.node.style.transform;
    if (stage.arrival?.playState==='finished') stage.arrival.cancel();
    else retargetStackMotion(stage.arrival,-1,pose);
    retargetStackMotion(stage.departure,0,pose);
  }
}
window.addEventListener('resize',repositionPlayedAbilities);
document.addEventListener('scroll',repositionPlayedAbilities,true);

let outro;
let resultVeil;
let campfireRest;
let timelineEndAt=0;
let enemySequenceUntil=0;
let turnSequenceUntil=0;
let presentedTurn=null;
const turnTimers=new Set();
const isHeroExhaustion=({mode,from,art})=>mode==='hp'&&from?.startsWith('hero:')&&art[0]?.hp<=0&&art[0].previous>0;
export const turnPlaybackRemaining=()=>Math.max(0,turnSequenceUntil-performance.now());
export function combatPlaybackRemaining() {
  const scheduled=timelineEndAt-performance.now();
  if (scheduled>0) return scheduled;
  // Animations can start a frame late. Keep choices hidden until the visible motion finishes.
  let remaining=0;
  for (const animation of layer?.getAnimations({subtree:true})??[]) {
    if (!animation.pending&&animation.playState!=='running') continue;
    const end=animation.effect.getComputedTiming().endTime;
    if (Number.isFinite(end)) remaining=Math.max(remaining,end-(animation.currentTime??0),1);
  }
  return remaining;
}
export const combatTurnOnScreen=()=>turnPlaybackRemaining()?presentedTurn:null;
const staged=new Set();
const intentionStages=new Map();
const trapStages=new Map();
const stagedIntentions=new Set();
const stagedHP=new Map();
const stagedSummons=new Map();
const hiddenSummons=new Set();
const stagedFlips=new Map();
const hiddenFlips=new Set();
const boardAnimations=new Set();
let bossEntrance;
const enemyDeathAnimations=new Set();
const combatOutroCards=new Set();

function clearCombatOutroCards() {
  for (const remove of combatOutroCards) remove();
  combatOutroCards.clear();
}
const boardMovement=new Set();
const boardMovementModes=new Set(['hero-move','push-move','summon-shift','death-advance','enemy-advance']);

export function syncBoardMovement() {
  for (const move of boardMovement) {
    const piece=document.querySelector(`main.battlefield [data-event-anchor="${CSS.escape(move.anchor)}"]`);
    if (piece===move.piece||!piece) continue;
    move.animation?.cancel();
    move.piece=piece;
    move.animation=piece.animate([{left:`${-move.x}%`},{left:'0%'}],
      {duration:move.duration,fill:'backwards',easing:'ease-out',composite:'add'});
    move.animation.startTime=move.start;
    const animation=move.animation;
    animation.finished.then(()=>{
      if (move.animation===animation) boardMovement.delete(move);
    },()=>{});
  }
}
export const pendingIntentions=()=>[...intentionStages.keys()];
export const pendingTraps=()=>trapStages.keys();
export function syncFlipPresentation() {
  for (const node of hiddenFlips) node.classList.remove('motion-flipping');
  hiddenFlips.clear();
  for (const id of stagedFlips.keys()) {
    const node=document.querySelector(`[data-event-anchor="${CSS.escape(id)}"]`);
    if (!node) continue;
    node.classList.add('motion-flipping');
    hiddenFlips.add(node);
  }
}
export function syncSummonPresentation() {
  for (const piece of hiddenSummons) piece.classList.remove('motion-arriving');
  hiddenSummons.clear();
  for (const id of stagedSummons.keys()) {
    const piece=document.querySelector(`main .enemy-piece[data-event-anchor="${CSS.escape(id)}"]`);
    if (!piece) continue;
    piece.classList.add('motion-arriving');
    hiddenSummons.add(piece);
  }
}
export function syncIntentionPresentation() {
  for (const node of stagedIntentions) node.classList.remove('motion-arriving');
  stagedIntentions.clear();
  const now=performance.now();
  for (const [id,until] of intentionStages) {
    if (until<=now) {
      intentionStages.delete(id);
      continue;
    }
    for (const node of document.querySelectorAll(intentionSelector(id))) {
      node.classList.add('motion-arriving');
      stagedIntentions.add(node);
    }
  }
}
export function paintEnemyDotWarning(badge,hp) {
  badge.classList.toggle('lethal-dot',hp>0&&hp<=Number(badge.dataset.dotDamage));
}

function paintMotionHealth(value,text,holdExhaustion=false) {
  value.textContent=text;
  if (value.hasAttribute('aria-label')) value.setAttribute('aria-label',value.getAttribute('aria-label').replace(/^-?\d+/,text));
  const meter=value.closest('.health');
  const max=Number(text.match(/\/\s*(\d+)/)?.[1]);
  if (meter&&max>0) {
    meter.querySelector('i').style.width=Math.max(0,parseInt(text,10))/max*100+'%';
    meter.setAttribute('aria-label',`${parseInt(text,10)} of ${max} HP`);
  }
  const dotBadge=value.closest('[data-dot-damage]');
  if (dotBadge) paintEnemyDotWarning(dotBadge,parseInt(text,10));
  if (value.matches('.tray-hp[data-dot-damage]')) {
    const cardValue=value.parentElement?.querySelector('.enemy-card-hp .health span');
    if (cardValue) paintMotionHealth(cardValue,cardValue.textContent.replace(/^-?\d+/,String(parseInt(text,10))));
  }
  const tray=value.closest('.hero-mat,.hero-tray-preview')?.querySelector('img');
  if (!tray) return;
  const exhausted=!holdExhaustion&&parseInt(text,10)<=0;
  value.hidden=exhausted;
  tray.toggleAttribute('data-tray-exhausted',exhausted);
}

export function stopCombatMotion() {
  playedAbilityStages.clear();
  focusPlayedAbility(null);
  for (const node of document.querySelectorAll('.motion-play-destination')) node.classList.remove('motion-play-destination');
  for (const element of staged) element.classList.remove('motion-arriving');
  staged.clear();
  intentionStages.clear();
  trapStages.clear();
  syncIntentionPresentation();
  for (const [node,value] of stagedHP) paintMotionHealth(node,value);
  stagedHP.clear();
  for (const animation of stagedSummons.values()) animation.cancel();
  stagedSummons.clear();
  syncSummonPresentation();
  for (const move of boardMovement) move.animation?.cancel();
  boardMovement.clear();
  stagedFlips.clear();
  syncFlipPresentation();
  bossEntrance=null;
  for (const animation of boardAnimations) animation.cancel();
  boardAnimations.clear();
  enemyDeathAnimations.clear();
  clearCombatOutroCards();
  layer?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  outro?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  outro?.remove();
  outro=null;
  resultVeil?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  resultVeil?.remove();
  if (!campfireRest?.interactive) campfireRest?.cancel();
  resultVeil=null;
  layer?.remove();
  layer=null;
  battlefieldEffects.clear();
  enemyReactions.clear();
  cancelAnimationFrame(battlefieldEffectFrame);
  battlefieldEffectFrame=0;
  livePileHighlights.clear();
  livePileFlights.clear();
  cancelAnimationFrame(pileMotionFrame);
  pileMotionFrame=0;
  timelineEndAt=0;
  enemySequenceUntil=0;
  turnSequenceUntil=0;
  presentedTurn=null;
  for (const timer of turnTimers) clearTimeout(timer);
  turnTimers.clear();
}

export function playCombatMotion(events,before,after,path,minimumDelay=0,onTurnChange,onRedStart,onAutoEnergy,onBoardTokens,
  {heroCount,board=document.querySelector('main.battlefield .tabletop-mat'),heldStrips,onResourceSlide,onPlayArrival,onHandArrival,onHandDraw,onTransientHandDone,onPileTransfer,onIntentionArrival,onThreatResolved,onTrapTrigger,flipPiece,rewardDeal=false,combatEnding=false,combatWon=false,bossEncounter=false,finisherSeat=0,hoverGrowth=160,turnSequence=false,intensity=1,interactive=false}={}) {
  ensureCombatLayer();
  const enhanced=intensity>1;
  const screen=board?.closest('.combat-viewport');
  let brace=board?.querySelector('.barricade-frame');
  if (!brace&&board&&events.some(e=>e.mode==='death'&&e.from==='target:location')) {
    brace=before.get('target:location')?.brace?.cloneNode(true);
    if (brace) board.append(brace);
  }
  const screenThreshold=enhanced?heavyHitThreshold:20;
  const now=performance.now();
  // Use the same clock and cancellation path as the visual beats.
  const cueSound=(event,at)=>scheduleSound(soundFor(event,heroCount),at);
  const scheduleSound=(name,at)=>{
    if (!name) return;
    const timer=setTimeout(()=>{
      turnTimers.delete(timer);
      sound(name);
    },Math.max(0,now+motionTime(at)-performance.now()));
    turnTimers.add(timer);
  };
  const timelineStart=document.timeline.currentTime;
  let delay=rewardDeal?minimumDelay:Math.max(minimumDelay,(timelineEndAt-now)/motionScale);
  let endsAt=delay;
  let shakeEndsAt=delay;
  const shakeDuringCombat=(element,impact,strength)=>{
    if (enhanced) shakeEndsAt=Math.max(shakeEndsAt,impact.delay+shakeDuration(impact.duration,true,impact.amount));
    return shake(element,impact,strength,enhanced);
  };
  let enemyFocus;
  let serialEnemy=!rewardDeal&&enemySequenceUntil>now;
  let containedEnemySequence=serialEnemy;
  let containedTurnSequence=turnSequence||!rewardDeal&&turnSequenceUntil>now;
  const center = [innerWidth*.5,innerHeight*.45];
  const pileHighlights=new Map();
  const boardShakes=new Map();
  const screenShakes=new Map();
  const defeatedImpacts=new Map();
  const defeatedHealth=new Map();
  const flipEnds=new Map();
  const boardMoves=new Map();
  const boardPositions=new Map();
  const summonEnds=new Map();
  const badgeGroups=new Map();
  const firstSlots=new Map();
  const legacyMoves=new Set();
  const summons=new Map();
  for (const event of events) {
    if (event.mode==='summon'&&Number.isInteger(event.art[0]?.slot)) {
      firstSlots.set(event.to,event.art[0].slot);
      summons.set(event.to,event.art[0]);
    }
    if (event.mode==='relocate') legacyMoves.add(event.from);
    if (!boardMovementModes.has(event.mode)) continue;
    for (const {anchor,old} of event.art[0].moves??[]) {
      if (!firstSlots.has(anchor)) firstSlots.set(anchor,old);
    }
    if (!event.art[0].moves) for (const anchor of event.art[0].anchors) legacyMoves.add(anchor);
  }
  const boardBounds=board?.getBoundingClientRect();
  const panningBoard=board&&board.offsetWidth>board.parentElement.clientWidth;
  function slotLeft(anchor,slot) {
    if (anchor==='target:location') return locationSlot(slot/2).left;
    if (!anchor.startsWith('hero:')) return enemySlot(slot).left;
    const space=board?.querySelector(`[data-hero-slot="${slot}"]`);
    return space?parseFloat(space.style.left)+parseFloat(space.style.width)/2:NaN;
  }
  function shiftPosition(position,dx) {
    const shift=box=>box&&{left:box.left+dx,top:box.top,width:box.width,height:box.height};
    return {...position,box:shift(position.box),face:shift(position.face),
      point:[position.point[0]+dx,position.point[1]]};
  }
  function boardPosition(anchor) {
    if (boardPositions.has(anchor)) return boardPositions.get(anchor);
    const start=before.get(anchor), end=after.get(anchor);
    const slot=firstSlots.get(anchor);
    if (!Number.isInteger(slot)||!boardBounds?.width) return legacyMoves.has(anchor)?start??end:end??start;
    const reference=end??start;
    const referenceSlot=Number(anchor.startsWith('hero:')?reference?.anchor?.dataset.heroSlot:reference?.anchor?.dataset.pushSlot);
    if (reference&&Number.isInteger(referenceSlot)) {
      const delta=slotLeft(anchor,slot)-slotLeft(anchor,referenceSlot);
      if (Number.isFinite(delta)) return shiftPosition(reference,delta*boardBounds.width/100);
    }
    const summon=summons.get(anchor);
    if (!summon) return reference;
    const shape=enemySlot(slot,enemies[summon.actor?.kind]?.large?2:1);
    const box={left:boardBounds.left+shape.left*boardBounds.width/100,top:boardBounds.top+shape.top*boardBounds.height/100,
      width:shape.width*boardBounds.width/100,height:shape.height*boardBounds.height/100};
    return {box,point:[box.left+box.width/2,box.top+box.height/2]};
  }
  const effectPosition=anchor=>{
    const position=boardPosition(anchor);
    const box=battlefieldHoverArt(anchor)?.getBoundingClientRect();
    return position&&box?.width?{...position,box,face:box,point:[box.left+box.width/2,box.top+box.height/2]}:position;
  };
  const attachToBoard=(node,anchor,box,options)=>
    attachBattlefieldEffect(node,anchor,box,{boardOrigin:boardBounds,...options});
  const moveDuration=280;

  function intentionPosition(anchor) {
    const earlier=before.get(anchor);
    const position=earlier??after.get(anchor);
    if (!position) return;
    const owner='target:'+anchor.split(':')[1];
    const original=(earlier?before:after).get(owner);
    const current=boardPosition(owner);
    if (!original||!current) return position;
    const dx=current.box.left-original.box.left, dy=current.box.top-original.box.top;
    return {...position,point:[position.point[0]+dx,position.point[1]+dy],
      box:{...position.box,left:position.box.left+dx,top:position.box.top+dy,width:position.box.width,height:position.box.height}};
  }

  function reactionPiece(id) {
    const visual=battlefieldHoverArt(id);
    if (visual) return visual;
    const anchor=after.get(id)?.anchor??board?.querySelector(`[data-event-anchor="${CSS.escape(id)}"]`);
    return id.startsWith('hero:')?anchor?.querySelector('.hero-mat'):anchor;
  }

  function glint(anchor,piece,duration,delay,blue=false) {
    const steel=blue?'grayscale(1) sepia(1) saturate(2.1) hue-rotate(163deg) brightness(1.25)':'grayscale(1) brightness(1.25) contrast(.95) sepia(.18) hue-rotate(155deg)';
    const gleam=document.createElement('span');
    gleam.className='motion-steel-glint';
    gleam.setAttribute('aria-hidden','true');
    (piece.querySelector('.enemy-face,.board-location > button')??piece).append(gleam);
    const tint=animateBoard(piece,[{filter:'none'},{filter:steel,offset:.2},{filter:steel,offset:.65},{filter:'none'}],{duration,delay});
    followEnemyReaction(tint,anchor,piece,false,gleam);
    return animateBoard(gleam,[{opacity:0,backgroundPosition:'100% 0'},{opacity:.9,offset:.22},
      {opacity:.8,offset:.55},{opacity:0,backgroundPosition:'0% 0'}],{duration,delay},()=>gleam.remove());
  }

  function stealthMist(piece,box,duration,delay,anchor) {
    const fade=animateBoard(piece,[{opacity:1,filter:'none'},
      {opacity:.54,filter:'brightness(.08) grayscale(1) blur(1.6px)',offset:.2},
      {opacity:.42,filter:'brightness(.14) grayscale(1) blur(2.4px)',offset:.49},
      {opacity:1,filter:'none'}],{duration,delay,easing:'ease-out'});
    followEnemyReaction(fade,anchor,piece);
    const {left,top,width,height}=box;
    const mist=document.createElement('span');
    mist.className='motion-stealth-mist';
    Object.assign(mist.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    const remove=attachBattlefieldEffect(mist,anchor,boardPosition(anchor)?.box);
    return animateBoard(mist,[{opacity:0,transform:'scale(.75)'},
      {opacity:.92,transform:'scale(1.02)',offset:.23},{opacity:.62,transform:'scale(1.12)',offset:.6},
      {opacity:0,transform:'scale(1.2)'}],{duration,delay,easing:'ease-out'},remove);
  }

  function powerChargeFrames(index) {
    if (index===0) return [
      {scale:'.68 .48',opacity:0,transformOrigin:'50% 100%'},
      {scale:'.89 .78',opacity:.65,transformOrigin:'50% 100%',offset:.34},
      {scale:'1.12 1.15',opacity:1,transformOrigin:'50% 100%',offset:.59},
      {scale:'1.18 1.29',opacity:0,transformOrigin:'50% 100%'}
    ];
    if (index===1) return [
      {scale:'.7',opacity:0},{scale:'.94',opacity:1,offset:.44},{scale:'1.68',opacity:0}
    ];
    if (index===2) return [
      {scale:'.68',opacity:0},{scale:'.68',opacity:0,offset:.46},
      {scale:'1.02',opacity:1,offset:.6},{scale:'1.9',opacity:0}
    ];
    const side=index%2?1:-1;
    return [
      {translate:`${side*15}% 29%`,scale:'1 .40',opacity:0},
      {translate:`${side*4}% 5%`,scale:'1 .73',opacity:.76,offset:.38},
      {translate:`${side*10}% -34%`,scale:'1 1.12',opacity:1,offset:.65},
      {translate:`${side*19}% -66%`,scale:'1 .72',opacity:0}
    ];
  }

  // Paint effects on the board piece, leaving its position and hit target intact.
  function tokenReaction(anchor,name,delay,duration,piece=reactionPiece(anchor),easing) {
    if (!piece) return;
    const face=piece.querySelector('.enemy-face,.board-location > button')??piece;
    const position=boardPosition(anchor);
    const box=(['keen','blind','ward','curse','mark'].includes(name)&&position?.face?.width?position.face:position?.box)??face.getBoundingClientRect();
    const timing={duration,delay,easing:easing??'ease-out'};
    if (name==='stealth') return stealthMist(piece,box,duration,delay,anchor);
    if (name==='tough') return glint(anchor,piece,duration,delay);
    if (name==='block') glint(anchor,piece,duration,delay,true);
    if (name==='strength'||name==='weak') {
      const stronger=name==='strength';
      const animation=animateBoard(piece,[{scale:'1'},{scale:stronger?'1.23 1.10':'.76 1',offset:.24},
        {scale:stronger?'1.12 1.04':'.88 1',offset:.7},{scale:'1'}],timing);
      followEnemyReaction(animation,anchor,piece);
      followEnemyReaction(shakeDuringCombat(piece,{amount:1,duration,delay},stronger?4:2.7),anchor,piece);
      return animation;
    }
    if (name==='move') {
      const animation=animateBoard(piece,[{translate:'0 0',rotate:'0deg'},{translate:'0 -12px',rotate:'-4deg',offset:.25},
        {translate:'0 -10px',rotate:'3deg',offset:.47},{translate:'0 -5px',rotate:'-2deg',offset:.70},
        {translate:'0 0',rotate:'0deg'}],{...timing,composite:'add'});
      followEnemyReaction(animation,anchor,piece);
      return animation;
    }
    const tint={
      power:'brightness(1.24) drop-shadow(0 0 6px #fff2ad) drop-shadow(0 0 14px #ff9d22)',
      keen:'brightness(1.22) sepia(.23) drop-shadow(0 0 5px #ffe697) drop-shadow(0 0 13px #efa824)',
      focus:'brightness(1.22) drop-shadow(0 0 9px #ff433f) drop-shadow(0 0 4px #ff542e)',
      mana:'brightness(1.16) drop-shadow(0 0 9px #599bff) drop-shadow(0 0 4px #1574ff)',
      poison:'grayscale(.92) sepia(1) saturate(3.9) hue-rotate(68deg) brightness(.77) contrast(1.23)',
      bleed:'grayscale(1) contrast(1.12)',
      blind:'grayscale(.82) sepia(.64) saturate(2.8) hue-rotate(229deg) brightness(.85) drop-shadow(0 0 9px #a653e2)',
      curse:'grayscale(.75) sepia(.65) saturate(2.8) hue-rotate(229deg) brightness(.73) drop-shadow(0 0 10px #ad60e0)',
      heal:'brightness(1.20) drop-shadow(0 0 8px #47ee94) drop-shadow(0 0 3px #b0fccc)',
      ward:'brightness(1.12) drop-shadow(0 0 8px #ff66cd)'
    }[name];
    const aura=tint?animateBoard(face,name==='power'?
      [{filter:'none'},{filter:'brightness(1.05) drop-shadow(0 0 3px #efaa30)',offset:.3},
        {filter:tint,offset:.58},{filter:'none'}]:
      [{filter:'none'},{filter:tint,offset:.24},{filter:tint,offset:.60},{filter:'none'}],timing):null;
    if (aura) followEnemyReaction(aura,anchor,piece,true);
    const shapes={power:11,focus:7,mana:5,heal:6,block:1,poison:8,bleed:5,vulnerable:2,blind:2,keen:2,curse:9,ward:2,mark:1};
    if (!shapes[name]) return aura;
    const effect=document.createElement('span');
    effect.className=`motion-token-effect motion-token-${name}`;
    if (easing) effect.classList.add('motion-finisher-focus');
    const {left,top,width,height}=box;
    Object.assign(effect.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    for (let index=0;index<shapes[name];index++) {
      const shape=document.createElement('i');
      shape.style.setProperty('--shape',index);
      effect.append(shape);
    }
    const remove=attachBattlefieldEffect(effect,anchor,position?.box);
    const animation=animateBoard(effect,[{opacity:0},{opacity:1,offset:.20},{opacity:.90,offset:.69},{opacity:0}],
      timing,remove);
    for (const [index,shape] of [...effect.children].entries()) {
      const offset=index*duration/(shapes[name]*5);
      const frames=name==='power'?powerChargeFrames(index):{
        focus:index===0?
          [{scale:'.48',opacity:0},{scale:'1',opacity:1,offset:.63},{scale:'1.40',opacity:0}]:
          [{scale:'1.38',opacity:0},{scale:'1.22',opacity:1,offset:.26},{scale:'.22',opacity:0}],
        mana:index<2?
          [{scale:'.69',translate:'0 20%',rotate:'-55deg',opacity:0},
            {scale:'1.06',rotate:'38deg',opacity:1,offset:.48},
            {scale:'.79',translate:'0 -32%',rotate:'140deg',opacity:0}]:
          [{transform:'rotate(-60deg) scale(.85)',translate:'0 12%',opacity:0},
            {opacity:1,offset:.3},{transform:'rotate(134deg) scale(.84)',translate:'0 -34%',opacity:0}],
        heal:index===0?
          [{scale:'.64',opacity:0},{opacity:.92,offset:.28},{scale:'1.24',opacity:0}]:
          [{scale:'.46',translate:'0 16px',opacity:0},{scale:'1',opacity:1,offset:.30},
            {scale:'.68',translate:'0 -36px',opacity:0}],
        block:[{scale:'.78',opacity:0},{scale:'1',opacity:1,offset:.25},{scale:'1.09',opacity:0}],
        poison:index<2?
          [{rotate:'-78deg',scale:'.68',opacity:0},{opacity:.75,offset:.36},{rotate:'86deg',scale:'1.10',opacity:0}]:
          [{translate:'0 14px',scale:'.30',opacity:0},{translate:'0 0',scale:'.86',opacity:1,offset:.35},
            {translate:`${index%2?9:-9}px -24px`,scale:'1.18',opacity:0}],
        bleed:[{translate:'0 -15%',opacity:0},{opacity:1,offset:.18},{translate:'0 clamp(18px,4vw,60px)',opacity:.3}],
        vulnerable:[{translate:'0 0',rotate:'0deg'},{translate:index?'11px 12px':'-11px 7px',rotate:index?'24deg':'-24deg'}],
        blind:index===0?
          [{opacity:0,scale:'.72 .34'},{opacity:1,scale:'1 1',offset:.24},
            {opacity:1,scale:'1 .88',offset:.55},{opacity:0,scale:'1 .24'}]:
          [{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,offset:.37},
            {opacity:1,clipPath:'inset(0)',offset:.59},{opacity:0,clipPath:'inset(0)'}],
        keen:index===0?
          [{scale:'.68',rotate:'-42deg',opacity:0},{scale:'1.03',rotate:'28deg',opacity:1,offset:.35},
            {scale:'1',rotate:'28deg',opacity:1,offset:.64},{scale:'1.12',rotate:'28deg',opacity:0}]:
          [{transform:'translate(-5px, 16px) scale(.35)',opacity:0},
            {transform:'translate(5px, -10px) scale(1)',opacity:1,offset:.42},
            {transform:'translate(15px, -30px) scale(.35)',opacity:0}],
        curse:index===0?
          [{scale:'.55',translate:'-50% 15%',opacity:0},
            {scale:'.95',translate:'-50% 0',opacity:1,offset:.4},
            {scale:'1.05',translate:'-50% -5%',opacity:.95,offset:.68},
            {scale:'1.16',translate:'-50% -22%',opacity:0}]:
          [{scale:'1.25 1.1',translate:`${index%2?'-27%':'27%'} 18%`,opacity:0},
            {scale:'.87 1.08',translate:'0 0',opacity:1,offset:.45},
            {scale:'1.08 1.3',translate:`${index%2?'-16%':'16%'} -18%`,opacity:0}],
        ward:index===0?
          [{scale:'.65',opacity:0},{scale:'1.02',opacity:1,offset:.3},
            {scale:'1',opacity:1,offset:.68},{scale:'1.09',opacity:0}]:
          [{scale:'.72',opacity:0},{opacity:.86,offset:.32},{scale:'1.32',opacity:0}],
        mark:[{scale:'1.45',opacity:0},{scale:'.94',opacity:1,offset:.23},
          {scale:'1',opacity:1,offset:.42},{scale:'1',opacity:1,offset:.73},{scale:'.96',opacity:0}]
      }[name];
      animateBoard(shape,frames,{duration:duration-offset,delay:delay+offset,fill:'backwards',
        easing:name==='power'?'linear':'ease-out'});
    }
    return animation;
  }

  function motionBadge(anchor,icon,count,delay,action) {
    const position=boardPosition(anchor);
    const box=position?.face?.width?position.face:position?.box;
    if (!box) return;
    const size=Math.max(27,Math.min(100,box.width*.76,box.height*.52));
    const badge=document.createElement('span');
    badge.className='motion-token-badge';
    badge.setAttribute('aria-hidden','true');
    if (action) {
      badge.classList.add('motion-action-badge');
      badge.dataset.action=action;
    }
    badge.append(icon);
    if (count) {
      const number=document.createElement('b');
      number.textContent=count;
      badge.append(number);
    }
    const center=box.left+box.width/2;
    const group=badgeGroups.get(anchor)??[];
    group.push({badge,start:delay,center,size});
    badgeGroups.set(anchor,group);
    Object.assign(badge.style,{width:size+'px',height:size+'px',
      top:Math.max(size+16,box.top-(anchor.startsWith('hero:')?8:5))+'px'});
    const remove=attachBattlefieldEffect(badge,anchor,position?.box,{badge:true});
    animateBoard(badge,[{opacity:0,transform:'translateY(8px) scale(.73)'},
      {opacity:1,transform:'translateY(0) scale(1)',offset:.22},
      {opacity:1,transform:'translateY(-3px) scale(1)',offset:.65},
      {opacity:0,transform:'translateY(-11px) scale(.92)'}],
      {duration:tokenMotionDuration,delay,fill:'both',easing:'ease-out'},remove);
  }

  function centerMotionBadges() {
    for (const group of badgeGroups.values()) {
      const endOf=entry=>entry.start+tokenMotionDuration;
      const boundaries=[...new Set(group.flatMap(entry=>[entry.start,endOf(entry)]))].sort((a,b)=>a-b);
      const frames=new Map(group.map(entry=>[entry,[]]));
      for (const at of boundaries) {
        const visible=group.filter(entry=>entry.start<=at&&endOf(entry)>at);
        if (!visible.length) continue;
        const size=Math.max(...visible.map(entry=>entry.size));
        const step=Math.min(size+8,(innerWidth-16-size)/Math.max(1,visible.length-1));
        const half=(size+step*(visible.length-1))/2;
        const center=Math.max(half+8,Math.min(innerWidth-half-8,visible[0].center));
        visible.forEach((entry,index)=>{
          const keyframes=frames.get(entry);
          const left=center+(index-(visible.length-1)/2)*step+'px';
          const offset=(at-entry.start)/tokenMotionDuration;
          const previous=keyframes.at(-1);
          if (previous?.left===left) return;
          if (previous) keyframes.push({left:previous.left,offset});
          keyframes.push({left,offset});
        });
      }
      for (const [entry,keyframes] of frames) {
        if (!keyframes.length) continue;
        entry.badge.style.left=keyframes[0].left;
        if (keyframes.length===1) continue;
        keyframes.push({left:keyframes.at(-1).left,offset:1});
        animateBoard(entry.badge,keyframes,{duration:tokenMotionDuration,delay:entry.start,fill:'both'});
      }
    }
  }

  function tokenGainBadge(anchor,token,delay) {
    if (!token.image) return;
    const icon=document.createElement('img');
    icon.src=path(token.image);
    icon.alt='';
    const amount=token.after[token.name]-token.before[token.name];
    motionBadge(anchor,icon,amount>1?'+'+amount:null,delay);
  }

  function showCardAction(event,delay) {
    const action=cardAction(event);
    if (!action?.count) return;
    const icon=document.createElement('span');
    icon.textContent={draw:'&',discard:'^',loss:'*',topdeck:'↑'}[action.name];
    motionBadge('hero:'+action.seat,icon,action.count,delay,action.name);
  }

  function damageImpact(anchor,piece,{amount,duration,delay,statuses,attack,box,easing}) {
    followEnemyReaction(shakeDuringCombat(piece,{amount,duration,delay,easing},5),anchor,piece);
    if (attack&&anchor.startsWith('target:')) {
      if (box) {
        const flash=document.createElement('span');
        flash.className='motion-enemy-hit';
        if (easing) flash.classList.add('motion-finisher-focus');
        Object.assign(flash.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
        if (anchor==='target:location') flash.classList.add('motion-location-hit');
        const remove=attachBattlefieldEffect(flash,anchor,boardPosition(anchor)?.box);
        animateBoard(flash,[{opacity:0},{opacity:1,offset:.14},{opacity:.48,offset:.40},{opacity:0}],
          {duration:Math.min(easing?620:250,duration),delay,fill:'both',easing:easing??'ease-out'},remove);
      }
    }
    // Give simultaneous status effects distinct beats within the same damage animation.
    statuses.forEach((status,index)=>tokenReaction(anchor,status,delay+index*damageTokenStagger,
      easing?duration:tokenMotionDuration,piece,easing));
  }

  function paintCardProjectile(source,destination,delay,duration,attackValue,appearance,launch) {
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    const travel=Math.hypot(destination[0]-source[0],destination[1]-source[1]);
    const baseScale=Math.min(1.35,Math.max(.32,travel/600));
    const options={...appearance,
      from:{x:launch[0],y:launch[1]},to:{x:destination[0],y:destination[1]},elapsedMs:0,
      scale:baseScale*impactMultiplier(attackValue,enhanced?.15:.025),height:325*baseScale};
    if (!drawCardAttack(ctx,options)) return;
    // Expand the off-board drawing surface without changing viewport-space launch/contact points.
    const padding=Math.ceil(Math.max(154*options.scale+14,.8*Math.hypot(options.targetWidth,options.targetHeight)+24));
    canvas.className='motion-card-attack';
    Object.assign(canvas.style,{inset:`-${padding}px`,width:`calc(100% + ${padding*2}px)`,
      height:`calc(100% + ${padding*2}px)`});
    canvas.dataset.cardAttack=appearance.cardHero.toLowerCase();
    canvas.hidden=true;
    layer.append(canvas);
    let nextFrame;
    const offset=motionTime(delay), flight=motionTime(duration);
    const animation=animateBoard(canvas,[{},{}],{delay,duration},()=>{
      clearTimeout(start);
      cancelAnimationFrame(nextFrame);
      canvas.remove();
    });
    function paint() {
      if (!canvas.isConnected||animation.playState==='finished'||animation.playState==='idle') return;
      nextFrame=requestAnimationFrame(paint);
      const elapsed=(animation.currentTime??0)-offset;
      if (elapsed<=0) return;
      const ratio=Math.min(2,devicePixelRatio||1);
      const cssWidth=innerWidth+padding*2, cssHeight=innerHeight+padding*2;
      const width=Math.round(cssWidth*ratio), height=Math.round(cssHeight*ratio);
      if (canvas.width!==width||canvas.height!==height) {
        canvas.width=width;
        canvas.height=height;
      }
      canvas.hidden=false;
      ctx.setTransform(ratio,0,0,ratio,padding*ratio,padding*ratio);
      ctx.clearRect(-padding,-padding,cssWidth,cssHeight);
      drawCardAttack(ctx,{...options,elapsedMs:elapsed/flight*SWORD_FLIGHT_MS});
    }
    const start=setTimeout(()=>{nextFrame=requestAnimationFrame(paint);}, Math.max(0,now+offset-performance.now()));
    return true;
  }

  function animateAttackPose(tray,{height,dir,value:attackValue},delay,stretch) {
    const approach=Math.min(delay,POSE_LEAD_MS*stretch);
    const total=attackValue<10?438:453;
    const first=POSE_LEAD_MS-approach/stretch;
    const keyframes=Array.from({length:25},(_,index)=>{
      const [x,y,radians]=attackPose(first+(total-first)*index/24,attackValue,height,dir);
      return {translate:`${x}px ${y}px`,rotate:`${radians}rad`,transformOrigin:'bottom center'};
    });
    animateBoard(tray,keyframes,{delay:delay-approach,duration:(total-first)*stretch,composite:'add'});
  }

  function attackProjectile(source,destination,breath,delay,duration,attackValue=1,pace,miss=false,appearance,launch=source) {
    if (miss) {
      const [dx,dy]=destination.map((value,index)=>value-source[index]);
      const angle=Math.atan2(dy,dx)+(Math.random()<.5?-1:1)*(30+Math.random()*30)*Math.PI/180;
      const distance=Math.max(56,Math.hypot(dx,dy));
      destination=[source[0]+Math.cos(angle)*distance,source[1]+Math.sin(angle)*distance];
    }
    if (appearance&&paintCardProjectile(source,destination,delay,duration,attackValue,appearance,launch)) return;
    const projectile=document.createElement('span');
    projectile.className=breath?'motion-dragon-breath':'motion-sword';
    if (pace) projectile.classList.add('motion-finisher-focus');
    if (miss) projectile.classList.add('motion-sword-miss');
    const remove=attachToBoard(projectile,null,null,{clipped:!pace});
    const [dx,dy]=destination.map((value,index)=>value-source[index]);
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    if (breath) {
      const width=Math.hypot(dx,dy);
      projectile.style.width=`${width}px`;
      const spread=attackValue>=heavyHitThreshold?intensity:1;
      projectile.style.setProperty('--breath-width',`${Math.max(34,Math.min(width*.25,104))*spread}px`);
      const position=`${translate(source)} translateY(-50%) rotate(${angle}deg)`;
      animateBoard(projectile,[{transform:`${position} scaleX(.015)`,opacity:0},
        {opacity:1,offset:.20},{transform:`${position} scaleX(1)`,opacity:1,offset:.66},
        {transform:`${position} scaleX(1)`,opacity:0}],{duration,delay,easing:'ease-out'},remove);
    } else {
      projectile.style.setProperty('--sword-scale',impactMultiplier(attackValue,enhanced?.15:.025));
      const arc=[source[0]+dx*.52,source[1]+dy*.52-(miss?0:Math.min(44,Math.hypot(dx,dy)*.14))];
      animateBoard(projectile,[frame(source,`rotate(${angle-105}deg) scale(.66)`,0,0),
        frame(source,`rotate(${angle-35}deg)`,1,.12),
        frame(arc,`rotate(${angle+165}deg)`,1,.52),
        frame(destination,`rotate(${angle+285}deg) scale(1.12)`,1,.84),
        frame(destination,`rotate(${angle+320}deg) scale(.64)`,0,1)],
        {duration,delay,easing:pace?.easing??'ease-in-out'},remove);
    }
  }

  function energyRise(point,width,delay,{meter=false}={}) {
    const count=meter?3:5;
    const height=meter?28:Math.max(34,Math.min(76,width*.44));
    for (let index=0;index<count;index++) {
      const wisp=document.createElement('span');
      wisp.className=`motion-energy-wisp ${meter?'energy-meter-wisp':'energy-card-wisp'}`;
      const spread=(index-(count-1)/2)*(meter?6:Math.min(16,width*.14));
      Object.assign(wisp.style,{left:point[0]+spread+'px',top:point[1]+'px'});
      layer.append(wisp);
      animateBoard(wisp,[{opacity:0,transform:'translate(-50%,0) scale(.40)'},
        {opacity:.94,offset:.28},{opacity:0,transform:`translate(calc(-50% + ${spread*.65}px),-${height}px) scale(.77)`}],
        {duration:meter?190:320,delay:delay+index*18,fill:'both',easing:'ease-out'},()=>wisp.remove());
    }
  }

  function triggerCard(anchor,item,original,at) {
    const duration=triggerDuration/motionScale;
    const slot=CSS.escape(anchor);
    const restingGlow=original.element.querySelector('img.card-glow-ready')?triggerGlow:triggerGlowOff;
    const sprite=document.createElement('div');
    sprite.className='motion-trigger-card';
    const art=document.createElement('img');
    art.src=path(item.image);
    art.alt='';
    sprite.append(art);
    layer.append(sprite);
    const animation=animateBoard(art,[
      {scale:1,filter:restingGlow},
      {scale:hoverGrowth/100,filter:triggerGlow,offset:.5},
      {scale:1,filter:restingGlow}
    ],{duration,delay:at,easing:'ease-in-out'});
    sprite.style.visibility='hidden';
    let covered,frame;
    function align() {
      if (animation.playState!=='running'&&!animation.pending) return;
      frame=requestAnimationFrame(align);
      if ((animation.currentTime??0)<motionTime(at)) return;
      const lifted=layer.querySelector(`[data-trigger-slot="${slot}"]`);
      const held=heldStrips?.querySelector(`img[data-held-slot="${slot}"]`);
      const current=document.querySelector(`#app [data-motion-slot="${slot}"] img:not(.hover-card-slot)`);
      const visible=node=>node?.isConnected&&(node===covered||getComputedStyle(node).visibility==='visible');
      const flight=visible(lifted)&&Number(getComputedStyle(lifted).opacity)>0&&lifted.querySelector('img');
      const source=[flight,held,current].find(visible);
      const box=source?.getBoundingClientRect()??original?.box;
      if (!box?.width||!box.height) return;
      const rotation=flight&&source===flight?getComputedStyle(lifted).transform:'none';
      const matrix=rotation==='none'?new DOMMatrix():new DOMMatrix(rotation);
      const angle=source?parseFloat(getComputedStyle(source).rotate)||Math.atan2(matrix.b,matrix.a)*180/Math.PI:
        original?.resourceCard?.angle??0;
      const radians=angle*Math.PI/180;
      const [cos,sin]=[Math.abs(Math.cos(radians)),Math.abs(Math.sin(radians))];
      const width=source?.offsetWidth??original?.resourceCard?.width??box.width;
      const height=source?.offsetHeight??original?.resourceCard?.height??box.height;
      const scale=Math.min(box.width/(width*cos+height*sin),box.height/(width*sin+height*cos));
      Object.assign(sprite.style,{visibility:'visible',left:box.left+box.width/2+'px',top:box.top+box.height/2+'px',
        width:width*scale+'px',height:height*scale+'px',rotate:angle+'deg'});
      if (source!==covered) {
        covered?.classList.remove('motion-trigger-source');
        covered=source;
        covered?.classList.add('motion-trigger-source');
      }
    }
    frame=requestAnimationFrame(align);
    const finish=()=>{
      cancelAnimationFrame(frame);
      covered?.classList.remove('motion-trigger-source');
      sprite.remove();
    };
    animation.finished.then(finish,finish);
    return duration;
  }

  function stackResource(from,source,destination,art,{delay,shownAt,flip=0,turn=0,pause=0,turnAt=delay,kind}) {
    const {width,height,angle}=source.resourceCard;
    const [x,y]=source.point;
    const [endX,endY]=destination?.point??source.point;
    const finalAngle=turn?90:angle;
    const endWidth=destination?.resourceCard?.width??width;
    const endAngle=turn?90:destination?.resourceCard?.angle??angle;
    const slideAt=delay+flip+turn+pause;
    const turnEnd=turnAt+flip+turn;
    const slide=kind==='in-play'?inPlaySlideDuration:resourceSlideDuration;
    const duration=slideAt+slide-shownAt;
    const offset=time=>(time-shownAt)/duration;
    const pose=rotation=>`translate(-50%,-50%) rotate(${rotation}deg)`;
    const endPose=`translate(calc(-50% + ${endX-x}px),calc(-50% + ${endY-y}px)) rotate(${endAngle}deg) scale(${endWidth/width})`;
    const lifted=document.createElement('div');
    lifted.className=`motion-resource-card motion-${kind}-card`;
    lifted.dataset.triggerSlot=from;
    Object.assign(lifted.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
    const face=document.createElement('img');
    face.src=path(art.image);
    face.alt='';
    lifted.append(face);
    if (flip) {
      const old=face.cloneNode(false);
      old.src=path(art.previousImage);
      lifted.append(old);
      const half=flip/2;
      animateBoard(old,[{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],
        {duration:half,delay,fill:'both',easing:'ease-in'},()=>old.remove());
      animateBoard(face,[{transform:'rotateY(-90deg)'},{transform:'rotateY(0deg)'}],
        {duration:half,delay:delay+half,fill:'backwards',easing:'ease-out'});
    }
    const original=destination?.element?.querySelector('img');
    // The ending board keeps its original layout, so hold the rotated card over it.
    const keepTurned=combatEnding&&turn&&original&&destination.element===source.element;
    const endOpacity=kind==='energy'&&!destination?0:original&&kind==='in-play'?Number(getComputedStyle(original).opacity):1;
    original?.classList.add('motion-resource-covered');
    const strip=!keepTurned&&kind==='in-play'&&destination?.element?.closest('.resource-cards');
    let flight=lifted;
    if (strip) {
      const clip=strip.getBoundingClientRect();
      const previous=destination.element.previousElementSibling;
      const cover=previous?.matches('.spent-stack')?previous.getBoundingClientRect().right:clip.left;
      const left=Math.min(clip.right,Math.max(0,clip.left,cover));
      const right=Math.max(0,innerWidth-clip.right);
      const landingMask=`inset(${Math.max(0,clip.top)}px ${right}px ${Math.max(0,innerHeight-clip.bottom)}px ${left}px)`;
      flight=document.createElement('div');
      flight.className='motion-stack-flight';
      flight.append(lifted);
      animateBoard(flight,[{clipPath:'inset(0px)'},{clipPath:landingMask}],
        {duration:slide,delay:slideAt,fill:'both',easing:'ease-in-out'});
    }
    const removeFlight=()=>{
      flight.remove();
      original?.classList.remove('motion-resource-covered');
    };
    if (keepTurned) combatOutroCards.add(removeFlight);
    layer.append(flight);
    animateBoard(lifted,[{transform:pose(angle),opacity:1},
      ...(turn?[{transform:pose(angle),opacity:1,offset:offset(turnAt+flip),easing:'ease-in-out'}]:[]),
      ...(turn&&turnEnd<slideAt?[{transform:pose(finalAngle),opacity:1,offset:offset(turnEnd)}]:[]),
      {transform:pose(finalAngle),opacity:1,offset:offset(slideAt),easing:'ease-in-out'},
      {transform:endPose,opacity:endOpacity}],{duration,delay:shownAt,fill:keepTurned?'both':'forwards'},
      keepTurned?undefined:removeFlight);
    const held=heldStrips?.querySelector(`[data-held-slot="${CSS.escape(from)}"]`);
    if (held) animateBoard(held,[{opacity:0},{opacity:0}],{duration:1,delay:shownAt},()=>held.remove());
    if (turn||kind==='in-play') onResourceSlide?.(slideAt,slide,from);
    return lifted;
  }

  function energyGain(from,source,target,destination,art,delay,shownAt) {
    const format=source?.resourceCard??destination?.resourceCard;
    const canMove=Boolean(format&&source?.element&&art.image);
    const flip=art.previousImage?heroicFlipMs:0;
    const turning=canMove&&format.angle!==90&&(art.activated||destination?.resourceCard?.angle===90);
    const turn=turning?resourceTurnDuration:0;
    const glow=400;
    const glowAt=delay+flip+turn;
    if (art.previousImage) scheduleSound('energy',glowAt);
    const slideAt=glowAt+glow;
    const lifted=canMove?stackResource(from,{...source,resourceCard:format},destination,art,
      {delay,shownAt,flip,turn,pause:glow,kind:'energy'}):null;
    const card=lifted??source?.element?.querySelector('img')??source?.anchor?.querySelector('.hero-mat');
    if (card?.isConnected) {
      animateBoard(card,[{filter:'none'},{filter:'brightness(1.25) drop-shadow(0 0 9px #57ec8e)',offset:.22},
        {filter:'brightness(1.14) drop-shadow(0 0 13px #71ffb6)',offset:.52},{filter:'none'}],
        {duration:glow,delay:glowAt,easing:'ease-in-out'});
    }
    if (source) {
      const [x,y]=source.point;
      const top=y-(format?((turning||format.angle===90)?format.width:format.height):source.box.height)/2;
      energyRise([x,top+4],format?(turning||format.angle===90?format.height:format.width):source.box.width,glowAt);
    }
    const meter=target.anchor;
    if (meter?.matches('.energy-count,.party-energy-count')) {
      energyRise([target.point[0],target.box.top],target.box.width,glowAt,{meter:true});
      pulseTracker(meter,glowAt,'#59f3a9','#306b4b',205);
    }
    return {updateAt:glowAt+50,endAt:slideAt+(canMove?resourceSlideDuration:0)};
  }

  function pulseTracker(meter,delay,glow,tint,duration) {
    const rest={boxShadow:'none',backgroundColor:getComputedStyle(meter).backgroundColor,filter:'none'};
    animateBoard(meter,[rest,
      {boxShadow:`0 0 13px ${glow},inset 0 0 12px ${glow}`,backgroundColor:tint,filter:'brightness(1.35)',offset:.26},
      rest],{duration,delay,easing:'ease-out'});
  }

  function scheduleBoardMove(anchor,x,destination) {
    if (!boardBounds?.width||!Number.isFinite(x)||Math.abs(x*boardBounds.width/100)<1) return;
    const dx=x*boardBounds.width/100;
    const position=boardPosition(anchor);
    if (destination||position) boardPositions.set(anchor,destination??shiftPosition(position,dx));
    const moves=boardMoves.get(anchor)??[];
    moves.push({dx,at:delay});
    boardMoves.set(anchor,moves);
    if (board?.querySelector(`[data-event-anchor="${CSS.escape(anchor)}"]`)) {
      boardMovement.add({anchor,x,start:timelineStart+motionTime(delay),duration:motionTime(moveDuration)});
    }
    endsAt=Math.max(endsAt,delay+moveDuration);
  }

  function relocate(anchor) {
    const start=boardPosition(anchor), end=after.get(anchor);
    if (start&&end&&boardBounds?.width) scheduleBoardMove(anchor,(end.box.left-start.box.left)*100/boardBounds.width,end);
  }

  // A sprite already placed at its event's coordinates starts offset by earlier moves.
  function followBoardMoves(element,anchor,beforeTime) {
    for (const {dx,at} of boardMoves.get(anchor)??[]) {
      if (at>=beforeTime) break;
      animateBoard(element,[{translate:`${-dx}px 0`},{translate:'0 0'}],
        {delay:at,duration:moveDuration,fill:'backwards',easing:'ease-out',composite:'add'});
    }
  }

  function highlightPile(id,start,end,curse=false) {
    id=pileID(id);
    const key='pile:'+id;
    const position=after.get(key)??before.get(key);
    if (!position) return;
    const group=curse?key+':curse':key;
    if (!pileHighlights.has(group)) pileHighlights.set(group,{...position,id,curse,intervals:[]});
    pileHighlights.get(group).intervals.push([start,end]);
    if (serialEnemy) endsAt=Math.max(endsAt,end);
  }

  function paintPileHighlights() {
    for (const {id,curse,anchor,box,intervals} of pileHighlights.values()) {
      const windows=[];
      for (const interval of intervals.sort((a,b)=>a[0]-b[0])) {
        const previous=windows.at(-1);
        if (previous&&interval[0]<=previous[1]) previous[1]=Math.max(previous[1],interval[1]);
        else windows.push(interval);
      }
      for (const [start,end] of windows) {
        const pulse=document.createElement('div');
        pulse.className='motion-pile-highlight'+(curse?' motion-pile-curse':'');
        pulse.dataset.motionPile=id;
        const {left,top,width,height}=box;
        Object.assign(pulse.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',
          borderRadius:getComputedStyle(anchor).borderRadius});
        const remove=id==='intention-deck'?attachToBoard(pulse):()=>{
          livePileHighlights.delete(pulse);
          pulse.remove();
        };
        if (id!=='intention-deck') {
          layer.append(pulse);
          livePileHighlights.set(pulse,id);
        }
        const duration=end-start;
        const fadeIn=Math.min(85,duration/3);
        const animation=animateMotion(pulse,[{opacity:0},{opacity:1,offset:fadeIn/duration},
          {opacity:1,offset:1-Math.min(185,duration/2)/duration},{opacity:0}],{duration,delay:start,fill:'both'});
        animation.finished.then(remove,remove);
      }
    }
    if (!pileMotionFrame&&livePileHighlights.size) followPileMotion();
  }

  function finishEnemyFocus() {
    if (!enemyFocus) return;
    const {element,remove,start,length}=enemyFocus;
    delay=Math.max(delay,endsAt,start+length)+70;
    const duration=delay-start;
    const fade=70/duration;
    const animation=animateMotion(element,[{opacity:0},{opacity:1,offset:fade},{opacity:1,offset:1-fade},{opacity:0}],
      {duration,delay:start,fill:'both'});
    animation.finished.then(remove,remove);
    endsAt=Math.max(endsAt,delay);
    enemyFocus=null;
  }

  function animate(item,frames,length,wait,kind,width,onEnd,height,fill=kind==='cleanup-card'?'forwards':'both',scene=layer) {
    const sprite=document.createElement('img');
    sprite.alt='';
    sprite.className='motion-sprite '+kind;
    sprite.src=path(item.image);
    if (width) sprite.style.width=width+'px';
    if (height) sprite.style.height=height+'px';
    endsAt=Math.max(endsAt,wait+length);
    const remove=kind==='board-intention'?attachToBoard(sprite):()=>{
      sprite.remove();
    };
    if (kind!=='board-intention') scene.append(sprite);
    const animation=animateMotion(sprite,frames,{duration:length,delay:wait,fill,easing:'ease-in-out'});
    const done=()=>{remove();onEnd?.();};
    animation.finished.then(done,done);
    return sprite;
  }

  function animatePileFlight(item,frames,route,{duration,delay,kind,width,finish,height,fill,scene}) {
    const sprite=animate(item,frames(route.origin,route.destination),duration,delay,kind,width,finish,height,fill,scene);
    trackPileFlight(sprite.getAnimations()[0],frames,route);
    return sprite;
  }

  function markHandCard(kind,origin,position,delay,duration) {
    const stamp=document.createElement('span');
    stamp.className=`motion-hand-mark motion-hand-${kind}`;
    const fullWidth=position?.box.width??Math.min(94,Math.max(42,innerWidth*.06));
    const fullHeight=position?.box.height??fullWidth*7/5;
    Object.assign(stamp.style,{left:origin[0]+'px',top:origin[1]+'px',width:fullWidth+'px',height:fullHeight+'px'});
    layer.append(stamp);
    animateBoard(stamp,[{opacity:0,scale:'.62'},{opacity:1,scale:'1.05',offset:.22},{opacity:1,offset:.75},
      {opacity:0,scale:'.96'}],{duration,delay,fill:'both',easing:'ease-out'},()=>stamp.remove());
  }

  function enemyEffectLabel(text,box,wait,duration) {
    const label=document.createElement('span');
    label.className='motion-enemy-effect';
    label.textContent=text;
    const [x,y]=[box.left+box.width/2,box.top+box.height];
    Object.assign(label.style,{left:`${x}px`,top:`${y}px`});
    const remove=attachToBoard(label);
    const fade=animateMotion(label,[{opacity:0},{opacity:1,offset:.24},{opacity:1,offset:.77},{opacity:0}],
      {duration,delay:wait,fill:'both'});
    fade.finished.then(remove,remove);
  }

  const healthValueSelector='.mat-hp,.tray-hp,.health span';
  const healthRollLength=(previous,hp)=>Math.min(300/motionScale,55*Math.sqrt(Math.max(0,Math.abs(previous-hp)-1)));
  function paintBattlefieldHealth(value,text,anchor,holdExhaustion=false) {
    paintMotionHealth(value,text,holdExhaustion);
    const hoverValue=anchor&&battlefieldHoverArt(anchor)?.querySelector(healthValueSelector);
    if (hoverValue) paintMotionHealth(hoverValue,text,holdExhaustion);
  }

  const healthRolls=new WeakMap();
  function rollHealth(value,{previous,hp,at,anchor,holdExhaustion=false},done) {
    const count=Math.abs(hp-previous);
    if (!count) {
      if (done) animateBoard(value,[{},{}],{duration:1,delay:at}).finished.then(done,()=>{});
      return;
    }
    const length=healthRollLength(previous,hp);
    const direction=Math.sign(hp-previous);
    const marker=animateBoard(value,[{},{}],{duration:Math.max(1,length),delay:at});
    let shown=0;
    const tick=()=>{
      if (marker.playState==='idle') return;
      const elapsed=(marker.currentTime??0)-motionTime(at);
      if (elapsed>=0) {
        if ((healthRolls.get(value)??-Infinity)>at) {
          marker.cancel();
          return;
        }
        healthRolls.set(value,at);
        const steps=length&&marker.playState!=='finished'?
          Math.min(count,1+Math.floor(elapsed/motionTime(length)*(count-1))):count;
        while (shown<steps) {
          const next=previous+direction*++shown;
          paintBattlefieldHealth(value,value.textContent.replace(/^-?\d+/,String(next)),anchor,holdExhaustion);
        }
      }
      if (shown===count) done?.();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function flipHeroTray(health,at,reveal) {
    const tray=health.closest('.hero-mat');
    const half=220;
    const edge=animateBoard(tray,[{transform:'perspective(600px) rotateY(0deg)'},{transform:'perspective(600px) rotateY(90deg)'}],
      {delay:at,duration:half,easing:'ease-in',fill:'forwards'});
    animateBoard(tray,[{transform:'perspective(600px) rotateY(-90deg)'},{transform:'perspective(600px) rotateY(0deg)'}],
      {delay:at+half,duration:half,easing:'ease-out'});
    edge.finished.then(()=>{
      paintMotionHealth(health,health.textContent);
      reveal?.();
      edge.cancel();
    },()=>{});
    return at+2*half;
  }

  function impactBadge(text,type,amount,x,top,duration,delay,{large=true,offset=0,anchor,pace,boosted=false}={}) {
    const label=document.createElement('span');
    label.className=`motion-hp${large?' motion-hp-impact':''}${type?' motion-hp-'+type:''}`;
    if (pace) label.classList.add('motion-finisher-focus');
    label.textContent=text;
    const size=impactMultiplier(amount,(type==='healed'||boosted)?.05:.025);
    label.style.setProperty('--hit-size',size);
    const remove=attachBattlefieldEffect(label,anchor,boardPosition(anchor)?.box,{badge:true});
    const maxWidth=(innerWidth-16)/1.17;
    if (boosted&&label.offsetWidth>maxWidth) {
      label.style.setProperty('--hit-size',size*maxWidth/label.offsetWidth);
    }
    const height=label.offsetHeight;
    const margin=large?Math.min(innerWidth/2,Math.max(65,label.offsetWidth*.59+8)):24;
    Object.assign(label.style,{left:Math.max(margin,Math.min(x,innerWidth-margin))+'px',
      top:Math.max(top,height*1.17+12)+offset+'px'});
    if (topPlayedAbility&&type==='healed') reserveHealingBadgeSpace();
    const frames=large?[
      {opacity:0,transform:'translateY(9px) scale(.72)'},
      {opacity:1,transform:'translateY(0) scale(1.17)',offset:.18},
      {opacity:1,transform:'translateY(-9px) scale(1)',offset:.67},
      {opacity:0,transform:'translateY(-26px) scale(.94)'}
    ]:[{opacity:0},{opacity:1,offset:.3},{opacity:0}];
    const animation=animateMotion(label,frames,{duration,delay,fill:'both',easing:pace?.easing??'ease-out'});
    animation.finished.then(remove,remove);
    return height;
  }

  const batch=events.slice(-140);
  const lastOverkill=new Map();
  for (const event of batch) {
    if (event.mode==='sword-attack') {
      for (const anchor of event.art[0]?.overkillTargets??[]) lastOverkill.set(anchor,event);
    } else if (event.mode==='hp'&&event.art[0]?.continuedAttack) lastOverkill.set(event.from,event);
  }
  // Let every strike in the sequence reach the enemy before its defeat animation.
  for (const death of batch.filter(event=>event.mode==='death'&&lastOverkill.has(event.from))) {
    batch.splice(batch.indexOf(death),1);
    batch.splice(batch.indexOf(lastOverkill.get(death.from))+1,0,death);
  }
  const attacks=new Map();
  for (const event of batch) {
    const group=event.art[0]?.group;
    if (event.mode!=='sword-attack'||!event.from?.startsWith('hero:')||group===undefined) continue;
    const attack=attacks.get(group)??{hits:0,damage:0,lastBadgeEnd:0};
    attack.hits++;
    attacks.set(group,attack);
  }
  const multiHit=event=>{
    const attack=attacks.get(event.art[0]?.group);
    return attack?.hits>1?attack:null;
  };
  const finalDeaths=combatWon?new Set(batch.filter(event=>event.mode==='death').map(event=>event.from)):new Set();
  const finalHit=batch.findLast(event=>event.mode==='hp'&&event.art[0]?.finisher&&finalDeaths.has(event.from));
  const finalGroup=finalHit?.art[0].group;
  const finishingModes=new Set(['check','sword-attack','dragon-breath','hp']);
  const finishingEvents=finalGroup===undefined?[]:batch
    .filter(event=>finishingModes.has(event.mode)&&event.art[0]?.group===finalGroup);
  if (!finishingEvents.length&&finalHit?.art[0].hit) {
    for (let i=batch.indexOf(finalHit)-1;i>=0;i--) {
      const event=batch[i];
      if (event.mode==='sword-attack'&&event.art[0]?.anchors?.includes(finalHit.from)) {
        finishingEvents.push(event);
        break;
      }
      if ((event.mode==='hp'&&event.from===finalHit.from)||event.mode==='turn-banner') break;
    }
  }
  if (finalHit&&!finishingEvents.includes(finalHit)) finishingEvents.push(finalHit);
  const finishingTargets=new Set(finishingEvents.filter(event=>event.mode==='hp'&&
    event.art[0].previous>0&&event.art[0].hp<=0&&finalDeaths.has(event.from)).map(event=>event.from));
  const finalSword=finishingEvents.find(event=>event.mode==='sword-attack'||event.mode==='dragon-breath');
  const finisherPaces=new Map();
  function paceFinisher(events) {
    const beats=events.filter(event=>event.mode!=='check');
    for (const [index,event] of beats.entries()) {
      finisherPaces.set(event,multiHit(event)?finishingPace(1,1):
        finishingPace(1-.75*index/beats.length,1-.75*(index+1)/beats.length));
    }
  }
  paceFinisher(finishingEvents);

  const exhaustionSources=new Map();
  for (const [index,event] of batch.entries()) {
    if (!isHeroExhaustion(event)) continue;
    const hit=event.art[0];
    const earlier=batch.slice(0,index);
    const attack=hit.hit&&earlier.findLast(candidate=>hit.impact?
      candidate.mode==='attack'&&candidate.from===hit.impact.id:
      (candidate.mode==='sword-attack'||candidate.mode==='dragon-breath')&&
      (hit.group!==undefined?candidate.art[0]?.group===hit.group:candidate.art[0]?.anchors?.includes(event.from)));
    const key=hit.group??(attack||event);
    const scene=exhaustionSources.get(key)??{attack,heroes:new Set(),last:index};
    scene.heroes.add(event.from);
    scene.last=index;
    exhaustionSources.set(key,scene);
  }
  const exhaustionStarts=new Map();
  const exhaustionEnds=new Set();
  for (const [key,scene] of exhaustionSources) {
    const {attack,heroes,last}=scene;
    const group=batch[last].art[0].group;
    const attackIndex=batch.indexOf(attack);
    const events=batch.slice(0,last+1).filter((event,index)=>{
      if (event===attack||event===key) return true;
      if (group===undefined) return attackIndex>=0&&index>attackIndex&&event.mode==='hp'&&heroes.has(event.from);
      return event.art[0]?.group===group&&finishingModes.has(event.mode)&&
        (event.mode!=='hp'||heroes.has(event.from));
    });
    paceFinisher(events);
    exhaustionStarts.set(events[0],{heroes,events});
    exhaustionEnds.add(batch[last]);
  }

  let finisherScene,exhaustionScene,finalFadeAt=0;
  function beginFinisher(subjects) {
    delay=Math.max(delay,endsAt);
    const veil=document.createElement('div');
    veil.className='motion-finisher-veil';
    layer.append(veil);
    const nodes=[veil],actors=new Map();
    for (const [anchor,previousHP] of subjects) {
      const position=boardPosition(anchor)??captureCombatAnchors([{from:anchor,art:[]}]).get(anchor);
      const actor=position?.anchor?.querySelector('.hero-mat')?.cloneNode(true);
      if (!actor) continue;
      const {left,top,width,height}=position.box;
      const stage=document.createElement('div');
      stage.className='battlefield combat-board-cell motion-finisher-actor motion-finisher-focus';
      stage.inert=true;
      stage.style.width=(board?.clientWidth??innerWidth)+'px';
      const piece=document.createElement('div');
      piece.className='board-piece board-hero';
      Object.assign(piece.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      piece.append(actor);
      stage.append(piece);
      layer.append(stage);
      nodes.push(stage);
      actors.set(anchor,piece);
      const value=actor.querySelector(healthValueSelector);
      if (value&&previousHP!==undefined) {
        paintMotionHealth(value,value.textContent.replace(/^-?\d+/,String(previousHP)));
      }
    }
    const start=delay;
    for (const node of nodes) animateBoard(node,[{opacity:0},{opacity:1}],{duration:165,delay,fill:'both'});
    delay+=165;
    return {start,nodes,actors};
  }

  function endFinisher(scene,at) {
    const duration=190;
    for (const node of scene.nodes) animateBoard(node,[{opacity:1},{opacity:0}],
      {duration,delay:at,fill:'forwards'},()=>node.remove());
    return at+duration;
  }
  const stackingAbilities=new Set(batch.filter(event=>event.mode==='ability-stack').map(event=>event.from));
  const activationTurns=new Map();
  const defeatedAnchors=new Set(batch.filter(event=>event.mode==='death').map(event=>event.from));
  const finalHP=new Map(batch.filter(event=>event.mode==='hp').map(event=>[event.from,event.art[0]]));
  const hitCounts=new Map();
  for (const event of batch) {
    if (event.mode==='hp'&&event.art[0]?.hit) hitCounts.set(event.from,(hitCounts.get(event.from)??0)+1);
  }
  const nextHitAt=new Map();
  const hpEndAt=new Map();
  function resolveThreatAtImpact(slot,delay) {
    if (!onThreatResolved) return;
    animateBoard(layer,[{},{}],{duration:1,delay}).finished.then(()=>onThreatResolved(slot),()=>{});
  }
  const cardPulseEnds=new Map();
  const landedPlaySlots=new Set();
  const flashed=new Set();
  const gainEnds=new Map();
  let energyBatch=null;
  const partyCues=batch.map(event=>event.partyMotion??(
    event.mode==='cleanup-hand'||event.mode==='cleanup-played'
      ?{phase:'cleanup',seat:Number(event.from.split(':')[1])}:null));
  const partySeats=new Map();
  for (const cue of partyCues) {
    if (!cue) continue;
    const seats=partySeats.get(cue.phase)??new Set();
    seats.add(cue.seat);
    partySeats.set(cue.phase,seats);
  }
  let partyPhase;
  let partySeat;

  // Give each hero a timeline within a shared step, then wait for the slowest one.
  function setPartyTiming(cue) {
    const phase=partySeats.get(cue?.phase)?.size>1?cue.phase:null;
    if (partyPhase?.name===phase&&partySeat===cue?.seat) return;
    if (partyPhase) {
      const finish=Math.max(delay,endsAt,energyBatch?.end??0,...gainEnds.values());
      partyPhase.ends.set(partySeat,finish);
      gainEnds.clear();
      energyBatch=null;
      if (partyPhase.name!==phase) {
        endsAt=delay=Math.max(...partyPhase.ends.values());
        partyPhase=null;
      }
    }
    if (!phase) return;
    partyPhase??={name:phase,start:Math.max(delay,endsAt),ends:new Map()};
    partySeat=cue.seat;
    endsAt=delay=partyPhase.ends.get(partySeat)??partyPhase.start;
  }

  let redAt=0;
  const dealtAt=new Map();
  const autoEnergySlots=new Set();
  const handDealEnd=new Map();
  const transientDraws=new Map();
  let deathEnd=0;
  let projectileImpact=null;
  const arrivalFor=anchor=>projectileImpact&&(projectileImpact.targets.has(anchor)||
    projectileImpact.breath&&anchor.startsWith('hero:'))?projectileImpact.at:null;
  const showWardBlock=(anchor,change,at)=>{
    if (!(change.before?.ward>change.after?.ward)) return false;
    tokenReaction(anchor,'ward',at,tokenMotionDuration);
    endsAt=Math.max(endsAt,at+tokenMotionDuration);
    return true;
  };
  for (const [index,event] of batch.entries()) {
    const cue=partyCues[index];
    if (cue?.phase==='draw'&&partyCues[index-1]?.phase!=='draw') delay=Math.max(delay,endsAt);
    setPartyTiming(cue);
    const {mode,from,to,art,sequential}=event;
    if (mode!=='energy-gain'&&energyBatch) {
      delay=Math.max(delay,energyBatch.end);
      energyBatch=null;
    }
    if (sequential) {
      delay=Math.max(delay,endsAt,...gainEnds.values());
      gainEnds.clear();
      projectileImpact=null;
    }
    if (deathEnd&&mode!=='death'&&mode!=='hp') {
      delay=Math.max(delay,deathEnd);
      deathEnd=0;
    }
    const token=art[0];
    if (mode==='gain'&&token?.before&&to) {
      if (!gainEnds.size) delay=Math.max(delay,endsAt);
      const start=Math.max(delay,gainEnds.get(to)??0,flipEnds.get(to)??0);
      cueSound(event,start);
      tokenReaction(to,token.name,start,tokenMotionDuration);
      tokenGainBadge(to,token,start);
      const color={focus:['#ff555a','#74252d'],mana:['#63aaff','#194a88']}[token.name];
      if (color) {
        const tracker=document.querySelector(`[data-tracker="${CSS.escape(to+':'+token.name)}"]`);
        if (tracker) pulseTracker(tracker,start,...color,350);
      }
      onBoardTokens?.({...token,anchor:to},start+tokenMotionDuration*.15);
      gainEnds.set(to,start+tokenMotionDuration);
      continue;
    }
    if (gainEnds.size) {
      delay=Math.max(delay,...gainEnds.values());
      endsAt=Math.max(endsAt,delay);
      gainEnds.clear();
    }
    if (event===finishingEvents[0]) {
      const hero=finalSword?.from??`hero:${finalHit.art[0].finisher.seat??finisherSeat}`;
      finisherScene=beginFinisher([[hero]]);
    }
    const exhaustion=exhaustionStarts.get(event);
    if (exhaustion) {
      exhaustionScene=beginFinisher([...exhaustion.heroes].map(hero=>[
        hero,exhaustion.events.find(beat=>beat.mode==='hp'&&beat.from===hero).art[0].previous
      ]));
    }
    if (finishingEvents.includes(event)&&!multiHit(event)) delay=Math.max(delay,endsAt);
    if (mode==='return-intention') continue;
    if (mode==='turn-banner') {
      finishEnemyFocus();
      delay=Math.max(delay,endsAt,(timelineEndAt-now)/motionScale);
      const {team,round}=art[0];
      serialEnemy=team==='enemy';
      containedTurnSequence=true;
      containedEnemySequence ||= serialEnemy;
      const banner=document.createElement('div');
      banner.className='motion-turn-banner '+team;
      const title=document.createElement('strong');
      title.textContent=`${team==='hero'?'Hero':'Enemy'} Turn ${round}`;
      banner.append(title);
      layer.append(banner);
      promoteSpotlight(banner,delay);
      const duration=1640;
      const animation=animateMotion(banner,[{opacity:0},{opacity:1,offset:.17},{opacity:1,offset:.81},{opacity:0}],
        {duration,delay,fill:'both',easing:'ease-in-out'});
      animation.finished.then(()=>banner.remove(),()=>banner.remove());
      const timer=setTimeout(()=>{
        turnTimers.delete(timer);
        presentedTurn={round,enemyTurn:team==='enemy'};
        onTurnChange?.(presentedTurn);
      },Math.max(0,now+motionTime(delay)-performance.now()));
      turnTimers.add(timer);
      delay+=duration+(serialEnemy?250:0);
      endsAt=delay;
      continue;
    }
    if (mode==='red-start') {
      delay=Math.max(delay,endsAt);
      redAt=delay;
      onRedStart?.(delay);
      delay+=280;
      endsAt=delay;
      continue;
    }
    if (mode==='auto-energy') {
      delay=Math.max(delay,endsAt,...handDealEnd.values());
      for (const key of token.keys) autoEnergySlots.add(`energy:${token.seat}:${key}`);
      continue;
    }
    if (mode==='energy-spend') {
      delay=Math.max(delay,endsAt);
      onBoardTokens?.({anchor:to,before:token.before,after:token.after},delay);
      continue;
    }
    if (mode==='hero-token-update'||mode==='battle-token-update') {
      const tokens=art[0];
      const anchor=from??`hero:${tokens.hero}`;
      if (tokens.afterDamage&&defeatedHealth.get(anchor)?.at(-1)?.hp<=0) continue;
      const at=tokens.attack?(arrivalFor(anchor)??(serialEnemy?Math.max(delay,endsAt):delay)):
        tokens.afterDamage||serialEnemy?Math.max(delay,endsAt):delay;
      const updateAt=tokens.attack?Math.max(at,nextHitAt.get(anchor)??0):at;
      onBoardTokens?.({...tokens,anchor},updateAt);
      showWardBlock(anchor,tokens,updateAt);
      continue;
    }
    if (mode==='enemy-step') {
      projectileImpact=null;
      serialEnemy=containedEnemySequence=true;
      if (enemyFocus?.from===from&&enemyFocus.action===art[0]?.label) continue;
      finishEnemyFocus();
    }
    if (serialEnemy&&mode!=='energy-gain') delay=Math.max(delay,endsAt);
    if (mode==='spend'&&token?.before&&from) {
      onBoardTokens?.({...token,anchor:from},delay);
      if (showWardBlock(from,token,delay)) {
        delay+=140;
        continue;
      }
    }
    if (boardMovementModes.has(mode)||mode==='relocate') {
      delay=Math.max(delay,endsAt);
      cueSound(event,delay);
      if (token?.moves) {
        for (const {anchor,old,slot} of token.moves) scheduleBoardMove(anchor,slotLeft(anchor,slot)-slotLeft(anchor,old));
      } else {
        for (const anchor of token?.anchors??[from]) relocate(anchor);
      }
      delay=Math.max(delay,endsAt);
      continue;
    }
    if (mode==='play-stage'||mode==='play-focus') {
      const stage=playedAbilityStages.get(token.key)??(mode==='play-stage'?createPlayedAbility(to,token,path):null);
      if (!stage) continue;
      if (mode==='play-stage') {
        const stageDuration=stage.queued?0:token.copy?140:220;
        stage.queued=false;
        const arriveAt=token.copy?Math.max(delay,endsAt):minimumDelay;
        const card=before.get(from)??after.get(from);
        const {width,height}=stage.box;
        const origin=card?.element?card.box:stage.box;
        if (stageDuration) {
          const frames=token.copy?[{opacity:0},{opacity:1}]:[
            {transform:`translate(${origin.left}px,${origin.top}px) scale(${origin.width/width},${origin.height/height})`,opacity:card?.element?1:0},
            {opacity:1,offset:.08},
            {transform:stage.node.style.transform,opacity:1}
          ];
          stage.arrival=animateBoard(stage.node,frames,{delay:arriveAt,duration:stageDuration,fill:'both',easing:'ease-out'});
        }
        stage.startsAt=now+motionTime(arriveAt);
        stage.arrivesAt=now+motionTime(arriveAt+stageDuration);
        if (!token.copy) {
          const held=heldStrips?.querySelector(`[data-held-slot="${CSS.escape(from)}"]`);
          if (held) animateBoard(held,[{opacity:0},{opacity:0}],{duration:1,delay:arriveAt},()=>held.remove());
        }
        if (token.awaitFocus) {
          stage.focusScheduled=true;
          continue;
        }
      }
      const nameAt=Math.max(delay,endsAt,((stage.arrivesAt??now)-now)/motionScale);
      stage.focusScheduled=true;
      const focusAt=stage.copy&&mode==='play-stage'?Math.max(0,((stage.startsAt??now)-now)/motionScale):nameAt;
      const marker=animateBoard(stage.node,[{},{}],{delay:focusAt,duration:0});
      marker.finished.then(()=>{
        if (playedAbilityStages.get(stage.key)===stage&&!stage.departed) focusPlayedAbility(stage);
      },()=>{});
      delay=nameAt+200;
      endsAt=Math.max(endsAt,delay);
      continue;
    }
    if (mode==='play-land') {
      const stage=playedAbilityStages.get(token.key);
      if (!stage) continue;
      const startAt=Math.max(delay,endsAt);
      const duration=stage.copy?140:230;
      let frames, landing, point;
      if (stage.copy) frames=[{opacity:1},{opacity:0}];
      else {
        const target=after.get(to)??before.get(to);
        const exact=target?.element;
        const {left,top,width,height}=stage.box;
        const box=target?.box;
        const targetWidth=exact?box.width:Math.min(width*.42,box?.width??width);
        const targetHeight=exact?box.height:targetWidth*7/5;
        point=target?.point??[left+width/2,top+height/2];
        landing=(_, [x,y])=>[
          {transform:`translate(${left}px,${top}px)`,opacity:1},
          {transform:`translate(${exact?box.left:x-targetWidth/2}px,${exact?box.top:y-targetHeight/2}px) scale(${targetWidth/width},${targetHeight/height})`,opacity:exact?1:0}
        ];
        frames=landing(null,point);
      }
      stage.destination=to;
      stage.leaving=true;
      const departureMarker=animateBoard(stage.node,[{},{}],{delay:startAt+(stage.copy?duration:0),duration:0});
      departureMarker.finished.then(()=>{
        if (playedAbilityStages.get(token.key)!==stage) return;
        stage.departed=true;
        releasePlayedFocus(stage);
        advancePlayedStack(stage.anchor);
      },()=>{});
      stage.departure=animateBoard(stage.node,frames,{delay:startAt,duration,fill:'forwards',easing:'ease-in-out'},()=>{
        stage.node.remove();
        if (playedAbilityStages.get(token.key)!==stage) return;
        stage.departed=true;
        releasePlayedFocus(stage);
        playedAbilityStages.delete(token.key);
        if (to&&!stage.copy) document.querySelector(`main [data-motion-slot="${CSS.escape(to)}"]`)?.classList.remove('motion-play-destination');
      });
      if (landing) trackPileFlight(stage.departure,landing,{to,origin:point,destination:point});
      delay=startAt+duration;
      endsAt=delay;
      if (!stage.copy) {
        if (to?.startsWith('played:')) {
          landedPlaySlots.add(to);
          if (after.get(to)?.element) onPlayArrival?.(to,delay);
        }
        highlightPile(to,startAt,delay+pileGlowTail);
        showCardAction(event,delay);
        if (to?.startsWith('discard:')) onPileTransfer?.(to,1,delay,token);
      }
      continue;
    }
    if (mode==='sword-attack'||mode==='dragon-breath') {
      const origin=effectPosition(from);
      if (!origin) continue;
      const pace=finisherPaces.get(event);
      const breath=mode==='dragon-breath',duration=(breath?530:320)*(pace?.stretch??1);
      cueSound(event,delay);
      projectileImpact={at:delay+duration,targets:new Set(token.anchors),breath};
      const attack=multiHit(event);
      const tray=!breath&&from?.startsWith('hero:')&&
        document.querySelector(`[data-event-anchor="${CSS.escape(from)}"] .hero-mat`);
      const appearance={cardHero:Object.hasOwn(cards,token.attackCard)?cards[token.attackCard].family:undefined,
        isStrike:token.attackCard==='strike',isEnemy:!tray};
      const cardEffect=cardEffectIndex(appearance)>=0&&!matchMedia('(prefers-reduced-motion: reduce)').matches
        ?appearance:undefined;
      const arrivals=token.anchors.flatMap(target=>{
        const position=effectPosition(target);
        return position?[{target,point:position.point,value:token.attackValues?.[target],
          miss:!breath&&token.missedTargets?.includes(target),
          face:position.face?.width?position.face:position.box}]:[];
      });
      let launch=origin.point;
      if (cardEffect) {
        // Each swing has its own values. An area attack only moves the hero tray once.
        const strongest=arrivals.reduce((best,hit)=>!hit.miss&&hit.value>0&&(!best||hit.value>best.value)?hit:best,null);
        if (strongest) {
          const height=tray.getBoundingClientRect().height;
          const dir=Math.sign(strongest.point[0]-origin.point[0])||1;
          const [x,y,radians]=attackPose(152,strongest.value,height,dir);
          launch=[launch[0]+x+Math.sin(radians)*height*.55,launch[1]+y-height*.05];
          animateAttackPose(tray,{height,dir,value:strongest.value},delay,pace?.stretch??1);
        }
      }
      for (const {point,value,miss,face} of arrivals) {
        const sizedEffect=cardEffect&&{...cardEffect,targetWidth:face?.width??0,targetHeight:face?.height??0};
        attackProjectile(origin.point,point,breath,delay,duration,value,pace,miss,sizedEffect,launch);
      }
      const badgeAnchor=arrivals[0]?.target;
      const arrival=projectileImpact.at;
      if (attack) {
        attack.lastArrival=arrival;
        attack.badgeAnchor=badgeAnchor;
        attack.pace=pace;
      }
      delay+=duration;
      if (from==='target:location') resolveThreatAtImpact(from,arrival);
      endsAt=Math.max(endsAt,arrival);
      continue;
    }
    const recipient=mode==='curse'?token?.recipient:
      cue?.phase.startsWith('party-energy-loss:')?`hero:${cue.seat}`:null;
    const onBoard=id=>id?.startsWith('hero:')||id?.startsWith('target:');
    const start=from?.startsWith('intention:')?intentionPosition(from):
      onBoard(from)?boardPosition(from):before.get(from)??after.get(from)??boardPosition(recipient);
    const end=onBoard(to)?boardPosition(to):after.get(to)??before.get(to);
    if (!start&&!end) continue;
    const a=start?.point??(mode==='reward-deal'?center:clampedPoint(end.point[0],end.point[1]-58));
    const b=end?.point??clampedPoint(a[0],a[1]+70);
    const route={from,to,origin:a,destination:b};
    const back=(from?.startsWith('intention')||to?.startsWith('intention')) ? intentionBack
      : from?.startsWith('energyDeck') ? energyBack : cardBack;

    if (mode==='energy-activate'||mode==='move') cueSound(event,Math.max(delay,endsAt));
    if (mode==='energy-activate') {
      const source=before.get(from);
      if (!source?.resourceCard||source.resourceCard.angle===90) continue;
      delay=Math.max(delay,endsAt);
      const destination=after.get(to);
      stackResource(from,source,destination?.resourceCard?destination:null,token,{
        delay,shownAt:delay,turn:resourceTurnDuration,kind:'energy'
      });
      delay+=resourceTurnDuration+resourceSlideDuration;
      endsAt=delay;
    } else if (mode==='energy-gain') {
      const tracker=end??after.get(`hero:${to.split(':')[1]}`);
      if (!tracker) continue;
      const landing=after.get(from);
      const destination=landing?.resourceCard?landing:null;
      const original=before.get(from);
      // A hidden Energy strip has no card anchor. Its gain still updates the meter.
      const base=original?.resourceCard?original:destination??(from.startsWith('energy:')?null:start??tracker);
      const source=redAt&&base?.resourceCard?{...base,resourceCard:{...base.resourceCard,angle:0}}:base;
      energyBatch??={start:Math.max(delay,endsAt),count:0,end:0};
      const at=energyBatch.start+energyBatch.count++*95;
      cueSound(event,at);
      const auto=autoEnergySlots.delete(from);
      if (auto&&source?.resourceCard) onAutoEnergy?.(from,at);
      const showOnActivation=auto||heldStrips&&!redAt;
      const shownAt=showOnActivation?at:Math.min(at,Math.max(redAt,dealtAt.get(from)??0));
      const {updateAt,endAt}=energyGain(from,source,tracker,destination,token,at,shownAt);
      onBoardTokens?.({anchor:to,before:token.before,after:token.after},updateAt);
      energyBatch.end=Math.max(energyBatch.end,endAt);
      endsAt=Math.max(endsAt,endAt);
    } else if (mode==='ability-activate'&&art[0]?.deferStack) {
      if (!start?.resourceCard||start.resourceCard.angle===90) continue;
      delay=Math.max(delay,endsAt);
      if (stackingAbilities.has(from)) activationTurns.set(from,delay);
      else if (combatEnding&&start.element&&art[0].image) {
        stackResource(from,start,start,art[0],{
          delay,shownAt:delay,turn:resourceTurnDuration,kind:'in-play'
        });
      } else {
        const live=end?.element?.querySelector('.activating img');
        const held=heldStrips?.querySelector(`img[data-held-slot="${CSS.escape(from)}"]`);
        for (const image of [live,held].filter(Boolean)) {
          image.classList.add('motion-resource-turning');
          animateBoard(image,[{rotate:`${start.resourceCard.angle}deg`},{rotate:'90deg'}],
            {duration:resourceTurnDuration,delay,fill:image===held?'both':'backwards',easing:'ease-in-out'},
            ()=>image.classList.remove('motion-resource-turning'));
        }
      }
      delay+=resourceTurnDuration;
      endsAt=Math.max(endsAt,delay);
    } else if (mode==='ability-stack'||mode==='ability-activate') {
      if (!start?.resourceCard||!art[0]?.image) continue;
      const earlier=activationTurns.get(from);
      const turn=start.resourceCard.angle===90?0:resourceTurnDuration;
      const destination=end?.resourceCard?.angle===90?end:null;
      const wait=earlier===undefined?delay:delay-turn;
      stackResource(from,start,destination,art[0],{delay:wait,shownAt:mode==='ability-stack'?(earlier??0):delay,
        turnAt:earlier??delay,turn,kind:'in-play'});
      delay+= (earlier===undefined?turn:0)+inPlaySlideDuration;
      endsAt=Math.max(endsAt,delay);
    } else if (mode==='card-trigger') {
      const source=before.get(from)?.element?before.get(from):after.get(from);
      const landed=landedPlaySlots.has(from);
      const at=Math.max(delay+(landed?80:0),cardPulseEnds.get(from)??0);
      cueSound(event,at);
      if (Number.isInteger(art[0]?.trapRank)) {
        const timer=setTimeout(()=>{
          turnTimers.delete(timer);
          if (trapStages.get(from)!==timer) return;
          trapStages.delete(from);
          onTrapTrigger?.();
        },Math.max(0,now+motionTime(at)-performance.now()));
        trapStages.set(from,timer);
        turnTimers.add(timer);
      }
      if (landed) {
        const card=after.get(from)?.element?.querySelector('.resource-inspect');
        const duration=triggerDuration/motionScale;
        if (card) animateBoard(card,[{filter:triggerGlowOff},{filter:triggerGlow,offset:.5},{filter:triggerGlowOff}],
          {duration,delay:at,easing:'ease-in-out'});
        cardPulseEnds.set(from,at+duration);
        endsAt=Math.max(endsAt,at+duration);
      } else if (source?.element&&art[0]?.image) {
        const duration=triggerCard(from,art[0],source,at);
        cardPulseEnds.set(from,at+duration);
        endsAt=Math.max(endsAt,at+duration);
      } else if (art[0]?.image&&end) {
        const spot=clampedPoint(b[0],b[1]-52);
        const duration=triggerDuration/motionScale;
        animate(art[0],[
          {...frame(spot,'scale(1)',0,0),filter:triggerGlowOff},
          {...frame(spot,`scale(${hoverGrowth/100})`,1,.5),filter:triggerGlow},
          {...frame(spot,'scale(1)',0,1),filter:triggerGlowOff}
        ],duration,at,'card-trigger-fallback');
        cardPulseEnds.set(from,at+duration);
        endsAt=Math.max(endsAt,at+duration);
      }
      delay+=90;
    } else if (mode==='summon'&&end) {
      const piece=flipPiece?.(art[0].actor,true)??end.anchor?.cloneNode(true);
      if (!piece) continue;
      delay=Math.max(delay,endsAt);
      const duration=580;
      const {left,top,width,height}=end.box;
      const aura=document.createElement('div');
      aura.className='motion-summon-aura';
      Object.assign(aura.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      const removeAura=attachToBoard(aura);
      const glow=animateMotion(aura,[
        {opacity:0,scale:'.76'},
        {opacity:1,scale:'1',offset:.34},
        {opacity:0,scale:'1.13'}
      ],{duration,delay,fill:'both',easing:'ease-out'});
      glow.finished.then(removeAura,removeAura);
      // Render the entrance on the motion layer so a board refresh cannot reveal it early.
      piece.classList.remove('motion-arriving');
      piece.classList.add('motion-summon-piece');
      piece.removeAttribute('data-event-anchor');
      piece.querySelector('.board-intentions')?.remove();
      Object.assign(piece.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      const overlay=document.createElement('div');
      overlay.className='combat-board-cell motion-summon-overlay';
      overlay.append(piece);
      const removeOverlay=attachToBoard(overlay);
      const entrance=animateMotion(piece,[
        {opacity:0,scale:'.88',translate:'0 12px'},
        {opacity:0,scale:'.88',translate:'0 12px',offset:.17},
        {opacity:1,scale:'1.025',translate:'0 -2px',offset:.76},
        {opacity:1,scale:'1',translate:'0 0'}
      ],{duration,delay,fill:'both',easing:'ease-out'});
      stagedSummons.set(to,entrance);
      summonEnds.set(to,delay+duration);
      const release=()=>{
        removeOverlay();
        if (stagedSummons.get(to)===entrance) stagedSummons.delete(to);
        syncSummonPresentation();
      };
      entrance.finished.then(release,release);
      enemyEffectLabel('Summoned '+art[0].name,end.box,delay,duration);
      endsAt=Math.max(endsAt,delay+duration);
      delay+=duration;
    } else if (mode==='enemy-flip') {
      finishEnemyFocus();
      delay=Math.max(delay,endsAt);
      const position=boardPosition(from)??start;
      const {box}=position;
      const front=flipPiece?.(art[0].actor,true)??start?.anchor?.cloneNode(true);
      const back=flipPiece?.(art[1].actor)??end?.anchor?.cloneNode(true);
      if (!front||!back) continue;
      const bossLanding=bossEncounter&&front.classList.contains('enemy-large');
      const arrival=85, middle=arrival+170, flipped=middle+170, release=flipped+610, duration=release+280;
      const {left,top,width,height}=box;
      const scale=panningBoard?1.2:Math.min(Math.max(1.5,260/height),innerWidth*.80/width,innerHeight*.58/height);
      const dx=panningBoard?0:center[0]-left-width/2,dy=panningBoard?0:center[1]-top-height/2;
      const pose=angle=>`translate(${dx}px,${dy}px) scale(${scale}) rotateY(${angle}deg)`;
      const overlay=document.createElement('div');
      overlay.className='battlefield combat-board-cell motion-flip-overlay';
      overlay.style.containerType='inline-size';
      overlay.style.width=(board?.clientWidth??innerWidth)+'px';
      const dimensions={left:left+'px',top:top+'px',width:width+'px',height:height+'px'};
      for (const side of [front,back]) {
        side.removeAttribute('data-event-anchor');
        side.classList.remove('motion-arriving','motion-flipping');
        Object.assign(side.style,dimensions);
        overlay.append(side);
      }
      front.classList.add('motion-flip-front');
      front.dataset.flipAnchor=from;
      back.classList.add('motion-flip-back');
      followBoardMoves(front,from,delay);
      const remove=panningBoard?attachToBoard(overlay):()=>overlay.remove();
      if (!panningBoard) spotlightScene(delay,arrival,release,duration).append(overlay);
      const frontMotion=animateMotion(front,[{transform:'none',opacity:1},
        {transform:pose(0),opacity:1,offset:arrival/duration},{transform:pose(90),opacity:1,offset:middle/duration},
        {transform:pose(90),opacity:0,offset:middle/duration},{transform:pose(90),opacity:0}],{duration,delay,fill:'both'});
      const backMotion=animateMotion(back,[{transform:pose(-90),opacity:0},
        {transform:pose(-90),opacity:0,offset:middle/duration},{transform:pose(-90),opacity:1,offset:middle/duration},
        {transform:pose(0),opacity:1,offset:flipped/duration},
        {transform:pose(0),opacity:1,offset:release/duration,easing:bossLanding?'cubic-bezier(.55,0,.88,.5)':'linear'},
        {transform:'none',opacity:1}],{duration,delay,fill:'both'});
      const stage={front,back,animation:backMotion,edgeAt:motionTime(delay+middle)};
      stagedFlips.set(from,stage);
      const finish=()=>{
        remove();
        frontMotion.cancel();
        if (stagedFlips.get(from)===stage) stagedFlips.delete(from);
        syncFlipPresentation();
      };
      backMotion.finished.then(finish,finish);
      const landed=delay+duration;
      flipEnds.set(from,landed);
      delay=landed;
      if ((bossLanding||enhanced)&&board) {
        shakeLanding(board,from,delay,enhanced,{boss:bossLanding,
          actorReady:anchor=>!summons.has(anchor)||(summonEnds.get(anchor)??Infinity)<=delay});
        delay+=shakeDuration(landingShakeDuration,enhanced);
      }
      endsAt=Math.max(endsAt,delay);
    } else if (mode==='blind-miss') {
      const at=projectileImpact?.at??delay;
      tokenReaction(from,'blind',at,tokenMotionDuration);
      endsAt=Math.max(endsAt,at+tokenMotionDuration);
    } else if (mode==='dodge') {
      const impactAt=arrivalFor(from)??delay;
      cueSound(event,impactAt);
      const piece=reactionPiece(from);
      if (!piece) continue;
      const duration=tokenMotionDuration;
      const box=start.box;
      stealthMist(piece,box,duration,impactAt,from);
      const {top}=box;
      impactBadge('Dodged!','dodged',0,a[0],Math.max(85,top+23),duration,impactAt,{anchor:from});
      endsAt=Math.max(endsAt,impactAt+duration);
    } else if (mode==='death' && start) {
      const sprite=start.anchor?.cloneNode(true)??flipPiece?.(art[0]?.actor,true);
      if (!sprite) continue;
      const defeated=after.get(from)?.anchor;
      if (defeated) defeated.style.visibility='hidden';
      const impacts=defeatedImpacts.get(from)??[];
      const appearsAt=Math.max(flipEnds.get(from)??0,summonEnds.get(from)??0);
      const fadeAt=Math.max(delay,appearsAt,...impacts.map(impact=>impact.endAt));
      if (brace&&from==='target:location') {
        const breaking=brace;
        for (const [i,post] of breaking.querySelectorAll('g').entries()) {
          animateBoard(post,[{translate:'0 0'},{translate:(i?18:-18)+'px 28px'}],{delay:fadeAt,duration:320,fill:'forwards'});
        }
        animateBoard(breaking,[{opacity:1,filter:'brightness(2)'},{opacity:0,translate:'0 16px'}],
          {delay:fadeAt,duration:330},()=>breaking.remove());
      }
      const cinematic=finisherScene&&finishingTargets.has(from);
      const duration=fadeAt+(cinematic?920:460);
      const {left,top,width,height}=(boardPosition(from)??start).box;
      const scene=document.createElement('div');
      scene.className='battlefield combat-board-cell motion-death-overlay';
      if (cinematic) {
        scene.classList.add('motion-finisher-focus');
        animateBoard(scene,[{zIndex:0},{zIndex:5}],{duration:1,delay:finisherScene.start,fill:'backwards'});
      }
      scene.inert=true;
      scene.style.width=(board?.clientWidth??innerWidth)+'px';
      sprite.removeAttribute('data-event-anchor');
      sprite.dataset.deathAnchor=from;
      sprite.classList.remove('motion-arriving','motion-flipping');
      sprite.classList.add('motion-death-piece');
      Object.assign(sprite.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px',visibility:'visible'});
      scene.append(sprite);
      const removeScene=attachToBoard(scene,null,null,{clipped:!cinematic});
      followBoardMoves(sprite,from,fadeAt);
      // Use a linear clock for the canvas. Easing the whole timeline starts the old fade before impact ends.
      const death=animateBoard(sprite,[
        {scale:1,opacity:appearsAt?0:1,offset:0},
        ...(appearsAt?[{scale:1,opacity:0,offset:appearsAt/duration},{scale:1,opacity:1,offset:appearsAt/duration}]:[]),
        {scale:1,opacity:1}
      ],{duration,fill:'both'},removeScene);
      const style=enemyDeathStyle(batch,from);
      if (from.startsWith('target:enemy-')) scheduleSound(enemyDeathCue(style),fadeAt);
      animateEnemyDeath(sprite,death,motionTime(fadeAt),motionTime(duration-fadeAt),style);
      resolveThreatAtImpact(from,fadeAt);
      if (from.startsWith('target:enemy-')) {
        enemyDeathAnimations.add(death);
        const remove=()=>enemyDeathAnimations.delete(death);
        death.finished.then(remove,remove);
      }
      if (cinematic) finalFadeAt=Math.max(finalFadeAt,duration);
      const health=sprite.querySelector('.tray-hp,.health span');
      const changes=defeatedHealth.get(from)??[];
      if (health&&changes.length) {
        paintMotionHealth(health,health.textContent.replace(/^\d+/,String(changes[0].previous)));
        for (const change of changes) rollHealth(health,change);
      }
      for (const impact of impacts) damageImpact(from,sprite,impact);
      deathEnd=Math.max(deathEnd,duration);
      endsAt=Math.max(endsAt,duration);
      delay+=220;
    } else if (mode==='hp') {
      const endingAnchor=after.get(from)?.anchor;
      const value=endingAnchor?.querySelector(healthValueSelector);
      const change=art[0];
      if (!change) continue;
      const pace=finisherPaces.get(event);
      const healing=Math.max(0,change.hp-change.previous);
      const statusHit=change.damageParts?.some(({type})=>type==='bleed'||type==='poison');
      let hitDelay=healing||statusHit?Math.max(delay,hpEndAt.get(from)??0):arrivalFor(from)??delay;
      const attack=change.hit?multiHit(event):null;
      const rapidSequence=(!pace||attack)&&!healing&&!statusHit&&!serialEnemy&&hitCounts.get(from)>1;
      const damage=change.amount??Math.max(0,change.previous-change.hp);
      const boardThreshold=enhanced?5:heavyHitThreshold;
      const boosted=enhanced&&damage>0&&!healing;
      const large=change.hit||damage>0||healing>0;
      const baseDuration=healing?680:rapidSequence?rapidHitDuration:large?560:360;
      const duration=baseDuration*impactMultiplier(healing||damage,.02)*(pace?.stretch??1);
      if (rapidSequence&&!attack) {
        hitDelay=Math.max(hitDelay,nextHitAt.get(from)??0);
        nextHitAt.set(from,hitDelay+duration);
      }
      if (attack&&damage>0) attack.damage+=damage;
      cueSound(event,hitDelay);
      if (change.barricade&&brace) animateBoard(brace,[
        {filter:'brightness(1)'},{filter:'brightness(2.6) drop-shadow(0 0 5px #ffbe46)',offset:.2},
        {filter:'brightness(1)'}],{delay:hitDelay,duration:420});
      const exhausts=isHeroExhaustion(event);
      const exhaustionActor=pace&&exhaustionScene?.actors.get(from);
      const hp=change.displayHP??change.hp;
      const hpChange={hp,previous:change.displayPreviousHP??change.previous,at:hitDelay,anchor:from,holdExhaustion:exhausts||change.displayHP<0};
      const dying=defeatedAnchors.has(from);
      if (dying) {
        const changes=defeatedHealth.get(from)??[];
        changes.push(hpChange);
        defeatedHealth.set(from,changes);
      }
      if (value&&!dying&&!stagedHP.has(value)) {
        stagedHP.set(value,value.textContent.replace(/^-?\d+/,String(finalHP.get(from).hp)));
        paintBattlefieldHealth(value,value.textContent.replace(/^-?\d+/,String(change.previous)),from);
      }
      const position=boardPosition(from)??start;
      const {box}=position;
      const rank=change.impact&&(before.get(change.impact.rank)??after.get(change.impact.rank));
      const badges=change.damageParts??[{
        type:healing?'healed':change.blocked?'blocked':!change.hit&&damage>0?'true':null,
        amount:healing||damage,
        label:healing?(change.label??`+${healing} HP`):change.blocked?'Blocked!':rank?(damage?'−'+damage:'0'):change.label
      }];
      let verticalOffset=0;
      for (const badge of badges) {
        const top=healing?box.top-3:pace||statusHit?box.top-6:rank?rank.point[1]+18:Math.max(large?85:36,box.top+23);
        const boostBadge=boosted&&badge.amount>0;
        const badgeDuration=baseDuration*impactMultiplier(badge.amount,.02)*(pace?.stretch??1)*(boostBadge?1.5:1);
        const height=impactBadge(badge.label??`−${badge.amount} HP`,badge.type,badge.amount,position.point[0],top,badgeDuration,hitDelay,
          {large,offset:verticalOffset,anchor:rank?undefined:from,pace,boosted:boostBadge});
        if (attack) attack.lastBadgeEnd=Math.max(attack.lastBadgeEnd,hitDelay+badgeDuration);
        verticalOffset+=height*1.2+6;
      }
      const statuses=badges.filter(({type,amount})=>amount>0&&(type==='poison'||type==='bleed')).map(({type})=>type);
      const reactionDuration=statuses.length?tokenMotionDuration+(statuses.length-1)*damageTokenStagger:
        change.blocked?tokenMotionDuration:0;
      const endAt=hitDelay+Math.max(duration,reactionDuration,healthRollLength(hpChange.previous,hp));
      hpEndAt.set(from,endAt);
      endsAt=Math.max(endsAt,endAt);
      const piece=exhaustionActor||reactionPiece(from);
      if (healing) tokenReaction(from,'heal',hitDelay,duration);
      else if (damage>0) {
        const impact={amount:damage,duration,delay:hitDelay,endAt,statuses,attack:change.hit,easing:pace?.easing,
          box:position.face?.width?position.face:box};
        if (piece&&!defeatedAnchors.has(from)) damageImpact(from,piece,impact);
        else if (start) {
          if (!defeatedImpacts.has(from)) defeatedImpacts.set(from,[]);
          defeatedImpacts.get(from).push(impact);
        }
        if (damage>=boardThreshold&&damage>(boardShakes.get(hitDelay)?.amount??0)) boardShakes.set(hitDelay,impact);
        if (screen&&damage>=screenThreshold&&damage>(screenShakes.get(hitDelay)?.amount??0)) {
          screenShakes.set(hitDelay,impact);
        }
      } else if (piece&&change.blocked) glint(from,piece,tokenMotionDuration,hitDelay);
      else if (piece&&change.hit&&damage===0) {
        const impact={amount:0,duration:150,delay:hitDelay};
        followEnemyReaction(shake(piece,impact,2),from,piece);
      }
      const flashKey=rank?change.impact.id:from;
      if (change.hit&&damage>0&&from.startsWith('hero:')&&!flashed.has(flashKey)) {
        flashed.add(flashKey);
        const flash=document.createElement('div');
        flash.className='motion-hero-hit'+(rank?' motion-rank-hit':'');
        if (pace) flash.classList.add('motion-finisher-focus');
        const area=rank?.box??box;
        Object.assign(flash.style,{left:area.left+'px',top:area.top+'px',width:area.width+'px',height:area.height+'px'});
        const remove=attachBattlefieldEffect(flash,rank?null:from,box);
        const pulse=animateMotion(flash,[{opacity:0},{opacity:1,offset:.12},{opacity:0}],
          {duration:300*(pace?.stretch??1),delay:hitDelay,fill:'both',easing:pace?.easing??'ease-out'});
        pulse.finished.then(remove,remove);
      }
      const settle=()=>{
        if (finalHP.get(from)!==change||!stagedHP.has(value)) return;
        paintBattlefieldHealth(value,stagedHP.get(value),from);
        stagedHP.delete(value);
      };
      if (value&&!dying) {
        if (hpChange.holdExhaustion) {
          rollHealth(value,hpChange);
          if (!exhausts) animateBoard(value,[{},{}],{duration:1,delay:endAt}).finished.then(settle,()=>{});
        } else rollHealth(value,hpChange,settle);
      }
      const sceneHealth=exhaustionActor?.querySelector(healthValueSelector);
      if (sceneHealth) rollHealth(sceneHealth,{...hpChange,anchor:undefined});
      const trayHealth=sceneHealth??value;
      if (exhausts&&trayHealth?.closest('.hero-mat')) {
        const flippedAt=flipHeroTray(trayHealth,endAt,()=>{
          if (value!==trayHealth&&value) paintBattlefieldHealth(value,value.textContent,from);
          settle();
        });
        endsAt=Math.max(endsAt,flippedAt);
      } else if (exhausts) settle();
      if (exhaustionEnds.has(event)&&exhaustionScene) {
        endsAt=delay=endFinisher(exhaustionScene,endsAt+(combatEnding&&!combatWon?260:100));
        exhaustionScene=null;
      }
    } else if (mode==='enemy-step' && start) {
      const focus=document.createElement('div');
      const box=(boardPosition(from)??start).box;
      const {left,top,width,height}=box;
      const action=art[0]?.label;
      focus.className='motion-enemy-focus';
      focus.dataset.action=action;
      Object.assign(focus.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      const label=document.createElement('span');
      label.textContent=[art[0]?.label,art[0]?.name].filter(Boolean).join(' · ');
      focus.append(label);
      const remove=attachToBoard(focus,from,box);
      enemyFocus={element:focus,remove,from,action,start:delay,length:260};
      delay+=140;
    } else if (mode==='cleanup-intention'&&start?.element) {
      const duration=260;
      animateBoard(start.element,[{visibility:'hidden'},{visibility:'hidden'}],{duration:1,delay,fill:'forwards'});
      animate(art[0],[frame(a,'scale(1)',1,0),frame(b,'scale(.34)',0,1)],duration,delay,'board-intention',
        start.box.width,null,start.box.height,'forwards');
      endsAt=Math.max(endsAt,delay+duration);
    } else if (mode==='cleanup-hand'||mode==='cleanup-played'||mode==='hand-to-pile') {
      const duration=390, marked=mode==='hand-to-pile'?190:0;
      const count=event.cardCount??art.length;
      if (!count) continue;
      const stagger=Math.min(40,180/count);
      const held=[...(heldStrips?.querySelectorAll(`[data-held-slot^="${CSS.escape(from)}:"]`)??[])];
      const cleanupAt=new Map();
      const transient=art.filter(item=>transientDraws.has(`${from}:${item.key}`));
      if (transient.length) delay=Math.max(delay,(handDealEnd.get(from)??0)+200);
      cueSound(event,delay+marked);
      art.forEach((item,index)=>{
        const at=delay+index*stagger;
        const slot=`${from}:${item.key}`;
        const exact=before.get(slot)?.element?before.get(slot):after.get(slot);
        const position=exact?.element?exact:null;
        const pile=before.get('pile:'+from)?.box;
        const origin=position?.point??(pile?[pile.left+pile.width/2,pile.top+pile.height/2]:a);
        const drawnAt=transientDraws.get(slot);
        if (drawnAt!==undefined&&position) {
          const pose=frame(origin,'scale(1)',1);
          animate(item,[pose,pose],at-drawnAt,drawnAt,'transient-hand-card',position.box.width,null,position.box.height,'none');
        }
        if (position?.preservePose) held.find(card=>card.dataset.heldSlot===slot)?.remove();
        else cleanupAt.set(slot,at);
        if (combatEnding&&position?.element.isConnected) {
          animateBoard(position.element,[{visibility:'hidden'},{visibility:'hidden'}],{duration:1,delay:at,fill:'forwards'});
        }
        animatePileFlight(item,(source,destination)=>[frame(source,'scale(1)',1,0),
          ...(marked?[frame(source,'scale(1)',1,marked/(marked+duration))]:[]),
          frame(destination,'scale(.25)',0,1)],{...route,origin},{duration:marked+duration,delay:at,
          kind:'cleanup-card',width:position?.box.width,height:position?.box.height,fill:position?.preservePose?'both':'forwards'});
        if (marked) {
          const mark={loss:'lost',discard:'discarded',draw:'topdecked'}[to.split(':')[0]];
          if (mark) markHandCard(mark,origin,position,at,marked+30);
        }
      });
      if (to.startsWith('discard:')||to.startsWith('draw:')) {
        for (let i=0;i<count;i++) onPileTransfer?.(to,1,delay+i*stagger+marked+duration,art[i]);
      }
      for (const card of held) {
        const at=cleanupAt.get(card.dataset.heldSlot);
        if (at!==undefined) animateBoard(card,[{opacity:0},{opacity:0}],{duration:1,delay:at},()=>card.remove());
      }
      const arrival=delay+(count-1)*stagger+marked+duration;
      endsAt=Math.max(endsAt,arrival);
      highlightPile(to,delay+marked+duration,arrival+pileGlowTail);
      if (transient.length) animateBoard(layer,[{},{}],{duration:1,delay:arrival},onTransientHandDone);
      if (transient.length!==art.length) onHandArrival?.(arrival);
      if (marked) showCardAction(event,delay);
      delay=arrival;
    } else if (mode==='deal'||mode==='reward-deal') {
      const destination=end?.element;
      const duration=mode==='reward-deal'?240:300;
      cueSound(event,delay+duration-90);
      const transient=destination?.hasAttribute('data-transient-hand');
      if (mode==='deal'&&to?.startsWith('hand:')) {
        if (from?.startsWith('draw:')) onPileTransfer?.(from,-1,delay,{key:Number(to.split(':')[2])});
        handDealEnd.set(to.split(':').slice(0,2).join(':'),delay+duration);
        if (transient) transientDraws.set(to,delay+duration);
      }
      if (destination&&mode==='deal'&&to?.startsWith('hand:')) onHandDraw?.(to,delay+duration-220);
      if (to?.startsWith('energy:')) {
        if (from?.startsWith('energyDeck:')) onPileTransfer?.(from,-1,delay,art[0]);
        dealtAt.set(to,delay+duration);
        if (!destination) {
          highlightPile(from,delay,delay+duration);
          delay+=65;
          continue;
        }
      }
      const intention=to?.startsWith('intention:');
      if (intention) intentionStages.set(to,now+motionTime(delay+300));
      else if (destination&&!transient&&!interactive) {
        staged.add(destination);
        destination.classList.add('motion-arriving');
      }
      const width=intention?end?.box.width:destination?destination.querySelector('img')?.offsetWidth??end.box.width:undefined;
      const stagedUntil=intentionStages.get(to);
      const finish=()=>{
        if (intention) {
          if (intentionStages.get(to)===stagedUntil) intentionStages.delete(to);
          syncIntentionPresentation();
          onIntentionArrival?.();
          return;
        }
        if (!destination||transient) return;
        destination.classList.remove('motion-arriving');
        staged.delete(destination);
      };
      const fromHand=from?.startsWith('hand:')&&start?.element&&start.box.width;
      const scale=fromHand?Math.min(3,(width??fromHand)/fromHand):1;
      animatePileFlight(art[0]??back,(origin,destination)=>{
        const midpoint=[(origin[0]+destination[0])/2,(origin[1]+destination[1])/2-22];
        const arc=intention?midpoint:clampedPoint(...midpoint);
        return fromHand?[frame(origin,'scale(1)',1,0),frame(arc,`scale(${(1+scale)/2})`,1,.47),frame(destination,`scale(${scale})`,1,1)]:
          [frame(origin,'scale(.3)',0,0),frame(arc,'scale(.75)',1,.47),frame(destination,'scale(1)',1,1)];
      },route,{duration,delay,kind:intention?'board-intention':'placement',width:fromHand||width,finish,
        height:intention?end?.box.height:fromHand?start.box.height:undefined,fill:fromHand?'forwards':'both'});
      highlightPile(from,delay,delay+duration);
      highlightPile(to,delay+duration,delay+duration+pileGlowTail);
      showCardAction(event,delay+duration);
      delay+=mode==='reward-deal'?25:65;
    } else if (mode==='curse'&&art[0]?.image) {
      const curse=art[0];
      const startAt=(event.partyMotion?.atImpact&&curse.recipient?arrivalFor(curse.recipient):null)??delay;
      const duration=420, arrival=startAt+duration;
      const sprite=animatePileFlight(curse,(origin,destination)=>{
        const arc=clampedPoint((origin[0]+destination[0])/2,(origin[1]+destination[1])/2-36);
        return [frame(origin,'scale(.34)',0,0),frame(arc,'scale(.91)',1,.56),frame(destination,'scale(.27)',0,1)];
      },route,{duration,delay:startAt,kind:'curse-transfer'});
      highlightPile(from,startAt,arrival);
      highlightPile(to,arrival,arrival+pileGlowTail,true);
      const flight=sprite.getAnimations()[0];
      flight.addEventListener('finish',()=>sound(soundFor(event,heroCount)),{once:true});
      onBoardTokens?.({curse:curse.key,pile:to},arrival,flight);
      if (curse.recipient) {
        const icon=document.createElement('img');
        icon.src=path(curse.image);
        icon.alt='';
        motionBadge(curse.recipient,icon,null,arrival,'curse');
        tokenReaction(curse.recipient,'curse',arrival,tokenMotionDuration);
        endsAt=Math.max(endsAt,arrival+tokenMotionDuration);
      }
      delay=Math.max(arrival,endsAt);
    } else if (mode==='check') {
      const {verdict,checkResult,results=[]}=art[0]??{};
      const flip=Boolean(art[0]?.image);
      const draw=flip?340:85, hold=1000;
      const showResultAt=draw+200/motionScale, release=showResultAt+hold, duration=release+260;
      const width=Math.min(230,innerWidth*.55,innerHeight*.48*5/7),height=width*7/5;
      const middle=[innerWidth*.5,innerHeight*.48];
      const shown=art[0]??cardBack;
      highlightPile(from,delay,delay+draw);
      highlightPile(to,delay+duration,delay+duration+pileGlowTail);
      const scene=spotlightScene(delay,Math.min(draw,140),release,duration);
      if (flip) {
        const half=draw/2/duration;
        const origin=start?.checkDeck?.point??a;
        const checkRoute={...route,origin,fromIcon:Boolean(start?.checkDeck)};
        const midpoint=point=>[(point[0]+middle[0])/2,(point[1]+middle[1])/2];
        const startScale=start?.checkDeck?start.checkDeck.width/width:.32;
        const middleScale=(1+startScale)/2;
        const departScale=startScale+(middleScale-startScale)*.12;
        const backEdge=`rotateY(90deg) scale(${middleScale})`;
        const frontEdge=`rotateY(-90deg) scale(${middleScale})`;
        const checkTiming={duration,delay,kind:'check',width,height,scene};
        animatePileFlight(cardBack,source=>{
          const halfway=midpoint(source);
          const depart=source.map((value,index)=>value+(halfway[index]-value)*.12);
          return [frame(source,`rotateY(0deg) scale(${startScale})`,0,0),
            frame(depart,`rotateY(11deg) scale(${departScale})`,1,half*.12),
            frame(halfway,backEdge,1,half),frame(halfway,backEdge,0,half),frame(halfway,backEdge,0,1)];
        },{...checkRoute,to:null},checkTiming);
        animatePileFlight(shown,(source,destination)=>{
          const halfway=midpoint(source);
          return [frame(halfway,frontEdge,0,0),frame(halfway,frontEdge,0,half),frame(halfway,frontEdge,1,half),
            frame(middle,'rotateY(0deg)',1,draw/duration),
            frame(middle,'rotateY(0deg)',1,release/duration),frame(destination,'scale(.25)',0,1)];
        },checkRoute,checkTiming);
      } else {
        animatePileFlight(shown,(origin,destination)=>[frame(origin,'scale(.32)',0,0),frame(middle,'scale(1)',1,draw/duration),
          frame(middle,'scale(1)',1,release/duration),frame(destination,'scale(.25)',0,1)],
          route,{duration,delay,kind:'check',width,height,scene});
      }
      const stamp=(verdict,point,target=false)=>{
        const label=document.createElement('span');
        label.className=`motion-hit-result ${verdict}${target?' target-result':''}`;
        label.textContent={crit:'Crit!',hit:'Hit!',miss:'Miss!'}[verdict];
        scene.append(label);
        const transform=`${translate(point)} translate(-50%,${target?'-50%':'0'})`;
        const fadeIn=50/motionScale, fadeOut=180;
        const result=animateMotion(label,[{transform,opacity:0},{transform,opacity:1,offset:fadeIn/hold},
          {transform,opacity:1,offset:(hold-fadeOut)/hold},
          {transform,opacity:0}],
          {duration:hold,delay:delay+showResultAt});
        result.finished.then(()=>label.remove(),()=>label.remove());
      };
      const result=checkResult??(verdict==='mixed'?'hit':verdict);
      if (result) stamp(result,[middle[0],middle[1]+height/2+12]);
      if (verdict==='mixed') for (const {anchor,hit} of results) {
        const position=boardPosition(anchor);
        if (!position) continue;
        const box=position.box;
        const point=clampedPoint(box.left+box.width/2,box.top-9);
        if (Math.abs(point[0]-middle[0])>width/2+36||Math.abs(point[1]-middle[1])>height/2+12) {
          stamp(hit?'hit':'miss',point,true);
        }
      }
      delay+=duration;
    } else if (mode.startsWith('shuffle')) {
      cueSound(event,delay);
      for (let fan=-1;fan<=1;fan++) animatePileFlight(back,origin=>[frame(origin,'scale(.45)',0,0),
        frame([origin[0]+fan*34,origin[1]-29],`scale(.7) rotate(${fan*24}deg)`,1,.45),
        frame(origin,'scale(.35)',0,1)],route,{duration:340,delay:delay+(fan+1)*38,kind:'card'});
      highlightPile(from,delay,delay+416);
      delay+=cue?.phase==='draw'?416:145;
    } else if (mode==='attack') {
      projectileImpact=null;
      if (!art[0]||!end&&!art[0].empty) continue;
      const empty=art[0].empty;
      const fade=empty?230:0;
      if (from?.startsWith('intention:')) {
        const arrival=intentionStages.get(from);
        const showAfter=Number.isFinite(arrival)?Math.max(0,(arrival-now)/motionScale):0;
        intentionStages.set(from,Infinity);
        if (start?.element&&(delay>showAfter||empty)) {
          const hold=document.createElement('div');
          hold.className='motion-intention-hold'+(empty?' motion-empty-intention':'');
          const {left,top,width,height}=start.box;
          Object.assign(hold.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
          const card=document.createElement('img');
          card.src=path(art[0].image);
          card.alt='';
          hold.append(card);
          const damage=start.element.querySelector('small');
          if (damage) hold.append(damage.cloneNode(true));
          const owner='target:'+from.split(':')[1];
          const remove=attachToBoard(hold,owner,boardPosition(owner)?.box);
          const shown=Math.max(0,delay-showAfter);
          const duration=shown+fade;
          animateBoard(hold,[{opacity:1},
            ...(empty?[{opacity:1,offset:shown/duration},{opacity:0}]:[{opacity:1}])],
            {duration,delay:showAfter},remove);
        }
      }
      if (empty) {
        cueSound(event,delay);
        delay+=fade;
        if (from?.startsWith('intention:')) resolveThreatAtImpact(from,delay);
        endsAt=Math.max(endsAt,delay);
        continue;
      }
      const arrivals=art[0].anchors?.flatMap(anchor=>{
        const position=boardPosition(anchor);
        return position?[{point:position.point,value:art[0].attackValues?.[anchor],miss:art[0].missedTargets?.includes(anchor)}]:[];
      })??[];
      if (arrivals.length) {
        const pace=finisherPaces.get(event);
        const stretch=pace?.stretch??1;
        const changeAt=135*stretch,duration=365*stretch;
        const joint=a.map((coordinate,index)=>coordinate+(b[index]-coordinate)*.33);
        const sprite=animate(art[0],[frame(a,'scale(1)',1,0),frame(joint,'rotateY(80deg) scale(.68)',.92,.80),
          frame(joint,'rotateY(90deg) scale(.56)',0,1)],changeAt,delay,'board-intention',start?.box.width);
        if (pace) sprite.classList.add('motion-finisher-focus');
        cueSound(event,delay+changeAt-22);
        for (const hit of arrivals) attackProjectile(joint,hit.point,false,delay+changeAt-22,duration-changeAt+22,hit.value,pace,hit.miss);
        projectileImpact={at:delay+duration,targets:new Set(art[0].anchors),breath:false};
        delay+=duration;
      } else {
        animate(art[0],[frame(a,'scale(1)',0,0),frame(a,'scale(1)',1,.06),frame(b,'scale(1.08)',1,.86),
          frame(b,'scale(.8)',0,1)],365,delay,'board-intention',start?.box.width);
        delay+=365;
      }
      if (from?.startsWith('intention:')) resolveThreatAtImpact(from,delay);
    } else if (mode==='move'&&from?.startsWith('energy:')&&to?.startsWith('loss:')&&art[0]) {
      const marked=190, flight=390, duration=marked+flight, arrival=delay+duration;
      const resource=start?.resourceCard;
      const pose=`rotate(${start?.preservePose?0:resource?.angle??0}deg)`;
      if (combatEnding&&start?.element) {
        animateBoard(start.element,[{visibility:'hidden'},{visibility:'hidden'}],{duration:1,delay,fill:'forwards'});
      }
      animatePileFlight(art[0],(origin,destination)=>[frame(origin,pose,1,0),frame(origin,pose,1,marked/duration),
        frame(destination,'rotate(0deg) scale(.25)',0,1)],route,{duration,delay,kind:'cleanup-card',
        width:resource?.width??start?.box.width,height:resource?.height??start?.box.height});
      markHandCard('lost',a,start,delay,marked+30);
      highlightPile(to,arrival,arrival+pileGlowTail);
      showCardAction(event,delay);
      delay=arrival;
    } else {
      const icons=mode==='gain'||mode==='spend';
      const items=art.length?art:[back];
      const reshuffle=mode==='stack'&&from?.startsWith('discard:')&&to?.startsWith('draw:');
      if (!icons) {
        const arrival=delay+(items.length-1)*65+430;
        highlightPile(from,delay,arrival);
        highlightPile(to,reshuffle||from==='main:discard'&&to==='main:draw'?delay:delay+430,arrival+pileGlowTail);
        if (reshuffle&&event.cardCount) {
          onPileTransfer?.(to,event.cardCount,arrival,null,from);
          onPileTransfer?.(from,-event.cardCount,arrival);
        }
        showCardAction(event,arrival);
      }
      items.forEach((item,index)=>{
        animatePileFlight(item,(origin,destination)=>{
          const arc=clampedPoint((origin[0]+destination[0])/2+index*10,(origin[1]+destination[1])/2-(icons?9:32));
          return [frame(origin,'scale(.38)',0,0),frame(arc,'scale(1)',1,.55),frame(destination,'scale(.42)',0,1)];
        },route,{duration:icons?360:430,delay:delay+index*65,kind:icons?'token':'card'});
      });
      delay+=reshuffle?(items.length-1)*65+430:Math.min(150,5200/batch.length);
    }
  }
  setPartyTiming(null);
  for (const {hits,lastArrival,lastBadgeEnd,badgeAnchor,damage,pace} of attacks.values()) {
    if (hits<3) continue;
    const position=boardPosition(badgeAnchor);
    if (!position) continue;
    const top=pace?position.box.top-6:Math.max(85,position.box.top+23);
    const start=Math.max(lastArrival+110,lastBadgeEnd);
    const duration=760;
    impactBadge(`Total: ${damage}`,null,damage,position.point[0],top,duration,start,{anchor:badgeAnchor,pace});
    endsAt=Math.max(endsAt,start+duration);
  }
  if (finalFadeAt) endsAt=Math.max(endsAt,endFinisher(finisherScene,finalFadeAt));
  if (combatEnding&&boardBounds?.width) {
    // The outro keeps the outgoing DOM, so give its pieces the same base positions as a fresh render.
    for (const [anchor,moves] of boardMoves) {
      const piece=board?.querySelector(`[data-event-anchor="${CSS.escape(anchor)}"]`);
      if (piece) piece.style.left=(parseFloat(piece.style.left)+moves.reduce((total,{dx})=>total+dx,0)*100/boardBounds.width)+'%';
    }
  }
  syncBoardMovement();
  endsAt=Math.max(endsAt,...gainEnds.values());
  centerMotionBadges();
  if (board) for (const impact of boardShakes.values()) shakeDuringCombat(board,impact,3.2);
  if (screen) for (const impact of screenShakes.values()) shakeDuringCombat(screen,impact,5);
  endsAt=Math.max(endsAt,shakeEndsAt);
  finishEnemyFocus();
  paintPileHighlights();
  if (!rewardDeal) {
    timelineEndAt=Math.max(timelineEndAt,now+motionTime(endsAt));
    enemySequenceUntil=containedEnemySequence?now+motionTime(endsAt):0;
    turnSequenceUntil=containedTurnSequence?now+motionTime(endsAt):0;
  }
  syncIntentionPresentation();
  syncSummonPresentation();
  syncFlipPresentation();
  return endsAt;
}

export function playRewardDeal(board,path,delay=0) {
  const images=[...board.querySelectorAll('.pair-ability,.pair-virtue')];
  const positions=new Map();
  const events=images.flatMap((element,index)=>{
    const box=element.getBoundingClientRect();
    if (!box.width||!box.height||box.right<0||box.left>innerWidth||box.bottom<0||box.top>innerHeight) return [];
    const id='reward:'+index;
    positions.set(id,{point:clampedPoint(box.left+box.width/2,box.top+box.height/2),box,element});
    return [{mode:'reward-deal',from:element.classList.contains('pair-ability')?'main:draw':null,to:id,art:[{image:element.getAttribute('src')}]}];
  });
  return playCombatMotion(events,captureCombatAnchors(events),positions,path,delay,undefined,undefined,undefined,undefined,{rewardDeal:true});
}

export function playCampfireRest(root,image,healing,delay=0,{
  reduced=false,onRest,origin,restAvailable,renderDeck,positionDeck,bindDeckHover,clearDeckHover,inspectCard
}={}) {
  const interactive=Boolean(onRest);
  const flightTime=420, revealTime=220, restTime=1500;
  const veil=document.createElement(interactive?'dialog':'div');
  veil.className='motion-campfire-rest';
  veil.tabIndex=-1;
  veil.setAttribute('role',interactive?'dialog':'status');
  veil.setAttribute('aria-labelledby','campfire-scene-title');
  if (interactive) veil.setAttribute('aria-modal','true');
  veil.innerHTML=`<div class="campfire-blackout"></div>
    <div class="campfire-setting">
      <div class="campfire-hero-tabs"></div>
      <section id="campfire-deck-preview" class="submenu-surface" popover="manual" aria-labelledby="campfire-deck-preview-title"></section>
      <div class="campfire-action-area">
        <div class="campfire-options" hidden>
          <button type="button" class="btn primary">Rest</button>
          <button type="button" class="btn">Not Yet</button>
        </div>
        <p class="campfire-status" role="status"></p>
      </div>
    </div>
    <div class="campfire-emblem"><img class="campfire-rest-token" alt="">
      <strong id="campfire-scene-title" class="campfire-label">Campfire</strong></div>`;
  const blackout=veil.querySelector('.campfire-blackout');
  const setting=veil.querySelector('.campfire-setting');
  const emblem=veil.querySelector('.campfire-emblem');
  const flame=veil.querySelector('.campfire-rest-token');
  flame.src=image;
  const tabs=veil.querySelector('.campfire-hero-tabs');
  const deck=veil.querySelector('#campfire-deck-preview');
  const options=veil.querySelector('.campfire-options');
  const [rest,notYet]=options.querySelectorAll('button');
  const status=veil.querySelector('.campfire-status');
  tabs.style.setProperty('--party-count',healing.length);
  tabs.style.setProperty('--party-compact-count',Math.min(3,healing.length));
  const heroes=healing.map(({before},index)=>{
    const member=root.querySelector(`.top-party .party-member[data-party-hero="${index}"]`);
    const tab=member?.querySelector('.party-pill')?.cloneNode(true);
    const name=tab?.querySelector('strong');
    const health=tab?.querySelector('small');
    if (!name||!health) return null;
    const frame=document.createElement('div');
    frame.className='campfire-hero-tab';
    frame.style.setProperty('--campfire-hero-color',heroColors[member.dataset.heroId]);
    const pill=document.createElement(renderDeck?'button':'div');
    pill.className=renderDeck?'btn party-pill':'party-pill';
    if (renderDeck) {
      pill.type='button';
      pill.dataset.campfireHero=index;
      pill.dataset.partyInfo=member.dataset.partyInfo;
      pill.setAttribute('aria-controls',deck.id);
      pill.setAttribute('aria-expanded','false');
    }
    pill.append(...tab.childNodes);
    health.textContent=before<=0?'Exhausted':`${before} / 10 HP`;
    frame.append(pill);
    tabs.append(frame);
    return {frame,health};
  });
  let anchor=origin;
  let canceled=false;
  let choose;
  let deckTab,deckPinned,deckTimer;
  const listeners=new AbortController();
  function closeDeck(restoreFocus=false) {
    clearTimeout(deckTimer);
    if (deckTab) clearDeckHover();
    if (restoreFocus) deckTab?.focus({preventScroll:true});
    deckTab?.setAttribute('aria-expanded','false');
    deckTab=null;
    deckPinned=false;
    if (deck.matches(':popover-open')) deck.hidePopover();
  }
  function fitDeck() {
    if (!deckTab) return;
    positionDeck(deck,deckTab,{
      top:tabs.getBoundingClientRect().bottom,
      bottom:options.getBoundingClientRect().top-8
    });
  }
  function openDeck(tab,pin=false) {
    if (!tab||!choose||deckPinned&&!pin) return;
    clearTimeout(deckTimer);
    if (tab===deckTab) {
      if (pin&&deckPinned) closeDeck();
      else if (pin) deckPinned=true;
      return;
    }
    closeDeck();
    deckTab=tab;
    deckPinned=pin;
    renderDeck(deck,tab);
    deck.showPopover();
    deck.scrollTop=0;
    tab.setAttribute('aria-expanded','true');
    fitDeck();
  }
  if (renderDeck) {
    bindDeckHover(veil);
    tabs.addEventListener('pointerover',event=>{
      if (event.pointerType!=='touch') openDeck(event.target.closest('[data-campfire-hero]'));
    });
    tabs.addEventListener('focusin',event=>openDeck(event.target.closest('[data-campfire-hero]')));
    for (const region of [tabs,deck]) {
      region.addEventListener('pointerenter',()=>clearTimeout(deckTimer));
      region.addEventListener('pointerleave',event=>{
        if (!deckPinned&&!event.relatedTarget?.closest('.hover-card-face')) deckTimer=setTimeout(closeDeck,160);
      });
    }
    veil.addEventListener('pointerout',event=>{
      if (!deckPinned&&event.target.closest('.hover-card-face')&&
          !event.relatedTarget?.closest('.hover-card-face,#campfire-deck-preview')) deckTimer=setTimeout(closeDeck,160);
    });
    veil.addEventListener('click',event=>{
      const tab=event.target.closest('[data-campfire-hero]');
      if (tab) {
        openDeck(tab,true);
        if (event.detail===0&&deck.matches(':popover-open')) deck.querySelector('button')?.focus({preventScroll:true});
      } else if (inspectCard(event.target)) {
        clearTimeout(deckTimer);
        deckPinned=true;
      } else if (!deck.contains(event.target)) closeDeck();
    });
    window.addEventListener('resize',fitDeck,{signal:listeners.signal});
  }
  function refreshAnchor() {
    const current=root.querySelector('.map-campfire');
    if (anchor!==current) anchor?.classList.remove('map-campfire-in-flight');
    anchor=current;
    anchor?.classList.add('map-campfire-in-flight');
  }
  function campfirePose() {
    const mark=anchor?.querySelector('img')?.getBoundingClientRect();
    const center=emblem.getBoundingClientRect();
    const visible=mark?.width>0&&mark.right>0&&mark.left<innerWidth&&mark.bottom>0&&mark.top<innerHeight;
    if (!visible||!center.width) return {transform:'scale(.65)',opacity:0};
    const x=mark.left+mark.width/2-center.left-center.width/2;
    const y=mark.top+mark.height/2-center.top-center.height/2;
    return {transform:`translate(${x}px,${y}px) scale(${mark.width/center.width})`,opacity:1};
  }
  function cleanup() {
    closeDeck();
    listeners.abort();
    anchor?.classList.remove('map-campfire-in-flight');
    veil.remove();
    if (campfireRest===scene) campfireRest=null;
  }
  function cancel() {
    canceled=true;
    choose?.(false);
    veil.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
    cleanup();
  }
  async function fade(element,from,to,duration) {
    if (!reduced) await animateMotion(element,[{opacity:from},{opacity:to}],{duration,easing:'ease-in-out',fill:'backwards'}).finished;
    element.style.opacity=to;
  }
  async function pick() {
    rest.disabled=!restAvailable();
    if (rest.disabled) status.textContent='All heroes are at full HP.';
    options.hidden=false;
    (rest.disabled?notYet:rest).focus({preventScroll:true});
    const picked=await new Promise(resolve=>{ choose=resolve; });
    choose=null;
    closeDeck();
    options.hidden=true;
    if (!canceled) veil.focus({preventScroll:true});
    return picked;
  }
  rest.addEventListener('click',()=>choose?.(true));
  notYet.addEventListener('click',()=>choose?.(false));
  veil.addEventListener('cancel',event=>event.preventDefault());
  veil.addEventListener('keydown',event=>{
    if (veil.querySelector('#card-preview:popover-open')) return;
    if (event.key==='Escape'&&choose) {
      event.preventDefault();
      if (deckTab) closeDeck(true);
      else choose(false);
    }
    if (event.key==='Tab'&&!choose) event.preventDefault();
  });
  async function showHealing(changes) {
    if (changes.some(({before,after})=>after>before)) sound('heal');
    status.textContent='The heroes rest and restore their HP.';
    flame.classList.add('used');
    const effects=changes.flatMap(({before,after,amount=after-before},index)=>{
      const tab=heroes[index];
      if (!tab||after<=before) return [];
      tab.health.textContent=`${after} / 10 HP`;
      const badge=document.createElement('b');
      badge.className='campfire-heal-pop';
      badge.textContent=`+${amount} HP`;
      tab.frame.append(badge);
      return [animateMotion(badge,reduced?[{opacity:1},{opacity:1}]:
        [{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0',offset:.18},
          {opacity:1,translate:'0 -4px',offset:.72},{opacity:0,translate:'0 -18px'}],
        {duration:restTime,fill:'both',easing:'ease-out'}).finished];
    });
    if (!effects.length) effects.push(animateMotion(status,[{opacity:1},{opacity:1}],
      {duration:restTime}).finished);
    if (!reduced) effects.push(animateMotion(flame,[
      {transform:'perspective(700px) rotateY(0deg)',filter:'drop-shadow(0 0 18px #ff964b)'},
      {transform:'perspective(700px) rotateY(180deg)'}],{duration:420,easing:'ease-in-out'}).finished);
    await Promise.all(effects);
  }
  async function visit() {
    if (canceled) return;
    document.body.append(veil);
    if (delay) await animateMotion(veil,[{opacity:0},{opacity:0}],{duration:delay,fill:'backwards'}).finished;
    if (interactive) veil.showModal();
    else promoteSpotlight(veil);
    veil.focus({preventScroll:true});
    refreshAnchor();
    const centered={transform:'none',opacity:1};
    await Promise.all([fade(blackout,0,1,flightTime),
      !reduced&&animateMotion(emblem,[campfirePose(),centered],{duration:flightTime,easing:'ease-out'}).finished]);
    await fade(setting,0,1,revealTime);
    if (interactive) {
      while (!canceled&&await pick()) {
        try {
          const changes=await onRest();
          if (canceled) return;
          await showHealing(changes);
          break;
        } catch (problem) {
          if (canceled) return;
          status.textContent=problem.message;
        }
      }
    } else await showHealing(healing);
    if (canceled) return;
    await fade(setting,1,0,revealTime);
    refreshAnchor();
    await Promise.all([fade(blackout,1,0,flightTime),
      !reduced&&animateMotion(emblem,[centered,campfirePose()],{duration:flightTime,easing:'ease-in',fill:'forwards'}).finished]);
  }
  function raiseAboveMap() {
    if (!interactive||!veil.open) return;
    closeDeck();
    veil.close();
    veil.showModal();
    (choose?(rest.disabled?notYet:rest):veil).focus({preventScroll:true});
  }
  const scene={interactive,refreshAnchor,raiseAboveMap,cancel,duration:2*(flightTime+revealTime)+restTime,
    finished:Promise.resolve().then(visit).catch(problem=>{if (!canceled) throw problem;}).finally(cleanup)};
  campfireRest=scene;
  return scene;
}

function spotlightScene(wait,arrival,release,duration) {
  const scene=document.createElement('div');
  scene.className='combat-spotlight-scene';
  layer.append(scene);
  const dim=document.createElement('div');
  dim.className='combat-spotlight-dim';
  scene.append(dim);
  const motion=animateMotion(dim,[{opacity:0},{opacity:1,offset:arrival/duration},
    {opacity:1,offset:release/duration},{opacity:0}],{duration,delay:wait,fill:'both'});
  promoteSpotlight(scene,wait);
  motion.finished.then(()=>scene.remove(),()=>scene.remove());
  return scene;
}

export function syncBossEntrance(root) {
  if (!bossEntrance) return;
  const boss=root.querySelector('main.battlefield [data-boss-entrance]');
  const entrance=bossEntrance;
  const previous=entrance.animation;
  if (previous?.effect.target===boss) return;
  if (!boss||boss.dataset.eventAnchor!==entrance.anchor||previous?.playState==='finished') {
    bossEntrance=null;
    previous?.cancel();
    return;
  }
  const elapsed=previous?.currentTime??0;
  previous?.cancel();
  // Replacements stay hidden while the flying copy is above the board.
  const animation=animateBoard(boss,entrance.frames,entrance.timing,()=>{
    if (bossEntrance?.animation===animation) bossEntrance=null;
  });
  entrance.animation=animation;
  animation.currentTime=elapsed;
}

export function planCombatIntro(root,delay=0,intensity=1) {
  const boardCell=root.querySelector('main.battlefield .combat-board-cell');
  const board=boardCell?.querySelector('.tabletop-mat');
  const boss=board?.querySelector('[data-boss-entrance]');
  const otherEnemies=[...board?.querySelectorAll('.enemy-piece:not([data-boss-entrance])')??[]];
  const enemyDelay=index=>delay+160+Math.min(index,5)*35;
  const enemyDuration=225;
  const bossStart=otherEnemies.length?enemyDelay(otherEnemies.length-1)+enemyDuration:enemyDelay(0);
  const arrival=315,release=830,duration=1140;
  const landingAt=bossStart+duration;
  const readyAt=boss?landingAt+shakeDuration(landingShakeDuration,intensity>1):0;
  return {readyAt,play(){
    const box=boss?.getBoundingClientRect();
    if (boardCell) animateBoard(boardCell,[
      {opacity:0,translate:'0 -20px'},{opacity:1,translate:'0 0'}
    ],{duration:290,delay,fill:'backwards',easing:'ease-out'});
    const hand=root.querySelector('.hand-area');
    if (hand) animateBoard(hand,[
      {opacity:0,translate:'0 40px'},{opacity:1,translate:'0 0'}
    ],{duration:290,delay:delay+170,fill:'backwards',easing:'ease-out'});
    otherEnemies.forEach((piece,index)=>animateBoard(piece,[
      {opacity:0,translate:'0 -15px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}
    ],{duration:enemyDuration,delay:enemyDelay(index),fill:'backwards',easing:'ease-out'}));
    if (!boss) return;
    if (box.width&&box.height) {
      ensureCombatLayer();
      const scene=spotlightScene(bossStart,arrival,release,duration);
      scene.classList.add('motion-boss-entrance');
      const flight=document.createElement('div');
      flight.className='battlefield combat-board-cell motion-flip-overlay';
      flight.style.containerType='inline-size';
      flight.style.width=(board.clientWidth||innerWidth)+'px';
      flight.inert=true;
      const piece=boss.cloneNode(true);
      piece.removeAttribute('data-boss-entrance');
      piece.removeAttribute('data-event-anchor');
      piece.classList.add('motion-boss-piece');
      piece.querySelector('.enemy-tray-art')?.addEventListener('error',()=>piece.classList.remove('enemy-uses-tray'));
      const {left,top,width,height}=box;
      Object.assign(piece.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      flight.append(piece);
      scene.append(flight);
      const scale=Math.min(innerWidth*.82/width,innerHeight*.62/height,4.5);
      const x=(innerWidth-width)/2-left, y=(innerHeight-height)/2-top;
      const centered=`translate(${x}px,${y}px) scale(${scale})`;
      const above=`translate(${x}px,${-top-height*(1+scale)/2-16}px) scale(${scale})`;
      animateMotion(piece,[
        {transform:above,easing:'cubic-bezier(.2,.65,.24,1)'},
        {transform:centered,offset:arrival/duration},
        {transform:centered,offset:release/duration,easing:'cubic-bezier(.58,0,.86,.54)'},
        {transform:'none'}
      ],{duration,delay:bossStart,fill:'both'});
    }
    bossEntrance={
      anchor:boss.dataset.eventAnchor,
      frames:[{opacity:0},{opacity:0}],
      timing:{duration:landingAt}
    };
    syncBossEntrance(root);
    shakeLanding(board,boss.dataset.eventAnchor,landingAt,intensity>1);
    const finishes=performance.now()+motionTime(readyAt);
    timelineEndAt=Math.max(timelineEndAt,finishes);
    turnSequenceUntil=Math.max(turnSequenceUntil,finishes);
  }};
}

function captureCombatOutro(root,events) {
  const mat=root.querySelector('.combat-board-cell .tabletop-mat');
  if (!mat) return null;
  const clone=mat.cloneNode(true), box=mat.getBoundingClientRect();
  const deaths=new Set(events.filter(event=>event.mode==='death').map(event=>event.from));
  for (const piece of clone.querySelectorAll('[data-event-anchor]')) {
    if (deaths.has(piece.dataset.eventAnchor)) piece.remove();
  }
  const container=document.createElement('div');
  container.className='battlefield combat-board-cell';
  Object.assign(container.style,{left:box.left+'px',width:box.width+'px',height:box.height+'px'});
  container.append(clone);
  return {container,box};
}

export function playPhaseTransition({phase,title,subtitle,act,party,delay=0,instantBlack=false}) {
  outro?.remove();
  const fadeToBlack=instantBlack?0:460, titleIn=220, titleHold=1000, fadeFromBlack=480;
  const veil=document.createElement('div');
  veil.className='motion-act-transition';
  if (act) veil.dataset.act=act;
  veil.setAttribute('aria-hidden','true');
  veil.inert=true;
  const black=document.createElement('div');
  black.className='motion-phase-blackout';
  const titleAt=delay+fadeToBlack;
  const actDuration=party?.length?2*titleIn+titleHold:0;
  veil.append(black);
  if (fadeToBlack) animateMotion(black,[{opacity:0},{opacity:1}],
    {duration:fadeToBlack,delay:titleAt-fadeToBlack,fill:'both',easing:'ease-in-out'});
  if (actDuration) {
    const actCard=document.createElement('div');
    actCard.className='motion-phase-card motion-resume-act';
    const heading=document.createElement('strong');
    heading.className='motion-act-title';
    heading.textContent=`Act ${act}`;
    const portraits=document.createElement('div');
    portraits.className='motion-resume-party';
    for (const hero of party) {
      const tile=document.createElement('div');
      tile.className='hero-tile';
      tile.style.setProperty('--portrait-color',hero.color);
      const image=document.createElement('img');
      image.src=hero.image;
      image.alt='';
      const label=document.createElement('strong');
      label.textContent=hero.name;
      tile.append(image,label);
      portraits.append(tile);
    }
    actCard.append(heading,portraits);
    veil.append(actCard);
    animateMotion(actCard,[{opacity:0},{opacity:1,offset:titleIn/actDuration},
      {opacity:1,offset:1-titleIn/actDuration},{opacity:0}],
    {duration:actDuration,delay:titleAt,fill:'both'});
  }
  const card=document.createElement('div');
  card.className='motion-phase-card';
  card.dataset.navPhase=phase==='formation'?'rewards':phase;
  const heading=document.createElement('strong');
  if (act&&!actDuration) heading.className='motion-act-title';
  heading.textContent=title;
  card.append(heading);
  if (subtitle) {
    const caption=document.createElement('span');
    caption.className='motion-phase-subtitle';
    caption.textContent=subtitle;
    card.append(caption);
  }
  veil.append(card);
  animateMotion(card,[{opacity:0},{opacity:1}],{duration:titleIn,delay:titleAt+actDuration,fill:'both'});
  document.body.append(veil);
  outro=veil;
  const fadeOutAt=titleAt+actDuration+titleIn+titleHold;
  const finish=animateMotion(veil,[{opacity:1},{opacity:0}],
    {duration:fadeFromBlack,delay:fadeOutAt,fill:'both',easing:'ease-in-out'});
  const cleanup=()=>{
    veil.remove();
    if (outro===veil) outro=null;
  };
  return {duration:fadeOutAt+fadeFromBlack,revealAt:fadeOutAt,finished:finish.finished.then(cleanup,cleanup)};
}

export async function waitForCombatOutro(battlefield,holdAfterDeath=false) {
  const animations=[...battlefield.getAnimations({subtree:true}),...(layer?.getAnimations({subtree:true})??[])];
  const settle=animations=>Promise.allSettled(animations.filter(animation=>
    (animation.pending||animation.playState==='running')&&Number.isFinite(animation.effect.getComputedTiming().endTime)
  ).map(animation=>animation.finished));
  const motion=settle(animations);
  const deaths=[...enemyDeathAnimations];
  const hold=holdAfterDeath?(deaths.length?settle(deaths):motion).then(()=>new Promise(resolve=>setTimeout(resolve,1000))):null;
  await Promise.all([motion,hold]);
}

async function revealCombatResult(root,scene,artReady) {
  const heading=root.querySelector('.result h1');
  if (!heading) return;
  const box=heading.getBoundingClientRect();
  const title=heading.cloneNode(true);
  title.removeAttribute('tabindex');
  title.className='motion-result-title';
  Object.assign(title.style,{
    left:box.left+'px',top:box.top+'px',width:box.width+'px',color:getComputedStyle(heading).color
  });
  const black=document.createElement('div');
  black.className='motion-result-black';
  scene.replaceChildren(black,title);
  root.setAttribute('data-result-intro','');
  const centered=`translate(${(innerWidth-box.width)/2-box.left}px,${(innerHeight-box.height)/2-box.top}px) scale(1.12)`;
  const animations=[];
  const animate=(element,frames,timing)=>{
    const animation=animateMotion(element,frames,{fill:'both',...timing});
    animations.push(animation);
    return animation.finished;
  };
  try {
    await Promise.all([
      animate(title,[{transform:centered,opacity:0},
        {transform:centered,opacity:1},{transform:centered,opacity:1}],{duration:700,easing:'ease-out'}),
      Promise.race([artReady,new Promise(resolve=>setTimeout(resolve,1250))])
    ]);
    await animate(black,[{opacity:1},{opacity:0}],{duration:750,easing:'ease-out'});
    const details=root.querySelectorAll(':scope > .top,.adventure-log-dock,.result .eyebrow,.result-details');
    await Promise.all([
      animate(title,[{transform:centered},{transform:'none'}],
        {duration:500,easing:'cubic-bezier(.3,0,.22,1)'}),
      ...[...details].map(element=>animate(element,[{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'}))
    ]);
  } finally {
    title.remove();
    root.removeAttribute('data-result-intro');
    for (const animation of animations) animation.cancel();
  }
}

export async function playCombatEnd(root,reveal,{deaths,final,defeat,onOutro}) {
  const scene=document.createElement('div');
  scene.className='motion-victory-sweep';
  scene.setAttribute('aria-hidden','true');
  document.body.append(scene);
  resultVeil=scene;
  try {
    let artReady;
    if (final) {
      const art=new Image();
      art.src=new URL(`./art/${defeat?'defeat':'victory'}-screen.webp`,import.meta.url).href;
      artReady=art.decode().catch(()=>{});
    }
    await waitForCombatOutro(root,deaths.length>0);
    if (!scene.isConnected) return;
    onOutro?.();
    if (!final&&!defeat) {
      const banner=document.createElement('strong');
      banner.className='motion-combat-won';
      banner.textContent='Combat Won!';
      scene.append(banner);
      await animateMotion(banner,[{opacity:0,scale:'.93'},{opacity:1,scale:'1',offset:.21},
        {opacity:1,offset:.75},{opacity:0,scale:'1.02'}],{duration:1080,fill:'both'}).finished;
    }

    const board=captureCombatOutro(root,deaths);
    const original=root.querySelector('.combat-board-cell');
    const cover=document.createElement('div');
    cover.className='motion-victory-curtain';
    const timing={duration:920,easing:'cubic-bezier(.48,0,.78,.36)',fill:'both'};
    if (board) {
      const {container,box}=board;
      container.classList.add('motion-victory-board');
      const sweep=document.createElement('div');
      sweep.className='motion-victory-track';
      sweep.style.top=box.top+'px';
      sweep.append(cover,container);
      scene.append(sweep);
      original.classList.add('motion-victory-hidden');
      const cx=window.innerWidth/2-(box.left+box.width/2);
      const scale=Math.max(1,window.innerWidth/box.width);
      animateMotion(container,[{transform:'none'},{transform:`translateX(${cx}px) scale(${scale})`}],
        {...timing,duration:timing.duration*.22});
      await animateMotion(sweep,[{translate:'0 0'},{translate:`0 ${window.innerHeight-box.top+1}px`}],timing).finished;
    } else {
      scene.prepend(cover);
      await animateMotion(cover,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],timing).finished;
    }
    await animateMotion(cover,[{backgroundColor:'#15121b'},{backgroundColor:'#000'}],
      {duration:220,fill:'forwards'}).finished;
    clearCombatOutroCards();
    reveal();
    if (final) await revealCombatResult(root,scene,artReady);
  } finally {
    root.querySelector('.motion-victory-hidden')?.classList.remove('motion-victory-hidden');
    scene.remove();
    if (resultVeil===scene) {
      clearCombatOutroCards();
      resultVeil=null;
    }
  }
}
