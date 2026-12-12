export function partyHealth(party,defaultMaxHP) {
  if (!Array.isArray(party)||!party.length) return null;
  let current=0,maximum=0;
  for (const hero of party) {
    if (!hero||!Number.isFinite(hero.hp)) return null;
    const field=['maxHp','maxHP','max'].find(key=>Object.hasOwn(hero,key));
    const max=field?hero[field]:defaultMaxHP;
    if (!Number.isFinite(max)||max<=0) return null;
    maximum+=max;
    current+=hero.exhausted===true?0:Math.max(0,Math.min(max,hero.hp));
  }
  if (!Number.isFinite(current)||!Number.isFinite(maximum)||maximum<=0) return null;
  return {current,maximum,low:current<=maximum/2};
}

// This is local presentation state, never a run command or a shared save field.
export function createCampfireReminder(storage,prefix) {
  const memory=new Map();
  const identity=(run,scope)=>{
    if (!run) return null;
    const persistent=Number.isFinite(run.startedAt)&&run.startedAt>0;
    const seed=typeof run.seed==='string'&&run.seed.length||Number.isFinite(run.seed)?run.seed:null;
    if (!persistent&&seed===null) return null;
    return {key:prefix+':'+JSON.stringify([scope,seed,persistent?run.startedAt:null,Boolean(run.sandbox)]),persistent};
  };
  function dismissed(id) {
    if (!memory.has(id.key)) {
      let value=false;
      try { value=id.persistent&&storage().getItem(id.key)==='dismissed'; } catch {}
      memory.set(id.key,Boolean(value));
    }
    return memory.get(id.key);
  }
  function remember(id,value) {
    memory.set(id.key,value);
    if (!id.persistent) return;
    try {
      if (value) storage().setItem(id.key,'dismissed');
      else storage().removeItem(id.key);
    } catch { /* Keep dismissal in memory if browser storage is unavailable. */ }
  }
  return {
    shouldShow(run,{scope,defaultMaxHP,canAct,canRest}) {
      const health=partyHealth(run?.party,defaultMaxHP),id=identity(run,scope);
      if (!health||!id) return false;
      const hidden=dismissed(id);
      // Observe recovery in every phase, including combat and other screens.
      if (!health.low) {
        if (hidden) remember(id,false);
        return false;
      }
      return !hidden&&run.phase==='map'&&!run.campfire&&Boolean(canAct)&&Boolean(canRest());
    },
    dismiss(run,scope,defaultMaxHP) {
      const id=identity(run,scope);
      if (id&&partyHealth(run?.party,defaultMaxHP)?.low) remember(id,true);
    }
  };
}
