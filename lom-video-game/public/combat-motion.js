const selectorForPile = {
  hand: '.hand',
  energy: '.energy-area',
  played: '.play-area .resource-cards, .in-play-preview-trigger, .piles'
};
const clampedPoint = (x,y) => [
  Math.min(innerWidth-24,Math.max(24,x)),
  Math.min(innerHeight-35,Math.max(35,y))
];

export function captureCombatAnchors(events) {
  const positions = new Map();
  const ids = new Set(events.flatMap(event=>[event.from,event.to]).filter(Boolean));
  for (const id of ids) {
    const [zone, seat, offset] = id.split(':');
    const displayed = document.querySelector(`[data-act="view-pile"][data-val="draw:${seat}"]`);
    const actor = document.querySelector(`[data-event-anchor="hero:${seat}"]`);
    const selector = zone==='hero'||zone==='target' ? `[data-event-anchor="${CSS.escape(id)}"]`
      : zone==='intention' ? `.intention-${CSS.escape(seat)}-${offset}`
      : zone==='intention-deck' ? '.intention-pile'
      : zone==='main' ? `[data-act="shared-deck"][data-val="${id}"]`
      : zone==='curse' ? '.curse-tracker'
      : displayed ? selectorForPile[zone]??`[data-act="view-pile"][data-val="${id}"]`
      : null;
    const precise = document.querySelector(`[data-motion-slot="${CSS.escape(id)}"]`);
    const candidates = selector ? [...document.querySelectorAll(selector)] : [];
    if (precise) candidates.unshift(precise);
    if (actor && zone!=='target') candidates.push(actor);
    for (const element of candidates) {
      const sprite=element===precise||zone==='intention'?element.querySelector('img')??element:element;
      const artBox=sprite.getBoundingClientRect();
      const box=artBox.width&&artBox.height?artBox:element.getBoundingClientRect();
      if (box.width && box.height && box.right>0 && box.left<innerWidth && box.bottom>0 && box.top<innerHeight) {
        const exact=element===precise||zone==='intention';
        positions.set(id,{point:clampedPoint(box.left+box.width/2,box.top+box.height/2),box,element:exact?element:null,anchor:element});
        break;
      }
    }
  }
  return positions;
}

const cardBack = {image:'/assets/back/main'};
const intentionBack = {image:'/assets/back/intention'};
const energyBack = {image:'/assets/back/energy'};
const translate = ([x,y]) => `translate(${x}px,${y}px)`;
const frame = (point, pose, opacity, offset) => ({
  transform:`${translate(point)} translate(-50%,-50%) ${pose}`,opacity,offset
});

let layer;
let availableAt=0;
const staged=new Set();
const stagedHP=new Map();
export function stopCombatMotion() {
  for (const element of staged) element.classList.remove('motion-arriving');
  staged.clear();
  for (const [node,value] of stagedHP) node.textContent=value;
  stagedHP.clear();
  layer?.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  layer?.remove();
  layer=null;
  availableAt=0;
}

export function playCombatMotion(events,before,after,path) {
  if (!layer?.isConnected) {
    layer=document.createElement('div');
    layer.className='combat-motion';
    layer.setAttribute('aria-hidden','true');
    document.body.append(layer);
  }
  let delay=Math.min(400,Math.max(0,availableAt-performance.now()));
  const center = [innerWidth*.5,innerHeight*.45];

  function animate(item,frames,length,wait,kind,width,onEnd) {
    const sprite=document.createElement('img');
    sprite.alt='';
    sprite.className='motion-sprite '+kind;
    sprite.src=path(item.image);
    if (width) sprite.style.width=width+'px';
    layer.append(sprite);
    const animation=sprite.animate(frames,{duration:length,delay:wait,fill:'both',easing:'ease-in-out'});
    const done=()=>{sprite.remove();onEnd?.();};
    animation.finished.then(done,done);
  }

  const batch=events.slice(-140);
  const finalHP=new Map(batch.filter(event=>event.mode==='hp').map(event=>[event.from,event.art[0]]));
  for (const {mode,from,to,art} of batch) {
    const start=before.get(from)??after.get(from);
    const end=after.get(to)??before.get(to);
    if (!start&&!end) continue;
    const a=start?.point??(mode==='reward-deal'?center:clampedPoint(end.point[0],end.point[1]-58));
    const b=end?.point??clampedPoint(a[0],a[1]+70);
    const back=(from?.startsWith('intention')||to?.startsWith('intention')) ? intentionBack
      : from?.startsWith('energyDeck') ? energyBack : cardBack;

    if (mode==='hp') {
      const endingAnchor=after.get(from)?.anchor;
      const value=endingAnchor?.querySelector('.mat-hp,.tray-hp,.health span');
      const change=art[0];
      if (!value||!change) continue;
      if (!stagedHP.has(value)) {
        stagedHP.set(value,value.textContent);
        value.textContent=value.textContent.replace(/^\d+/,String(change.previous));
      }
      const label=document.createElement('span');
      label.className='motion-hp';
      label.textContent=change.label;
      Object.assign(label.style,{left:a[0]+'px',top:(start.box.top+15)+'px'});
      layer.append(label);
      const hit=label.animate([{opacity:0},{opacity:1,offset:.3},{opacity:0}],
        {duration:360,delay,fill:'both'});
      hit.finished.then(()=>{
        if (stagedHP.has(value)) {
          if (finalHP.get(from)===change) {
            value.textContent=stagedHP.get(value);
            stagedHP.delete(value);
          } else value.textContent=value.textContent.replace(/^\d+/,String(change.hp));
        }
        label.remove();
      },()=>label.remove());
    } else if (mode==='enemy-step' && start) {
      const focus=document.createElement('div');
      const {left,top,width,height}=start.box;
      focus.className='motion-enemy-focus';
      Object.assign(focus.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      const label=document.createElement('span');
      label.textContent=[art[0]?.label,art[0]?.name].filter(Boolean).join(' · ');
      focus.append(label);
      layer.append(focus);
      const length=art[0]?.label==='Attack'?425:260;
      const animation=focus.animate([{opacity:0},{opacity:1,offset:.16},{opacity:1,offset:.82},{opacity:0}],
        {duration:length,delay,fill:'both'});
      animation.finished.then(()=>focus.remove(),()=>focus.remove());
      delay+=art[0]?.label==='Attack'?70:length;
    } else if (mode==='deal'||mode==='reward-deal') {
      const destination=end?.element;
      if (destination) {
        staged.add(destination);
        destination.classList.add('motion-arriving');
      }
      const width=destination?end.box.width:undefined;
      const finish=()=>{
        if (!destination) return;
        destination.classList.remove('motion-arriving');
        staged.delete(destination);
      };
      const arc=clampedPoint((a[0]+b[0])/2,(a[1]+b[1])/2-22);
      animate(art[0]??back,[frame(a,'scale(.3)',0,0),
        frame(arc,'scale(.75)',1,.47),frame(b,'scale(1)',1,1)],300,delay,'placement',width,finish);
      delay+=mode==='reward-deal'?40:65;
    } else if (mode==='return-intention') {
      const duration=235;
      animate(art[0]??back,[frame(a,'scale(1)',1,0),frame(a,'scale(1)',1,delay/(delay+duration)),
        frame(b,'scale(.45)',0,1)],delay+duration,0,'placement',start?.box.width);
      delay+=165;
    } else if (mode==='check') {
      const face=art[0]??cardBack;
      const duration=1150;
      animate(cardBack,[frame(a,'scale(.32)',0,0),frame(center,'rotateY(0deg)',1,.2),
        frame(center,'rotateY(90deg)',1,.31),frame(center,'rotateY(90deg)',0,.32)],duration,delay,'check');
      animate(face,[frame(center,'rotateY(-90deg)',0,0),frame(center,'rotateY(-90deg)',0,.31),
        frame(center,'rotateY(0deg)',1,.42),frame(center,'rotateY(0deg)',1,.8),frame(b,'scale(.25)',0,1)],duration,delay,'check');
      if (face.verdict) {
        const label=document.createElement('span');
        label.className=`motion-hit-result ${face.verdict}`;
        label.textContent=face.verdict==='mixed'?'Hit! · Miss!':face.verdict==='hit'?'Hit!':'Miss!';
        const stamp=[center[0],center[1]-Math.min(52,innerHeight*.07)];
        layer.append(label);
        const result=label.animate([frame(stamp,'scale(.8)',0,0),frame(stamp,'scale(.8)',0,.4),
          frame(stamp,'scale(1)',1,.47),frame(stamp,'scale(1)',1,.76),frame(stamp,'scale(1)',0,.8)],{duration,delay,fill:'both'});
        result.finished.then(()=>label.remove(),()=>label.remove());
      }
      delay+=1050;
    } else if (mode.startsWith('shuffle')) {
      for (let fan=-1;fan<=1;fan++) animate(back,[frame(a,'scale(.45)',0,0),
        frame([a[0]+fan*34,a[1]-29],`scale(.7) rotate(${fan*24}deg)`,1,.45),
        frame(a,'scale(.35)',0,1)],340,delay+(fan+1)*38,'card');
      delay+=145;
    } else if (mode==='attack') {
      const lunge=[a[0]+.47*(b[0]-a[0]),a[1]+.47*(b[1]-a[1])];
      animate(art[0]??back,[frame(a,'scale(.72)',0,0),frame(a,'scale(.86)',.94,.23),
        frame(lunge,'scale(1.06)',1,.54),frame(a,'scale(.72)',0,1)],420,delay,'strike');
      delay+=420;
    } else {
      const icons=mode==='gain'||mode==='spend';
      const items=art.length?art:[back];
      items.forEach((item,index)=>{
        const arc=clampedPoint((a[0]+b[0])/2+index*10,(a[1]+b[1])/2-(icons?9:32));
        animate(item,[frame(a,'scale(.38)',0,0),frame(arc,'scale(1)',1,.55),
          frame(b,'scale(.42)',0,1)],icons?360:430,delay+index*65,icons?'token':'card');
      });
      delay+=Math.min(150,5200/batch.length);
    }
  }
  availableAt=performance.now()+delay;
}

export function playRewardDeal(board,path) {
  const images=[...board.querySelectorAll('.pair-ability,.pair-virtue')];
  const positions=new Map();
  const events=images.flatMap((element,index)=>{
    const box=element.getBoundingClientRect();
    if (!box.width||!box.height||box.right<0||box.left>innerWidth||box.bottom<0||box.top>innerHeight) return [];
    const id='reward:'+index;
    positions.set(id,{point:clampedPoint(box.left+box.width/2,box.top+box.height/2),box,element});
    return [{mode:'reward-deal',from:element.classList.contains('pair-ability')?'main:draw':null,to:id,art:[{image:element.getAttribute('src')}]}];
  });
  playCombatMotion(events,captureCombatAnchors(events),positions,path);
}
