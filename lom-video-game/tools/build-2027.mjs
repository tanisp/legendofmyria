import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const load = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const catalog = await load('../content/2027-catalog.json');
const { project } = await load('../../tts-import-test/studio-main-snapshot.json');
const studio = new Map(project.cards.map(card => [card.recordId, card]));
const byName = new Map(project.cards.map(card => [key(card.name), card]));
const faceIndices = new Map(catalog.faces.map(({file,index})=>[file,index]));
const faceNo = file => {
  const face=faceIndices.get(file);
  assert.ok(face,`No stable face index for ${file}`);
  return face;
};
function key(name) { return name.toLowerCase().replace(/[^a-z0-9]/g, ''); }
const revisedText = {
  SS01:'[[^ your hand]]\n---\nThe first Aggressive or Tactical card you play each turn is played twice',
  PF03:'[[{ If you have two or more Tactical cards in-play:\nApply [mark] and & 1]]',
  PF04:'[[Trap a rank\n(~ an enemy rank)]]\n---\nStart of next turn:\nApply [[weak]] [[poison]] to enemies in that rank',
  PF05:'[[Trap a rank\n(~ an enemy rank)]]\n---\nStart of next turn:\nApply [[vulnerable]] [[mark]] to enemies in that rank',
  PF06:'[[Trap a rank\n(~ an enemy rank)]]\n---\nStart of next turn:\nApply [[bleed]] [[bleed]] to enemies in that rank',
  PF11:'Gain [[stealth]] [[move]]\n---\nIf you have 3+ Tactical cards in-play:\n[[} 1 Energy]]',
  PF14:'[[Gain [focus]]]\n---\nReplay the last Tactical card you played this turn',
  PF16:'[[@ X+1]]\n---\nX = Number of Tactical cards you have in-play',
  PF17:'[[@ 2]]\n---\nUntil end of turn:\n[[& 1 after you play a Tactical card]]'
};
const abilityType = (card,type=card.trait) => card.type.includes('Sustain')?'Sustain':
  card.type==='Enhancement'?'Enhancement':type;
const compactAbility = (card, face, id = card.id) => ({
  name: card.name, family: card.hero, cost: card.cost === 'X' ? 'X' : Number(card.cost),
  positions: card.ranks, range: /^PFb[1-4]$/.test(id) ? 'None' : card.range, type: abilityType(card), trait: card.type.includes('Loss')?'Loss':'None',
  text: revisedText[id]??card.ability.replace(/\[(enhancement|sustain)\]/gi,(_,type)=>type[0].toUpperCase()+type.slice(1).toLowerCase()),
  face, core: /[ab][1-4]$/.test(id),
  next: id.match(/[ab][1-3]$/) ? id.slice(0, -1) + (Number(id.at(-1)) + 1) : null
});
const abilities = {};
for (const record of catalog.decks.main) {
  const card = studio.get(record.studioRecordId);
  assert.ok(card, record.name);
  const id = record.cardId;
  const definition = compactAbility(card, faceNo(record.face), id);
  definition.positions = record.fields.Ranks?.split(', ') ?? definition.positions;
  definition.range = record.fields.Range ?? definition.range;
  definition.type = abilityType(card,record.fields.Trait ?? card.trait);
  definition.hit = record.fields.Tag;
  abilities[id] = definition;
}
for (const card of project.cards.filter(card => /[ab][1-4]$/.test(card.id))) {
  if (card.templateId !== 'ability') continue;
  const face = catalog.faces.find(face => key(face.name) === key(card.name));
  if (face) abilities[card.id] = compactAbility(card, face.index);
}
for (const name of ['Strike', 'Defend', 'Mend', 'Dash']) {
  const card = byName.get(key(name));
  const face = catalog.faces.find(face => face.name === name);
  abilities[name.toLowerCase()] = compactAbility(card, face.index, name);
}
const foes = {};
// These newer tray exports supersede the corresponding faces and stats in save 422.
const updatedFoes = {
  BG07: {tray:'001_Hobgoblin_Front.png'},
  'BG07+': {tray:'002_Hobgoblin_Back.png'},
  'MA05+': {power:3, tray:'002_Living_Armor_Back.png'},
  UW05: {power:4, tray:'Mist_Walker.png'}
};
const regionKeys = { Battlegrounds:'battlegrounds', Manor:'manor', Underworld:'underworld', Crater:'crater', Zenith:'zenith' };
const mashes = {};
for (const mash of catalog.mashes) {
  const keyForMash = key(mash.name);
  const matchup = mash.bagOrder.map(card => card.cardId);
  const ordered = [...matchup].reverse();
  for (const card of [...mash.bagOrder, ...mash.summons]) {
    for (const [index, face] of [card, ...card.alternateFaces].entries()) {
      const id = index ? card.cardId + '+' : card.cardId;
      const hp = Number(face.fields.HP);
      foes[id] = {
        name: face.name, hp: Number.isFinite(hp) ? hp : null,
        power: face.fields.Attack === 'None' ? null : Number.parseInt(face.fields.Attack, 10),
        large: face.tags.includes('EnemyLarge'), innate: face.fields.Innate?.toLowerCase().split(', ') ?? [],
        ...(face.fields.Role==='Elite'?{elite:true}:{}),
        face: faceNo(face.face), alternate: index === 0 && card.alternateFaces.length ? card.cardId + '+' : null,
        ...updatedFoes[id]
      };
    }
  }
  mashes[keyForMash] = {name:mash.name, region:regionKeys[mash.region], foes:ordered,
    summons:mash.summons.map(card => card.cardId),
    boss:mash.bagOrder.some(card => card.fields.Role === 'Boss'), final:mash.region === 'Zenith'};
}
// Keep each relic's runtime ID tied to its original identity across print renumbering.
const printedRelicIds = [1,2,3,7,17,6,4,8,18,10,11,5,13,9,12,15,14,16];
const relics = Object.fromEntries(catalog.decks.relic.map(card => {
  const index=Number(card.cardId.slice(1))-1;
  return [card.cardId,{
    name:card.cardId==='R018'?'Gift of the Wavetox':card.name, face:faceNo(card.face),
    printedId:'R'+String(printedRelicIds[index]).padStart(3,'0'),
    file:card.face
  }];
}));
const data = {
  abilities, foes, mashes, relics, main:catalog.decks.main.map(card => card.cardId),
  relicDeck:catalog.decks.relic.map(card => card.cardId), maps:catalog.mapLayouts
};
const serialized = '/* Generated by tools/build-2027.mjs. */\nexport default ' + JSON.stringify(data, null, 2) + ';\n';
const output = new URL('../public/data-2027.js', import.meta.url);
if (process.argv.includes('--check')) assert.equal(await readFile(output, 'utf8'), serialized);
else await writeFile(output, serialized);
console.log(`Prepared ${Object.keys(abilities).length} ability definitions, ${Object.keys(foes).length} enemy faces, and ${Object.keys(relics).length} Relics.`);
