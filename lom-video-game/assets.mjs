import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { enemies, relics } from './public/content.js';

const downloadManifest = new URL('./download-assets.json',import.meta.url);
const download = existsSync(downloadManifest) ? JSON.parse(await readFile(downloadManifest,'utf8')) : null;
export const lomRoot = download ? fileURLToPath(new URL('./',import.meta.url)) : process.env.MYRIA_ASSET_ROOT
  ? resolve(process.env.MYRIA_ASSET_ROOT)
  : fileURLToPath(new URL('../../', import.meta.url));
const catalog = JSON.parse(await readFile(new URL('./content/2027-catalog.json', import.meta.url), 'utf8'));
export const assetURLs = new Map(catalog.faces.map(({index,file}) => [`/assets/face/${index}`,
  file.startsWith('public/')?fileURLToPath(new URL('./'+file,import.meta.url)):file]));
for (const {face,file} of Object.values(relics)) assetURLs.set(`/assets/face/${face}`,
  file.startsWith('public/')?fileURLToPath(new URL('./'+file,import.meta.url)):file);
for (const name of ['first-rewards.svg','intention-after-swap.svg']) {
  const source = new URL(`../rulebook-diagrams/${name}`,import.meta.url);
  const bundled = new URL(`./content/rulebook-diagrams/${name}`,import.meta.url);
  assetURLs.set(`/rulebook-assets/${name}`,fileURLToPath(existsSync(source) ? source : bundled));
}
// The original 2027 tray export follows the printed catalog's face order.
const trayDirectory = 'TTS Assets/2027/Enemies_TTS_Trays';
const faceFiles = new Map(catalog.faces.map(({index,file})=>[index,file]));
for (const {face,tray} of Object.values(enemies)) {
  const revisedTray=new URL(`./public/assets/enemy-tray/${face}.webp`,import.meta.url);
  if (existsSync(revisedTray)) {
    assetURLs.set(`/assets/enemy-tray/${face}`,fileURLToPath(revisedTray));
    continue;
  }
  const file = faceFiles.get(face)?.split('/').at(-1);
  if (!file) continue;
  const trayNumber = String(face - 258).padStart(3,'0');
  const trayName = tray ?? (face===269?'001_Living_Armor_Front.png':file.replace(/^\d+/,trayNumber));
  const trayFile = `${trayDirectory}/${trayName}`;
  assetURLs.set(`/assets/enemy-tray/${face}`,trayFile);
  if (tray) assetURLs.set(`/assets/face/${face}`,trayFile);
}
for (const [index,file] of catalog.assets.virtues.entries()) assetURLs.set(`/assets/virtue/${index+1}`,file);
for (const [key,file] of Object.entries(catalog.assets.cardBacks)) assetURLs.set(`/assets/back/${key}`,file);
for (const [key,file] of Object.entries({ map:catalog.assets.mapBackground, campfire:catalog.assets.campfire,
  start:catalog.assets.start, zenith:catalog.assets.zenith, rewards:catalog.assets.rewardsBoard,
  curse:catalog.decks.curse[0].face, corruption:catalog.decks.corruption[0].face })) assetURLs.set(`/assets/${key}`,file);
for(const card of catalog.decks.intention) assetURLs.set(`/assets/intention/${card.name.split(' - ')[1]}`,card.face);
for(const [i,file] of catalog.assets.battlefield.entries()) assetURLs.set(`/assets/battlefield/${i}`,file);
for(const token of ['Bleed','Blind','Block','Focus','Keen','Mana','Mark','Move','Poison','Power','Stealth','Strength','Tough','Vulnerable','Ward','Weak']) {
  assetURLs.set(`/assets/token/${token.toLowerCase()}`,`${catalog.assets.tokenDirectory}/${token}.png`);
}

for (const file of ['Adept.jpg','Crow.jpg','Lightbringer.jpg','Pathfinder.jpg','Reaver.png','Shifter.png','Spellslinger.jpg','Tidecaller.jpg']) {
  assetURLs.set('/assets/hero/'+file.split('.')[0].toLowerCase(),'Codex/lom-studio/Assets/Hero Art/'+file);
}

for (const letter of 'ABCDEF') assetURLs.set('/assets/map-card/'+letter,`Basic Components/Cards_Map/Map${letter}.png`);
for(const [region,label] of Object.entries({battlegrounds:'Battlegrounds',manor:'Manor',crater:'Crater',underworld:'Underworld'})) {
  for(const [side,suffix] of Object.entries({combat:'Combat_Top',boss:'Combat_Top_Boss',location:'Location_Top'})) {
    assetURLs.set(`/assets/hex-back/${region}/${side}`,`Codex/lom-studio/Assets/Hex Front/Region_${label}_Hex_${suffix}.png`);
  }
}
assetURLs.set('/assets/hex-back/zenith/combat','Codex/lom-studio/Assets/Hex Front/Hex_Front_Zenith_Top.png');
assetURLs.set('/assets/hex-back/zenith/location','Codex/lom-studio/Assets/Hex Front/Hex_Front_Zenith_Bottom.png');
for(const name of ['Adept','Crow','Lightbringer','Pathfinder','Reaver','Shifter','Spellslinger','Tidecaller']) {
  assetURLs.set('/assets/hero-mat/'+name.toLowerCase(),`Heroes/TTS_HeroTrays/${name}Mat.png`);
}
if (download) {
  assetURLs.clear();
  for (const [route,file] of download.routes) assetURLs.set(route,file);
}
