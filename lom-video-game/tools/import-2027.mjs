import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep source files in the LoM folder. The catalog records paths relative to it.
const root = fileURLToPath(new URL('../../../', import.meta.url));
const buildFolder = 'TTS Assets/2027';
const packFolder = `${buildFolder}/LOM Cards 2027 11-28-2026`;
const saveFile = `${buildFolder}/TS_Save_422.json`;
const output = new URL('../content/2027-catalog.json', import.meta.url);
const saveBytes = await readFile(resolve(root, saveFile));
const save = JSON.parse(saveBytes);

const normalize = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const hallwayExport = 'Neverending_Hallway.png';
const exports = await readdir(resolve(root, packFolder));
const updatedHallway = exports.includes(hallwayExport);
const replacementExports = new Map([
  ['001_Shifter_s_Cunning_Front.png',307], ['002_Shifter_s_Cunning_Back.png',308],
  ['001_Makeshift_Barricade.png',321], ['002_Planning_Tent.png',322],
  ['003_Reinforcements.png',323], ['004_Thick_Mist.png',324],
  ['005_The_Chapel.png',328], ['006_Cosmic_Stalactite.png',330]
]);
const replacementFaces = new Map([...replacementExports].filter(([file])=>exports.includes(file)).map(([file,face])=>[face,file]));
const faceFiles = exports.filter(name => /^\d{3}_.+\.png$/.test(name)&&!replacementExports.has(name));
for (const [face,file] of replacementFaces) {
  const original = face+file.slice(3);
  if (!faceFiles.includes(original)) faceFiles.push(original);
}
if (updatedHallway && !faceFiles.includes('329_Neverending_Hallway.png')) faceFiles.push('329_Neverending_Hallway.png');
faceFiles.sort();
const faces = faceFiles.map((file, index) => {
  const match = /^(\d{3})_(.+)\.png$/.exec(file);
  assert.ok(match && Number(match[1]) === index + 1, `Unexpected face index: ${file}`);
  return {
    index: Number(match[1]), file: `${packFolder}/${replacementFaces.get(Number(match[1]))??(updatedHallway&&Number(match[1])===329?hallwayExport:file)}`,
    name: match[2].replace(/_(Front|Back)$/, '').replaceAll('_', ' '),
    ...(/_(Front|Back)$/.test(match[2]) && { side: match[2].split('_').at(-1).toLowerCase() })
  };
});
assert.equal(faces.length, 333, 'Check the numbered asset drop before regenerating.');
const numbered = new Map();
for (const face of faces) {
  const name = normalize(face.name);
  const matches = numbered.get(name) ?? [];
  matches.push(face.index);
  numbered.set(name, matches);
}
// Each of these four indistinguishably named exports has a different printed ID.
const corruptedFaces = { Z06: 301, Z08: 302, Z09: 303, Z14: 304 };
const nonNumbered = {
  'Intention - Front': `${buildFolder}/IntentionF.png`,
  'Intention - Middle': `${buildFolder}/IntentionM.png`,
  'Intention - Back': `${buildFolder}/IntentionB.png`,
  Curse: 'Basic Components/Cards_Curses/Curse.png',
  Corruption: 'Basic Components/Cards_Curses/Corruption.png'
};

function cardMetadata(object) {
  let notes;
  try { notes = JSON.parse(object.GMNotes); } catch { notes = {}; }
  const name = object.Nickname;
  const fields = {};
  for (const line of (object.Description ?? '').split('\n')) {
    const field = /^([^:]+):\s*(.+)$/.exec(line);
    if (field) fields[field[1]] = field[2];
  }
  const cardId = notes.cardId ?? fields['Card ID'];
  const indices = name === 'Corrupted Hero' ? [corruptedFaces[cardId]] : numbered.get(normalize(name)) ?? [];
  const matches = indices.map(index => faces[index - 1]).filter(Boolean);
  const match = matches.length === 1 ? matches[0] : matches.find(candidate => candidate.side === notes.side);
  const face = match?.file ?? nonNumbered[name];
  assert.ok(face, `Card lacks a unique face match: ${name} ${cardId ?? ''}`);
  const metadata = { name, face };
  if (cardId) metadata.cardId = cardId;
  if (notes.studioRecordId) metadata.studioRecordId = notes.studioRecordId;
  if (notes.side) metadata.side = notes.side;
  if (Object.keys(fields).length) metadata.fields = fields;
  if (object.Tags?.length) metadata.tags = object.Tags;
  return metadata;
}

function deck(name) {
  const matches = save.ObjectStates.filter(object =>
    object.Nickname === name && /^Deck/.test(object.Name) && object.ContainedObjects?.length);
  assert.equal(matches.length, 1, `Expected one active tabletop deck named ${name}.`);
  return matches[0].ContainedObjects.map(cardMetadata);
}
function mashData(object, container) {
  return {
    name: object.Nickname.replace(/ Mash$/, ''),
    region: container.replace(/^(The )| Bag$/g, ''),
    // TTS bag serialization is retained here. This is not a rank assignment.
    bagOrder: object.ContainedObjects.filter(entry => entry.Nickname !== 'Summons').map(enemy),
    summons: object.ContainedObjects.filter(entry => entry.Nickname === 'Summons')
      .flatMap(entry => entry.ContainedObjects.map(enemy))
  };
}
function enemy(object) {
  return { ...cardMetadata(object), alternateFaces: Object.values(object.States ?? {}).map(cardMetadata) };
}
function scanMashes(objects, container = '') {
  return objects.flatMap(object => {
    if (object.Name === 'Bag' && object.Nickname?.endsWith(' Mash')) return [mashData(object, container)];
    return scanMashes(object.ContainedObjects ?? [], object.Nickname || container);
  });
}
function readMapLayouts(lua) {
  const layouts = {};
  for (const row of lua.matchAll(/if params\.cardLetter == "([A-F])" then\s+([\s\S]+?)\s+end/g)) {
    layouts[row[1]] = Array.from(row[2].matchAll(/regions\[\d+\]\s*=\s*\{([^}]+)\}/g),
      match => match[1].split(',').map(slot => slot.trim()));
  }
  assert.deepEqual(Object.keys(layouts), ['A', 'B', 'C', 'D', 'E', 'F']);
  return layouts;
}

const supportingAssets = {
  battlefield: ['Battlegrounds','Crater','Zenith','Manor','Underworld'].map(region => `${buildFolder}/TTS_Battlefield_${region}.png`),
  rewardsBoard: `${buildFolder}/TTS_Battlefield_Rewards.png`,
  virtues: Array.from({ length: 6 }, (_, index) => `${buildFolder}/Reward ${index + 1}.png`),
  cardBacks: Object.fromEntries([
    ['main', 'Cardback_Main.png'], ['energy', 'Cardback_Energy.png'], ['enemy', 'CardBack_Enemy.png'],
    ['virtue', 'Cardback_Virtue.png'], ['intention', 'Cardback_Intention.png']
  ].map(([key, file]) => [key, `${buildFolder}/${file}`])),
  mapCards: [...'ABCDEF'].map(letter => `Basic Components/Cards_Map/Map${letter}.png`),
  mapBackground: 'Battlefield/Art_Map.png',
  campfire: 'TTS Assets/TTS_Campfire.png',
  start: 'Map/Hexes/Start_Hex.png',
  zenith: 'Map/Hexes/Zenith_Hex_Front.png',
  hexDirectory: 'Map/Hexes',
  tokenDirectory: 'Codex/lom-studio/Assets/Tokens',
  iconDirectory: 'Font'
};

const catalog = {
  schemaVersion: 1,
  sources: {
    baseDirectory: 'Legend of Myria',
    save: saveFile,
    saveName: save.SaveName,
    saveDate: save.Date,
    saveSHA256: createHash('sha256').update(saveBytes).digest('hex'),
    cardFaces: packFolder
  },
  faces,
  decks: {
    main: deck('Main Deck'),
    relic: deck('Relic Deck'),
    intention: deck('Intention Deck'),
    curse: deck('Curse Deck'),
    corruption: deck('Corruption Deck')
  },
  mashes: scanMashes(save.ObjectStates),
  mapLayouts: readMapLayouts(save.LuaScript),
  assets: supportingAssets
};

const counts = new Map();
for (const card of catalog.decks.relic) counts.set(card.name, (counts.get(card.name) ?? 0) + 1);
assert.equal(catalog.decks.main.length, 160);
assert.equal(counts.size, 18);
assert.ok([...counts.values()].every(count => count === 2));
assert.equal(catalog.decks.intention.length, 9);
assert.equal(catalog.mashes.length, 13);
const zenith = catalog.mashes.find(mash => mash.name === 'The Heart of Corruption');
assert.deepEqual(zenith.summons.filter(card => card.name === 'Corrupted Hero').map(card => card.cardId).sort(), Object.keys(corruptedFaces));
assert.equal(zenith.summons.filter(card => card.name === 'Corruptor').length, 2);
assert.ok(zenith.summons.every(card => ['Corrupted Hero', 'Corruptor'].includes(card.name)));

const supportingPaths = Object.values(supportingAssets).flatMap(value =>
  typeof value === 'string' ? [value] : Object.values(value));
await Promise.all([...supportingPaths, ...Object.values(nonNumbered)].map(file => access(resolve(root, file))));

const serialized = JSON.stringify(catalog, null, 2) + '\n';
if (process.argv.includes('--check')) {
  assert.equal(await readFile(output, 'utf8'), serialized, 'Run the importer to refresh the checked-in catalog.');
} else {
  await writeFile(output, serialized);
}
console.log(`Verified 333 faces, 160 Main Deck cards, 18 Relics × 2, 9 Intentions, 13 mashes, and 6 map layouts in ${relative(process.cwd(), fileURLToPath(output))}.`);
