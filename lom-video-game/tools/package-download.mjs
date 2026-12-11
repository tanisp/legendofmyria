import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, isAbsolute, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetURLs, lomRoot } from '../assets.mjs';
import { nextGameVersion, patchNotes, patchTags } from '../public/patch-notes.js';
import { rulebookSource } from '../rulebook.mjs';

const flags = process.argv.slice(2);
const output = resolve(flags.find(flag=>!flag.startsWith('--')) ?? 'dist');
const optimize = flags.includes('--optimize');
const publish = flags.includes('--publish');
const serverBuild = flags.includes('--server');
const publicFallback = flags.includes('--public-asset-fallback');
if (serverBuild&&publish) throw Error('Publish LOM Server as its own release.');
const sharp = optimize ? createRequire(import.meta.url)(process.env.MYRIA_SHARP_MODULE ?? 'sharp') : null;
const [{version,tags},previous] = patchNotes;
if (!tags?.length || tags.some(tag=>!Object.hasOwn(patchTags,tag))) throw Error('Choose at least one valid patch tag.');
if (previous?.version.startsWith('Beta ')) {
  const expectedVersion = nextGameVersion(previous.version);
  if (version!==expectedVersion) throw Error(`Expected ${expectedVersion} for this release.`);
}
const filename = serverBuild?'LOM-Server.zip':'Legend-of-Myria-Local.zip';
const repo = process.env.MYRIA_GITHUB_REPO ?? 'tanisp/legendofmyria';
const tag = 'video-game-'+version.replace(/^Beta /,'');
const releaseTitle = 'Legend of Myria · '+version;
const launch = `Legend of Myria · ${version}

Extract the whole ZIP. Install Node.js 22 or newer once, then use
Play Legend of Myria.command on macOS or Play Legend of Myria.cmd on Windows.
On any platform, open a terminal in this folder and run:

  node server.mjs

Open http://localhost:8787/ in your browser. Keep the terminal open while
playing. Your offline adventures and settings are saved in that browser.
Use the same browser and URL to resume. If another copy is serving port
8787, stop it before launching this release.

This folder includes the game artwork and the 2027 rulebook. Offline
adventures work without an internet connection once Node.js is installed.
Online rooms are available from the hosted game at tanisperez.com/lom/game/.
`;

async function packAssets(folder) {
  const files = new Map();
  const routes = [];
  for (const [route,relative] of assetURLs) {
    // This board already ships as public/art/boards/battlefield.jpg.
    if (route.startsWith('/assets/battlefield/')) continue;
    const source = isAbsolute(relative) ? relative : resolve(lomRoot,relative);
    let file = files.get(source);
    if (!file) {
      const extension = extname(source).toLowerCase();
      const webp = sharp && ['.jpg','.jpeg','.png'].includes(extension);
      const suffix = webp ? '.webp' : extension;
      file = 'bundled'+route+(extname(route) ? '' : suffix);
      files.set(source,file);
    }
    routes.push([route,file]);
  }
  const pending = files.entries();
  const copyAsset = async () => {
    for (const [source,file] of pending) {
      const target=resolve(folder,file);
      await mkdir(dirname(target),{recursive:true});
      try {
        const route=routes.find(([,asset])=>asset===file)?.[0];
        const fallback=async(error)=>{
          if (!publicFallback||error.code!=='ENOENT'||!route?.startsWith('/assets/')) throw error;
          const reply=await fetch('https://tanisperez.com/lom/game'+route,{
            redirect:'error',signal:AbortSignal.timeout(20000)
          });
          if (!reply.ok||!reply.headers.get('content-type')?.startsWith('image/')) {
            throw Error('Published asset is unavailable ('+reply.status+').');
          }
          return Buffer.from(await reply.arrayBuffer());
        };
        if (file.endsWith('.webp')&&sharp) {
          const bytes=await readFile(source).catch(fallback);
          const board=/\/(map|rewards)\.webp$/.test(file);
          const limit=board?3600:1800;
          await sharp(bytes).rotate().resize({
            width:limit,height:limit,fit:'inside',withoutEnlargement:true
          }).webp({quality:91,alphaQuality:100}).toFile(target);
        } else if (publicFallback) {
          await writeFile(target,await readFile(source).catch(fallback));
        } else await copyFile(source,target);
      } catch (problem) {
        throw Error(`Could not bundle ${source} for ${file}: ${problem.message}`,{cause:problem});
      }
    }
  };
  const workers = await Promise.allSettled(Array.from({length:4},()=>copyAsset()));
  const failure = workers.find(worker=>worker.status==='rejected');
  if (failure) throw failure.reason;
  await writeFile(resolve(folder,'download-assets.json'),JSON.stringify({version,routes},null,2)+'\n');
  return routes.length;
}

function publishArchive(archive,checksum) {
  const releaseArgs=['--repo',repo];
  const existing=spawnSync('gh',['release','view',tag,...releaseArgs],{encoding:'utf8'});
  if (existing.error) throw existing.error;
  if (existing.status!==0) {
    if (!/release not found/i.test(existing.stderr)) throw Error(existing.stderr.trim());
    execFileSync('gh',['release','create',tag,archive,checksum,...releaseArgs,'--verify-tag',
      '--title',releaseTitle,'--notes',`Download **${filename}**, extract it, and use the included launcher or run \`node server.mjs\` with Node.js 22 or newer. The 2027 rulebook and all playable artwork are included.\n\n`+
      patchNotes[0].notes.map(note=>'- '+note).join('\n')
    ],{stdio:'inherit'});
  } else {
    execFileSync('gh',['release','upload',tag,archive,checksum,...releaseArgs,'--clobber'],{stdio:'inherit'});
  }
}

await mkdir(output,{recursive:true});
const scratch=await mkdtemp(resolve(output,'.myria-download-'));
try {
  const folderName=serverBuild?'LOM Server':'Legend of Myria';
  const folder=resolve(scratch,folderName);
  await mkdir(folder);
  for (const name of ['server.mjs','assets.mjs','online.mjs','history-sync.mjs','pc-history-sync.mjs','rulebook.mjs','package.json',
    'Play Legend of Myria.command','public','vendor','content/2027-catalog.json',
    'content/rulebook-diagrams','site/index.html']) {
    const target=resolve(folder,name);
    await mkdir(dirname(target),{recursive:true});
    await cp(new URL('../'+name,import.meta.url),target,{recursive:true,
      filter:path=>!path.endsWith('.DS_Store')});
  }
  const rulebook=resolve(folder,'content/Rulebook 2027.md');
  await copyFile(rulebookSource,rulebook);
  if (serverBuild) {
    for (const name of ['lom-server.mjs','lom-server']) {
      await cp(new URL('../'+name,import.meta.url),resolve(folder,name),{recursive:true});
    }
    for (const name of ['README.txt','Start LOM Server.command','Start LOM Server.cmd','lom-server.example.json']) {
      await cp(resolve(folder,'lom-server',name),resolve(folder,name));
    }
    // Overlay only the direct host implementation. The website keeps its PostgreSQL backend.
    const overlay=new URL('../direct-server/',import.meta.url);
    const staleClient=resolve(fileURLToPath(new URL('public/',overlay)));
    await cp(overlay,folder,{recursive:true,force:true,
      filter:source=>source!==staleClient&&!source.startsWith(staleClient+sep)});
    await writeFile(resolve(folder,'client.json'),JSON.stringify({bundled:true})+'\n');
    await writeFile(resolve(folder,'public/access.js'),'export const developerTools = false;\n');
  } else {
    await writeFile(resolve(folder,'README.txt'),launch);
    await writeFile(resolve(folder,'Play Legend of Myria.cmd'),
      '@echo off\r\ncd /d "%~dp0"\r\nwhere node >nul 2>nul\r\nif errorlevel 1 (\r\n  echo Install Node.js 22 or newer, then open this launcher again.\r\n  pause\r\n  exit /b 1\r\n)\r\nnode server.mjs 8787 --open\r\nif errorlevel 1 pause\r\n');
    await writeFile(resolve(folder,'public/access.js'),'export const developerTools = false;\nexport const offlineDownload = true;\n');
  }
  const routes=await packAssets(folder);
  const temporaryArchive=resolve(scratch,filename);
  execFileSync('zip',['-q','-r','-1',temporaryArchive,folderName],{cwd:scratch,stdio:'inherit'});
  execFileSync('unzip',['-tq',temporaryArchive],{stdio:'inherit'});
  const hash=createHash('sha256');
  for await (const bytes of createReadStream(temporaryArchive)) hash.update(bytes);
  const archive=resolve(output,filename);
  const checksum=archive+'.sha256';
  await rename(temporaryArchive,archive);
  await writeFile(checksum,hash.digest('hex')+'  '+filename+'\n');
  console.log(`${version}: packaged ${routes} asset routes in ${archive}`);
  if (publish) publishArchive(archive,checksum);
} finally {
  await rm(scratch,{recursive:true,force:true});
}
