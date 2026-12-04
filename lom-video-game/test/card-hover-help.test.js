import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, enemies, faceURL, locations, relics, virtues } from '../public/content.js';
import { cardHoverHelp } from '../public/card-hover-help.js';

test('hover help follows the card’s printed ranks, range, and effects', () => {
  const bubble = cardHoverHelp('/lom/game'+faceURL(cards.TC08.face));
  assert.equal(bubble.title,undefined);
  assert.deepEqual(bubble.left.map(note=>note.title),['All Ranks','Long Range','Tactical']);
  assert.equal(bubble.left[0].art.length,3);
  assert.equal(bubble.left[2].rule,'Effects occur when played, discarded during cleanup.');
  assert.deepEqual(bubble.left[2].art,[{image:faceURL(cards.TC08.face)}]);
  assert.equal(cardHoverHelp(faceURL(cards.strike.face)).left.at(-1).rule,bubble.left[2].rule);
  assert.deepEqual(bubble.right.map(note=>note.title),['Push 3','Weak','Vulnerable']);
  assert.equal(cardHoverHelp(faceURL(cards.AD17.face)).left[0].title,'Front Rank');
});

test('card types and the Loss trait follow ranks and range, with other referenced types among effects', () => {
  const spellFlux = cardHoverHelp(faceURL(cards.SSb3.face));
  assert.equal(spellFlux.left.at(-1).title,'Sustain');
  assert.equal(spellFlux.left.at(-1).rule,'Remains in-play until it has no effects left to perform.');
  assert.ok(spellFlux.right.every(note=>note.title!=='Sustain'));
  assert.equal(spellFlux.right.find(note=>note.title==='Enhancement').rule,'Remain in-play for the rest of combat.');
  const combined = cardHoverHelp(faceURL(cards.CW07.face)).left.slice(-2);
  assert.deepEqual(combined.map(note=>note.title),['Sustain','Loss']);
  assert.deepEqual(combined[1].art,['/art/reference/Trait_Loss.png']);
});

test('hover help resolves standalone assets and versioned Energy faces', () => {
  assert.equal(cardHoverHelp('/lom/game/assets/virtue/6').below[0].rule,virtues.Hone);
  assert.ok(cardHoverHelp(faceURL(relics.R016.face)).right.some(note=>note.title==='Bleed'));
  assert.ok(cardHoverHelp('/assets/face/310').right.some(note=>note.title==='Downgrade'));
  assert.equal(cardHoverHelp('/assets/back/main'),undefined);
});

test('Heroic Energy explains the symbols printed on each side of the passive', () => {
  const notes = face => cardHoverHelp(faceURL(face)).right.map(note=>note.title);
  assert.equal(cardHoverHelp(faceURL(305)).right[0].rule,'An ability that is always active and ongoing.');
  assert.ok(notes(305).includes('Lose'));
  assert.deepEqual(notes(310).slice(1,3),['Push 2','Deal damage']);
  assert.ok(notes(311).includes('Upgrade'));
  assert.ok(notes(312).includes('Draw')&&!notes(312).includes('Upgrade'));
  assert.deepEqual(notes(313).slice(1,4),['Sustain','Focus','Mana']);
});

test('enemy and location hover help explains effect keywords, current tokens, and grey HP', () => {
  const notes = (definition, tokens) => cardHoverHelp(faceURL(definition.face),tokens).right;
  const mask = notes(enemies.UW06,['poison','weak']);
  assert.deepEqual(mask.map(note=>note.title),['Attack','Curse','Poison','Weak']);
  const curse=cardHoverHelp('/assets/curse').right.find(note=>note.title==='Curse');
  assert.equal(curse.rule,'A bad card that takes up hand space. Removed after Combat. Can be played to lose it.');
  assert.equal(mask.find(note=>note.title==='Curse').rule,curse.rule);
  assert.ok(notes(enemies.CR07).some(note=>note.title==='Summon'));
  const disrupter = notes(enemies['UW07+'],['tough']);
  assert.equal(disrupter.filter(note=>note.title==='Tough').length,1);
  for (const piece of [enemies.CR04,enemies.UW03,locations.UWL2,locations.BGL3]) {
    assert.match(notes(piece).find(note=>note.title==='Grey HP').rule,/win without defeating.*immune to Bleed and Poison/);
  }
  assert.ok(notes(locations.BGL3).some(note=>note.title==='Summon'));
  assert.ok(notes(locations.UWL2).some(note=>note.title==='Curse'));
  const locationHelp=cardHoverHelp(faceURL(locations.UWL2.face));
  assert.equal(locationHelp.below[0].title,'Location');
  assert.match(locationHelp.below[0].rule,/targeted.*pushed.*tokens.*area effects/);
  assert.match(locationHelp.below[0].rule,/adjacent only to enemies in their rank/);
});
