import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { patchNotes } from './public/patch-notes.js';
import { onlineProtocol } from './public/online-protocol.js';
import { startInternetTunnel } from './lom-server/tunnel.mjs';
import { findRelease, readInstalledVersion, stageRelease, startRuntime, waitForRuntime } from './lom-server/runtime-update.mjs';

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
const customUrl=values['public-url']??(values.lan||values.local?null:config.publicUrl);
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
let connectedTunnel;
if (internet) {
  // Claim the origin while an HTTPS address is assigned. This keeps the tunnel
  // from forwarding to a different program already running on the game port.
  const waiting=createServer((_,response)=>response.writeHead(503).end('LOM Server is starting.'));
  waiting.listen(gamePort,bind);
  await once(waiting,'listening');
  const starting=new AbortController();
  const stopWaiting=()=>starting.abort(Error('LOM Server stopped.'));
  process.once('SIGINT',stopWaiting);
  process.once('SIGTERM',stopWaiting);
  try { connectedTunnel=await startInternetTunnel(dataDir,gamePort,starting.signal); }
  finally {
    await new Promise(resolve=>waiting.close(resolve));
    process.removeListener('SIGINT',stopWaiting);
    process.removeListener('SIGTERM',stopWaiting);
  }
}
const publicUrl=connectedTunnel?.url??customUrl;
const origin=new URL(publicUrl??`http://${bind}:${gamePort}`);
if (origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||publicUrl&&origin.protocol!=='https:') {
  throw Error('Use a bare HTTPS origin for the public game address.');
}
const upstreamURL=new URL('/lom/game/',origin).href;
const gameURL=config.websiteRelay?'https://tanisperez.com/lom/game/?server=lom':upstreamURL;
const hostURL=gameURL+(config.websiteRelay?'&':'?')+'host=1';
const builtIn=Number(patchNotes[0].version.replace('Beta v',''));
const selection=join(dataDir,'active-version.json');
const selected=await readFile(selection,'utf8').then(JSON.parse).catch(()=>null);
let currentVersion=builtIn,runtimeRoot=root,updating=false,game,stopPending=false;
if (Number.isSafeInteger(selected?.version)&&selected.version>builtIn) {
  const next=join(dataDir,'releases','v'+selected.version);
  if (await readInstalledVersion(next).catch(()=>0)===selected.version) {
    currentVersion=selected.version;
    runtimeRoot=next;
  }
}
async function roomState() {
  return JSON.parse(await readFile(join(dataDir,'rooms.json'),'utf8').catch(error=>{
    if (error.code==='ENOENT') return '{}';
    throw error;
  }));
}
const gameEnvironment={...process.env,DATABASE_URL:'',MYRIA_DATA_DIR:dataDir,MYRIA_BIND:bind,MYRIA_ORIGIN:origin.origin,
  MYRIA_EXPECTED_HOST:origin.host,MYRIA_DEVELOPERS:'',MYRIA_CREATORS:'',MYRIA_DEVELOPER_PASSWORD:''};
const boot=directory=>startRuntime(directory,gamePort,gameEnvironment,()=>{
  if (!updating) finish();
});
function finish() {
  connectedTunnel?.tunnel.kill('SIGTERM');
  dashboard.close();
}
async function stop() {
  if (game?.exitCode!==null||game?.signalCode!==null) return;
  const ended=once(game,'exit');
  game.kill('SIGTERM');
  await ended;
}

const dashboard=createServer(async(request,response)=>{
  if (request.headers.host!==dashboardHost) return response.writeHead(403).end();
  if (request.method==='POST'&&request.url==='/apply-update') {
    if (request.headers.origin!==new URL(dashboardURL).origin) return response.writeHead(403).end();
    if (updating) return json(response,409,{error:'An update is already in progress.'});
    updating=true;
    let restarting=false;
    try {
      const release=await findRelease();
      if (release.version<=currentVersion) return json(response,200,{version:'Beta v'+currentVersion});
      if (release.protocol!==onlineProtocol||!Array.isArray(release.resumeFrom)||!release.resumeFrom.includes(currentVersion)) {
        return json(response,409,{error:'This release is not marked safe for live updates. Use its upgrade instructions.'});
      }
      const staged=await stageRelease(dataDir,release);
      restarting=true;
      await stop();
      game=boot(staged);
      await waitForRuntime(game,bind,gamePort,origin.host);
      const pointer=selection+'.new';
      await writeFile(pointer,JSON.stringify({version:release.version}),{mode:0o600});
      await rename(pointer,selection);
      runtimeRoot=staged;
      currentVersion=release.version;
      return json(response,200,{version:'Beta v'+currentVersion});
    } catch (error) {
      if (restarting) {
        await stop();
        game=boot(runtimeRoot);
        await waitForRuntime(game,bind,gamePort,origin.host).catch(problem=>console.error(problem.message));
      }
      return json(response,503,{error:error.message});
    } finally {
      updating=false;
      if (stopPending) void stop().then(finish);
    }
  }
  if (request.method!=='GET') return response.writeHead(405).end();
  if (request.url==='/') return send(response,200,'text/html; charset=utf-8',html);
  if (request.url==='/dashboard.js') return send(response,200,'text/javascript; charset=utf-8',app);
  if (request.url==='/lom-server.css') return send(response,200,'text/css; charset=utf-8',style);
  if (request.url==='/status') {
    try {
      const state=await roomState();
      const rooms=Object.values(state.rooms??{}).filter(room=>!room.closedAt&&!['victory','defeat'].includes(room.run?.phase))
        .filter(room=>/^[\w-]{12}$/.test(room.id)).map(room=>({
          id:room.id,phase:room.run?.phase??'Lobby',players:room.seats.length
        }));
      return json(response,200,{version:'Beta v'+currentVersion,protocol:onlineProtocol,gameURL,hostURL,updating,dataDir,rooms,
        access:internet?'Internet':publicUrl?'HTTPS address':lan?'Local network':'This device'});
    } catch { return json(response,503,{error:'Could not read saved rooms.'}); }
  }
  if (request.url==='/updates') {
    try {
      const release=await findRelease();
      return json(response,200,{latest:'Beta v'+release.version,available:release.version>currentVersion,
        live:release.protocol===onlineProtocol&&release.resumeFrom?.includes(currentVersion)===true,url:release.url});
    } catch { return json(response,503,{error:'Update check unavailable. Try again later.'}); }
  }
  response.writeHead(404).end();
});

dashboard.listen(dashboardPort,'127.0.0.1');
try { await once(dashboard,'listening'); }
catch (error) { connectedTunnel?.tunnel.kill('SIGTERM'); throw error; }
game=boot(runtimeRoot);
const shutdown=()=>{
  if (updating) stopPending=true;
  else void stop().then(finish);
};
process.once('SIGINT',shutdown);
process.once('SIGTERM',shutdown);
connectedTunnel?.tunnel.once('exit',shutdown);
console.log(`LOM Server · ${patchNotes[0].version}\nDashboard: ${dashboardURL}\nGame: ${gameURL}\nData: ${dataDir}`);
if (values.open) {
  const [command,args]=process.platform==='win32'?['explorer.exe',[dashboardURL]]:
    process.platform==='darwin'?['open',[dashboardURL]]:['xdg-open',[dashboardURL]];
  const browser=spawn(command,args,{stdio:'ignore'});
  browser.on('error',()=>console.log('Open the dashboard address in your browser.'));
  browser.unref();
}
