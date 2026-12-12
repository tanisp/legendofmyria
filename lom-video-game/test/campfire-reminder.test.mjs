import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCampfireReminder,partyHealth} from '../public/campfire-reminder.js';
import {heroHP} from '../public/engine.js';

const run=(party=[{hp:5}],extra={})=>({seed:242,startedAt:123456,phase:'map',campfire:false,party,...extra});
const options={scope:['offline','fixture'],defaultMaxHP:heroHP,canAct:true,canRest:()=>true};
function storage() {
  const records=new Map();
  return {records,getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value),removeItem:key=>records.delete(key)};
}

test('party health uses clamped sums and the inclusive half threshold without rounding',()=>{
  assert.deepEqual(partyHealth([{hp:5}],heroHP),{current:5,maximum:10,low:true});
  assert.equal(partyHealth([{hp:5.0000001}],heroHP).low,false);
  assert.equal(partyHealth([{hp:100},{hp:-2}],heroHP).low,true);
  assert.deepEqual(partyHealth([{hp:20,maxHp:30},{hp:7,maxHP:10,exhausted:true}],heroHP),{current:20,maximum:40,low:true});
  assert.equal(partyHealth([{hp:21,max:30},{hp:0,max:10}],heroHP).low,false,'weight by maximum HP, not the mean of hero percentages');
  for (const party of [[],null,[null],[{hp:NaN}],[{hp:5,maxHp:0}],[{hp:5,maxHP:null}],[{hp:'5'}]])
    assert.equal(partyHealth(party,heroHP),null);
});

test('the reminder requires the map, an unused campfire, normal eligibility and permission',()=>{
  const reminder=createCampfireReminder(()=>storage(),'test');
  assert.equal(reminder.shouldShow(run(),options),true);
  for (const phase of ['combat','rewards','formation','victory','defeat'])
    assert.equal(reminder.shouldShow(run(undefined,{phase}),options),false,phase);
  assert.equal(reminder.shouldShow(run(undefined,{campfire:true}),options),false);
  assert.equal(reminder.shouldShow(run(),{...options,canAct:false}),false);
  assert.equal(reminder.shouldShow(run(),{...options,canRest:()=>false}),false,'normal rules can block camping');
  assert.equal(reminder.shouldShow(run([]),options),false);
  assert.equal(reminder.shouldShow(null,options),false);
  assert.equal(reminder.shouldShow(run(undefined,{seed:undefined}),{...options,scope:['online','room',1]}),true,'online views redact the seed but retain their run identity');
});

test('Not now survives renders, reentry and reload without mutating or dispatching the run',()=>{
  const store=storage(),reminder=createCampfireReminder(()=>store,'test');
  const state=run(),before=structuredClone(state);
  assert.equal(reminder.shouldShow(state,options),true);
  assert.equal(store.records.size,0,'merely showing the reminder does not write');
  reminder.dismiss(state,options.scope,heroHP);
  assert.deepEqual(state,before);
  for (const phase of ['map','combat','map'])
    assert.equal(reminder.shouldShow({...state,phase},options),false);
  const reloaded=createCampfireReminder(()=>store,'test');
  assert.equal(reloaded.shouldShow(structuredClone(state),options),false);
  assert.equal(reloaded.shouldShow({...state,startedAt:123457},options),true,'another run gets its own reminder');
  assert.equal(reloaded.shouldShow(state,{...options,scope:['online','room',1]}),true,'dismissal is client/player scoped');
});

test('recovery above half rearms the next low-HP stretch, including recovery outside the map',()=>{
  const store=storage(),reminder=createCampfireReminder(()=>store,'test');
  const state=run();reminder.dismiss(state,options.scope,heroHP);
  assert.equal(reminder.shouldShow({...state,party:[{hp:5}]},options),false,'exact half does not rearm');
  assert.equal(reminder.shouldShow({...state,phase:'combat',party:[{hp:5.000001}]},options),false);
  assert.equal(store.records.size,0);
  assert.equal(reminder.shouldShow(state,options),true);
  assert.equal(createCampfireReminder(()=>store,'test').shouldShow(state,options),true);
});

test('storage failures keep in-page dismissal and legacy runs do not share a persisted identity',()=>{
  const reminder=createCampfireReminder(()=>{throw Error('storage unavailable');},'test');
  const state=run();reminder.dismiss(state,options.scope,heroHP);
  assert.equal(reminder.shouldShow(structuredClone(state),options),false);
  reminder.shouldShow({...state,party:[{hp:6}]},options);
  assert.equal(reminder.shouldShow(state,options),true);
  const store=storage(),legacy=createCampfireReminder(()=>store,'test'),old=run(undefined,{startedAt:undefined});
  legacy.dismiss(old,options.scope,heroHP);
  assert.equal(legacy.shouldShow(structuredClone(old),options),false);
  assert.equal(store.records.size,0);
});
