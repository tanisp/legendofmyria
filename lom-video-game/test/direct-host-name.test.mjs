import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { WebSocket } from '../direct-server/vendor/ws/wrapper.mjs';

const packageDir=process.env.LOM_WINDOWS_TEST_PACKAGE;
test('The private host gets Creator access and invite guests join by name', {skip:!packageDir,timeout:20000},async()=>{
  const dataDir=await mkdtemp(join(tmpdir(),'lom-host-names-'));
  const probe=createServer().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const {port}=probe.address();
  await new Promise(resolve=>probe.close(resolve));
  const localHost='127.0.0.1:'+port;
  const publicHost='fixture.invalid';
  let server,ended,log='';
  async function start() {
    server=spawn(process.execPath,['server.mjs',String(port)],{
      cwd:packageDir,stdio:['ignore','pipe','pipe','ipc'],
      env:{...process.env,MYRIA_DATA_DIR:dataDir,MYRIA_BIND:'127.0.0.1',
        MYRIA_DIRECT_HOST:localHost,MYRIA_ORIGIN:'https://'+publicHost,MYRIA_EXPECTED_HOST:publicHost,
        MYRIA_PUBLIC_LINK:'https://'+publicHost,MYRIA_LINK_READY:'1'}
    });
    ended=once(server,'exit');
    server.stderr.on('data',chunk=>log+=chunk);
    for (let i=0;i<120;i++) {
      const status=await fetch('http://'+localHost+'/healthz').catch(()=>null);
      if (status?.ok) return;
      if (server.exitCode!==null) break;
      await delay(50);
    }
    throw Error('LOM Server did not start. '+log);
  }
  async function stop() {
    if (server.connected) server.send({type:'shutdown'});
    await ended;
  }
  function client(host,origin) {
    let cookie='';
    const send=(path,body,status=200)=>{
      return new Promise((resolve,reject)=>{
        const req=request({hostname:'127.0.0.1',port,path:'/lom/game/api/online'+path,
          method:body?'POST':'GET',headers:{Host:host,Origin:origin,Cookie:cookie,'Content-Type':'application/json'}},res=>{
          cookie=res.headers['set-cookie']?.[0]?.split(';')[0]??cookie;
          let text='';
          res.on('data',chunk=>text+=chunk);
          res.on('end',()=>{
            if (res.statusCode!==status) reject(Error(path+' returned '+res.statusCode+' '+text));
            else resolve(text?JSON.parse(text):null);
          });
        });
        req.on('error',reject);
        req.end(body?JSON.stringify(body):undefined);
      });
    };
    send.socket=room=>new WebSocket('ws://127.0.0.1:'+port+'/lom/game/api/online/rooms/'+room+'/live',{
      headers:{Host:host,Origin:origin,Cookie:cookie}
    });
    return send;
  }
  function receiveSnapshot(socket,minRevision=0,accept=()=>true) {
    return new Promise((resolve,reject)=>{
      const closed=()=>{
        socket.off('message',message);
        reject(Error('Live socket closed before receiving the room.'));
      };
      const message=data=>{
        const view=JSON.parse(data.toString());
        if (!view.room||view.room.revision<minRevision||!accept(view.room)) return;
        socket.off('message',message);
        socket.off('close',closed);
        resolve(view);
      };
      socket.once('close',closed);
      socket.on('message',message);
    });
  }
  try {
    await start();
    const index=await fetch('http://'+localHost+'/lom/game/').then(response=>response.text());
    const build=Number(/app\.js\?v=v(\d+)/.exec(index)?.[1]);
    if (build>=649) {
      assert.match(index,/<meta name="myria-music" content="https:\/\/tanisperez\.com\/lom\/game\/music\/">/);
    }
    const host=client(localHost,'http://'+localHost);
    const invite=client(publicHost,'https://'+publicHost);
    await invite('/host-session',{name:'Claim Creator'},404);
    await client(localHost,'https://'+publicHost)('/host-session',{name:'Cross-origin claim'},404);
    await host('/host-session',{name:'   '},400);
    const owner=(await host('/host-session',{name:'Tanis'})).user;
    assert.equal(owner.displayName,'Tanis');
    assert.equal(owner.creator,true);
    const {room}=await host('/rooms',{},201);
    const path='/rooms/'+room.id;
    await invite(path+'/join',{guestName:'\u202E'},400);
    const joined=await invite(path+'/join',{guestName:'  Ryan  '});
    assert.equal(joined.user,null);
    assert.equal(joined.room.players[1].name,'Ryan');
    await stop();
    await start();
    assert.equal((await host('/session')).user.creator,true);
    assert.equal((await host(path)).room.players[1].name,'Ryan');
    assert.equal((await invite(path)).room.seat,1);
    const returnHost=client(localHost,'http://'+localHost);
    assert.equal((await returnHost('/host-session',{name:'Tanis'})).user.name,owner.name);
    assert.equal((await returnHost(path)).room.seat,0);
    const players=[host,invite];
    async function timeAdventure(sockets) {
      let revision=(await host(path)).room.revision;
      revision=(await host(path+'/hero',{revision,id:'reaver',mentor:'adept'})).room.revision;
      revision=(await invite(path+'/hero',{revision,id:'shifter',mentor:'crow'})).room.revision;
      let current=(await host(path+'/start',{revision,seed:12345})).room;
      const latencies=[];
      for (let index=0;index<6;index++) {
        const snapshots=sockets.map(socket=>receiveSnapshot(socket,current.revision+1));
        const beginning=performance.now();
        current=(await host(path+'/action',{revision:current.revision,command:{type:'pick',row:0,col:index%2}})).room;
        for (const view of await Promise.all(snapshots)) assert.equal(view.room.revision,current.revision);
        latencies.push(performance.now()-beginning);
      }
      const ordered=latencies.sort((a,b)=>a-b);
      return {run:current,p50:ordered[2].toFixed(1),p95:ordered[5].toFixed(1)};
    }
    const sockets=players.map(player=>player.socket(room.id));
    try {
      const views=await Promise.all(sockets.map(socket=>receiveSnapshot(socket)));
      assert.deepEqual(views.map(view=>view.room.seat),[0,1]);
      const {run:started,...first}=await timeAdventure(sockets);
      if (build>=654) for (const [seat,player] of players.entries()) {
        const target='reward:1,'+seat;
        const updates=sockets.map(socket=>receiveSnapshot(socket,started.revision,view=>view.ping?.seat===seat));
        const {room:pinged}=await player(path+'/ping',{revision:started.revision,target});
        assert.equal(pinged.revision,started.revision);
        const received=await Promise.all(updates);
        for (const {room:view} of received) assert.deepEqual(view.ping,pinged.ping);
      }
      const closes=sockets.map(socket=>once(socket,'close'));
      await host(path+'/close',{revision:started.revision,abandon:true});
      await Promise.all(closes);
      const second=(await host('/rooms',{})).room;
      assert.equal(second.id,room.id);
      await invite(path+'/join',{guestName:'Ryan'});
      const replacements=players.map(player=>player.socket(room.id));
      try {
        const views=await Promise.all(replacements.map(socket=>receiveSnapshot(socket)));
        assert.deepEqual(views.map(view=>view.room.seat),[0,1]);
        const {run:next,...second}=await timeAdventure(replacements);
        assert.notEqual(started.runId,next.runId);
        console.log('Action-to-live-view ms before and after abandoning:',first,second);
      } finally { for (const socket of replacements) socket.terminate(); }
    } finally { for (const socket of sockets) socket.terminate(); }

  } finally {
    if (server?.exitCode===null&&server?.signalCode===null) await stop();
    await rm(dataDir,{recursive:true,force:true});
  }
});
