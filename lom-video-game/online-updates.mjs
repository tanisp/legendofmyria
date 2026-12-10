const channel='myria_room_revision';

export function roomUpdates(pool, authorize,allowsOrigin,readSnapshot) {
  const subscriptions=new Map();
  const connections=new Map();
  let listener, starting;

  async function send(response,event,data) {
    if (response.destroyed||response.writableEnded) return;
    if (response.write(`event: ${event}\ndata: ${data}\n\n`)) return;
    await new Promise(resolve=>{
      const done=()=>{
        response.off('drain',done);
        response.off('close',done);
        resolve();
      };
      response.once('drain',done);
      response.once('close',done);
    });
  }

  async function pushSnapshot(client) {
    if (client.sending) return;
    client.sending=true;
    try {
      while (client.wanted>client.sent&&!client.response.writableEnded&&!client.response.destroyed) {
        const wanted=client.wanted;
        const snapshot=await readSnapshot(client.request,client.room);
        if (!snapshot?.room) break;
        if (snapshot.room.revision<wanted) break;
        client.sent=snapshot.room.revision;
        await send(client.response,'snapshot',JSON.stringify(snapshot));
      }
    } catch { /* The next connection or ordinary poll recovers the current revision. */ }
    finally {
      client.sending=false;
      if (client.wanted>client.sent) client.response.end();
    }
  }

  function publish(room,revision) {
    for (const client of subscriptions.get(room)??[]) {
      if (!client.direct) {
        if (!client.response.writableNeedDrain) void send(client.response,'revision',revision);
      } else {
        client.wanted=Math.max(client.wanted,Number(revision));
        void pushSnapshot(client);
      }
    }
  }

  async function listen() {
    if (listener) return;
    starting??=(async()=>{
      const db=await pool.connect();
      let released=false;
      const failed=error=>{
        if (released) return;
        released=true;
        listener=null;
        db.release(error);
        for (const clients of subscriptions.values()) for (const client of clients) client.response.end();
      };
      db.on('error',failed);
      try {
        const {rows:[{schema}]}=await db.query('SELECT current_schema() AS schema');
        db.on('notification',({channel:name,payload})=>{
          const [source,room,revision]=payload?.split(':')??[];
          if (name===channel&&schema===source&&/^\d+$/.test(revision)) publish(room,revision);
        });
        await db.query('LISTEN '+channel);
        if (!released) listener={db,failed};
      } catch(error) {
        db.removeListener('error',failed);
        failed(error);
        throw error;
      }
    })().finally(()=>{starting=null;});
    return starting;
  }

  function closeIdleListener() {
    if (subscriptions.size||!listener) return;
    const {db,failed}=listener;
    listener=null;
    db.removeListener('error',failed);
    db.release(true);
  }

  return async (request,response,room,direct)=>{
    if (request.headers.origin&&!allowsOrigin(request.headers.origin)) return response.writeHead(403).end();
    const viewer=await authorize(request,room);
    if (!viewer) return response.writeHead(403).end();
    if ((connections.get(viewer.user)??0)>=4) return response.writeHead(429).end();
    await listen();
    if (response.destroyed||!listener) { closeIdleListener(); return response.end(); }
    if ((connections.get(viewer.user)??0)>=4) return response.writeHead(429).end();
    const client={request:{headers:request.headers,method:'GET'},room,direct,response,wanted:0,sent:-1,sending:false};
    if (!subscriptions.has(room)) subscriptions.set(room,new Set());
    subscriptions.get(room).add(client);
    connections.set(viewer.user,(connections.get(viewer.user)??0)+1);
    response.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});
    // The first snapshot covers changes committed while a client was disconnected.
    response.write('retry: 1500\n\n: connected\n\n');
    if (direct) void pushSnapshot(client);
    const ping=setInterval(()=>{if (!response.writableNeedDrain) response.write(': keepalive\n\n');},15000);
    const expiry=setTimeout(()=>response.end(),55000);
    response.once('close',()=>{
      clearInterval(ping);
      clearTimeout(expiry);
      const roomResponses=subscriptions.get(room);
      roomResponses.delete(client);
      if (!roomResponses.size) subscriptions.delete(room);
      const remaining=connections.get(viewer.user)-1;
      if (remaining) connections.set(viewer.user,remaining);
      else connections.delete(viewer.user);
      closeIdleListener();
    });
  };
}
