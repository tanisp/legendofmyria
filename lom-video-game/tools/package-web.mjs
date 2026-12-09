import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { assetURLs, lomRoot } from '../assets.mjs';
import { renderRulebook } from '../rulebook.mjs';

const target = process.argv[2];
if (!target) throw Error('Supply a new output directory for the staged web build.');

const frontendOnly=process.argv.includes('--frontend-only');
const remoteAPI=process.env.MYRIA_STAGED_ONLINE_API;
const studioRoute=process.env.MYRIA_STAGED_STUDIO_EXCHANGE;
if (remoteAPI) {
  const api=new URL(remoteAPI);
  if (api.protocol!=='https:'||api.username||api.password||api.search||api.hash||
      api.pathname!=='/lom/game/api/online/'||!/^[a-z0-9.-]+$/.test(api.hostname)) {
    throw Error('Use an HTTPS staging API base ending in /lom/game/api/online/.');
  }
}
if (studioRoute&&(!remoteAPI||!/^\/(?!\/)[a-z0-9/_-]+$/i.test(studioRoute))) {
  throw Error('Use a same-origin Studio exchange path with a staging API.');
}

if (frontendOnly&&!remoteAPI) throw Error('A staging API is required for a frontend-only overlay.');

const output = resolve(target);
const landing = resolve(output,'lom');
const game = resolve(landing,'game');

await mkdir(output);
await mkdir(landing);
await cp(new URL('../public/',import.meta.url),game,{recursive:true});
if (remoteAPI) {
  const file=resolve(game,'index.html');
  const tags=[`<meta name="myria-online-api" content="${new URL(remoteAPI).href}">`];
  if (studioRoute) tags.push(`<meta name="myria-studio-exchange" content="${studioRoute}">`);
  await writeFile(file,(await readFile(file,'utf8')).replace('</head>',tags.join('\n  ')+'\n</head>'));
}
if (process.argv.includes('--public')) {
  await writeFile(resolve(game,'access.js'),'export const developerTools = false;\n');
}
if (frontendOnly) {
  console.log(`Packaged the staged game frontend overlay in ${game}`);
} else {
  await copyFile(new URL('../site/index.html',import.meta.url),resolve(landing,'index.html'));
  await copyFile(resolve(game,'favicon.ico'),resolve(landing,'favicon.ico'));
  await writeFile(resolve(game,'rulebook.html'),await renderRulebook());

  const assetRoutes = [];
  for (const [route,file] of assetURLs) {
    // The web game uses the optimized boards in public/art/boards.
    if (route.startsWith('/assets/battlefield/')) continue;
    const webFile = route.slice(1)+(extname(route)?'':extname(file));
    const destination = resolve(game,webFile);
    await mkdir(dirname(destination),{recursive:true});
    await copyFile(resolve(lomRoot,file),destination);
    if (!extname(route)) assetRoutes.push(extname(file).slice(1));
  }

  const rewriteAssets = [...new Set(assetRoutes)].sort().map(extension =>
    `RewriteCond %{REQUEST_FILENAME}.${extension} -f\nRewriteRule ^(assets/.+)$ $1.${extension} [END]`
  );
  await writeFile(resolve(game,'.htaccess'),[
    'RewriteEngine On',
    'RewriteRule ^rulebook$ rulebook.html [END]',
    ...rewriteAssets,
    await readFile(new URL('../site/game-cache.conf',import.meta.url),'utf8')
  ].join('\n'));
  console.log(`Packaged the landing page and local-play beta in ${landing}`);
}
