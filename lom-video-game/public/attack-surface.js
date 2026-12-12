import { drawCardAttack, SWORD_FLIGHT_MS } from './card-attack-fx.js?v=v700';

const maxPixels=2_500_000;
const wakeLead=32;

// One viewport-sized surface per combat. Pixels outside the viewport cannot be seen.
export function createAttackSurface(layer) {
  const canvas=document.createElement('canvas');
  canvas.className='motion-card-attack';
  const context=canvas.getContext('2d');
  if (!context) return null;
  layer.append(canvas);
  let ratioX=1,ratioY=1,frame=0,timer=0,painted=false;
  let shots=[];
  function resize() {
    const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight);
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(maxPixels/(width*height)),4096/Math.max(width,height));
    const pixelsWide=Math.max(1,Math.floor(width*ratio)),pixelsHigh=Math.max(1,Math.floor(height*ratio));
    ratioX=pixelsWide/width;
    ratioY=pixelsHigh/height;
    if (canvas.width===pixelsWide&&canvas.height===pixelsHigh) return;
    canvas.width=pixelsWide;
    canvas.height=pixelsHigh;
    // Touch the backing store during entry, before a projectile has a deadline.
    context.fillRect(0,0,1,1);
    context.clearRect(0,0,1,1);
    painted=false;
  }
  function schedule() {
    clearTimeout(timer);
    if (frame||!shots.length) return;
    const wait=Math.min(...shots.map(shot=>shot.start))-performance.now()-wakeLead;
    if (wait>0) timer=setTimeout(schedule,wait);
    else frame=requestAnimationFrame(paint);
  }
  function paint(time) {
    frame=0;
    if (painted) {
      context.resetTransform();
      context.clearRect(0,0,canvas.width,canvas.height);
      painted=false;
    }
    shots=shots.filter(shot=>time<shot.start+shot.duration);
    context.setTransform(ratioX,0,0,ratioY,0,0);
    for (const {options,start,duration} of shots) {
      if (time<=start) continue;
      options.elapsedMs=(time-start)/duration*SWORD_FLIGHT_MS;
      painted=drawCardAttack(context,options)||painted;
    }
    schedule();
  }
  function play(options,start,duration) {
    if (context.isContextLost?.()||!drawCardAttack(context,options)) return false;
    resize();
    shots.push({options,start,duration});
    schedule();
    return true;
  }
  // Exercise real drawing paths without queuing a shot, playing sounds or
  // leaving pixels on screen. Yield between families during the title.
  async function warm(families,signal) {
    const deadline=performance.now()+500;
    for (const cardHero of families) {
      if (performance.now()>deadline||signal.aborted||shots.length||!canvas.isConnected||context.isContextLost?.()) return;
      const options={cardHero,from:{x:40,y:180},to:{x:320,y:80}};
      try {
        for (const elapsedMs of [135,232]) drawCardAttack(context,{...options,elapsedMs});
      } catch { return; }
      finally {
        context.resetTransform();
        context.clearRect(0,0,canvas.width,canvas.height);
      }
      if (!document.hidden) await new Promise(resolve=>setTimeout(resolve,16));
    }
  }
  function dispose() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    shots=[];
    window.removeEventListener('resize',resize);
    canvas.remove();
  }
  resize();
  window.addEventListener('resize',resize);
  return {play,warm,dispose};
}
