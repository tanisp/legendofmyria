const channel='myria_room_revision';

export function roomUpdates(pool, authorize,origin) {
  const subscriptions=new Map();
  const connections=new Map();
  let listener, starting;

  function publish(room,revision) {
    for (const response of subscriptions.get(room)??[]) {
      if (!response.write(`event: revision\ndata: ${revision}\n\n`)) response.end();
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
        for (const responses of subscriptions.values()) for (const response of responses) response.end();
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

  return async (request,response,room)=>{
    if (request.headers.origin&&request.headers.origin!==origin) return response.writeHead(403).end();
    const viewer=await authorize(request,room);
    if (!viewer) return response.writeHead(403).end();
    if ((connections.get(viewer.user)??0)>=4) return response.writeHead(429).end();
    await listen();
    if (response.destroyed||!listener) { closeIdleListener(); return response.end(); }
    if ((connections.get(viewer.user)??0)>=4) return response.writeHead(429).end();
    if (!subscriptions.has(room)) subscriptions.set(room,new Set());
    subscriptions.get(room).add(response);
    connections.set(viewer.user,(connections.get(viewer.user)??0)+1);
    response.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no'});
    // The client fetches the current snapshot on every open to cover the subscribe/read race.
    response.write('retry: 1500\n\n: connected\n\n');
    const ping=setInterval(()=>{if (!response.write(': keepalive\n\n')) response.end();},15000);
    const expiry=setTimeout(()=>response.end(),55000);
    response.once('close',()=>{
      clearInterval(ping);
      clearTimeout(expiry);
      const roomResponses=subscriptions.get(room);
      roomResponses.delete(response);
      if (!roomResponses.size) subscriptions.delete(room);
      const remaining=connections.get(viewer.user)-1;
      if (remaining) connections.set(viewer.user,remaining);
      else connections.delete(viewer.user);
      closeIdleListener();
    });
  };
}
