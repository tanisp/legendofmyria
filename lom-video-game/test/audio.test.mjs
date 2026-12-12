import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {enemyDeathCue,buttonSound,trackFor,soundFor,audioDefaults,rewardSound,heroicCue,soundtrackBase} from '../public/audio.js';
import {createOutcomeDynamics,outcomeMusicGain} from '../public/outcome-dynamics.js';

test('audio levels and looping track identity across adjacent phases',()=>{
  assert.deepEqual(audioDefaults,{masterVolume:100,sfxVolume:50,musicVolume:50,muteAll:false});
  assert.equal(trackFor('menu','combat',4),'pia');
  for (const phase of ['map','rewards','formation']) assert.equal(trackFor('run',phase,4),'amapolas');
  for (const act of [1,2,3,4]) assert.equal(trackFor('run','combat',act),act===4?'zenith':'soso');
  assert.equal(trackFor('run','victory',4),'victory');
  for (const act of [1,2,3,4]) assert.equal(trackFor('run','defeat',act),'defeat');
});
test('only a recap linked to the current result keeps its outcome music',()=>{
  for (const outcome of ['victory','defeat']) {
    assert.equal(trackFor('stats',outcome,4,outcome),outcome);
    assert.equal(trackFor('stats',outcome,4),'pia','History alone does not retain result music');
    for (const screen of ['menu','players','setup','glossary','replay'])
      assert.equal(trackFor(screen,outcome,4,outcome),'pia',screen);
  }
  assert.equal(trackFor('stats','combat',1,'combat'),'pia');
});
test('sword launch and actual contact use independent damage values',()=>{
  for (const amount of [1,9,10,29,30,100]) {
    for (const mode of ['attack','sword-attack'])
      assert.equal(soundFor({mode,art:[{anchors:['a'],attackValues:{a:amount}}]}),amount<10?'light-throw':'heavy-throw');
    assert.equal(soundFor({mode:'hp',art:[{previous:1,hp:0,amount}]}),amount<10?'light-hit':amount<30?'medium-hit':'heavy-hit');
  }
  assert.equal(soundFor({mode:'hp',art:[{hp:3,previous:3,amount:0}]}),undefined);
  assert.equal(soundFor({mode:'hp',art:[{hp:5,previous:3}]}),'heal');
});
test('positive and negative token applications, curses and Energy activation',()=>{
  for (const name of ['bleed','weak','mark','poison','blind','vulnerable']) assert.equal(soundFor({mode:'gain',art:[{name}]}),'debuff');
  for (const name of ['block','tough','strength','move','stealth','ward','keen','charge','focus','mana','power'])
    assert.equal(soundFor({mode:'gain',art:[{name}]}),'buff',name);
  assert.equal(soundFor({mode:'curse'}),'debuff');
  assert.equal(soundFor({mode:'energy-gain',art:[{activated:true}]}),'energy');
  assert.equal(soundFor({mode:'spend'}),undefined);
});
test('all locked effects ship as WAV files',async()=>{
  for(const clip of ['confirm','click','back','transition','draw','play','transfer','energy','slide','light-throw','heavy-throw','light-hit','medium-hit','heavy-hit','buff','heal','debuff','block','dodge','hex','hover','ping']){
    const data=await readFile(new URL('../public/sounds/'+clip+'.wav',import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WAVE');
  }
});

test('Intention deals and only empty-rank misses in small parties use pile transfer',()=>{
  assert.equal(soundFor({mode:'deal',to:'intention:1:0'}),'transfer');
  const miss={mode:'attack',from:'intention:1:0',art:[{empty:true}]};
  for (const count of [1,2,3,4,5,6]) {
    assert.equal(soundFor(miss,count),count<=2?'transfer':undefined);
    for (const mode of ['return-intention','cleanup-intention']) assert.equal(soundFor({mode},count),undefined);
    assert.equal(soundFor({...miss,art:[{anchors:['hero:0']}]},count),'light-throw');
  }
  assert.equal(soundFor({mode:'deal',to:'hand:1:0'}),'draw');
});
test('Virtues sound once on completion, with Debuff only for Refine',()=>{
  const rewards=(tasks,locked=true)=>({phase:'rewards',reward:{locked,tasks:[[],tasks]}});
  const before=rewards(['Add','Refine','Improve']);
  assert.equal(rewardSound(before,rewards(['Add','Improve'])),'debuff');
  assert.equal(rewardSound(before,rewards(['Refine','Improve'])),'buff');
  assert.equal(rewardSound(before,rewards(['Add','Refine'])),'buff');
  assert.equal(rewardSound(rewards(['Refine','Refine']),rewards(['Refine'])),'debuff');
  assert.equal(rewardSound(rewards([]),before),undefined);
  assert.equal(rewardSound(before,before),undefined);
  assert.equal(rewardSound(rewards(['Refine'],false),rewards([])),undefined);
});
test('starting rank movements and swaps play Slide once, including shared ranks',()=>{
  const formation=(...slots)=>({phase:'formation',party:slots.map(slot=>({slot,rank:slots.length>3?1:slot}))});
  assert.equal(rewardSound(formation(0),formation(2)),'slide');
  assert.equal(rewardSound(formation(0,1,2,3),formation(0,2,1,3)),'slide');
  assert.equal(rewardSound(formation(0),formation(0)),undefined);
  assert.equal(rewardSound({phase:'rewards'},formation(1)),undefined);
});

test('stack placement and focus never replay the player card sound',()=>{
  for (const mode of ['play-stage','play-focus']) {
    for (const item of [{awaitFocus:true},{copy:true},{key:42}]) {
      assert.equal(soundFor({mode,from:'hand:0:42',art:[item]}),undefined);
    }
  }
});

test('Fortress and Crosswind follow the Blocked and Dodged cues',()=>{
  assert.equal(soundFor({mode:'hp',art:[{blocked:true,amount:0}]}),'block');
  assert.equal(soundFor({mode:'hp',art:[{amount:0}]}),undefined);
  assert.equal(soundFor({mode:'hp',art:[{amount:3}]}),'light-hit');
  assert.equal(soundFor({mode:'dodge'}),'dodge');
  assert.equal(soundFor({mode:'gain',art:[{name:'block'}]}),'buff');
});

test('Heroic Energy sounds distinguish upgrades, ordinary passives and downgrades',()=>{
  const battle=upgraded=>({heroes:[{energy:[{key:4,type:'heroic',upgraded}]}]});
  const trigger={mode:'card-trigger',from:'energy:0:4'};
  assert.equal(soundFor(heroicCue(trigger,battle(false),battle(true))),'buff');
  assert.equal(soundFor(heroicCue(trigger,battle(true),battle(true))),undefined);
  assert.equal(soundFor(heroicCue(trigger,null,battle(true))),undefined);
  assert.equal(soundFor({mode:'energy-gain',art:[{previousImage:'upgraded'}]}),'debuff');
  assert.equal(soundFor({mode:'energy-gain',art:[{activated:true}]}),'energy');
});

test('combat and map cues share the initialized audio module',async()=>{
  const imports=await Promise.all(['app','combat-motion','map-motion'].map(async name=>{
    const source=await readFile(new URL('../public/'+name+'.js',import.meta.url),'utf8');
    return source.match(/from ['"](\.\/audio\.js[^'"]*)['"]/)[1];
  }));
  assert.equal(new Set(imports).size,1);
});

test('navigation uses a lighter click than confirming or backing out',()=>{
  for (const act of ['menu-expand','settings','stats-tab','glossary','map-zoom','adjust-x-payment','deck','log'])
    assert.equal(buttonSound(act),'click');
  for (const act of ['begin','confirm-formation','online-confirm-hero','end','advance-rewards','effect'])
    assert.equal(buttonSound(act),'confirm');
  for (const act of ['close','back','cancel-x-payment','menu','online-unready'])
    assert.equal(buttonSound(act),'back');
});

test('A PC-hosted game loads the soundtrack from the website',()=>{
  const website='https://tanisperez.com/lom/game/music/';
  assert.equal(soundtrackBase(website,'http://127.0.0.1:8791/lom/game/').href,website);
  assert.equal(soundtrackBase('enabled','https://tanisperez.com/lom/game/').href,website);
});

test('outcome dynamics use gentle peak compression and fall back to the previous gain when unavailable',()=>{
  const nodes=[];
  const node=()=>({connect(parent){this.parent=parent;},disconnect(){this.disconnected=true;}});
  const context={
    createDynamicsCompressor(){const compressor=node();for(const key of ['threshold','knee','ratio','attack','release']) compressor[key]={value:0};nodes.push(compressor);return compressor;},
    createGain(){const trim={...node(),gain:{value:1}};nodes.push(trim);return trim;}
  };
  const level={};
  const path=createOutcomeDynamics(context,level);
  const [compressor,trim]=nodes;
  assert.equal(path.gain,2*10**(5/20));
  assert.equal(path.input,compressor);
  assert.equal(compressor.parent,trim);
  assert.equal(trim.parent,level);
  assert.deepEqual(['threshold','knee','ratio','attack','release'].map(key=>compressor[key].value),[-10,6,2,.01,.25]);
  assert.equal(trim.gain.value,10**(-2/20),'compensate native makeup rather than adding another boost');
  path.disconnect();assert.equal(compressor.disconnected,true);assert.equal(trim.disconnected,true);
  for(const context of [{},{createDynamicsCompressor(){throw Error('not supported');}}]) {
    const fallback=createOutcomeDynamics(context,level);
    assert.equal(fallback.input,level);
    assert.equal(fallback.gain,2);
    fallback.disconnect();
  }
  nodes.length=0;
  const failed=createOutcomeDynamics({...context,createGain(){throw Error('cannot allocate');}},level);
  assert.equal(failed.gain,2);
  assert.equal(nodes[0].disconnected,true,'clean up partially initialized processing');
});

test('only outcome music uses its boosted dynamics path through settings, repeats and fade cancellation',async t=>{
  const document=new EventTarget();
  document.hidden=false;
  document.hasFocus=()=>true;
  document.baseURI='https://game.example/';
  document.querySelector=()=>({content:'enabled'});
  const layout=new EventTarget();
  layout.matches=true;
  let context;
  class AudioParam {
    value=1;
    events=[];
    setTargetAtTime(value,time,constant) { this.value=value;this.events.push(['target',value,constant]); }
    setValueAtTime(value) { this.value=value; }
    linearRampToValueAtTime(value,time) { this.value=value;this.events.push(['ramp',value,time]); }
    cancelScheduledValues() {}
  }
  class AudioContext {
    state='running';currentTime=10;destination={};nodes=[];sources=[];compressors=[];
    constructor() { context=this; }
    createGain() {
      const node={gain:new AudioParam(),connect(parent){this.parent=parent;},disconnect(){this.disconnected=true;}};
      this.nodes.push(node);
      return node;
    }
    createMediaElementSource(element) {
      const source={element,connect(level){this.level=level;},disconnect(){this.disconnected=true;}};
      this.sources.push(source);
      return source;
    }
    createDynamicsCompressor() {
      const node={connect(parent){this.parent=parent;},disconnect(){this.disconnected=true;}};
      for(const key of ['threshold','knee','ratio','attack','release']) node[key]={value:0};
      this.compressors.push(node);return node;
    }
    async decodeAudioData(data) { return data; }
  }
  class Audio extends EventTarget {
    volume=1;paused=true;
    play() { this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve(); }
    pause() { this.paused=true; }
    removeAttribute(name) { delete this[name]; }
    load() {}
  }
  const window=new EventTarget();
  window.AudioContext=AudioContext;
  const restore=new Map();
  for (const [key,value] of Object.entries({document,window,AudioContext,Audio,location:{origin:'https://game.example'}})) {
    restore.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  t.after(()=>{
    for (const [key,descriptor] of restore) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  });
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}));
  t.mock.timers.enable({apis:['setTimeout']});
  const {enableAudio,setAudioSettings,selectMusic}=await import('../public/audio.js?outcome-gain');
  const prefs={...audioDefaults,masterVolume:60,musicVolume:75};
  enableAudio(prefs,layout);
  document.dispatchEvent(new Event('pointerdown'));
  const [master,sfx,music]=context.nodes;
  assert.equal(master.gain.value,.6);
  assert.equal(music.gain.value,.25);
  assert.equal(sfx.gain.value,.5);
  let previous;
  for (const [name,expected] of [['victory',outcomeMusicGain],['defeat',outcomeMusicGain],['pia',1],['amapolas',1],['soso',1],['zenith',1]]) {
    selectMusic(name);
    t.mock.timers.tick(820);
    if (previous) assert.equal(previous.disconnected,true);
    const source=context.sources.at(-1);
    let level=source.level;
    while(level.parent!==music) level=level.parent;
    const compressorCount=context.compressors.length;
    if (expected===1) assert.equal(source.level,level,'ordinary music bypasses compression');
    else assert.equal(source.level,context.compressors.at(-1));
    assert.equal(level.parent,music);
    assert.equal(source.element.volume,1);
    assert.equal(level.gain.value,expected,name);
    assert.deepEqual(level.gain.events.at(-1),['target',expected,.09]);
    assert.equal(source.element.loop,!['soso','zenith'].includes(name));
    const gain=()=>master.gain.value*music.gain.value*level.gain.value;
    assert.ok(Math.abs(gain()-.15*expected)<1e-12);
    setAudioSettings({...prefs,musicVolume:100});
    assert.equal(gain(),.6/3*expected);
    setAudioSettings({...prefs,muteAll:true});
    assert.equal(gain(),0);
    for (const setting of [{masterVolume:0},{musicVolume:0}]) {
      setAudioSettings({...prefs,...setting});
      assert.equal(gain(),0);
    }
    setAudioSettings(prefs);
    source.element.dispatchEvent(new Event('ended'));
    assert.equal(level.gain.value,expected,'repeat/rotation keeps the cue gain');
    selectMusic('interrupted-transition');
    assert.deepEqual(level.gain.events.at(-1),['ramp',0,10.8]);
    selectMusic(name);
    assert.equal(context.sources.at(-1),source,'return during fade reuses the same track');
    assert.deepEqual(level.gain.events.at(-1),['target',expected,.08]);
    t.mock.timers.tick(820);
    assert.equal(context.sources.at(-1),source);
    assert.equal(context.compressors.length,compressorCount,'settings and same-track resumes keep the processing graph');
    previous=source;
  }
  layout.matches=false;layout.dispatchEvent(new Event('change'));
  assert.equal(context.sources.at(-1).element.paused,true);
  const count=context.sources.length;
  selectMusic('victory');
  assert.equal(context.sources.length,count,'mobile layout still does not start music');
  layout.matches=true;layout.dispatchEvent(new Event('change'));
  const input=context.sources.at(-1).level;
  assert.equal(input,context.compressors.at(-1));
  assert.equal(input.parent.parent.gain.value,outcomeMusicGain);
});


test('shared pings play in an unfocused game and respect mute and sound effects volume', async t=>{
  const played=[];
  const document=new EventTarget();
  document.hidden=true;
  document.hasFocus=()=>false;
  class AudioContext {
    state='running';
    currentTime=0;
    destination={};
    createGain() {
      return {connect(){},gain:{setTargetAtTime(){}}};
    }
    createBufferSource() {
      return {connect(){},start(){played.push(this.buffer);}};
    }
    async decodeAudioData(data) { return data; }
  }
  t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:async()=>url.pathname.split('/').at(-1)}));
  const window=new EventTarget();
  window.AudioContext=AudioContext;
  const restore=new Map();
  for (const [key,value] of Object.entries({document,window,AudioContext})) {
    restore.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  t.after(()=>{
    for (const [key,descriptor] of restore) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  });
  const {enableAudio,setAudioSettings,sound}=await import('../public/audio.js?unfocused-ping');
  enableAudio(audioDefaults,{matches:false,addEventListener(){}});
  document.dispatchEvent(new Event('pointerdown'));
  sound('hover');
  sound('ping');
  sound('ping');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(played,['ping.wav','ping.wav']);
  for (const preference of [{muteAll:true},{sfxVolume:0},{masterVolume:0}]) {
    setAudioSettings({...audioDefaults,...preference});
    sound('ping');
  }
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(played.length,2);
});

test('zero damage contacts have a hit sound and keep the blocked cue distinct',()=>{
  assert.equal(soundFor({mode:'hp',art:[{hit:true,amount:0}]}),'zero-hit');
  assert.equal(soundFor({mode:'hp',art:[{hit:true,amount:0,blocked:true}]}),'block');
  assert.equal(soundFor({mode:'hp',art:[{hit:false,amount:0}]}),undefined);
});

test('each existing enemy death animation has a matching sound',async()=>{
  const {enemyDeathStyle}=await import('../public/enemy-death.js');
  const from='target:enemy-test';
  const cases=[
    [1,true,null,'death-attack-light'],
    [10,true,null,'death-attack-medium'],
    [30,true,null,'death-attack-heavy'],
    [50,true,null,'death-attack-burst'],
    [1,false,null,'death-ability'],
    [1,false,'bleed','death-bleed'],
    [1,false,'poison','death-poison']
  ];
  for(const [amount,hit,status,cue] of cases){
    const event={mode:'hp',from,art:[{previous:1,hp:0,amount,hit,
      ...(status?{damageParts:[{type:status,amount}]}:{})}]};
    assert.equal(enemyDeathCue(enemyDeathStyle([event],from)),cue);
    assert.equal((await readFile(new URL('../public/sounds/'+cue+'.wav',import.meta.url))).toString('ascii',8,12),'WAVE');
  }
});
