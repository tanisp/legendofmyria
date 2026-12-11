import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp,rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createOnlineService } from '../online.mjs';
import { createPcHistorySync,websiteHistorySync } from '../pc-history-sync.mjs';

test('PC links to its website account and syncs an online recap alongside offline history',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'lom-history-pair-'));
  const host=await mkdtemp(join(tmpdir(),'lom-history-pc-'));
  let origin;
  const service=createOnlineService({directory,pcHistory:true,allowsOrigin:value=>value===origin});
  const server=createServer((request,response)=>{
    const url=new URL(request.url,origin);
    return service(request,response,url,url.pathname);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  const client=()=>{
    let cookie='';
    return async(path,data,status=200,extra={})=>{
      const response=await fetch(origin+path,{
        method:data?'POST':'GET',
        headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json',...extra},
        body:data&&JSON.stringify(data)
      });
      cookie=response.headers.getSetCookie()[0]?.split(';')[0]??cookie;
      const reply=await response.json();
      assert.equal(response.status,status,JSON.stringify(reply));
      return reply;
    };
  };
  const run={id:'42:1234',seed:42,mode:'online',outcome:'defeat',finishedAt:1234,
    party:[{id:'reaver',name:'Reaver',hp:0,modifiers:[]}],route:[],rewards:[],accountSeat:0};
  const offline={...run,mode:'offline'};
  try {
    const owner=client(),other=client();
    await owner('/session',{mode:'register',username:'fixture',password:'strong-test-password'});
    await other('/session',{mode:'register',username:'other',password:'strong-fixture-password'});
    await owner('/history',{owner:'player:fixture',run:offline});
    await client()('/history-sync',{action:'issue'},401);
    const {key}=await owner('/history-sync',{action:'issue'});
    const upload=(headers,body)=>fetch(origin+'/history-sync',{method:'POST',headers,body});
    await owner('/history-sync',{run:{...run,accountSeat:1}},400,{'X-LOM-History-Key':key});
    const worker=createPcHistorySync(host,(user,sent)=>user==='host'&&!sent.has(run.id)?[run]:[],{request:(url,options)=>{
      assert.equal(url,websiteHistorySync);
      return upload(options.headers,options.body);
    }});
    await worker.connect('host',key);
    for (let i=0;i<100&&(await worker.info('host')).synced!==1;i++) {
      await new Promise(resolve=>setTimeout(resolve,15));
    }
    assert.equal((await worker.info('host')).synced,1);
    assert.equal((await worker.info('other')).linked,false);
    assert.deepEqual((await owner('/history')).runs.map(entry=>entry.mode).sort(),['offline','online']);
    assert.equal((await owner('/history?mode=online&run=42%3A1234')).run.accountSeat,0);
    assert.deepEqual((await other('/history')).runs,[]);
    await owner('/history-sync',{run},200,{'X-LOM-History-Key':key});
    assert.equal((await owner('/history?mode=online')).runs.length,1);
    await owner('/history-sync',{action:'revoke'});
    await owner('/history-sync',{run},401,{'X-LOM-History-Key':key});
    await worker.disconnect('host');
    assert.equal((await worker.info('host')).linked,false);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    for (const path of [directory,host]) await rm(path,{recursive:true,force:true});
  }
});
