import {inspectStore} from './room-store.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { patchNotes } from './public/patch-notes.js';
import { onlineProtocol } from './public/online-protocol.js';
import { maintainLink } from './lom-server/link.mjs';
import {randomUUID} from 'node:crypto';
import { findRelease, readInstalledVersion, stageRelease, startRuntime, waitForRuntime, websiteReady } from './lom-server/runtime-update.mjs';

const {values}=parseArgs({options:{lan:{type:'boolean'},local:{type:'boolean'},open:{type:'boolean'},port:{type:'string'},
  'dashboard-port':{type:'string'},'data-dir':{type:'string'},'public-url':{type:'string'}}});
const root=fileURLToPath(new URL('./',import.meta.url));
const config=await readFile(join(root,'lom-server.json'),'utf8').then(JSON.parse,error=>{
  if (error.code==='ENOENT') return {};
  throw error;
});
function port(value) {
  const number=Number(value);
  if (!Number.isInteger(number)||number<1024||number>65535) throw Error('Use a port from 1024 to 65535.');
  return number;
}
const gamePort=port(values.port??config.port??8791);
const dashboardPort=port(values['dashboard-port']??config.dashboardPort??8790);
if (gamePort===dashboardPort) throw Error('The game and dashboard need different ports.');
const candidates=Object.values(networkInterfaces()).flat().filter(entry=>entry?.family==='IPv4'&&!entry.internal&&
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address)).map(entry=>entry.address);
const forwarded=process.env.LOM_DIRECT_ORIGIN;
if(forwarded&&(!/^https:\/\//.test(forwarded)||new URL(forwarded).origin!==forwarded||config.websiteRelay))throw Error('Invalid direct HTTPS origin.');
const customUrl=forwarded??values['public-url']??(values.lan||values.local?null:config.publicUrl);
const lan=Boolean(!customUrl&&!values.local&&(values.lan||config.lan));
const internet=!customUrl&&!lan&&!values.local;
const bind=lan?(config.lanAddress??candidates[0]):'127.0.0.1';
if (lan&&!candidates.includes(bind)) throw Error('No configured private IPv4 address was found. Check Wi-Fi or start without --lan.');
const dataDir=resolve(values['data-dir']??process.env.LOM_SERVER_DATA_DIR??(
  process.platform==='darwin'?join(homedir(),'Library','Application Support','LOM Server'):
    process.platform==='win32'?join(process.env.LOCALAPPDATA??homedir(),'LOM Server'):
      join(process.env.XDG_DATA_HOME??join(homedir(),'.local','share'),'lom-server')));
const dashboardHost=`127.0.0.1:${dashboardPort}`;
const dashboardURL='http://'+dashboardHost+'/';
const [html,app,style]=await Promise.all([
  readFile(join(root,'lom-server/dashboard.html')),
  readFile(join(root,'lom-server/dashboard.js')),
  readFile(join(root,'public/lom-server.css'))
]);
const send=(response,status,type,body)=>response.writeHead(status,{
  'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'"
}).end(body);
const json=(response,status,body)=>send(response,status,'application/json',JSON.stringify(body));
await mkdir(dataDir,{recursive:true,mode:0o700});
const linkStop=new AbortController(),proof=randomUUID();
const automaticLink=internet&&!config.websiteRelay;
if(internet&&config.websiteRelay)throw Error('Website relay needs a configured publicUrl.');
if(automaticLink)process.env.LOM_REQUIRE_LIVE='1';
const publicUrl=automaticLink?'https://pending.invalid':customUrl;
let publicOrigin=forwarded||'',linkReady=Boolean(forwarded);
const origin=new URL(config.websiteRelay?'https://tanisperez.com':publicUrl??`http://${bind}:${gamePort}`);
if (origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||publicUrl&&origin.protocol!=='https:') {
  throw Error('Use a bare HTTPS origin for the public game address.');
}
const upstreamURL=new URL('/lom/game/',origin).href;
let gameURL=automaticLink?'':config.websiteRelay?'https://tanisperez.com/lom/game/?server=lom':upstreamURL;
const directHost=(forwarded||internet&&!config.websiteRelay)?'127.0.0.1:'+gamePort:'';
const hostURL=(directHost?'http://'+directHost+'/lom/game/':gameURL)+(config.websiteRelay?'&':'?')+'host=1';
const builtIn=Number(patchNotes[0].version.replace('Beta v',''));
const selection=join(dataDir,'active-version.json');
const selected=await readFile(selection,'utf8').then(JSON.parse).catch(()=>null);
const automaticUpdates=config.automaticUpdates!==false;
const overrideInterval=Number(process.env.LOM_UPDATE_CHECK_MS);
const checkInterval=Number.isSafeInteger(overrideInterval)&&overrideInterval>=1000?overrideInterval:60_000;
let currentVersion=builtIn,runtimeRoot=root,updating=false,checking=false,game,stopPending=false;
let timer,updateStatus='',failedRelease=null;
if (Number.isSafeInteger(selected?.version)&&selected.version>builtIn) {
  const next=join(dataDir,'releases','v'+selected.version);
  if (await readInstalledVersion(next).catch(()=>0)===selected.version) {
    currentVersion=selected.version;
    runtimeRoot=next;
  }
}
const gameEnvironment={...process.env,DATABASE_URL:'',MYRIA_DATA_DIR:dataDir,MYRIA_BIND:bind,MYRIA_ORIGIN:origin.origin,
  MYRIA_INSTANCE:proof,MYRIA_DIRECT_HOST:directHost,MYRIA_EXPECTED_HOST:origin.host,MYRIA_RELAY_HOST_FILE:config.websiteRelay?join(dataDir,'website-relay-host'):'',MYRIA_WEBSITE_LOGIN_FILE:config.websiteRelay?join(dataDir,'website-login-key'):'',MYRIA_DEVELOPERS:'',MYRIA_CREATORS:'',MYRIA_DEVELOPER_PASSWORD:''};
const boot=(directory,gate)=>startRuntime(directory,gamePort,{...gameEnvironment,MYRIA_PUBLIC_LINK:publicOrigin,MYRIA_LINK_READY:linkReady?'1':'',MYRIA_UPDATE_GATE:gate??''},()=>{
  if (!updating) finish();
});
function finish() {
  stopPending=true;
  clearTimeout(timer);
  linkStop.abort();
  dashboard.close(()=>{if (process.connected) process.disconnect();});
}
async function stop() {
  if (game?.exitCode!==null||game?.signalCode!==null) return;
  const ended=once(game,'exit');
  if (game.connected) game.send({type:'shutdown'},error=>{
    if (error) game.kill('SIGTERM');
  });
  else game.kill('SIGTERM');
  await ended;
}

const compatible=release=>release.protocol===onlineProtocol&&
  Array.isArray(release.resumeFrom)&&release.resumeFrom.includes(currentVersion);

async function applyUpdate(release) {
  updating=true;
  updateStatus='Verifying Beta v'+release.version+'…';
  let gateFolder,restarting=false,pointerChanged=false;
  const pointer=selection+'.new';
  const previousPointer=await readFile(selection).catch(error=>{
    if (error.code==='ENOENT') return null;
    throw error;
  }).catch(error=>error);
  try {
    if (previousPointer instanceof Error) throw previousPointer;
    if (config.websiteRelay&&!await websiteReady(release.version)) {
      updateStatus='Waiting for Beta v'+release.version+' on tanisperez.com.';
      return false;
    }
    const staged=await stageRelease(dataDir,release);
    if (!(await readFile(join(staged,'online.mjs'),'utf8')).includes('./room-store.mjs') ||
        !(await readFile(join(staged,'room-store.mjs'),'utf8')).includes('rooms.sqlite'))
      throw Error('Update lacks SQLite room support. Keeping the current server.');
    if (stopPending||config.websiteRelay&&!await websiteReady(release.version)) return false;
    gateFolder=await mkdtemp(join(dataDir,'.update-'));
    const gate=join(gateFolder,'ready');
    updateStatus='Restarting the game process…';
    restarting=true;
    await stop();
    game=boot(staged,gate);
    await waitForRuntime(game,bind,gamePort,directHost||origin.host);
    await writeFile(pointer,JSON.stringify({version:release.version}),{mode:0o600});
    await rename(pointer,selection);
    pointerChanged=true;
    await writeFile(gate,'ready',{mode:0o600});
    // The running process needs this gate for its lifetime.
    game.once('exit',()=>{ void rm(gateFolder,{recursive:true,force:true}).catch(()=>{}); });
    runtimeRoot=staged;
    currentVersion=release.version;
    updateStatus='Installed Beta v'+currentVersion+'.';
    failedRelease=null;
    return true;
  } catch (error) {
    if (restarting) {
      await stop();
      if (pointerChanged) {
        if (previousPointer) {
          await writeFile(pointer,previousPointer,{mode:0o600});
          await rename(pointer,selection);
        } else await rm(selection,{force:true});
      }
      game=boot(runtimeRoot);
      await waitForRuntime(game,bind,gamePort,directHost||origin.host).catch(problem=>console.error(problem.message));
    }
    if (gateFolder) await rm(gateFolder,{recursive:true,force:true});
    failedRelease={version:release.version,sha256:release.sha256,retryAt:Date.now()+600_000};
    updateStatus='Update could not be installed. '+error.message;
    throw error;
  } finally {
    updating=false;
    if (stopPending) void stop().then(finish);
  }
}

async function checkAutomatically() {
  if (!checking&&!updating&&!stopPending) {
    checking=true;
    try {
      const release=await findRelease();
      if (!release) return;
      const waiting=failedRelease?.version===release.version&&failedRelease.sha256===release.sha256&&
        failedRelease.retryAt>Date.now();
      if (release.version>currentVersion&&compatible(release)&&!waiting&&!stopPending) {
        await applyUpdate(release);
      } else if (release.version>currentVersion&&!compatible(release)) {
        updateStatus='Beta v'+release.version+' requires a manual upgrade.';
      }
    } catch (error) { console.warn('LOM Server update check: '+error.message); }
    finally {
      checking=false;
      if (!stopPending) timer=setTimeout(checkAutomatically,checkInterval);
    }
  } else if (!stopPending) timer=setTimeout(checkAutomatically,checkInterval);
}

const dashboard=createServer(async(request,response)=>{
  if (request.headers.host!==dashboardHost) return response.writeHead(403).end();
  if (request.method==='POST'&&request.url==='/apply-update') {
    if (request.headers.origin!==new URL(dashboardURL).origin) return response.writeHead(403).end();
    if (updating||checking) return json(response,409,{error:'An update check is already in progress.'});
    checking=true;
    try {
      const release=await findRelease();
      if (!release||release.version<=currentVersion) return json(response,200,{version:'Beta v'+currentVersion});
      if (!compatible(release)) return json(response,409,{error:'This release requires a manual upgrade.'});
      if (!await applyUpdate(release)) return json(response,409,{error:updateStatus});
      return json(response,200,{version:'Beta v'+currentVersion});
    } catch (error) { return json(response,503,{error:error.message}); }
    finally { checking=false; }
  }
  if (request.method!=='GET') return response.writeHead(405).end();
  if (request.url==='/') return send(response,200,'text/html; charset=utf-8',html);
  if (request.url==='/dashboard.js') return send(response,200,'text/javascript; charset=utf-8',app);
  if (request.url==='/lom-server.css') return send(response,200,'text/css; charset=utf-8',style);
  if (request.url==='/status') {
    try {
      const rooms=inspectStore(dataDir,reader=>reader.lobbies());
      return json(response,200,{version:'Beta v'+currentVersion,protocol:onlineProtocol,gameURL,hostURL,updating,automaticUpdates,updateStatus,dataDir,rooms,
        access:forwarded?'Direct HTTPS':automaticLink&&!linkReady?'Internet reconnecting':internet?'Internet':publicUrl?'HTTPS address':lan?'Local network':'This device'});
    } catch { return json(response,503,{error:'Could not read saved rooms.'}); }
  }
  if (request.url==='/updates') {
    try {
      const release=await findRelease();
      if (!release) return json(response,200,{latest:null,available:false});
      return json(response,200,{latest:'Beta v'+release.version,available:release.version>currentVersion,
        live:compatible(release),url:release.url});
    } catch { return json(response,503,{error:'Update check unavailable. Try again later.'}); }
  }
  response.writeHead(404).end();
});

dashboard.listen(dashboardPort,'127.0.0.1');
try { await once(dashboard,'listening'); }
catch (error) { linkStop.abort(); throw error; }
game=boot(runtimeRoot);
if (automaticUpdates) timer=setTimeout(checkAutomatically,checkInterval);
const shutdown=()=>{
  stopPending=true;
  clearTimeout(timer);
  if (!updating) void stop().then(finish);
};
process.once('SIGINT',shutdown);
process.once('SIGTERM',shutdown);
if (process.send) process.on('message',message=>{
  if (message?.type==='shutdown') shutdown();
});
if(automaticLink){
  // Only forward once our own game process is bound to this port.
  await waitForRuntime(game,bind,gamePort,directHost);
  void maintainLink({dataDir,port:gamePort,proof,signal:linkStop.signal,announce(url,ready){
    publicOrigin=url;
    linkReady=ready;
    gameURL=ready?url+'/lom/game/':'';
    if(game?.connected)game.send({type:'link',url,ready},()=>{});
    if(ready)console.log('Internet link verified. See the dashboard for the current invitation.');
  }});
}
console.log(`LOM Server · ${patchNotes[0].version}\nDashboard: ${dashboardURL}\nHost: ${hostURL}\nData: ${dataDir}`);
if (values.open) {
  const [command,args]=process.platform==='win32'?['explorer.exe',[dashboardURL]]:
    process.platform==='darwin'?['open',[dashboardURL]]:['xdg-open',[dashboardURL]];
  const browser=spawn(command,args,{stdio:'ignore'});
  browser.on('error',()=>console.log('Open the dashboard address in your browser.'));
  browser.unref();
}
