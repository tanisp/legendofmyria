import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { access, chmod, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const release='2026.12.0';
const builds={
  'darwin-arm64':['darwin-arm64.tgz','898c3fbb9660b56c1badc03e9cb978e9c503c206dc9ce611126da681de726d60'],
  'darwin-x64':['darwin-amd64.tgz','09d1bf18ac1659e14d008e4111be2e312b0227173ace39f96219c8e1fa3bf5a7'],
  'linux-arm64':['linux-arm64','113022beb797eb4bb1fa4a32f451aac7ea013dbfad1a55ee22b59c424bf2d373'],
  'linux-x64':['linux-amd64','55a73f40dfac9bee4a3bde83d8e8ff9364ba35816c4921adca949dc4fb9ba3ef'],
  'win32-x64':['windows-amd64.exe','d0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba']
};

async function tunnelProgram(dataDir,signal) {
  if (process.env.LOM_CLOUDFLARED) return process.env.LOM_CLOUDFLARED;
  const build=builds[process.platform+'-'+process.arch];
  if (!build) throw Error('Install cloudflared and set LOM_CLOUDFLARED to its executable path.');
  const [asset,digest]=build;
  const file=process.platform==='win32'?'cloudflared.exe':'cloudflared';
  const cache=join(dataDir,'tools',release);
  const installed=join(cache,file);
  if (await access(installed).then(()=>true,()=>false)) return installed;
  await mkdir(cache,{recursive:true,mode:0o700});
  const temporary=await mkdtemp(join(cache,'download-'));
  try {
    console.log('Downloading the Cloudflare tunnel helper for Internet play…');
    const response=await fetch(`https://github.com/cloudflare/cloudflared/releases/download/${release}/cloudflared-${asset}`,{
      signal:AbortSignal.any([signal,AbortSignal.timeout(90000)])
    });
    if (!response.ok) throw Error('Could not download the Cloudflare helper ('+response.status+').');
    const bytes=Buffer.from(await response.arrayBuffer());
    if (createHash('sha256').update(bytes).digest('hex')!==digest) throw Error('Cloudflare helper checksum did not match.');
    const executable=join(temporary,file);
    if (asset.endsWith('.tgz')) {
      const archive=join(temporary,'cloudflared.tgz');
      await writeFile(archive,bytes);
      await promisify(execFile)('tar',['-xzf',archive,'-C',temporary,file]);
    } else await writeFile(executable,bytes);
    await chmod(executable,0o700);
    await rename(executable,installed);
    return installed;
  } finally { await rm(temporary,{recursive:true,force:true}); }
}

async function cloudflareTunnel(dataDir,port,signal) {
  const program=await tunnelProgram(dataDir,signal);
  signal.throwIfAborted();
  const tunnel=spawn(program,['tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:'+port],
    {stdio:['ignore','pipe','pipe']});
  try {
    const url=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Timed out opening the Internet link.')),35000);
      let output='';
      const finish=(error,value)=>{
        clearTimeout(timer);
        signal.removeEventListener('abort',onAbort);
        if (error) reject(error);
        else resolve(value);
      };
      const onAbort=()=>finish(signal.reason);
      signal.addEventListener('abort',onAbort,{once:true});
      tunnel.once('error',error=>finish(error));
      tunnel.once('exit',code=>finish(Error('Cloudflare tunnel stopped ('+code+'). '+output.trim().slice(-450))));
      const capture=chunk=>{
        output=(output+chunk).slice(-6000);
        const match=output.match(/https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.trycloudflare\.com\b/);
        if (match) finish(null,match[0]);
      };
      tunnel.stdout.on('data',capture);
      tunnel.stderr.on('data',capture);
    });
    return {url,tunnel};
  } catch (error) {
    tunnel.kill('SIGTERM');
    throw error;
  }
}

export async function sshTunnel(dataDir,port,signal) {
  if (process.platform!=='darwin') return cloudflareTunnel(dataDir,port,signal);
  const {fileURLToPath}=await import('node:url');
  const hosts=fileURLToPath(new URL('./localhost-run.hosts',import.meta.url));
  const tunnel=spawn('/usr/bin/ssh',['-F','/dev/null','-T','-o','StrictHostKeyChecking=yes',
    '-o','UserKnownHostsFile="'+hosts+'"','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','IdentityFile=none',
    '-o','IdentityAgent=none','-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=20',
    '-o','ServerAliveCountMax=3','-R','80:127.0.0.1:'+port,'nokey@localhost.run'],{stdio:['ignore','pipe','pipe'],signal});
  try {
    const url=await new Promise((resolve,reject)=>{
      let output='';
      const timeout=setTimeout(()=>reject(Error('Invite timed out')),25000);
      const fail=error=>{clearTimeout(timeout);reject(error)};
      tunnel.once('error',fail);
      tunnel.once('exit',()=>fail(Error('Tunnel closed '+output.slice(-180))));
      for(const stream of [tunnel.stdout,tunnel.stderr]) stream.on('data',data=>{
        output=(output+data).slice(0,16384);
        const match=output.match(/https:\/\/[a-z0-9-]+(?:\.app)?\.lhr\.life\b/i);
        if(match){clearTimeout(timeout);resolve(match[0])}
      });
    });
    return {url,tunnel};
  } catch(error) {
    tunnel.kill();
    signal.throwIfAborted();
    throw error;
  }
}

export async function startInternetTunnel(dataDir,port,signal,cloudFirst=true){
  if(process.platform!=='darwin')return cloudflareTunnel(dataDir,port,signal);
  const [first,second]=cloudFirst?[cloudflareTunnel,sshTunnel]:[sshTunnel,cloudflareTunnel];
  try{return await first(dataDir,port,signal)}
  catch(error){signal.throwIfAborted();return second(dataDir,port,signal)}
}
