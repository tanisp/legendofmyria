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
