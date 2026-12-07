import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glossaryResults, glossaryTabs } from '../public/glossary.js';
import { enemies, mainDeck } from '../public/content.js';

const options={escape:String,artButton:asset=>`<img src="${asset.image}">`,tokenNames:[]};

test('the Glossary separates the full Main Deck, enemies, starter cards and heroic upgrades',()=>{
  assert.equal(Object.keys(glossaryTabs).length,8);
  assert.equal(glossaryResults('main','',options).count,new Set(mainDeck.map(card=>card.id)).size);
  assert.equal(glossaryResults('enemies','',options).count,Object.keys(enemies).length);
  assert.equal(glossaryResults('starter','Basic Energy',options).count,1);
  assert.equal(glossaryResults('heroes','spellslingers mastery',options).count,2);
  assert.equal(glossaryResults('main','spellslingers mastery',options).count,0);
});

test('All Assets searches region and category names together with asset names',()=>{
  const results=glossaryResults('all','manor graveyard',options);
  assert.equal(results.count,1);
  assert.match(results.markup,/The Manor · Locations/);
  assert.match(results.markup,/The Graveyard/);
});
