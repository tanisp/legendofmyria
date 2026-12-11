import {startInternetTunnel} from './tunnel.mjs';
import {setTimeout as wait} from 'node:timers/promises';

// One owner for retries. Neither loss of the SSH process nor a dead upstream
// interrupts the local game or changes its database.
export function maintainLink({dataDir,port,proof,announce,signal,open=startInternetTunnel,
  interval=12000,backoff=1200,probe=async url=>{
    const response=await fetch(url+'/healthz',{redirect:'error',cache:'no-store',
      signal:AbortSignal.any([signal,AbortSignal.timeout(5000)])});
    return response.ok&&(await response.json()).instance===proof;
  }}) {
  const pause=(ms,stop)=>wait(ms,null,{signal:stop}).catch(()=>{});
  return (async()=>{
    let failures=0;
    while(!signal.aborted) {
      const controller=new AbortController();
      const stop=AbortSignal.any([signal,controller.signal]);
      let child;
      try {
        const link=await open(dataDir,port,stop,failures%2===0);
        child=link.tunnel;
        child.once('exit',()=>controller.abort());
        if(child.exitCode!==null||child.signalCode||stop.aborted)throw Error('Link closed');
        announce(link.url,false);
        let misses=0,healthy=false;
        while(!stop.aborted){
          const ok=await probe(link.url).catch(()=>false);
          if(stop.aborted)break;
          if(ok){
            if(!healthy)announce(link.url,true);
            healthy=true;misses=0;failures=0;
          } else if(++misses>=(healthy?2:5))break;
          await pause(ok?interval:1500,stop);
        }
      } catch (e) {
        if(!signal.aborted)console.warn('Invite unavailable. Retrying.',e.message.slice(0,120));
      } finally {
        child?.kill('SIGTERM');
        controller.abort();
        announce('',false);
      }
      if(!signal.aborted)await pause(Math.min(30000,backoff*2**Math.min(failures++,5)),signal);
    }
  })();
}
