// Playback is local to this browser. No audio state is sent with a run.
import { heroSlot, negativeTokens } from './content.js?v=v449';
import { createOutcomeDynamics } from './outcome-dynamics.js?v=v699';

export const audioDefaults={masterVolume:100,sfxVolume:50,musicVolume:50,muteAll:false};
const confirmations=new Set(['begin','new-confirm','advance-rewards','end','travel','effect','hallway','lose-relic',
  'online-start','online-enter','online-join-listed','online-join-guest','online-kick','online-leave']);
export function buttonSound(action) {
  if (/^(back|cancel|close|menu$|dismiss)/.test(action)||action==='new-cancel'||action==='online-unready') return 'back';
  if (/^(online-)?confirm-/.test(action)||confirmations.has(action)) return 'confirm';
  return 'click';
}
export const trackFor=(screen,phase,act,resultRecapPhase)=>{
  if (screen==='stats'&&(resultRecapPhase==='victory'||resultRecapPhase==='defeat')) return resultRecapPhase;
  if (screen!=='run') return 'pia';
  if (phase==='victory') return 'victory';
  if (phase==='defeat') return 'defeat';
  if (phase==='combat') return act===4?'zenith':'soso';
  return ['rewards','formation','map'].includes(phase)?'amapolas':'pia';
};
export const heroicFlipMs=250;
// Energy passives also pulse without upgrading. Only flag a real change of face.
export function heroicCue(event,before,after) {
  if (event.mode!=='card-trigger'||!event.from?.startsWith('energy:')) return event;
  const [,seat,key]=event.from.split(':');
  const source=battle=>battle?.heroes[seat]?.energy.find(card=>card.key===Number(key)&&card.type==='heroic');
  return source(before)?.upgraded===false&&source(after)?.upgraded?{...event,heroicUpgrade:true}:event;
}
const attackDeathCues=['death-attack-light','death-attack-medium','death-attack-heavy','death-attack-burst'];
const otherDeathCues={ability:'death-ability',bleed:'death-bleed',poison:'death-poison'};
export function enemyDeathCue({cause,tier}) {
  return cause==='attack'?attackDeathCues[tier]:otherDeathCues[cause];
}

export function soundFor({mode,art=[],from,to,heroicUpgrade},heroCount) {
  const item=art[0]??{};
  switch(mode){
    case 'attack': case 'sword-attack':
      if (item.empty&&from?.startsWith('intention:')&&(heroCount===1||heroCount===2)) return 'transfer';
      if (!item.empty&&item.anchors?.length)
        return Math.max(0,...Object.values(item.attackValues??{}))>=10?'heavy-throw':'light-throw';
      break;
    case 'dodge': return 'dodge';
    case 'hp': {
      if (item.blocked) return 'block';
      if (item.hp>item.previous) return 'heal';
      const amount=item.amount??item.previous-item.hp;
      if (amount>0) return amount>=30?'heavy-hit':amount>=10?'medium-hit':'light-hit';
      if (amount===0&&item.hit) return 'zero-hit';
      break;
    }
    case 'gain': return negativeTokens.includes(item.name)?'debuff':'buff';
    case 'curse': return 'debuff';
    case 'energy-activate': return 'energy';
    case 'card-trigger': if (heroicUpgrade) return 'buff'; break;
    case 'energy-gain':
      if (item.previousImage) return 'debuff';
      if (item.activated) return 'energy';
      break;
    case 'hero-move': case 'push-move': case 'relocate': case 'enemy-advance':
    case 'summon-shift': case 'death-advance': return 'slide';
    case 'deal':
      if (to?.startsWith('intention:')) return 'transfer';
      if (to?.startsWith('hand:')||to?.startsWith('energy:')) return 'draw'; break;
    case 'reward-deal': return 'draw';
    case 'shuffle': case 'shuffle-intention': return 'shuffle';
    case 'cleanup-hand': case 'cleanup-played': case 'hand-to-pile': return 'transfer';
    case 'move': if (from?.startsWith('energy:')) return 'transfer'; break;
  }
}

export function rewardSound(previous,next) {
  if (!previous||previous.phase!==next.phase||previous.depth!==next.depth) return;
  if (next.phase==='formation') {
    if (next.party.some((hero,i)=>heroSlot(next.party,hero)!==heroSlot(previous.party,previous.party[i]))) return 'slide';
    return;
  }
  if (next.phase!=='rewards'||!previous.reward.locked||!next.reward.locked) return;
  for (const [seat,tasks] of next.reward.tasks.entries()) {
    const before=previous.reward.tasks[seat];
    if (tasks.length>=before.length) continue;
    const removed=before.find((virtue,i)=>virtue!==tasks[i]);
    return removed==='Refine'?'debuff':'buff';
  }
}

const rotations={soso:['soso','god-damn','drive-thru'],zenith:['no','momento','frank']};
let prefs=audioDefaults,ctx,master,sfx,pingOutput,music,track,wanted,fadeTimer;
const buffers=new Map(),last=new Map();
const volume=value=>Math.min(100,Math.max(0,Number(value)||0))/100;
function gain(parent) {
  const node=ctx.createGain();
  node.connect(parent);
  return node;
}
function updateMaster(){
  if (!master) return;
  const silent=prefs.muteAll||document.hidden||!document.hasFocus();
  master.gain.setTargetAtTime(silent?0:volume(prefs.masterVolume),ctx.currentTime,.008);
}
export function setAudioSettings(settings) {
  prefs=settings;
  if (!ctx) return;
  updateMaster();
  pingOutput.gain.setTargetAtTime(prefs.muteAll?0:volume(prefs.masterVolume)*volume(prefs.sfxVolume),ctx.currentTime,.008);
  music.gain.setTargetAtTime(volume(prefs.musicVolume)/3,ctx.currentTime,.012);
  sfx.gain.setTargetAtTime(volume(prefs.sfxVolume),ctx.currentTime,.008);
  syncTrack();
}
function buffer(name){
  if (!buffers.has(name)) buffers.set(name,fetch(new URL('./sounds/'+name+'.wav',import.meta.url))
    .then(response=>{if(!response.ok) throw Error(name);return response.arrayBuffer()})
    .then(data=>ctx.decodeAudioData(data)).catch(()=>{buffers.delete(name);return null}));
  return buffers.get(name);
}
let musicLayout;
export function enableAudio(settings,desktopLayout) {
  musicLayout=desktopLayout;
  musicLayout.addEventListener('change',syncTrack);
  prefs=settings;
  window.addEventListener('blur',updateMaster);
  window.addEventListener('focus',updateMaster);
  document.addEventListener('visibilitychange',updateMaster);
  function unlock(){
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx=new AudioContext();
      master=gain(ctx.destination);sfx=gain(master);music=gain(master);pingOutput=gain(ctx.destination);
      setAudioSettings(prefs);
      for (const name of ['confirm','click','back','transition','draw','shuffle','play','transfer','energy','slide',
          'light-throw','heavy-throw','zero-hit','light-hit','medium-hit','heavy-hit','buff','heal','debuff','block','dodge','hex','hover','ping','boss-thud',
          ...attackDeathCues,...Object.values(otherDeathCues)]) buffer(name);
    }
    if (ctx.state!=='running') ctx.resume().catch(()=>{});
    if (track?.element.paused&&!track.element.error) track.element.play().catch(()=>{});
  }
  for (const type of ['pointerdown','touchend','keydown','click']) document.addEventListener(type,unlock,true);
}
export function sound(name,multiplier=1) {
  const ping=name==='ping';
  if (!ctx||!name||prefs.muteAll||!prefs.sfxVolume||!prefs.masterVolume||
      !ping&&(document.hidden||!document.hasFocus())) return;
  const now=performance.now();
  const interval=ping?0:name==='hover'?80:name==='draw'?55:name==='hex'?15:45;
  if (now-(last.get(name)??-Infinity)<interval) return;
  last.set(name,now);
  buffer(name).then(data=>{
    if (!data||performance.now()-now>(ping?3000:350)||prefs.muteAll||
        !ping&&(document.hidden||!document.hasFocus())) return;
    const source=ctx.createBufferSource();
    source.buffer=data;
    const output=ping?pingOutput:sfx;
    if (multiplier===1) source.connect(output);
    else {
      const cue=gain(output);
      cue.gain.value=multiplier;
      source.connect(cue);
      source.onended=()=>cue.disconnect();
    }
    source.start();
  });
}

export function soundtrackBase(setting,documentURL) {
  return setting==='enabled'?new URL('./music/',documentURL):new URL(setting,documentURL);
}

export function selectMusic(name) {
  if (wanted===name) return;
  wanted=name;
  syncTrack();
}
function stopTrack(old){
  old.element.pause();old.element.removeAttribute('src');old.element.load();
  old.source.disconnect();old.dynamics?.disconnect();old.level.disconnect();
  track=null;fadeTimer=null;
}
function syncTrack(){
  if (!musicLayout?.matches) {
    clearTimeout(fadeTimer);
    if (track) stopTrack(track);
    return;
  }
  const soundtrack=document.querySelector('meta[name="myria-music"]')?.content;
  if (!ctx||!wanted||!soundtrack) return;
  if (track?.name===wanted) {
    if (fadeTimer) {
      clearTimeout(fadeTimer);fadeTimer=null;
      track.level.gain.cancelScheduledValues(ctx.currentTime);
      track.level.gain.setTargetAtTime(track.gain,ctx.currentTime,.08);
    }
    return;
  }
  if (track) {
    if (fadeTimer) return;
    const old=track;
    old.level.gain.cancelScheduledValues(ctx.currentTime);
    old.level.gain.setValueAtTime(old.level.gain.value,ctx.currentTime);
    old.level.gain.linearRampToValueAtTime(0,ctx.currentTime+.8);
    fadeTimer=setTimeout(()=>{
      stopTrack(old);
      syncTrack();
    },820);
    return;
  }
  if (prefs.muteAll||!prefs.masterVolume||!prefs.musicVolume) return;
  // Recordings are hosted separately from source and downloadable builds.
  const element=new Audio();
  const base=soundtrackBase(soundtrack,document.baseURI);
  if (base.origin!==location.origin) element.crossOrigin='anonymous';
  const songs=rotations[wanted]??[wanted];
  let index=0;
  element.loop=songs.length===1;
  const playSong=()=>{
    element.src=new URL(songs[index]+'.mp3',base).href;
    element.play().catch(()=>{});
  };
  const level=gain(music);
  level.gain.value=0;
  const dynamics=wanted==='victory'||wanted==='defeat'?createOutcomeDynamics(ctx,level):null;
  const source=ctx.createMediaElementSource(element);
  source.connect(dynamics?.input??level);
  track={name:wanted,element,source,level,dynamics,gain:dynamics?.gain??1};
  element.addEventListener('playing',()=>{
    if (track?.element===element&&!fadeTimer) level.gain.setTargetAtTime(track.gain,ctx.currentTime,.09);
  });
  element.addEventListener('ended',()=>{
    if (track?.element!==element||fadeTimer) return;
    index=(index+1)%songs.length;
    level.gain.cancelScheduledValues(ctx.currentTime);
    level.gain.value=0;
    playSong();
  });
  playSong();
}
