import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { assetURLs, lomRoot } from '../assets.mjs';
import { renderRulebook } from '../rulebook.mjs';

const target = process.argv[2];
if (!target) throw Error('Supply a new output directory for the staged web build.');

const output = resolve(target);
const landing = resolve(output,'lom');
const game = resolve(landing,'game');

await mkdir(output);
await mkdir(landing);
await cp(new URL('../public/',import.meta.url),game,{recursive:true});
if (process.argv.includes('--public')) {
  await writeFile(resolve(game,'access.js'),'export const developerTools = false;\n');
}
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
