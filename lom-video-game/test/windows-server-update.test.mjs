import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';

async function openPort() {
  const server=createServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return port;
}

async function until(read,predicate) {
  for (let attempt=0;attempt<160;attempt++) {
    const value=await read().catch(()=>null);
    if (value&&predicate(value)) return value;
    await delay(100);
  }
  throw Error('Timed out waiting for the update fixture.');
}

const source=process.env.LOM_WINDOWS_TEST_PACKAGE;
const candidate=process.env.LOM_WINDOWS_TEST_CANDIDATE_DIR;
test('A compatible Windows release resumes the same online adventure and action receipt',
  {skip:!source,timeout:60000},async()=>{
  const temp=await mkdtemp(join(tmpdir(),'lom-update-'));
  let child,ended,log='';
  try {
    const [gamePort,dashboardPort]=await Promise.all([openPort(),openPort()]);
    const origin='http://127.0.0.1:'+gamePort;
    const dashboard='http://127.0.0.1:'+dashboardPort;
    const data=join(temp,'saves');
    const game=join(temp,'LOM Server');
    await mkdir(game);
    const files=['assets.mjs','client.json','content','download-assets.json','history-sync.mjs','online.mjs',
      'package.json','public','room-delta.mjs','room-sockets.mjs','room-store.mjs','rulebook.mjs','server.mjs','site','vendor'];
    for (const file of files) await cp(join(candidate??source,file),join(game,file),{recursive:true});
    const syncFile='pc-history-sync.mjs';
    await cp(join(candidate??source,syncFile),join(game,syncFile)).catch(error=>{
      if (error.code!=='ENOENT') throw error;
    });
    const notesPath=join(game,'public','patch-notes.js');
    const readVersion=async path=>Number(/version:'Beta v(\d+)'/.exec(await readFile(path,'utf8'))?.[1]);
    const current=await readVersion(join(source,'public','patch-notes.js'));
    const next=candidate?await readVersion(notesPath):current+1;
    assert.ok(next>current);
    if (!candidate) {
      const notes=await readFile(notesPath,'utf8');
      await writeFile(notesPath,notes.replace("version:'Beta v"+current+"'","version:'Beta v"+next+"'"));
    }
    const zip=join(temp,'candidate.zip');
    if (process.platform==='win32') {
      const systemTar=join(process.env.SystemRoot,'System32','tar.exe');
      execFileSync(systemTar,['-a','-cf',zip,'LOM Server'],{cwd:temp});
    } else {
      execFileSync('zip',['-q','-r',zip,'LOM Server'],{cwd:temp});
    }
    const sha256=createHash('sha256').update(await readFile(zip)).digest('hex');
    const publication=join(temp,'published');
    const preload=join(temp,'feed.mjs');
    await writeFile(preload,`
      import {readFile} from 'node:fs/promises';
      import {createReadStream} from 'node:fs';
      import {Readable} from 'node:stream';
      const original=globalThis.fetch;
      globalThis.fetch=async function(url,init) {
        const target=String(url);
        if (target.endsWith('/LOM-Server-Windows-release.json')||target.endsWith('/lom-server/release.json')) {
          const mode=await readFile(${JSON.stringify(publication)},'utf8').catch(()=>null);
          if (!mode&&target.includes('github.com')) return new Response(null,{status:404});
          return Response.json({format:1,platform:'win32-x64',version:mode?${next}:${current},
            resumeFrom:mode==='compatible'?[${current}]:[],protocol:2,sha256:'${sha256}'});
        }
        if (target.endsWith('v${next}.zip')) {
          return new Response(Readable.toWeb(createReadStream(${JSON.stringify(zip)})));
        }
        return original(url,init);
      };
    `);
    child=spawn(process.execPath,['--import',pathToFileURL(preload).href,join(source,'lom-server.mjs'),'--local',
      '--port',String(gamePort),'--dashboard-port',String(dashboardPort),'--data-dir',data],
    {cwd:source,stdio:['ignore','pipe','pipe','ipc'],env:{...process.env,LOM_UPDATE_CHECK_MS:'1000'}});
    ended=once(child,'exit');
    for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{log+=chunk;});
    await until(()=>fetch(origin+'/healthz'),response=>response.ok);

    function client() {
      let cookie='';
      return async(path,body,expected=200)=>{
        const response=await fetch(origin+'/lom/game/api/online'+path,{
          method:body?'POST':'GET',
          headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},
          body:body&&JSON.stringify(body)
        });
        const payload=await response.json();
        assert.equal(response.status,expected,JSON.stringify(payload));
        cookie=response.headers.getSetCookie()[0]?.split(';')[0]??cookie;
        return payload;
      };
    }
    const host=client(),guest=client();
    await host('/session',{mode:'register',username:'fixture-host',password:'fixture-only-pw'});
    const {room}=await host('/rooms',{},201);
    const route='/rooms/'+room.id;
    const joined=(await guest(route+'/join',{})).room;
    const chosen=(await host(route+'/hero',{revision:joined.revision,id:'reaver',mentor:'adept'})).room;
    const ready=(await guest(route+'/hero',{revision:chosen.revision,id:'shifter',mentor:'crow'})).room;
    const {rewardOptions}=await import(pathToFileURL(join(source,'public','engine.js')));
    async function act(session,command) {
      const latest=(await session(route)).room;
      return (await session(route+'/action',{revision:latest.revision,command})).room;
    }
    await host(route+'/start',{revision:ready.revision,seed:'windows-test'});
    for (const row of [0,1]) {
      await act(host,{type:'pick',row,col:0});
      await act(guest,{type:'pick',row,col:1});
    }
    await act(host,{type:'claim'});
    for (const [seat,session] of [host,guest].entries()) {
      let state=(await session(route)).room.run;
      while (state.reward.tasks[seat].length) {
        const virtue=state.reward.tasks[seat][0];
        if (virtue==='Add'&&!state.reward.add) state=(await act(session,{type:'reveal-add',task:0})).run;
        const option=virtue==='Add'?state.reward.add.findIndex(Boolean):rewardOptions(state,seat,virtue)[0]?.key;
        state=(await act(session,{type:'resolve-reward',task:0,option})).run;
      }
    }
    await act(host,{type:'continue'});
    await act(host,{type:'confirm-formation'});
    const map=await act(guest,{type:'confirm-formation'});
    const id=map.run.revealedNodes[0];
    await act(host,{type:'travel',id});
    const run=await act(guest,{type:'travel',id});
    const state=run.run;
    assert.equal(state.phase,'combat');
    const action={protocol:2,actionId:randomUUID(),revision:run.revision,runId:run.runId,
      command:{type:'activate-energy'},stage:{startedAt:state.startedAt,phase:state.phase,
        depth:state.depth,node:state.node.id,round:state.combat.round,locked:state.reward?.locked??null,revision:state.revision}};
    const applied=await host(route+'/action',action);
    assert.ok(applied.room.run.combat.heroes[0].floating>state.combat.heroes[0].floating);
    const status=()=>fetch(dashboard+'/status').then(response=>response.json());
    assert.equal((await status()).automaticUpdates,true);
    await writeFile(publication,'incompatible');
    const skipped=await until(status,entry=>entry.updateStatus.includes('manual upgrade'));
    assert.equal(skipped.version,'Beta v'+current);
    await writeFile(publication,'compatible');
    await until(status,entry=>entry.version==='Beta v'+next&&!entry.updating);
    for (const [seat,session] of [host,guest].entries()) {
      const resumed=(await session(route)).room;
      assert.equal(resumed.seat,seat);
      assert.equal(resumed.revision,applied.room.revision);
      assert.equal(resumed.run.phase,'combat');
      assert.equal(resumed.run.combat.round,applied.room.run.combat.round);
      assert.equal(resumed.run.combat.heroes[0].floating,applied.room.run.combat.heroes[0].floating);
    }
    assert.deepEqual((await host(route+'/action',action)).ack,{...applied.ack,duplicate:true});
    assert.equal((await fetch(origin+'/lom/game/api/online/session')).headers.get('x-myria-build'),'Beta v'+next);
  } catch (error) {
    throw new Error(error.message+'\n'+log,{cause:error});
  } finally {
    if (child?.connected) child.send({type:'shutdown'});
    if (ended) await ended;
    await rm(temp,{recursive:true,force:true});
  }
});
