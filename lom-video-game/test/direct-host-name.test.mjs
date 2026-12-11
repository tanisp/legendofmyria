import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';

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
    return (path,body,status=200)=>{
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
  } finally {
    if (server?.exitCode===null&&server?.signalCode===null) await stop();
    await rm(dataDir,{recursive:true,force:true});
  }
});
