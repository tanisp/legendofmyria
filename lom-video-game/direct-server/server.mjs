import {attachRoomSockets} from './room-sockets.mjs';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { isIP } from 'node:net';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetURLs, lomRoot } from './assets.mjs';
import { renderRulebook } from './rulebook.mjs';
import { createOnlineService } from './online.mjs';
import { patchNotes } from './public/patch-notes.js';
import { onlineProtocol } from './public/online-protocol.js';

const client=JSON.parse(await readFile(new URL('./client.json',import.meta.url),'utf8'));
const staticRoot='https://tanisperez.com/lom/game/render-preview-v619';
const version=patchNotes[0].version;
const updateReady=()=>!process.env.MYRIA_UPDATE_GATE||existsSync(process.env.MYRIA_UPDATE_GATE);
const directory = fileURLToPath(new URL('public/', import.meta.url));
const host = process.env.MYRIA_BIND ?? (process.env.PORT?'0.0.0.0':'127.0.0.1');
const staging=process.env.MYRIA_DEPLOY_ENV==='staging';
const origin=process.env.MYRIA_ORIGIN??(staging?process.env.RENDER_EXTERNAL_URL:undefined);
const gameHost='lom.tanisperez.com';
const gameOrigin='https://'+gameHost;
const directHost=host==='127.0.0.1'&&process.env.MYRIA_DIRECT_HOST;
let publicOrigin=process.env.MYRIA_PUBLIC_LINK||'',linkReady=!!process.env.MYRIA_LINK_READY;
if(directHost)process.on('message',message=>{
  if(message?.type==='link'){publicOrigin=message.url;linkReady=message.ready;}
});
const expectedHost=()=>directHost?(publicOrigin?new URL(publicOrigin).host:null):process.env.MYRIA_EXPECTED_HOST;
const allowsOrigin=value=>directHost?value==='http://'+directHost||Boolean(publicOrigin)&&value===publicOrigin:Boolean(value)&&(directHost&&value==='http://'+directHost||value===origin||origin==='https://tanisperez.com'&&value===gameOrigin);
const publicArt=staging&&process.env.MYRIA_STAGING_PUBLIC_ART==='1';
const websiteLoginKey=process.env.MYRIA_WEBSITE_LOGIN_FILE?await readFile(process.env.MYRIA_WEBSITE_LOGIN_FILE,'utf8')
  .then(value=>/^[a-f0-9]{64}$/.test(value.trim())?value.trim():null,error=>{
    if (error.code==='ENOENT') return null;
    throw error;
  }):null;
const localHostRequest=request=>host==='127.0.0.1'&&request.socket?.remoteAddress==='127.0.0.1'&&
  request.headers.host==='127.0.0.1:'+port;
const options={websiteLoginKey,allowsOrigin,localHostRequest,
  directory:process.env.MYRIA_DATA_DIR,origin,
  developers:process.env.MYRIA_DEVELOPERS,developerPassword:process.env.MYRIA_DEVELOPER_PASSWORD,
  creators:process.env.MYRIA_CREATORS
};
const pool=process.env.DATABASE_URL?(await import('./online-migrate.mjs')).onlinePool(process.env.DATABASE_URL):null;
if (pool&&!origin) throw Error('Set MYRIA_ORIGIN to the staging frontend origin.');
const log=event=>{ if (process.env.MYRIA_DIAGNOSTICS!=='0') console.log(JSON.stringify({at:new Date().toISOString(),...event})); };
if (process.env.MYRIA_TRANSFER_LEGACY_ACCOUNT) {
  if (!staging||!pool||process.env.MYRIA_DATABASE_SCHEMA!=='myria_cutover') {
    throw Error('The account transfer requires the isolated PostgreSQL cutover schema.');
  }
  const [from,to,developer]=process.env.MYRIA_TRANSFER_LEGACY_ACCOUNT.split(',');
  if (options.creators!==to||options.developers!==[to,developer].join(',')) {
    throw Error('Confirm the intended creator and developer account configuration.');
  }
  const {transferGameAccount}=await import('./game-account-transfer.mjs');
  log({event:'multiplayer.account_transfer',...await transferGameAccount(pool,{from,to,developer})});
}
const backup=pool&&process.env.MYRIA_BACKUP_SIGNER&&process.env.MYRIA_BACKUP_RECIPIENT
  ?(await import('./online-backup.mjs')).createBackupEndpoint({
    pool,signer:process.env.MYRIA_BACKUP_SIGNER,recipient:process.env.MYRIA_BACKUP_RECIPIENT,
    roles:{developers:options.developers,creators:options.creators},log
  }):null;
const clientAddress=request=>{
  const forwarded=request.headers['cf-connecting-ip'];
  return process.env.MYRIA_TRUST_RENDER_EDGE==='1'&&typeof forwarded==='string'&&isIP(forwarded)
    ?forwarded:request.socket.remoteAddress;
};
// Enable journal writes after every hosted instance can read them.
const journalWrites=staging?process.env.MYRIA_ROOM_JOURNAL==='1':process.env.MYRIA_ROOM_JOURNAL!=='0';
const online=pool?(await import('./online-postgres.mjs')).createPostgresOnline({...options,pool,log,clientAddress,journalWrites,allowsOrigin}):
  options.directory?createOnlineService(options):null;
const port = Number(process.argv[2] ?? process.env.PORT ?? 8787);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.wav':'audio/wav', '.otf':'font/otf' };

const server = createServer(async (request, response) => {
  try {
    const local=directHost&&request.headers.host===directHost;
    const pcHistoryLocal=localHostRequest(request);
    if (!local && process.env.MYRIA_EXPECTED_HOST && request.headers.host!==expectedHost()) {
      const relayHost=process.env.MYRIA_RELAY_HOST_FILE&&await readFile(process.env.MYRIA_RELAY_HOST_FILE,'utf8')
        .then(value=>value.trim(),()=>null);
      if (!relayHost||request.headers.host!==relayHost) {
        return response.writeHead(421).end('Open the game address shown in LOM Server.');
      }
    }
    const url = new URL(request.url, 'http://localhost');
    const gameHome=request.headers.host===gameHost&&url.pathname==='/';
    if (url.pathname==='/internal/myria-backup'&&backup) return backup(request,response,url);
    if (url.pathname==='/lom' || url.pathname==='/lom/game') {
      response.writeHead(308,{Location:url.pathname+'/'+url.search}).end();
      return;
    }
    const landing = url.pathname==='/lom/';
    const pathname = url.pathname === '/lom/favicon.ico' ? '/favicon.ico'
      : url.pathname.startsWith('/lom/game/') ? url.pathname.slice('/lom/game'.length) : url.pathname;
    if(local&&pathname==='/invite-origin'){
      response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return response.end(JSON.stringify({origin:linkReady?publicOrigin:''}));
    }
    if (pathname==='/healthz') {
      try {
        if (pool) await pool.query("SELECT count(*)::integer AS installed FROM myria_migrations WHERE name IN ('001-online.sql','002-studio-exchange.sql')").then(result=>{
          if (result.rows[0].installed!==2) throw Error('Database migrations required');
        });
        response.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
        return response.end(JSON.stringify({status:'ready',instance:process.env.MYRIA_INSTANCE,protocol:onlineProtocol,storage:pool?'postgres':online?'sqlite':'offline',...(pool?{roomJournal:journalWrites}:{})}));
      } catch {
        response.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});
        return response.end(JSON.stringify({status:'unavailable'}));
      }
    }
    if (pathname==='/api/online/studio-exchange'&&pool) {
      response.writeHead(404,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return response.end(JSON.stringify({error:'Sign in with a Legend of Myria game account.'}));
    }
    if (pathname.startsWith('/api/online/')&&online) {
      if (!updateReady()) {
        return response.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store','Retry-After':'1'})
          .end(JSON.stringify({error:'LOM Server is finishing an update. Reconnecting…'}));
      }
      if (pathname==='/api/online/host-session'&&(!pcHistoryLocal||
          request.headers.origin!=='http://127.0.0.1:'+port)) return response.writeHead(404).end();
      if (pathname==='/api/online/history-link') {
        if (!pcHistoryLocal) return response.writeHead(404).end();
        request.pcHistoryLocal=true;
      }
      response.setHeader('X-Myria-Build',version);
      const requestOrigin=request.headers.origin;
      if (allowsOrigin(requestOrigin)) {
        response.setHeader('Access-Control-Allow-Origin',requestOrigin);
        response.setHeader('Access-Control-Allow-Credentials','true');
        response.setHeader('Vary','Origin');
      }
      if (request.method==='OPTIONS') {
        if (!allowsOrigin(requestOrigin)) return response.writeHead(403).end();
        response.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
        response.setHeader('Access-Control-Allow-Headers','Content-Type');
        return response.writeHead(204).end();
      }
      return await online(request,response,url,pathname.slice('/api/online'.length));
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (pathname==='/access.js'&&origin?.startsWith('https:')) {
      response.writeHead(200,{'Content-Type':types['.js'],'Cache-Control':'no-cache'}).end('export const developerTools = false;');
      return;
    }
    if (pathname==='/rulebook') {
      const html = await renderRulebook();
      response.writeHead(200,{
        'Content-Type':types['.html'], 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; style-src 'self'; img-src 'self'; frame-ancestors 'self'"
      });
      return response.end(request.method==='HEAD'?undefined:html);
    }
    const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
    const asset = assetURLs.get(pathname);
    const file = landing ? fileURLToPath(new URL('./site/index.html',import.meta.url)) :
      asset ? resolve(lomRoot, asset) : resolve(directory, relative);
    const type = types[extname(file)];
    if ((!landing && !asset && !file.startsWith(resolve(directory) + sep)) || !type) {
      response.writeHead(404).end('Not found');
      return;
    }
    const data = await readFile(file).catch(error=>{
      if (error.code==='ENOENT'&&publicArt&&asset&&pathname.startsWith('/assets/')) return null;
      throw error;
    });
    if (data===null) {
      response.writeHead(302,{Location:'https://tanisperez.com/lom/game'+pathname,'Cache-Control':'no-store'});
      return response.end();
    }
    // Keep the existing module and API URLs, including the paths used by sign-in cookies.
    let body=gameHome?Buffer.from(data.toString().replace('<head>','<head>\n  <base href="/lom/game/">')):data;
    if (directHost&&!local&&relative==='index.html'&&client.bundled) {
      body=Buffer.from(body.toString().replace('<head>','<head><meta name="referrer" content="no-referrer">'));
    }
    if(directHost&&!local&&relative==='index.html'&&!client.bundled){
      body=Buffer.from(body.toString()
        .replace('<head>','<head><meta name="lom-static" content="'+staticRoot+'"><meta name="referrer" content="no-referrer">')
        .replaceAll('href="./','href="'+staticRoot+'/')
        .replace(/<script type="module" src="[^"]+"><\/script>/,
          '<script type="module" crossorigin="anonymous" integrity="'+client.integrity+'" src="'+client.url+'" onerror="const s=document.createElement(\'script\');s.type=\'module\';s.src=\'./app.js\';document.body.append(s)"></script>'));
    }
    if (relative==='index.html') {
      body=Buffer.from(body.toString().replace('<head>','<head><meta name="lom-direct-host" content="1">'+
        '<meta name="myria-music" content="https://tanisperez.com/lom/game/music/">'));
    }
    if (pcHistoryLocal&&relative==='index.html') {
      body=Buffer.from(body.toString().replace('<head>','<head><meta name="lom-pc-history" content="1">'));
    }
    if(local&&relative==='index.html') body=Buffer.from(body.toString().replace('<head>', '<head><meta name="lom-invite-origin" content="'+(linkReady?publicOrigin:'')+'">'));
    if (body.length>1024 && ['.html','.js','.css','.svg'].includes(extname(file)) && /\bgzip\b/.test(request.headers['accept-encoding']||'')) {
      response.setHeader('Content-Encoding','gzip');
      response.setHeader('Vary','Accept-Encoding');
      body=gzipSync(body,{level:3});
    }
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Length': body.byteLength });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});
if(online?.view)attachRoomSockets(server,online,(name,source)=>
  updateReady()&&Boolean(name)&& (name===directHost?source==='http://'+name:
  name===expectedHost()&&allowsOrigin(source)&&new URL(source).host===name));
server.listen(port, host, () => {
  const url = `http://localhost:${server.address().port}/`;
  console.log(`Legend of Myria Beta · ${url}`);
  if (process.argv.includes('--open')) {
    import('node:child_process').then(({ spawn }) => {
      const [program,...args]=process.platform==='win32'?['cmd','/c','start','',url]:
        [process.platform==='darwin'?'open':'xdg-open',url];
      const opener = spawn(program,args,{stdio:'ignore'});
      opener.on('error', () => console.log(`Open ${url} in your browser.`));
    });
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Start the server with a different port.` : error.message);
  process.exitCode = 1;
});
let stopping=false;
function shutdown() {
  if (stopping) return;
  stopping=true;
  server.emit('shutdown-live');
  server.close(async()=>{
    online?.closeStore?.();
    await pool?.end();
    if (process.connected) process.disconnect();
  });
}
process.once('SIGTERM',shutdown);
process.on('message',message=>{if (message?.type==='shutdown') shutdown();});
