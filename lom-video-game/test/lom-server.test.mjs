import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { onlineActionId } from '../public/online-lobby.js';

async function openPort() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}

function withHost(port,path,host) {
  return new Promise((resolve,reject)=>{
    request({hostname:'127.0.0.1',port,path,headers:{Host:host}},response=>{
      response.resume();
      resolve(response.statusCode);
    }).once('error',reject).end();
  });
}

test('LOM Server provides a private dashboard and restores a browser lobby on restart',{timeout:15000},async()=>{
  const [gamePort,dashboardPort]=await Promise.all([openPort(),openPort()]);
  const data=await mkdtemp(join(tmpdir(),'lom-server-test-'));
  const game=`http://127.0.0.1:${gamePort}`;
  const dashboard=`http://127.0.0.1:${dashboardPort}`;
  let child,ended,log='';
  async function start() {
    child=spawn(process.execPath,[fileURLToPath(new URL('../lom-server.mjs',import.meta.url)),
      '--local','--port',String(gamePort),'--dashboard-port',String(dashboardPort),'--data-dir',data],
    {stdio:['ignore','pipe','pipe']});
    for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{log+=chunk;});
    ended=once(child,'exit');
    for (let i=0;i<120;i++) {
      const reply=await fetch(game+'/healthz').catch(()=>null);
      if (reply?.ok) return;
      await delay(30);
    }
    throw Error('LOM Server did not start. '+log);
  }
  async function stop() {
    child.kill('SIGTERM');
    await ended;
  }
  const client=()=>{
    let cookie='';
    return async(path,body,status=200)=>{
      const response=await fetch(game+'/lom/game/api/online'+path,{
        method:body?'POST':'GET',headers:{Cookie:cookie,Origin:game,'Content-Type':'application/json'},
        body:body&&JSON.stringify(body)
      });
      assert.equal(response.status,status);
      const set=response.headers.getSetCookie()[0];
      if (set) cookie=set.split(';')[0];
      return response.json();
    };
  };
  try {
    await start();
    assert.match(await (await fetch(dashboard)).text(),/<h1>LOM Server<\/h1>/);
    assert.equal(await withHost(dashboardPort,'/status','unrelated.example'),403);
    assert.equal(await withHost(gamePort,'/lom/game/','unrelated.example'),421);
    assert.equal((await fetch(game+'/dashboard.js')).status,404);
    assert.equal((await fetch(game+'/lom/game/join-server.html')).status,200);
    const host=client(),guest=client();
    await host('/session',{mode:'register',username:'local-fixture',password:'test-only-strong-password'});
    const {room}=await host('/rooms',{},201);
    const path='/rooms/'+room.id;
    assert.equal((await guest(path+'/join',{})).room.players.length,2);
    const status=await (await fetch(dashboard+'/status')).json();
    assert.equal(status.gameURL,game+'/lom/game/');
    assert.deepEqual(status.rooms,[{id:room.id,phase:'Lobby',players:2}]);
    await stop();
    await start();
    assert.equal((await guest(path)).room.seat,1);
    assert.equal((await host(path)).room.players.length,2);
  } finally {
    if (child?.exitCode===null&&child?.signalCode===null) await stop();
    await rm(data,{recursive:true,force:true});
  }
});

test('LAN HTTP action IDs are v4 UUIDs even without randomUUID',()=>{
  const example=onlineActionId();
  assert.match(example,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.notEqual(example,onlineActionId());
});
