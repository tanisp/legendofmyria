import {imageReady,artFallback,afterImagePaint} from './image-readiness.js';

// Keep the existing entry cover until the actual first-view nodes can be painted.
export async function prepareSceneView(main,signal,incoming=[],resolve=path=>path,covered=false) {
  const visibility=main.style.visibility;
  main.style.visibility='hidden';
  const status=document.createElement('p');
  status.setAttribute('role','status');status.textContent='Preparing battlefield…';
  status.style.cssText='position:fixed;inset:45% 1rem auto;text-align:center;z-index:70;pointer-events:none;color:#fff5e4';
  if (!covered) document.body.append(status);
  try {
    await Promise.resolve(); // Allow local art variants/srcset overrides to settle.
    const images=[...main.querySelectorAll('img')],fallbacks=new Map();
    const jobs=images.map(async image=>{
      if (!await imageReady(image,{signal})&&!signal.aborted) {
        const original=new URL(image.getAttribute('src'),document.baseURI).href;
        const label=image.closest('[aria-label]')?.getAttribute('aria-label')||image.alt||'Card';
        artFallback(image,label);
        if (!image.dataset.enemyArtVariant) fallbacks.set(original,{src:image.src,label});
        await imageReady(image,{signal,timeout:150});
      }
    });
    // Opening deals may not have mounted destination cards yet. Warm precisely those faces too.
    const planned=new Map(incoming.filter(item=>item?.image).map(item=>[item.image,item]));
    for (const [path,item] of planned) {
      const image=new Image();image.src=resolve(path);
      jobs.push(imageReady(image,{signal}).then(async ok=>{
        if (!ok&&!signal.aborted) {
          artFallback(image,item.name||'Card');await imageReady(image,{signal,timeout:150});
          fallbacks.set(new URL(path,document.baseURI).href,{src:image.src,label:item.name||'Card'});
        }
      }));
    }
    for (const mat of main.querySelectorAll('[style*="--mat"]')) {
      const source=mat.style.getPropertyValue('--mat').match(/url\(["']?(.*?)["']?\)/)?.[1];
      if (!source) continue;
      const image=new Image();image.src=source;
      jobs.push(imageReady(image,{signal}).then(ok=>{
        if (!ok&&!signal.aborted) mat.style.setProperty('--mat','none');
      }));
    }
    await Promise.all(jobs);
    await afterImagePaint(signal);
    return fallbacks;
  } finally {
    status.remove();main.style.visibility=visibility;
  }
}
