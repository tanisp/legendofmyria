import assert from 'node:assert/strict';
import { execFile,spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { cp,mkdir,mkdtemp,readFile,rm,writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename,join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { patchNotes } from '../public/patch-notes.js';

async function freePort() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const {port}=server.address();
  await new Promise(resolve=>server.close(resolve));
  return port;
}

async function until(read,predicate) {
  for (let i=0;i<60;i++) {
    const result=await read().catch(()=>null);
    if (result&&predicate(result)) return result;
    await delay(100);
  }
  throw Error('Timed out waiting for the update fixture.');
}

test('A published compatible release installs automatically during an online adventure',
  {timeout:30000,skip:process.platform==='win32'},async()=>{
  const fixture=await mkdtemp(join(tmpdir(),'lom-auto-release-'));
  let child,ended;
  try {
    const source=fileURLToPath(new URL('../',import.meta.url));
    const [port,dashboardPort]=await Promise.all([freePort(),freePort()]);
    const game='http://127.0.0.1:'+port, dashboard='http://127.0.0.1:'+dashboardPort;
    const current=Number(patchNotes[0].version.slice(6));
    const bundle=join(fixture,'LOM Server');
    await mkdir(bundle);
    for (const name of ['server.mjs','assets.mjs','online.mjs','history-sync.mjs','pc-history-sync.mjs','rulebook.mjs','package.json','public','content','site','vendor']) {
      await cp(join(source,name),join(bundle,name),{recursive:true,filter:file=>!['art','assets'].includes(basename(file))});
    }
    const notes=join(bundle,'public','patch-notes.js');
    await writeFile(notes,(await readFile(notes,'utf8')).replace("version:'Beta v"+current+"'", "version:'Beta v"+(current+1)+"'"));
    await promisify(execFile)('zip',['-q','-1','-r','release.zip','LOM Server'],{cwd:fixture});
    const preload=join(fixture,'publication.mjs');
    await writeFile(preload,`
      import {readFile} from 'node:fs/promises';
      import {createHash} from 'node:crypto';
      const archive=await readFile(new URL('./release.zip',import.meta.url));
      const sha256=createHash('sha256').update(archive).digest('hex');
      const original=globalThis.fetch;
      globalThis.fetch=async function(url,init) {
        if (url==='https://tanisperez.com/lom/game/lom-server/release.json') {
          const mark=await readFile(new URL('./published',import.meta.url),'utf8').catch(()=>null);
          return Response.json({version:mark?${current+1}:${current},sha256,protocol:2,resumeFrom:mark==='compatible'?[${current}]:[]});
        }
        if (url==='https://tanisperez.com/lom/game/lom-server/LOM-Server-v${current+1}.zip') return new Response(archive);
        return original(url,init);
      };
    `);
    child=spawn(process.execPath,['--import',preload,join(source,'lom-server.mjs'),
      '--local','--port',String(port),'--dashboard-port',String(dashboardPort),'--data-dir',join(fixture,'data')],
      {stdio:'ignore',env:{...process.env,LOM_UPDATE_CHECK_MS:'1000'}});
    ended=once(child,'exit');
    await until(()=>fetch(game+'/healthz'),response=>response.ok);
    const client=()=>{
      let cookie='';
      return async(path,body,status=200)=>{
        const response=await fetch(game+'/lom/game/api/online'+path,{method:body?'POST':'GET',
          headers:{Cookie:cookie,Origin:game,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
        const data=await response.json();
        assert.equal(response.status,status,JSON.stringify(data));
        const set=response.headers.getSetCookie()[0];
        if(set) cookie=set.split(';')[0];
        return data;
      };
    };
    const host=client(),guest=client();
    await host('/session',{mode:'register',username:'test-host',password:'fixture-only-pw'});
    const {room}=await host('/rooms',{},201);
    const route='/rooms/'+room.id;
    const {room:joinResult}=await guest(route+'/join',{});
    const {room:chosen}=await host(route+'/hero',{revision:joinResult.revision,id:'reaver',mentor:'adept'});
    const {room:ready}=await guest(route+'/hero',{revision:chosen.revision,id:'shifter',mentor:'crow'});
    const {room:started}=await host(route+'/start',{revision:ready.revision,seed:617});
    const state=started.run;
    const {card,virtue}=state.reward.rows[0][0];
    const action={protocol:2,actionId:randomUUID(),revision:started.revision,runId:started.runId,command:{type:'pick',row:0,col:0},
      stage:{startedAt:state.startedAt,phase:state.phase,depth:state.depth,node:null,round:null,
        locked:state.reward.locked,revision:state.revision,pair:[card.id,card.hit,virtue].join('/')}};
    const applied=await host(route+'/action',action);
    const status=()=>fetch(dashboard+'/status').then(response=>response.json());
    assert.equal((await status()).automaticUpdates,true);
    await writeFile(join(fixture,'published'),'incompatible');
    const skipped=await until(status,entry=>entry.updateStatus.includes('manual upgrade'));
    assert.equal(skipped.version,'Beta v'+current);
    await writeFile(join(fixture,'published'),'compatible');
    await until(status,entry=>entry.version==='Beta v'+(current+1)&&!entry.updating);
    const after=await guest(route);
    assert.equal(after.room.seat,1);
    assert.equal(after.room.revision,applied.room.revision);
    assert.deepEqual(after.room.run.reward.picks,applied.room.run.reward.picks);
    assert.deepEqual((await host(route+'/action',action)).ack,{...applied.ack,duplicate:true});
  } finally {
    if (child&&child.exitCode===null&&child.signalCode===null) {
      child.kill('SIGTERM');
      await ended;
    }
    await rm(fixture,{recursive:true,force:true});
  }
});
