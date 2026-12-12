import { routeVotePercent } from "./route-vote.js";
import { animateMotion, motionTime } from './combat-motion.js?v=v684';
import { sound } from './audio.js?v=v684';

function hexContact(animation,tile) {
  animation.finished.then(()=>{ if (tile.isConnected) sound('hex'); },()=>{});
}

const standardMotion = {easing:'ease-out',fill:'both'};

function flipHex(tile, delay) {
  const back=tile.querySelector('.map-face-back');
  if (!back) return 0;
  const front=tile.querySelector('.map-face-front');
  const flip=animateMotion(back,[{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],{...standardMotion,duration:180,delay});
  hexContact(flip,tile);
  const turn=animateMotion(front,[{opacity:0,transform:'rotateY(-90deg)'},{opacity:1,transform:'rotateY(0deg)'}],
    {...standardMotion,duration:220,delay:delay+180});
  turn.finished.then(()=>{
    back.remove();
    turn.cancel();
  },()=>{});
  return delay+400;
}

function fadeScene(scene, delay) {
  const fade=animateMotion(scene,[{opacity:1},{opacity:0}],{...standardMotion,duration:180,delay});
  fade.finished.then(()=>scene.remove(),()=>scene.remove());
  return delay+180;
}

export function playMapReveal(board, creating, startDelay=0) {
  if (!board) return;
  const flips=mat=>[...mat.querySelectorAll('.map-face-back')].map(face=>face.closest('.map-hex')).reverse();
  if (!creating) {
    flips(board).forEach((tile,index)=>flipHex(tile,index*100));
    return;
  }

  const scene=document.createElement('div');
  scene.className='map-motion-scene map-creation';
  scene.inert=true;
  scene.setAttribute('aria-hidden','true');
  scene.style.background=getComputedStyle(board.closest('#app')).background;
  scene.style.backgroundColor='#101319';
  const stage=document.createElement('div');
  stage.className='map-creation-stage';
  const overview=board.cloneNode(true);
  stage.append(overview);
  scene.append(stage);
  document.body.append(scene);
  const card=overview.querySelector('.map-card');
  const bounds=card.getBoundingClientRect();
  animateMotion(card,[
    {opacity:0,transform:`translate(${innerWidth/2-bounds.x-bounds.width/2}px,${innerHeight/2-bounds.y-bounds.height/2}px) scale(3.1) rotateY(-90deg)`},
    {opacity:1,transform:`translate(${innerWidth/2-bounds.x-bounds.width/2}px,${innerHeight/2-bounds.y-bounds.height/2}px) scale(3.1) rotateY(0deg)`,offset:.48},
    {opacity:1,transform:'none'}
  ],{...standardMotion,duration:680,delay:startDelay});
  setTimeout(()=>{ if (card.isConnected) sound('transfer'); },motionTime(startDelay+680*.48));
  const tiles=[...overview.querySelectorAll('.map-start,.map-hex')].sort((a,b)=>b.offsetTop-a.offsetTop||a.offsetLeft-b.offsetLeft);
  tiles.forEach((tile,index)=>{
    const x=card.offsetLeft+card.offsetWidth/2-tile.offsetLeft-tile.offsetWidth/2;
    const y=card.offsetTop+card.offsetHeight/2-tile.offsetTop-tile.offsetHeight/2;
    const landing=animateMotion(tile,[{opacity:0,transform:`translate(${x}px,${y}px) scale(.35) rotate(-13deg)`},
      {opacity:1,transform:'none'}],{...standardMotion,duration:380,delay:startDelay+610+index*64});
    hexContact(landing,tile);
  });
  const revealAt=startDelay+610+Math.max(0,tiles.length-1)*64+285;
  const finished=Math.max(revealAt,...flips(overview).map((tile,index)=>flipHex(tile,revealAt+index*100)));
  const campfire=overview.querySelector('.map-campfire');
  animateMotion(campfire,[{opacity:0,transform:'translateY(-56px) scale(.55)'},
    {opacity:1,transform:'translateY(0) scale(1.16)',offset:.77},{opacity:1,transform:'none'}],
  {...standardMotion,duration:310,delay:finished});
  // The overview has played the flips. Leave the live map on its revealed face.
  board.querySelectorAll('.map-face-back').forEach(face=>face.remove());
  const initial=overview.getBoundingClientRect();
  const destination=board.getBoundingClientRect();
  const viewport=board.parentElement.getBoundingClientRect();
  const glide={...standardMotion,delay:finished+450,duration:1200,easing:'cubic-bezier(.4,0,.2,1)'};
  animateMotion(overview,[
    {transform:'none'},
    {transform:`translate(${destination.left-initial.left}px,${destination.top-initial.top}px) scale(${destination.width/initial.width})`}
  ],glide);
  animateMotion(stage,[
    {clipPath:'inset(0px)'},
    {clipPath:`inset(${viewport.top}px ${innerWidth-viewport.right}px ${innerHeight-viewport.bottom}px ${viewport.left}px)`}
  ],glide);
  fadeScene(scene,glide.delay+glide.duration);
}

export function captureMapTravel(root, targetId) {
  const window=root.querySelector('main [data-map-scroll="route"]');
  const mat=window?.querySelector('.map-mat');
  const target=mat?.querySelector(`[data-val="${CSS.escape(targetId)}"]`);
  const source=mat?.querySelector('.map-campfire');
  if (!source||!target) return null;
  const box=window.getBoundingClientRect();
  const bounds=mat.getBoundingClientRect();
  return {mat:mat.cloneNode(true),box,source,width:bounds.width,left:bounds.left-box.left,top:bounds.top-box.top,
    x:target.offsetLeft+target.offsetWidth/2-source.offsetLeft-source.offsetWidth/2,
    y:target.offsetTop+target.offsetHeight/2-source.offsetTop-source.offsetHeight/2};
}

export function playMapTravel(scene,{hold=false}={}) {
  if (!scene) return null;
  const veil=document.createElement('div');
  veil.className='map-motion-scene map-travel';
  veil.inert=true;
  veil.setAttribute('aria-hidden','true');
  const window=document.createElement('div');
  window.className='map-travel-window';
  const {box,mat,width,left,top,x,y,source}=scene;
  Object.assign(window.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
  Object.assign(mat.style,{width:width+'px',left:left+'px',top:top+'px'});
  mat.querySelectorAll('.map-face-back').forEach(face=>face.remove());
  window.append(mat);
  veil.append(window);
  document.body.append(veil);
  source.classList.add('map-campfire-in-flight');
  animateMotion(mat.querySelector('.map-campfire'),[
    {transform:'none'},
    {transform:`translate(${x*.54}px,${y*.54-16}px) scale(1.2)`,offset:.55},
    {transform:`translate(${x}px,${y}px)`}
  ],{...standardMotion,duration:510});
  const remove=()=>{
    veil.remove();
    source.classList.remove('map-campfire-in-flight');
  };
  if (hold) return {duration:590,remove};
  const fade=animateMotion(veil,[{opacity:1},{opacity:0}],{...standardMotion,duration:180,delay:590});
  fade.finished.then(remove,remove);
  return {duration:770,remove};
}

export function playRouteRoll(roll,{reduced=false}={}) {
  const scene=document.createElement('aside');
  scene.className='route-roll';
  const plate=document.createElement('section');
  plate.className='route-roll-panel';
  const title=document.createElement('h2');
  title.textContent='Route Roll';
  const choices=document.createElement('ol');
  choices.className='route-roll-choices';
  const meter=document.createElement('div');
  meter.className='route-roll-meter';
  meter.setAttribute('aria-hidden','true');
  let winnerRow,winnerLabel;
  for (const {id,count,label} of roll.choices) {
    const row=document.createElement('li');
    const name=document.createElement('span');
    name.textContent=label;
    const chance=document.createElement('strong');
    chance.textContent=routeVotePercent(count,roll.total);
    row.append(name,chance);
    choices.append(row);
    const segment=document.createElement('span');
    segment.style.flexGrow=String(count);
    meter.append(segment);
    if (id===roll.winner) {winnerRow=row;winnerLabel=label;}
  }
  const marker=document.createElement('i');
  meter.append(marker);
  const result=document.createElement('p');
  result.className='route-roll-result';
  result.setAttribute('role','status');
  result.textContent='Choosing a route…';
  plate.append(title,choices,meter,result);
  scene.append(plate);
  document.body.append(scene);
  const landing=(roll.ticket+.5)*100/roll.total;
  const reveal=()=>{
    marker.style.left=landing+'%';
    winnerRow?.classList.add('route-roll-winner');
    result.textContent='Traveling to '+winnerLabel;
  };
  const spin=reduced?null:animateMotion(marker,[
    {left:'0%'},{left:'100%',offset:.44},{left:'0%',offset:.71},{left:landing+'%'}
  ],{duration:850,easing:'ease-in-out',fill:'forwards'});
  let timer;
  const finished=Promise.resolve(spin?.finished).then(()=>{
    if (!scene.isConnected) return;
    reveal();
    return new Promise(resolve=>{timer=setTimeout(resolve,reduced?650:550);});
  },()=>{});
  return {finished,remove(){clearTimeout(timer);spin?.cancel();scene.remove();}};
}
