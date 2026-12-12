import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validOfflineRecap } from '../history-sync.mjs';
import { availableNodes, combatTargets, createRun, describeCard, dispatch, playability, rewardOptions } from '../public/engine.js';
import { onlineAccountSeat, restoreHistoricalAttackCredit, summarizeRun } from '../public/run-history.js';
import { allOnlineMode, filterRuns, heroPerformance, runDetail, statsRunForFilter, statsView } from '../public/stats-view.js';
import { heroRunAspects, phaseTimeRows, recordConsumed, recordHealing, recordEnemy, recordOpponentEffect, recordToken, recordTokenImpact } from '../public/run-stats.js';
import { formatGameVersion, nextGameVersion, groupPatchNotes, patchNotes, patchTags } from '../public/patch-notes.js';

test('live hero aspects include prior fights and credit each hero for their own actions and Energy',()=>{
  const member={damageDealt:9,defenseProvided:4,healingGiven:3,healed:1,unusedEnergy:2,
    heroTokenGains:{move:2},control:{cardsDrawnOutsideRed:3,enemiesPushed:1,energyOutsideRed:1,cardsLostInRed:4},
    actionTotals:{'Lose Ability':{value:2}}};
  const fight={party:[{},member],cards:[{seat:1,energy:3,drawn:10},{seat:0,energy:6}],actionPhaseTracking:true};
  const run={stats:{detail:{fights:[{...fight,result:'won'},{...fight,result:'ongoing'}]}},
    combat:{heldCardPayments:{a:{hero:1,floating:1,sources:[{}]},b:{hero:0,floating:3,sources:[]}}}};
  assert.deepEqual(heroRunAspects(run,1,2),{offense:18,defense:14,control:18,energy:14});
  assert.deepEqual(heroRunAspects(run,0,0),{offense:0,defense:0,control:0,energy:15});
  assert.deepEqual(heroRunAspects(run,1),{offense:18,defense:14,control:18,energy:10});
});

test('online modes use the same runs and distinguish account stats from party stats',()=>{
  const setup=[{id:'reaver',mentor:'crow',rank:0},{id:'adept',mentor:'lightbringer',rank:1}];
  const run=dispatch(createRun(setup,252),{type:'debug',hero:0,action:'jump-encounter',encounter:'hobgoblin'},
    {allowDebug:true});
  const online=summarizeRun(run,'online','victory',1,{accountNames:['example-reaver','example-adept']});
  const offline=summarizeRun(run,'offline','victory');
  const fight=online.detail.fights[0];
  Object.assign(fight,{damageDealt:55,enemiesPushed:8,rounds:4,cards:[
    {id:'S001',seat:0,damage:48,played:8},{id:'S007',seat:1,damage:7,played:2}
  ]});
  Object.assign(fight.party[1],{damageDealt:7,control:{enemiesPushed:2,cardsDrawnOutsideRed:3}});
  fight.heroTokenGains={move:7};
  fight.party[1].heroTokenGains={move:4};
  fight.party[1].tokensSpent={move:1};
  const filter={sample:'all',mode:'online',count:'2'};
  const allAccounts={...filter,mode:allOnlineMode};
  assert.deepEqual(filterRuns([online,offline],filter),[online]);
  assert.deepEqual(filterRuns([online,offline],allAccounts),[online]);
  assert.deepEqual(filterRuns([online,offline],{...filter,hero:'reaver'}),[]);
  assert.deepEqual(filterRuns([online,offline],{...allAccounts,hero:'reaver'}),[online]);
  const scoped=statsRunForFilter(online,filter);
  assert.deepEqual(scoped.party.map(hero=>hero.id),['adept']);
  assert.equal(scoped.detail.fights[0].damageDealt,7);
  assert.deepEqual(scoped.detail.fights[0].cards,[{id:'S007',seat:0,damage:7,played:2}]);
  assert.equal(statsRunForFilter(offline,filter),offline);
  assert.equal(statsRunForFilter(online,allAccounts),online);
  assert.equal(onlineAccountSeat({...online,accountSeat:undefined}),1);
  assert.equal(onlineAccountSeat({...online,accountSeat:undefined,party:offline.party}),null);
  const options={runs:[online],filter,button:label=>label,escape:String,runDeviceMark:()=>'',preview:()=>'',artImage:()=>''};
  const history=statsView({...options,tab:'history',artImage:art=>`<img src="${art.image}">`});
  assert.match(history,/<span>Reaver, Adept<\/span>/);
  assert.match(history,/Accounts · example-reaver · example-adept/);
  assert.match(history,/<img src="\/assets\/hero\/reaver"><img src="\/assets\/hero\/adept">/);
  assert.match(statsView({...options,tab:'history',filter:allAccounts}),/<span>Reaver, Adept<\/span>/);
  assert.match(statsView(options),/<strong>7<\/strong><span>Damage dealt<\/span>/i);
  assert.match(statsView({...options,filter:allAccounts}),/<strong>55<\/strong><span>Damage dealt<\/span>/i);
  assert.match(statsView(options),/Cards drawn<\/dt><dd>3<\/dd>/);
  assert.match(statsView(options),/Move gained<\/dt><dd>4<\/dd>/);
  assert.match(statsView({...options,filter:allAccounts}),/Move gained<\/dt><dd>7<\/dd>/);
});

test('Stats and History filter solo and duo runs by the hero of their second Heroic Energy',()=>{
  const solo=summarizeRun(createRun([{id:'adept',mentor:'crow',rank:0}],252),'offline','victory');
  const duo=summarizeRun(createRun([{id:'reaver',mentor:'crow',rank:0},{id:'adept',mentor:'lightbringer',rank:1}],253),
    'online','defeat',1);
  const trio=summarizeRun(createRun([{id:'reaver',rank:0},{id:'adept',rank:1},{id:'crow',rank:2}],254),
    'offline','victory');
  const legacy=structuredClone(solo);
  delete legacy.party[0].secondHeroicEnergyHeroId;
  const namesOnly=structuredClone(legacy);
  delete namesOnly.party[0].heroicIds;
  namesOnly.party[0].heroic[1]+='+';
  const unrecorded={...duo,party:duo.party.map(({secondHeroicEnergyHeroId,...hero})=>hero)};
  const runs=[solo,duo,trio,legacy,namesOnly,unrecorded];
  const filter={sample:'all',secondHeroic:'crow'};
  assert.equal(solo.party[0].secondHeroicEnergyHeroId,'crow');
  assert.equal(validOfflineRecap(solo),true);
  assert.equal(trio.party.some(hero=>hero.secondHeroicEnergyHeroId),false);
  assert.equal(duo.party[0].heroicIds,undefined);
  assert.equal(duo.party[0].secondHeroicEnergyHeroId,'crow');
  assert.deepEqual(filterRuns(runs,filter),[solo,legacy,namesOnly]);
  assert.deepEqual(filterRuns(runs,{...filter,mode:allOnlineMode}),[duo]);
  assert.deepEqual(filterRuns(runs,{...filter,mode:'online',secondHeroic:'lightbringer'}),[duo,unrecorded]);
  const options={runs,button:label=>label,escape:String,runDeviceMark:()=>'',preview:()=>'',artImage:()=>''};
  const history=statsView({...options,tab:'history',filter:{...filter,mode:allOnlineMode}});
  assert.match(history,/data-stats-filter="secondHeroic"/);
  assert.match(history,/Second Heroic Energy · Crow/);
  assert.match(history,/Second Heroic Energy · Reaver → Crow · Adept → Lightbringer/);
  assert.doesNotMatch(history,/Second Heroic Energy · Adept → Crow/);
  assert.match(statsView({...options,filter:{...filter,mode:'online'}}),/No matching runs/);
});

test('stats highlights sum recorded card and hero token effects across runs',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0}],7),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const first=summarizeRun(run,'offline','victory');
  const second=structuredClone(first);
  second.id='second';
  for (const [entry,index] of [[first,0],[second,1]]) {
    const fight=entry.detail.fights[0];
    fight.cards=[{id:'strike',seat:0,damage:12},{id:'defend',seat:0,hpSaved:4}];
    fight.heroTokenImpact={strength:{attackdealt:6},block:{prevented:5}};
    fight.indirectTokenImpact={mana:{damage:8,prevented:2}};
    fight.heroTokenGains={strength:1};
    fight.tokensApplied={poison:4};
    if (index===1) fight.cards.push({id:'mend',seat:0,damage:15,hpSaved:5});
  }
  const markup=statsView({runs:[first,second],button:label=>label,escape:String,runDeviceMark:()=>'',preview:()=>''});
  const award=title=>markup.split('<h4>'+title+'</h4>')[1].split('</article>')[0];
  assert.match(award('Top Damage Card'),/<strong>Strike<\/strong>.*<dd>24<\/dd>/s);
  assert.match(award('Top Defensive Card'),/<strong>Defend<\/strong>.*<dd>8<\/dd>/s);
  assert.match(award('Top Damage Token'),/<strong>Mana<\/strong>.*<dd>16<\/dd>/s);
  assert.match(award('Top Defensive Token'),/<strong>Block<\/strong>.*<dd>10<\/dd>/s);
  assert.match(award('Most Gained or Applied Token'),/<strong>Poison<\/strong>.*Applied to enemies<\/dt><dd>8<\/dd>/s);
});

test('saved settings from the removed tracking toggle do not filter history',()=>{
  const runs=['Beta v446','Beta v518','Beta v519','Beta v523',undefined].map(build=>({
    mode:'offline',outcome:'victory',party:[],detail:build?{build}:undefined
  }));
  const filter={sample:'all',fullTracking:true};
  assert.deepEqual(filterRuns(runs,filter),runs);
  assert.deepEqual(filterRuns(runs,{...filter,build:'Beta v519'}),runs.slice(2,4));
  assert.deepEqual(filterRuns(runs,{...filter,build:'Beta v523'}),runs.slice(3,4));
});

test('the second encounter keeps its plus label in run history and both recap views',()=>{
  let run=createRun([{id:'reaver',mentor:'adept',rank:0}],242);
  for (const [depth,encounter] of [[0,'hobgoblin'],[1,'thetwins']]) {
    for (const node of run.route.flat()) if (node.encounter===encounter) node.encounter='androminusthewarlord';
    run.route[depth][0].encounter=encounter;
    run=dispatch(run,{type:'debug',hero:0,action:'jump-encounter',encounter,location:'BGL2'},{allowDebug:true});
    run=dispatch(run,{type:'debug',hero:0,action:'win'},{allowDebug:true});
  }
  const recap=summarizeRun(run,'offline','victory');
  assert.deepEqual(recap.route,['Hobgoblin','The Twins+']);
  assert.equal(recap.lastEncounter,'The Twins+');
  assert.ok(run.log.includes('Entered The Twins+.'));
  const [first,second]=recap.detail.fights;
  Object.assign(first,{damageDealt:12,damageByType:{attack:12}});
  Object.assign(first.party[0],{startHp:10,endHp:6,damageDealt:12,damageByType:{attack:12}});
  Object.assign(second,{damageDealt:19,damageByType:{true:19}});
  Object.assign(second.party[0],{startHp:6,endHp:0,damageDealt:19,damageByType:{true:19}});
  for (const seat of [null,0]) {
    const view=runDetail(recap,{escape:String,preview:()=>'',button:label=>label},seat);
    const combats=[...view.matchAll(/<article id="recap-combat-\d+"[\s\S]*?<\/article>/g)].map(match=>match[0]);
    assert.equal(combats.length,2);
    assert.match(combats[0],/>Combat 1 · Hobgoblin<\/h3>/);
    assert.match(combats[1],/>Combat 2\+ · The Twins\+<\/h3>/);
    assert.match(combats[0],/<small>HP 10 → 6<\/small>/);
    assert.match(combats[1],/<small>HP 6 → 0<\/small>/);
    assert.match(combats[0],/Attack damage<\/dt><dd>12<\/dd>/);
    assert.match(combats[1],/True damage<\/dt><dd>19<\/dd>/);
    for (const combat of combats) {
      assert.match(combat,/<h3>Offense<\/h3>[\s\S]*<h3>Defense<\/h3>/);
      assert.doesNotMatch(combat,/<(?:table|meter)\b|Healing given|Healing received/);
    }
    assert.doesNotMatch(view,/<nav class="recap-combat-jumps"/);
  }
});

test('Stats separates Combat variants, combines path metrics, and averages aspects per recorded run',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'fallenstar',location:'CRL1'},{allowDebug:true});
  const first=summarizeRun(run,'offline','victory');
  const second=structuredClone(first);
  second.id='second-combat-stats-run';
  const original=first.detail.fights[0];
  const fight=(id,depth,location,rounds,damage,result)=>({
    ...structuredClone(original),id,depth,location,rounds,damageDealt:damage,damageByType:{attack:damage},
    result,durationMs:rounds*10000,alternatives:[{id,encounter:'fallenstar',location}],
    enemies:{CR01:{seen:1,defeated:1},CR03:{seen:1,defeated:0}},
    sources:[{type:'enemy',id:'CR01',seat:0,damage:rounds*2,kills:0,heroDebuffsApplied:1},
      {type:'enemy',id:'CR03',seat:0,damage:0,kills:0,cursesGiven:1}]
  });
  first.detail.fights=[fight('normal-a',0,'CRL1',4,20,'won'),fight('plus',1,'CRL1',6,50,'won')];
  second.detail.fights=[fight('normal-b',0,'CRL1',6,10,'lost')];
  first.detail.mapReveals=[{id:'passed',depth:0,encounter:'thetwins',location:'BGL1'}];
  second.detail.mapReveals=[];
  second.campfire=true;
  second.detail.campfires=[{depth:0,encounter:'fallenstar',before:[4],after:[10]}];
  const view=statsView({runs:[first,second,{...second,id:'no-combat',campfire:false,detail:undefined}],
    filter:{sample:'all'},button:(body,action,attributes)=>`<button aria-label="${attributes?.label??''}">${body}</button>`,
    escape:String,preview:()=>'',mapHexFaces:(node,visible,topOnly)=>topOnly?'<span>Combat half</span>':`<span>${node.location}</span>`});
  const combats=view.split('id="recap-regions"')[1].split('id="recap-campfire"')[0];
  const crater=combats.split('data-region="crater"')[1].split('data-region="zenith"')[0];
  const [normal,plus]=crater.split('<h4>Locations</h4>')[0].split('<h4>Fallen Star</h4>')[1].split('<h4>Fallen Star+</h4>');
  assert.match(combats,/<h3>Battlegrounds<\/h3>.*<h3>Crater<\/h3>/s);
  assert.match(combats,/Inspect Fallen Star map hex/);
  assert.equal([...combats.matchAll(/<span>Combat half<\/span>/g)].length,3);
  assert.match(crater,/<h4>Locations<\/h4>.*Cosmic Stalactite/s);
  assert.match(crater,/<h4>Pairings<\/h4>.*<h4>Enemies<\/h4>/s);
  assert.doesNotMatch(view,/id="recap-locations"/);
  assert.match(normal,/<dt>Taken<\/dt><dd>2<\/dd>.*<dt>Damage dealt<\/dt><dd>30<\/dd>/s);
  assert.match(normal,/<h5>Color From Outer Space<\/h5>.*<dt>Damage<\/dt><dd>20<\/dd>.*<dt>Damage per round<\/dt><dd>2<\/dd>.*<dt>Tokens applied<\/dt><dd>2<\/dd>/s);
  assert.match(normal,/<h5>Frozen Meteor<\/h5>.*<dt>Curses given<\/dt><dd>2<\/dd>/s);
  assert.match(plus,/<dt>Taken<\/dt><dd>1<\/dd>.*<dt>Damage dealt<\/dt><dd>50<\/dd>/s);
  const paths=crater.split('<h4>Pairings</h4>')[1].split('<h4>Enemies</h4>')[0];
  assert.match(paths,/<span>CRL1<\/span>/);
  assert.match(paths,/<h4>Fallen Star<\/h4>.*Cosmic Stalactite.*<dt>Times picked<\/dt><dd>2<\/dd>.*<dt>Choice rate<\/dt><dd>100% <small>2\/2<\/small>.*<dt>Avg rounds<\/dt><dd>5<\/dd>/s);
  assert.doesNotMatch(view,/>Encounter and Location<\/h2>/);
  assert.match(view.split('id="recap-campfire"')[1],/Not Used.*<td data-stat-label="Runs">2<\/td>/s);
  assert.match(view,/id="combat-aspect-tab-average"[^>]*aria-selected="true"[^>]*>Average<\/button>\s*<button[^>]*id="combat-aspect-tab-total"[^>]*aria-selected="false"/s);
  const [averages,totals]=view.split('id="combat-aspect-panel-average"')[1].split('id="combat-aspect-panel-total"');
  assert.match(totals,/<strong>80<\/strong><span>Damage dealt<\/span>/);
  assert.match(averages,/<strong>40<\/strong><span>Damage dealt per run<\/span>/);
  assert.match(averages,/Attack damage<\/dt><dd>40<\/dd>/);
  assert.match(averages,/<dt>Rounds played per run<\/dt><dd>8<\/dd>/);
  for (const panel of [totals,averages]) assert.match(panel,/<dt>Damage per round<\/dt><dd>5<\/dd>/);
});

test('abandoned runs enter the stats sample only when included explicitly', () => {
  const runs=['victory','defeat','abandoned'].map(outcome=>({outcome,party:[],route:['The Twins']}));
  assert.deepEqual(filterRuns(runs,{sample:'all'}),runs.slice(0,2));
  assert.deepEqual(filterRuns(runs,{sample:'all',abandoned:'include'}),runs);
  const render=(runs,tab)=>statsView({runs,tab,filter:{abandoned:'include'},button:label=>label,escape:String,
    runDeviceMark:()=>'',preview:()=>''});
  const saved=runs.map(run=>({...run,id:run.outcome,mode:'offline'}));
  const overview=render(saved);
  assert.match(overview,/50% \(1\/2\)/);
  assert.match(overview,/id="stats-tab-stats" class="btn" role="tab" aria-selected="true"/);
  assert.equal([...overview.matchAll(/id="stats-tab-[^"]+"/g)].length,2);
  assert.doesNotMatch(overview,/class="stats-run-copy"/);
  const history=render(saved,'history');
  assert.equal([...history.matchAll(/class="stats-run-copy"/g)].length,3);
  assert.doesNotMatch(history,/50% \(1\/2\)/);
  assert.match(render([]),/No matching runs/);
});

test('Stats totals combat records across runs and averages only runs with combat data',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const first=summarizeRun(run,'offline','victory');
  const second={...structuredClone(first),id:'second',outcome:'abandoned'};
  const legacy={...first,id:'legacy',detail:undefined,outcome:'defeat'};
  Object.assign(first.detail.fights[0],{damageDealt:12,rounds:2,damageByType:{attack:12},result:'won'});
  Object.assign(second.detail.fights[0],{damageDealt:8,rounds:3,damageByType:{attack:8},result:'won'});
  const options={runs:[first,second,legacy],button:label=>label,escape:String,preview:()=>'',runDeviceMark:()=>'',artImage:()=>''};
  const byDefault=statsView(options);
  assert.match(byDefault,/<dt>Runs<\/dt><dd>2<\/dd>/);
  assert.match(byDefault,/Abandoned excluded/);
  options.filter={sample:'all',abandoned:'include'};
  const overview=statsView(options);
  assert.match(overview,/<dt>Runs<\/dt><dd>3<\/dd>/);
  assert.match(overview,/<dt>Runs with detailed tracking<\/dt><dd>2<\/dd>/);
  assert.match(overview,/<dt>Average damage per run<\/dt><dd>10<\/dd>/);
  assert.match(overview,/<dt>Average rounds per run<\/dt><dd>2.5<\/dd>/);
  assert.match(overview,/<dt><i [^>]*><\/i>Attack damage<\/dt><dd>20<\/dd>/);
  assert.match(overview,/<dt>Total rounds played<\/dt><dd>5<\/dd>/);
  assert.match(overview,/Card Drafting and Run Results.*Fights tracked/s);
  assert.match(overview,/Virtues by Phase.*Regions.*Pairings.*Campfire.*Game Time/s);
  assert.equal([...statsView({...options,tab:'history'}).matchAll(/class="stats-run-copy"/g)].length,3);
});

test('phase time totals use all recorded phases without counting missing acts in averages',()=>{
  const run=createRun([{id:'reaver',mentor:'adept',rank:0}],242);
  const recap=summarizeRun(run,'offline','defeat');
  recap.detail.phaseTimes=[{act:1,phase:'rewards',durationMs:1500},{act:1,phase:'formation',durationMs:500},
    {act:1,phase:'combat',durationMs:4000},{act:2,phase:'map',durationMs:3000}];
  const options={escape:String,preview:()=>'',button:label=>label};
  const markup=runDetail(recap,options);
  assert.match(markup,/<th scope="col">Total time<\/th>/);
  assert.match(markup,/<th scope="row">I<\/th><td>0m 02s<\/td><td>—<\/td><td>0m 04s<\/td><td><strong>0m 06s<\/strong>/);
  assert.match(markup,/<th scope="row">II<\/th>(?:(?!<\/tr>).)*<strong>0m 03s<\/strong>/);
  assert.match(markup,/<th scope="row">All acts<\/th>(?:(?!<\/tr>).)*<strong>0m 09s<\/strong>/);
  const second={...recap,detail:{...recap.detail,phaseTimes:[{act:1,phase:'combat',durationMs:5000}]}};
  const aggregate=statsView({...options,runs:[recap,second],tab:'stats',filter:{sample:'all'},runDeviceMark:()=>''});
  assert.match(aggregate,/<strong>0m 03s<\/strong><br><small>0m 03s avg/);
  assert.match(aggregate,/<strong>0m 14s<\/strong><br><small>0m 07s avg/);
});

test('the enemy gallery groups large enemies first and shows only the boss front',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'androminusthewarlord'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  recap.detail.fights[0].enemies={BG06:{seen:2,defeated:1},'BG01+':{seen:1,defeated:1}};
  recap.detail.fights[0].enemyInstances={};
  const markup=runDetail(recap,{escape:String,preview:(art,css)=>`<img class="${css}" src="${art.image}">`});
  const [large,small]=markup.slice(markup.indexOf('data-size="large"')).split('data-size="small"');
  assert.match(large,/<h3>Large enemies<\/h3>/);
  assert.match(small,/<h3>Small enemies<\/h3>/);
  const art=group=>[...group.matchAll(/class="stats-asset stats-asset-enemy" src="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(art(large),['/assets/face/259.webp']);
  assert.deepEqual(art(small),['/assets/face/290']);
});

test('enemy recap counts applied tokens and curses by type and uses tracked combat rounds',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'fallenstar',location:'CRL1'},{allowDebug:true});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=enemy.kind==='CR01'?[0]:[];});
  run.combat.heroes[0].tokens.ward=1;
  run=dispatch(run,{type:'end',hero:0});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',hero:0,option:skip});
  const recap=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const [fight]=recap.detail.fights;
  assert.deepEqual(fight.sources,[
    {type:'enemy',id:'CR01',seat:0,damage:4,kills:0,heroDebuffsApplied:1},
    {type:'enemy',id:'CR03',seat:0,damage:0,kills:0,cursesGiven:1}
  ]);
  const old={...fight,rounds:2,enemyEffectsTracking:undefined,enemies:{CR01:{seen:1,defeated:1}},
    sources:[{type:'enemy',id:'CR01',seat:0,damage:6,kills:0}]};
  recap.detail.fights.push(old);
  const options={escape:String,preview:(art,css,count)=>`<img src="${art.image}" class="${css}" data-count="${count}">`};
  const markup=runDetail(recap,options);
  assert.doesNotMatch(markup,/data-stats-gallery-sort="enemies"/);
  const color=markup.split('<h4>Color From Outer Space</h4>')[1].split('</article>')[0];
  assert.match(color,/<dl[^>]+><div><dt>Defeated<\/dt><dd>1<\/dd>/);
  assert.match(color,/<dt>Damage<\/dt><dd>10<\/dd>.*<dt>Damage per round<\/dt><dd>2.5<\/dd>/);
  assert.match(color,/<dt>Tokens applied<\/dt><dd>1<\/dd>.*<dt>Tokens applied per round<\/dt><dd>0.5<\/dd>/);
  assert.doesNotMatch(color,/Encountered|HP lost|Curses given/);
  assert.match(markup,/class="stats-asset stats-asset-enemy" data-count="3"/);
  assert.match(markup,/<dt>Curses given<\/dt><dd>1<\/dd>.*<dt>Curses given per round<\/dt><dd>0.5<\/dd>/);
  fight.sources[0]={type:'enemy',id:'CR01',seat:0,damage:4,kills:0,tokensApplied:1};
  fight.sources.push({type:'enemy',id:'MA09',seat:0,damage:0,kills:0,tokensApplied:5});
  const legacy=runDetail(recap,options).split('>Enemies</h2>')[1].split('>Locations</h2>')[0];
  assert.equal((legacy.match(/<dt>Tokens applied<\/dt>/g)??[]).length,1);
  assert.match(legacy,/<dt>Tokens applied<\/dt><dd>1<\/dd>/);
});

test('enemy recap tokens count only Weak, Blind and Vulnerable applied to heroes',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'fallenstar',location:'CRL1'},{allowDebug:true});
  const [hero]=run.combat.heroes;
  const [enemy]=run.combat.enemies;
  const source={type:'enemy',id:enemy.kind};
  for (const token of ['weak','blind','vulnerable','bleed','keen']) recordToken(run,hero,token,1,true,source);
  recordToken(run,enemy,'weak',1,true,source);
  recordToken(run,enemy,'keen',1,false,source);
  assert.deepEqual(run.stats.detail.fights[0].sources,[{...source,seat:0,damage:0,kills:0,heroDebuffsApplied:3}]);
});

test('enemy recap shows dashes for untracked effects and hides recorded zeros',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'fallenstar',location:'CRL1'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  const options={escape:String,preview:()=>''};
  for (const tracked of [false,true]) {
    fight.enemyEffectsTracking=tracked;
    const gallery=runDetail(recap,options).split('>Enemies</h2>')[1].split('>Locations</h2>')[0];
    const stats=name=>gallery.split(`<h4>${name}</h4>`)[1].split('</article>')[0];
    const assertEffect=(name,label)=>{
      const markup=stats(name);
      if (tracked) assert.ok(!markup.includes(`<dt>${label}</dt>`));
      else {
        assert.ok(markup.includes(`<dt>${label}</dt><dd>—</dd>`));
        assert.ok(markup.includes(`<dt>${label} per round</dt><dd>—</dd>`));
      }
    };
    assertEffect('Color From Outer Space','Tokens applied');
    assertEffect('Frozen Meteor','Curses given');
    assert.doesNotMatch(stats('Fallen Star'),/Tokens applied|Curses given/);
  }
  fight.enemyEffectsTracking=false;
  fight.enemies={UW04:{seen:1,defeated:0}};
  assert.match(runDetail(recap,options),/<h4>Cessario Spirit Warden<\/h4>\s*<dl[^>]*>.*<dt>Curses given<\/dt><dd>—<\/dd>/);
});

test('enemy mitigation credits actual healing and each token once, with rates for tracked rounds',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'cessariospiritwarden',location:'UWL1'},{allowDebug:true});
  const warden=run.combat.enemies.find(enemy=>enemy.kind==='UW04');
  const spirit=run.combat.enemies.find(enemy=>enemy.kind==='UW03');
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  Object.assign(warden,{kind:'UW04+',hp:warden.max-3});
  Object.assign(spirit,{kind:'UW03+',hp:null,intentions:[0]});
  recordEnemy(run,warden.kind,'flipped');
  recordEnemy(run,spirit.kind,'flipped');
  run=dispatch(run,{type:'end',hero:0});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',hero:0,option:skip});
  const fight=run.stats.detail.fights[0];
  assert.equal(fight.enemies['UW03+'].damageMitigated,3);
  assert.equal(fight.enemies['UW04+'].damageMitigated,undefined);
  const currentWarden=run.combat.enemies.find(enemy=>enemy.id===warden.id);
  recordTokenImpact(run,currentWarden,'tough',2,true,undefined,'attack',[{type:'enemy',id:spirit.kind},null]);
  assert.equal(fight.enemies['UW03+'].damageMitigated,4);
  assert.equal(fight.enemies['UW04+'].damageMitigated,1);
  const recap=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const [tracked]=recap.detail.fights;
  const old=structuredClone(tracked);
  delete old.enemyMitigationTracking;
  for (const face of Object.values(old.enemies)) delete face.damageMitigated;
  recap.detail.fights=[old];
  const options={escape:String,preview:()=>''};
  const stats=name=>runDetail(recap,options).split(`<h4>${name}</h4>`)[1].split('</article>')[0];
  assert.match(stats('Cessario Spirit Warden'),/<dt>Damage mitigated<\/dt><dd>—<\/dd>.*<dt>Damage mitigated per round<\/dt><dd>—<\/dd>/);
  recap.detail.fights.push(tracked);
  assert.match(stats('Unleashed Spirit'),/<dt>Damage mitigated<\/dt><dd>4<\/dd>.*<dt>Damage mitigated per round<\/dt><dd>2<\/dd>/);
  assert.match(stats('Cessario Spirit Warden'),/<dt>Damage mitigated<\/dt><dd>1<\/dd>.*<dt>Damage mitigated per round<\/dt><dd>0.5<\/dd>/);
});

test('location recaps stack repeat visits and distinguish location damage and Curse coverage',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'theheartofcorruption',location:'ZL01'},{allowDebug:true});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  run=dispatch(run,{type:'end',hero:0});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',hero:0,option:skip});
  const recap=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const [fight]=recap.detail.fights;
  assert.deepEqual(fight.sources,[{type:'location',id:'ZL01',seat:0,damage:0,kills:0,cursesGiven:1}]);
  const options={escape:String,button:label=>label,preview:(art,css,count)=>`<img class="${css}" data-count="${count}">`};
  const legacy={...fight,rounds:2,locationEffectsTracking:undefined,sources:[]};
  recap.detail.fights=[legacy];
  const locationMarkup=()=>runDetail(recap,options).split('>Locations</h2>')[1].split('</section>')[0];
  assert.match(locationMarkup(),/<dt>Curses given<\/dt><dd>—<\/dd>.*<dt>Curses given per round<\/dt><dd>—<\/dd>/);
  recap.detail.fights.push(fight);
  const markup=locationMarkup();
  assert.doesNotMatch(markup,/Encountered|data-stats-gallery-sort|HP dealt to location|<dt>Damage|<dt>Exhaustions/);
  assert.match(markup,/class="stats-asset stats-asset-location" data-count="2"/);
  assert.doesNotMatch(markup,/<dt>Destroyed<\/dt>/);
  assert.match(markup,/<dt>Curses given<\/dt><dd>1<\/dd>.*<dt>Curses given per round<\/dt><dd>0.5<\/dd>/);
  recap.detail.fights.push({...legacy,location:'UWL3',sources:[{type:'location',id:'UWL3',seat:0,damage:4,kills:0}]});
  const tendrils=locationMarkup().split('<h3>Ghostly Tendrils</h3>')[1].split('</article>')[0];
  assert.match(tendrils,/<dt>Damage<\/dt><dd>4<\/dd>.*<dt>Damage per round<\/dt><dd>2<\/dd>/);
});

test('Vilkatrax records damage to heroes and enemies separately with their own coverage',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'CRL3'},{allowDebug:true});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[]; enemy.tokens={};});
  run=dispatch(run,{type:'end',hero:0});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',hero:0,option:skip});
  const recap=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const [fight]=recap.detail.fights;
  assert.equal(fight.locationStats.damageToEnemies,2);
  assert.deepEqual(fight.sources,[{type:'location',id:'CRL3',seat:0,damage:1,kills:0}]);
  const legacy={...fight,rounds:2,locationStats:{...fight.locationStats,damageToEnemies:undefined}};
  const options={escape:String,preview:()=>''};
  recap.detail.fights=[legacy];
  assert.match(runDetail(recap,options),/<dt>Damage to enemies<\/dt><dd>—<\/dd>.*<dt>Damage to enemies per round<\/dt><dd>—<\/dd>/);
  recap.detail.fights.push(fight);
  for (const seat of [null,0]) {
    const markup=runDetail(recap,options,seat);
    assert.match(markup,/<dt>Damage to heroes<\/dt><dd>2<\/dd>.*<dt>Damage to heroes per round<\/dt><dd>0.5<\/dd>/);
    assert.match(markup,/<dt>Damage to enemies<\/dt><dd>2<\/dd>.*<dt>Damage to enemies per round<\/dt><dd>1<\/dd>/);
  }
});

test('location stats count tokens actually granted by the location',()=>{
  let run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'CRL2'},{allowDebug:true});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];enemy.tokens={};});
  run=dispatch(run,{type:'end'});
  const recap=summarizeRun(run,'offline','abandoned');
  const [fight]=recap.detail.fights;
  assert.equal(fight.locationStats.tokensCreated,2);
  assert.equal(validOfflineRecap(recap),true);
  const options={escape:String,preview:()=>''};
  const locations=seat=>runDetail(recap,options,seat).split('>Locations</h2>')[1].split('</section>')[0];
  for (const seat of [null,0]) assert.match(locations(seat),/<dt>Tokens created<\/dt><dd>2<\/dd>/);
  delete fight.locationStats.tokensCreated;
  assert.match(locations(null),/<dt>Tokens created<\/dt><dd>—<\/dd>/);
});

test('token recaps keep shape order within each type and show only applicable effect stats',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  delete fight.heroTokenUses;
  delete fight.heroTokenImpact;
  Object.assign(fight,{rounds:4,heroTokenGains:{strength:2,block:1,keen:3,ward:1,move:1,weak:2,focus:2,mana:4},
    tokenGains:{blind:2},tokensApplied:{weak:1,poison:2,mark:3},tokensUsed:{blind:2,focus:1},marksConsumed:{mark:2},tokenBreakpoints:{mana:3},
    tokenDamage:{keen:{dealt:3},poison:{dealt:4},weak:{preventedForHeroes:2},block:{preventedForHeroes:6}},
    tokenImpactByType:{keen:{attackdealt:3,attacktaken:6},poison:{dotdealt:4}}});
  fight.party[0].wardBlocks={curse:1,blind:2};
  const markup=runDetail(recap,{escape:String,preview:()=>''});
  const tokenMarkup=markup.split('id="recap-tokens"')[1].split('id="recap-actions"')[0];
  const order=[...tokenMarkup.matchAll(/<h[345]>([^<]+)<\/h[345]>/g)].map(match=>match[1]);
  assert.deepEqual(order,['Positive tokens','Strength','Block','Keen','Ward','Move',
    'Negative tokens','Weak','Poison','Mark','Special tokens','Focus','Mana']);
  const stats=name=>tokenMarkup.split(`<h4>${name}</h4>`)[1].split('</article>')[0];
  assert.match(stats('Keen'),/<dt>Attack token damage dealt<\/dt><dd>3<\/dd>/);
  assert.doesNotMatch(stats('Keen'),/Used|Spent|damage taken|DoT token damage|Applied to enemies/);
  assert.match(stats('Poison'),/<dt>DoT token damage dealt<\/dt><dd>4<\/dd>.*<dt>DoT token damage dealt per round<\/dt><dd>1<\/dd>/);
  assert.doesNotMatch(stats('Poison'),/Attack token damage|Gained|Spent/);
  assert.match(stats('Weak'),/<dt>Damage blocked<\/dt><dd>2<\/dd>/);
  assert.match(stats('Weak'),/<dt>Gained<\/dt><dd>2<\/dd>/);
  assert.doesNotMatch(tokenMarkup,/Applied to heroes|Damage (?:avoided|blocked) for (?:heroes|enemies)/);
  assert.doesNotMatch(tokenMarkup.split('<h3>Positive tokens</h3>')[0],/<dt>(?:Used|Spent|Consumed)(?: per round)?<\/dt>/);
  assert.doesNotMatch(tokenMarkup,/<h4>Blind<\/h4>/);
  assert.match(stats('Ward'),/<dt>Effects blocked<\/dt><dd>3<\/dd>/);
  assert.match(stats('Focus'),/<dt>Spent<\/dt><dd>1<\/dd>.*<dt>Spent per round<\/dt><dd>0.25<\/dd>/);
  assert.doesNotMatch(stats('Focus'),/<dt>Peak held<\/dt>/);
  assert.doesNotMatch(tokenMarkup,/<dd>0<\/dd>/);
  assert.match(stats('Mana'),/<dt>Breakpoints met<\/dt><dd>3<\/dd>.*<dt>Breakpoints met per round<\/dt><dd>0.75<\/dd>/);
  assert.match(stats('Mark'),/<dt>Consumed<\/dt><dd>2<\/dd>.*<dt>Consumed per round<\/dt><dd>0.5<\/dd>/);
  assert.doesNotMatch(stats('Block'),/Damage blocked for enemies/);
  assert.doesNotMatch(stats('Focus'),/damage|Applied/i);
  const addSeen=recap.detail.drafts.flatMap(draft=>draft.pairs.flat()).filter(pair=>pair.virtue==='Add').length;
  assert.match(markup,new RegExp('<h3>Add</h3>\\s*<dl[^>]+><div><dt>Times seen</dt><dd>'+addSeen+'</dd>'));
});

test('token gains exclude enemy sources and Focus and Mana count actual card breakpoints',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins'},{allowDebug:true});
  for (const id of ['SS12','RV10']) {
    const actor=run.combat.heroes[0],key=run.nextKey++,card=describeCard({id});
    Object.assign(actor,{mana:6,focus:5,infiniteEnergy:true,hand:[{id,key}]});
    run.party[0].rank=card.positions[0];
    run=dispatch(run,{type:'play',hero:0,key,target:combatTargets(run,0,card,id)[0]});
  }
  const [actor]=run.combat.heroes;
  recordToken(run,actor,'blind',2,false,{type:'enemy',id:'CR01'});
  recordToken(run,actor,'blind',1,false,{type:'cards',id:'CW06',seat:0});
  recordConsumed(run,actor,'blind',false,undefined,'used',1,[{type:'enemy',id:'CR01'}]);
  recordConsumed(run,actor,'blind',false,undefined,'used',1,[{type:'cards',id:'CW06',seat:0}]);
  recordConsumed(run,actor,'move',false,undefined,'spent');
  recordConsumed(run,actor,'power',false,undefined,'spent');
  const [fight]=run.stats.detail.fights;
  assert.deepEqual(fight.tokenBreakpoints,{mana:3,focus:2});
  assert.deepEqual(fight.party[0].tokenBreakpoints,fight.tokenBreakpoints);
  assert.equal(fight.tokenGains.blind,3);
  assert.equal(fight.heroTokenGains.blind,1);
  assert.equal(fight.tokensSpent.move,1);
  assert.equal(fight.tokensSpent.power,undefined);
  assert.equal(fight.tokensUsed.power,1);
  assert.equal(fight.tokensUsed.blind,2);
  assert.deepEqual(fight.heroTokenUses,{blind:1,move:1,power:1});
  assert.deepEqual(fight.party[0].heroTokenUses,fight.heroTokenUses);
});

test('Death Touch credits the defeated enemy’s remaining HP as Ability damage',()=>{
  let run=dispatch(createRun([{id:'crow',mentor:'adept',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const actor=run.combat.heroes[0];
  const key=run.nextKey++;
  actor.hand.push({id:'CW12',key});
  actor.floating=2;
  const target=run.combat.enemies[0];
  Object.assign(target,{hp:5,tokens:{weak:1}});
  run=dispatch(run,{type:'play',hero:0,key,target:target.id});
  assert.equal(run.combat.enemies.find(foe=>foe.id===target.id).dead,true);
  const [fight]=run.stats.detail.fights;
  assert.equal(fight.damageDealt,5);
  assert.equal(fight.damageByType.ability,5);
  assert.equal(fight.damageByType.true,0);
  assert.equal(fight.party[0].damageByType.ability,5);
  const use=fight.cards.find(row=>row.id==='CW12');
  assert.equal(use.damage,5);
  assert.deepEqual(use.damageByType,{ability:5});
  assert.equal(use.kills,1);
  assert.equal(fight.actionTotals['Deal True Damage'],undefined);
  const recap=summarizeRun(run,'offline','victory');
  const options={button:String,escape:String,preview:art=>art.name};
  for (const html of [runDetail(recap,options),statsView({...options,runs:[recap]})]) {
    const card=html.split('<h3>Death Touch</h3>')[1].split('</article>')[0];
    assert.match(card,/<dt>Enemies defeated<\/dt><dd>1<\/dd>/);
  }
});

test('Lethal Venom credits only its bonus as Ability damage and includes excess DoT in overkill',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  run.combat.heroes[0].played=[{id:'SH03',key:run.nextKey++}];
  const [first,second]=run.combat.enemies;
  const source={type:'cards',id:'SH01',seat:0};
  Object.assign(first,{hp:10,tokens:{poison:1},poisonOrigins:[source],intentions:[]});
  Object.assign(second,{hp:1,tokens:{poison:3},poisonOrigins:[source,source,source],intentions:[]});
  run=dispatch(run,{type:'end',hero:0});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',hero:0,option:skip});
  const recap=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const [fight]=recap.detail.fights;
  assert.equal(fight.damageDealt,3);
  assert.equal(fight.damageByType.dotToken,2);
  assert.equal(fight.damageByType.ability,1);
  assert.equal(fight.tokenDamage.poison.dealt,2);
  assert.equal(fight.cards.find(card=>card.id==='SH03').damage,1);
  assert.equal(fight.overkillDamage,5);
  assert.equal(fight.party[0].overkillDamage,5);
  // Recaps made before the combined display may still contain the old breakdown field.
  fight.dotOverkillDamage=5;
  fight.party[0].dotOverkillDamage=5;
  assert.equal(validOfflineRecap(recap),true);
  for (const seat of [null,0]) {
    const markup=runDetail(recap,{escape:String,preview:()=>''},seat);
    assert.match(markup,/Ability damage<\/dt><dd>1<\/dd>/);
    assert.match(markup,/Overkill damage<\/dt><dd>5<\/dd>/);
    assert.doesNotMatch(markup,/DoT overkill|have overkill damage recorded/);
  }
});

test('Power receives indirect credit for Block, Strength and Bleed while totals count each HP once',()=>{
  let run=dispatch(createRun([{id:'lightbringer',mentor:'adept',rank:2},{id:'reaver',mentor:'crow',rank:1}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'theheartofcorruption',location:'ZL01'},{allowDebug:true});
  run.party[0].rank=2;
  run.party[1].rank=1;
  Object.assign(run.combat.heroes[0],{infiniteEnergy:true,tokens:{power:3}});
  run.combat.heroes[1].tokens={};
  Object.assign(run.combat.enemies[0],{tokens:{keen:5},intentions:[1]});
  for (const id of ['LB13','LB16','TCa1']) {
    const key=run.nextKey++;
    run.combat.heroes[0].hand=[{id,key}];
    run=dispatch(run,{type:'play',hero:0,key,target:combatTargets(run,0,describeCard({id}),id)[0]});
  }
  run=dispatch(structuredClone(run),{type:'end'});
  const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
  run=dispatch(run,{type:'choose-effect',option:skip});
  const recap=summarizeRun(run,'offline','abandoned');
  const [fight]=recap.detail.fights;
  assert.equal(validOfflineRecap(recap),true);
  assert.deepEqual(fight.indirectTokenImpact,{power:{damage:3,prevented:4}});
  assert.deepEqual(fight.party[0].indirectTokenImpact,fight.indirectTokenImpact);
  assert.deepEqual(fight.heroTokenImpact,{strength:{attackdealt:1},bleed:{dotdealt:2},block:{prevented:4}});
  assert.equal(fight.damageDealt,9);
  assert.deepEqual(fight.party[1].prevented,{block:4});
  const markup=runDetail(recap,{escape:String,preview:()=>''});
  assert.match(markup,/<strong>5<\/strong><span>Damage mitigated<\/span>/);
  assert.match(markup,/<dt>Indirect damage dealt<\/dt><dd>3<\/dd>/);
  assert.match(markup,/<dt>Indirect damage mitigated<\/dt><dd>4<\/dd>/);
});

test('run summary charts separate damage and account for defense tracking coverage',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  Object.assign(fight,{rounds:2,damageDealt:30,overkillDamage:4,
    damageByType:{attack:12,true:8,token:10,attackToken:6,dotToken:4}});
  Object.assign(fight.party[0],{damage:5,healed:2,prevented:{blind:1,stealth:3,weak:2,block:3,tough:1}});
  const older=structuredClone(fight);
  Object.assign(older,{rounds:1,damageDealt:6,damageByType:{attack:3,true:1,token:2}});
  Object.assign(older.party[0],{damage:1,healed:1});
  delete older.party[0].prevented;
  recap.detail.fights.push(older);
  const markup=runDetail(recap,{escape:String,preview:()=>'',button:label=>label});
  const summary=markup.split('>Combats</h2>')[0];
  const legends=[...summary.matchAll(/<dl class="recap-pie-legend">(.*?)<\/dl>/g)].slice(0,2)
    .map(([,legend])=>[...legend.matchAll(/--slice-color:([^"]+)" aria-hidden="true"><\/i>([^<]+)<\/dt>/g)]);
  assert.deepEqual(legends[0].map(([,color,label])=>label),
    ['Attack damage','True damage','Attack token damage','DoT token damage','Unsplit token damage','Ability damage']);
  assert.deepEqual(legends[0].map(([,color])=>color),['#ee8078','#898989','#f2d65c','#f7a873','#c89be8','#ffffff']);
  assert.deepEqual(legends[1].map(([,color,label])=>[label,color]),[
    ['Damage blocked','#76b8ef'],['Damage avoided','#c89be8'],['HP healed','#79ce9c']
  ]);
  assert.match(summary,/conic-gradient\(#76b8ef 0% [^,]+,#c89be8 /);
  assert.match(summary,/<strong>36<\/strong><span>Damage dealt/);
  assert.match(summary,/Attack damage<\/dt><dd>15<\/dd>/);
  assert.match(summary,/Attack token damage<\/dt><dd>6<\/dd>/);
  assert.match(summary,/DoT token damage<\/dt><dd>4<\/dd>/);
  assert.match(summary,/Ability damage<\/dt><dd>—<\/dd>/);
  assert.match(summary,/Unsplit token damage<\/dt><dd>2<\/dd>/);
  assert.match(summary,/<strong>13<\/strong><span>Damage mitigated/);
  assert.match(summary,/Damage mitigated per round<\/dt><dd>6<\/dd>/);
  assert.match(summary,/Damage taken per round<\/dt><dd>2<\/dd>/);
  assert.match(summary,/Total rounds played<\/dt><dd>3<\/dd>/);
  assert.match(summary,/1 of 2 fights have damage prevention recorded/);
});

test('party recap has no hero chart dropdowns and personal recaps use only that hero’s stats',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'lightbringer',rank:0},{id:'adept',mentor:'crow',rank:1}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  Object.assign(fight,{rounds:4,damageDealt:100,tokenDamage:{block:{preventedForHeroes:24}}});
  Object.assign(fight.party[0],{damageDealt:60,damageByType:{attack:60},overkillDamage:5,kills:2,
    damage:12,healed:4,prevented:{blind:4,block:16}});
  Object.assign(fight.party[1],{damageDealt:40,damageByType:{true:40},overkillDamage:3,kills:1,damage:4,healed:2});
  delete fight.party[1].prevented;
  const options={escape:String,preview:()=>'',button:label=>label};
  const party=runDetail(recap,options);
  assert.doesNotMatch(party,/<h2>Hero charts<\/h2>|recap-hero-charts/);
  assert.match(party.split('>Combats</h2>')[0],/<strong>100<\/strong><span>Damage dealt/);
  for (const [seat,offense,defense,overkill,kills] of [[0,60,24,5,2],[1,40,2,3,1]]) {
    const charts=runDetail(recap,options,seat).split('>Combats</h2>')[0];
    assert.match(charts,new RegExp(`<strong>${offense}</strong><span>Damage dealt`));
    assert.match(charts,new RegExp(`<strong>${defense}</strong><span>Damage mitigated`));
    assert.match(charts,new RegExp(`Enemies defeated</dt><dd>${kills}</dd></div><div><dt>Overkill damage</dt><dd>${overkill}</dd>`));
  }
  assert.match(runDetail(recap,options,1),/Damage blocked<\/dt><dd>—<\/dd>/);
});

test('run history retains device metadata and filters or sorts old and new recaps', () => {
  const state=createRun([{id:'adept',mentor:'shifter',rank:0}],123);
  const legacy={...summarizeRun(state,'offline','victory'),finishedAt:4};
  state.device='mobile';
  const mobile={...summarizeRun(state,'offline','victory'),finishedAt:3};
  const computer={...summarizeRun(state,'offline','victory',null,{device:'computer'}),finishedAt:2};
  const olderMobile={...mobile,finishedAt:1};
  const runs=[legacy,mobile,computer,olderMobile];
  assert.deepEqual(filterRuns(runs,{device:'mobile'}),[mobile,olderMobile]);
  assert.deepEqual(filterRuns(runs,{device:'computer'}),[computer]);
  assert.deepEqual(filterRuns(runs,{device:'unknown'}),[legacy]);
  assert.deepEqual(filterRuns(runs,{runOrder:'device'}),[computer,mobile,olderMobile,legacy]);
  assert.equal(validOfflineRecap(mobile),true);
  assert.equal(validOfflineRecap({...mobile,device:'other'}),false);
});

test('version filters include the selected build and newer, including recognized historical aliases', () => {
  const runs=['1.163','v163','1.167','v167','Beta v16.7','v17','Beta v17','Beta v1','Beta v0','Beta v445','Beta v446','Beta v447']
    .map((build,id)=>({id,outcome:'victory',mode:'offline',route:[],party:[],detail:{build,fights:[]}}));
  const legacy={outcome:'victory',mode:'offline',route:[],party:[]};
  const matching=build=>filterRuns([...runs,legacy],{sample:'all',build});
  assert.deepEqual(matching('Beta v164'),[...runs.slice(0,5),runs[6],...runs.slice(9)]);
  assert.deepEqual(matching('Beta v168'),[...runs.slice(2,5),runs[6],...runs.slice(9)]);
  assert.deepEqual(matching('Beta v18'),[...runs.slice(0,7),...runs.slice(9)]);
  assert.deepEqual(matching('Beta v171'),[runs[6],...runs.slice(9)]);
  assert.deepEqual(matching('Beta v1'),runs);
  assert.deepEqual(matching('Beta v445'),runs.slice(9));
  assert.deepEqual(matching('Beta v446'),runs.slice(10));
  assert.deepEqual(matching('legacy'),[legacy]);
  const view=statsView({runs,tab:'history',filter:{sample:'all',build:'Beta v445'},escape:String,button:label=>label,runDeviceMark:()=>''});
  assert.match(view,/<optgroup label="Structured Events Tracking"><option value="Beta v519">Beta v519 and newer<\/option><\/optgroup>/);
  assert.doesNotMatch(view,/Structured Events Tracking Only/);
  assert.match(view,/<optgroup label="Detailed Tracking">.*Beta v447 and newer.*Beta v446 and newer<\/option><\/optgroup>/s);
  assert.match(view,/<optgroup label="Earlier Versions"><option value="Beta v445" selected>Beta v445 and newer/);
  assert.match(view,/<label class="stats-filter-chip stats-filter-active"><span aria-hidden="true">Beta v445 and newer<\/span><select data-stats-filter="build"/);
});

test('the archive preserves historical build aliases and numbers every patch from Beta v1', () => {
  assert.equal(patchNotes.at(-1).version,'Beta v1');
  const archived=patchNotes.filter(patch=>patch.legacy);
  assert.deepEqual(archived.map(patch=>patch.legacy),Array.from({length:168},(_,index)=>'v'+(167-index)));
  for (const [index,patch] of patchNotes.entries()) {
    assert.ok(patch.tags.length && patch.tags.every(tag=>Object.hasOwn(patchTags,tag)));
    assert.equal(new Set(patch.tags).size,patch.tags.length);
    if (patch.previousVersion) assert.equal(formatGameVersion(patch.previousVersion),patch.version);
    if (patch.legacy) {
      assert.equal(formatGameVersion(patch.legacy),patch.version);
      assert.equal(formatGameVersion('1.'+patch.legacy.slice(1)),patch.version);
    }
    const prior=patchNotes[index+1];
    if (prior) assert.equal(patch.version,nextGameVersion(prior.version));
  }
});

test('patch notes keep each entry in its numbered milestone', () => {
  const groups=groupPatchNotes();
  assert.deepEqual(groups.flatMap(group=>group.patches),patchNotes);
  const latest=Number(patchNotes[0].version.slice('Beta v'.length));
  const completedCount=Math.floor(latest/50);
  const completed=groups.filter(group=>group.end<=completedCount*50);
  assert.equal(completed.length,completedCount);
  assert.equal(groups[0].recent,latest%50!==0);
  assert.ok(completed.every(group=>!group.recent));
  assert.equal(new Set(completed.map(group=>group.name)).size,completedCount);
  for (const {end,range,highlights,patches} of completed) {
    assert.equal(patches.length,50);
    assert.equal(patches[0].version,`Beta v${end}`);
    assert.equal(patches.at(-1).version,`Beta v${end-49}`);
    assert.equal(range,`Beta v${end-49}–v${end}`);
    assert.ok(highlights.length>=6 && highlights.every(([title,note])=>title&&note));
  }
  const recent=groupPatchNotes([{version:'Beta v502'},...patchNotes.filter(patch=>Number(patch.version.slice(6))<=501)])[0];
  assert.equal(recent.range,'Beta v501–v502');
  assert.deepEqual(recent.patches.map(patch=>patch.version),['Beta v502','Beta v501']);
});

test('Beta releases advance by one whole number', () => {
  assert.equal(nextGameVersion('Beta v1'),'Beta v2');
  assert.equal(nextGameVersion('Beta v99'),'Beta v100');
  assert.throws(()=>nextGameVersion('Beta v23.114'),/numbered Beta version/);
});

test('run stats preserve draft passes, Virtue targets, fight results, and actual damage', () => {
  let run=createRun([{id:'reaver',mentor:'shifter'}],20271130,'1.51');
  const act=(type,data={},elapsedMs=0)=>{
    run=dispatch(run,{type,hero:0,...data},{allowDebug:true,elapsedMs});
  };
  const data=()=>run.stats.detail;
  act('pick',{row:0,col:5}); act('pick',{row:1,col:2});
  act('pick',{row:0,col:4}); act('pick',{row:1,col:5}); act('claim',{},1000);
  const draft=data().drafts[0];
  assert.equal(draft.pairs.flat().filter(pair=>pair.seat===0).length,4);
  assert.equal(draft.pairs.flat().filter(pair=>pair.seat===null).length,8);
  act('resolve-reward',{task:0,option:'e-0'},1200);
  act('resolve-reward',{task:0,option:'e-1'},1300);
  assert.deepEqual(data().virtues[0].before,{type:'heroic',id:'reaver'});
  assert.deepEqual(data().virtues[0].after,{type:'heroic',id:'reaver',upgraded:true});
  while (run.reward.tasks[0].length) {
    const option=rewardOptions(run,0,run.reward.tasks[0][0])[0]?.key;
    act('resolve-reward',{task:0,option},1500);
  }
  act('continue',{},2000); act('confirm-formation',{},2500); act('reveal-map',{},3000);
  const revealed=summarizeRun(run,'offline','defeat');
  assert.deepEqual(revealed.detail.mapVirtuesSeen,['Discover','Improve']);
  assert.equal(revealed.detail.mapReveals.length,2);
  const recapOptions={button:label=>label,escape:String,preview:art=>art.name};
  const virtueStats=(summary,name,seat=null)=>runDetail(summary,recapOptions,seat)
    .split('>Virtues</h2>')[1].split('</section>')[0].split(`<h3>${name}</h3>`)[1].split('</article>')[0];
  const expectVirtue=(summary,name,seen,picked,seat=null)=>assert.match(virtueStats(summary,name,seat),
    new RegExp(`Times seen</dt><dd>${seen}</dd>.*Times picked</dt><dd>${picked}</dd>`));
  const forVirtue=name=>draft.pairs.flat().filter(pair=>pair.virtue===name);
  const seen=name=>forVirtue(name).length+1;
  const picked=name=>forVirtue(name).filter(pair=>pair.seat===0).length;
  expectVirtue(revealed,'Discover',seen('Discover'),picked('Discover'));
  expectVirtue(revealed,'Improve',seen('Improve'),picked('Improve'));
  const node=availableNodes(run)[0];
  act('travel',{id:node.id},4000);
  const traveling=summarizeRun(run,'offline','defeat');
  const overall=statsView({...recapOptions,runs:[revealed,traveling],tab:'stats',
    filter:{sample:'all',abandoned:'include'}});
  assert.match(overall,/<h6>Picked Against<\/h6>[\s\S]*Infused Ursine[\s\S]*Moving Glacier[\s\S]*<td data-stat-label="Times picked against">1<\/td>/i);
  assert.match(overall,/<h4>Locations<\/h4>[\s\S]*<dt>Times seen<\/dt><dd>2<\/dd>/);
  assert.doesNotMatch(runDetail(traveling,recapOptions),/<h2[^>]*>Picked Against<\/h2>/);
  expectVirtue(traveling,'Discover',seen('Discover'),picked('Discover')+1,0);
  delete traveling.detail.mapVirtuesSeen;
  expectVirtue(traveling,'Discover',seen('Discover'),picked('Discover')+1);
  expectVirtue(traveling,'Improve',seen('Improve'),picked('Improve'));
  const play={id:'strike',key:run.nextKey++};
  run.combat.heroes[0].hand.push(play);
  assert.equal(playability(run,0,play),'');
  const target=combatTargets(run,0,describeCard(play),play.id)[0];
  act('play',{key:play.key,target},6000);
  assert.equal(data().fights[0].cards.find(card=>card.id==='strike').played,1);
  assert.equal(data().fights[0].cards.find(card=>card.id==='strike').damage,1);
  assert.equal(data().fights[0].damageDealt,1);
  assert.equal(data().fights[0].biggestHit.amount,1);
  const actor=run.combat.heroes[0];
  actor.infiniteEnergy=true;
  actor.tokens.strength=1;
  const impale={id:'RV18',key:run.nextKey++};
  actor.hand=[impale];
  act('play',{key:impale.key,target},6200);
  assert.equal(data().fights[0].tokensConsumed.strength,1);
  assert.equal(data().fights[0].tokensApplied.bleed,1);
  run.combat.enemies.forEach((foe,index)=>{foe.intentions=index===0?[0]:[];});
  act('end',{},9500);
  while (run.combat?.prompt) {
    const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
    act('choose-effect',{option:Math.max(0,skip)},9500);
  }
  assert.ok(data().fights[0].sources.some(source=>source.type==='enemy'&&source.damage>0));
  assert.equal(data().fights[0].sources.reduce((sum,source)=>sum+source.damage,0),data().fights[0].party[0].damage);
  act('debug',{action:'win'},15000);
  assert.equal(data().fights[0].result,'won');
  assert.equal(data().fights[0].durationMs,11000);
  assert.equal(data().assisted,true);
  act('campfire',{},15500);
  assert.deepEqual(data().campfires[0].after,[10]);
  assert.equal(data().campfires[0].encounter,node.encounter);
  const summary=summarizeRun(run,'offline','defeat');
  assert.equal(validOfflineRecap(summary),true);
  assert.equal(summary.detail.build,'1.51');
  assert.equal(summary.detail.fights[0].alternatives.length,2);
  assert.deepEqual(phaseTimeRows(summary.detail.phaseTimes),[
    [1,{rewards:2500,map:1500,combat:11000}],[2,{rewards:500}]
  ]);
  assert.deepEqual(summary.detail.virtues,data().virtues);
  const recap=runDetail(summary,{button:label=>label,escape:String,preview:art=>art.name});
  assert.match(recap,/Biggest Single-Hit/);
  assert.match(recap,/Damage dealt/);
  assert.match(recap,/Applied to enemies/);
  assert.match(recap,/<h2[^>]*>Virtues<\/h2>/);
  assert.ok(recap.indexOf('>Game Time</h2>')>recap.indexOf('>Campfire</h2>'));
  assert.doesNotMatch(recap,/recap-hero-charts/);
});

test('personal damage includes independently credited Poison and Bleed and older fights retain known damage',()=>{
  let run=dispatch(createRun([{id:'shifter',mentor:'pathfinder',rank:0},{id:'tidecaller',mentor:'adept',rank:2}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true,elapsedMs:0});
  const target=run.combat.enemies[0].id;
  run.combat.enemies[0].tokens={};
  for (const [hero,id] of [[0,'CW13'],[1,'TCa2']]) {
    const actor=run.combat.heroes[hero];
    actor.infiniteEnergy=true;
    actor.tokens={};
    const key=run.nextKey++;
    actor.hand.push({id,key});
    run=dispatch(run,{type:'play',hero,key,target,x:1},{elapsedMs:1000});
  }
  run.combat.enemies.forEach(foe=>{foe.intentions=[];});
  run=dispatch(run,{type:'end'},{elapsedMs:4000});
  run=dispatch(run,{type:'debug',hero:0,action:'win'},{allowDebug:true,elapsedMs:6000});
  const recap=summarizeRun(run,'offline','abandoned');
  const tracked=recap.detail.fights[0];
  assert.equal(tracked.damageDealt,5);
  assert.deepEqual(tracked.party.map(hero=>hero.damageDealt),[2,3]);
  assert.deepEqual(tracked.party.map(hero=>hero.damageByType),[
    {attack:0,true:0,token:2,attackToken:0,dotToken:2,ability:0},{attack:1,true:0,token:2,attackToken:0,dotToken:2,ability:0}
  ]);
  assert.deepEqual(tracked.party.map(hero=>hero.tokenDamage),[{poison:2},{bleed:2}]);
  assert.deepEqual(tracked.party.map(hero=>hero.tokenImpactByType),[{poison:{dotdealt:2}},{bleed:{dotdealt:2}}]);
  assert.equal(tracked.party[0].appliedTokenPeaks.poison,2);
  assert.equal(tracked.cards.find(card=>card.id==='CW13').damage,2);
  assert.equal(tracked.cards.find(card=>card.id==='CW13').dotDamage,2);
  assert.equal(tracked.cards.find(card=>card.id==='TCa2').damage,3);
  assert.equal(tracked.cards.find(card=>card.id==='TCa2').dotDamage,2);
  assert.equal(heroPerformance(recap,1).dps,.5);
  assert.match(runDetail(recap,{escape:String,preview:art=>art.name},1),/<h2[^>]*>Run Aspects<\/h2>/);
  assert.doesNotMatch(runDetail(recap,{escape:String,preview:art=>art.name},1),/Plague Wind/);
  // Older records only stored the attack portion on the card itself.
  delete tracked.party[1].damageDealt;
  delete tracked.cardImpactTracking;
  tracked.cards.find(card=>card.id==='TCa2').damage=1;
  delete tracked.cards.find(card=>card.id==='TCa2').dotDamage;
  assert.equal(heroPerformance(recap,1).damage,1);
  assert.match(runDetail(recap,{escape:String,preview:art=>art.name},1),/Older fights/);
});

test('cards receive the HP prevented by their own Weak, Block and Tough tokens',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'theheartofcorruption',location:'ZL01'},{allowDebug:true});
  const [heart]=run.combat.enemies;
  heart.tokens={keen:5};
  heart.intentions=[run.party[0].rank];
  const hero=run.combat.heroes[0];
  hero.tokens={};
  hero.infiniteEnergy=true;
  hero.hand=['TC02','RV06','defend'].map(id=>({id,key:run.nextKey++}));
  for (const entry of hero.hand.slice()) {
    const target=entry.id==='TC02'?heart.id:combatTargets(run,0,describeCard(entry),entry.id)[0];
    run=dispatch(run,{type:'play',hero:0,key:entry.key,target});
  }
  run=dispatch(run,{type:'end'});
  const recap=summarizeRun(run,'offline','defeat');
  const fight=recap.detail.fights[0];
  assert.equal(fight.party[0].damage,0);
  assert.deepEqual(fight.party[0].prevented,{weak:4,block:2,tough:1});
  assert.equal(fight.party[0].defenseProvided,7);
  assert.deepEqual(Object.fromEntries(fight.cards.filter(card=>card.hpSaved).map(card=>[card.id,card.hpSaved])),
    {TC02:4,RV06:2,defend:1});
  assert.equal(validOfflineRecap(recap),true);
  for (const seat of [null,0]) {
    const view=runDetail(recap,{escape:String,preview:art=>art.name},seat);
    const highlights=view.split('<h3>Defensive Highlights</h3>')[1].split('<h3>Control Highlights</h3>')[0];
    assert.match(highlights,/Top Defensive Card.*Damage mitigated<\/dt><dd>4<\/dd>/s);
    assert.match(highlights,/Top Defensive Token.*<strong>Weak<\/strong>.*Damage mitigated<\/dt><dd>4<\/dd>/s);
    assert.doesNotMatch(highlights,/Top Healing Card|No recorded source/);
    const defend=view.match(/<h3>Defend<\/h3>\s*<dl[^>]*>(.*?)<\/dl>/s)?.[1];
    assert.match(defend,/<dt>Damage blocked<\/dt><dd>1<\/dd>/);
    assert.doesNotMatch(defend,/<dt>Damage mitigated<\/dt>/);
  }
  const overall=statsView({runs:[recap],tab:'stats',filter:{sample:'all',abandoned:'include'},
    button:label=>label,escape:String,preview:art=>art.name});
  assert.match(overall,/1 of 1 fights have per-card token damage and HP saved recorded/);
});

test('attack bonuses split from attack damage, and healing reports uses and actual HP restored',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'pathfinder',rank:0}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true,elapsedMs:0});
  const target=run.combat.enemies[0].id;
  run.combat.enemies[0].tokens={vulnerable:1};
  run.combat.heroes[0].infiniteEnergy=true;
  run.combat.heroes[0].hp=6;
  run.party[0].hp=6;
  const play=(id,target)=>{
    const key=run.nextKey++;
    run.combat.heroes[0].hand.push({id,key});
    target??=combatTargets(run,0,describeCard({id}),id)[0];
    run=dispatch(run,{type:'play',hero:0,key,target},{elapsedMs:1000});
  };
  play('strike',target);
  for (let count=0;count<5;count++) play('mend');
  const hero=run.stats.detail.fights[0].party[0];
  assert.deepEqual(hero.damageByType,{attack:1,true:0,token:1,attackToken:1,dotToken:0,ability:0});
  assert.deepEqual(hero.tokenDamage,{vulnerable:1});
  assert.deepEqual(hero.actionTotals.Attack,{count:1,value:2,max:2});
  assert.deepEqual(hero.actionTotals.Heal,{count:5,value:4});
  assert.equal(hero.healingGiven,4);
  assert.equal(hero.overhealing,1);
  const recap=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(recap),true);
  assert.equal(recap.detail.fights[0].cards.find(card=>card.id==='mend').healed,4);
  for (const seat of [null,0]) {
    const markup=runDetail(recap,{escape:String,preview:art=>art.name},seat);
    assert.match(markup,/Ability damage<\/dt><dd>0<\/dd>/);
    assert.match(markup,/Top Healing Card<\/h4>.*<strong>Mend<\/strong>.*HP healed<\/dt><dd>4<\/dd>/s);
    const actions=markup.split('id="recap-actions"')[1].split('</section>')[0];
    const heal=actions.split('<h4>Heal</h4>')[1]?.split('</article>')[0];
    assert.match(heal,/<dt>Healing given<\/dt><dd>4<\/dd>.*<dt>Healing received<\/dt><dd>4<\/dd>.*<dt>Unused healing<\/dt><dd>1<\/dd>/s);
    assert.doesNotMatch(markup,/Hit checks<\/dt>|HP prevented by block|healing given, defense and critical checks|These figures overlap|independent multi-target highlights recorded|Offline time tracks|fights have token counts/);
  }
});

test('a multi-target hit records its total, target count, token bonus and Location damage',()=>{
  let run=dispatch(createRun([{id:'tidecaller',mentor:'adept',rank:2}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'ZL01'},{allowDebug:true});
  const [first,second]=run.combat.enemies;
  first.slot=0; second.slot=2;
  first.tokens={}; second.tokens={};
  const actor=run.combat.heroes[0];
  actor.infiniteEnergy=true;
  actor.tokens={power:1};
  actor.hand=['TC17','mend','strike','defend'].map(id=>({id,key:run.nextKey++}));
  run=dispatch(run,{type:'play',hero:0,key:actor.hand[0].key,target:first.id});
  const recap=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(recap),true);
  const fight=recap.detail.fights[0];
  assert.deepEqual(fight.actionTotals.Attack,{count:1,value:18,max:18});
  assert.deepEqual(fight.biggestHit,{amount:6,overkillDamage:0,source:{type:'cards',id:'TC17',seat:0},target:first.kind,
    totalDamage:18,totalOverkillDamage:0,enemiesHit:2,locationsHit:1});
  assert.deepEqual(fight.party[0].biggestHit,fight.biggestHit);
  assert.deepEqual(fight.biggestAreaHit,fight.biggestHit);
  assert.deepEqual(fight.party[0].biggestAreaHit,fight.biggestHit);
  assert.deepEqual(fight.damageByType,{attack:9,true:0,token:9,attackToken:9,dotToken:0,ability:0});
  assert.equal(fight.party[0].tokenImpactByType.power.attackdealt,9);
  const maelstrom=fight.cards.find(card=>card.id==='TC17');
  assert.deepEqual(maelstrom.tokensSpentByType,{power:1});
  assert.equal(maelstrom.tokensConsumedByType,undefined);
  assert.deepEqual(fight.locationStats,{damageTaken:6,damageMitigated:0,defeated:0,tokensCreated:0,bySeat:{0:{damageTaken:6,defeated:0}}});
  assert.deepEqual(fight.enemyInstances,{
    [first.id]:{kind:first.kind,hpLost:6,bySeat:{0:6}},
    [second.id]:{kind:second.kind,hpLost:6,bySeat:{0:6}}
  });
  for (const seat of [null,0]) {
    const markup=runDetail(recap,{button:label=>label,escape:String,preview:art=>art.name},seat);
    assert.match(markup,/<dt>AOE damage<\/dt><dd>18<\/dd>/);
    assert.match(markup,/<dt>Enemies hit<\/dt><dd>2<\/dd>.*<dt>Locations hit<\/dt><dd>1<\/dd>/s);
    assert.match(markup,/Damage per round/);
    assert.match(markup,/<dt>Attack token damage dealt<\/dt><dd>9<\/dd>/);
    assert.match(markup,/<dt>Token interactions<\/dt><dd>1<\/dd>/);
    assert.match(markup,/<dt>Greatest single Attack<\/dt><dd>18<\/dd>/);
    assert.match(markup,/<h2[^>]*>Locations<\/h2>/);
    assert.doesNotMatch(markup,/<h[24]>Enemy HP lost/);
  }
  delete fight.enemyInstances;
  assert.equal(validOfflineRecap(recap),true);
});

test('Biggest Hit ranks by full damage and reports overkill for both the target and the volley',()=>{
  let run=dispatch(createRun([{id:'lightbringer',mentor:'adept',rank:2}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'ZL01'},{allowDebug:true});
  const [first,second]=run.combat.enemies;
  first.slot=0; first.hp=2; first.tokens={blind:1};
  second.slot=2; second.tokens={};
  const play=(id,keen=0)=>{
    const key=run.nextKey++;
    const actor=run.combat.heroes[0];
    actor.infiniteEnergy=true;
    actor.tokens={keen};
    actor.hand=[{id,key}];
    const target=id==='strike'?second.id:combatTargets(run,0,describeCard({id}),id)[0];
    run=dispatch(run,{type:'play',hero:0,key,target});
  };
  play('strike',4);
  assert.equal(run.stats.detail.fights[0].biggestHit.amount,5);
  play('LB19');
  const recap=summarizeRun(run,'offline','abandoned');
  const fight=recap.detail.fights[0];
  assert.equal(validOfflineRecap(recap),true);
  assert.equal(fight.biggestHit.amount,6);
  assert.equal(fight.biggestHit.overkillDamage,4);
  assert.equal(fight.biggestHit.totalDamage,12);
  assert.equal(fight.biggestHit.totalOverkillDamage,4);
  assert.equal(fight.damageDealt,13);
  assert.deepEqual(fight.party[0].biggestHit,fight.biggestHit);
  const options={button:label=>label,escape:String,preview:art=>art.name};
  for (const seat of [null,0]) {
    const markup=runDetail(recap,options,seat);
    const highlights=markup.split('<h3>Offensive Highlights</h3>')[1].split('<h3>Defensive Highlights</h3>')[0];
    assert.match(highlights,/Biggest Single-Hit.*<dt>Hit damage<\/dt><dd>6<\/dd>.*<dt>Overkill damage<\/dt><dd>4<\/dd>/s);
    assert.match(highlights,/<dt>Total attack damage<\/dt><dd>12<\/dd>.*<dt>Total attack overkill<\/dt><dd>4<\/dd>/s);
    assert.match(highlights,/<h4>Top Damage Card<\/h4>/);
    assert.doesNotMatch(markup.split('id="recap-actions"')[1].split('</section>')[0],/Biggest single hit/);
  }
  const legacy=structuredClone(recap);
  delete legacy.detail.fights[0].biggestHit.overkillDamage;
  delete legacy.detail.fights[0].biggestHit.totalOverkillDamage;
  const single=runDetail(legacy,options).split('<h4>Biggest Single-Hit</h4>')[1].split('</article>')[0];
  assert.doesNotMatch(single,/<dt>Overkill damage/);
  legacy.detail.fights[0].biggestHit.totalOverkillDamage='unknown';
  assert.equal(validOfflineRecap(legacy),false);
});

test('card usage includes RED draws while action counts exclude RED and Cleanup',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0},{id:'shifter',mentor:'pathfinder',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const action=(type,values={})=>{run=dispatch(run,{type,...values},{elapsedMs:500});};
  const current=()=>run.stats.detail.fights[0];
  const used=(seat,id)=>current().cards.find(row=>row.seat===seat&&row.id===id);
  const before=run.combat.heroes.map(actor=>actor.hand.map(({id})=>id));
  for (const [seat,hand] of before.entries()) for (const id of new Set(hand)) {
    assert.equal(used(seat,id).drawn,hand.filter(card=>card===id).length);
    assert.equal(used(seat,id).drawnOutsideRed,undefined);
  }
  assert.equal(current().actionTotals.Draw,undefined);
  const actor=run.combat.heroes[0];
  const key=run.nextKey++;
  actor.infiniteEnergy=true;
  actor.hand.push({id:'defend',key});
  action('play',{hero:0,key,target:combatTargets(run,0,describeCard({id:'defend'}),'defend')[0]});
  assert.equal(used(0,'defend').played,1);
  assert.deepEqual(used(0,'defend').playsByRank,{front:1});
  assert.deepEqual(used(0,'defend').tokensCreated,{tough:1});
  assert.equal(current().energyOutsideRed,0);
  assert.ok(current().cards.every(row=>row.drawnOutsideRed===undefined));
  const curseKey=run.nextKey++;
  run.combat.heroes[0].hand.push({id:'curse',key:curseKey});
  action('play',{hero:0,key:curseKey,target:null});
  assert.ok(run.combat.heroes[0].loss.some(card=>card.key===curseKey));
  assert.equal(used(0,'curse').played,1);
  assert.equal(used(0,'curse').cardsLost,undefined);
  assert.equal(used(0,'curse').removedUnplayed,undefined);
  assert.equal(current().actionTotals['Lose Ability'],undefined);
  const cleanupCard={id:'strike',key:run.nextKey++,forceLoss:true};
  run.combat.heroes[0].played.push(cleanupCard);
  run.combat.enemies.forEach(foe=>{foe.intentions=[];});
  action('end');
  while (run.combat.prompt) {
    const skip=run.combat.prompt.choices.findIndex(([label])=>label==='Skip');
    action('choose-effect',{option:Math.max(skip,0)});
  }
  for (const [seat,hand] of before.entries()) for (const id of new Set(hand)) {
    assert.equal(used(seat,id).removedUnplayed,hand.filter(card=>card===id).length);
  }
  assert.ok(run.combat.heroes[0].loss.some(card=>card.key===cleanupCard.key));
  assert.equal(current().actionTotals['Cleanup Discard'],undefined);
  assert.equal(current().actionTotals['Cleanup Loss'],undefined);
  const summary=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(summary),true);
  const options={button:label=>label,escape:String,preview:art=>art.name};
  for (const seat of [null,0,1]) {
    const markup=runDetail(summary,options,seat);
    assert.match(markup,/Ability Cards/);
    const titles=[...markup.matchAll(/<h2(?: [^>]*)?>([^<]+)<\/h2>/g)].map(([,title])=>title);
    const cardsIndex=titles.indexOf('Ability Cards');
    assert.deepEqual(titles.slice(cardsIndex,cardsIndex+8),['Ability Cards','Card Types','Energy','Tokens','Actions','Virtues','Enemies','Locations']);
    assert.ok(!titles.includes('Exhausts'));
    assert.match(markup,/<dt>Unplayed<\/dt>/);
    const usage=markup.split('id="recap-cards"')[1].split('id="recap-card-types"')[0];
    const draws=current().cards.filter(row=>seat===null||row.seat===seat)
      .reduce((count,row)=>count+(row.drawn??0),0);
    assert.ok(draws>0);
    assert.match(usage,new RegExp(`<dt>Cards drawn</dt><dd>${draws}</dd>`));
    assert.match(usage,/<dt>Drawn<\/dt><dd>[1-9]/);
    assert.equal(current().actionTotals.Draw,undefined);
    assert.doesNotMatch(usage.split('stats-gallery-card-usage')[1]??'',/<dd>0<\/dd>/);
    assert.equal([...markup.matchAll(/<h3>Control<\/h3>/g)].length,2);
  }
  delete summary.detail.fights[0].abilityUsageTracking;
  delete summary.detail.fights[0].energyOutsideRed;
  assert.match(runDetail(summary,options),/<dt><i [^>]*><\/i>Cards drawn<\/dt><dd>—<\/dd>/);
  assert.match(runDetail(summary,options),/<dt><i [^>]*><\/i>Energy refreshed or played<\/dt><dd>—<\/dd>/);
});


test('Card Types shows drawn, combat effects and efficiency based on Energy spent on that type',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0},{id:'shifter',mentor:'pathfinder',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const fight=run.stats.detail.fights[0];
  assert.equal(fight.basicEnergyUses.filter(row=>row.seat===0).reduce((sum,row)=>sum+(row.drawn??0),0),2);
  assert.equal(fight.actionTotals['Play Energy'],undefined);
  run.combat.round=2;
  fight.cards=[
    {id:'strike',seat:0,drawn:3,drawnOutsideRed:1,played:2,energy:4,damage:9,hpSaved:3,healed:2,
      cardsDrawn:10,cardsDrawnOutsideRed:2,energyRefreshed:9,energyRefreshedOutsideRed:1,
      enemiesPushed:1,energyPlayedOutsideRed:2,cardsLost:1,tokensCreated:{keen:2,mark:1,tough:1,ward:2,move:2,power:3}},
    {id:'strike',seat:1,drawn:2,played:1,energy:2,damage:3},
    {id:'defend',seat:0,drawn:1,played:1,damage:1,tokensCreated:{block:1}},
    {id:'curse',seat:0,drawn:1,played:1,cardsLost:1}
  ];
  fight.actionTotals['Lose Ability']={count:2,value:2};
  const recap=summarizeRun(run,'offline','victory');
  const options={button:String,escape:String,preview:art=>art.name};
  assert.equal(validOfflineRecap(recap),true);
  const section=seat=>runDetail(recap,options,seat).split('id="recap-card-types"')[1].split('</section>')[0];
  const aggressive=seat=>section(seat).split('<h4>Aggressive</h4>')[1].split('</article>')[0];
  const personal=aggressive(0);
  for (const [label,value] of [
    ['Drawn','3'],['Offensive tokens generated','3'],['Defensive tokens generated','3'],['Tokens generated','11'],
    ['Offense (per energy)','2.25'],['Defense (per energy)','1.25'],['Control','9'],['Control (per energy)','2.25'],
    ['Offense (per round)','4.5'],['Defense (per round)','2.5'],['Control (per round)','4.5']
  ]) assert.ok(personal.includes(`<dt>${label}</dt><dd>${value}</dd>`),label);
  assert.match(aggressive(null),/<dt>Drawn<\/dt><dd>5<\/dd>/);
  assert.match(aggressive(null),/<dt>Offense \(per energy\)<\/dt><dd>2<\/dd>/);
  const tactical=section(0).split('<h4>Tactical</h4>')[1].split('</article>')[0];
  assert.doesNotMatch(tactical,/per energy|<dd>0<\/dd>/);
  const curse=section(null).split('<h4>Curse</h4>')[1].split('</article>')[0];
  assert.match(curse,/<dt>Played<\/dt><dd>1<\/dd>/);
  assert.doesNotMatch(curse,/Control/);
  assert.match(runDetail(recap,options),/<dt><i [^>]*><\/i>Cards Lost<\/dt><dd>1<\/dd>/);
});

test('Ability Cards distinguish effects that draw and discard cards from RED and automatic plays',()=>{
  let run=dispatch(createRun([{id:'tidecaller',mentor:'adept',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const action=(type,values={})=>{run=dispatch(run,{type,...values});};
  const current=()=>run.stats.detail.fights[0];
  const used=id=>current().cards.find(row=>row.id===id);
  const actor=()=>run.combat.heroes[0];
  const insert=(id,zone='hand')=>{
    const key=run.nextKey++;
    actor()[zone].push({id,key});
    return key;
  };
  const choose=predicate=>{
    const prompt=run.combat.prompt;
    const option=prompt?.choices.findIndex(predicate);
    assert.ok(option>=0,JSON.stringify(prompt?.choices));
    action('choose-effect',{option});
  };

  actor().hand=[];
  const play=insert('TC07');
  insert('TC06');
  insert('strike');
  insert('dash','draw');
  actor().floating=10;
  actor().energy[0].ready=false;
  action('play',{hero:0,key:play,target:null});
  assert.equal(run.combat.prompt?.label,'Choose Energy to refresh');
  choose(([,step])=>step?.[0]==='ready'&&step[1]===0);
  assert.equal(run.combat.prompt,null);

  assert.equal(used('TC07').energyRefreshed,1);
  assert.equal(used('TC07').cardsDiscarded,1);
  assert.equal(used('TC06').played,1);
  assert.equal(used('TC06').removedUnplayed,undefined);
  assert.equal(used('TC06').cardsDrawn,1);
  assert.deepEqual(used('TC06').tokensCreated,{power:1});
  assert.equal(used('strike').removedUnplayed,1);
  assert.equal(used('dash').drawnOutsideRed,1);
  assert.equal(current().energyOutsideRed,1);
  const dash=actor().hand.find(card=>card.id==='dash');
  action('play',{hero:0,key:dash.key,target:null});
  choose(([label])=>label.toLowerCase().includes('focus'));
  assert.deepEqual(used('dash').tokensCreated,{move:1,focus:1});
  assert.equal(used('dash').pushRanks,undefined);

  const options={button:label=>label,escape:String,preview:art=>art.name};
  const recap=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(recap),true);
  const markup=runDetail(recap,options);
  assert.match(markup,/<h3>Dash<\/h3>[\s\S]*?<dt>Tokens created<\/dt><dd>2<\/dd>/);
  assert.match(markup,/<dt><i [^>]*><\/i>Cards drawn<\/dt><dd>1<\/dd>/);
  assert.match(markup,/<dt><i [^>]*><\/i>Energy refreshed or played<\/dt><dd>1<\/dd>/);
});


test('Ability Cards record consumed Mark by type and combine it with legacy totals',()=>{
  let run=dispatch(createRun([{id:'pathfinder',mentor:'adept',rank:1}],17),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'ZL01'},{allowDebug:true});
  const target=run.combat.enemies[0];
  target.tokens.mark=1;
  const actor=run.combat.heroes[0];
  actor.floating=5;
  const key=run.nextKey++;
  actor.hand.push({id:'PF19',key});
  run=dispatch(run,{type:'play',hero:0,key,target:target.id});

  const recap=summarizeRun(run,'offline','abandoned');
  const card=recap.detail.fights[0].cards.find(row=>row.id==='PF19');
  assert.deepEqual(card.tokensConsumedByType,{mark:1});
  assert.equal(card.tokensSpentByType,undefined);
  card.tokensConsumed=2;
  card.tokensSpent=1;
  card.tokensSpentByType={focus:2,mana:1};
  card.breakpointsMet=3;
  assert.equal(validOfflineRecap(recap),true);
  const markup=runDetail(recap,{button:label=>label,escape:String,preview:art=>art.name});
  const gallery=markup.split('stats-gallery-card-usage')[1].split('</section>')[0];
  const heavyBolt=gallery.split('<h3>Heavy Bolt</h3>')[1].split('</article>')[0];
  assert.match(heavyBolt,/<dt>Token interactions<\/dt><dd>10<\/dd>/);
  assert.doesNotMatch(heavyBolt,/<dt>(Breakpoints met|Tokens spent|Tokens consumed|Mark|Focus|Mana)<\/dt>/);

  card.tokensConsumedByType.mark=-1;
  assert.equal(validOfflineRecap(recap),false);
});

test('Energy recap credits generated Energy and Relic effects by card and hero',()=>{
  let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0},{id:'pathfinder',mentor:'crow',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const action=(type,values={})=>{run=dispatch(run,{type,...values});};
  const actor=()=>run.combat.heroes[0];
  const heroic=actor().energy.find(source=>source.type==='heroic');
  const basic=actor().energy.find(source=>source.id==='basic');
  const relic=id=>({id,type:'relic',ready:true,key:run.nextKey++});
  actor().energy=[heroic,basic,relic('R005'),relic('R009'),relic('R012')];

  action('activate',{hero:0,index:1});
  action('activate',{hero:0,index:2});
  action('choose-effect',{option:1});
  action('activate',{hero:0,index:3});
  action('choose-effect',{option:0});
  action('activate',{hero:0,index:4});
  actor().floating=0;
  const strike={id:'strike',key:run.nextKey++};
  actor().hand.push(strike);
  action('play',{hero:0,key:strike.key,target:run.combat.enemies[0].id});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  actor().hand=[];
  action('end');
  assert.equal(run.combat.round,2);

  const recap=summarizeRun(run,'offline','defeat');
  const fight=recap.detail.fights[0];
  const find=(key,id)=>fight[key].find(row=>row.id===id&&row.seat===0);
  assert.equal(find('basicEnergyUses','basic').energyGenerated,1);
  assert.equal(find('heroicUses','reaver').energyGenerated,1);
  assert.equal(find('relics','R005').energyGenerated,undefined);
  assert.deepEqual(find('relics','R005').tokensCreated,{tough:1});
  assert.equal(find('relics','R009').energyGenerated,1);
  assert.equal(find('relics','R012').energyGenerated,1);
  assert.equal(find('relics','R012').refreshed,undefined);
  assert.equal(find('relics','R012').cardsDrawn,1);
  assert.equal(find('relics','R012').cardsDrawnOutsideRed,1);
  find('relics','R012').kills=2;
  assert.equal(validOfflineRecap(recap),true);

  const options={button:label=>label,escape:String,preview:art=>art.name};
  const energySection=seat=>runDetail(recap,options,seat).split('id="recap-energy"')[1].split('</section>')[0];
  for (const seat of [null,0]) {
    const section=energySection(seat);
    assert.doesNotMatch(section,/Total Energy generated|Energy from Energy cards|Energy from Ability Cards|Put in play/);
    assert.match(section,/<h3>Basic Energy<\/h3>/);
    assert.match(section,/<h3>Reaver Heroic Energy<\/h3>/);
    const gallery=section.split('stats-gallery-card-usage')[1];
    assert.doesNotMatch(gallery,/<dt>(Played|Energy generated|Energy per round|Energy per combat)<\/dt>/);
    assert.match(gallery,/<dt>Times activated<\/dt><dd>1<\/dd>/);
    assert.match(gallery,/<dt>Tokens created<\/dt><dd>1<\/dd>/);
    assert.deepEqual(gallery.match(/<dt>Enemies defeated<\/dt><dd>\d+<\/dd>/g),['<dt>Enemies defeated</dt><dd>2</dd>']);
    assert.match(section,/<dt>Cards drawn<\/dt><dd>1<\/dd>/);
  }
  assert.doesNotMatch(energySection(1),/Reaver Heroic Energy/);
  const overall=statsView({...options,runs:[recap],filter:{sample:'all',abandoned:'include'}});
  assert.doesNotMatch(overall,/id="recap-relics"/);
  const energy=overall.split('id="recap-energy"')[1];
  assert.match(energy,/<h3>Heroics<\/h3>.*<h3>Relics<\/h3>.*<h3>Basics<\/h3>/s);
  const relics=energy.split('<h3>Relics</h3>')[1].split('</section>')[0];
  assert.match(relics,/<dt>Times activated<\/dt><dd>1<\/dd>/);
  assert.deepEqual(relics.match(/<dt>Enemies defeated<\/dt><dd>\d+<\/dd>/g),['<dt>Enemies defeated</dt><dd>2</dd>']);
  assert.match(relics,/<dt>Win rate<\/dt><dd>0% \(0\/1\)<\/dd>/);
  assert.doesNotMatch(relics,/Runs owned|Runs used|Win rate owned|Win rate used/);
  assert.ok(fight.heroicUses.some(row=>row.readyAtCleanup>0));
  delete fight.energyTracking;
  delete fight.basicEnergyUses;
  for (const row of [...fight.relics,...fight.heroicUses]) delete row.energyGenerated;
  assert.match(energySection(null),/<dt>Times activated<\/dt><dd>1<\/dd>/);
});

test('Energy cards compete for Top Healing Card in the recap and overall Stats',()=>{
  let run=dispatch(createRun([{id:'lightbringer',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  run.party[0].hp=5;
  const actor=run.combat.heroes[0];
  actor.floating=1;
  const mend={id:'mend',key:run.nextKey++};
  actor.hand.push(mend);
  for (let i=0;i<2;i++) actor.energy.push({id:'R008',type:'relic',ready:false,key:run.nextKey++});
  actor.energy.push({id:'R004',type:'relic',ready:false,key:run.nextKey++});
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  run=dispatch(run,{type:'play',hero:0,key:mend.key,target:null});
  run=dispatch(run,{type:'end'});

  const recap=summarizeRun(run,'offline','victory');
  const fight=recap.detail.fights[0];
  assert.equal(fight.relics.find(row=>row.id==='R008').healed,2);
  assert.equal(fight.relics.find(row=>row.id==='R008').refreshed,undefined);
  assert.deepEqual(fight.relics.find(row=>row.id==='R004').tokensCreated,{ward:1});
  assert.equal(fight.heroicUses.find(row=>row.id==='lightbringer').healed,1);
  assert.equal(fight.cards.find(row=>row.id==='mend').healed,1);
  assert.equal(fight.actionTotals.Heal.value,4);
  assert.equal(validOfflineRecap(recap),true);

  const options={button:label=>label,escape:String,runDeviceMark:()=>'',preview:art=>art.name};
  for (const markup of [runDetail(recap,options),runDetail(recap,options,0),
    statsView({...options,runs:[recap],filter:{sample:'all'}})]) {
    const award=markup.split('<h4>Top Healing Card</h4>')[1]?.split('</article>')[0];
    assert.match(award,/<strong>Nature's Blessing<\/strong>.*<dt>HP healed<\/dt><dd>2<\/dd>/s);
    if (markup.includes('id="recap-aspects"')) {
      assert.ok(markup.indexOf('id="recap-highlights"')<markup.indexOf('id="recap-aspects"'));
    }
  }
});

test('unused Energy counts remaining floating and ready Energy once per hero at cleanup',()=>{
  let run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0},{id:'pathfinder',mentor:'shifter',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const action=(type,values={})=>{run=dispatch(run,{type,...values});};
  const setup=(seat,floating,ready)=>{
    const actor=run.combat.heroes[seat];
    actor.floating=floating;
    actor.energy.forEach((source,index)=>{source.ready=index<ready;});
    run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  };
  setup(0,2,2);
  setup(1,1,1);
  const key=run.nextKey++;
  run.combat.heroes[0].hand.push({id:'defend',key});
  action('play',{hero:0,key,target:null});
  action('end');
  assert.equal(run.combat.round,2);
  assert.deepEqual(run.stats.detail.fights[0].party.map(hero=>[hero.unusedEnergy,hero.energyCleanupRounds]),[[3,1],[2,1]]);
  setup(0,0,0);
  setup(1,0,0);
  action('end');
  assert.equal(run.combat.round,3);
  assert.deepEqual(run.stats.detail.fights[0].party.map(hero=>[hero.unusedEnergy,hero.energyCleanupRounds]),[[3,2],[2,2]]);

  const recap=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(recap),true);
  const options={button:label=>label,escape:String,preview:art=>art.name};
  const energy=seat=>runDetail(recap,options,seat).split('id="recap-energy"')[1].split('</section>')[0];
  const summary=energy(null);
  assert.match(summary,/<dt>Total Energy<\/dt><dd>6<\/dd>/);
  assert.match(summary,/<dt>Energy per round<\/dt><dd>2<\/dd>/);
  assert.match(summary,/<dt>Energy per combat<\/dt><dd>6<\/dd>/);
  assert.match(summary,/<dt>Energy spent<\/dt><dd>1<\/dd>/);
  assert.match(summary,/<dt>Energy spent per round<\/dt><dd>0.33<\/dd>/);
  assert.match(summary,/<dt>Energy spent per combat<\/dt><dd>1<\/dd>/);
  assert.match(summary,/<dt>Unused Energy<\/dt><dd>5<\/dd>/);
  assert.match(summary,/<dt>Unused Energy per round<\/dt><dd>2.5<\/dd>/);
  assert.match(summary,/<dt>Unused Energy per combat<\/dt><dd>5<\/dd>/);
  assert.match(energy(1),/<dt>Energy spent<\/dt><dd>0<\/dd>/);
  assert.match(energy(1),/<dt>Unused Energy<\/dt><dd>2<\/dd>/);
  assert.match(energy(1),/<dt>Total Energy<\/dt><dd>2<\/dd>/);
  delete recap.detail.fights[0].party[0].unusedEnergy;
  assert.match(energy(null),/<dt>Total Energy<\/dt><dd>—<\/dd>/);
  assert.match(energy(1),/<dt>Total Energy<\/dt><dd>2<\/dd>/);
  for (const member of recap.detail.fights[0].party) {
    delete member.unusedEnergy;
    delete member.energyCleanupRounds;
  }
  assert.match(energy(null),/<dt>Unused Energy<\/dt><dd>—<\/dd>/);
});

test('Actions uses the token layout and hides curse gains and zero values',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','abandoned');
  const fight=recap.detail.fights[0];
  fight.actionTotals={
    Attack:{count:2,value:12,max:8}, Heal:{count:1,value:3}, Push:{count:1,value:2},
    Draw:{count:3,value:14,outsideRedCount:1,outsideRedValue:4},
    Discard:{count:2,value:8,outsideRedCount:1,outsideRedValue:2}, 'Cleanup Discard':{count:1,value:3},
    'Lose Ability':{count:1,value:2}, 'Lose Energy':{count:1,value:1}, 'Cleanup Loss':{count:1,value:1},
    'Refresh Energy':{count:3,value:10,outsideRedCount:1,outsideRedValue:4},
    'Refresh Ability':{count:3,value:4,outsideRedCount:1,outsideRedValue:2},
    'Downgrade Heroic Energy':{count:1,value:1}, 'Receive Curse':{count:3,value:4},
    'Deal True Damage':{count:1,value:9}, Move:{count:2,value:2}
  };
  fight.party[0].actionTotals=structuredClone(fight.actionTotals);
  fight.cards[0].drawnOutsideRed=4;
  const options={button:label=>label,escape:String,preview:art=>art.name};
  const actionMarkup=seat=>runDetail(recap,options,seat).split('id="recap-actions"')[1].split('</section>')[0];
  for (const seat of [null,0]) {
    const actions=actionMarkup(seat);
    assert.match(actions,/<dt>Total actions performed<\/dt><dd>11<\/dd>/);
    assert.match(actions,/stats-gallery-action/);
    assert.deepEqual([...actions.matchAll(/<h4>(.*?)<\/h4>/g)].map(([,name])=>name),
      ['Attack','Heal','Push','Draw','Discard','Loss','Refresh','Downgrade']);
    assert.match(actions,/<dt>Greatest single Attack<\/dt><dd>8<\/dd>/);
    assert.match(actions,/<dt>Cards drawn<\/dt><dd>4<\/dd>/);
    assert.match(actions,/<dt>Cards discarded<\/dt><dd>2<\/dd>/);
    assert.match(actions,/<dt>Cards lost<\/dt><dd>3<\/dd>/);
    assert.match(actions,/<dt>Cards refreshed<\/dt><dd>6<\/dd>/);
    assert.match(actions,/<dt>Energy cards refreshed<\/dt><dd>4<\/dd>/);
    assert.match(actions,/<dt>Other cards refreshed<\/dt><dd>2<\/dd>/);
    assert.doesNotMatch(actions,/Gain Curse|Curses gained/);
    assert.doesNotMatch(actions,/Overkill damage|Cards played|Hits landed|Deal True Damage|>Move</);
  }
  delete fight.actionTotals['Lose Energy'];
  delete fight.actionTotals['Downgrade Heroic Energy'];
  fight.actionTotals['Refresh Ability'].outsideRedCount=0;
  fight.actionTotals['Refresh Ability'].outsideRedValue=0;
  fight.party[0].actionTotals=structuredClone(fight.actionTotals);
  for (const seat of [null,0]) {
    const actions=actionMarkup(seat);
    assert.doesNotMatch(actions,/<dd>0<\/dd>|Energy cards lost|Other cards refreshed|<h4>Downgrade<\/h4>/);
    assert.match(actions,/<dt>Ability cards lost<\/dt><dd>2<\/dd>/);
    assert.match(actions,/<dt>Energy cards refreshed<\/dt><dd>4<\/dd>/);
  }
});

test('Control counts older ability losses and excludes cleanup and unclassified Energy losses',()=>{
  const run=dispatch(createRun([{id:'tidecaller',mentor:'adept',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  delete fight.cardsLostInRed;
  delete fight.actionPhaseTracking;
  recap.detail.fights=[
    {rounds:6,losses:{}},
    {rounds:7,losses:{'Lose Ability':{count:2,value:2}}},
    {rounds:4,losses:{'Lose Ability':{count:3,value:3},'Cleanup Loss':{count:1,value:1},'Lose Energy':{count:1,value:1}}}
  ].map(({rounds,losses})=>({...fight,rounds,actionTotals:losses,party:[{...fight.party[0],actionTotals:losses}]}));
  for (const seat of [null,0]) {
    const summary=runDetail(recap,{escape:String,preview:()=>''},seat).split('>Combats</h2>')[0];
    assert.match(summary,/Cards Lost<\/dt><dd>5<\/dd>/);
    assert.match(summary,/Cards lost per round<\/dt><dd>0.29<\/dd>/);
  }
});

test('solo recaps keep Highlights without party awards',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','victory');
  const [fight]=recap.detail.fights;
  Object.assign(fight.party[0],{damageDealt:10,damage:3,defenseProvided:2,control:{cardsDrawnOutsideRed:1}});
  fight.cards.push({id:'strike',seat:0,played:1,damage:10,pushRanks:1,enemiesPushed:1,hpSaved:2});
  const markup=runDetail(recap,{button:String,escape:String,preview:art=>art.name});
  assert.doesNotMatch(markup,/Damage Leader|The Tank|CC King|recap-featured-awards|stats-card-owners/);
  assert.match(markup,/<h4>Top Damage Card<\/h4>/);
  assert.doesNotMatch(markup,/<h4>Most Damage Taken<\/h4>/);
  assert.match(markup,/<h4>Battlefield Control<\/h4>/);
});

test('the recap ranks highlights, groups card categories, and summarizes Campfire healing',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0},{id:'reaver',mentor:'lightbringer',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','abandoned');
  const fight=recap.detail.fights[0];
  Object.assign(fight.party[0],{damageDealt:20,damage:12,defenseProvided:1,healingGiven:1,control:{cardsDrawnOutsideRed:3,enemiesPushed:1}});
  Object.assign(fight.party[1],{damageDealt:2,damage:4,defenseProvided:5,healingGiven:2,control:{cardsDrawnOutsideRed:1,enemiesPushed:5}});
  fight.party[1].heroTokenGains={move:3};
  fight.party[1].tokensSpent={move:1};
  fight.rounds=2;
  fight.party[1].actionTotals['Lose Ability']={count:1,value:3};
  fight.actionTotals['Lose Ability']={count:1,value:3};
  fight.actionTotals['Cleanup Loss']={count:1,value:1};
  fight.actionTotals['Play Energy']={count:1,value:4};
  fight.cards.push({id:'TC08',seat:1,played:2,enemiesPushed:5,pushRanks:6,hpSaved:5},
    {id:'RV07',seat:0,cardsDrawn:3,cardsDrawnOutsideRed:3},{id:'curse',seat:0,drawnOutsideRed:1},
    {id:'ADa1',seat:0,drawnOutsideRed:1},{id:'mend',seat:1,healed:2},
    {id:'strike',seat:0,played:1,replayed:1,damage:20,damageByType:{attack:12,attackToken:8},energy:1});
  fight.relics.push({id:'R012',seat:0,cardsDrawn:9});
  fight.heroicUses=[{id:'lightbringer',seat:1,healed:4,overhealing:0}];
  fight.biggestHit={amount:20,totalDamage:20,enemiesHit:1,overkillDamage:0,target:'BG04',source:{type:'cards',id:'strike',seat:0}};
  fight.tokenDamage={strength:{dealt:8},block:{preventedForHeroes:5}};
  fight.heroTokenImpact={strength:{attackdealt:8},block:{prevented:5}};
  fight.actionTotals['Receive Curse']={value:2,count:1};
  recap.detail.campfires.push({depth:0,encounter:'thetwins',before:[3,10],after:[10,10]});
  recap.detail.drafts.push({status:'claimed',pairs:[[{id:'TC08',seat:1,virtue:'Add'}]],adds:[]});
  recap.detail.virtues.push({name:'Discover',seat:1,after:{type:'energy',id:'R012'}});
  const options={button:label=>label,escape:String,preview:art=>art.name,
    artImage:(art,css)=>`<img src="${art.image}" class="${css}">`};
  const view=runDetail(recap,options);
  const award=title=>view.split('<h4>'+title+'</h4>')[1].split('</article>')[0];
  assert.match(award('Damage Leader'),/<strong>Adept<\/strong>.*<dt>Damage Dealt<\/dt><dd>20<\/dd>/s);
  assert.match(award('Top Damage Card'),/<strong>Strike<\/strong>.*<dt>Damage dealt<\/dt><dd>20<\/dd>.*<dt>Attack damage<\/dt><dd>12<\/dd>.*<dt>Attack token damage<\/dt><dd>8<\/dd>.*<dt>Plays<\/dt><dd>2<\/dd>/s);
  const owners=markup=>[...markup.matchAll(/<li(?: style="--owner-color:[^"]+")?>([^<]+)<\/li>/g)]
    .map(([,name])=>name);
  assert.deepEqual(owners(award('Top Damage Card')),['Adept','Reaver']);
  assert.deepEqual(owners(award('Biggest Single-Hit')),['Adept']);
  assert.doesNotMatch(award('Biggest Single-Hit'),/Overkill damage/);
  assert.doesNotMatch(award('Top Healing Card'),/Unused healing/);
  assert.deepEqual(owners(award('Top Healing Card')),['Reaver']);
  assert.deepEqual(owners(award('Battlefield Control')),['Reaver']);
  assert.deepEqual(owners(award('Top Damage Token')),[]);
  assert.match(award('Top Damage Token'),/<strong>Strength<\/strong>.*<dt>Attack token damage<\/dt><dd>8<\/dd>/s);
  assert.match(award('Top Defensive Token'),/<strong>Block<\/strong>.*<dt>Damage blocked<\/dt><dd>5<\/dd>/s);
  assert.match(award('The Tank'),/<strong>Reaver<\/strong>.*<dt>Damage Mitigated<\/dt><dd>7<\/dd>/s);
  assert.match(award('Most Damage Taken'),/<strong>Adept<\/strong>.*<dd>12<\/dd>/s);
  assert.match(award('CC King'),/<strong>Reaver<\/strong>.*<dt>Total Control<\/dt><dd>12<\/dd>/s);
  assert.match(award('Deck Control'),/<strong>.*<\/strong>.*<dt>Cards drawn<\/dt><dd>3<\/dd>/s);
  assert.doesNotMatch(award('Deck Control'),/outside RED/);
  assert.match(award('Battlefield Control'),/<strong>Bubble<\/strong>.*<dd>5<\/dd>/s);
  const personal=runDetail(recap,options,1);
  const headings=markup=>[...markup.matchAll(/<h2(?: [^>]*)?>([^<]+)<\/h2>/g)].map(([,name])=>name);
  assert.deepEqual(headings(personal),headings(view));
  const summary=personal.split('>Run Aspects</h2>')[1].split('id="recap-combats"')[0];
  assert.match(summary,/<h3>Control<\/h3>.*<dt><i [^>]*><\/i>Enemies pushed<\/dt><dd>5<\/dd>/s);
  assert.match(summary,/Move gained<\/dt><dd>3<\/dd>/);
  assert.match(summary,/Energy refreshed or played<\/dt>/);
  assert.match(summary,/Cards Lost<\/dt><dd>3<\/dd>/);
  assert.match(view.split('>Combats</h2>')[0],/Cards Lost<\/dt><dd>3<\/dd>/);
  assert.match(summary,/Cards drawn per round<\/dt><dd>0.5<\/dd>/);
  assert.match(summary,/Move gained per round<\/dt><dd>1.5<\/dd>/);
  assert.match(summary,/Cards lost per round<\/dt><dd>1.5<\/dd>/);
  assert.doesNotMatch(summary,/Cards lost in RED/i);
  assert.doesNotMatch(summary,/excluding RED|Move spent/);
  const combat=personal.split('id="recap-combat-0"')[1].split('id="recap-cards"')[0];
  assert.match(combat,/<h3>Control<\/h3>.*<dt><i [^>]*><\/i>Enemies pushed<\/dt><dd>5<\/dd>/s);
  assert.match(combat,/<small>HP [^<]+ → [^<]+<\/small>/);
  const abilities=view.split('id="recap-cards"')[1].split('id="recap-card-types"')[0];
  assert.deepEqual([...abilities.matchAll(/<section class="recap-ability-group"><h3>([^<]+)/g)].map(([,name])=>name),
    ['Main Deck Cards','Core Cards','Starter Cards','Curses']);
  const types=view.split('id="recap-card-types"')[1].split('</section>')[0];
  assert.match(types,/<h4>Energy<\/h4>.*<dt>Added<\/dt><dd>1<\/dd>.*<dt>Played<\/dt><dd>4<\/dd>/s);
  assert.match(types,/<h4>Curse<\/h4>.*<dt>Added<\/dt><dd>2<\/dd>/s);
  assert.doesNotMatch(types,/<dd>0<\/dd>|<h4>Enhancement<\/h4>/);
  assert.match(view,/role="tablist" aria-label="Final Decks by hero"/);
  assert.match(view,/role="tabpanel"\s+aria-labelledby="recap-deck-tab-1" hidden/);
  const finalDeck=view.split('id="recap-deck-panel-0"')[1].split('id="recap-deck-panel-1"')[0];
  assert.equal([...finalDeck.matchAll(/class="stats-art-deck"/g)].length,2);
  assert.doesNotMatch(finalDeck,/<h5>/);
  const campfire=view.split('id="recap-campfire"')[1];
  assert.match(campfire,/src="\/assets\/campfire"/);
  assert.match(campfire,/<dt>HP restored<\/dt><dd>7<\/dd>/);
  assert.match(campfire,/<dt>Average HP per hero<\/dt><dd>3.5<\/dd>/);
  assert.match(campfire,/<dt>Adept HP restored<\/dt><dd>7<\/dd>/);
  assert.match(campfire,/<dt>Reaver HP restored<\/dt><dd>0<\/dd>/);
  const personalCampfire=personal.split('id="recap-campfire"')[1];
  assert.match(personalCampfire,/<dt>Reaver HP restored<\/dt><dd>0<\/dd>/);
  assert.doesNotMatch(personalCampfire,/Adept HP restored/);
  const noCombat={...recap,detail:{...recap.detail,fights:[]}};
  assert.doesNotMatch(runDetail(noCombat,options),/id="recap-highlights"/);
});

test('Ability Cards combines Core Card tier stats and keeps each hero’s totals scoped',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0},{id:'reaver',mentor:'lightbringer',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','abandoned');
  recap.detail.fights[0].cards=[
    {id:'ADa3',seat:0,played:2,damage:4,damageByType:{attack:3,ability:1}},
    {id:'ADa1',seat:0,played:1,damage:2,damageByType:{attack:2}},
    {id:'ADa2',seat:1,played:4,damage:6,damageByType:{attack:6}},
    {id:'ADb2',seat:0,played:1,hpSaved:3,healed:2,mitigationByType:{blocked:3}}
  ];
  const options={button:label=>label,escape:String,preview:art=>art.name};
  const coreCards=seat=>runDetail(recap,options,seat).split('<h3>Core Cards</h3>')[1].split('</section>')[0];
  const all=coreCards(null);
  assert.equal([...all.matchAll(/<h3>Stance of Fury<\/h3>/g)].length,1);
  assert.match(all,/Stance of Fury III.*<h3>Stance of Fury<\/h3>.*<dt>Played<\/dt><dd>7<\/dd>.*<dt>Damage dealt<\/dt><dd>12<\/dd>/s);
  assert.match(all,/<dt>Attack damage<\/dt><dd>11<\/dd>.*<dt>Ability damage<\/dt><dd>1<\/dd>/s);
  assert.match(all,/<h3>Stance of Peace<\/h3>/);
  assert.match(all,/<h3>Stance of Peace<\/h3>.*<dt>Damage mitigated<\/dt><dd>5<\/dd>.*<dt>Damage blocked<\/dt><dd>3<\/dd>.*<dt>HP healed<\/dt><dd>2<\/dd>/s);
  assert.match(coreCards(0),/<h3>Stance of Fury<\/h3>.*<dt>Played<\/dt><dd>3<\/dd>/s);
  assert.match(coreCards(1),/Stance of Fury II.*<h3>Stance of Fury<\/h3>.*<dt>Played<\/dt><dd>4<\/dd>/s);
  assert.match(coreCards(1),/<dt>Attack damage<\/dt><dd>6<\/dd>/);
  assert.doesNotMatch(coreCards(1),/<dt>Damage dealt<\/dt>/);
});

test('Rewards shows drafted pairs and each change by hero, and overall Virtue stats keep each phase',()=>{
  const run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0},{id:'reaver',mentor:'lightbringer',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const fight=recap.detail.fights[0];
  recap.detail.drafts=[{depth:-1,status:'claimed',pairs:[[{id:'TC08',seat:0,virtue:'Alter'},{id:'RV07',seat:1,virtue:'Add'}]],adds:[]},
    {depth:0,encounter:'thetwins',status:'rerolled',pairs:[[{id:'TC08',seat:null,virtue:'Alter'}]],adds:[]}];
  recap.detail.virtues=[{name:'Alter',seat:0,draft:0,before:{type:'card',id:'strike'},after:{type:'card',id:'AD10'}},
    {name:'Add',seat:1,draft:0,after:{type:'card',id:'RV07'}}];
  fight.depth=1;
  const other={id:'second-option',encounter:'infusedursine',location:'CRL1',depth:1};
  fight.alternatives=[{id:fight.id,encounter:fight.encounter,location:fight.location},other];
  recap.detail.mapReveals=[{id:fight.id,encounter:fight.encounter,location:fight.location,depth:1},other];
  const options={button:label=>label,escape:String,preview:art=>art.name};
  const view=runDetail(recap,options);
  assert.doesNotMatch(view,/<h2>(Choices by act|Deck changes)/);
  const rewards=view.split('id="recap-rewards"')[1].split('id="recap-decks"')[0];
  assert.match(rewards,/role="tablist" aria-label="Rewards by hero"/);
  assert.match(rewards,/<h4>Opening Rewards<\/h4>.*Drafted pairs.*Bubble.*Alter.*Strike\s*<span aria-label="changed to">→<\/span>/s);
  assert.match(rewards,/<h6>Add<\/h6>/);
  assert.doesNotMatch(rewards,/pairs passed by the party/);
  assert.equal([...rewards.matchAll(/aria-label="changed to"/g)].length,1);
  recap.detail.drafts.push({depth:1,encounter:'movingglacier',bonus:'Improve',status:'claimed',pairs:[],adds:[]});
  recap.detail.virtues.push({name:'Improve',seat:0,draft:2,origin:'region',
    before:{type:'card',id:'ADa1'},after:{type:'card',id:'ADa2'}});
  const bonusRewards=runDetail(recap,options).split('id="recap-rewards"')[1].split('id="recap-map-path"')[0];
  assert.match(bonusRewards,/<h5>Act II Region Bonus<\/h5>.*<h6>Improve<\/h6>.*aria-label="changed to"/s);
  assert.equal([...bonusRewards.matchAll(/<h6>Improve<\/h6>/g)].length,2);
  assert.doesNotMatch(bonusRewards,/<h5>Act I Region Bonus/);
  const path=view.split('id="recap-map-path"')[1].split('</section>')[0];
  assert.match(path,/<h3>Act II<\/h3>.*data-taken="true".*data-taken="false"/s);
  assert.doesNotMatch(path,/Act IV/);

  const overall=statsView({runs:[recap],tab:'stats',filter:{sample:'all',abandoned:'include'},
    ...options,artImage:()=>''});
  const phases=overall.split('>Virtues by Phase</h3>')[1];
  const phaseCells=label=>phases.split(`<th scope="row">${label}</th>`)[1].split('</tr>')[0];
  assert.equal([...phases.matchAll(/<caption>Times seen and picked<\/caption>/g)].length,1);
  assert.match(phaseCells('Opening Rewards'),/<td data-virtue="Alter" data-stat-label="Alter">1 seen \/ <strong>1 picked<\/strong><\/td>/);
  assert.match(phaseCells('Rewards after Combat 1'),/<td data-virtue="Alter" data-stat-label="Alter">1 seen<\/td>/);
  assert.match(phaseCells('Map before Combat 2'),/<td data-virtue="Discover" data-stat-label="Discover">1 seen<\/td>/);
  assert.match(phaseCells('Map before Combat 2'),/<td data-virtue="Refine" data-stat-label="Refine">1 seen \/ <strong>1 picked<\/strong><\/td>/);
  assert.doesNotMatch(view,/Virtues by phase/);

  recap.detail.drafts[0].pairs[0].push({id:'TC09',seat:1,virtue:'Alter'},
    {id:'TC10',seat:null,virtue:'Add'},{id:'TC11',seat:null,virtue:'Add'});
  const recapVirtues=runDetail(recap,options,0).split('id="recap-virtues"')[1].split('</section>')[0];
  assert.match(recapVirtues,/<h3>Alter<\/h3>.*<dt>Times picked<\/dt><dd>1<\/dd>.*<h3>Add<\/h3>/s);
  const overallVirtues=statsView({runs:[recap],tab:'stats',filter:{sample:'all',abandoned:'include'},
    ...options}).split('id="recap-virtues"')[1].split('</section>')[0];
  assert.match(overallVirtues,/<option value="picked" selected>Picked<\/option>/);
  assert.match(overallVirtues,/<h4>Alter<\/h4>.*<dt>Picked<\/dt><dd>2<\/dd>.*<h4>Add<\/h4>/s);
});

test('card availability is recorded per combat and round without recap rows',()=>{
  let run=dispatch(createRun([{id:'adept',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const current=()=>run.stats.detail.fights[0];
  const presence=id=>current().cards.find(row=>row.id===id).presentRounds;
  assert.equal(current().presenceTrackedFromRound,1);
  assert.deepEqual(presence('mend'),[1]);
  assert.deepEqual(presence('strike'),[1]);
  const actor=run.combat.heroes[0];
  for (const zone of ['draw','hand','discard']) {
    actor.loss.push(...actor[zone].filter(entry=>entry.id==='mend'));
    actor[zone]=actor[zone].filter(entry=>entry.id!=='mend');
  }
  run.combat.enemies.forEach(enemy=>{enemy.intentions=[];});
  run=dispatch(run,{type:'end'});
  assert.equal(run.combat.round,2);
  assert.deepEqual(presence('mend'),[1]);
  assert.deepEqual(presence('strike'),[1,2]);
  assert.deepEqual(current().basicEnergyUses.find(row=>row.id==='basic').presentRounds,[1,2]);
  const recap=summarizeRun(run,'offline','abandoned');
  assert.equal(validOfflineRecap(recap),true);
  assert.doesNotMatch(runDetail(recap,{escape:String,preview:art=>art.name}),/Combats Present|Rounds Present/i);
});

test('Run Aspects shows inline per-round averages for the party and each hero',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0},{id:'pathfinder',mentor:'crow',rank:1}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','abandoned');
  const fight=recap.detail.fights[0];
  fight.rounds=4;
  fight.cards=[{id:'strike',seat:0,played:3,energy:3,energyGenerated:1},{id:'mend',seat:1,played:2,energy:2}];
  fight.party[0].unusedEnergy=4;
  fight.party[1].unusedEnergy=3;
  fight.actionTotals['Play Energy']={count:1,value:4};
  fight.party[0].actionTotals['Play Energy']={count:1,value:2};
  fight.heroTokenGains={block:4};
  fight.tokensApplied={poison:3};
  fight.party[0].heroTokenGains={block:2};
  fight.party[0].tokensApplied={poison:1};
  fight.damageDealt=24;
  fight.party[0].damageDealt=14;
  fight.party[0].prevented={block:7};
  fight.party[1].healed=5;
  fight.cardsDrawnOutsideRed=24;
  fight.party[0].control.cardsDrawnOutsideRed=14;
  fight.basicEnergyUses=[{id:'basic',seat:0,energyGenerated:4},{id:'basic',seat:1,energyGenerated:3}];
  const options={escape:String,preview:()=>''};
  const summary=seat=>runDetail(recap,options,seat).split('>Combats</h2>')[0];
  assert.match(summary(null),/Total card plays<\/dt><dd>9 <span class="recap-rate">\(2.25 per round\)/);
  assert.match(summary(null),/Total tokens created by heroes<\/dt><dd>7 <span class="recap-rate">\(1.75 per round\)/);
  assert.match(summary(null),/Total Energy<\/dt><dd>12 <span class="recap-rate">\(3 per round\)/);
  assert.match(summary(0),/Total card plays<\/dt><dd>5 <span class="recap-rate">\(1.25 per round\)/);
  assert.match(summary(0),/Total tokens created by heroes<\/dt><dd>3 <span class="recap-rate">\(0.75 per round\)/);
  assert.match(summary(0),/Total Energy<\/dt><dd>7 <span class="recap-rate">\(1.75 per round\)/);
  for (const [label,party,hero] of [['Damage per energy',2,2],['Defense per energy',1,1],['Control per energy',2,2]]) {
    assert.ok(summary(null).includes(`<dt>${label}</dt><dd>${party}</dd>`),label);
    assert.ok(summary(0).includes(`<dt>${label}</dt><dd>${hero}</dd>`),label);
  }
  assert.match(summary(null),/Overkill damage<\/dt><dd>[^<]*<\/dd><\/div><div><dt>Damage per energy/);
  assert.match(summary(null),/Damage taken per round<\/dt><dd>[^<]*<\/dd><\/div><div><dt>Defense per energy/);
  assert.match(summary(null),/Cards lost per round<\/dt><dd>[^<]*<\/dd><\/div><div><dt>Control per energy/);
  delete fight.party[1].unusedEnergy;
  assert.match(summary(null),/Damage per energy<\/dt><dd>—<\/dd>/);
  fight.rounds=0;
  assert.doesNotMatch(summary(null),/class="recap-rate"/);
});

test('Historical attack credit moves only reconciled bonuses and preserves the saved recap',()=>{
  const fight={
    cardImpactTracking:true,damageDealt:15,
    tokenGains:{keen:4,strength:2},heroTokenImpact:{keen:{attackdealt:6},strength:{attackdealt:3}},
    party:[{heroTokenImpact:{keen:{attackdealt:6},strength:{attackdealt:3}}}],
    cards:[
      {id:'RV03',seat:0,tokensCreated:{keen:4}},
      {id:'RV05',seat:0,tokensCreated:{strength:2}},
      {id:'strike',seat:0,damage:10,damageByType:{attack:4,attackToken:6}},
      {id:'AD17',seat:0,damage:5,damageByType:{attack:2,attackToken:3}}
    ]
  };
  const legacy=()=>({finishedAt:Date.parse('2026-12-06T00:00:00-05:00'),
    detail:{build:'Beta v477',fights:[structuredClone(fight)]}});
  const original=legacy();
  const restored=restoreHistoricalAttackCredit(original);
  assert.equal(restored.detail.fights[0].damageDealt,15);
  assert.deepEqual(restored.detail.fights[0].cards.map(row=>row.damage),[6,3,4,2]);
  assert.deepEqual(restored.detail.fights[0].cards.map(row=>row.damageByType.attackToken),[6,3,0,0]);
  assert.deepEqual(original,legacy());
  assert.equal(restoreHistoricalAttackCredit(restored),restored);

  const ambiguous=legacy();
  ambiguous.detail.fights[0].cards[0].tokensCreated.keen=3;
  ambiguous.detail.fights[0].cards.push({id:'AD01',seat:0,tokensCreated:{keen:1}});
  assert.equal(restoreHistoricalAttackCredit(ambiguous),ambiguous);
  const oneAttacker=legacy();
  oneAttacker.detail.fights[0].cards.pop();
  oneAttacker.detail.fights[0].cards[1].tokensCreated.strength=1;
  const strike=oneAttacker.detail.fights[0].cards[2];
  strike.damage=15;strike.damageByType={attack:6,attackToken:9};
  assert.deepEqual(restoreHistoricalAttackCredit(oneAttacker).detail.fights[0].cards.map(row=>row.damage),[6,undefined,9]);

  const preTracking=legacy();
  preTracking.detail.build='Beta v428';
  assert.equal(restoreHistoricalAttackCredit(preTracking),preTracking);
  const liveCredit=legacy();
  liveCredit.detail.build='Beta v478';
  assert.equal(restoreHistoricalAttackCredit(liveCredit),liveCredit);
  const resumed=legacy();
  resumed.finishedAt=Date.parse('2026-12-06T03:00:00-05:00');
  assert.equal(restoreHistoricalAttackCredit(resumed),resumed);
});

test('Historical Warfiend Keen can be separated from damage on a Focus-scaling attack',()=>{
  const fights=[
    {keen:19,focus:8,generated:26,attacks:{strike:11,RVa2:16}},
    {keen:36,focus:1,generated:28,attacks:{strike:6,AD17:11,SH15:1,RVa2:1,RV17:18}},
    {keen:20,focus:2,generated:6,attacks:{SH12:2,RVa2:5,SH15:1,SH17:3,AD17:11}}
  ].map(({keen,focus,generated,attacks})=>{
    const impact={keen:{attackdealt:keen},focus:{attackdealt:focus}};
    return {cardImpactTracking:true,tokenGains:{keen:generated},heroTokenImpact:impact,party:[{heroTokenImpact:impact}],
      cards:[{id:'RV03',seat:0,tokensCreated:{keen:generated}},
        ...Object.entries(attacks).map(([id,attackToken])=>({id,seat:0,damage:attackToken+1,
          damageByType:{attack:1,attackToken}}))]};
  });
  const run={finishedAt:Date.parse('2026-12-06T00:00:00-05:00'),detail:{build:'Beta v471',fights}};
  const repaired=restoreHistoricalAttackCredit(run);
  assert.deepEqual(repaired.detail.fights.map(fight=>fight.cards[0].damage),[19,36,20]);
  assert.deepEqual(repaired.detail.fights.map(fight=>fight.cards.find(row=>row.id==='RVa2').damageByType.attackToken),[8,1,2]);
  for (const fight of repaired.detail.fights) {
    assert.ok(fight.cards.filter(row=>!['RV03','RVa2'].includes(row.id)).every(row=>row.damageByType.attackToken===0));
  }
  const ambiguous=structuredClone(run);
  const fight=ambiguous.detail.fights[0];
  fight.cards.find(row=>row.id==='strike').id='PF18';
  assert.equal(restoreHistoricalAttackCredit(ambiguous).detail.fights[0],fight);
});

test('Historical attack bonuses restore unique sources while preserving mixed, unattributed bonuses',()=>{
  const impact={strength:{attackdealt:4},mark:{attackdealt:2},mana:{attackdealt:3},
    blind:{attackdealt:5},poison:{attackdealt:2}};
  const fight={cardImpactTracking:true,damageDealt:21,heroTokenImpact:impact,party:[{heroTokenImpact:impact}],
    tokenGains:{strength:1,mana:3},tokensApplied:{mark:1,blind:2,poison:2},cards:[
      {id:'AD01',seat:0,tokensCreated:{strength:1}},
      {id:'LB12',seat:0,tokensCreated:{mark:1}},
      {id:'SS03',seat:0,tokensCreated:{mana:3}},
      {id:'CW01',seat:0,tokensCreated:{blind:1,poison:1}},
      {id:'LB17',seat:0,tokensCreated:{blind:1,poison:1}},
      {id:'strike',seat:0,damage:5,damageByType:{attack:1,attackToken:4}},
      {id:'LB11',seat:0,damage:3,damageByType:{attack:1,attackToken:2}},
      {id:'SS20',seat:0,damage:4,damageByType:{attack:1,attackToken:3}},
      {id:'CW15',seat:0,damage:6,damageByType:{attack:1,attackToken:5}},
      {id:'LB19',seat:0,damage:3,damageByType:{attack:1,attackToken:2}}
    ]};
  const run={finishedAt:Date.parse('2026-12-06T00:00:00-05:00'),detail:{build:'Beta v471',fights:[fight]}};
  const restored=restoreHistoricalAttackCredit(run).detail.fights[0];
  const use=id=>restored.cards.find(card=>card.id===id);
  assert.equal(restored.damageDealt,21);
  assert.equal(restored.cards.reduce((sum,row)=>sum+(row.damage??0),0),21);
  for (const [id,amount] of [['AD01',4],['LB12',2],['SS03',3],['CW15',5],['LB19',2]]) {
    assert.equal(use(id).damageByType.attackToken,amount);
  }
  for (const id of ['strike','LB11','SS20']) assert.equal(use(id).damage,1);
  for (const id of ['CW01','LB17']) assert.equal(use(id).damage,undefined);
});

test('Average Act Reached counts victories as five and uses the last recorded combat for defeats',()=>{
  const initial=createRun([{id:'reaver',mentor:'adept',rank:0}],242);
  const started=dispatch(initial,{type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const win=summarizeRun(started,'offline','victory');
  const first=summarizeRun(started,'offline','defeat');
  first.detail.fights[0].depth=0;
  const second=structuredClone(first);
  second.detail.fights[0].depth=1;
  const abandoned=summarizeRun(initial,'offline','abandoned');
  const options={button:String,escape:String,preview:()=>''};
  const render=filter=>statsView({runs:[win,first,second,abandoned],filter,...options});
  assert.match(render({sample:'all'}),/<dt>Average Act Reached<\/dt><dd>2.67<\/dd>/);
  assert.match(render({sample:'all',abandoned:'include'}),/<dt>Average Act Reached<\/dt><dd>2.67<\/dd>/);
});

test('combat threat metrics keep variants separate and average only measured rounds that were reached',()=>{
  const setup=[{id:'reaver',mentor:'adept',rank:0}];
  const run=dispatch(createRun(setup,242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','victory');
  const baseline=recap.detail.fights[0];
  const sample=(rounds,result,damage,curses,tokens,depth=0)=>{
    const fight=structuredClone(baseline);
    Object.assign(fight,{rounds,result,depth,enemyTokensGenerated:tokens});
    fight.party[0].combatDamageByRound=damage;
    fight.party[0].combatEnemyCursesByRound=curses;
    fight.party[0].combatCursesByRound={1:12};
    fight.sources=[
      {type:'enemy',id:'BG01',seat:0,damage:8,kills:Number(result==='lost'),heroDebuffsApplied:2,cursesGiven:4},
      {type:'location',id:'BGL2',seat:0,damage:0,kills:0,cursesGiven:1}
    ];
    Object.values(fight.enemyInstances).at(0).hpLost=10;
    fight.locationStats.defeated=1;
    fight.locationStats.destroyedRound=2;
    return fight;
  };
  const win=sample(2,'won',{1:4,2:2},{1:1},5);
  const firstLoss=sample(3,'lost',{1:8,3:8},{1:3},7);
  const secondLoss=sample(3,'lost',{1:0,3:10},{3:2},9);
  const legacy=sample(5,'lost',undefined,undefined,undefined);
  const plus=sample(5,'won',{1:20,5:10},{5:3},15,1);
  recap.detail.fights=[win,firstLoss,secondLoss,legacy,plus];
  const html=statsView({runs:[recap],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  const combats=html.split('data-region="battlegrounds"')[1].split('data-region="manor"')[0];
  const normal=combats.split('<h4>The Twins</h4>')[1].split('<h4>The Twins+</h4>')[0];
  assert.match(normal,/<dt>Avg rounds to win<\/dt><dd>2<\/dd>/);
  assert.match(normal,/<dt>Avg round of death<\/dt><dd>3.67<\/dd>/);
  assert.match(normal,/<dt>Most common round of death<\/dt><dd>3<\/dd>/);
  assert.match(normal,/<dt>Avg damage to enemies<\/dt><dd>10<\/dd>/);
  assert.match(normal,/<dt>Avg damage from enemies<\/dt><dd>8<\/dd>/);
  assert.match(normal,/<dt>Avg enemy tokens generated<\/dt><dd>7<\/dd>/);
  assert.match(normal,/<dt>Curses given to heroes<\/dt><dd>16<\/dd>/);
  const averages=normal.split('<caption>Averages by Round</caption>')[1].split('</table>')[0];
  assert.match(averages,/<th scope="col">Damage taken<\/th><th scope="col">Curses from enemies<\/th>/);
  assert.match(averages,/<th scope="row">Round 1<\/th>\s*<td data-stat-label="Damage taken">4 <small class="recap-rate">\(3 fights\)<\/small><\/td><td data-stat-label="Curses from enemies">1.33 <small class="recap-rate">\(3 fights\)<\/small>/);
  assert.match(averages,/<th scope="row">Round 3<\/th>\s*<td data-stat-label="Damage taken">9 <small class="recap-rate">\(2 fights\)<\/small>/);
  assert.doesNotMatch(averages,/Round 4/);
  const elite=combats.split('<h4>The Twins+</h4>')[1];
  assert.match(elite,/<dt>Avg rounds to win<\/dt><dd>5<\/dd>/);
  assert.match(elite,/<th scope="row">Round 5<\/th>\s*<td data-stat-label="Damage taken">10 <small class="recap-rate">\(1 fight\)<\/small>/);
  const location=combats.split('<h4>Locations</h4>')[1].split('<h4>Pairings</h4>')[0];
  assert.match(location,/<dt>Destruction rate<\/dt><dd>100%<\/dd>/);
  assert.match(location,/<dt>Avg rounds to destroy<\/dt><dd>2<\/dd>/);
});

test('Energy efficiency ignores incomplete fights and keeps numerator and denominator matched',()=>{
  const run=dispatch(createRun([{id:'spellslinger',mentor:'crow',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const tracked=summarizeRun(run,'offline','victory');
  const untracked=structuredClone(tracked);
  untracked.id='older-run';
  const [fight]=tracked.detail.fights;
  const [older]=untracked.detail.fights;
  Object.assign(fight,{rounds:2,damageDealt:24,cardsDrawnOutsideRed:4});
  Object.assign(fight.party[0],{unusedEnergy:5,energyCleanupRounds:2,damageDealt:24,prevented:{block:6},healed:4});
  fight.cards=[{id:'strike',seat:0,played:2,energy:5,damage:24}];
  Object.assign(older,{rounds:5,damageDealt:120,cardsDrawnOutsideRed:60});
  delete older.party[0].unusedEnergy;
  const options={escape:String,preview:()=>'',button:String};
  const markup=statsView({runs:[tracked,untracked],filter:{sample:'all'},...options});
  const aspects=markup.split('id="recap-combat-aspects"')[1].split('id="recap-heroes"')[0];
  assert.match(aspects,/<dt>Damage per energy<\/dt><dd>2.4<\/dd>/);
  assert.match(aspects,/<dt>Defense per energy<\/dt><dd>1<\/dd>/);
  assert.match(aspects,/<dt>Control per energy<\/dt><dd>0.4<\/dd>/);
  assert.match(aspects,/<dt>Total Energy<\/dt><dd>10 <span class="recap-rate">\(5 per round\)/);
  assert.match(aspects,/<dt>Energy per run<\/dt><dd>10<\/dd>/);
});

test('Per Act averages the fights in each act and uses available tracking for each chart',()=>{
  const setup=[{id:'reaver',mentor:'adept',rank:0}];
  const run=dispatch(createRun(setup,242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const first=summarizeRun(run,'offline','victory');
  const second=structuredClone(first);
  second.id='second-act-record';
  const base=first.detail.fights[0];
  const fight=(depth,rounds,damage,blocked,draws,startHp,endHp)=>{
    const sample=structuredClone(base);
    Object.assign(sample,{depth,rounds,result:'won',damageDealt:damage,damageByType:{attack:damage},cardsDrawnOutsideRed:draws});
    Object.assign(sample.party[0],{startHp,endHp,prevented:blocked===null?undefined:{block:blocked},healed:0});
    if (blocked===null) delete sample.tokenDamage;
    return sample;
  };
  first.detail.fights=[fight(0,4,20,6,8,10,8),fight(1,6,50,10,4,8,6),fight(3,9,44,8,10,7,4)];
  second.detail.fights=[fight(0,2,10,null,0,12,4)];
  const markup=statsView({runs:[first,second],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  assert.match(markup,/<h2 id="recap-combat-aspects"[^>]*>Combat Aspects<\/h2>[\s\S]*<h3 id="recap-per-act">Per Act<\/h3>/);
  assert.doesNotMatch(markup,/data-val="per-act"/);
  const perAct=markup.split('id="recap-per-act"')[1].split('id="recap-heroes"')[0];
  assert.deepEqual([...perAct.matchAll(/<h4>Act ([IV]+)<\/h4>/g)].map(match=>match[1]),['I','II','III','IV']);
  const act=number=>perAct.split(`data-stats-act="${number}"`)[1].split('</article>')[0];
  const act1=act(1);
  assert.match(act1,/<dt>Average rounds<\/dt><dd>3<\/dd>/);
  assert.match(act1,/<dt>Average starting HP per hero<\/dt><dd>11<\/dd>/);
  assert.match(act1,/<dt>Average ending HP per hero<\/dt><dd>6<\/dd>/);
  assert.match(act1,/<strong>15<\/strong><span>Damage dealt per run<\/span>/);
  assert.match(act1,/<strong>6<\/strong><span>Damage mitigated per run<\/span>/);
  assert.match(act1,/<strong>4<\/strong><span>Control actions per run<\/span>/);
  assert.match(act(2),/<strong>50<\/strong><span>Damage dealt per run<\/span>/);
  assert.match(act(3),/No combat stats recorded for this act/);
  assert.match(act(4),/<strong>44<\/strong><span>Damage dealt per run<\/span>/);
});

test('only abandonments without a combat win are omitted from History and Stats',()=>{
  const initial=createRun([{id:'reaver',mentor:'adept',rank:0}],242);
  const abandoned=summarizeRun(initial,'offline','abandoned');
  const defeated={...abandoned,id:'first-combat-defeat',outcome:'defeat'};
  const cleared={...abandoned,id:'abandoned-after-win',route:['The Twins']};
  const included=filterRuns([abandoned,defeated,cleared],{sample:'all',abandoned:'include'});
  assert.deepEqual(included.map(run=>run.id),[defeated.id,cleared.id]);
});

test('Stats counts card acquisitions and appearances once per combat and run',()=>{
  const engine=dispatch(createRun([{id:'adept',mentor:'crow',rank:0},{id:'reaver',mentor:'lightbringer',rank:1}],21),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const won=summarizeRun(engine,'offline','victory');
  const lost={...structuredClone(won),id:'second',outcome:'defeat'};
  const [fight]=won.detail.fights;
  fight.party[0].cards.push('AD01','ADa1');
  fight.party[1].cards.push('AD01','ADa2');
  fight.cards.push({id:'AD01',seat:0,played:1});
  won.detail.drafts=[{status:'claimed',pairs:[[{id:'AD01',seat:0,virtue:'Add'}]],adds:[{id:'AD01',seat:1}]}];
  won.detail.virtues=[
    {draft:0,seat:1,name:'Add',after:{type:'card',id:'AD01'}},
    {draft:0,seat:1,name:'Alter',before:{type:'card',id:'AD01'},after:{type:'card',id:'AD01'}},
    {draft:0,seat:0,name:'Refine',before:{type:'card',id:'AD01'}},
    {draft:0,seat:0,name:'Improve',before:{type:'card',id:'ADa1'},after:{type:'card',id:'ADa2'}}
  ];
  won.detail.deckChanges=[{seat:0,id:'AD01'}];
  lost.detail.fights[0].party[0].cards.push('AD01');
  const markup=statsView({runs:[won,lost],button:label=>label,escape:String,preview:()=>'',runDeviceMark:()=>''});
  const gallery=markup.split('id="recap-cards"')[1].split('<details')[0];
  const ability=gallery.split('<h3>Stance of Heresy</h3>')[1].split('</article>')[0];
  for (const [label,count] of [
    ['Runs appeared in',2],['Combats present',2],['Win rate','50% (1/2)'],['Drafted',1],['Added',1],['Gained through Alter',1],
    ['Randomly gained',1],['Removed',1],['Altered out',1]
  ]) assert.ok(ability.includes(`<dt>${label}</dt><dd>${count}</dd>`),label);
  const core=gallery.split('<h3>Stance of Fury</h3>')[1].split('</article>')[0];
  assert.match(core,/<dt>Upgraded<\/dt><dd>1<\/dd>/);
  assert.match(markup,/<th scope="row">.*Crow<\/span><\/th>\s*(?:<td[^>]*><\/td>\s*)*<td data-stat-label="Second Heroic Energy">2 runs · 1 win · 50% win rate<\/td>/s);
});

test('card healing records unused HP and top healing shows the recorded amount',()=>{
  const run=dispatch(createRun([{id:'lightbringer',mentor:'crow',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const source={type:'cards',id:'mend',seat:0};
  recordHealing(run,0,1,0,3,source);
  recordHealing(run,0,0,0,2,source);
  const recap=summarizeRun(run,'offline','victory');
  const use=recap.detail.fights[0].cards.find(row=>row.id==='mend');
  assert.equal(use.healed,1);
  assert.equal(use.overhealing,4);
  assert.equal(validOfflineRecap(recap),true);
  const html=statsView({runs:[recap],button:label=>label,escape:String,preview:()=>'',runDeviceMark:()=>''});
  const award=html.split('<h4>Top Healing Card</h4>')[1].split('</article>')[0];
  assert.match(award,/<dt>Unused healing<\/dt><dd>4<\/dd>/);
});


test('Blind and Stealth percentages use only recorded main-deck flips',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],25),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','defeat');
  const [fight]=recap.detail.fights;
  Object.assign(fight.party[0],{attackCheckDraws:{hit:2,miss:1,crit:1},attackChecks:{hit:200}});
  fight.actions={'Hits landed':300,'Hits missed':400};
  assert.equal(validOfflineRecap(recap),true);
  const html=statsView({runs:[recap],button:label=>label,escape:String,preview:()=>'',runDeviceMark:()=>''});
  assert.doesNotMatch(html,/id="recap-support"/);
  const support=html.split('id="recap-actions"')[1].split('</details>')[0];
  assert.match(support,/<summary>More Detailed Actions<\/summary>/);
  assert.match(support,/<h3>Blind and Stealth Checks<\/h3>/);
  assert.match(support,/<dt>Hit<\/dt><dd>2 \(50%\)<\/dd>/);
  assert.match(support,/<dt>Miss<\/dt><dd>1 \(25%\)<\/dd>/);
  assert.match(support,/<dt>Crit<\/dt><dd>1 \(25%\)<\/dd>/);
  assert.doesNotMatch(support,/Hits landed|Hits missed/);
});

test('Regions count distinct route picks, visiting runs, and their combat results',()=>{
  const engine=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const seed=summarizeRun(engine,'offline','victory');
  const base=seed.detail.fights[0];
  const record=(id,outcome,counts)=>{
    const run=structuredClone(seed);
    Object.assign(run,{id,outcome});
    run.detail.fights=Array.from({length:counts},(_,depth)=>{
      const fight={...structuredClone(base),id:'hex-'+depth,depth,rounds:2,
        result:outcome==='defeat'&&depth===counts-1?'lost':'won'};
      fight.alternatives=[{id:fight.id,encounter:fight.encounter,location:fight.location}];
      if (depth===0) fight.alternatives.push(
        {id:'other',encounter:'fallenstar',location:'CRL1'},
        {id:'one-more',encounter:'fallenstar',location:'CRL2'}
      );
      fight.party[0].damage=10;
      fight.party[0].endHp=fight.result==='lost'?0:2;
      fight.sources=fight.result==='lost'?[{type:'location',id:'BGL2',seat:0,kills:1,damage:10}]:[];
      return fight;
    });
    run.detail.mapReveals=run.detail.fights.map(({id,depth,encounter,location})=>({id,depth,encounter,location}));
    run.detail.mapReveals.push({id:'other',depth:0,encounter:'fallenstar',location:'CRL1'});
    return run;
  };
  const view=statsView({runs:[record('a','victory',3),record('b','defeat',2),record('c','abandoned',1)],
    filter:{sample:'all',abandoned:'include'},button:String,escape:String,preview:()=>''});
  const region=(id)=>view.split(`data-region="${id}"`)[1].split('<h4>Combats</h4>')[0];
  const metrics=[
    ['Hexes seen',6],['Hexes picked',6],['Runs seen',3],['Runs visited',3],['Runs picking 1 hex',1],
    ['Runs picking 2 hexes',1],['Runs picking 3 hexes',1],['Run win rate after visiting','50% (1/2)'],
    ['Combat win rate','83.3% (5/6)'],['Hero exhaustions',1],['Avg damage taken per combat',10]
  ];
  for (const [label,count] of metrics) assert.ok(region('battlegrounds').includes(`<dt>${label}</dt><dd>${count}</dd>`),label);
  assert.match(region('crater'),/<dt>Runs seen<\/dt><dd>3<\/dd>/);
  assert.match(region('crater'),/<dt>Runs visited<\/dt><dd>0<\/dd>/);
  const overview=view.split('id="stats-region-panel-overview"')[1].split('id="stats-region-panel-battlegrounds"')[0];
  assert.match(overview,/<th scope="row">Avg damage taken · Act III<\/th>\s*<td data-stat-label="Battlegrounds">10<\/td>/);
  assert.doesNotMatch(overview,/Avg damage taken · Act IV/);
  assert.match(overview,/<th scope="row">Pick rate<\/th>\s*<td data-stat-label="Battlegrounds">100% \(6\/6\)<\/td>(?:<td[^>]*><\/td>){3}/);
  assert.match(overview,/<th scope="row">Crater<\/th>\s*<td data-stat-label="Battlegrounds">3 \/ 3 <small>\(100%\)<\/small><\/td>/);
  const battlegrounds=view.split('data-region="battlegrounds"')[1].split('data-region="manor"')[0];
  assert.deepEqual([...battlegrounds.matchAll(/data-combat-act="(\d+)"/g)].map(match=>match[1]),['1','2','3']);
  assert.deepEqual([...battlegrounds.matchAll(/data-pairing-act="(\d+)"/g)].map(match=>match[1]),['1','2','3']);
  const zenith=view.split('data-region="zenith"')[1];
  assert.deepEqual([...zenith.matchAll(/data-pairing-act="(\d+)"/g)].map(match=>match[1]),['4']);
});

test('Campfire timings follow act order and put unused runs last',()=>{
  const engine=createRun([{id:'reaver',mentor:'adept',rank:0}],242);
  const seed=summarizeRun(engine,'offline','victory');
  const runs=[2,-1,1,0,2,null,null].map((depth,index)=>{
    const run={...structuredClone(seed),id:'fire-'+index,campfire:depth!==null};
    run.detail.campfires=depth===null?[]:[{depth,before:[5],after:[8]}];
    return run;
  });
  const html=statsView({runs,filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  assert.match(html,/<h2 id="recap-campfire"[^>]*>Campfire<\/h2>/);
  const campfire=html.split('id="recap-campfire"')[1].split('</section>')[0];
  assert.match(campfire,/At Start.*After fight 1.*After fight 2.*After fight 3.*Not Used/s);
});

test('Region Selection counts joint offers independently of which region was picked',()=>{
  const engine=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const seed=summarizeRun(engine,'offline','victory');
  const options=[
    {id:'a',depth:1,encounter:'thetwins',location:'BGL1'},
    {id:'b',depth:1,encounter:'fallenstar',location:'CRL1'},
    {id:'c',depth:1,encounter:'mazaraklordofthemanor',location:'MAL1'}
  ];
  const runs=[...options,null].map((picked,index)=>{
    const run={...structuredClone(seed),id:'selection-'+index};
    run.detail.fights=[{...run.detail.fights[0],depth:0,result:'won'}];
    if (picked) run.detail.fights.push({...run.detail.fights[0],...picked,alternatives:options});
    else run.outcome='abandoned';
    run.detail.mapReveals=options;
    return run;
  });
  const html=statsView({runs,filter:{sample:'all',abandoned:'include'},button:String,escape:String,preview:()=>''});
  const matrix=html.split('class="stats-table stats-region-matchups stats-responsive-table"')[1].split('</table>')[0];
  assert.match(matrix,/Picked region →<br><small>Passed-over region ↓<\/small>/);
  assert.match(matrix,/<th scope="row">Battlegrounds<\/th>\s*<td data-stat-label="Battlegrounds"><\/td><td data-stat-label="The Manor">1 \/ 4 <small>\(25%\)<\/small><\/td><td data-stat-label="Underworld"><\/td><td data-stat-label="Crater">1 \/ 4 <small>\(25%\)<\/small><\/td>/);
  assert.match(matrix,/<th scope="row">Crater<\/th>\s*<td data-stat-label="Battlegrounds">1 \/ 4 <small>\(25%\)<\/small><\/td>/);
});

test('curses from a location stay out of the combat metrics and compact round table',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  recordOpponentEffect(run,{type:'location',id:'BGL2'},0,'cursesGiven',3);
  const recap=summarizeRun(run,'offline','victory');
  const [fight]=recap.detail.fights;
  fight.result='won';
  assert.deepEqual(fight.party[0].combatEnemyCursesByRound,{});
  assert.deepEqual(fight.party[0].combatCursesByRound,{1:3});
  const markup=statsView({runs:[recap],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  const region=markup.split('data-region="battlegrounds"')[1].split('data-region="manor"')[0];
  const [combat,location]=region.split('<h4>Locations</h4>');
  assert.doesNotMatch(combat,/Curses given to heroes|Curses from enemies/);
  assert.doesNotMatch(combat,/<caption>Averages by Round<\/caption>/);
  assert.match(location,/<dt>Curses given<\/dt><dd>3<\/dd>/);
});


test('Stats filters and exports the same matching results',()=>{
  const run=summarizeRun(createRun([{id:'reaver',mentor:'adept',rank:0}],242),'offline','victory');
  const runs=['victory','defeat','abandoned'].map(outcome=>({...run,outcome,route:['The Twins']}));
  const filters={sample:'all',abandoned:'include'};
  for (const outcome of ['victory','defeat']) {
    assert.deepEqual(filterRuns(runs,{...filters,outcome}).map(run=>run.outcome),[outcome]);
  }
  assert.deepEqual(filterRuns(runs,{...filters,outcome:'all'}),runs);
  assert.equal(filterRuns(runs,{sample:'all',outcome:'all'}).length,2);
});

test('A missed attack credits avoided on-hit effects once across Blind and Stealth',()=>{
  for (const [kind,blind,stealth,expected] of [
    ['CR05',1,1,{blind:{curse:.5},stealth:{curse:.5}}],
    ['BG01',0,1,{stealth:{weak:1}}],
    ['BG07',1,0,{blind:{blind:1}}]
  ]) {
    let run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
      {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
    const [attacker,...others]=run.combat.enemies;
    Object.assign(attacker,{kind,tokens:{blind},intentions:[run.party[0].rank]});
    others.forEach(enemy=>{enemy.intentions=[];});
    run.combat.heroes[0].tokens.stealth=stealth;
    run.main.at(-1).hit='Miss';
    run=dispatch(run,{type:'end'});
    const skip=run.combat.prompt.choices.findIndex(choice=>choice[0]==='Skip');
    run=dispatch(run,{type:'choose-effect',option:skip});
    const recap=summarizeRun(run,'offline','victory');
    assert.deepEqual(recap.detail.fights[0].party[0].effectsAvoided,expected);
    const view=statsView({runs:[recap],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
    assert.match(view,/<dt>Negative effects avoided<\/dt><dd>(?:0.5|1)<\/dd>/);
    assert.match(view,/<h3>Defense<\/h3>.*?--slice-color:#f299c4[^>]*><\/i>Negative effects negated<\/dt><dd>1<\/dd>/s);
    recap.detail.fights[0].party[0].wardBlocks={curse:1,weak:2};
    const combined=statsView({runs:[recap],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
    assert.match(combined,/Negative effects negated<\/dt><dd>4<\/dd>/);
  }
});

test('Token efficiency uses recorded uses for circles and recorded gains and applications for other shapes',()=>{
  const run=dispatch(createRun([{id:'reaver',mentor:'adept',rank:0}],242),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'thetwins',location:'BGL2'},{allowDebug:true});
  const recap=summarizeRun(run,'offline','victory');
  const [fight]=recap.detail.fights;
  Object.assign(fight,{
    heroTokenGains:{block:4,strength:8,power:3},tokensApplied:{poison:2,vulnerable:5},
    heroTokenUses:{block:2,strength:3,vulnerable:2},
    heroTokenImpact:{block:{prevented:6},strength:{attackdealt:6},poison:{dotdealt:5},vulnerable:{attackdealt:5}},
    indirectTokenImpact:{power:{damage:9,prevented:3}}
  });
  recap.detail.fights.push({...fight,heroTokenGains:{block:10,power:3},tokensApplied:{},heroTokenUses:undefined,
    tokensUsed:undefined,tokensConsumed:undefined,heroTokenImpact:{block:{prevented:80}},indirectTokenImpact:undefined});
  const html=statsView({runs:[recap],filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  const token=name=>html.split(`<h4>${name}</h4>`)[1].split('</article>')[0];
  assert.match(token('Block'),/<dt>Damage mitigated per token used<\/dt><dd>3<\/dd>/);
  assert.match(token('Strength'),/<dt>Damage dealt per token used<\/dt><dd>2<\/dd>/);
  assert.match(token('Vulnerable'),/<dt>Damage dealt per token used<\/dt><dd>2.5<\/dd>/);
  assert.match(token('Poison'),/<dt>Damage dealt per token<\/dt><dd>2.5<\/dd>/);
  assert.match(token('Power'),/<dt>Damage dealt per token<\/dt><dd>1.5<\/dd>/);
  assert.match(token('Power'),/<dt>Damage mitigated per token<\/dt><dd>0.5<\/dd>/);
});

test('Virtue rates use recorded draft choices and count overlapping pick thresholds',()=>{
  const seed=summarizeRun(createRun([{id:'reaver',mentor:'adept',rank:0}],242),'offline','victory');
  const runs=[[0,'victory'],[0,'defeat'],[2,'defeat'],[3,'victory']].map(([picks,outcome],index)=>{
    const run={...structuredClone(seed),id:'virtue-'+index,outcome};
    run.detail.drafts=[-1,1,2].map((depth,draft)=>({
      depth,status:'claimed',pairs:[[
        {id:'strike',virtue:'Alter',seat:draft<picks?0:null},
        {id:'defend',virtue:'Refine',seat:draft<picks?null:0}
      ]]
    }));
    return run;
  });
  const html=statsView({runs,filter:{sample:'all'},button:String,escape:String,preview:()=>''});
  const alter=html.split('<h4>Alter</h4>')[1].split('</article>')[0];
  assert.match(alter,/<dt>Act I pick rate<\/dt><dd>50% <small>2\/4<\/small><\/dd>/);
  assert.match(alter,/<dt>Act IV pick rate<\/dt><dd>25% <small>1\/4<\/small><\/dd>/);
  assert.match(alter,/<dt>Win rate when picked 0<\/dt><dd>50% <small>1\/2<\/small><\/dd>/);
  assert.match(alter,/<dt>Win rate when picked 2\+<\/dt><dd>50% <small>1\/2<\/small><\/dd>/);
  assert.match(alter,/<dt>Win rate when picked 3\+<\/dt><dd>100% <small>1\/1<\/small><\/dd>/);
  assert.doesNotMatch(alter,/<dt>Applied<\/dt>/);
});

test('combat recap separates damage to enemies and locations for the party and each hero',()=>{
  const game=dispatch(createRun([{id:'reaver',mentor:'crow',rank:0},{id:'adept',mentor:'lightbringer',rank:1}],252),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'livingarmor',location:'MAL2'},{allowDebug:true});
  const recap=summarizeRun(game,'offline','victory');
  const fight=recap.detail.fights[0];
  fight.damageDealt=44;
  fight.party[0].damageDealt=30;
  fight.party[1].damageDealt=14;
  fight.locationStats={damageTaken:9,bySeat:{0:{damageTaken:9}}};
  const options={button:String,escape:String,preview:()=>''};
  const header=seat=>runDetail(recap,options,seat).split('id="recap-combat-0"')[1].split('</header>')[0];
  assert.match(header(null),/Damage to enemies <b>35<\/b> · Damage to locations <b>9<\/b>/);
  assert.match(header(0),/Damage to enemies <b>21<\/b> · Damage to locations <b>9<\/b>/);
  assert.match(header(1),/Damage to enemies <b>14<\/b>/);
  assert.doesNotMatch(header(1),/Damage to locations/);
  delete fight.locationStats;
  assert.doesNotMatch(header(null),/recap-combat-damage/);
});

test('combat recap keeps enemy and location mitigation separate from hero mitigation',()=>{
  const game=dispatch(createRun([{id:'reaver',mentor:'crow',rank:0}],252),
    {type:'debug',hero:0,action:'jump-encounter',encounter:'livingarmor',location:'MAL2'},{allowDebug:true});
  const fight=game.stats.detail.fights[0];
  fight.damageDealt=20;
  fight.locationStats.damageTaken=3;
  recordTokenImpact(game,game.combat.enemies[0],'block',4,true);
  recordTokenImpact(game,game.combat.location,'tough',2,true);
  recordTokenImpact(game,game.party[0],'block',6,true);
  const recap=summarizeRun(game,'offline','defeat');
  assert.equal(validOfflineRecap(recap),true);
  const options={button:String,escape:String,preview:()=>''};
  const header=runDetail(recap,options).split('id="recap-combat-0"')[1].split('</header>')[0];
  assert.match(header,/Damage to enemies <b>17<\/b> · Enemy Damage Mitigated <b>4<\/b> · Damage to locations <b>3<\/b> · Location Damage Mitigated <b>2<\/b>/);
});
