import {createEncoder} from './room-delta.mjs';
import {WebSocketServer,WebSocket} from './vendor/ws/wrapper.mjs';

// Commands still travel through the acknowledged, idempotent HTTP handler.
// Never reuse another player's view of a room.
export function attachRoomSockets(server,service,validHost) {
  // Compress each full seat view independently. Never retain a player's
  // compression dictionary between messages. Keep hover and heartbeat cheap.
  const hub=new WebSocketServer({
    noServer:true,maxPayload:256,
    perMessageDeflate:{
      serverNoContextTakeover:true,clientNoContextTakeover:true,
      threshold:1024,zlibDeflateOptions:{level:1},concurrencyLimit:4
    }
  });
  function publish(client,mode,batch) {
    if(client.readyState!==WebSocket.OPEN)return;
    try {
      const view=service.view(client.identity,client.room,mode,batch);
      if(!view)return client.close(1008,'Seat unavailable');
      if(client.bufferedAmount>1024*1024)return client.terminate();
      const json=JSON.stringify(view);
      client.send(view.room&&client.encode?client.encode(json):json,{compress:Boolean(view.room)});
    } catch { client.terminate(); }
  }
  server.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>socket.destroy());
    const match=/^\/lom\/game\/api\/online\/rooms\/([\w-]{12})\/live(?:\?delta=[12])?$/.exec(req.url);
    const host=req.headers.host;
    if(!match||!validHost(host,req.headers.origin)||hub.clients.size>=96||
       !service.view(req,match[1],'auth')) return socket.destroy();
    hub.handleUpgrade(req,socket,head,client=>{
      client.identity={headers:{host,cookie:req.headers.cookie},socket:{remoteAddress:req.socket.remoteAddress}};
      client.room=match[1];
      if(/delta=[12]$/.test(req.url))client.encode=createEncoder();
      client.alive=true;
      client.on('error',()=>client.terminate());
      client.on('pong',()=>client.alive=true);
      client.on('message',()=>client.close(1008,'Read only'));
      publish(client);
    });
  });
  // Each action still commits and gets an individual HTTP receipt. A newer
  // snapshot satisfies earlier receipts. Bound the wait from the FIRST action.
  const pending=new Map();
  function broadcast(id,mode){
    const batch={};
    for(const client of hub.clients) if(client.room===id)publish(client,mode,batch);
  };
  service.changed=(id,mode)=>{
    if(mode==='action'){
      if(!pending.has(id))pending.set(id,setTimeout(()=>{
        pending.delete(id);
        broadcast(id,'action');
      },8).unref());
      return;
    }
    // Hover is a separate lightweight message. Other full updates supersede
    // pending work, including when a room closes or membership changes.
    if(mode!=='hover'&&pending.has(id)){
      clearTimeout(pending.get(id));
      pending.delete(id);
    }
    broadcast(id,mode);
  };
  function cancelPending(){
    for(const timer of pending.values())clearTimeout(timer);
    pending.clear();
  }
  const timer=setInterval(()=>{
    for(const client of hub.clients){
      if(!client.alive){client.terminate();continue}
      client.alive=false;
      client.ping();
      publish(client,'heartbeat');
    }
  },8000);
  timer.unref();
  server.on('shutdown-live',()=>{cancelPending();for(const client of hub.clients)client.terminate()});
  server.once('close',()=>{cancelPending();clearInterval(timer);hub.close()});
}
