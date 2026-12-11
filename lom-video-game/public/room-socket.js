import {createDecoder} from './room-delta.js';
export function watchRoom(id,dispatch,changed) {
  const url=new URL('./api/online/rooms/'+id+'/live',import.meta.url);
  url.protocol=url.protocol==='https:'?'wss:':'ws:';
  let incremental=true;
  let socket,retry,deadline,failures=0,stopped=false;
  const stream={live:false,close(){
    stopped=true;
    clearTimeout(retry);clearTimeout(deadline);
    window.removeEventListener('online',restart);
    socket?.close();
  }};
  function restart(){
    if(stopped)return;
    clearTimeout(retry);clearTimeout(deadline);
    if(socket){socket.onclose=null;socket.close()}
    stream.live=false;
    connect();
  }
  function connect(){
    if(stopped)return;
    const decode=createDecoder();
    url.search=incremental?'?delta=1':'';
    const ws=socket=new WebSocket(url);
    function watchdog(){
      clearTimeout(deadline);
      deadline=setTimeout(()=>{if(socket===ws&&!stopped){changed();restart()}},20000);
    }
    watchdog();
    ws.onmessage=event=>{
      if(stopped||ws!==socket)return;
      watchdog();failures=0;stream.live=true;
      let snapshot;
      try {snapshot=decode(JSON.parse(event.data))}
      catch {
        // Fall back to full snapshots for this subscription after a gap.
        incremental=false;
        changed();restart();return;
      }
      try {dispatch(snapshot)}catch{changed()}
    };
    ws.onclose=()=>{
      if(stopped||ws!==socket)return;
      clearTimeout(deadline);
      if(!stream.live)incremental=false;
      stream.live=false;
      changed();
      retry=setTimeout(connect,Math.min(10000,350*2**Math.min(failures++,5))+Math.random()*200);
    };
    ws.onerror=()=>ws.close();
  }
  window.addEventListener('online',restart);
  connect();
  return stream;
}
