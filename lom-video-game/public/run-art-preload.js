// Keep the next scene ahead of the catalog. An in-flight catalog image never
// occupies more than one of the three slots available to scene requests.
export function runArtPreloader({load,allowBackground=()=>true}) {
  const urgent=new Set(),background=new Set(),pending=new Map(),ready=new Set(),failed=new Set();
  let run=null;
  function pump() {
    while (run!==null&&pending.size<3) {
      const scene=urgent.size>0;
      if (!scene&&(pending.size||!background.size||!allowBackground())) return;
      const queue=scene?urgent:background;
      const url=queue.values().next().value;
      queue.delete(url);
      const owner=run;
      const request=load(url,scene);
      pending.set(url,request);
      const finish=ok=>{
        pending.delete(url);
        if (run!==null&&ok) ready.add(url);
        else if (owner===run&&scene) failed.add(url);
        pump();
      };
      request.then(finish,()=>finish(false));
    }
  }
  return (key,scene=[],catalog=[])=>{
    if (run!==key) {
      run=key;
      urgent.clear(); background.clear(); ready.clear(); failed.clear();
    }
    if (run===null) return;
    for (const url of scene) {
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
