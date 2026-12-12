import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rewardArtWindow,attackFamilies} from '../public/scene-art.js';
import {createRun} from '../public/engine.js';

test('Rewards budgets 24 main slots including the deal, plus 12 relics, without changing the decks',()=>{
  const run=createRun([{id:'crow',mentor:'reaver'}],242);
  const before=structuredClone(run);
  const art=rewardArtWindow(run);
  assert.equal(art.cards.length+run.reward.rows.flat().length,24);
  assert.deepEqual(art.cards,run.main.slice(-12).map(card=>card.id).sort());
  assert.deepEqual(art.relics,run.relicDeck.slice(-12).sort());
  assert.deepEqual(run,before);
  run.main=[{id:'a'},{id:'a'}];
  run.relicDeck=[];
  assert.deepEqual(rewardArtWindow(run),{cards:['a','a'],relics:[]});
});

test('warm each card family once including off-class cards and the opening hand',()=>{
  const run={party:[{deck:[{id:'b'},{id:'c'}]},{deck:[{id:'b'}]}],
    combat:{heroes:[{hand:[{id:'a'}]},{}]}};
  assert.deepEqual([...attackFamilies(run,{a:{family:'Crow'},b:{family:'Adept'}})],['Crow','Adept']);
});
