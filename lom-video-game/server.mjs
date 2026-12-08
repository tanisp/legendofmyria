import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetURLs, lomRoot } from './assets.mjs';
import { renderRulebook } from './rulebook.mjs';
import { createOnlineService } from './online.mjs';

const directory = fileURLToPath(new URL('public/', import.meta.url));
const host = process.env.MYRIA_BIND ?? '127.0.0.1';
const online = process.env.MYRIA_DATA_DIR ? createOnlineService({
  directory:process.env.MYRIA_DATA_DIR,origin:process.env.MYRIA_ORIGIN,
  developers:process.env.MYRIA_DEVELOPERS,developerPassword:process.env.MYRIA_DEVELOPER_PASSWORD,
  creators:process.env.MYRIA_CREATORS
}) : null;
const port = Number(process.argv[2] ?? 8787);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.otf':'font/otf' };

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname==='/lom' || url.pathname==='/lom/game') {
      response.writeHead(308,{Location:url.pathname+'/'+url.search}).end();
      return;
    }
    const landing = url.pathname==='/lom/';
    const pathname = url.pathname === '/lom/favicon.ico' ? '/favicon.ico'
      : url.pathname.startsWith('/lom/game/') ? url.pathname.slice('/lom/game'.length) : url.pathname;
    if (pathname.startsWith('/api/online/')&&online) {
      return await online(request,response,url,pathname.slice('/api/online'.length));
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    if (pathname==='/access.js'&&process.env.MYRIA_ORIGIN?.startsWith('https:')) {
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
    const data = await readFile(file);
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Length': data.byteLength });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404).end('Not found');
  }
});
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
