// Scene work has three slots; optional background work uses at most one.
export function runArtPreloader({load,allowBackground=()=>true}) {
  const urgent=new Set(),background=new Set(),pending=new Map(),ready=new Set(),failed=new Set();
  let run=null;
  function cancel(url,request) {
    pending.delete(url);
    request.controller.abort();
  }
  function pump() {
    while (run!==null&&pending.size<3) {
      const scene=urgent.size>0;
      if (!scene&&(pending.size||!background.size||!allowBackground())) return;
      const queue=scene?urgent:background;
      const url=queue.values().next().value;
      queue.delete(url);
      const owner=run,request={controller:new AbortController(),scene};
      pending.set(url,request);
      let loaded;
      try { loaded=load(url,scene,{signal:request.controller.signal}); }
      catch { loaded=Promise.resolve(false); }
      const finish=ok=>{
        // A cancelled request may settle after a newer request for the same URL.
        if (pending.get(url)!==request) return;
        pending.delete(url);
        if (owner===run&&ok) ready.add(url);
        else if (owner===run&&scene) failed.add(url);
        pump();
      };
      Promise.resolve(loaded).then(finish,()=>finish(false));
    }
  }
  return (key,scene=[],catalog=[])=>{
    const changed=run!==key,wanted=new Set(scene);
    if (changed) {
      run=key;
      urgent.clear(); background.clear(); ready.clear(); failed.clear();
    }
    for (const [url,request] of pending) {
      if (changed||request.scene&&!wanted.has(url)||!request.scene&&!allowBackground()) cancel(url,request);
    }
    if (run===null) return;
    urgent.clear();
    for (const url of wanted) {
      if (ready.has(url)||failed.has(url)||pending.has(url)) continue;
      background.delete(url);
      urgent.add(url);
    }
    for (const url of catalog) {
      if (ready.has(url)||failed.has(url)||pending.has(url)||urgent.has(url)) continue;
      background.add(url);
    }
    pump();
  };
}
