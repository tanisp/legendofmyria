import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep source files in the LoM folder. The catalog records paths relative to it.
const root = fileURLToPath(new URL('../../../', import.meta.url));
const buildFolder = 'TTS Assets/2027';
const packFolder = `${buildFolder}/LOM Cards 2027 11-28-2026`;
const cardRevisionFolder = `${buildFolder}/LOM Cards 2027 12-02-2026`;
const saveFile = `${buildFolder}/TS_Save_422.json`;
const output = new URL('../content/2027-catalog.json', import.meta.url);
const saveBytes = await readFile(resolve(root, saveFile));
const save = JSON.parse(saveBytes);

const normalize = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const hallwayExport = 'Neverending_Hallway.png';
const exports = await readdir(resolve(root, packFolder));
const revisedCards = new Map((await readdir(resolve(root, cardRevisionFolder))
  ).filter(file=>/^\d{3}_.+\.png$/.test(file)).map(file=>[Number(file.slice(0,3)),file]));
assert.equal(revisedCards.size,271,'Check the updated ability, Energy, and Relic exports.');
// Match revised Relics by title because the new sheet orders them by printed ID.
const revisedRelics = new Map([...revisedCards].filter(([index])=>index>=238&&index<=255)
  .map(([,file])=>[normalize(file.slice(4,-4)),file]));
const legacyEnergyFaces = [
  'Focusing_Lantern','Mana_Sea_Gem','Powered_Sunstone','Half-Marked_Staff','Broach_of_True_Sight','Heartclaw',
  'Prime_Defend','Prime_Strike','Prime_Energy','Bell_of_Toughness','Transportation_Stones','Warding_Web',
  'Nature_s_Blessing','Refreshing_Bracelet','Vase_of_Infinity','Refining_Glass','Studded_Protector',
  'Charged_Thread','Tome_of_Slicing_Fire','Lunar_Glowstone','Gift_of_the_Waverider'
];
const updatedHallway = exports.includes(hallwayExport);
const revisedFaces = new Set([77,78,161,162,241,259,260,274,275,278,279,285,286,298,300,319,320,322,326,328,331]);
const revisedEnemyFields = {
  274:{HP:'35'},275:{HP:'45'},278:{Attack:'4'},279:{Attack:'5'},285:{HP:'60',Innate:'Ward'},286:{HP:'80'},298:{HP:'10',Attack:'3'}
};
// The new combat half-hexes show these enemies from Short to Long.
const revisedMashOrders = {
  'Cessario Spirit Warden':['UW03','UW04','UW03','UW03','UW03'],
  'The Disrupter':['UW07','UW06','UW06']
};
const replacementExports = new Map([
  ['001_Shifter_s_Cunning_Front.png',307], ['002_Shifter_s_Cunning_Back.png',308],
  ['001_Makeshift_Barricade.png',321], ['002_Planning_Tent.png',322],
  ['003_Reinforcements.png',323], ['004_Thick_Mist.png',324],
  ['005_The_Chapel.png',328], ['006_Cosmic_Stalactite.png',330]
]);
const replacementFaces = new Map([...replacementExports].filter(([file])=>exports.includes(file)).map(([file,face])=>[face,file]));
const faceFiles = exports.filter(name => /^\d{3}_.+\.png$/.test(name)&&!replacementExports.has(name));
for (const [offset,name] of legacyEnergyFaces.entries()) {
  const file=`${238+offset}_${name}.png`;
  if (!faceFiles.includes(file)) faceFiles.push(file);
}
for (const [face,file] of replacementFaces) {
  const original = face+file.slice(3);
  if (!faceFiles.includes(original)) faceFiles.push(original);
}
if (updatedHallway && !faceFiles.includes('329_Neverending_Hallway.png')) faceFiles.push('329_Neverending_Hallway.png');
faceFiles.sort();
const faces = faceFiles.map((file, index) => {
  const match = /^(\d{3})_(.+)\.png$/.exec(file);
  assert.ok(match && Number(match[1]) === index + 1, `Unexpected face index: ${file}`);
  const faceIndex=index+1;
  const name=match[2];
  const revisedName=faceIndex===258?'Gift_of_the_Wavetox':name;
  let source=`${packFolder}/${replacementFaces.get(faceIndex)??(updatedHallway&&faceIndex===329?hallwayExport:file)}`;
  if (revisedFaces.has(faceIndex)) {
    source=`public/assets/face/${faceIndex}.webp`;
  } else if (faceIndex>=244&&faceIndex<=246) {
    source=`public/art/legacy/${faceIndex}.webp`;
  } else if (faceIndex<=258||faceIndex>=305&&faceIndex<=320) {
    const revised=faceIndex<=237?revisedCards.get(faceIndex):
      faceIndex<=258?revisedRelics.get(normalize(revisedName)):revisedCards.get(faceIndex-49);
    assert.ok(revised&&normalize(revised.slice(4,-4))===normalize(revisedName),`Unexpected revised face: ${file}`);
    source=`${cardRevisionFolder}/${revised}`;
  }
  return {
    index:faceIndex,file:source,name:name.replace(/_(Front|Back)$/,'').replaceAll('_',' '),
    ...(/_(Front|Back)$/.test(name)&&{side:name.split('_').at(-1).toLowerCase()})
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
  if (Object.keys(fields).length) metadata.fields = {...fields,...revisedEnemyFields[match?.index]};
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
  const name=object.Nickname.replace(/ Mash$/, '');
  const original=object.ContainedObjects.filter(entry => entry.Nickname !== 'Summons').map(enemy);
  const order=revisedMashOrders[name];
  const bagOrder=order?[...order].reverse().map(id=>{
    const card=original.find(card=>card.cardId===id);
    assert.ok(card,`Unknown enemy ${id} in ${name}.`);
    return card;
  }):original;
  return {
    name,
    region: container.replace(/^(The )| Bag$/g, ''),
    // TTS bag serialization is retained here. This is not a rank assignment.
    bagOrder,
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
    cardFaces: packFolder,
    revisedCardFaces: cardRevisionFolder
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
await Promise.all([...supportingPaths, ...Object.values(nonNumbered), ...faces.map(({file})=>file)]
  .map(file=>access(file.startsWith('public/')?new URL('../'+file,import.meta.url):resolve(root,file))));

const serialized = JSON.stringify(catalog, null, 2) + '\n';
if (process.argv.includes('--check')) {
  assert.equal(await readFile(output, 'utf8'), serialized, 'Run the importer to refresh the checked-in catalog.');
} else {
  await writeFile(output, serialized);
}
console.log(`Verified 333 faces, 160 Main Deck cards, 18 Relics × 2, 9 Intentions, 13 mashes, and 6 map layouts in ${relative(process.cwd(), fileURLToPath(output))}.`);
