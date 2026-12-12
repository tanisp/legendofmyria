import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runArtPreloader} from '../public/run-art-preload.js';

test('scene images jump ahead of the catalog and shared URLs load once',async()=>{
  const starts=[], finish=new Map();
  const warm=runArtPreloader({load:(url,scene)=>{
    starts.push([url,scene]);
    return new Promise(resolve=>finish.set(url,resolve));
  }});
  warm('run',['map'],['foe','relic','card']);
  assert.deepEqual(starts,[['map',true]]);
  finish.get('map')(true);
  await Promise.resolve();
  assert.deepEqual(starts.at(-1),['foe',false]);
  warm('run',['foe','card','board','reward'],[]);
  assert.deepEqual(starts,[['map',true],['foe',false],['card',true],['board',true]]);
  finish.get('card')(true);
  await Promise.resolve();
  assert.deepEqual(starts.at(-1),['reward',true]);
  for (const url of ['board','reward','foe']) finish.get(url)(true);
  await Promise.resolve();
  assert.deepEqual(starts.at(-1),['relic',false]);
  warm('run',['foe','board']);
  assert.equal(starts.length,6);
});

test('data saver can pause catalog art without pausing the next scene',async()=>{
  let background=false;
  const starts=[];
  const warm=runArtPreloader({allowBackground:()=>background,load:async(url,scene)=>{
    starts.push([url,scene]);
    return true;
  }});
  warm('run',['board'],['card']);
  await Promise.resolve();
  assert.deepEqual(starts,[['board',true]]);
  background=true;
  warm('run');
  assert.deepEqual(starts,[['board',true],['card',false]]);
});
