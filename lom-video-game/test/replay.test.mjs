import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, dispatch } from '../public/engine.js';
import { readRunHistoryExport } from '../public/history-validation.js';
import { summarizeRun } from '../public/run-history.js';
import { playback, readReplayExport, recordDecision, replayRecapBadge, retainRecordedReplay, startReplay } from '../public/run-replay.js';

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

test('run history imports offline and online recaps and skips invalid entries in the same export',()=>{
  const opening=createRun([{id:'reaver',mentor:'shifter',rank:0}],987,'Beta v527');
  startReplay(opening);
  const offline=summarizeRun(opening,'offline','defeat');
  const online=summarizeRun(opening,'online','defeat',0);
  const olderSummary=summarizeRun(opening,'offline','defeat',null,{includeReplay:false});
  const broken=[{...online,accountSeat:2},{...offline,replay:{version:1,frames:[]}},
    {...offline,id:'wrong-seed:123'}];
  const payload=JSON.stringify({schema:1,runs:[offline,online,olderSummary,...broken]});
  const result=readRunHistoryExport(payload);
  assert.deepEqual(result.runs,JSON.parse(payload).runs.slice(0,3));
  assert.equal(result.invalid,3);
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

test('recap replay badges reflect recorded coverage and a checkpoint keeps the replay from the same finish',()=>{
  const state=createRun([{id:'adept',mentor:'crow',rank:0}],456,'Beta v698');
  startReplay(state);
  const complete=summarizeRun(state,'offline','defeat');
  const {replay,replayAvailable,...checkpoint}=complete;
  const partial={...complete,replay:{...replay,partial:true}};
  assert.equal(replayRecapBadge(complete),'');
  assert.equal(replayRecapBadge(partial),'Replay incomplete');
  assert.equal(replayRecapBadge(checkpoint),'Replay summary only');
  assert.equal(replayRecapBadge({...checkpoint,replayAvailable}),'');
  assert.deepEqual(retainRecordedReplay(checkpoint,complete),complete);
  assert.deepEqual(retainRecordedReplay(partial,complete),complete);
  const laterFinish={...checkpoint,finishedAt:checkpoint.finishedAt+1};
  assert.equal(retainRecordedReplay(laterFinish,complete),laterFinish);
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

test('replay stats audit matches physical check flips to a completed combat and earlier totals',async()=>{
  const {auditReplayStats}=await import('../tools/replay-stats-backfill.mjs');
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],25,'Beta v517'),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const foe=run.combat.enemies[0];
  foe.tokens.stealth=1;
  run.combat.heroes[0].tokens.blind=1;
  run.combat.heroes[0].floating=2;
  const strike={id:'strike',key:run.nextKey++};
  run.combat.heroes[0].hand.push(strike);
  run.main=[{id:'TC04',hit:'Hit'}];
  startReplay(run);
  run.replay.frames[0].notes=[];
  const command={type:'play',hero:0,key:strike.key,target:foe.id};
  const played=dispatch(run,command);
  recordDecision(run,played,command,0);
  assert.ok(played.replay.frames.at(-1).notes.some(note=>note.startsWith('Reaver missed ')));
  const recap=summarizeRun(played,'offline','defeat');
  const [fight]=recap.detail.fights;
  fight.result='lost';
  const [member]=fight.party;
  delete member.attackCheckDraws;
  member.attackChecks={miss:1};
  recap.replay.frames.push({phase:'defeat',title:'Ended the Hero Turn',notes:[
    'Hit check: Strike · Crit.','Hit check · Crit.','Angry Twin hit Reaver for 3 damage.'
  ]});
  const audited=auditReplayStats(recap);
  assert.deepEqual(audited.run.detail.fights[0].party[0].attackCheckDraws,{hit:1});
  assert.equal(member.attackCheckDraws,undefined);
  assert.deepEqual(audited.results.find(({key})=>key==='attack-check-draws'),
    {key:'attack-check-draws',eligible:true,complete:true,recovered:1,fights:1});
  assert.equal(auditReplayStats(audited.run).run,audited.run);
  for (const mutate of [
    entry=>{entry.replay.partial=true;},
    entry=>{entry.replay.frames[1].title='Undid the previous action';},
    entry=>{entry.replay.frames[1].notes.length=0;},
    entry=>{entry.replay.frames.pop();},
    entry=>{entry.detail.fights[0].party[0].attackChecks.miss=2;}
  ]) {
    const uncertain=structuredClone(recap);
    mutate(uncertain);
    assert.equal(auditReplayStats(uncertain).run,uncertain);
  }
});

test('structured replay evidence captures causes, survives export, and follows the retained branch',async()=>{
  const {committedReplayEvidence}=await import('../public/replay-evidence.js');
  const {replayForSeat}=await import('../public/run-replay.js');
  const {validOfflineRecap}=await import('../history-sync.mjs');
  const opening=createRun([{id:'reaver',mentor:'adept',rank:0}],25,'Beta v519');
  startReplay(opening);
  const enter={type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'};
  const combat=dispatch(opening,enter,{allowDebug:true});
  recordDecision(opening,combat,enter,0);
  const [enemy]=combat.combat.enemies;
  enemy.tokens={};
  combat.combat.heroes[0].floating=3;
  const entry={id:'strike',key:combat.nextKey++};
  combat.combat.heroes[0].hand.push(entry);
  const play={type:'play',hero:0,key:entry.key,target:enemy.id};
  const attacked=dispatch(combat,play);
  recordDecision(combat,attacked,play,0);
  const hit=committedReplayEvidence(attacked.replay).find(event=>event.kind==='damage'&&event.source?.id==='strike');
  assert.equal(hit.amount,1);
  assert.equal(hit.source.seat,0);
  assert.equal(hit.target.instance,enemy.id);
  assert.equal(hit.round,1);

  const rewound={...combat};
  recordDecision(attacked,rewound,{type:'undo'},0);
  const active=committedReplayEvidence(rewound.replay);
  assert.ok(active.some(event=>event.kind==='fight'&&event.field==='opened'));
  assert.equal(active.some(event=>event.kind==='damage'&&event.source?.id==='strike'),false);
  assert.ok(rewound.replay.frames.at(-2).evidence.events.some(event=>event.kind==='damage'));

  const mend={id:'mend',key:rewound.nextKey++};
  rewound.combat.heroes[0].hand.push(mend);
  const heal={type:'play',hero:0,key:mend.key,target:null};
  const healed=dispatch(rewound,heal);
  recordDecision(rewound,healed,heal,0);
  healed.combat.heroes[0].hand=[];
  healed.combat.heroes[0].energy.push({id:'R007',type:'relic',ready:true,key:healed.nextKey++});
  for (const foe of healed.combat.enemies) foe.intentions=[];
  const next=dispatch(healed,{type:'end'});
  recordDecision(healed,next,{type:'end'},0);
  const events=committedReplayEvidence(next.replay);
  assert.ok(events.some(event=>event.kind==='healing'&&event.source?.id==='mend'&&event.amount===0&&event.attempted===1));
  assert.ok(events.some(event=>event.kind==='card-stat'&&event.field==='readyAtCleanup'&&event.source?.id==='R007'));
  assert.ok(events.some(event=>event.kind==='card-draw'&&event.red&&event.target.seat===0));
  const finish={type:'debug',hero:0,action:'lose'};
  const ended=dispatch(next,finish,{allowDebug:true});
  recordDecision(next,ended,finish,0);
  const summary=JSON.parse(JSON.stringify(summarizeRun(ended,'offline','defeat')));
  assert.equal(validOfflineRecap(summary),true);
  assert.ok(replayForSeat(summary.replay,0).frames.every(frame=>!Object.hasOwn(frame,'evidence')));

  const {auditReplayStats}=await import('../tools/replay-stats-backfill.mjs');
  const [fight]=summary.detail.fights;
  const mendRow=fight.cards.find(row=>row.id==='mend');
  const staff=fight.relics.find(row=>row.id==='R007');
  const ready=staff.readyAtCleanup;
  delete mendRow.overhealing;
  delete staff.readyAtCleanup;
  const restored=auditReplayStats(summary).run;
  assert.equal(restored.detail.fights[0].cards.find(row=>row.id==='mend').overhealing,1);
  assert.equal(restored.detail.fights[0].relics.find(row=>row.id==='R007').readyAtCleanup,ready);
  assert.equal(auditReplayStats(restored).run,restored);

  summary.replay.frames.at(-1).evidence.events[0].amount='bad amount';
  assert.equal(validOfflineRecap(summary),false);
});
