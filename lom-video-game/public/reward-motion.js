import { imageReady, artFallback, afterImagePaint } from './image-readiness.js';
import { rewardVirtueRack } from './engine.js?v=v556';
import { animateMotion, motionTime, promoteSpotlight } from './combat-motion.js?v=v687';

const hold = 1000;
const arrival = 100;
const claimArrival = 600;
const departure = 380;
const turn = 370;
const cardRatio = 5/7;
const viewEase = 'cubic-bezier(.22,.72,.25,1)';
const visibleAt=(y,clip)=>y>=Math.max(0,clip?.top??0)&&y<=Math.min(innerHeight,clip?.bottom??innerHeight);

export function planRewardMotion(previous, next, seat) {
  if (previous?.phase!=='rewards'||next.phase!=='rewards'||!next.reward?.locked) return null;
  const oldHero=previous.party[seat], hero=next.party[seat];
  const added=hero.deck.filter(card=>!oldHero.deck.some(old=>old.key===card.key));
  if (!previous.reward.locked) {
    const pairs=next.reward.picks[seat].map((col,index)=>{
      const row=index%2;
      return [
        {from:'draft-'+row+','+col+'-ability',to:'c-'+added[index]?.key},
        {from:'draft-'+row+','+col+'-virtue',to:'virtue-'+index}
      ];
    });
    return pairs.length&&pairs.length===added.length?{type:'claim',cards:pairs.flat()}:null;
  }

  const previousRack=rewardVirtueRack(previous.reward,seat);
  const completed=rewardVirtueRack(next.reward,seat).filter((tile,index)=>tile.completed&&!previousRack[index]?.completed);
  if (completed.length!==1) return null;
  const {virtue}=completed[0];
  if (virtue==='Improve') {
    const ability=hero.deck.find(card=>oldHero.deck.some(old=>old.key===card.key&&old.id!==card.id));
    const energy=hero.heroic.findIndex((source,index)=>source.upgraded&&!oldHero.heroic[index]?.upgraded);
    const key=ability?'c-'+ability.key:energy>=0?'e-'+energy:null;
    return key?{type:'improve',cards:[{from:key,to:key}],flip:true}:null;
  }
  const removed=oldHero.deck.find(card=>!hero.deck.some(entry=>entry.key===card.key));
  if (virtue==='Refine'&&removed) return {type:'refine',cards:[{from:'c-'+removed.key}]};
  if (virtue==='Alter'&&removed) {
    return added.length?{type:'alter',cards:[{from:'c-'+removed.key,to:'c-'+added[0].key}],flip:true}
      :{type:'refine',cards:[{from:'c-'+removed.key}]};
  }
  if ((virtue==='Discover'||virtue==='Hone')&&previous.relicDeck.length>next.relicDeck.length) {
    const basic=oldHero.energy.indexOf('basic');
    const replaces=virtue==='Hone'&&basic>=0;
    return {type:virtue.toLowerCase(),cards:[{from:replaces?'r-'+basic:'relic',to:'r-'+(hero.energy.length-1)}],
      removedEnergy:replaces?basic:null,flip:replaces};
  }
  if (virtue==='Add'&&added.length) {
    const source=previous.reward.add?.findIndex((card,index)=>card&&!next.reward.add?.[index])??-1;
    return {type:'add',cards:[{from:source>=0?'add-'+source:'main',to:'c-'+added[0].key}]};
  }
  return null;
}

export function captureRewardCards(root) {
  const cards=new Map();
  const record=(key,element)=>{
    const image=element.querySelector('img')??element;
    const faceBox=image.getBoundingClientRect();
    const box=faceBox.width&&faceBox.height?faceBox:element.getBoundingClientRect();
    if (!box.width||!box.height) return;
    const scroller=element.closest('.reward-deck-list,.virtue-rack');
    const clip=scroller?.getBoundingClientRect();
    const y=box.top+box.height/2;
    cards.set(key,{element,box,clip,scroll:scroller?.scrollTop??0,visible:visibleAt(y,clip),art:image.dataset.localModImage?image.srcset.replace(/ 1x$/,''):image.currentSrc||image.getAttribute('src'),name:element.getAttribute('aria-label')||image.alt||'Card'});
  };
  for (const element of root.querySelectorAll('[data-reward-card]')) record(element.dataset.rewardCard,element);
  for (const pair of root.querySelectorAll('.board-reward')) {
    record('draft-'+pair.dataset.val+'-ability',pair.querySelector('.pair-ability'));
    record('draft-'+pair.dataset.val+'-virtue',pair.querySelector('.pair-virtue'));
  }
  for (const deck of ['main','relic']) {
    const source=root.querySelector(`[data-act="shared-deck"][data-val="${deck}:draw"]`);
    if (source) record(deck,source);
  }
  return cards;
}

export function captureRewardView(root,selector) {
  const view=root.querySelector(selector);
  if (!view) return null;
  const outgoing=view.cloneNode(true);
  const {left,top,width,height}=view.getBoundingClientRect();
  outgoing.classList.add('reward-draft-outgoing');
  outgoing.inert=true;
  outgoing.setAttribute('aria-hidden','true');
  Object.assign(outgoing.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  for (const name of ['.virtue-rack','.reward-deck-list','.reward-draft-layout','.reward-draft']) {
    const source=view.querySelector(name);
    if (source) outgoing.querySelector(name).dataset.restoreScroll=source.scrollTop;
  }
  return outgoing;
}

const slideTime=420;
function slideRewardViews(root,outgoing,incoming,delay=0,duration=slideTime) {
  root.append(outgoing);
  for (const element of outgoing.querySelectorAll('[data-restore-scroll]')) {
    element.scrollTop=Number(element.dataset.restoreScroll);
  }
  const timing={duration,delay,easing:viewEase,fill:'both'};
  return [
    animateMotion(outgoing,[{translate:'0 0'},{translate:'-105vw 0'}],timing),
    animateMotion(incoming,[{translate:'105vw 0'},{translate:'0 0'}],timing)
  ].filter(Boolean);
}

export function playFormationSlide(root,outgoing) {
  const incoming=root.querySelector('main.formation');
  if (!outgoing||!incoming) return null;
  const animations=slideRewardViews(root,outgoing,incoming);
  const cancel=()=>{
    for (const animation of animations) animation.cancel();
    outgoing.remove();
  };
  return {finished:Promise.allSettled(animations.map(animation=>animation.finished)).then(cancel),cancel};
}

function centeredCards(cards) {
  const count=cards.length;
  const gap=Math.min(12,innerWidth*.027);
  if (count===1) {
    const width=Math.min(250,innerWidth*.55,innerHeight*.63*cardRatio);
    return [{left:(innerWidth-width)/2,top:(innerHeight-width/cardRatio)/2,width,height:width/cardRatio}];
  }
  // Keep each pair together. On narrow screens let a four-pair draft use two rows.
  const pairs=count/2;
  const columns=innerWidth<580?Math.min(2,pairs):pairs;
  const rows=Math.ceil(pairs/columns);
  const width=Math.min(214,(innerWidth-32-(columns-1)*gap)/columns,
    (innerHeight*.78-(2*rows-1)*gap)/(rows*(1+1/cardRatio)));
  const rowHeight=width*(1+1/cardRatio)+2*gap;
  const top=(innerHeight-rows*rowHeight+gap)/2;
  return cards.map((_,index)=>{
    const pair=Math.floor(index/2),row=Math.floor(pair/columns);
    const rowColumns=Math.min(columns,pairs-row*columns);
    const left=(innerWidth-rowColumns*width-(rowColumns-1)*gap)/2;
    const virtue=index%2===1;
    return {left:left+(pair%columns)*(width+gap),top:top+row*rowHeight+(virtue?width/cardRatio+gap:0),width,
      height:virtue?width:width/cardRatio};
  });
}

function restingPose(box,center){
  if (!box) return pose(center,center,.52);
  const x=box.left+(box.width-center.width)/2;
  const y=Math.max(18,Math.min(innerHeight-18,box.top+box.height/2))-center.height/2;
  return pose({left:x,top:y},center,Math.min(1.5,box.width/center.width));
}
const pose=(point,center,scale=1)=>`translate(${point.left-center.left}px,${point.top-center.top}px) scale(${scale})`;

function rewardFace(src) {
  const image=document.createElement('img');
  image.src=src;
  image.alt='';
  return image;
}

function deckScrollTarget(cards,plan,list) {
  if (!list) return null;
  const destinations=plan.cards.map(card=>cards.get(card.to)).filter(card=>card?.element.closest('.reward-deck-list')===list);
  if (!destinations.length) return null;
  const view=list.getBoundingClientRect();
  const top=Math.min(...destinations.map(card=>card.box.top));
  const bottom=Math.max(...destinations.map(card=>card.box.bottom));
  if (top>=view.top&&bottom<=view.bottom) return null;
  const center=bottom-top<=list.clientHeight?(top+bottom)/2:bottom-list.clientHeight/2;
  const from=list.scrollTop;
  const to=Math.max(0,Math.min(list.scrollHeight-list.clientHeight,from+center-view.top-list.clientHeight/2));
  if (Math.abs(to-from)<1) return null;
  const distance=to-from;
  for (const card of cards.values()) {
    if (card.element.closest('.reward-deck-list')!==list) continue;
    const {left,top,width,height}=card.box;
    card.box=new DOMRect(left,top-distance,width,height);
    card.scroll=to;
    card.visible=visibleAt(card.box.top+height/2,card.clip);
  }
  return {list,from,to};
}

function animateDeckScroll({list,from,to},wait) {
  const duration=520;
  const marker=animateMotion(list,[{},{}],{duration,delay:wait});
  let frame;
  function tick() {
    const elapsed=(marker.currentTime??0)-motionTime(wait);
    if (elapsed>=0) {
      const progress=Math.min(1,elapsed/motionTime(duration));
      const eased=progress*progress*(3-2*progress);
      list.scrollTop=from+(to-from)*eased;
    }
    if (marker.playState==='running'||marker.pending) frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  marker.finished.then(()=>{
    cancelAnimationFrame(frame);
    list.scrollTop=to;
  },()=>cancelAnimationFrame(frame));
  return marker;
}

export function playRewardMotion(root,plan,before,options={}) {
  if (!['alter','hone','discover','add'].includes(plan.type)) {
    return playReadyRewardMotion(root,plan,before,options,captureRewardCards(root),null);
  }
  const controller=new AbortController(),signal=controller.signal;
  const staging=document.createElement('div');
  staging.className='reward-art-preparing';
  staging.style.cssText='position:fixed;visibility:hidden;pointer-events:none;inset:0';
  staging.setAttribute('aria-hidden','true');
  const destinations=plan.cards.map(({to})=>root.querySelector(`[data-reward-card="${CSS.escape(to??'')}"]`)).filter(Boolean);
  for (const element of destinations) element.classList.add('reward-motion-destination');
  document.body.append(staging);
  let playback;
  const finished=(async()=>{
    // Local art overrides are applied by a MutationObserver. Read the actual URLs after it runs.
    await Promise.resolve();
    if (signal.aborted) return;
    const after=captureRewardCards(root),prepared=new Map(),jobs=[];
    const prepare=(src,label)=>{
      const image=rewardFace(src);
      staging.append(image);
      const pool=prepared.get(src)??[];pool.push(image);prepared.set(src,pool);
      jobs.push(imageReady(image,{signal}).then(async ok=>{
        if (!ok&&!signal.aborted) {artFallback(image,label);await imageReady(image,{signal,timeout:150});}
      }));
    };
    for (const {from,to} of plan.cards) {
      const source=before.get(from),destination=after.get(to);
      if (!source?.art&&!destination?.art) continue;
      const art=destination?.art??source.art,label=destination?.name??source?.name;
      if (plan.type==='refine') {prepare(source.art,source.name);prepare(source.art,source.name);}
      else {
        prepare(plan.flip&&source?.art?source.art:art,plan.flip?source?.name:label);
        if (plan.flip) prepare(art,label);
      }
      const image=destination?.element.querySelector('img');
      if (image) jobs.push(imageReady(image,{signal}).then(async ok=>{
        if (!ok&&!signal.aborted) {artFallback(image,label);await imageReady(image,{signal,timeout:150});}
      }));
    }
    await Promise.all(jobs);
    await afterImagePaint(signal);
    if (signal.aborted||!root.isConnected) return;
    playback=playReadyRewardMotion(root,plan,before,options,after,prepared);
    staging.remove();
    await playback?.finished;
  })().finally(()=>{
    staging.remove();
    for (const element of destinations) element.classList.remove('reward-motion-destination');
  });
  return {finished,cancel(){controller.abort();playback?.cancel();staging.remove();options.outgoing?.remove();
    for (const element of destinations) element.classList.remove('reward-motion-destination');}};
}

function playReadyRewardMotion(root, plan, before, {delay=0,outgoing}={},after,prepared) {
  const face=src=>prepared?prepared.get(src)?.shift():rewardFace(src);
  const scroll=deckScrollTarget(after,plan,root.querySelector('.reward-deck-list'));
  const cards=plan.cards.map(({from,to})=>({source:before.get(from),destination:after.get(to)}));
  if (!cards.length||cards.some(card=>!card.source?.art&&!card.destination?.art)) return null;
  if (plan.type==='refine'&&!cards[0].source) return null;
  const scene=document.createElement('div');
  scene.className='reward-motion';
  scene.dataset.effect=plan.type;
  scene.setAttribute('aria-hidden','true');
  document.body.append(scene);
  if (plan.type!=='refine') promoteSpotlight(scene,delay);
  const animations=[];
  const hidden=[];
  const play=(element,frames,duration,wait=0,easing=viewEase)=>{
    animations.push(animateMotion(element,frames,{duration,delay:delay+wait,easing,fill:'both'}));
  };
  const handoff=plan.type==='claim'&&outgoing;
  const approach=plan.type==='claim'?claimArrival:arrival;
  const dimLead=handoff?90:0;
  const startAt=handoff?dimLead:outgoing?slideTime:0;
  if (outgoing) {
    if (handoff) {
      const movingPairs=new Set(cards.map(({source})=>source?.element.closest('.board-reward')?.dataset.val));
      for (const pair of outgoing.querySelectorAll('.board-reward')) {
        if (movingPairs.has(pair.dataset.val)) pair.classList.add('reward-motion-destination');
      }
    }
    animations.push(...slideRewardViews(root,outgoing,root.querySelector('main.rewards'),delay+dimLead,handoff?approach:slideTime));
  }
  const sprite=(box)=>{
    const card=document.createElement('div');
    card.className='reward-motion-card';
    Object.assign(card.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    scene.append(card);
    return card;
  };
  let reflowAt;
  if (plan.type==='refine') {
    const {source}=cards[0];
    const card=sprite(source.visible?source.box:centeredCards(cards)[0]);
    const upper=face(source.art),lower=face(source.art);
    upper.className='reward-cut-upper';
    lower.className='reward-cut-lower';
    const slash=document.createElement('span');
    slash.className='reward-cut-line';
    slash.style.rotate=Math.atan2(card.offsetHeight*.7,card.offsetWidth)*180/Math.PI+'deg';
    card.append(upper,lower,slash);
    play(slash,[{opacity:0,scale:'0 1'},{opacity:1,scale:'1 1',offset:.55},{opacity:0,scale:'1 1'}],250);
    play(upper,[{opacity:1,transform:'none'},{opacity:0,transform:'translate(12px,-17px) rotate(3deg)'}],335,140);
    play(lower,[{opacity:1,transform:'none'},{opacity:0,transform:'translate(-12px,19px) rotate(-3deg)'}],335,140);
    reflowAt=475;
  } else {
    const dim=document.createElement('div');
    dim.className='reward-motion-dim';
    scene.append(dim);
    const centeredAt=approach+(plan.flip?turn:0);
    reflowAt=centeredAt+hold;
    const finish=reflowAt+departure;
    const dimDuration=dimLead+finish;
    play(dim,[{opacity:0},{opacity:1,offset:(dimLead||approach)/dimDuration},
      {opacity:1,offset:(dimLead+reflowAt)/dimDuration},{opacity:0}],dimDuration,handoff?0:startAt,'linear');
    if (scroll) animations.push(animateDeckScroll(scroll,delay+startAt+centeredAt+100));
    const centers=centeredCards(cards);
    cards.forEach(({source,destination},index)=>{
      const center=centers[index];
      if (plan.caption) {
        center.height=center.width;
        center.top=(innerHeight-center.height-46)/2;
      }
      const card=sprite(center);
      const newArt=destination?.art??source.art;
      const oldArt=plan.flip&&source?.art?source.art:newArt;
      card.append(face(oldArt));
      if (destination) {
        destination.element.classList.add('reward-motion-destination');
        hidden.push(destination.element);
      }
      const start=restingPose(source?.box,center);
      const end=restingPose(destination?.box,center);
      play(card,[{transform:start,opacity:source?.visible?1:0},
        {transform:pose(center,center),opacity:1,offset:approach/finish,easing:'linear'},
        {transform:pose(center,center),opacity:1,offset:reflowAt/finish,easing:viewEase},
        {transform:end,opacity:destination?.visible?1:0}],finish,startAt,'linear');
      if (plan.flip) {
        const oldFace=card.firstChild, nextFace=face(newArt);
        card.append(nextFace);
        play(oldFace,[{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],turn/2,startAt+approach,'ease-in');
        play(nextFace,[{transform:'rotateY(-90deg)'},{transform:'rotateY(0deg)'}],turn/2,startAt+approach+turn/2,'ease-out');
      }
      if (plan.caption) {
        const caption=document.createElement('p');
        caption.className='reward-motion-caption';
        caption.textContent=plan.caption;
        caption.style.top=center.top+center.height+12+'px';
        scene.append(caption);
        play(caption,[{opacity:0},{opacity:0,offset:approach/finish},{opacity:1,offset:(approach+100)/finish},
          {opacity:1,offset:reflowAt/finish},{opacity:0,offset:(reflowAt+130)/finish},{opacity:0}],finish,startAt,'linear');
      }
    });
  }
  for (const [key,card] of after) {
    if (!key.startsWith('c-')&&!key.startsWith('r-')&&!key.startsWith('e-')) continue;
    if (hidden.includes(card.element)) continue;
    // Hone removes the first Basic Energy, so later Energy slots inherit the preceding index.
    const index=key.startsWith('r-')?Number(key.slice(2)):-1;
    const oldKey=plan.removedEnergy!=null&&index>=plan.removedEnergy?'r-'+(index+1):key;
    const previous=before.get(oldKey);
    if (!previous) continue;
    const oldTop=previous.box.top+previous.scroll-card.scroll;
    if (!card.visible&&!visibleAt(oldTop+previous.box.height/2,card.clip)) continue;
    const x=previous.box.left-card.box.left,y=oldTop-card.box.top;
    if (Math.abs(x)<1&&Math.abs(y)<1) continue;
    play(card.element,[{translate:`${x}px ${y}px`},{translate:'0 0'}],300,startAt+reflowAt);
  }
  let cleaned=false;
  const clean=()=>{
    if (cleaned) return;
    cleaned=true;
    for (const animation of animations) animation.cancel();
    for (const element of hidden) element.classList.remove('reward-motion-destination');
    outgoing?.remove();
    scene.remove();
  };
  const finished=Promise.allSettled(animations.map(animation=>animation.finished)).then(clean);
  return {finished,cancel:clean};
}
