import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, faceURL, heroColors, relics, virtues } from '../public/content.js';
import { cardHoverHelp } from '../public/card-hover-help.js';

test('hover help follows the card’s printed ranks, range, and effects', () => {
  const bubble = cardHoverHelp('/lom/game'+faceURL(cards.TC08.face));
  assert.equal(bubble.color,heroColors.tidecaller);
  assert.deepEqual(bubble.left.map(note=>note.title),['All Ranks','Long Range']);
  assert.equal(bubble.left[0].art.length,3);
  assert.deepEqual(bubble.right.map(note=>note.title),['Push 3','Weak','Vulnerable']);
  assert.equal(cardHoverHelp(faceURL(cards.AD17.face)).left[0].title,'Front Rank');
});

test('hover help resolves standalone assets and versioned Energy faces', () => {
  assert.equal(cardHoverHelp('/lom/game/assets/virtue/6').below[0].rule,virtues.Hone);
  assert.ok(cardHoverHelp(faceURL(relics.R016.face)).right.some(note=>note.title==='Bleed'));
  assert.ok(cardHoverHelp('/assets/face/310').right.some(note=>note.title==='Downgrade'));
  assert.equal(cardHoverHelp('/assets/back/main'),undefined);
});
