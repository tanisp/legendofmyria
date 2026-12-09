import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { patchNotes } from './public/patch-notes.js';
import { onlineProtocol } from './public/online-protocol.js';

const {values}=parseArgs({options:{lan:{type:'boolean'},open:{type:'boolean'},port:{type:'string'},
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
const publicUrl=values['public-url']??config.publicUrl;
const lan=Boolean(!publicUrl&&(values.lan||config.lan));
const bind=lan?(config.lanAddress??candidates[0]):'127.0.0.1';
if (lan&&!candidates.includes(bind)) throw Error('No configured private IPv4 address was found. Check Wi-Fi or start without --lan.');
const origin=new URL(publicUrl??`http://${bind}:${gamePort}`);
if (origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||publicUrl&&origin.protocol!=='https:') {
  throw Error('Use a bare HTTPS origin for the public game address.');
}
const dataDir=resolve(values['data-dir']??process.env.LOM_SERVER_DATA_DIR??(
  process.platform==='darwin'?join(homedir(),'Library','Application Support','LOM Server'):
    process.platform==='win32'?join(process.env.LOCALAPPDATA??homedir(),'LOM Server'):
      join(process.env.XDG_DATA_HOME??join(homedir(),'.local','share'),'lom-server')));
const dashboardHost=`127.0.0.1:${dashboardPort}`;
const dashboardURL='http://'+dashboardHost+'/';
const gameURL=new URL('/lom/game/',origin).href;
const hostURL=gameURL+'?host=1';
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
const dashboard=createServer(async(request,response)=>{
  if (request.headers.host!==dashboardHost||request.method!=='GET') return response.writeHead(403).end();
  if (request.url==='/') return send(response,200,'text/html; charset=utf-8',html);
  if (request.url==='/dashboard.js') return send(response,200,'text/javascript; charset=utf-8',app);
  if (request.url==='/lom-server.css') return send(response,200,'text/css; charset=utf-8',style);
  if (request.url==='/status') {
    try {
      const state=JSON.parse(await readFile(join(dataDir,'rooms.json'),'utf8').catch(error=>{
        if (error.code==='ENOENT') return '{}';
        throw error;
      }));
      const rooms=Object.values(state.rooms??{}).filter(room=>!room.closedAt&&!['victory','defeat'].includes(room.run?.phase))
        .filter(room=>/^[\w-]{12}$/.test(room.id)).map(room=>({
          id:room.id,phase:room.run?.phase??'Lobby',players:room.seats.length
        }));
      return json(response,200,{version:patchNotes[0].version,protocol:onlineProtocol,gameURL,hostURL,dataDir,rooms,
        access:publicUrl?'HTTPS address':lan?'Local network':'This device'});
    } catch { return json(response,503,{error:'Could not read saved rooms.'}); }
  }
  if (request.url==='/updates') {
    try {
      const responseFromGitHub=await fetch('https://api.github.com/repos/tanisp/legendofmyria/releases?per_page=50',{
        headers:{Accept:'application/vnd.github+json','User-Agent':'LOM-Server'},signal:AbortSignal.timeout(7000)
      });
      if (!responseFromGitHub.ok) throw Error('Update service unavailable.');
      const releases=(await responseFromGitHub.json()).filter(release=>!release.draft&&/^lom-server-v\d+$/.test(release.tag_name))
        .sort((a,b)=>Number(b.tag_name.slice(12))-Number(a.tag_name.slice(12)));
      const latest=releases[0]?.tag_name;
      return json(response,200,{latest:latest??null,
        available:Boolean(latest&&Number(latest.slice(12))>Number(patchNotes[0].version.replace('Beta v',''))),
        url:latest?'https://github.com/tanisp/legendofmyria/releases/tag/'+latest:null});
    } catch { return json(response,503,{error:'Update check unavailable. Try again later.'}); }
  }
  response.writeHead(404).end();
});

dashboard.listen(dashboardPort,'127.0.0.1');
await once(dashboard,'listening');
const game=spawn(process.execPath,[join(root,'server.mjs'),String(gamePort)],{cwd:root,stdio:'inherit',
  env:{...process.env,DATABASE_URL:'',MYRIA_DATA_DIR:dataDir,MYRIA_BIND:bind,MYRIA_ORIGIN:origin.origin,
    MYRIA_EXPECTED_HOST:origin.host,MYRIA_DEVELOPERS:'',MYRIA_CREATORS:'',MYRIA_DEVELOPER_PASSWORD:''}});
const ended=once(game,'exit');
process.once('SIGINT',()=>game.kill('SIGTERM'));
process.once('SIGTERM',()=>game.kill('SIGTERM'));
game.once('exit',()=>dashboard.close());
console.log(`LOM Server · ${patchNotes[0].version}\nDashboard: ${dashboardURL}\nGame: ${gameURL}\nData: ${dataDir}`);
if (values.open) {
  const [command,args]=process.platform==='win32'?['explorer.exe',[dashboardURL]]:
    process.platform==='darwin'?['open',[dashboardURL]]:['xdg-open',[dashboardURL]];
  const browser=spawn(command,args,{stdio:'ignore'});
  browser.on('error',()=>console.log('Open the dashboard address in your browser.'));
  browser.unref();
}
const [exit]=await ended;
process.exitCode=exit??0;
