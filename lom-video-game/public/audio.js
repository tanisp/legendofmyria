// Playback is local to this browser. No audio state is sent with a run.
import { negativeTokens } from './content.js?v=v449';

export const audioDefaults={masterVolume:100,sfxVolume:50,musicVolume:50,muteAll:false};
export const trackFor=(screen,phase,act)=>{
  if (screen!=='run') return 'pia';
  if (phase==='combat') return act===4?'no':'soso';
  return ['rewards','formation','map'].includes(phase)?'amapolas':'pia';
};
export function soundFor({mode,art=[],from,to}) {
  const item=art[0]??{};
  switch(mode){
    case 'attack': case 'sword-attack':
      if (!item.empty&&item.anchors?.length)
        return Math.max(0,...Object.values(item.attackValues??{}))>=10?'heavy-throw':'light-throw';
      break;
    case 'hp': {
      if (item.hp>item.previous) return 'buff';
      const amount=item.amount??item.previous-item.hp;
      if (amount>0) return amount>=30?'heavy-hit':amount>=10?'medium-hit':'light-hit';
      break;
    }
    case 'gain': return negativeTokens.includes(item.name)?'debuff':'buff';
    case 'curse': return 'debuff';
    case 'energy-activate': return 'energy';
    case 'energy-gain': if (item.activated) return 'energy'; break;
    case 'hero-move': case 'push-move': case 'relocate': case 'enemy-advance':
    case 'summon-shift': case 'death-advance': return 'slide';
    case 'play-stage': return 'play';
    case 'deal': if (to?.startsWith('hand:')||to?.startsWith('energy:')) return 'draw'; break;
    case 'reward-deal': return 'draw';
    case 'cleanup-hand': case 'cleanup-played': case 'hand-to-pile': return 'transfer';
    case 'move': if (from?.startsWith('energy:')) return 'transfer'; break;
  }
}

let prefs=audioDefaults,ctx,master,sfx,music,track,wanted,fadeTimer;
const buffers=new Map(),last=new Map();
const volume=value=>Math.min(100,Math.max(0,Number(value)||0))/100;
function gain(parent) {
  const node=ctx.createGain();
  node.connect(parent);
  return node;
}
export function setAudioSettings(settings) {
  prefs=settings;
  if (!ctx) return;
  master.gain.setTargetAtTime(prefs.muteAll?0:volume(prefs.masterVolume),ctx.currentTime,.008);
  music.gain.setTargetAtTime(volume(prefs.musicVolume),ctx.currentTime,.012);
  sfx.gain.setTargetAtTime(volume(prefs.sfxVolume),ctx.currentTime,.008);
  syncTrack();
}
function buffer(name){
  if (!buffers.has(name)) buffers.set(name,fetch(new URL('./sounds/'+name+'.wav',import.meta.url))
    .then(response=>{if(!response.ok) throw Error(name);return response.arrayBuffer()})
    .then(data=>ctx.decodeAudioData(data)).catch(()=>{buffers.delete(name);return null}));
  return buffers.get(name);
}
export function enableAudio(settings) {
  prefs=settings;
  function unlock(){
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx=new AudioContext();
      master=gain(ctx.destination);sfx=gain(master);music=gain(master);
      setAudioSettings(prefs);
      for (const name of ['confirm','back','transition','draw','play','transfer','energy','slide',
          'light-throw','heavy-throw','light-hit','medium-hit','heavy-hit','buff','debuff']) buffer(name);
    }
    if (ctx.state!=='running') ctx.resume().catch(()=>{});
    if (track?.element.paused&&!track.element.error) track.element.play().catch(()=>{});
  }
  for (const type of ['pointerdown','touchend','keydown','click']) document.addEventListener(type,unlock,true);
}
export function sound(name) {
  if (!ctx||!name||prefs.muteAll||!prefs.sfxVolume||!prefs.masterVolume||document.hidden) return;
  const now=performance.now();
  if (now-(last.get(name)??-Infinity)<(name==='draw'?55:45)) return;
  last.set(name,now);
  buffer(name).then(data=>{
    if (!data||performance.now()-now>350||prefs.muteAll||document.hidden) return;
    const source=ctx.createBufferSource();
    source.buffer=data;
    source.connect(sfx);
    source.start();
  });
}

export function selectMusic(name) {
  if (wanted===name) return;
  wanted=name;
  syncTrack();
}
function syncTrack(){
  if (!ctx||!wanted||!document.querySelector('meta[name="myria-music"]')) return;
  if (track?.name===wanted) {
    if (fadeTimer) {
      clearTimeout(fadeTimer);fadeTimer=null;
      track.level.gain.cancelScheduledValues(ctx.currentTime);
      track.level.gain.setTargetAtTime(1,ctx.currentTime,.08);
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
      old.element.pause();old.element.removeAttribute('src');old.element.load();
      old.source.disconnect();old.level.disconnect();
      track=null;fadeTimer=null;syncTrack();
    },820);
    return;
  }
  if (prefs.muteAll||!prefs.masterVolume||!prefs.musicVolume) return;
  // Recordings are hosted separately from source and downloadable builds.
  const element=new Audio();
  element.loop=true;
  element.src=new URL('./music/'+wanted+'.mp3',document.baseURI).href;
  const level=gain(music);
  level.gain.value=0;
  const source=ctx.createMediaElementSource(element);
  source.connect(level);
  track={name:wanted,element,source,level};
  element.addEventListener('playing',()=>{
    if (track?.element===element&&!fadeTimer) level.gain.setTargetAtTime(1,ctx.currentTime,.09);
  },{once:true});
  element.play().catch(()=>{});
}
