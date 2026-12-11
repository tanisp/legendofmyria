import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {trackFor,soundFor,audioDefaults} from '../public/audio.js';

test('audio levels and looping track identity across adjacent phases',()=>{
  assert.deepEqual(audioDefaults,{masterVolume:100,sfxVolume:50,musicVolume:50,muteAll:false});
  assert.equal(trackFor('menu','combat',4),'pia');
  for (const phase of ['map','rewards','formation']) assert.equal(trackFor('run',phase,4),'amapolas');
  for (const act of [1,2,3,4]) assert.equal(trackFor('run','combat',act),act===4?'no':'soso');
});
test('sword launch and actual contact use independent damage values',()=>{
  for (const amount of [1,9,10,29,30,100]) {
    for (const mode of ['attack','sword-attack'])
      assert.equal(soundFor({mode,art:[{anchors:['a'],attackValues:{a:amount}}]}),amount<10?'light-throw':'heavy-throw');
    assert.equal(soundFor({mode:'hp',art:[{previous:1,hp:0,amount}]}),amount<10?'light-hit':amount<30?'medium-hit':'heavy-hit');
  }
  assert.equal(soundFor({mode:'hp',art:[{hp:3,previous:3,amount:0}]}),undefined);
  assert.equal(soundFor({mode:'hp',art:[{hp:5,previous:3}]}),'buff');
});
test('positive and negative token applications, curses and Energy activation',()=>{
  for (const name of ['bleed','weak','mark','poison','blind','vulnerable']) assert.equal(soundFor({mode:'gain',art:[{name}]}),'debuff');
  assert.equal(soundFor({mode:'gain',art:[{name:'block'}]}),'buff');
  assert.equal(soundFor({mode:'curse'}),'debuff');
  assert.equal(soundFor({mode:'energy-gain',art:[{activated:true}]}),'energy');
  assert.equal(soundFor({mode:'spend'}),undefined);
});
test('all locked effects ship as WAV files',async()=>{
  for(const clip of ['confirm','back','transition','draw','play','transfer','energy','slide','light-throw','heavy-throw','light-hit','medium-hit','heavy-hit','buff','debuff']){
    const data=await readFile(new URL('../public/sounds/'+clip+'.wav',import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WAVE');
  }
});
