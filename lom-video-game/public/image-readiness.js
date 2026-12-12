// Decode the actual node that will be shown, with a bounded presentation wait.
export function imageReady(image,{timeout=2500,signal}={}) {
  if (signal?.aborted) return Promise.resolve(false);
  image.loading='eager';
  image.fetchPriority='high';
  return new Promise(resolve=>{
    let timer,done=false;
    const finish=ok=>{
      if (done) return;
      done=true; clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
      image.removeEventListener('load',loaded);image.removeEventListener('error',failed);
      resolve(Boolean(ok)&&!signal?.aborted);
    };
    const abort=()=>finish(false),failed=()=>finish(false);
    const loaded=()=>finish(image.naturalWidth>0);
    signal?.addEventListener('abort',abort,{once:true});
    timer=setTimeout(failed,timeout);
    if (typeof image.decode==='function') {
      try { Promise.resolve(image.decode()).then(()=>finish(image.naturalWidth>0),failed); }
      catch { failed(); }
    } else if (image.complete) loaded();
    else {image.addEventListener('load',loaded,{once:true});image.addEventListener('error',failed,{once:true});}
  });
}

export function artFallback(image,label='Card') {
  const clean=String(label||'Card').slice(0,160);
  const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const lines=clean.match(/.{1,22}(?:\s|$)|\S{1,22}/g)??[clean];
  const text=lines.slice(0,6).map((line,i)=>`<tspan x="250" dy="${i?42:0}">${escape(line.trim())}</tspan>`).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="700" viewBox="0 0 500 700"><rect width="500" height="700" rx="22" fill="#261f1b"/><rect x="12" y="12" width="476" height="676" rx="16" fill="none" stroke="#bc9b73" stroke-width="3"/><text x="250" y="260" text-anchor="middle" fill="#fff5e4" font-family="sans-serif" font-size="32">${text}</text><text x="250" y="590" text-anchor="middle" fill="#d7c8b4" font-family="sans-serif" font-size="24">Art unavailable</text></svg>`;
  image.removeAttribute?.('srcset');
  image.dataset.artFallback='';
  image.alt=clean+' — art unavailable';
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

export function afterImagePaint(signal) {
  // A hidden/background tab must not hold a committed reward indefinitely.
  return new Promise(resolve=>{
    let frames=0,frame,timer;
    const finish=()=>{clearTimeout(timer);cancelAnimationFrame(frame);signal?.removeEventListener('abort',finish);resolve();};
    const tick=()=>{if (++frames===2) finish();else frame=requestAnimationFrame(tick);};
    if (signal?.aborted) return resolve();
    signal?.addEventListener('abort',finish,{once:true});
    timer=setTimeout(finish,100);frame=requestAnimationFrame(tick);
  });
}
