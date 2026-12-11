import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const releases='https://tanisperez.com/lom/game/lom-server/';
const execute=promisify(execFile);

export async function findRelease() {
  const response=await fetch(releases+'release.json',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw Error('Update service unavailable.');
  const release=await response.json();
  if (!Number.isSafeInteger(release.version)||release.version<1||!/^[a-f0-9]{64}$/.test(release.sha256)) {
    throw Error('Invalid server release.');
  }
  return {...release,url:releases+'LOM-Server-v'+release.version+'.zip'};
}

export async function websiteReady(version) {
  const response=await fetch('https://tanisperez.com/lom/game/',{
    redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) return false;
  const page=await response.text();
  return page.includes('./app-v'+version+'.js')||page.includes('./app.js?v=v'+version+'"');
}

export async function stageRelease(dataDir,release) {
  if (process.platform==='win32') throw Error('Live installation is currently available on macOS and Linux.');
  const parent=join(dataDir,'releases');
  const target=join(parent,'v'+release.version);
  await mkdir(parent,{recursive:true,mode:0o700});
  const registered=await readFile(join(target,'.release-sha256'),'utf8').catch(()=>null);
  if (registered===release.sha256&&await readInstalledVersion(target)===release.version) return target;
  const scratch=await mkdtemp(join(parent,'.download-'));
  try {
    const zip=join(scratch,'release.zip');
    const response=await fetch(release.url,{redirect:'error',signal:AbortSignal.timeout(240000)});
    if (!response.ok||!response.body) throw Error('Could not download the new server.');
    let length=0;
    const digest=createHash('sha256');
    const verify=new Transform({transform(chunk,_,callback) {
      length+=chunk.length;
      if (length>800*1024*1024) return callback(Error('Update archive exceeds the size limit.'));
      digest.update(chunk);
      callback(null,chunk);
    }});
    await pipeline(response.body,verify,createWriteStream(zip,{flags:'wx',mode:0o600}));
    if (digest.digest('hex')!==release.sha256) throw Error('Update checksum did not match.');
    const {stdout}=await execute('unzip',['-Z1',zip],{maxBuffer:4*1024*1024});
    if (stdout.trim().split('\n').some(name=>!name.startsWith('LOM Server/')||name.includes('\\')||name.split('/').includes('..'))) {
      throw Error('Update archive has an unexpected path.');
    }
    await execute('unzip',['-q',zip,'-d',scratch],{timeout:90000});
    const game=join(scratch,'LOM Server');
    await execute(process.execPath,['--check',join(game,'server.mjs')]);
    if (await readInstalledVersion(game)!==release.version) throw Error('Update archive version mismatch.');
    const server=await readFile(join(game,'server.mjs'),'utf8');
    if (process.env.LOM_REQUIRE_LIVE==='1'&&!server.includes('MYRIA_PUBLIC_LINK')) throw Error('Install the matching live server package for this version.');
    if (!server.includes('MYRIA_UPDATE_GATE')) throw Error('This release does not support gated startup.');
    await writeFile(join(game,'.release-sha256'),release.sha256,{mode:0o600});
    await rename(game,target);
    return target;
  } finally { await rm(scratch,{recursive:true,force:true}); }
}

function localHealth(bind,port,host) {
  return new Promise(resolve=>{
    const request=get({hostname:bind,port,path:'/healthz',headers:{Host:host},timeout:1200},response=>{
      response.resume();
      resolve(response.statusCode===200);
    });
    request.on('timeout',()=>request.destroy());
    request.on('error',()=>resolve(false));
  });
}

export async function waitForRuntime(child,bind,port,host) {
  for (let attempt=0;attempt<50;attempt++) {
    if (child.exitCode!==null||child.signalCode!==null) break;
    if (await localHealth(bind,port,host)) return;
    await delay(140);
  }
  throw Error('The updated game process did not become ready.');
}

export function startRuntime(root,port,env,onExit) {
  const child=spawn(process.execPath,[join(root,'server.mjs'),String(port)],{cwd:root,stdio:['inherit','inherit','inherit','ipc'],env});
  child.on('error',error=>console.error(error.message));
  child.once('exit',onExit);
  return child;
}

export async function readInstalledVersion(root) {
  const notes=await readFile(join(root,'public','patch-notes.js'),'utf8');
  return Number(/version:'Beta v(\d+)'/.exec(notes)?.[1]);
}
