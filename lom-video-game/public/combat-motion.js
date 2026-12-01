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
    const candidates = selector ? [...document.querySelectorAll(selector)] : [];
    if (actor && zone!=='target') candidates.push(actor);
    for (const element of candidates) {
      const box = element.getBoundingClientRect();
      if (box.width && box.height && box.right>0 && box.left<innerWidth && box.bottom>0 && box.top<innerHeight) {
        positions.set(id,clampedPoint(box.left+box.width/2,box.top+box.height/2));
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
export function stopCombatMotion() {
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

  function animate(item,frames,length,wait,kind) {
    const sprite=document.createElement('img');
    sprite.alt='';
    sprite.className='motion-sprite '+kind;
    sprite.src=path(item.image);
    layer.append(sprite);
    const animation=sprite.animate(frames,{duration:length,delay:wait,fill:'both',easing:'ease-in-out'});
    animation.finished.then(()=>sprite.remove(),()=>sprite.remove());
  }

  const batch=events.slice(-105);
  for (const {mode,from,to,art} of batch) {
    const start=before.get(from)??after.get(from);
    const end=after.get(to)??before.get(to);
    if (!start&&!end) continue;
    const a=start??clampedPoint(end[0],end[1]-58);
    const b=end??clampedPoint(a[0],a[1]+70);
    const back=(from?.startsWith('intention')||to?.startsWith('intention')) ? intentionBack
      : from?.startsWith('energyDeck') ? energyBack : cardBack;
    if (mode==='check') {
      const face=art[0]??cardBack;
      animate(cardBack,[frame(a,'scale(.32)',0,0),frame(center,'rotateY(0deg)',1,.22),
        frame(center,'rotateY(90deg)',1,.33),frame(center,'rotateY(90deg)',0,.34),frame(b,'scale(.25)',0,1)],940,delay,'check');
      animate(face,[frame(center,'rotateY(-90deg)',0,0),frame(center,'rotateY(-90deg)',0,.33),
        frame(center,'rotateY(0deg)',1,.45),frame(center,'rotateY(0deg)',1,.73),frame(b,'scale(.25)',0,1)],940,delay,'check');
      delay+=850;
    } else if (mode.startsWith('shuffle')) {
      for (let fan=-1;fan<=1;fan++) animate(back,[frame(a,'scale(.45)',0,0),
        frame([a[0]+fan*34,a[1]-29],`scale(.7) rotate(${fan*24}deg)`,1,.45),
        frame(a,'scale(.35)',0,1)],340,delay+(fan+1)*38,'card');
      delay+=145;
    } else if (mode==='attack') {
      const lunge=[a[0]+.47*(b[0]-a[0]),a[1]+.47*(b[1]-a[1])];
      animate(art[0]??back,[frame(a,'scale(.72)',0,0),frame(a,'scale(.86)',.94,.23),
        frame(lunge,'scale(1.06)',1,.54),frame(a,'scale(.72)',0,1)],420,delay,'strike');
      delay+=Math.min(230,6300/batch.length);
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
