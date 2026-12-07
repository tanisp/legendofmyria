import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, dispatch } from '../public/engine.js';
import { summarizeRun } from '../public/run-history.js';
import { playback, readReplayExport, recordDecision, startReplay } from '../public/run-replay.js';

test('recorded decisions keep earlier snapshots and round-trip through a run export',()=>{
  const opening=createRun([{id:'reaver',mentor:'shifter',rank:0}],123,'1.87');
  startReplay(opening);
  const vote={type:'ready',ready:true};
  recordDecision(opening,opening,vote,0,{ready:[0]});
  const command={type:'pick',hero:0,row:0,col:2};
  const next=dispatch(opening,command);
  assert.equal(next.replay,undefined);
  recordDecision(opening,next,command,0,{ready:[]});
  const undone={...opening};
  recordDecision(next,undone,{type:'undo'},0);
  const frames=undone.replay.frames;
  assert.equal(opening.replay.frames.length,2);
  assert.equal(frames.length,4);
  assert.deepEqual(frames[1].ready,[0]);
  assert.deepEqual(frames[2].rewards.picks[0],[2,null,null,null]);
  assert.deepEqual(frames[3].rewards.picks[0],[null,null,null,null]);
  assert.match(frames[2].title,/^Reaver · Picked /);
  const record=summarizeRun(undone,'offline','abandoned');
  const {replay}=readReplayExport(JSON.stringify({schema:1,runs:[record]}));
  assert.equal(replay.frames.length,4);
  assert.equal(replay.frames[3].title,'Undid the previous action');
  assert.throws(()=>readReplayExport(JSON.stringify({schema:1,runs:[record,record]})),/one run/);
});

test('legacy recaps retain their recorded milestones and resumed runs are labeled partial',()=>{
  const state=createRun([{id:'adept',mentor:'crow',rank:0}],456,'1.86');
  const old=playback(summarizeRun(state,'offline','abandoned'));
  assert.equal(old.summary,true);
  assert.deepEqual(old.frames.map(frame=>frame.title),['Opening draft','Adventure abandoned']);
  const command={type:'pick',hero:0,row:0,col:0};
  const next=dispatch(state,command);
  recordDecision(state,next,command,0);
  assert.equal(next.replay.partial,true);
  assert.equal(next.replay.frames[0].title,'Recording resumed here');
  assert.equal(next.replay.frames.length,2);
});

test('historical RED draw backfill uses confirmed opening hands and remains idempotent',async()=>{
  const {backfillRedDraws}=await import('../public/red-draw-history.js');
  const {summarizeRun}=await import('../public/run-history.js');
  const setup=[{id:'spellslinger',mentor:'crow',rank:0},{id:'reaver',mentor:'adept',rank:1}];
  const run=dispatch(createRun(setup,25,'Beta v511'),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','victory');
  const [fight]=recap.detail.fights;
  fight.rounds=2;
  fight.cards=[{id:'strike',seat:0,drawn:1,drawnOutsideRed:1,played:2}];
  const frame={phase:'combat',encounter:fight.encounter,location:fight.location,depth:fight.depth,round:1,title:'Traveled',
    party:[
      {id:'spellslinger',hand:['strike','strike','dash','defend','mend','SS04','SS03'],energy:[{id:'R012'}]},
      {id:'reaver',hand:['strike','defend','dash','mend','RV03'],energy:[]}
    ],
    notes:['Round 1 · Hero Turn','Spellslinger drew a card.','Spellslinger drew 5 cards.',
      'Reaver drew 5 cards.','Spellslinger drew a card.']
  };
  const replay={version:1,frames:[frame]};
  const {run:updated,complete,recovered}=backfillRedDraws(recap,replay);
  assert.equal(complete,false);
  assert.equal(recovered,11);
  assert.equal(updated.detail.fights[0].cards.find(row=>row.id==='strike'&&row.seat===0).drawn,3);
  assert.equal(updated.detail.fights[0].cards.find(row=>row.id==='strike'&&row.seat===0).drawnOutsideRed,1);
  assert.equal(updated.detail.fights[0].cards.some(row=>row.id==='SS03'),false);
  assert.equal(fight.cards[0].drawn,1);
  assert.equal(backfillRedDraws(updated,replay).recovered,0);
  assert.equal(backfillRedDraws(recap,replay,0).recovered,6);
  assert.equal(backfillRedDraws(recap,{...replay,frames:[frame,frame]}).recovered,0);
  assert.equal(backfillRedDraws(recap,{...replay,frames:[frame,{...frame,title:'Undid the previous action',notes:[]}]}).recovered,0);
  const partial=structuredClone(frame);
  delete partial.party[1].hand;
  assert.equal(backfillRedDraws(recap,{...replay,frames:[partial]}).recovered,6);
  partial.party[0].hand.pop();
  assert.equal(backfillRedDraws(recap,{...replay,frames:[partial]}).recovered,0);
  for (const build of ['Beta v471','Beta v512','Beta v515']) {
    assert.equal(backfillRedDraws({...recap,detail:{...recap.detail,build}},replay).eligible,false);
  }
});
