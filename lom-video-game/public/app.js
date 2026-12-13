import { resultArtController } from './result-art.js';
import { routeVotePercent, tallyRouteBallots } from './route-vote.js?v=v660';
import { multiplayerName, playerNameLimit } from './player-name.js';
import { watchRoom } from './room-socket.js?v=v646';
import { audioDefaults, buttonSound, enableAudio, setAudioSettings, selectMusic, trackFor, sound, soundFor, rewardSound, heroicCue, heroicFlipMs, enemyDeathCue } from './audio.js?v=v699';
import { enemyDeathStyle } from './enemy-death.js?v=v614';
import { captureMapTravel, playMapReveal, playMapTravel, playRouteRoll } from './map-motion.js?v=v699';
import { planRewardMotion, captureRewardCards, captureRewardView, playRewardMotion, playFormationSlide } from './reward-motion.js?v=v700';
import { captureCombatAnchors, playCombatMotion, prepareCombatAttacks, releaseCombatAttacks, playRewardDeal, playCampfireRest, planCombatIntro, syncBossEntrance, playPhaseTransition, playCombatEnd, pendingIntentions, pendingTraps, stopCombatMotion, setSlowMotion, motionTime, animateMotion, combatPlaybackRemaining, turnPlaybackRemaining, combatTurnOnScreen, syncIntentionPresentation, syncSummonPresentation, syncBoardMovement, syncFlipPresentation, syncPlayedAbilityMotion, repositionPlayedAbilities, promoteSpotlight, syncBattlefieldHoverMotion, paintEnemyDotWarning } from './combat-motion.js?v=v705';
import { debugPanel } from './debug-panel.js?v=v500';
import * as access from './access.js?v=1.60';
import { accountSettingsMarkup, wireAccountSettings } from './account-settings.js?v=v579';
import { onlineRequest, onlineRoomUpdates, onlineActionId, copyOnlineLink, roomInviteURL, submitOnlineAction, multiplayerDiagnostics, lobbyMarkup, onlineConnection, signInForm, joinForm, openLobbiesMarkup, canCloseHostedLobby, websiteHosting, onGameWebsite, readDirectLobbies } from './online-lobby.js?v=v663';
import { onlineProtocol } from './online-protocol.js';
import { formatGameVersion, groupPatchNotes, patchNotes, patchTags } from './patch-notes.js?v=v705';
import { cardHoverHelp } from './card-hover-help.js?v=v670';
import { adventureLogSections, isRunDevice, keepRunHistory, onlineAccountSeat, restoreHistoricalAttackCredit, restoreTidecallerRecap, runDevices, secondHeroicEnergyHero, summarizeRun } from './run-history.js?v=v672';
import { mergeHistoricalRedDraws, restoreHistoricalRedDraws } from './red-draw-history.js?v=v516';
import { parseSeed } from './seed.js';
import { createCampfireReminder, partyHealth } from './campfire-reminder.js';
import { attachCampfireReminder } from './campfire-reminder-view.js';
import { playback, recordDecision, replayRecapBadge, retainRecordedReplay, startReplay, withoutReplayEvidence } from './run-replay.js?v=v698';
import { replayView } from './replay-view.js?v=v449';
import { abilityTypeHelp, playerReference } from './player-reference.js?v=v634';
import { heroArt } from './hero-art.js?v=v533';
import { assignEnemyArt, chosenEnemyArt, localModPresentation, modLibraryPreference, readModFolder, readModLibrary } from './local-mods.js?v=v645';
import { loadImportedRuns, loadStoredRuns, removeStoredRun, storeImportedRuns, storeRun } from './history-storage.js?v=v698';
import { readRunHistoryExport } from './history-validation.js?v=v538';
import { glossaryResults, glossaryTabs, glossaryView } from './glossary.js?v=v556';
import { allOnlineMode, filterRuns, heroPerformance, statsTabs, statsView } from './stats-view.js?v=v678';
import { debugPile } from './debug-rules.js?v=v500';
import { cards, heroes, heroColors, mainDeck, relicDeck, relics, locations, enemies, encounters, encounterName, encounterLabel, regions, heroSlots, heroSlot, heroSlotLabel, ranks, ranges, virtues, virtueFace, faceURL, enemyTrayURL } from './content.js?v=v670';
import { point,heroRank,enemySlot,enemyRank,locationSlot,intentionPile,rewardPair,mapHex,mapCampfire,mapCard } from './board-layout.js?v=v451';
import { abilityArt, actorArt, effectSource, enemyArt, enemyCardArt, energyArt, intentionArt, tokenArt } from './visual-events.js?v=v449';
import { adventureActNumber, heroRunAspects, phaseTimeLabels, phaseTimeRows, summarizePhaseTiming, trackPhaseTiming } from './run-stats.js?v=v674';
import { abilitiesOnActivate } from './effects-2027.js?v=v667';
import { imageReady, artFallback, afterImagePaint } from './image-readiness.js';
import { prepareSceneView } from './combat-art-ready.js?v=v702';
import { rewardArtWindow, attackFamilies } from './scene-art.js';
import { runArtPreloader } from './run-art-preload.js?v=v700';
import { nearbyHeroes } from './effect-runtime.js?v=v705';
const supportsActivation = id => Boolean(abilitiesOnActivate[id]);
import { protectedByBarricade, createRun, difficultyModifierIds, startingLoadout, startingEnemies, dispatch, availableNodes, rewardOptions, rewardVirtueRack, completedRewardAction, holdRewardAdvanceAfterUndo, describeCard, combatTargets, cardCost, playability, cardConditionReady, energyConditionReady, canMoveHero, incomingDamage, enemyStartDamage, intentionAttackValues, supply, maximumX, canBatchActivate, canDowngradeHeroicEnergy, curseCardsRemaining, restoreBattleState, forecastCard, effectChoiceSignature, enemyPromptLabel, cardTargetPrompt, tidecallerEaseChoice, canReady, isProceed, readinessVote, unchangedRewardVotes, planEndTurn, heroTurnOpen, canPushEnemy, resolvingCards, effectChoiceCard, darkPhantasm, campfireNeedsHealing, canAutoReady, saveVersion, heroHP } from './engine.js?v=v705';

const root = document.querySelector('#app');
const combatChoiceLayer=document.createElement('div');
combatChoiceLayer.className='combat-choice-layer';
const cardSpotlight=document.createElement('div');
cardSpotlight.id='card-preview';
cardSpotlight.popover='manual';
cardSpotlight.setAttribute('role','dialog');
cardSpotlight.setAttribute('aria-label','Inspect card');
cardSpotlight.innerHTML=`<img alt="" draggable="false"><span class="discounted-cost" hidden aria-hidden="true"></span>
  <button type="button" class="btn spotlight-arrow" data-spotlight-step="-1" aria-label="Previous card" hidden>‹</button>
  <button type="button" class="btn spotlight-arrow" data-spotlight-step="1" aria-label="Next card" hidden>›</button>`;
document.body.append(cardSpotlight);
const cardSpotlightOpen=()=>cardSpotlight.matches(':popover-open');
const {offlineDownload=false}=access;
const playtestHistoryView=document.querySelector('meta[name="myria-playtest-history"]')!==null;
const gameBase = new URL('.',import.meta.url).pathname.slice(0,-1);
const gamePath = path => /^\/(assets|art)(\/|$)/.test(path) ? gameBase+path : path;
const localMods=localModPresentation(gameBase);
const modImage=(path,fallback=path)=>localMods.assetURL(gamePath(path),gamePath(fallback));
const modStyles={
  victory:'art/victory-screen.webp',defeat:'art/defeat-screen.webp',zenith:'art/hexes/zenith-top.png',
  'energy-gem':'art/reference/Combat_Energy_Gem.png',recap:'art/run-recap-arc.jpg',
  curse:'assets/curse',campfire:'art/campfire-screen.jpg'
};
const gameVersion = patchNotes[0].version;
const websiteHost = new URLSearchParams(location.search).get('server')==='lom';
const storageKey = key => websiteHost?'lom-host:'+key:key;
const saveKey = storageKey('myria-beta-save-v2');
const settingsKey = storageKey('myria-beta-settings');
const viewKey = storageKey('myria-beta-view');
function read(key, storage = 'localStorage') {
  try { return JSON.parse(window[storage].getItem(key)); } catch { return null; }
}
const offlineOwnerKey=storageKey('myria-offline-owner');
const legacySaveOwnerKey=storageKey('myria-legacy-save-owner');
const undoLimit=5;
let undoHistory=[];
let phaseHistory=[];
let saveIssue=false;
let offlineOwner=read(offlineOwnerKey);
const offlineSaveKey = owner => owner ? `${saveKey}:${owner}` : saveKey;
const sandboxSaveKey = owner => `myria-sandbox:${offlineSaveKey(owner)}`;
function readOfflineSave(owner=offlineOwner,sandbox=false) {
  const saved=sandbox?read(sandboxSaveKey(owner),'sessionStorage'):read(offlineSaveKey(owner));
  if (saved?.version!==saveVersion||Boolean(saved.sandbox)!==sandbox) return null;
  const {undoHistory:history,phaseHistory:phases,checkpointOnly,...run}=saved;
  restoreBattleState(run);
  const validHistory=entries=>Array.isArray(entries)?entries.slice(-undoLimit).filter(snapshot=>
    snapshot?.version===saveVersion&&snapshot.seed===run.seed&&snapshot.startedAt===run.startedAt&&
    Number.isInteger(snapshot.revision)&&snapshot.revision<run.revision&&Array.isArray(snapshot.party)):[];
  const actions=validHistory(history);
  return {run,history:actions,checkpointOnly,phases:Array.isArray(phases)?validHistory(phases):
    actions.filter((snapshot,index)=>snapshot.phase!==(actions[index+1]??run).phase)};
}
function restoreOfflineSave(saved=readOfflineSave()) {
  undoHistory=saved?.history??[];
  phaseHistory=saved?.phases??[];
  saveIssue=false;
  return saved?.run??null;
}
function offlineCheckpoint(run) {
  const {replay,visualEvents,lastCombatMotion,cardCheckpoint,combat,...checkpoint}=run;
  if (combat) checkpoint.combat={...combat,motionEvents:[]};
  else if (combat===null) checkpoint.combat=null;
  if (cardCheckpoint) checkpoint.cardCheckpoint=offlineCheckpoint(cardCheckpoint);
  return checkpoint;
}
function writeOfflineSave(owner,run,history,phases) {
  const key=run.sandbox?sandboxSaveKey(owner):offlineSaveKey(owner);
  const storage=run.sandbox?sessionStorage:localStorage;
  // Save the run and the matching undo stack together. Keep the most recent steps if storage is tight.
  for (let actions=history.length, checkpoints=phases.length; actions||checkpoints;) {
    try {
      storage.setItem(key,JSON.stringify({...run,undoHistory:actions?history.slice(-actions):[],
        phaseHistory:checkpoints?phases.slice(-checkpoints):[]}));
      return;
    } catch (error) {
      if (error.name!=='QuotaExceededError') throw error;
      if (actions>1||(actions&&checkpoints)) actions=Math.floor(actions/2);
      else if (checkpoints) checkpoints=Math.floor(checkpoints/2);
      else actions=0;
    }
  }
  try { storage.setItem(key,JSON.stringify(run)); return; }
  catch (error) {
    if (error.name!=='QuotaExceededError') throw error;
  }
  if (run.replay?.frames.some(frame=>frame.evidence)) {
    try { storage.setItem(key,JSON.stringify({...run,replay:withoutReplayEvidence(run.replay)})); return; }
    catch (error) { if (error.name!=='QuotaExceededError') throw error; }
  }
  storage.setItem(key,JSON.stringify({...offlineCheckpoint(run),checkpointOnly:true}));
}
function clearSandboxSave() {
  try { sessionStorage.removeItem(sandboxSaveKey(offlineOwner)); } catch {}
}
const savedSandbox=read(viewKey,'sessionStorage')?.sandbox===true?readOfflineSave(offlineOwner,true):null;
let state = restoreOfflineSave(savedSandbox??readOfflineSave());
const onlineQuery = new URLSearchParams(location.search);
const localHostingOnly=onGameWebsite()&&Boolean(document.querySelector('meta[name="lom-local-only"]'));
if (localHostingOnly&&new URLSearchParams(location.search).has('link-history')) {
  location.replace(new URL('./history-link.html',import.meta.url));
}
const localStart=localHostingOnly&&onlineQuery.has('host');
const localJoin=localHostingOnly&&(onlineQuery.has('room')||onlineQuery.has('online'));
if (localHostingOnly) {
  for (const key of ['room','online','host']) onlineQuery.delete(key);
}

let accountMode='login';
let activeLobbyToClose=null;
const online = {connection:'checking',user:null,rooms:[],lobbies:[],lobbyStatus:'',hostLobby:null,room:null,hosting:onlineQuery.has('host'),resuming:false,invite:onlineQuery.get('room')??'',joining:false,joinChoice:null,busy:false};
const canUseMods=()=>!offlineDownload&&online.user?.creator===true;
const modsAccount=()=>canUseMods()?(online.user.studio?'studio:':'player:')+online.user.name:null;
let modOwner=null;
let modLibrary,modArtRevision=0;

function applyLocalMods() {
  modArtRevision++;
  localMods.apply(modLibrary?.mods.filter(mod=>modLibrary.enabled.has(mod.id))??[]);
  for (const [name,path] of Object.entries(modStyles)) {
    const original=gamePath('/'+path);
    const source=modImage('/'+path);
    if (source===original) root.style.removeProperty('--mod-'+name);
    else root.style.setProperty('--mod-'+name,`url("${source}")`);
  }
  if (menuBackdrop) delete menuBackdrop.dataset.source;
}

async function restoreModLibrary(library,preference) {
  if (!preference) return;
  library.enabled=new Set(preference.enabled);
  library.handle=preference.handle;
  library.name=preference.name;
  if (library.handle&&await library.handle.queryPermission({mode:'read'})==='granted') {
    Object.assign(library,await readModFolder(library.handle));
  } else if (library.name) {
    library.notice=library.handle?'Allow folder access to reload your mods.':'Choose the folder again to reload your mods.';
  }
}

function emptyModLibrary() {
  return {mods:[],errors:[],enabled:new Set(),busy:true};
}

function syncModsAccount() {
  const owner=modsAccount();
  if (owner===modOwner) return;
  modOwner=owner;
  localMods.release();
  modLibrary=owner?emptyModLibrary():null;
  applyLocalMods();
  if (!owner) {
    if (panel==='mods') panel=null;
    return;
  }
  const library=modLibrary;
  void modLibraryPreference(owner).then(preference=>restoreModLibrary(library,preference)).catch(()=>{
    library.notice='Could not reload the mods folder. Choose it again to reconnect.';
  }).finally(()=>{
    if (library!==modLibrary||modsAccount()!==owner) return;
    library.busy=false;
    applyLocalMods();
    render();
  });
}

async function restoreStartupMods(owner,session,preference) {
  const library=emptyModLibrary();
  // Read the folder while the account session is resolving. Apply only for the confirmed Creator.
  await Promise.all([session,restoreModLibrary(library,preference).catch(()=>{
    library.notice='Could not reload the mods folder. Choose it again to reconnect.';
  })]);
  if (modsAccount()!==owner) return;
  modOwner=owner;
  modLibrary=library;
  library.busy=false;
  applyLocalMods();
  if (screen!=='menu') return;
  const defaultTitle='./art/logo.png';
  const title=modImage(defaultTitle);
  const backdrop=localMods.menuBackgrounds(portraitHeroBackground())[0];
  const sources=[...(title===defaultTitle?[]:[title]),...(backdrop?[backdrop]:[])];
  await Promise.allSettled(sources.map(source=>{
    const image=new Image();
    image.src=source;
    return image.decode();
  }));
}

async function updateModLibrary(load) {
  const library=modLibrary,pickerOwner=modsAccount();
  if (!library||library.busy||!pickerOwner) return;
  library.busy=true;
  try {
    const update=await load();
    if (library!==modLibrary||modsAccount()!==pickerOwner) return;
    localMods.release();
    Object.assign(library,update,{notice:''});
    applyLocalMods();
    await saveModLibrary();
  } catch (error) {
    if (error.name!=='AbortError') library.notice='Could not read the mods folder. Choose it again to reconnect.';
  } finally {
    library.busy=false;
    if (library===modLibrary&&modsAccount()===pickerOwner) render();
  }
}

async function saveModLibrary() {
  const library=modLibrary,owner=modsAccount();
  if (!library||!owner) return;
  try {
    await modLibraryPreference(owner,{handle:library.handle,name:library.name,enabled:[...library.enabled]});
  } catch {
    if (library===modLibrary) {
      library.notice='Folder settings could not be saved for the next visit.';
      if (panel==='mods') render();
    }
  }
}

function refreshEnabledMods() {
  applyLocalMods();
  void saveModLibrary();
  render();
}

function chooseModsFolder() {
  if (!canUseMods()||panel!=='mods'||modLibrary?.busy) return;
  if (!window.showDirectoryPicker) return root.querySelector('[data-mod-folder]').click();
  return updateModLibrary(async()=>{
    const previous=modLibrary;
    const handle=await window.showDirectoryPicker({id:'myria-mods',mode:'read'});
    const sameFolder=previous.handle?await handle.isSameEntry(previous.handle):handle.name===previous.name;
    return {...await readModFolder(handle),handle,name:handle.name,
      enabled:sameFolder?previous.enabled:new Set()};
  });
}

function reloadModsFolder() {
  if (!canUseMods()||panel!=='mods') return;
  const handle=modLibrary?.handle;
  if (!handle) return chooseModsFolder();
  return updateModLibrary(async()=>{
    if (await handle.requestPermission({mode:'read'})!=='granted') throw Error('Permission denied.');
    return readModFolder(handle);
  });
}

async function openModsFolder() {
  if (!canUseMods()||panel!=='mods'||modLibrary?.busy||!modLibrary?.name) return;
  const library=modLibrary;
  const {handle}=library;
  if (!handle||!window.showDirectoryPicker) return root.querySelector('[data-mod-browse]').click();
  try {
    await window.showDirectoryPicker({id:'myria-mods-browse',startIn:handle,mode:'read'});
  } catch (error) {
    if (error.name==='AbortError'||library!==modLibrary) return;
    library.notice='Could not open the folder browser. Use Choose Folder to reconnect.';
    if (panel==='mods') render();
  }
}

let onlineSessionRequest;
const inRoom = () => Boolean(online.room?.run);
const mayStartSandbox=()=>!inRoom();
const canDebugRun=()=>!inRoom()&&state?.sandbox===true;
const canLead = () => !inRoom() || online.room.seat===0;
let localVotes={ready:[],travel:null};
let localEndChoice=null;
const travelVote=(room,seat)=>room.travelBallots?room.travelBallots[seat]??null:room.travelProposal??null;
const votes=()=>inRoom()?{ready:online.room.ready,travel:travelVote(online.room,activeHero)}:localVotes;
const isReady=(index=activeHero)=>{
  if (state?.phase==='rewards') {
    if (state.reward.locked) return !state.reward.tasks[index]?.length;
    if (state.party.length>1) return canReady(state,index,{type:'claim'});
  }
  return votes().ready.includes(index);
};
const cooperative=()=>state.party.length>1||inRoom();
const localParty=()=>state.party.length>1&&!inRoom();
const usesReady=command=>cooperative()&&!['claim','continue'].includes(command.type)&&!(localParty()&&command.type==='travel');
const waitingOnChoice = () => !combatPresentationPending()&&Number.isInteger(state.combat?.waitingFor);
const combatCardPlayBlocked = () => turnPresentationPending()||!heroTurnOpen(state)||Boolean(pendingXPlay||localEndChoice);
const combatActionsBlocked = () => combatCardPlayBlocked()||Boolean(!inRoom()&&state.combat?.prompt);
function combatPlanningState() {
  return state.combat?.prompt?{...state,combat:{...state.combat,prompt:null,queue:[],contexts:{}}}:state;
}
let gameRequests=Promise.resolve(), onlineTaskFinished=null;
const submittingCards=new Map();
const spectating = () => inRoom()&&spectatedHero!==null;

const menuKeybinds = {'map-view':'mapKey',reference:'referenceKey',settings:'openSettingsKey',log:'logKey',deck:'decksKey'};
const defaultKeys = {
  proceedKey:'Enter',undoKey:'Z',cycleHeroKey:'X',zoomKey:'C',pingKey:'P',
  mapKey:'M',referenceKey:'R',openSettingsKey:'Escape',logKey:'L',decksKey:'D',
  activateCardKey:'A',activateEnergyKey:'B',toggleModsKey:'U',heroStatsKey:'O'
};
const alternateKeys = {proceedKeyAlt:'E'};
const keybindNames = Object.keys(defaultKeys);
const keybindSlots = [...keybindNames,...keybindNames.map(name=>name+'Alt')];
const keybindAction = slot => slot.replace(/Alt$/,'');
const defaultKey = slot => defaultKeys[slot]??alternateKeys[slot]??'';
const keybindsFor = name => [settings[name],settings[name+'Alt']].filter(Boolean);
const keyShortcut = name => name?keybindsFor(name).join(' '):undefined;
const keyHint = name => keybindsFor(name).join(' / ');
const matchesKey = (name,key) => Boolean(name&&keybindsFor(name).some(binding=>binding.toLowerCase()===key));
const validKeybind = (slot,key) => typeof key==='string'&&(/^(?:[A-Z0-9]|Enter)$/.test(key)||
  keybindAction(slot)==='pingKey'&&key==='Tab'||keybindAction(slot)==='openSettingsKey'&&key==='Escape');
const freeKeybind = (slot,used) => [defaultKey(slot),...'BCEGJKNOQRSTUVWY1234567890ADFHILMPXZ'].find(key=>key&&!used.has(key));
const savedSettings = read(settingsKey) ?? {};
const {endTurnKey,previewSize,cardHoverDelay,autoActivateRelics,hoverPreviewGrowth,focusHand,focusHandKey,
  mobileRewardsZoom,desktopRewardsZoom,mobileBattlefieldZoom:oldBattlefieldZoom,
  slowMode,motion,inPlayBeforeEnergy,slowPreviewSpent,instantHoverSpent,playCardKey,playCardKeyAlt,...preferences} = savedSettings;
for (const key of ['disableBattlefieldHover','lockResourceRows','focusPlay','maxHandSize','hideSpent','energyBeforeInPlay','combatPilesRight','delayHoverSpent','cardEffectPreviews',
  'handFocusKey','maxHandKey','focusPlayKey','handFocusKeyAlt','maxHandKeyAlt','focusPlayKeyAlt']) delete preferences[key];
const hoverGrowthMin=120, hoverGrowthMax=200, hoverGrowthStep=10;
const boardZoomScales = [1,1.5,2];
const desktopMapZoomScales = [1,1.25,1.5];
const desktopRewardsScales = [1,1.25,1.5];
let settings = { ...audioDefaults, scale:100, previewHelp:false, heroStats:false, hoverPiles:false, resizeResourceRows:false, battlefieldHoverGrowth:false,
  fastMode:slowMode===false, reduceAnimations:motion===false, enhanceImmersion:false,
  autoActivateEnergy:autoActivateRelics===true,
  ...(endTurnKey?{proceedKey:endTurnKey}:{}), ...preferences };
const autoReadyEnabled=()=>settings.autoReady??inRoom();
const desktopCards=matchMedia('(min-width:900px) and (pointer:fine)');
enableAudio(settings,desktopCards);
if (!Number.isInteger(settings.hoverGrowth)||settings.hoverGrowth<hoverGrowthMin||
    settings.hoverGrowth>hoverGrowthMax||settings.hoverGrowth%hoverGrowthStep) settings.hoverGrowth=160;
if (!Object.hasOwn(savedSettings,'heroStatsKey')) {
  if (settings.toggleModsKey==='O') delete settings.toggleModsKey;
  if (settings.toggleModsKeyAlt==='O') delete settings.toggleModsKeyAlt;
}
if (!savedSettings.keybindDefaultsVersion) {
  if (settings.cycleHeroKey==='Y') delete settings.cycleHeroKey;
  if (settings.zoomKey==='X') delete settings.zoomKey;
}
if ((savedSettings.keybindDefaultsVersion??0)<2) {
  if (settings.activateEnergyKey==='E') delete settings.activateEnergyKey;
  settings.keybindDefaultsVersion=2;
}
if ((savedSettings.keybindDefaultsVersion??0)<3) {
  if (settings.pingKey==='Tab') delete settings.pingKey;
  if (settings.referenceKey==='P') delete settings.referenceKey;
  settings.keybindDefaultsVersion=3;
}
const boundKeys=new Set();
for (const slot of keybindSlots) {
  const key=settings[slot];
  if (validKeybind(slot,key)&&!boundKeys.has(key)) boundKeys.add(key);
  else if (key!=='') delete settings[slot];
}
for (const slot of keybindSlots) {
  if (settings[slot]) continue;
  const alternate=slot.endsWith('Alt');
  const key=alternate?defaultKey(slot):freeKeybind(slot,boundKeys);
  if (alternate&&(settings[slot]===''||!key||boundKeys.has(key))) continue;
  settings[slot]=key;
  boundKeys.add(key);
}
const desktopLog = matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
let logDockPinned=false, logDockOpen=false, logDockScroll=0;
const showingLogDock = () => desktopLog.matches&&screen==='run'&&logDockPinned&&logDockOpen;
let desktopBattlefieldZoom = boardZoomScales[0];
let mobileBattlefieldZoom = boardZoomScales[0];
const battlefieldZoom = () => mobileRewards.matches?mobileBattlefieldZoom:desktopBattlefieldZoom;
let rewardsZoom=1;
let mapZoom=1;
let rebindingKey = null;
let screen = 'menu';
let setup = [];
let syncSetupDifficulty = true;
let playerCount = 1;
let adventureMode=localStart?'online':null;
let adventureSeed='';
let replaceAdventurePending=false;
let sandboxChoicePending=false;
let sandboxSetup=false;
let menuSection=localStart?'start':localJoin?'join':null;
let menuRoomCode='';
let menuCodeCopied=false;
let menuBackdrop=null;
let menuBackdropTimer;
const menuMotionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const resultArt=resultArtController(menuMotionPreference);
const portraitMenuLayout=matchMedia('(max-width:850px) and (orientation:portrait)');
let renderedScreen=null;
let menuNavigation=null;
let openingMenu=false;
let remoteRuns=[];
let localRuns=[];
let importedRuns=[];
let historyTransfer=false;
let historyTransferNotice='';
const historyRecordKey=run=>run.mode+':'+run.id;
let historyLoading=false;
let historyError='';
let recapSaveIssue=null;
let historyRequest=0;
let historyAccount='';
let historyAccounts=[];
let historySync=Promise.resolve();
const undoneRecaps=new Map();
let historyTab='stats';
let statsCombatAspect='average';
let statsRegion='overview';
let selectedRun=null;
let recapSeat=null;
let recapDeckSeat=null;
let recapRewardsSeat=null;
let historyListPosition=null;
let eraseRunPending=false;
let eraseRunError='';
const erasedBrowserHistory=new Map();
let currentRunRecap=null;
let resultRecapOrigin=null;
let runReplay=null;
let replayStep=0;
let statsOrder={sortKind:'',sort:'',ascending:false};
let statsUsageOrder={};
function updateStatsSort(sortKind,sort,ascending) {
  if (sortKind==='ability-usage'||sortKind==='token-usage') statsUsageOrder[sortKind]={sort,ascending};
  else statsOrder={sortKind,sort,ascending};
}
let statsFilter={sample:'all'};
let glossaryTab='all';
let glossaryQuery='';
let setupSeat = 0;
let deckHero = 0;
let sharedDeck = 'main';
let sharedDeckZone = 'draw';
let sharedDeckOpener = 'main:draw';
let activeHero = 0;
let spectatedHero = null;
let selectedCard = null;
let localQueuedPlays=[];
const combatIdentity=()=>JSON.stringify([state.seed,state.startedAt,state.node?.id,state.combat?.round]);
const queuedLocalPlays=()=>localQueuedPlays.filter(play=>play.fight===combatIdentity());
let pendingXPlay=null;
let activeDrag = null;
let keyboardReward = null;
const rewardReturns=new Map();
let backdropPress = null;
let suppressDragClick = false;
let selectedTask = null;
const rewardTypeFilters=new Map();
let panel = null;
let patchNotesFromSettings = false;
let cardInspection=null;
let pendingCampfireUse=null;
let activeCampfireUse=null;
let pendingRouteRoll=null,activeRouteRoll=null;
let pendingMapReveal=null, pendingMapTravel=null, mapPreview=null, mapPreviewControl=null, closingMapPreview=null, mapPress=null;
let error = '';
let toastMessage='', toastTimer, toastPinned=false;
let debugError = '';
const debugView = {tab:'piles',hero:0,zone:'hand',target:'hero',token:'bleed',filter:''};
let settingsSaveIssue = false;
let popupEvent = null;
const visualQueue = [];
let visualTimer;
let pendingCombatMotion=null;
let threatPlayback=null;
let autoEnergyPresentation=null;
let pendingCombatAnnouncement=null;
let combatPresentationTimer;
let pendingRewardDeal=false;
let pendingRewardMotion=null, activeRewardMotion=null;
let pendingRewardBonus=null, automaticRewardAction=null;
let pendingBattleIntro=false;
let pendingCampfireRest=null;
let pendingPhaseIntro=null;
let activePhaseIntro=null, phaseBlackout=null;
let pendingBattleResult=false;
let resultTransition=null;
let activePing;
let heardRoomPing;
let pingTimer;
let runTimer;
let runClockStarted = null;
let redStripHold=null;
let turnDividerHold=null;
let redStripAnimation=null;
let combatLayoutHold=null;
let handSlideUntil=0;
let spentReflow=null;
const heldBoardTokens=new Map();
const heldCurseCards=new Map();
const pileTransfers=new Map();

function displayedHero() {
  const battle=state?.combat;
  return inRoom() ? spectatedHero??activeHero : battle?.contexts[battle.prompt?.context]?.hero ?? activeHero;
}

function escape(text) {
  return String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
const heroPortrait = (id,variant) => {
  const {base,preferred,shipped}=heroArt(id,variant==='wide'?variant:undefined);
  return `<img src="${gamePath(shipped)}"${preferred===base?'':` data-mod-image="${gamePath(preferred)}"
    data-mod-base-image="${gamePath(base)}"`} alt="">`;
};
const button = (text, action, options = {}) => {
  const { value, css = '', disabled = false, pressed, expanded, controls, label, describedBy, tooltip, nativeTitle, ariaDisabled, proceed, rewardCard, motionSlot, targetGroup, keyshortcuts=keyShortcut(proceed?'proceedKey':menuKeybinds[action]) } = options;
  return `<button type="button" class="btn ${css}" data-act="${action}" ${value === undefined ? '' : `data-val="${escape(value)}"`}
    ${expanded===undefined?'':`aria-expanded="${expanded}"`} ${controls?`aria-controls="${escape(controls)}"`:''}
    ${targetGroup?`data-target-group="${escape(JSON.stringify(targetGroup))}"`:''} ${rewardCard?`data-reward-card="${escape(rewardCard)}"`:''} ${motionSlot?`data-motion-slot="${escape(motionSlot)}"`:''}
    ${disabled ? 'disabled' : ''} ${ariaDisabled?'aria-disabled="true"':''} ${nativeTitle?`title="${escape(nativeTitle)}"`:''} ${proceed?'data-proceed':''} ${pressed === undefined ? '' : `aria-pressed="${pressed}"`} ${label ? `aria-label="${escape(label)}"` : ''} ${describedBy?`aria-describedby="${escape(describedBy)}"`:''} ${tooltip?`data-tooltip="${escape(tooltip)}"`:''} ${keyshortcuts?`aria-keyshortcuts="${escape(keyshortcuts)}"`:''}>${text}</button>`;
};
function proceedButton(text,action,command,disabled=false) {
  const voting=usesReady(command);
  const ready=voting&&isReady()&&(command.type!=='travel'||votes().travel===command.id);
  const remind=ready&&state.party.length>1;
  const reminder=remind?button('!','ready-reminder',{
    css:'ready-reminder',label:'Remind waiting heroes',nativeTitle:'Remind waiting heroes',proceed:true
  }):'';
  return reminder+button(voting?(ready?'Unready':'Ready'):text,action,{
    value:command.id,css:ready?'unready-action':voting?'primary waiting-ready':'primary',proceed:!remind,disabled:voting?disabled||!canReady(state,activeHero,command):disabled
  });
}
const more = '<span aria-hidden="true">→</span>';
const heading = (title, subtitle = '', eyebrow = '') => `<div class="page-heading">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h1 tabindex="-1">${title}</h1>${subtitle ? `<p class="sub">${subtitle}</p>` : ''}</div>`;
const health = (hp, max = 10) => `<span class="health" aria-label="${hp} of ${max} HP"><i style="width:${100 * hp / max}%"></i><span>${hp} / ${max} HP</span></span>`;
const tokenRules = {
  strength:'Spend 1 to double the attacks on a hero’s card or all hits of one enemy attack.',
  weak:'Spend 1 to halve the applicable attack value, rounding down.',
  blind:'Spend 1 when attacking. Reveal a Main Deck card. Hit or Crit succeeds, but a target with Stealth requires Crit.',
  stealth:'Spend 1 when targeted by an attack. Hit or Crit connects. If the attacker has Blind, only Crit connects.',
  block:'Spend 1 when hit. Halve the Attack Value, rounding down. If Weak reduced the attack and the value is still above 3, Block sets it to 1 before Tough.',
  vulnerable:'Spend 1 when hit to double the Attack Value. With Strength, the bonuses add together for triple damage before Tough.',
  keen:'Add 1 to each attack per Keen. Heroes clear Keen at the start of their turn. Enemies keep it.',
  tough:'Reduce damage from each hit by 1 per Tough after other modifiers. Clear all Tough at the start of the character’s turn.',
  poison:'At the start of the character’s turn, take 1 damage per Poison.',
  bleed:'At the start of the character’s turn, take 2 damage per Bleed, then remove half of the Bleed tokens, rounding up.',
  ward:'Spend 1 to prevent one Mark, other negative token, or Curse the character would gain.',
  move:'Spend 1 during the Hero Turn, between effects, to move into an adjacent slot.',
  mark:'Spend it from the marked target when an effect calls for Mark.',
  power:'Gain or spend it when directed by a card or effect.',
  focus:'A Special Token used by card effects and costs. You can hold up to 10 Focus. It resets after combat.',
  mana:'A Special Token used by card effects and costs. You can hold up to 10 Mana. It resets after combat.'
};
function tokenHelp(id, count) {
  const name=id[0].toUpperCase()+id.slice(1);
  const label=count===undefined?name:`${name} · ${count}`;
  return Object.hasOwn(tokenRules,id)?`${label} — ${tokenRules[id]}`:label;
}
function tokens(actor, iconsOnly=false) {
  return Object.entries(actor.tokens).filter(([, count]) => count > 0)
    .map(([name, count]) => `<span class="chip token token-${name}" role="img" aria-label="${escape(name+' '+count)}"
      title="${escape(tokenHelp(name,count))}"><img src="${gamePath(`/assets/token/${name}`)}" alt=""><span>${count}</span>${iconsOnly?'':`<span class="token-name"> ${name}</span>`}</span>`).join('');
}

function boardTokens(actor,location=false) {
  const counts=Object.values(actor.tokens).filter(count=>count>0);
  if (!counts.length) return '';
  const desktopRows=Math.min(Math.ceil(counts.length/2),3);
  const maxColumns=location&&counts.length>9?4:3;
  const compactColumns=Math.min(counts.length,maxColumns,Math.max(2,Math.ceil(counts.length/2)));
  const maxDigits=String(Math.max(...counts)).length;
  return `<span class="mat-tokens${location?' location-tokens':''}" style="--token-rows:${desktopRows};--token-columns:${Math.ceil(counts.length/desktopRows)};
    --token-wide-columns:${compactColumns};--token-wide-rows:${Math.ceil(counts.length/compactColumns)};
    --token-narrow-columns:${Math.min(2,counts.length)};--token-narrow-rows:${Math.ceil(counts.length/2)};--token-digits:${maxDigits}">${tokens(actor,!location)}</span>`;
}

function presentedTokenCounts(anchor,counts) {
  const changes=heldBoardTokens.get(anchor);
  if (!changes?.length) return counts;
  const shown={...counts};
  for (const {before} of [...changes].reverse()) Object.assign(shown,before);
  return shown;
}

function updateEnemyDotWarning(piece,damage) {
  for (const badge of piece?.querySelectorAll('[data-dot-damage]')??[]) {
    badge.dataset.dotDamage=damage;
    paintEnemyDotWarning(badge,parseInt(badge.textContent,10));
  }
}

function presentedBoardTokens(anchor,actor) {
  const {focus,mana,...tokens}=presentedTokenCounts(anchor,actor.tokens);
  return {...actor,tokens};
}

function refreshCurseCounts(pile) {
  if (!state.combat) return;
  const deck=root.querySelector('.curse-tracker');
  if (deck) {
    const count=(state.curseCount??curseCardsRemaining(state))+heldCurseCards.size;
    deck.querySelector('strong').textContent=count;
    deck.setAttribute('aria-label',`Curse Deck · ${count} cards`);
  }
  refreshCombatPile(pile);
}

function shownPileCount(pile,count) {
  const pending=pileTransfers.get(pile);
  if (pending?.entries) return visiblePileCards(pending.entries).length;
  return pending?Math.max(0,count-pending.moves.reduce((sum,entry)=>sum+entry.delta,0)):count;
}

function stagePileTransfer(pile,delta,delay,card,startingEntries,sourcePile) {
  const pending=pileTransfers.get(pile)??{moves:[],entries:startingEntries?.slice()};
  const entry={delta,timer:setTimeout(()=>{
    if (pileTransfers.get(pile)!==pending) return;
    pending.moves.splice(pending.moves.indexOf(entry),1);
    if (pending.entries) {
      if (sourcePile) pending.entries.push(...(pileTransfers.get(sourcePile)?.entries??[]));
      else if (delta<0&&Number.isInteger(card?.key)) pending.entries=pending.entries.filter(entry=>entry.key!==card.key);
      else if (delta<0&&pile.startsWith('energyDeck:')) {
        const index=card?.id===undefined?0:pending.entries.indexOf(card.id);
        if (index>=0) pending.entries.splice(index,1);
      }
      else if (delta<0) pending.entries.splice(0,-delta);
      else if (card?.id) pending.entries.push({id:card.id,key:card.key});
    }
    if (!pending.moves.length) pileTransfers.delete(pile);
    refreshCombatPile(pile);
  },motionTime(delay))};
  pending.moves.push(entry);
  pileTransfers.set(pile,pending);
  refreshCombatPile(pile);
}

function refreshCombatPile(pile) {
  const trigger=root.querySelector(`[data-act="view-pile"][data-val="${CSS.escape(pile)}"]`);
  if (!trigger) return;
  const [zone,seat]=pile.split(':');
  const entries=state.combat?.heroes[Number(seat)]?.[zone];
  const current=entries?visiblePileCards(entries).length:
    (online.room?.teammateViews?.[seat]?.piles?.[zone]??0)-[...heldCurseCards.values()].filter(held=>held.pile===pile).length;
  const count=shownPileCount(pile,current);
  const label=combatPiles[zone]?.label;
  if (!label) return;
  trigger.toggleAttribute('data-preview-empty',count<=0);
  trigger.disabled=count<=0||spectating();
  trigger.setAttribute('aria-label',count>0?`${label} · ${count}`:`${label} · Empty`);
  trigger.querySelector('.pile-label').textContent=count>0?`${label} · ${count}`:label;
  trigger.querySelector('.pile-count-mobile')?.remove();
  if (count>0) trigger.insertAdjacentHTML('beforeend',`<span class="pile-count-mobile" aria-hidden="true">${count}</span>`);
  const preview=root.querySelector('#party-preview:popover-open');
  if (preview?.dataset.pile===zone&&preview.dataset.hero===seat) {
    const pinned=preview.dataset.pinned==='true';
    closePartyPreview();
    openPartyPreview(trigger,pinned);
  }
}

function shownEnergy(index,actor) {
  if (inRoom()) return {floating:actor.floating,available:energyLeft(actor)};
  const beforeAuto=autoEnergyPresentation?.meters.get(`energy-meter:${index}`);
  const value=presentedTokenCounts(`energy-meter:${index}`,beforeAuto??{floating:actor.floating,available:supply(actor)});
  return actor.infiniteEnergy?{...value,available:'∞'}:value;
}
const energyMeterLabel=(floating,available)=>`${floating} floating Energy out of ${available==='∞'?'unlimited':available} available`;

function stageBoardTokens({anchor,before,after,curse,pile},delay,animation) {
  const afterPlayback=callback=>{
    if (!animation) return setTimeout(callback,motionTime(delay));
    animation.finished.then(callback,callback);
  };
  if (curse!==undefined) {
    const entry={pile};
    heldCurseCards.set(curse,entry);
    entry.timer=afterPlayback(()=>{
      if (heldCurseCards.get(curse)!==entry) return;
      heldCurseCards.delete(curse);
      const entries=pileTransfers.get(pile)?.entries;
      if (entries&&!entries.some(card=>card.key===curse)) entries.push({id:'curse',key:curse});
      refreshCurseCounts(pile);
    });
    refreshCurseCounts(pile);
    return;
  }
  const changes=heldBoardTokens.get(anchor)??[];
  const hero=anchor.startsWith('hero:');
  const meter=anchor.startsWith('energy-meter:');
  const location=anchor==='target:location';
  const changesBoard=Object.keys(before).some(id=>id!=='focus'&&id!=='mana');
  const repaint=(resolved={})=>{
    if (meter) {
      const index=Number(anchor.split(':')[1]);
      const actor=state.combat?.heroes[index];
      const tracker=root.querySelector(`[data-motion-slot="${anchor}"]`);
      if (!actor||!tracker) return;
      const {floating,available}=shownEnergy(index,actor);
      tracker.querySelector('.energy-value').textContent=`${floating}/${available}`;
      const label=energyMeterLabel(floating,available);
      tracker.setAttribute('aria-label',tracker.matches('button')?`Activate ready Energy without activation effects. ${label}`:label);
      return;
    }
    const shell=root.querySelector(`[data-event-anchor="${CSS.escape(anchor)}"]`);
    const battle=state.combat;
    const actor=hero?battle?.heroes[Number(anchor.slice(5))]:location?battle?.location:battle?.enemies.find(enemy=>`target:${enemy.id}`===anchor);
    if (hero) {
      const trackers=presentedTokenCounts(anchor,actor??{});
      for (const id of ['focus','mana']) {
        const tracker=root.querySelector(`[data-tracker="${anchor}:${id}"]`);
        if (!tracker||trackers[id]===undefined) continue;
        tracker.querySelector('b').textContent=trackers[id];
        tracker.toggleAttribute('data-at-cap',trackers[id]>=10);
        tracker.setAttribute('aria-label',`${id==='focus'?'Focus':'Mana'} ${trackers[id]}`);
        tracker.title=tokenHelp(id,trackers[id]);
      }
    }
    if (!changesBoard) return;
    const death=document.querySelector(`.motion-death-piece[data-death-anchor="${CSS.escape(anchor)}"]`);
    const flip=document.querySelector(`.motion-flip-front[data-flip-anchor="${CSS.escape(anchor)}"]`);
    for (const target of [shell,death,flip]) {
      const mat=hero?target?.querySelector('.hero-mat'):location?target:target?.querySelector('.board-enemy-hud');
      if (!mat) continue;
      const previous=mat.querySelector(':scope > .mat-tokens');
      const fallback=actor?null:Object.fromEntries(
        Array.from(previous?.querySelectorAll('.token')??[],token=>{
          const [name,count]=token.getAttribute('aria-label').split(' ');
          return [name,Number(count)];
        })
      );
      const shownActor=presentedBoardTokens(anchor,actor??{tokens:{...fallback,...resolved}});
      const markup=boardTokens(shownActor,location);
      if (actor&&!hero&&!location&&target===shell) {
        const damage=enemyStartDamage(state,shownActor);
        updateEnemyDotWarning(shell,damage);
        if (hoverCard?.closest('[data-event-anchor]')===shell) updateEnemyDotWarning(cardHoverPreview,damage);
      }
      previous?.remove();
      if (markup) mat.insertAdjacentHTML('beforeend',markup);
      if (target===shell&&hoverCard?.closest('[data-event-anchor]')===shell) {
        const preview=cardHoverPreview?.querySelector('.hover-card-art');
        const previewMat=preview?.querySelector('.board-enemy-hud')??preview;
        previewMat?.querySelector('.mat-tokens')?.remove();
        if (markup) previewMat?.insertAdjacentHTML('beforeend',markup);
      }
    }
  };
  const step={before};
  changes.push(step);
  heldBoardTokens.set(anchor,changes);
  step.timer=afterPlayback(()=>{
    if (heldBoardTokens.get(anchor)!==changes) return;
    changes.splice(changes.indexOf(step),1);
    if (!changes.length) heldBoardTokens.delete(anchor);
    const playback=threatPlayback?.state.combat;
    const actor=hero?playback?.heroes[Number(anchor.slice(5))]:location?playback?.location:
      playback?.enemies.find(foe=>`target:${foe.id}`===anchor);
    if (actor) Object.assign(actor.tokens,after);
    repaint(after);
    if (actor) refreshThreatBadges();
  });
  repaint();
}

function stopRunCombatMotion() {
  releaseTurnDividers();
  threatPlayback=null;
  clearTimeout(autoEnergyPresentation?.timer);
  autoEnergyPresentation=null;
  combatLayoutHold?.animation.cancel();
  combatLayoutHold?.layer.remove();
  combatLayoutHold=null;
  root.querySelector('.hand-play-through')?.classList.remove('combat-layout-hidden','hand-play-through');
  for (const changes of heldBoardTokens.values()) for (const {timer} of changes) clearTimeout(timer);
  for (const {timer} of heldCurseCards.values()) clearTimeout(timer);
  heldBoardTokens.clear();
  heldCurseCards.clear();
  for (const {moves} of pileTransfers.values()) for (const {timer} of moves) clearTimeout(timer);
  pileTransfers.clear();
  stopCombatMotion();
}

function versionButton(menu = false, tooltip) {
  return button(`${menu?'<span class="diamond" aria-hidden="true"></span>':''}<span>${gameVersion}</span>`,'patch-notes',{
    css:`quiet version-entry ${menu?'eyebrow':''}`,label:`${gameVersion} patch notes`,tooltip
  });
}

function syncMenuBackdrop() {
  if (screen!=='menu') {
    clearInterval(menuBackdropTimer);
    menuBackdrop?.remove();
    menuBackdrop=null;
    return;
  }
  const animated=!settings.reduceAnimations&&!menuMotionPreference.matches;
  const animationFile=portraitMenuLayout.matches?'title-screen-mobile-animated.webp':'title-screen-animated.webp';
  const mobile=portraitHeroBackground();
  const modSlides=localMods.menuBackgrounds(mobile);
  const source=modSlides.length?`mod-slides:${mobile}:${animated}`:animated?animationFile:'still';
  if (menuBackdrop?.dataset.source===source) return;
  clearInterval(menuBackdropTimer);
  if (!menuBackdrop) {
    menuBackdrop=document.createElement('div');
    menuBackdrop.className='menu-backdrop';
    menuBackdrop.setAttribute('aria-hidden','true');
    root.before(menuBackdrop);
  }
  const backdrop=menuBackdrop;
  backdrop.dataset.source=source;
  const order=modSlides.length?modSlides:['zenith',...Object.keys(regions).filter(region=>region!=='zenith')];
  const art=index=>{
    const image=new Image();
    image.alt='';
    image.src=modSlides.length?order[index]:modImage(`/art/${order[index]}.jpg`);
    return image;
  };
  let current=art(0);
  backdrop.replaceChildren(current);
  const active=()=>backdrop.isConnected&&current.parentElement===backdrop;
  const rotateStills=()=>{
    if (!active()||order.length<2) return;
    let index=0, upcoming=art(1);
    menuBackdropTimer=setInterval(async()=>{
      const incoming=upcoming;
      index=(index+1)%order.length;
      upcoming=art((index+1)%order.length);
      try { await incoming.decode(); } catch { return; }
      if (!active()) return;
      backdrop.append(incoming);
      if (animated) await incoming.animate([{opacity:0},{opacity:1}],{duration:modSlides.length?1500:5000}).finished.catch(()=>{});
      current.remove();
      current=incoming;
    },modSlides.length?12000:60000);
  };
  if (!animated||modSlides.length) return rotateStills();
  const animation=new Image();
  animation.alt='';
  animation.src=modImage(`/art/${animationFile}`);
  animation.decode().then(()=>{
    if (active()) backdrop.replaceChildren(animation);
  },rotateStills);
}
menuMotionPreference.addEventListener('change',syncMenuBackdrop);
const portraitHeroBackground=()=>portraitMenuLayout.matches||mobileRewards.matches;
function heroArtURL({preferred,base,shipped}) {
  return localMods.assetURL(gamePath(preferred),gamePath(base),gamePath(shipped));
}

// Load the likely next preview while the current hero remains visible.
let warmedHeroArt=new Map();
for (const type of ['pointerover','focusin']) root.addEventListener(type,event=>{
  const tile=event.target.closest('.setup .hero-tile:not(:disabled)[aria-pressed="false"]');
  if (!tile||tile.contains(event.relatedTarget)||type==='focusin'&&!tile.matches(':focus-visible')) return;
  const id=tile.dataset.val;
  const sources=new Set([
    heroArtURL(heroArt(id)),
    heroArtURL(heroArt(id,portraitHeroBackground()?'portrait':'wide'))
  ]);
  const next=new Map();
  for (const source of sources) {
    const existing=warmedHeroArt.get(source);
    const image=existing??new Image();
    next.set(source,image);
    if (existing) continue;
    image.src=source;
    void image.decode().catch(()=>{});
  }
  warmedHeroArt=next;
});

function syncHeroBackdrop() {
  const id=root.dataset.heroTheme;
  if (screen==='setup'&&!id) {
    root.style.removeProperty('--scene');
    return;
  }
  const source=id?heroArt(id,portraitHeroBackground()?'portrait':'wide'):null;
  const backdrop=source?heroArtURL(source):modImage('/art/zenith.jpg');
  root.style.setProperty('--scene',`url(${backdrop})`);
}
portraitMenuLayout.addEventListener('change',()=>{
  syncHeroBackdrop();
  syncMenuBackdrop();
});

async function playMenuOpening(ending=null) {
  if (screen!=='menu'||settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const openingKey=storageKey('myria-menu-opening-seen');
  try {
    if (!ending&&sessionStorage.getItem(openingKey)) return;
    sessionStorage.setItem(openingKey,'1');
  } catch {}
  const logo=root.querySelector('.title-logo');
  const subtitle=root.querySelector('.title-subtitle');
  const backdrop=menuBackdrop;
  const controls=root.querySelectorAll('.title-toolbar,.title-actions');
  const victory=ending==='victory';
  const credit=ending==='defeat'?null:document.createElement('div');
  const thanks=victory?document.createElement('p'):null;
  if (credit) {
    credit.className='menu-opening-credit';
    credit.innerHTML='<p>Created by Tanis Perez</p>';
    if (thanks) {
      thanks.className='menu-opening-thanks';
      thanks.textContent='Thanks for playing!';
      credit.append(thanks);
    }
    root.querySelector('.main-menu').append(credit);
  }
  openingMenu=true;
  root.inert=true;
  root.setAttribute('data-menu-opening','');
  try {
    const logoImage=logo.querySelector('img');
    const images=[logoImage,backdrop.querySelector('img')];
    await Promise.race([Promise.allSettled(images.map(image=>image.decode())),new Promise(resolve=>setTimeout(resolve,450))]);
    if (screen!=='menu') return;
    const bounds=logo.getBoundingClientRect();
    const ratio=(logoImage.naturalWidth/logoImage.naturalHeight)||2;
    const width=Math.min(bounds.width,bounds.height*ratio);
    const scale=Math.min(innerWidth*1.04,innerHeight*ratio*.72)/width;
    const centered={translate:`${innerWidth/2-bounds.left-bounds.width/2}px ${innerHeight/2-bounds.top-bounds.height/2}px`,scale};
    const pace=victory?2:1;
    const creditFade=500*pace, thanksHold=victory?1000:0;
    const creditDuration=credit?3*creditFade+thanksHold:0;
    const fadeDuration=750*pace, gap=250*pace, buttonFade=185*pace;
    const titleStart=creditDuration+fadeDuration+gap;
    const titleDuration=fadeDuration+gap;
    const subtitleStart=titleStart+titleDuration;
    const opaque=[{opacity:0},{opacity:1}];
    if (credit) animateMotion(credit,[{opacity:0},{opacity:1,offset:creditFade/creditDuration},
      {opacity:1,offset:1-creditFade/creditDuration},{opacity:0}],{duration:creditDuration,fill:'both'});
    if (thanks) animateMotion(thanks,[{opacity:1},{opacity:1}],
      {duration:thanksHold,delay:creditFade+1000,fill:'forwards'});
    animateMotion(backdrop,opaque,{duration:fadeDuration,delay:creditDuration,fill:'both',easing:'ease-out'});
    animateMotion(logo,[
      {...centered,opacity:0},
      {...centered,opacity:1,offset:fadeDuration/titleDuration,easing:'cubic-bezier(.3,0,.22,1)'},
      {translate:'0 0',scale:1,opacity:1}
    ],{duration:titleDuration,delay:titleStart,fill:'both'});
    animateMotion(subtitle,opaque,{duration:fadeDuration,delay:subtitleStart,fill:'both',easing:'ease-out'});
    const reveal=[...controls].map(control=>animateMotion(control,opaque,
      {duration:buttonFade,delay:subtitleStart+fadeDuration+gap,fill:'both',easing:'ease-out'}));
    await Promise.allSettled(reveal.map(animation=>animation.finished));
  } finally {
    openingMenu=false;
    credit?.remove();
    root.removeAttribute('data-menu-opening');
    root.inert=false;
    render({focusHeading:Boolean(ending)});
  }
}

function finishMenuNavigation(navigation) {
  if (menuNavigation!==navigation) return;
  clearTimeout(navigation.timer);
  navigation.veil?.remove();
  menuNavigation=null;
  root.removeAttribute('data-menu-arrival');
  root.inert=Boolean(activePhaseIntro||resultTransition);
  if (!root.inert&&!panel) root.querySelector('h1, .menu-open .menu-action')?.focus({preventScroll:true});
  advanceCompletedRewards();
}

function beginMenuNavigation(ending=null) {
  const navigation={leaving:true,returning:screen==='menu',ending};
  menuNavigation=navigation;
  root.inert=true;
  const resume=screen==='run'&&pendingPhaseIntro?.resuming;
  const animations=[];
  if (navigation.returning||resume) {
    const veil=document.createElement('div');
    veil.className='menu-navigation-veil';
    veil.setAttribute('aria-hidden','true');
    document.body.append(veil);
    navigation.veil=veil;
    animations.push(animateMotion(veil,[{opacity:0},{opacity:1}],
      {duration:resume?1000:ending==='victory'?880:440,fill:'both',easing:'ease-in-out'}));
  }
  if (!navigation.returning) {
    const slide=animateMotion(root.querySelector('.main-menu'),[{translate:'0 0'},{translate:'0 -105dvh'}],
      {duration:510,fill:'both',easing:resume?'cubic-bezier(.42,.02,.73,.46)':'ease-in'});
    if (slide) animations.push(slide);
  }
  Promise.all(animations.map(animation=>animation.finished)).then(()=>{
    if (menuNavigation!==navigation) return;
    navigation.leaving=false;
    navigation.screen=screen;
    render({focusHeading:true});
  },()=>finishMenuNavigation(navigation));
}

function paintMenuArrival(revealAt=0) {
  const navigation=menuNavigation;
  if (!navigation||navigation.leaving) return;
  if (navigation.ending) {
    finishMenuNavigation(navigation);
    void playMenuOpening(navigation.ending);
    return;
  }
  const now=document.timeline.currentTime;
  root.setAttribute('data-menu-arrival','');
  if (navigation.startAt===undefined) {
    navigation.startAt=now+motionTime(revealAt);
    navigation.timer=setTimeout(()=>finishMenuNavigation(navigation),motionTime(revealAt+720));
    if (navigation.returning) {
      const fade=animateMotion(navigation.veil,[{opacity:1},{opacity:0}],
        {duration:500,fill:'both',easing:'ease-out'});
      fade.startTime=navigation.startAt;
    }
  }
  const show=(element,frames,duration,delay,easing)=>{
    if (!element) return;
    const animation=animateMotion(element,frames,{duration,delay,fill:'both',easing});
    animation.startTime=navigation.startAt;
  };
  if (navigation.returning) {
    show(root.querySelector('.main-menu'),[{opacity:0},{opacity:1}],470,210,'ease-out');
  } else {
    show(root.querySelector(':scope > .top'),[{opacity:0},{opacity:1}],280,0,'ease-out');
    show(root.querySelector(':scope > main, :scope > .run-dock-layout'),
      [{translate:'0 100dvh'},{translate:'0 0'}],570,120,'ease-out');
  }
}

function menuExpander(id,label,content,primary=false) {
  const expanded=menuSection===id, target=`menu-${id}-options`;
  return `${button(label,'menu-expand',{value:id,css:primary?'menu-action primary':'menu-action',expanded,controls:target})}
    <div id="${target}" class="submenu-surface menu-dropdown" ${expanded?'':'hidden'}>${expanded?content():''}</div>`;
}

function otherMenuButtons(expander) {
  return [...root.querySelectorAll('.main-menu :is(.title-actions > button,.menu-tools > button,.title-toolbar > button)')]
    .filter(control=>control!==expander);
}

function fadeMenuButtonsOut(expander,duration) {
  const overlay=document.createElement('div');
  overlay.className='main-menu menu-button-overlay';
  overlay.inert=true;
  overlay.setAttribute('aria-hidden','true');
  const toolbar=document.createElement('div'), actions=document.createElement('div');
  toolbar.className='title-toolbar';
  actions.className='title-actions';
  overlay.append(toolbar,actions);
  for (const control of otherMenuButtons(expander)) {
    const {top,left,width,height}=control.getBoundingClientRect();
    const copy=control.cloneNode(true);
    copy.removeAttribute('data-act');
    Object.assign(copy.style,{position:'absolute',top:`${top}px`,left:`${left}px`,width:`${width}px`,height:`${height}px`});
    (control.closest('.title-toolbar')?toolbar:actions).append(copy);
  }
  document.body.append(overlay);
  const fade=animateMotion(overlay,[{opacity:1},{opacity:0}],{duration,fill:'both',easing:'ease-out'});
  fade.finished.then(()=>overlay.remove(),()=>overlay.remove());
}

function replaceAdventurePrompt() {
  if (!replaceAdventurePending||!state||terminalRun(state)) return '';
  return `<div class="replace-adventure" id="replace-adventure" role="group" aria-labelledby="replace-adventure-label" tabindex="-1">
    <p id="replace-adventure-label">Replace the Saved Adventure?</p>
    <div>${button('Yes','new-confirm',{css:'primary'})}${button('No','new-cancel')}</div>
  </div>`;
}

function offlineStartPrompt() {
  if (!sandboxChoicePending||!mayStartSandbox()) return replaceAdventurePrompt();
  return `<div class="replace-adventure" id="sandbox-choice" role="group" aria-label="Adventure type" tabindex="-1">
    <div>${button('Standard','choose-standard',{css:'primary'})}${button('Sandbox','choose-sandbox')}</div>
  </div>`;
}

function menuStartOptions() {
  return `${offlineDownload?'':`<div class="menu-modes" role="group" aria-label="Play mode">
    ${button('Offline','menu-mode',{value:'offline',pressed:adventureMode==='offline'})}
    ${button('Online','menu-mode',{value:'online',pressed:adventureMode==='online'})}
  </div>`}
  ${adventureMode==='offline'?`<p id="menu-hero-count">How many heroes?</p>
    <div class="menu-hero-count" role="group" aria-labelledby="menu-hero-count">${Array.from({length:6},(_,i)=>
      button(String(i+1),'menu-player-count',{value:i+1,pressed:(replaceAdventurePending||sandboxChoicePending)&&i+1===playerCount,label:i===0?'1 hero':`${i+1} heroes`})).join('')}</div>
    ${offlineStartPrompt()}`:
    adventureMode==='online'&&localHostingOnly?(websiteHosting()||'<p class="sub">Start LOM Server on a Mac or Windows PC. Use Join Adventure to play on this device.</p>'):
    adventureMode==='online'?websiteHosting()+(online.user?`${button(online.hostLobby?.running?'Resume My Run':'Open Lobby','online-host',{css:'primary'})}
      ${canCloseHostedLobby(online.hostLobby)?button('Close Lobby','online-confirm-close',{css:'quiet'}):''}`:online.connection==='ready'?
      `<p class="sub">Sign in to host an online adventure.</p>${signInForm()}`:
      onlineConnection({...online,hosting:true,button,escape})):''}`;
}

function menuJoinOptions() {
  if (localHostingOnly) return `${openLobbiesMarkup({...online,button,escape})}
    <a class="btn quiet" href="./join-server.html">Join with a server link</a>`;
  const code=online.hostLobby?.id;
  return `${openLobbiesMarkup({...online,button,escape})}${joinForm(menuRoomCode,'Join')}
    <a class="btn quiet" href="./join-server.html">Join a LOM Server</a>
    ${code?`<div class="menu-room-code"><span>Your room code <code>${escape(code)}</code></span>
      ${button(menuCodeCopied?'Copied':'Copy','online-copy-code',{label:'Copy your room code'})}</div>`:''}`;
}

function menuContinue(label,action,party,act,detail,primary,{table,count:roomCount,value}={}) {
  const portraits=party.filter(({id})=>heroes[id]);
  const offline=action==='resume';
  const size=offline?party.length:roomCount;
  const count=size?`${size} ${size===1?'Hero':'Heroes'}`:'';
  const names=portraits.map(({id})=>heroes[id].name).join(', ');
  const lineup=offline||size?portraits.map(({id,modifiers},index)=>{
    const difficulty=difficultySummary(modifiers);
    return `<span class="menu-continue-hero">${escape(heroes[id].name)} · <span title="${escape(difficulty.full)}">${offline?difficulty.short:difficulty.full}</span>${index<portraits.length-1?',':''}</span>`;
  }).join(' '):'';
  const artVariant=size===1?'wide':undefined;
  const portrait=portraits.length?`<span class="menu-continue-art" aria-hidden="true">${portraits.map(({id})=>heroPortrait(id,artVariant)).join('')}</span>`:'';
  const summary=[count||names,act&&`Act ${act}`].filter(Boolean).join(' · ');
  return button(`${portrait}<span class="menu-continue-copy"><strong>${label}</strong>
    ${table?`<small>${escape(table)}</small>`:''}
    ${summary?`<small>${escape(summary)}</small>`:''}${lineup?`<small>${lineup}</small>`:''}
    ${detail?`<small>${escape(detail)}</small>`:''}</span>`,action,{
    value,css:`menu-action menu-continue${portrait?' has-hero-art':''}${portraits.length>1?' has-party-art':''}${primary?' primary':''}`
  });
}

function onlineContinue(room,primary=false,select=false) {
  if (!room) return menuContinue('Continue Online','online-resume',[],null,'',primary);
  const host=room.host.replace(/^\p{Ll}/u,letter=>letter.toUpperCase());
  const table=`${host}’s Table`;
  const act=actNumerals[room.act-1];
  const phase=runContinuationDetail(room.phase,room.encounter);
  return menuContinue(select?escape(table):'Continue Online',select?'online-open':'online-resume',
    [{id:room.hero,modifiers:room.modifiers}],act,phase,primary,
    {table:select?null:table,count:room.heroCount,value:select?room.id:undefined});
}

function runContinuationDetail(phase,encounter) {
  return phase==='combat'?['Combat',encounter].filter(Boolean).join(' · '):screenName(phase)??phase;
}

function speakerIcon() {
  return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>
              <path class="audio-waves" d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>
              <path class="audio-slash" d="M3 3l18 18"/>
            </svg>`;
}

function audioControls(id) {
  return `<section class="audio-settings" aria-labelledby="${id}-heading">
        <div><h3 id="${id}-heading">Audio</h3>
          <button type="button" class="btn audio-mute" data-act="mute-all" aria-label="Mute all sound"
            aria-pressed="${settings.muteAll}" title="${settings.muteAll?'Unmute all sound':'Mute all sound'}">
            ${speakerIcon()}
          </button>
        </div>
        ${[['masterVolume','Master Volume'],['sfxVolume','SFX'],['musicVolume','Music']].filter(([key])=>key!=='musicVolume'||desktopCards.matches).map(([key,label])=>
          `<label class="setting">${label}<span class="setting-range">
            <input type="range" aria-label="${label}" data-volume data-setting="${key}" min="0" max="100" value="${settings[key]}">
            <output>${settings[key]}%</output></span></label>`).join('')}
      </section>`;
}

function soundMenu() {
  return `<button type="button" class="btn menu-icon title-sound" popovertarget="menu-audio"
      aria-label="Sound options" title="Sound options" data-muted="${settings.muteAll}">${speakerIcon()}</button>
    <div id="menu-audio" popover>${audioControls('menu-audio')}</div>`;
}

function titleAccountTools() {
  return `<div class="title-account-tools">${offlineDownload?'':`${online.user?button(escape(online.user.displayName||online.user.name),'online-settings',
        {css:'title-account',nativeTitle:'Account Settings'}):
        button('Sign In','online-account',{css:'title-account'})}
        ${canUseMods()?button(toolbarIcon('mods'),'mods',{css:'menu-icon title-mods',label:'Mods',nativeTitle:'Mods',expanded:panel==='mods'}):''}
      `}
        ${soundMenu()}
      </div>`;
}

function menu() {
  const resume = state && !terminalRun(state);
  const place = encounterName(state?.node)??'';
  const onlineSaves=activeOnlineRooms();
  const onlineSave=onlineSaves.length===1?onlineSaves[0]:null;
  const hasOnlineRun=onlineSaves.some(room=>room.act);
  const start=menuExpander('start','Start Adventure',menuStartOptions,!resume&&!hasOnlineRun);
  const join=offlineDownload?'':menuExpander('join','Join Adventure',menuJoinOptions);
  const continueOnline=onlineSaves.length?onlineContinue(onlineSave,hasOnlineRun&&!resume):'';
  return `<main class="title-screen main-menu${menuSection?' menu-open':''}">
    <div class="title-toolbar">
      ${versionButton(true)}
      ${titleAccountTools()}
    </div>
    <div class="title-inner">
      <div class="title-copy">
        <h1 class="title-logo" tabindex="-1"><img src="./art/logo.png" alt="Legend of Myria"></h1>
        <p class="title-subtitle">The Video Game</p>
        <div class="title-actions">
          ${menuSection?(menuSection==='start'?start:join):`
          ${resume?menuContinue(offlineDownload?'Continue':'Continue Offline','resume',state.party,runAct(state),
            runContinuationDetail(state.phase,place),true):''}
          ${hasOnlineRun?continueOnline:''}
          ${start}
          ${hasOnlineRun?'':continueOnline}
          ${join}
          ${button('Stats &amp; History','stats-history',{css:'menu-action'})}
          ${button('Glossary','glossary',{css:'menu-action'})}
          <div class="menu-tools">
            ${button(toolbarIcon('settings'),'settings',{css:'menu-icon',label:'Settings',nativeTitle:'Settings'})}
            ${button(toolbarIcon('reference'),'rulebook',{css:'menu-icon',label:'Rulebook',nativeTitle:'Rulebook'})}
          </div>`}
        </div>
      </div>
    </div>
  </main>`;
}

function screenName(phase) {
  return { combat: 'Battlefield', formation: 'Starting Ranks', map: 'Map', rewards: 'Rewards', victory: 'Victory', defeat: 'Defeat' }[phase];
}

function playerCountScreen() {
  const replacement=adventureMode==='offline'?offlineStartPrompt():'';
  return `<main class="shell player-count">
    ${button('← Back','menu',{css:'quiet setup-back'})}
    ${heading('Start Adventure')}
    ${offlineDownload?'':`<div class="adventure-mode" role="group" aria-label="Play mode">
      ${button('Offline','adventure-mode',{value:'offline',pressed:adventureMode==='offline'})}
      ${button('Online','adventure-mode',{value:'online',pressed:adventureMode==='online'})}
    </div>`}
    ${adventureMode==='offline'?`<h2>How many heroes?</h2>
      <div class="player-count-options" role="group" aria-label="Number of heroes">${Array.from({length:6},(_,i)=>
        button(String(i+1),'player-count',{value:i+1,pressed:i+1===playerCount,label:i===0?'1 hero':`${i+1} heroes`})
      ).join('')}</div>`:''}
    ${replacement||button('Confirm','confirm-adventure',{css:'primary',disabled:!adventureMode,proceed:true})}
  </main>`;
}

const difficultyRules = [
  ['Normal','Play 2 Energy cards on the first turn of each combat. After a fight in which you exhausted, recover to 5 HP. The campfire heals you to full HP.'],
  ['Heroic','After a fight in which you exhausted, recover to 1 HP. The campfire heals 5 HP.'],
  ['Corrupted','Add one Corruption to your starting ability deck. After a fight in which you exhausted, clear Curses from that fight, then gain a Curse for the next combat.'],
  ['Legendary','Play 1 Energy card on the first turn of each combat. While exhausted, refresh as usual. In the Energy step, lose one in-play Energy card instead of playing one, then draw five cards.'],
  ['Devoted','Start with your Tier I Core cards instead of your Tier II Core cards.']
];
const difficultyAbbreviations={Heroic:'HC',Corrupted:'CR',Legendary:'LG',Devoted:'DEV'};
function difficultySummary(modifiers) {
  const names=difficultyRules.slice(1).map(([name])=>name)
    .filter(name=>modifiers?.includes(name.toLowerCase()));
  const standard=difficultyRules[0][0];
  return {
    full:names.join(' · ')||standard,
    short:names.map(name=>difficultyAbbreviations[name]).join(' · ')||standard
  };
}
function lobbyRoster(room) {
  return `<div class="lobby-roster">
    <strong aria-label="${room.players.length} players joined">${room.players.length} / 6</strong>
    <ul aria-label="Lobby players">${room.players.map((player,index)=>`<li data-hover-player="${index}">
      <b>${escape(player.user)}${index===0?' · Host':''}</b>
      <small>${player.id?escape(heroes[player.id].name)+' · ':''}${player.confirmed?'Ready':'Choosing'}</small>
      ${room.canKickPlayers&&index>0?button('Kick','online-kick',{value:index,css:'quiet',label:'Kick '+player.user}):''}
    </li>`).join('')}</ul>
    <div class="lobby-invite">
      <span>Room code <code>${escape(room.id)}</code></span>
      ${button('Copy Invite Link','online-invite')}
    </div>
    ${button('Diagnostics','online-diagnostics',{css:'quiet',label:'Multiplayer diagnostics'})}
    ${room.seat===0?`<div role="group" aria-label="Lobby visibility" class="lobby-visibility">
      ${button('Invite Only','online-lobby-visibility',{value:'private',pressed:!room.listed})}
      ${button('Listed','online-lobby-visibility',{value:'listed',pressed:room.listed})}
    </div>`:`<small>${room.listed?'Listed':'Invite Only'}</small>`}
  </div>`;
}

const setupHeroics = entry => [entry.id,...(playerCount<=2&&entry.mentor?[entry.mentor]:[])];

const cardStackStep=1/5;
function cardStackPreview(item,count,lazy=false,{css='',visible=count}={}) {
  return `<div class="starter-stack-preview">
    ${Array.from({length:visible-1},(_,index)=>`<span class="starter-stack-copy" style="--copy-offset:${(visible-1-index)*cardStackStep}">${artImage(item,'',lazy)}</span>`).join('')}
    ${artButton(item,'card-face',{css,lazy,label:`${item.name} · ${count} copies`})}
    <span class="starter-stack-count" aria-hidden="true">×${count}</span>
  </div>`;
}

function starterDeck(loadout,heroic) {
  const sections=[
    ['ability','Ability Deck',loadout.deck,abilityArt],
    ['energy','Energy Deck',[...loadout.energy,...heroic],energyArt]
  ].map(([id,name,cards,art])=>{
    const piles=new Map();
    for (const card of cards) piles.set(card,(piles.get(card)??0)+1);
    const slots=piles.size+(cards.length-piles.size)*cardStackStep;
    return {id,name,cards,piles,art,slots,gaps:piles.size-1};
  });
  return sections.map(({id,name,cards,piles,art,slots,gaps},index)=>{
    const other=sections[1-index];
    return `<section class="run-deck-group" aria-labelledby="starter-${id}">
    <h4 id="starter-${id}">${name} <span class="sub">${cards.length} cards</span></h4>
    <div class="run-deck-cards" data-combat-scroll="starter-${id}"
      style="--starter-card-count:${cards.length};--starter-slots:${slots};--starter-gaps:${gaps};
        --starter-other-slots:${other.slots};--starter-other-gaps:${other.gaps};--starter-mobile-columns:${id==='ability'?Math.ceil(piles.size/2):Math.min(3,piles.size)}">
      ${[...piles].map(([card,count])=>{
        const item=art(card);
        if (count===1) return artButton(item);
        return `<div class="starter-card-stack" style="--starter-offset:${(count-1)*cardStackStep}">
          ${cardStackPreview(item,count)}
          <div class="starter-stack-expanded">${Array.from({length:count},()=>artButton(item)).join('')}</div>
        </div>`;
      }).join('')}
    </div></section>`;
  }).join('');
}

function setupUpgrades(entry) {
  const core=startingLoadout(entry).core.map(start=>{
    const first=start.replace(/\d+$/,'1');
    const faces=[];
    let available=false;
    for (let id=first; id; id=describeCard({id}).next) {
      if (id===start) available=true;
      const item=abilityArt(id);
      faces.push(artButton(item,'card-face',available?{}:{
        faceCss:'setup-unused-card',label:`${item.name} · Below starting tier`
      }));
    }
    return [cards[first].name.replace(/ I$/,''),faces];
  });
  const energy=setupHeroics(entry).map(id=>[heroes[id].energyName,[false,true].map(upgraded=>
    artButton(energyArt(id,upgraded),'card-face',{label:`${heroes[id].energyName} · ${upgraded?'Upgraded':'Base'}`}))]);
  return [...core,...energy].map(([name,faces])=>`<section class="run-deck-group setup-upgrade-path">
    <h3>${escape(name)}</h3><div class="setup-upgrade-cards">${faces.join('')}</div></section>`).join('');
}

function mentorChoices(seat) {
  const reserved = setup.flatMap((entry,index)=>entry?[entry.id,...(index===seat?[]:[entry.mentor])]:[]);
  return Object.keys(heroes).filter(id=>!reserved.includes(id));
}

function sharedHoverTarget(node) {
  if (!(node instanceof Element)) return null;
  const choice=node.closest('.lobby-setup [data-act="hero"], .lobby-setup [data-act="choose-mentor"]');
  if (choice&&!choice.disabled) return {kind:choice.dataset.act==='hero'?'hero':'mentor',target:choice.dataset.val,element:choice};
  const face=node.closest('.rewards .board-reward img');
  if (face) return {kind:'reward',target:face.closest('button').dataset.val+','+
    (face.classList.contains('pair-virtue')?'virtue':'ability'),element:face};
  const add=node.closest('.reward-add-cards [data-act="resolve"]');
  return add?{kind:'add',target:add.dataset.val,element:add}:null;
}

const sharedBoards={
  map:'.map-mat',combat:'[data-tabletop="battle"] .tabletop-mat',formation:'[data-tabletop="formation"] .tabletop-mat',
  hand:'.hand-area',rewards:'.rewards',lobby:'.lobby-setup'
};

function paintSharedHovers() {
  root.querySelectorAll('.shared-hover-names,.shared-hover-detail').forEach(label=>label.remove());
  const room=online.room;
  const modal=root.querySelector('#panel[open]');
  const cursors=new Map([...root.querySelectorAll('[data-shared-cursor]')].map(cursor=>[Number(cursor.dataset.sharedCursor),cursor]));
  for (const {seat,kind,target,pointer,offset,hero} of hoverAvailable()?room.hovers??[]:[]) {
    if (seat===room.seat||!room.players[seat]) continue;
    const name=room.players[seat].user;
    const [row,col,face]=(target??'').split(',');
    const selector=kind==='hero'||kind==='mentor'
      ? `.lobby-setup [data-act="${kind==='hero'?'hero':'choose-mentor'}"][data-val="${CSS.escape(target)}"]`
      : kind==='reward'
        ? `.rewards .board-reward[data-val="${CSS.escape(row+','+col)}"]`
        : kind==='add'?`.reward-add-cards [data-act="resolve"][data-val="${CSS.escape(target)}"]`:null;
    const card=selector?root.querySelector(selector):null;
    if (pointer) {
      const selector=kind==='board'&&Object.hasOwn(sharedBoards,target)?sharedBoards[target]:null;
      const board=selector&&(modal?.querySelector(selector)??root.querySelector(selector));
      const anchor=(board||(face?card?.querySelector('.pair-'+face):card))?.getBoundingClientRect();
      const point=anchor&&offset?offset:pointer;
      const x=(anchor&&offset?anchor.left+anchor.width*point[0]/1000:innerWidth*point[0]/1000);
      const y=(anchor&&offset?anchor.top+anchor.height*point[1]/1000:innerHeight*point[1]/1000);
      const clip=board?.closest('[data-tabletop], [data-map-scroll]')?.getBoundingClientRect();
      if (x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&(!clip||x>=clip.left&&x<clip.right&&y>=clip.top&&y<clip.bottom)) {
        let cursor=cursors.get(seat);
        if (!cursor) {
          cursor=document.createElement('span');
          cursor.className='shared-cursor';
          cursor.dataset.sharedCursor=seat;
          cursor.setAttribute('aria-hidden','true');
          const arrow=document.createElement('i');
          arrow.className='shared-cursor-arrow';
          cursor.append(arrow,document.createElement('span'));
          (modal??root).append(cursor);
        }
        cursors.delete(seat);
        cursor.lastElementChild.textContent=name;
        cursor.style.setProperty('--cursor-color',heroColors[hero??(kind==='hero'?target:'')]??'var(--accent-light)');
        cursor.classList.toggle('cursor-name-left',x>innerWidth-125);
        cursor.classList.toggle('cursor-name-up',y>innerHeight-34);
        cursor.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
      }
    }
    if (card) {
      const badgeClass='hover-'+(face??kind);
      let names=card.querySelector('.shared-hover-names.'+badgeClass);
      if (!names) {
        names=document.createElement('span');
        names.className='shared-hover-names '+badgeClass;
        card.append(names);
      }
      const badge=document.createElement('span');
      badge.className='shared-hover-name';
      badge.textContent=name;
      names.append(badge);
      names.title=names.children.length===1?name:[...names.children].map(item=>item.textContent).join(', ');
    } else {
      const label=kind==='mentor'?heroes[target]?.energyName:kind==='add'?cards[room.run?.reward?.add?.[target]?.id]?.name:null;
      const player=root.querySelector(`[data-hover-player="${seat}"], [data-party-hero="${seat}"]`);
      if (!label||!player) continue;
      const detail=document.createElement('small');
      detail.className='shared-hover-detail';
      detail.textContent='Previewing '+label;
      (player.querySelector('.party-pill span')??player).append(detail);
    }
  }
  for (const cursor of cursors.values()) cursor.remove();
}

let currentSharedHover=null, hoverPosting=false, sharedHoverTimer, lastHoverSent=0;
const hoverAvailable = () => online.room?.players.length>1&&
  (screen==='setup'&&!online.room.run||screen==='run'&&inRoom());
async function publishSharedHover(roomId) {
  if (hoverPosting||online.room?.id!==roomId) return;
  const hover=currentSharedHover;
  hoverPosting=true;
  lastHoverSent=performance.now();
  try { await onlineRequest(`rooms/${roomId}/hover`,hover??{target:null}); }
  catch {}
  finally {
    hoverPosting=false;
    const id=online.room?.id;
    if (id&&(id===roomId?hover!==currentSharedHover:Boolean(currentSharedHover))) queueSharedHover(id);
    else if (hover&&id===roomId&&hoverAvailable()) sharedHoverTimer=setTimeout(()=>publishSharedHover(id),2200);
  }
}
function queueSharedHover(id) {
  clearTimeout(sharedHoverTimer);
  if (hoverPosting) return;
  sharedHoverTimer=setTimeout(()=>publishSharedHover(id),Math.max(0,350-(performance.now()-lastHoverSent)));
}
function setSharedHover(target,pointer=null,offset=null) {
  const hero=screen==='setup'?setup[setupSeat]?.id:null;
  const next=target||pointer?{kind:target?.kind??null,target:target?.target??null,pointer,offset,hero:hero??null}:null;
  if (JSON.stringify(next)===JSON.stringify(currentSharedHover)) return;
  currentSharedHover=next;
  clearTimeout(sharedHoverTimer);
  if (online.room) queueSharedHover(online.room.id);
}

const localMultiHeroSetup=()=>adventureMode==='offline'&&!online.room&&playerCount>1;
const sharedSetupModifiers=()=>setup[setupSeat]?.modifiers??setup.find(Boolean)?.modifiers??[];
function setSharedSetupModifiers(modifiers) {
  for (const hero of setup) if (hero) hero.modifiers=[...modifiers];
}
function setSetupModifiers(index,modifiers) {
  if (localMultiHeroSetup()&&syncSetupDifficulty) setSharedSetupModifiers(modifiers);
  else setup[index].modifiers=modifiers;
}

function setupScreen() {
  const entry = setup[setupSeat];
  const hero = entry && heroes[entry.id];
  const mentor = entry?.mentor && heroes[entry.mentor];
  const loadout = entry && startingLoadout(entry);
  const [[standard,standardRules],...difficultyModifiers]=difficultyRules;
  const lobby=online.room;
  const sharedDifficulty=localMultiHeroSetup();
  const confirmed=lobby?.players[lobby.seat]?.confirmed;
  const canBegin=lobby?.seat===0&&lobby.players.every(player=>player.confirmed);
  const incomplete = setup.findIndex(choice=>!choice || playerCount<=2&&!choice.mentor);
  return `<main class="shell setup ${lobby?'lobby-setup':''}">
    ${playerCount>1&&!lobby?`<div class="local-seats" role="group" aria-label="Players">${setup.map((choice,index)=>{
      const player=`Player ${index+1}`;
      const name=choice?heroes[choice.id].name:player;
      const difficulty=choice?.modifiers?.length?difficultySummary(choice.modifiers):null;
      const label=choice?[player,name,difficulty?.full].filter(Boolean).join(' · '):player;
      return button(`<span>${escape(name)}</span>`+(difficulty?`<small class="setup-seat-difficulty">${escape(difficulty.short)}</small>`:''),
        'setup-seat',{value:index,pressed:index===setupSeat,label,nativeTitle:difficulty?.full});
    }).join('')}</div>`:''}
    ${lobby?lobbyRoster(lobby):''}
    <div class="hero-line" aria-label="Eight heroes">${Object.entries(heroes).map(([id,profile])=>
      button(`${heroPortrait(id,'wide')}<strong>${profile.name}</strong>`,
        'hero',{value:id,pressed:entry?.id===id,css:'hero-tile',
          disabled:confirmed||setup.some((choice,seat)=>seat!==setupSeat&&choice?.id===id),label:`Choose ${profile.name}`})
    ).join('')}</div>
    ${hero?`<div class="hero-preview">
      <div class="hero-loadout setup-frame submenu-surface" data-setup-section="${entry.id}:profile">
        <section class="hero-profile">
          ${heroPortrait(entry.id)}
          <h2>${hero.name}</h2>
        </section>
        <div class="hero-settings">
          <button type="button" class="difficulty-option ${entry.modifiers.length?'':'selected'}" data-act="setup-standard"
            aria-pressed="${!entry.modifiers.length}" aria-label="${standard}" aria-describedby="difficulty-standard" ${confirmed?'disabled':''}>
            <strong>${standard}</strong><span class="difficulty-description" id="difficulty-standard">${standardRules}</span>
          </button>
          <fieldset class="difficulty-modifiers" aria-describedby="difficulty-modifiers-help">
            <legend>Difficulty Modifiers</legend>
            <p id="difficulty-modifiers-help" class="sub">Choose any number of modifiers. ${sharedDifficulty&&syncSetupDifficulty?'Changes apply to every hero.':'Changes apply to this hero.'}</p>
            ${difficultyModifiers.map(([name,text])=>{
              const modifier=name.toLowerCase();
              const selected=entry.modifiers.includes(modifier);
              return `<label class="difficulty-option ${selected?'selected':''}">
                <span class="difficulty-choice">
                  <input type="checkbox" data-field="modifier" data-index="${setupSeat}" value="${modifier}"
                    aria-label="${name}" aria-describedby="difficulty-${modifier}" ${selected?'checked':''} ${confirmed?'disabled':''}>
                  <strong>${name}</strong>
                </span>
                <span class="difficulty-description" id="difficulty-${modifier}">${text}</span>
              </label>`;
            }).join('')}
          </fieldset>
        </div>
      </div>
      <div class="setup-deck-column">
        <section class="setup-frame submenu-surface starter-deck" data-setup-section="${entry.id}:deck" aria-labelledby="starter-deck-title">
          <h2 id="starter-deck-title" tabindex="-1">Starter Deck</h2>
          ${starterDeck(loadout,setupHeroics(entry))}
        </section>
        ${playerCount<=2?`<section class="setup-frame submenu-surface mentor-picker" aria-labelledby="mentor-title">
          <h2 id="mentor-title">Second Heroic Energy</h2>
          <p class="sub">In 1- and 2-player games, choose a second Heroic Energy to gain its Heroic Passive.</p>
          <div class="mentor-faces" data-combat-scroll="setup-mentor">
            ${mentorChoices(setupSeat).map(id=>artButton(energyArt(id),'choose-mentor',{
              value:id,pressed:entry.mentor===id,disabled:confirmed,css:'mentor-card',label:`Choose ${heroes[id].name} Heroic Energy`
            })).join('')}
          </div>
        </section>`:''}
      </div>
    </div>`:''}
    <div class="setup-footer"><div class="setup-navigation">${button(lobby?'Main Menu':'Back',lobby?'menu':'choose-players',{css:'quiet'})}
      ${lobby?lobby.seat===0?button('Close Lobby','online-confirm-close',{css:'quiet'}):
        `${button('Leave Lobby','online-leave',{css:'quiet'})}
          ${online.user?'':button('Sign In to Rejoin','online-guest-sign-in',{css:'quiet'})}`:''}
      </div>
      ${sharedDifficulty?`<label class="setup-difficulty-sync">
        <input type="checkbox" data-sync-setup-difficulty ${syncSetupDifficulty?'checked':''}> Sync hero difficulty
      </label>`:''}
      ${!lobby||lobby.seat===0?`<label class="setup-seed">Seed <input data-run-seed type="text"
        placeholder="Random" autocomplete="off" spellcheck="false" value="${escape(adventureSeed)}" aria-label="Adventure seed, 1 to 12 characters (optional)"></label>`:''}
      <div class="setup-start-actions">
      ${lobby&&confirmed?button('Unready','online-unready',{css:'unready-action'}):''}
      ${button('Random Hero','random-hero',{css:'quiet',disabled:confirmed,keyshortcuts:entry?undefined:'Enter'})}
      ${sharedDifficulty?button('Random Heroes','random-heroes',{css:'quiet'}):''}
      ${lobby?`${canBegin?button('Begin Adventure','online-start',{css:'primary',proceed:true}):
          button(confirmed?'Ready ✓':'Ready','online-confirm-hero',{css:'primary',disabled:confirmed||!entry||playerCount<=2&&!mentor,proceed:true})}`:incomplete!==-1&&incomplete!==setupSeat&&entry&&(playerCount>2||mentor)
        ?button(`Set Up Player ${incomplete+1} `+more,'setup-seat',{value:incomplete,css:'primary',proceed:true})
        :button((sandboxSetup?'Begin Sandbox ':'Begin Adventure ')+more,'begin',{css:'primary',disabled:incomplete!==-1||sandboxSetup&&!mayStartSandbox(),proceed:true})}</div></div>
  </main>`;
}

const sharedDecks = {
  main:{label:'Main Deck',draw:'main',discard:'mainDiscard',catalog:mainDeck},
  relic:{label:'Relic Deck',draw:'relicDeck',discard:'relicDiscard',catalog:relicDeck}
};

const toolbarPaths = {
  map:'<path d="m12 2 8.7 5v10L12 22l-8.7-5V7z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  computer:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/>',
  mobile:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  decks:'<rect x="4" y="5" width="12" height="16" rx="2"/><path d="M8 2h10a2 2 0 0 1 2 2v13M8 10h4m-4 4h4"/>',
  log:'<path d="M7 3h13v18H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1 0v18m3-13h5m-5 4h5m-5 4h3"/>',
  reference:'<path d="M12 6v15M12 6C9 3 6 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2zM5 8h3m-3 4h3m8-4h3m-3 4h3"/>',
  settings:'<path d="m9 3-.7 2.2-2 .9-2.1-.5-2 3.5 1.5 1.7v2.4l-1.5 1.7 2 3.5 2.1-.5 2 .9L9 21h4l.7-2.2 2-.9 2.1.5 2-3.5-1.5-1.7v-2.4l1.5-1.7-2-3.5-2.1.5-2-.9L13 3z"/><circle cx="11" cy="12" r="3"/>',
  mods:'<path d="M4 4h6a2.5 2.5 0 1 1 4 0h6v6a2.5 2.5 0 1 0 0 4v6h-6a2.5 2.5 0 1 0-4 0H4v-6a2.5 2.5 0 1 0 0-4z"/>',
  undo:'<path d="M9 8l-5 5 5 5M4 13h11a5 5 0 0 0 0-10"/>',
  debug:'<rect x="7" y="6" width="10" height="14" rx="5"/><path d="M12 11v9M7 11h10M2 10h5m10 0h5M3 17h4m10 0h4M8 3l2 3m6-3-2 3"/>',
  reload:'<path d="M20 4v6h-6m6 0a8 8 0 1 0 .2 4"/>',
  zoom:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/>',
  discard:'<path d="M12 3v10m-4-4 4 4 4-4M4 14v6h16v-6"/>'
};
const toolbarIcon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${toolbarPaths[name]}</svg>`;
const currentRunDevice=()=>mobileRewards.matches?'mobile':'computer';
function runDeviceMark(device) {
  const name=isRunDevice(device)?runDevices[device]:'Unknown device';
  return `<span class="stats-device" role="img" aria-label="${name}" title="${name}">${isRunDevice(device)?toolbarIcon(device):'?'}</span>`;
}
const toolbarButton = (icon,action,label,options={}) => button(toolbarIcon(icon),action,{
  ...options,css:'quiet toolbar-button',label,tooltip:menuKeybinds[action]?`${label} (${keyHint(menuKeybinds[action])})`:label
});

function sharedDeckCards(deck,zone='draw') {
  if (screen==='run') return state[sharedDecks[deck][zone]]??[];
  return zone==='draw'?sharedDecks[deck].catalog:[];
}

function sharedDeckTrackers() {
  const running=screen==='run';
  const draw=sharedDeckCards('main').length;
  const discard=sharedDeckCards('main','discard').length;
  const relicCount=sharedDeckCards('relic').length;
  const main=button(`<img src="${gamePath('/assets/back/main')}" alt=""><strong>${draw}</strong>`,'shared-deck',{
    value:'main:draw',css:'deck-tracker',label:`Main Deck${running?' draw':''} · ${draw} cards`,tooltip:'Main Deck'
  });
  const curseCount=running?(state.curseCount??curseCardsRemaining(state))+heldCurseCards.size:null;
  return `<div class="shared-deck-trackers" role="group" aria-label="Shared decks">
    ${running?`<div class="main-deck-tracker" role="group" aria-label="Main Deck piles">
      ${main}
      ${button(`${toolbarIcon('discard')}<strong>${discard}</strong>`,'shared-deck',{
        value:'main:discard',css:'deck-tracker',label:`Main Deck discard · ${discard} cards`,tooltip:'Main Deck discard'
      })}
    </div>`:main}
    ${button(`<img src="${gamePath('/assets/back/energy')}" alt=""><strong>${relicCount}</strong>`,'shared-deck',{
      value:'relic:draw',css:'deck-tracker',label:`Relic Deck · ${relicCount} cards`,tooltip:'Relic Deck'
    })}
    ${running?`<span class="deck-tracker curse-tracker" role="img" aria-label="Curse Deck · ${curseCount} cards" data-tooltip="Curse Deck">
      <img src="./art/curse-icon.jpg" alt=""><strong>${curseCount}</strong>
    </span>`:''}
  </div>`;
}

function pendingStackCards() {
  const battle=state?.combat;
  if (!battle||!inRoom()) return [];
  const hand=battle.heroes[online.room.seat].hand;
  return [...submittingCards.values()].filter(entry=>entry.round===battle.round&&entry.node===state.node.id&&
    hand.some(card=>card.key===entry.cardKey));
}

function stageOnlineCard(command) {
  if (command.type!=='play') return null;
  const card=state.combat?.heroes[activeHero].hand.find(entry=>entry.key===command.key);
  if (!card||submittingCards.has(card.key)||online.room.stack?.queued.some(entry=>entry.cardKey===card.key)) return null;
  const staged={...entryArt(card),cardKey:card.key,seat:activeHero,node:state.node.id,round:state.combat.round};
  submittingCards.set(card.key,staged);
  selectedCard=null;
  error='';
  return staged;
}

function sharedActionStack() {
  if (!heroTurnOpen(state)) return '';
  const {active,queued=[]}=online.room.stack??{};
  const pending=pendingStackCards().filter(entry=>!queued.some(item=>item.cardKey===entry.cardKey));
  if (!active&&!queued.length&&!pending.length) return '';
  const entries=[...(active?[active]:[]),...queued,...pending];
  const waitingForYou=active?.chooser===online.room.seat&&state.combat.prompt&&!state.combat.planId;
  return `<section class="action-stack" aria-label="Action Stack"${waitingForYou?' data-choice-glow':''}>
    <h2>Stack</h2>
    <ol aria-live="polite" data-combat-scroll="action-stack">${entries.map(entry=>{
      const hero=state.party[entry.seat]?.id;
      const owner=hero?heroes[hero].name:'Battlefield';
      return `<li style="--stack-color:${heroColors[hero]??'var(--muted)'}"
        ${entry.cardKey===undefined?'':`data-stack-card-key="${entry.cardKey}" data-motion-slot="hand:${entry.seat}:${entry.cardKey}"`}>
        ${entry.image?artButton(entry,'card-face',{label:entry.name,css:'stack-face'}):`<strong>${escape(entry.name)}</strong>`}
        <small class="stack-owner">${escape(owner)}</small>
      </li>`;
    }).join('')}</ol>
  </section>`;
}

const turnLabel=({round,enemyTurn})=>`Round ${round} · ${enemyTurn?'Enemy Turn':'Hero Turn'}`;
const actNumerals=['I','II','III','IV'];
const runAct = run => actNumerals[adventureActNumber(run)-1];
function actPhaseIntro(run) {
  const act=runAct(run);
  return {phase:'rewards',act,title:`Act ${act}`,subtitle:'Rewards'};
}
const queueRunArt=runArtPreloader({load:(url,scene,{signal})=>{
  const image=new Image();
  const cancel=()=>image.removeAttribute('src');
  signal.addEventListener('abort',cancel,{once:true});
  image.src=url;
  return imageReady(image,{timeout:6000,signal}).finally(()=>signal.removeEventListener('abort',cancel));
}});

function warmRunArt(run) {
  if (screen==='players'||screen==='setup') {
    const setupArt=new Set();
    for (const id of Object.keys(heroes)) setupArt.add(heroArtURL(heroArt(id,'wide')));
    for (const id of Object.keys(heroes)) {
      setupArt.add(heroArtURL(heroArt(id)));
      setupArt.add(heroArtURL(heroArt(id,portraitHeroBackground()?'portrait':'wide')));
      for (const card of startingLoadout({id}).deck) setupArt.add(modImage(abilityArt(card).image));
      setupArt.add(modImage(energyArt(id).image));
    }
    setupArt.add(modImage(energyArt('basic').image));
    queueRunArt('setup:'+modArtRevision,setupArt);
    return;
  }
  if (!run||!['rewards','formation','map','combat'].includes(run.phase)) {
    queueRunArt(null);
    return;
  }
  const key=JSON.stringify([run.startedAt,run.seed,modArtRevision]);
  const scene=new Set();
  const add=(queue,path)=>{
    if (path) queue.add(new URL(modImage(path),document.baseURI).href);
  };
  const card=(queue,id)=>add(queue,abilityArt(id)?.image);
  const energy=(queue,id,upgraded)=>add(queue,energyArt(id,upgraded).image);
  const foe=(queue,kind)=>{
    const enemy=enemies[kind];
    if (!enemy) return;
    add(queue,enemyTrayURL(enemy.face));
    add(queue,faceURL(enemy.face));
    if (run.phase==='map') add(queue,enemyCardArt(kind).image);
  };
  const encounterArt=(queue,node,combat)=>{
    const encounter=encounters[node?.encounter];
    if (!encounter) return;
    add(queue,`./art/boards/battlefield-${encounter.region}.webp`);
    if (locations[node.location]) add(queue,faceURL(locations[node.location].face));
    for (const kind of combat?combat.enemies.map(enemy=>enemy.kind):startingEnemies(node)) {
      foe(queue,kind);
    }
    add(queue,encounter.hex);
  };
  if (run.phase==='map') {
    add(scene,'./art/boards/map.png');
    add(scene,'/assets/start');
    add(scene,'/assets/campfire');
    add(scene,'/assets/map-card/'+run.mapLetter);
  }
  if (run.phase==='combat') {
    encounterArt(scene,run.node,run.combat);
    for (const rank of ranks) add(scene,'/assets/intention/'+rank);
    add(scene,'/assets/back/intention');
  }
  if (run.phase==='rewards') {
    for (const entry of run.reward?.add??[]) card(scene,entry?.id);
    if (!run.reward?.locked) add(scene,'./art/boards/rewards-desktop.webp?v=v376');
    for (const pair of run.reward?.locked?[]:run.reward?.rows?.flat()??[]) {
      card(scene,pair?.card?.id);
      if (pair?.virtue) add(scene,virtueArt(pair.virtue).image);
    }
    for (const virtue of Object.keys(virtues)) add(scene,virtueArt(virtue).image);
    // Older hosts supply sorted decks without hints. Never guess from their order.
    const windowArt=inRoom()?run.rewardArt:!run.reward.locked?rewardArtWindow(run):null;
    for (const id of windowArt?.cards??[]) card(scene,id);
    for (const id of windowArt?.relics??[]) energy(scene,id);
  }
  for (const [seat,hero] of run.party.entries()) {
    const actor=run.phase==='combat'?run.combat?.heroes[seat]:null;
    add(scene,'/assets/hero-mat/'+hero.id);
    for (const entry of actor?actor.hand??[]:hero.deck??[]) card(scene,entry.id);
    for (const id of hero.energy??[]) energy(scene,id);
    for (const {id,upgraded} of hero.heroic??[]) energy(scene,id,upgraded);
  }
  for (const node of run.phase==='map'&&run.route&&(run.depth<0||run.node)?availableNodes(run):[]) encounterArt(scene,node);
  if (run.phase==='rewards'||run.phase==='formation') add(scene,'./art/boards/map.png');
  if (run.phase==='combat') {
    for (const kind of run.combat.summons??[]) foe(scene,kind);
    for (const token of Object.keys(tokenRules)) add(scene,tokenArt(token).image);
    for (const hero of run.party) for (const entry of hero.deck??[]) card(scene,entry.id);
  }

  queueRunArt(key,scene);
}

document.addEventListener('visibilitychange',()=>{
  if (!document.hidden&&screen==='run') warmRunArt(state);
});

function prepareRunResume() {
  if (settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const {phase,combat,reward,node}=state;
  const party=state.party.map(({id})=>({name:heroes[id].name,image:gamePath(`/assets/hero/${id}`),color:heroColors[id]}));
  for (const portrait of party) new Image().src=portrait.image;
  pendingPhaseIntro={
    phase,act:runAct(state),resuming:true,party,
    title:phase==='formation'?'Rewards':phase==='combat'?'Combat':screenName(phase),
    subtitle:combat?encounterName(node):
      reward?(reward.locked?'Performing Virtues':'Choosing Pairs'):phase==='formation'?'Starting Ranks':undefined
  };
  if (combat) {
    const turn={team:combat.enemyTurn?'enemy':'hero',round:combat.round};
    pendingCombatMotion={events:[{mode:'turn-banner',art:[turn]}],before:new Map()};
  }
}
function paintCombatTurn(turn) {
  if (!turn.enemyTurn) releaseTurnDividers();
  const label=root.querySelector('[data-battle-turn]');
  if (label) label.textContent=turnLabel(turn);
  root.querySelector('main.battlefield')?.toggleAttribute('data-opponent-turn',Boolean(turn.enemyTurn));
  if (!turn.enemyTurn&&threatPlayback?.state.combat.round<turn.round) {
    threatPlayback=null;
    refreshThreatBadges();
  }
  if (turn.enemyTurn&&root.querySelector('.rank-threat-detail:popover-open')) markThreatSources();
}

const presentedCombatTurn=combat=>combatTurnOnScreen()??pendingCombatMotion?.previousTurn??combat;

function runNavigation() {
  const {phase,reward,combat,node}=state;
  const act=runAct(state);
  const phases=['Rewards','Map','Combat'];
  const step=phase==='rewards'||phase==='formation'?0:phase==='map'?1:2;
  let title, turn;
  if (combat) {
    turn=presentedCombatTurn(combat);
    title=encounterName(node);
  } else if (reward) title=reward.locked?'Performing Virtues':'Choosing Pairs';
  else if (phase==='formation') title='Starting Ranks';
  else if (phase==='map') title='Choosing Your Path';
  else title=phase==='victory'?'Victory!':'Defeat';
  const headingTag=terminalRun(state)||phase==='formation'?'h2':'h1';
  return `<section class="phase-title run-nav" aria-label="Run progress" data-run-act="${act}" data-run-step="${phase}${reward?.locked?'-virtues':''}">
    <div class="run-act" role="img" aria-label="Act ${act}"><span aria-hidden="true">Act</span><strong aria-hidden="true">${act}</strong></div>
    <ol class="run-nav-phases" aria-label="Act phases">${phases.map((label,index)=>
      `<li data-nav-phase="${label.toLowerCase()}">${index===step?`<span class="run-nav-phase" aria-current="step">${label}</span>`:
        `<span class="run-nav-phase run-nav-direction" role="img" title="${label}" aria-label="${label}">${index<step?'‹':'›'}</span>`}</li>`).join('')}</ol>
    <div class="run-nav-info">
      <${headingTag} tabindex="-1">${escape(title)}</${headingTag}>
      ${turn?`<span class="run-nav-turn" data-battle-turn>${turnLabel(turn)}</span>`:''}
    </div>
  </section>`;
}

function top() {
  const choosingHero=screen==='setup';
  const battle = screen==='run' ? state.combat : null;
  const readOnly=spectating();
  return `<header class="top ${screen==='run'?'top-run':choosingHero?'top-setup':''}"><div class="top-inner">
    <div class="top-brand">
      ${button('<span class="brand-gem" aria-hidden="true">◆</span><span class="brand-name">Legend of Myria</span>', 'menu', {css:'brand',label:'Legend of Myria · Main Menu',tooltip:'Main Menu'})}
      ${screen==='run'||choosingHero?versionButton(false,'Patch Notes'):''}
    </div>
    ${screen==='run'?runNavigation():
      choosingHero?'<div class="phase-title"><h1 tabindex="-1">Choose Your Hero</h1></div>':
      screen==='replay'?'<span class="top-context">Replay</span>':`<span class="top-context">${screen==='players' ? 'Adventure Setup' : screenName(state?.phase) ?? ''}</span>`}
    <div class="top-controls" data-combat-scroll="top-controls">
      ${readOnly?`<span class="teammate-view" role="status">Viewing ${escape(heroes[state.party[displayedHero()].id].name)} · Read only</span>`:screen==='replay'?'':sharedDeckTrackers()}
      <div class="tools">
        ${screen==='run'&&!readOnly?toolbarButton('map','map-view','Map',{pressed:state.phase==='map'||panel==='map-view'}):''}
        ${screen==='run'?toolbarButton('decks','deck','Decks',{pressed:panel==='deck'}):''}
        ${screen==='run'?toolbarButton('log','log','Adventure Log',{pressed:panel==='log'||showingLogDock()}):''}
        ${toolbarButton('settings','settings','Settings')}
        ${screen==='run'&&!readOnly&&!inRoom()?toolbarButton('undo','undo','Undo',{
          keyshortcuts:keyShortcut('undoKey'),
          disabled:!undoHistory.length
        }):''}
        ${screen==='run'&&!readOnly&&canDebugRun()?toolbarButton('debug','debug','Debug'):''}
        ${toolbarButton('reference','reference','Player Reference')}
      </div>
    </div>
    ${screen==='run'?`<details class="run-clock">
      <summary class="run-timer" aria-label="Elapsed run time and phase breakdown">
        ${toolbarIcon('clock')}<span class="run-timer-value" role="timer">${elapsedRunTime()}</span>
      </summary>
      <div class="submenu-surface run-clock-menu" aria-label="Time by act and phase" data-clock-times></div>
    </details>`:''}
  </div>${screen==='run'?`<div class="top-party">${partyPills(displayedHero(),!inRoom()&&Boolean(battle?.prompt||localEndChoice))}
    ${inRoom()?sharedActionStack():''}</div>`:''}</header>`;
}
function visibleCombatHand(index,choices=null) {
  const hand=state.combat.heroes[index].hand ?? (inRoom()?online.room.teammateViews?.[index]?.hand:null) ?? [];
  if (!inRoom()) {
    const queued=new Set(queuedLocalPlays().map(play=>play.command.key));
    return hand.filter(entry=>!queued.has(entry.key)||choices?.has(entry.key));
  }
  if (index!==online.room.seat) return hand;
  const queued=new Set([...(online.room.stack?.queued??[]),...pendingStackCards()]
    .map(entry=>entry.cardKey).filter(Number.isInteger));
  return hand.filter(entry=>!queued.has(entry.key)||choices?.has(entry.key));
}

function energyLeft(actor) {
  return actor.infiniteEnergy?'∞':supply(actor);
}

const heroHealthLabel=hp=>hp<=0?'Exhausted':`${hp} / 10 HP`;
function roomPlayerName(seat) {
  const player=inRoom()?online.room.players[seat]:null;
  return player?.user||player?.accountName||player?.name||'';
}
function partyTabOrder() {
  const party=state.party;
  const seats=party.map((_,seat)=>seat);
  if (state.phase==='combat'||state.phase==='formation') {
    // Higher slots are on the left of the battlefield.
    seats.sort((a,b)=>heroSlot(party,party[b])-heroSlot(party,party[a]));
  }
  return seats;
}
function partyPills(current=activeHero,locked=false) {
  const room=inRoom()?online.room:null;
  const battle=state.phase==='combat'?state.combat:null;
  const themed=battle||['rewards','map'].includes(state.phase);
  return `<div class="party-pills" data-combat-scroll="party" role="group" aria-label="Switch hero view">${partyTabOrder().map(index=>{
    const hero=state.party[index];
    const exhausted=hero.hp<=0;
    const account=roomPlayerName(index)||(room?`Player ${index+1}`:
      online.user?.name??(state.party.length===1?'Local player':`Local player ${index+1}`));
    const difficulty=room?null:difficultySummary(hero.modifiers);
    const tabDetail=room?account:difficulty.short;
    const detailLabel=room?account:difficulty.full;
    const choosing=combatPresentationPending()?null:state.combat?.waitingFor??state.combat?.contexts[state.combat?.prompt?.context]?.hero;
    const draft=state.phase==='rewards'&&state.reward;
    const disconnected=room?.connections?.[index]===false;
    const status=disconnected?' · DC':state.phase==='combat'?
      (choosing===index?'':isReady(index)?' · Ready':room&&!exhausted?' · Playing':''):
      isReady(index)?' · Ready':room&&draft?(draft.locked?' · Resolving Virtues':' · Choosing'):'';
    const name=heroes[hero.id].name;
    const health=heroHealthLabel(hero.hp);
    const ready=!disconnected&&(isReady(index)||status===' · Ready');
    const statusMarkup=disconnected?' · <b class="dc-label">DC</b>':battle&&ready
      ?(room&&!exhausted?'<span class="party-status-reserve" aria-hidden="true"> · Playing</span>':'')
      :status===' · Ready'?' · <b class="ready-label">Ready</b>':escape(status);
    const tab=button(`${heroPortrait(hero.id)}<span><strong>${name}</strong><small><span data-party-health>${health}</span>${statusMarkup}</small>
      <small class="${room?'party-player-name':'party-difficulty'}" title="${escape(detailLabel)}">${escape(tabDetail)}</small></span>`,
    'active',{value:index,css:'party-pill',pressed:current===index,ariaDisabled:locked,controls:'party-preview',expanded:false,
      label:`${name} · ${health}${status} · ${account}${room?'':' · '+detailLabel}`,keyshortcuts:battle?undefined:'I'});
    const count=battle?visibleCombatHand(index).length:0;
    const energy=battle?energyLeft(battle.heroes[index]):0;
    return `<div class="party-member${disconnected?' party-disconnected':''}${ready?' party-ready':''}${exhausted?' party-exhausted':''}${themed?' party-themed':''}${battle?' party-combat-member':''}" data-party-hero="${index}" data-hero-id="${hero.id}" data-party-info="${escape(account)}"
      ${themed?`style="--party-hero-color:${exhausted?'#898989':heroColors[hero.id]}"`:''}>
      ${tab}${battle?`<button type="button" class="party-counts" data-act="party-preview" data-val="${index}"
        aria-controls="party-preview" aria-expanded="false" aria-label="${name} · ${ready?'Ready':`${count} ${count===1?'card':'cards'} in hand · ${energy} Energy available`} · View cards">
        <span class="party-hand-count"><img src="${gamePath('/assets/back/main')}" alt=""><b>${count}</b></span>
        <span class="party-energy-count"><img src="./art/reference/Combat_Energy_Gem.png" alt=""><b>${energy}</b></span>
        ${ready?'<span class="party-ready-badge" aria-hidden="true">READY</span>':''}
      </button>`:''}</div>`;
  }).join('')}</div>`;
}
function paintPartyConnections() {
  const pills=root.querySelector('.top-party .party-pills');
  if (!pills) return;
  const template=document.createElement('template');
  template.innerHTML=partyPills(displayedHero());
  for (const tab of [...pills.children]) {
    const seat=tab.dataset.partyHero;
    const next=template.content.querySelector(`[data-party-hero="${seat}"]`);
    if (!next||next.classList.contains('party-disconnected')===tab.classList.contains('party-disconnected')) continue;
    const focusAction=tab.contains(document.activeElement)?document.activeElement.dataset.act:null;
    const tray=root.querySelector(`[data-event-anchor="hero:${seat}"] .hero-mat`);
    tray?.toggleAttribute('data-ready',next.classList.contains('party-ready'));
    tab.replaceWith(next);
    if (focusAction) next.querySelector(`[data-act="${focusAction}"]`)?.focus({preventScroll:true});
  }
}
const percentFormat=new Intl.NumberFormat('en',{style:'percent',maximumFractionDigits:8});
const hitPercent=chance=>percentFormat.format(chance);
const damageRange = ({minDamage,damage}) => minDamage===damage?damage:`${minDamage}–${damage}`;
const hitOdds = ({chance,maxChance}) => chance===maxChance?hitPercent(chance):`${hitPercent(chance)}–${hitPercent(maxChance)}`;
function threatDamageLabel(threat) {
  const odds=threat.sources.map(hitOdds);
  const damage=`${damageRange(threat)} damage`;
  if (threat.sources.every(source=>source.chance===1)) return damage;
  return odds.every(oddsLabel=>oddsLabel===odds[0])
    ? `${damage} (${odds[0]})`
    : `${damage} · Hit odds (${odds.join(', ')})`;
}
function threatBadge(incoming,preview,slot,name,occupant,heroName) {
  const solo=state.party.length===1;
  if (solo&&preview) incoming=preview;
  const sources=[...new Set(incoming.sources.map(source=>source.id))];
  const heading=solo||occupant?'Incoming to '+(solo?heroName:occupant):'Total incoming';
  const personal=preview&&!solo?`<b class="rank-threat-personal">${escape(heroName)}: ${threatDamageLabel(preview)}</b>`:'';
  return `<button type="button" class="rank-threat" data-threat-sources="${escape(sources.join(' '))}"
    aria-label="${escape(name+' damage forecast')}" aria-describedby="rank-threat-${slot}">
    <strong>${damageRange(incoming)}</strong> DMG
    <span class="rank-threat-detail" id="rank-threat-${slot}" role="tooltip" popover="manual"><b>${escape(heading)}: ${damageRange(incoming)} damage</b>
    ${incoming.sources.map(source=>`<span>${escape(source.name)}: ${damageRange(source)}${source.chance<1?` (${hitOdds(source)})`:''}</span>`).join('')||'<span>No attacks aimed here.</span>'}
    ${personal}</span>
  </button>`;
}

function unrevealedIntentions() {
  return new Set([...pendingIntentions(),...(pendingCombatMotion?.events??[]).flatMap(event=>
    event.mode==='deal'&&event.to?.startsWith('intention:')?[event.to]:[])]);
}

const lethalThreat=(hero,incoming)=>hero?.hp>0&&incoming?.damage>=hero.hp;

function forecastShownThreat(move) {
  const playback=threatPlayback;
  return incomingDamage(playback?.state??state,
    {details:true,move,hiddenIntentions:playback?.resolved??unrevealedIntentions()});
}

function resolvePlayedThreat(slot) {
  if (!threatPlayback) return;
  threatPlayback.resolved.add(slot);
  refreshThreatBadges();
}

function refreshThreatBadges() {
  if (screen!=='run'||(state.phase!=='combat'&&!threatPlayback)) return;
  const viewer=displayedHero();
  const viewerName=heroes[state.party[viewer].id].name;
  const currentSlot=heroSlot(state.party,state.party[viewer]);
  const slots=heroSlots(state.party.length);
  const threats=forecastShownThreat();
  for (const piece of root.querySelectorAll('.board-hero[data-motion-rank]')) {
    const old=piece.querySelector('.rank-threat');
    if (!old) continue;
    const slot=Number(piece.dataset.heroSlot);
    const hero=state.party.find(hero=>heroSlot(state.party,hero)===slot);
    const incoming=threats[slot];
    const preview=currentSlot!==slot?forecastShownThreat({hero:viewer,slot})[slot]:null;
    const template=document.createElement('template');
    template.innerHTML=threatBadge(incoming,preview,slot,heroSlotLabel(slots,slot),hero?.hp>0?heroes[hero.id].name:null,viewerName);
    const next=template.content.firstElementChild;
    piece.classList.toggle('board-threat',incoming.attacks>0);
    piece.querySelector('.hero-mat')?.toggleAttribute('data-lethal-glow',lethalThreat(hero,incoming));
    const hadFocus=old===document.activeElement;
    const wasOpen=old.querySelector('.rank-threat-detail:popover-open');
    if (wasOpen) markThreatSources();
    old.replaceWith(next);
    if (hadFocus) next.focus({preventScroll:true});
    if (wasOpen) markThreatSources(next);
  }
}

function heroPieces(battle=null,boardOptions=null,resolvingEffect=null,awaitingChoice=false) {
  const threats = battle ? forecastShownThreat() : null;
  const viewer=battle?displayedHero():null;
  const viewerName=battle?heroes[state.party[viewer].id].name:null;
  const currentSlot=battle?heroSlot(state.party,state.party[viewer]):-1;
  const formation = state.phase==='formation';
  const slots=heroSlots(state.party.length);
  return slots.map((rank,slot)=>{
    const name=heroSlotLabel(slots,slot);
    const side=slots[slot+1]===rank?0:slots[slot-1]===rank?1:null;
    const index=state.party.findIndex(hero=>heroSlot(state.party,hero)===slot);
    const hero=state.party[index];
    const exhausted=battle&&hero?.hp<=0;
    const viewed=battle&&index===viewer;
    const ready=battle&&hero&&isReady(index)&&(!inRoom()||online.room.connections?.[index]!==false);
    const playerName=battle&&hero?roomPlayerName(index):'';
    const activeTray=hero&&gamePath(`/assets/hero-mat/${hero.id}`);
    const effect = boardOptions?.heroes.get(index);
    const destination=boardOptions?.slots?.get(slot);
    const incoming=threats?.[slot];
    const preview=battle&&currentSlot!==slot?forecastShownThreat({hero:viewer,slot})[slot]:null;
    const canMove=battle&&canMoveHero(inRoom()?combatPlanningState():state,activeHero,slot);
    const canSetRank=formation&&!spectating()&&index!==activeHero;
    const canDrag=hero&&(!inRoom()||index===activeHero)&&(formation||battle&&slots.some((_,dest)=>canMoveHero(inRoom()?combatPlanningState():state,index,dest)));
    return `<div ${battle||formation?`data-hero-slot="${slot}"`:''} ${battle?`data-motion-rank="${rank}" data-ping="rank:${slot}" data-ping-name="${escape(name)}"`:''}
      ${hero?`data-event-anchor="hero:${index}"`:''}
      class="board-piece board-hero ${side!==null?'split-hero-slot':''} ${incoming?.attacks?'board-threat':''}" style="${point(heroRank(rank,side))}" aria-label="${name} hero slot">
      ${canSetRank?button('','formation-rank',{value:slot,css:'formation-slot-target',label:`Move ${heroes[state.party[activeHero].id].name} to ${name}`}):''}
      ${hero?`<button class="hero-mat ${canDrag?'draggable-hero':''} ${effect?'piece-targetable':''}" type="button" ${battle?pingAttributes(`hero:${index}`,heroes[hero.id].name):''} ${canDrag?'data-drag-hero':''}
        data-act="${effect?'effect':'active'}" data-val="${effect?.index??index}" aria-label="${effect?'Choose ':''}${heroes[hero.id].name}, ${name}, ${exhausted?heroHealthLabel(hero.hp):hero.hp+' HP'}${playerName?', '+escape(playerName):''}"
        ${ready?'data-ready':''} ${viewed?'data-viewed-hero':''} ${viewed&&awaitingChoice?'data-choice-glow':''} ${lethalThreat(hero,incoming)?'data-lethal-glow':''} ${effect?'':`aria-pressed="${index===(battle?viewer:activeHero)}"`}>
        <img src="${activeTray}"${exhausted?' data-tray-exhausted':''} alt="" draggable="false"><span class="mat-hp"${exhausted?' hidden':''}>${hero.hp}</span>
        ${battle?boardTokens(presentedBoardTokens(`hero:${index}`,battle.heroes[index])):''}
        ${playerName?`<span class="hero-tray-caption" aria-hidden="true"${settings.reduceAnimations?' data-reduce-motion':''}>${escape(playerName)}</span>`:''}
      </button>`:''}
      ${battle&&hero?heroTrayHelp(index,true):''}
      ${resolvingEffect?.performer===index?sharedEffectPopup(resolvingEffect):''}
      ${incoming?threatBadge(incoming,preview,slot,name,hero?.hp>0?heroes[hero.id].name:null,viewerName):''}
      ${canMove?button(hero?'Swap':'Move','move',{value:slot,css:'board-move',label:`${hero?'Swap into':'Move to'} ${name}`}):''}
      ${destination?`<button type="button" class="piece-targetable flight-slot-target" data-act="effect" data-val="${destination.index}"
        aria-label="${hero?`Swap with ${escape(heroes[hero.id].name)} in`:'Fly to'} ${name}"><span${side===0?' data-compact-label="Fwd"':''}>${name.split(' · ').at(-1)}</span></button>`:''}
    </div>`;
  }).join('');
}

function tabletop(label, id, mat, pieces) {
  return `<div class="tabletop-scroll" data-tabletop="${id}"${id==='battle'?' id="combat-tabletop"':''} tabindex="0" role="region" aria-label="${label}">
    <div class="tabletop-mat" style="--mat:url(${modImage(mat)})">${pieces}</div>
  </div>`;
}

function rewardsBoard(draft) {
  const board=mobileRewards.matches?'mobile':'desktop';
  const pairs=draft.picks[0].length===4?'two pairs from each row':'one pair from each row';
  const returning=[...rewardReturns.values()].at(-1);
  const previousHint=root.querySelector('main.rewards:not(.reward-draft-outgoing) .reward-draft-instruction');
  const hintDismissed=previousHint?.hasAttribute('data-hint-dismissed');
  const hintAge=previousHint?.getAnimations()[0]?.currentTime??0;
  const pieces=draft.rows.flatMap((row,r)=>row.map((pair,c)=>{
    const owner=draft.picks.findIndex(picks=>picks.some((pick,index)=>index%2===r&&pick===c));
    const definition=describeCard(pair.card);
    const ownerId=state.party[owner]?.id;
    const ownerName=ownerId?heroes[ownerId].name:'';
    const label=`${r===0?'Top':'Bottom'} pair ${c+1}, ${definition.name} and ${pair.virtue}${ownerName?', selected by '+ownerName:''}`;
    const ownership=owner>=0?`;--owner-color:${heroColors[state.party[owner].id]};--owner-name-length:${ownerName.length}`:'';
    const local=owner>=0&&owner===activeHero;
    return `<button class="board-piece board-reward pair-${r} ${owner>=0?'pair-claimed':''} ${local?'pair-local':''} ${rewardReturns.has(`${r},${c}`)?'pair-returning':''}" style="${point(rewardPair(r,c))}${ownership}"
      type="button" data-act="reward-pair" data-val="${r},${c}" ${ownerId?`data-reward-owner="${ownerId}"`:''} ${spectating()?'':'data-drag-reward'}
      data-ping="reward:${r},${c}" data-ping-name="${escape(definition.name+' · '+pair.virtue)}"
      aria-label="${escape(label)}" aria-keyshortcuts="I Space" aria-pressed="${owner===displayedHero()}">
      ${artImage(entryArt(pair.card),'pair-ability')}
      ${artImage(virtueArt(pair.virtue),'pair-virtue')}
      ${ownerName?`<span class="pair-owner" aria-hidden="true">${escape(ownerName)}</span>`:''}
    </button>`;
  })).join('');
  const zoom=rewardsZoom;
  return `<div class="reward-draft" data-reward-board="${board}" ${zoom>1?'data-reward-zoomed':''}
    style="--reward-zoom:${zoom}" id="rewards-tabletop" role="region" aria-label="Rewards board with six top and six bottom pairs">
    <div class="reward-draft-frame"><div class="tabletop-mat reward-draft-mat" data-reward-draft="${state.startedAt}:${state.depth}:${activeHero}" style="--mat:url(${modImage('./art/boards/rewards-desktop.webp?v=v376')})">${pieces}</div>
      ${board==='desktop'?`<div class="reward-side-target reward-side-target-left" aria-hidden="true" hidden></div>
        <div class="reward-side-target reward-side-target-right" aria-hidden="true" hidden></div>`:''}
      <p class="reward-draft-instruction" ${hintDismissed?'data-hint-dismissed':''}
        data-drop-label="Drag ${pairs} to the middle." style="--reward-hint-offset:${-hintAge}ms">${zoom>1?
        'Pan from the open board. Drag pairs to the middle.':`Drag ${pairs} to the middle.`}</p>
      <button type="button" class="reward-drop${returning?' reward-drop-confirmed':''}" data-act="drop-reward"
        ${returning?'disabled':'hidden'}>${returning?.label??''}</button></div>
  </div>`;
}

function virtueArt(name) {
  return {name,image:`/assets/virtue/${virtueFace[name]}`};
}

function animateRewardPicks(previous) {
  const board=root.querySelector('[data-reward-draft]');
  if (!board||previous.dataset.rewardDraft!==board.dataset.rewardDraft) return;
  const oldPicks=new Set([...previous.querySelectorAll('.board-reward.pair-local')].map(pair=>pair.dataset.val));
  for (const pair of board.querySelectorAll('.board-reward')) {
    const selected=pair.classList.contains('pair-local');
    if (selected===oldPicks.has(pair.dataset.val)) continue;
    const frames=[
      {scale:'1',easing:'cubic-bezier(.18,.72,.28,1)'},
      {scale:selected?'1.07 1.12':'.94 .89',offset:.4,easing:'ease-out'},
      {scale:'1'}
    ];
    const delay=pair.classList.contains('pair-returning')?rewardReturnDuration:0;
    pair.dataset.pickMotion='';
    const animations=[...pair.querySelectorAll('img')].map(face=>
      animateMotion(face,frames,{duration:selected?340:270,delay}));
    Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>delete pair.dataset.pickMotion);
  }
}

function artImage(item, css = '', lazy = false) {
  const help=item.image.startsWith('/assets/token/')?tokenHelp(item.name):'';
  return `<img ${css?`class="${css}"`:''} ${lazy?'loading="lazy"':''} src="${escape(gamePath(item.image))}" alt="" ${help?`title="${escape(help)}"`:''} draggable="false">`;
}
function artButton(item, action = 'card-face', options = {}) {
  const image=artImage(item,options.faceCss,options.lazy);
  const face = options.discountedCost === undefined ? image
    : `<span class="discounted-face">${image}<span class="discounted-cost" aria-hidden="true">${options.discountedCost}</span></span>`;
  return button(face+(options.overlay??''), action, {
    ...options, value:options.value ?? item.image, label:options.label ?? item.name,
    css:`art-button ${options.discountedCost === undefined?'':'discounted-card'} ${options.css ?? ''}`
  });
}
function resourceFace(item,identity,{spent,activating,activation,bottomAction,condition,triggerReady,heroicFace,choice}) {
  const splitActivation=bottomAction?.action==='activate-resource-energy';
  const actionLabel=splitActivation
    ? `<span class="activation-energy-label">Activate: Add ${artImage({image:'/art/reference/Combat_Energy_Gem.png',name:''})}</span>`
    : bottomAction?.action==='downgrade'
      ? '<span class="downgrade-label">Downgrade</span><span class="downgrade-symbol" aria-hidden="true">↓</span>'
      : bottomAction?.label;
  const glow=condition||triggerReady?'card-glow-ready':activation?.type==='enhancement'?'card-glow-playable':'';
  return `<div class="resource-face"><div class="resource-card ${spent?'spent':''} ${activating?'activating':''} ${bottomAction?'three-actions':''} ${splitActivation?'split-activation':''} ${spent&&bottomAction&&!bottomAction.disabled?'spent-action-ready':''} ${condition?'condition-ready':''} ${triggerReady?'trigger-ready':''}" data-resource-card="${identity}"
    ${heroicFace?`data-heroic-face="${heroicFace}"`:''}
    ${activation?`data-drag-activate="${activation.type}" data-resource="${activation.index??activation.key}"`:''}>
    ${button(artImage(item,glow)+(choice?.mark?handChoiceMark(choice.mark,'hand-choice-mark'):''),choice?'effect':'card-face',{
      value:choice?.index??item.image,css:'art-button resource-inspect'+(choice?' resource-choice':'')+(choice?.action==='Lose'?' energy-loss-choice':''),
      label:choice?choice.action+' '+item.name:item.name+(triggerReady?' · Effect pending':bottomAction?.action==='downgrade'?' · Can downgrade':spent?' · Spent':condition?' · Condition met':''),
      keyshortcuts:activation?keyShortcut('activateCardKey'):undefined
    })}
    ${activation||bottomAction?button('Activate','activate-resource',{
      css:'resource-action activation-zone',label:'Activate '+item.name,disabled:!activation
    }):''}
    ${bottomAction?button(actionLabel,bottomAction.action,{
      css:'resource-action bottom-zone',label:bottomAction.label+' '+item.name,
      value:bottomAction.index,disabled:bottomAction.disabled
    }):''}
  </div></div>`;
}
const energyPriority = source => source.type==='heroic'||Object.hasOwn(heroes,source.id)?0:source.id==='basic'?2:1;
// Sort the view without changing the Energy indices used by combat actions.
function resourceOrder(items, isSpent, priority=()=>0) {
  return items.map((entry,index)=>({entry,index,spent:isSpent(entry)}))
    .sort((a,b)=>Number(a.spent)-Number(b.spent)||priority(a.entry)-priority(b.entry));
}
function combatStripSize(count,spent=0,resources=false) {
  const width=count-spent+(spent?7/5+(spent-1)*7/15:0);
  return {
    width, spentGaps:Math.max(0,spent-1), readyGaps:Math.max(0,count-spent-1), gaps:Math.max(0,count-1-Math.max(0,spent-1)),
    pixels:(resources?5:4)+(count?0:96), resources
  };
}
function combatStripStyle({width,gaps,pixels,resources}) {
  return `--strip-weight:${width};--strip-basis:calc(${pixels}px + ${gaps*.35+Number(resources)*.5}rem)`;
}

function resourceStripSize(cards) {
  return combatStripSize(cards.length,cards.filter(card=>card.spent).length,true);
}

function resourceStrip(zone,label,size,contents) {
  return `<section class="combat-resources ${zone}-area" aria-label="${label}"
    style="${combatStripStyle(size)};--ready-gaps:${size.readyGaps};--spent-gaps:${size.spentGaps}"><span class="combat-strip-separator" data-combat-divider="${zone}" aria-hidden="true"></span>${contents}</section>`;
}


function combatStripWidth(section,count=Infinity) {
  const strip=section.querySelector('.hand-scroll,.resource-cards')??section;
  const cards=[...strip.querySelectorAll('[data-motion-slot]:not([hidden])')].slice(0,count);
  const style=getComputedStyle(strip);
  const gap=(parseFloat(style.columnGap)||0)*Math.max(0,cards.length-1);
  const faces=cards.reduce((width,card,index)=>width+card.getBoundingClientRect().width+
    (index<cards.length-1?parseFloat(getComputedStyle(card).marginInlineEnd)||0:0),0);
  const edges=section.clientWidth-strip.clientWidth+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+2;
  return Math.ceil(faces+gap+edges)+(cards.length?0:96);
}

function fitMobileResourceDivider(tray,play,energy) {
  delete tray.dataset.mobileResourceFit;
  const energyWidth=energy.offsetWidth, room=energyWidth+play.offsetWidth;
  if (!room) return;
  const widthNeeded=section=>getComputedStyle(section.querySelector('.resource-cards')).display==='grid'
    ?section.offsetWidth:combatStripWidth(section);
  const energyNeeded=widthNeeded(energy), playNeeded=widthNeeded(play);
  // Leave spare room beyond the last strip, or give it to the strip that scrolls.
  let fittedEnergy=Math.min(energyNeeded,Math.max(room-playNeeded,energyWidth));
  if (energyNeeded+playNeeded<=room) {
    fittedEnergy=tray.hasAttribute('data-in-play-first')?room-playNeeded:energyNeeded;
  } else {
    const firstEnergy=combatStripWidth(energy,1), firstPlay=combatStripWidth(play,1);
    if (firstEnergy+firstPlay<=room) {
      fittedEnergy=Math.max(firstEnergy,Math.min(room-firstPlay,fittedEnergy));
    }
  }
  tray.style.setProperty('--mobile-energy-fit',fittedEnergy+'px');
  tray.style.setProperty('--mobile-play-fit',room-fittedEnergy+'px');
  tray.dataset.mobileResourceFit='';
}

// Spending a card changes its orientation, not the space assigned to its row.
function resourceLayout(area) {
  if (!area) return null;
  const cards=[...area.querySelectorAll('.resource-stack[data-motion-slot]')];
  const ready=selector=>area.querySelector(selector+' .resource-stack:not(.spent-stack)');
  const play=!!ready('.play-area'),energy=!!ready('.energy-area');
  return {
    energyOnly:!!area.querySelector('.energy-area')&&!area.querySelector('.play-area'),
    roster:cards.map(spentLayoutKey).sort().join(','),
    spent:cards.filter(node=>node.matches('.spent-stack')).length,
    need:area.style.getPropertyValue('--resource-need'),
    split:area.style.getPropertyValue('--resting-play-height')||(play===energy?'50%':play?'60%':'40%'),
    locked:!!area.style.getPropertyValue('--resting-play-height')
  };
}

function fitDesktopResourceDivider(area,previous) {
  const hand=area.querySelector('.hand-scroll');
  const face=Math.min(200,Math.max(0,(hand.clientHeight-20)/1.69));
  area.style.setProperty('--hand-face',face+'px');
  if (previous?.need) {
    const current=resourceLayout(area);
    if (previous.roster===current.roster && (current.spent>previous.spent ||
        current.spent===previous.spent && previous.locked)) {
      area.style.setProperty('--resource-need',previous.need);
      area.style.setProperty('--resting-play-height',previous.split);
      // The new DOM may already have measured the automatic all-spent split.
      // Settle that CSS transition before capturing any card flight anchors.
      for (const row of area.querySelectorAll('.combat-resources')) {
        for (const animation of row.getAnimations()) {
          if (animation.transitionProperty==='height') animation.finish();
        }
      }
      return;
    }
  }
  area.style.removeProperty('--resting-play-height');
  const rows=[...area.querySelectorAll('.combat-resources:not([hidden])')];
  const ready=rows.filter(row=>row.querySelector('.resource-stack:not(.spent-stack)'));
  // Measure the resting split so moving the pointer never shifts the divider.
  let needed=0;
  for (const row of rows) {
    const strip=row.querySelector('.resource-cards');
    const count=strip.childElementCount;
    if (!count) continue;
    const spent=strip.querySelectorAll('.spent-stack').length;
    const share=rows.length===1 ? 1 : ready.length!==1 ? .5 : ready[0]===row ? .6 : .4;
    const chrome=row.offsetHeight-strip.offsetHeight;
    const width=Math.min(200,Math.max(60,(area.clientHeight*share-chrome-20)*5/7));
    const edges=row.offsetWidth-strip.offsetWidth+22;
    const gap=parseFloat(getComputedStyle(strip).columnGap)||0;
    // Reserve the name strip of each additional spent card before borrowing hand space.
    const upright=count-spent;
    const stack=spent ? 1.4*(1+(spent-1)*.17) : 0;
    needed=Math.max(needed,edges+width*(upright+stack)+gap*Math.max(0,upright-Number(!spent)));
  }
  area.style.setProperty('--resource-need',Math.ceil(needed)+'px');
}

// A local view choice survives redraws and turn changes within this fight.
let expandedResourceRow='';
function fitCombatResources(previous) {
  if (screen!=='run'||state?.phase!=='combat'||settings.resizeResourceRows) expandedResourceRow='';
  if (desktopCards.matches) {
    const area=root.querySelector('.battlefield .hand-area');
    if (area) fitDesktopResourceDivider(area,previous);
    return;
  }
  const tray=root.querySelector('.combat-cards[data-mobile-resource-balance]');
  if (tray) fitMobileResourceDivider(tray,tray.querySelector('.play-area'),tray.querySelector('.energy-area'));
}
window.addEventListener('resize',()=>fitCombatResources());

const handLayoutSelector='.hand-scroll > .card-stack[data-motion-slot]';
const combatLayoutSelector='.combat-cards [data-motion-slot], [data-combat-divider]';
const spentLayoutKey=node=>node.dataset.motionSlot??node.dataset.combatDivider;
function animateCombatLayout(before,{duration=260,delay=0,includeResources=true,handWidth,selector=combatLayoutSelector}={}) {
  const timing={duration,delay,easing:'ease-in-out',fill:'backwards'};
  for (const node of root.querySelectorAll(selector)) {
    if (node.hasAttribute('data-slide-aside')||node.querySelector('.motion-resource-covered')||!includeResources&&node.matches('.resource-stack')) continue;
    const old=before.get(spentLayoutKey(node));
    const box=node.getBoundingClientRect();
    if (!old?.width||!old.height||!box.width||!box.height) continue;
    const x=old.x+old.width/2-box.x-box.width/2;
    const y=old.y+old.height/2-box.y-box.height/2;
    if (Math.abs(x)<1&&Math.abs(y)<1&&Math.abs(old.width-box.width)<1&&Math.abs(old.height-box.height)<1) continue;
    animateMotion(node,[{translate:`${x}px ${y}px`,scale:`${old.width/box.width} ${old.height/box.height}`},
      {translate:'0 0',scale:'1 1'}],timing);
  }
  const hand=root.querySelector('[data-combat-scroll="hand"]');
  const width=hand?.getBoundingClientRect().width;
  if (handWidth&&width&&Math.abs(handWidth-width)>=1) {
    animateMotion(hand,[{width:handWidth+'px'},{width:width+'px'}],timing);
  }
}

function entryArt(entry) {
  return entry.type?energyArt(entry.id,entry.upgraded):abilityArt(entry.id);
}
const abilitiesInPlay = actor => actor.played.filter(entry=>['Sustain','Enhancement'].includes(describeCard(entry).type));
const abilitySpent = entry => !entry.activating&&Boolean(entry.done && describeCard(entry).type==='Sustain' || supportsActivation(entry.id) && !entry.ready);
function visibleEvents() {
  return state.visualEvents ?? [];
}

const featuredEvents = new Set(['transform','relic','outcome']);
const turnPresentationPending=()=>Boolean(turnPlaybackRemaining()||autoEnergyPresentation||pendingCombatMotion?.autoEnergy||
  pendingCombatMotion?.events.some(event=>event.mode==='turn-banner'||event.mode==='auto-energy'));
const combatPresentationPending=()=>Boolean(autoEnergyPresentation||pendingCombatMotion||combatPlaybackRemaining());
function announceRunLog(message) {
  const latest=state.visualEvents?.at(-1);
  if (latest?.kind==='exhausted-hit'&&message===latest.label+'.'&&combatPresentationPending()) {
    pendingCombatAnnouncement=message;
    return;
  }
  pendingCombatAnnouncement=null;
  document.querySelector('#announcement').textContent=message;
}
function scheduleCombatPresentation() {
  clearTimeout(combatPresentationTimer);
  if (screen!=='run'||state?.phase!=='combat'||autoEnergyPresentation) return;
  const wait=combatPlaybackRemaining();
  if (wait>0&&(turnPresentationPending()||state.combat.prompt||localEndChoice||pendingCombatAnnouncement||
    Number.isInteger(state.combat.waitingFor)||online.room?.resolvingEffect||
    autoReadyEnabled()&&!spectating()&&!isReady()&&canAutoReady(state,activeHero))) {
    combatPresentationTimer=setTimeout(()=>render(),Math.ceil(wait)+1);
  } else if (!wait&&pendingCombatAnnouncement) {
    announceRunLog(pendingCombatAnnouncement);
  }
}

const campfireHealingChange=(hero,before)=>({
  before,after:hero.hp,amount:hero.modifiers.includes('heroic')?5:hero.hp-before
});

function presentEvents(previous, reset=false) {
  if (!reset) sound(rewardSound(previous,state));
  if (reset) clearPopup();
  if (state.phase!=='map') pendingMapReveal=null;
  if (state.phase==='rewards'&&!state.reward.locked) {
    const oldRows=previous?.reward?.rows;
    pendingRewardDeal ||= !oldRows || state.reward.rows.some((row,r)=>row.some((pair,c)=>
      pair.card.id!==oldRows[r][c].card.id || pair.virtue!==oldRows[r][c].virtue));
  }
  const motion = state.combat?.motionEvents ?? (previous?.combat ? state.lastCombatMotion : []);
  const priorSerial=previous?.combat?.motionSerial??0;
  const sameBoard=previous?.combat&&previous.node?.id===state.node?.id
    &&(!state.combat||(state.combat.motionSerial??0)>=priorSerial);
  const serial=sameBoard?priorSerial:0;
  const unseen=motion?.filter(event=>event.id>serial)
    .map(event=>heroicCue(event,sameBoard?previous.combat:null,state.combat))??[];
  if (settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const event of unseen) {
      if (event.mode==='death'&&event.from?.startsWith('target:enemy-')) {
        sound(enemyDeathCue(enemyDeathStyle(motion,event.from)));
      } else sound(soundFor(event,state.party.length));
      if (event.mode==='energy-gain'&&event.art[0]?.previousImage) {
        const fight=combatIdentity();
        setTimeout(()=>{ if (screen==='run'&&state?.combat&&combatIdentity()===fight) sound('energy'); },heroicFlipMs);
      }
    }
  }
  if (!activeCampfireUse?.resting&&previous&&!previous.campfire&&state.campfire&&['map','rewards','formation'].includes(state.phase)) {
    activeCampfireUse?.cancel();
    pendingCampfireUse=state.party.map((hero,index)=>campfireHealingChange(hero,previous.party[index].hp));
  }
  if (!settings.reduceAnimations && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const before=previous?.combat, after=state.combat;
    if (sameBoard&&unseen.some(event=>event.mode==='turn-banner'&&event.art[0]?.team==='enemy')) {
      const cloneTokens=actor=>({...actor,tokens:{...actor.tokens}});
      threatPlayback={
        state:{...previous,combat:{...before,heroes:before.heroes.map(cloneTokens),
          enemies:before.enemies.map(cloneTokens),location:cloneTokens(before.location)}},
        resolved:new Set()
      };
    }
    if (state.phase==='rewards'&&!spectating()) {
      const seat=displayedHero();
      const plan=planRewardMotion(previous,state,seat);
      if (plan) {
        const outgoing=plan.type==='claim'?captureRewardView(root,'main.rewards'):null;
        const before=captureRewardCards(root);
        const source=committedCardPose&&before.get(committedCardPose.slot);
        if (source) {
          Object.assign(source,{box:committedCardPose.box,visible:true});
          if (plan.type==='improve'&&committedCardPose.upgrade) {
            source.art=committedCardPose.upgrade;
            plan.flip=false;
          }
        }
        pendingRewardMotion={plan,before,hero:heroes[state.party[seat].id].name,outgoing};
      }
      if (before&&state.reward.bonus&&state.node) pendingRewardBonus=encounterName(state.node);
    }
    if (previous&&state.phase==='map'&&previous.phase!=='map') {
      pendingMapReveal={creating:state.depth===-1,ids:availableNodes(state).map(node=>node.id)};
      if (['rewards','formation'].includes(previous.phase)) pendingPhaseIntro={phase:'map',title:'Map'};
    }
    if (previous?.phase==='map'&&after&&state.node?.id!==previous.node?.id) {
      pendingMapTravel=captureMapTravel(root,state.node.id);
      pendingPhaseIntro={phase:'combat',title:'Combat',subtitle:encounterName(state.node)};
    }
    pendingBattleIntro=Boolean(after&&(pendingBattleIntro||!before||previous.node?.id!==state.node?.id||after.motionSerial<before.motionSerial));
    if (pendingBattleIntro && after.campfireHealing) {
      pendingCampfireRest=after.campfireHealing.map((amount,index)=>campfireHealingChange(state.party[index],state.party[index].hp-amount));
    }
    if (before&&after&&!pendingBattleIntro) {
      const shifted=new Set(unseen.flatMap(event=>
        event.art[0]?.moves?.map(move=>move.anchor)??(['summon-shift','death-advance','push-move'].includes(event.mode)?event.art[0].anchors:[])));
      const changed=state.party.flatMap((hero,index)=>{
        const anchor=`hero:${index}`;
        return shifted.has(anchor)||heroSlot(state.party,hero)===heroSlot(previous.party,previous.party[index])?[]:[anchor];
      });
      const oldSlots=new Map(before.enemies.map(foe=>[foe.id,foe.slot]));
      const advancing=after.enemies.filter(foe=>(foe.hp===null||foe.hp>0)&&oldSlots.has(foe.id)&&oldSlots.get(foe.id)!==foe.slot&&!shifted.has('target:'+foe.id))
        .map(foe=>'target:'+foe.id);
      let deathIndex=unseen.findIndex(event=>event.mode==='death'&&event.from.startsWith('target:enemy-'));
      if (advancing.length&&deathIndex>=0) {
        for (let i=deathIndex+1;i<unseen.length;i++) {
          const event=unseen[i];
          if (event.sequential||['enemy-step','turn-banner','summon-shift'].includes(event.mode)) break;
          if (event.mode==='death'&&event.from.startsWith('target:enemy-')) deathIndex=i;
        }
        unseen.splice(deathIndex+1,0,{mode:'death-advance',from:null,to:null,art:[{anchors:advancing}]});
      } else changed.push(...advancing);
      if (!shifted.has('target:location')&&after.location.hp!==0&&before.location.slot!==after.location.slot) changed.push('target:location');
      unseen.push(...changed.map(anchor=>({mode:'relocate',from:anchor,to:anchor,art:[]})));
    }
    if (before&&state.phase==='rewards') pendingPhaseIntro={...actPhaseIntro(state),instantBlack:true};
    pendingBattleResult=Boolean(before&&(terminalRun(state)||state.phase==='rewards')&&root.querySelector('main.battlefield'));
    if (unseen.length) {
      const previousTurn=sameBoard&&unseen.some(event=>event.mode==='turn-banner')
        ?{round:before.round,enemyTurn:before.enemyTurn}:null;
      const anchors=captureCombatAnchors(unseen);
      if (committedCardPose) {
        const {slot,box}=committedCardPose;
        const anchor=anchors.get(slot);
        if (anchor?.element) {
          Object.assign(anchor,{box,point:[box.left+box.width/2,box.top+box.height/2],preservePose:true});
          if (anchor.resourceCard) Object.assign(anchor.resourceCard,{width:box.width,height:box.height});
        }
      }
      const previousPiles=new Map(sameBoard?before.heroes.flatMap((hero,seat)=>
        ['draw','discard','energyDeck'].map(zone=>[zone+':'+seat,hero[zone]])):[]);
      if (autoEnergyPresentation&&sameBoard&&after?.round===autoEnergyPresentation.round) {
        autoEnergyPresentation.events.push(...unseen);
      } else if (sameBoard&&pendingCombatMotion) {
        pendingCombatMotion.events.push(...unseen);
      } else pendingCombatMotion={events:unseen,before:anchors,previousTurn,previousPiles};
    }
  }
  if (pendingBattleResult) return;
  if (state.phase==='combat') {
    if (turnPresentationPending()) {
      if (popupEvent) visualQueue.unshift(popupEvent);
      clearTimeout(visualTimer);
      popupEvent=null;
    }
    return;
  }
  const events=visibleEvents().filter(event=>event.id>(previous?.visualSerial??0)&&event.phase===state.phase&&
    featuredEvents.has(event.kind)&&(!pendingRewardMotion||!event.label.startsWith(pendingRewardMotion.hero+' ')));
  visualQueue.push(...events);
  if (!popupEvent&&visualQueue.length) advanceVisual();
}

function popupMarkup() {
  if (!popupEvent) return '';
  const art = popupEvent.art.map((item,index)=>
    `${popupEvent.kind==='transform'&&index===1?'<span class="transform-arrow" aria-label="becomes">→</span>':''}
    <img src="${escape(gamePath(item.image))}" alt="${escape(item.name)}">`).join('');
  return `<div class="event-popup" role="status"><p>${escape(popupEvent.label)}</p>
    ${art?`<div class="popup-art">${art}</div>`:''}</div>`;
}

function advanceVisual() {
  const wait=turnPlaybackRemaining();
  if (wait>0) {
    clearTimeout(visualTimer);
    visualTimer=setTimeout(advanceVisual,wait);
    return;
  }
  popupEvent = visualQueue.shift() ?? null;
  const layer = root.querySelector('[data-event-popup]');
  if (layer) layer.innerHTML = popupMarkup();
  if (!popupEvent) return;
  visualTimer = setTimeout(function nextEvent() {
    if (panel || cardSpotlightOpen() || root.querySelector('.target-prompt')) {
      visualTimer = setTimeout(nextEvent,250);
      return;
    }
    advanceVisual();
  }, motionTime(popupEvent.kind === 'transform' ? 2300 : 1100));
}
function clearPopup() {
  clearTimeout(visualTimer);
  visualQueue.length = 0;
  popupEvent = null;
  pendingCombatAnnouncement=null;
}

function pingAttributes(target,name) {
  return `data-ping="${escape(target)}" data-ping-name="${escape(name)}"`;
}

function cardPingAttributes(zone,seat,entry,name) {
  return Number.isSafeInteger(entry.key)?pingAttributes(`${zone}:${seat}:${entry.key}`,name):'';
}

function paintPing() {
  const destination=activePing?.target;
  for (const marker of root.querySelectorAll('.ping-marker')) {
    if (!activePing||marker.dataset.pingId!==String(activePing.id)) marker.remove();
  }
  const hero=activePing&&state?.party[activePing.seat];
  if (!hero) return;
  const player=inRoom()&&online.room.players?.[activePing.seat];
  const name=player&&(player.user||player.accountName||player.name);
  const lifted=liftedCards.get(cardHoverPreview);
  for (const target of root.querySelectorAll(`[data-ping="${CSS.escape(destination)}"]`)) {
    const host=lifted?.pingSource===target ? pingPreviewHost(cardHoverPreview) : target;
    if (host.querySelector(':scope > .ping-marker')) continue;
    const marker=document.createElement('span');
    marker.className='ping-marker';
    marker.dataset.pingId=activePing.id;
    marker.setAttribute('aria-hidden','true');
    marker.style.setProperty('--ping-color',heroColors[hero.id]);
    marker.innerHTML='<i></i><b></b>';
    if (name) {
      const label=document.createElement('span');
      label.textContent=name;
      marker.append(label);
    }
    host.append(marker);
  }
}

// Ride the artwork during its transform, then sit above the preview's action buttons.
function pingPreviewHost(face) {
  return face.hasAttribute('data-hover-ready')?face:face.querySelector('.hover-card-art');
}

function flashWaitingHeroes() {
  const targets=root.querySelectorAll('.party-member:not(.party-ready,.party-disconnected), .board-hero .hero-mat:not([data-ready]), .waiting-ready');
  for (const target of targets) {
    const anchor=target.closest('[data-event-anchor]');
    if (anchor&&online.room?.connections?.[Number(anchor.dataset.eventAnchor.split(':')[1])]===false) continue;
    target.animate([
      {outline:'3px solid #64ff92',boxShadow:'0 0 14px #64ff92'},
      {outline:'3px solid transparent',boxShadow:'0 0 0 transparent'}
    ],{duration:settings.reduceAnimations?1100:550,iterations:settings.reduceAnimations?1:3});
  }
}

function flashReadyReminder() {
  flashWaitingHeroes();
  const mat=root.querySelector('#combat-tabletop .tabletop-mat');
  if (!mat) return;
  mat.querySelector('.ready-reminder-flash')?.remove();
  const flash=document.createElement('span');
  flash.className='ready-reminder-flash';
  flash.setAttribute('aria-hidden','true');
  mat.append(flash);
  const reduced=settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glow=flash.animate([{opacity:reduced ? .12 : .34},{opacity:0}],{duration:650,easing:'ease-out'});
  glow.finished.then(()=>flash.remove(),()=>flash.remove());
}

function showRoomPing(room) {
  const ping=room.ping;
  if (!room.run||!ping) return;
  const run=room.runId??room.run.startedAt;
  if (heardRoomPing?.room===room.id&&heardRoomPing.run===run&&heardRoomPing.id>=ping.id) return;
  heardRoomPing={room:room.id,run,id:ping.id};
  if (Date.now()-ping.at<3000) showPing(ping);
}

function showPing(ping) {
  if (!ping) return;
  const reminder=ping.target==='ready-reminder';
  sound('ping',reminder?2:1);
  if (ping.phase!==state.phase||ping.depth!==state.depth||ping.round!==state.combat?.round) return;
  if (reminder) {
    flashReadyReminder();
    return;
  }
  const target=root.querySelector(`[data-ping="${CSS.escape(ping.target)}"]`);
  const hero=state.party[ping.seat];
  activePing=ping;
  paintPing();
  if (hero) document.querySelector('#announcement').textContent=
    `${heroes[hero.id].name} pinged ${target?.dataset.pingName??ping.name??'an asset'}.`;
  clearTimeout(pingTimer);
  pingTimer=setTimeout(()=>{ activePing=null; paintPing(); },3000);
}

function pingTarget(source) {
  if (!source) return null;
  const preview=cardHoverPreview?.contains(source)&&liftedCards.get(cardHoverPreview);
  const control=hoveredClickTarget(source)??(preview?.pingSource||source);
  const target=control.closest('[data-ping]');
  if (target?.dataset.ping.startsWith('rank:')&&!control.closest('.rank-threat')) return null;
  return target?.getClientRects().length?target:null;
}

function sendPing(target) {
  if (!target) return;
  if (inRoom()) return changeRoom('ping',{target:target.dataset.ping});
  showPing({id:Date.now(),seat:activeHero,target:target.dataset.ping,phase:state.phase,depth:state.depth,round:state.combat?.round});
}

async function goToRewardSection(section,{focus}={}) {
  const list=root.querySelector('.reward-deck-list');
  const heading=list?.querySelector(`#rewards-${section}`);
  if (!heading) return;
  const preparation=heading.closest('.reward-add-panel')?.artReady;
  const focused=document.activeElement;
  if (preparation) await preparation;
  if (!heading.isConnected) return;
  if (preparation&&focus&&document.activeElement!==focused) focus=false;
  const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const closing=list.querySelector('.reward-add-panel[data-closing]')?.getAnimations();
  if (closing?.length) await Promise.allSettled(closing.map(animation=>animation.finished));
  if (!heading.isConnected) return;
  if (focus) heading.focus({preventScroll:true});
  list.scrollTo({
    top:section==='add'?0:list.scrollTop+heading.getBoundingClientRect().top-list.getBoundingClientRect().top-4,
    behavior:motion?'smooth':'instant'
  });
}

function animateAddPanel(list,previous,selection,performing) {
  if (!list) return;
  const panel=list.querySelector('.reward-add-panel');
  if (Boolean(panel)===Boolean(previous)) return;
  const timing={duration:260,easing:'ease-out',fill:'both'};
  if (panel) {
    panel.style.visibility='hidden';
    panel.inert=true;
    const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Preparing cards…';
    panel.before(status);
    panel.artReady=(async()=>{
      await Promise.resolve();
      await Promise.all([...panel.querySelectorAll('img')].map(async image=>{
        if (!await imageReady(image)&&panel.isConnected) {
          artFallback(image,image.closest('[aria-label]')?.getAttribute('aria-label')||'Card');
          await imageReady(image,{timeout:150});
        }
      }));
      await afterImagePaint();
      status.remove();
      if (!panel.isConnected) return;
      panel.style.visibility='';panel.inert=false;
      if (settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      panel.dataset.sliding='';
      const height=panel.offsetHeight;
      const slide=animateMotion(panel,[{height:'0px'},{height:height+'px'}],timing);
      slide.finished.then(()=>{slide.cancel();delete panel.dataset.sliding;},()=>{});
    })();
    return;
  }
  const {node,box,viewport}=previous;
  node.getAnimations().forEach(animation=>animation.cancel());
  node.inert=true;
  node.setAttribute('aria-hidden','true');
  node.querySelector('#rewards-add')?.removeAttribute('id');
  node.dataset.sliding='';
  if (performing) {
    for (const card of node.querySelectorAll('[data-reward-card]')) {
      if (card.dataset.rewardCard===selection) card.style.visibility='hidden';
      card.removeAttribute('data-reward-card');
    }
    const layer=document.createElement('div');
    layer.className='reward-decks reward-add-fade-layer';
    Object.assign(layer.style,{top:viewport.top+'px',left:viewport.left+'px',width:viewport.width+'px',height:viewport.height+'px'});
    Object.assign(node.style,{position:'absolute',top:box.top-viewport.top+'px',left:box.left-viewport.left+'px',width:box.width+'px',height:box.height+'px'});
    layer.append(node);
    root.append(layer);
    const fade=animateMotion(layer,[{opacity:1},{opacity:0}],timing);
    fade.finished.then(()=>layer.remove(),()=>layer.remove());
    return;
  }
  node.dataset.closing='';
  list.prepend(node);
  const slide=animateMotion(node,[{height:box.height+'px'},{height:'0px'}],timing);
  slide.finished.then(()=>node.remove(),()=>node.remove());
}

function promptArt(battle, steps) {
  const hero = battle.contexts[battle.prompt.context]?.hero;
  const actor = battle.heroes[hero];
  if (!actor) return null;
  for (const [op,a,b] of steps) {
    let entry, source;
    if (op==='remove-hand') entry=actor.hand.find(card=>card.key===b);
    if (op==='take-from') entry=actor[a].find(card=>card.key===b);
    if (op==='recover-lost-card') entry=actor.loss.find(card=>card.key===a);
    if (op==='ready'||op==='remove-energy') source=actor.energy[a];
    if (entry) return entryArt(entry);
    if (source) return energyArt(source.id,source.upgraded);
    if (op==='set'&&a==='target') {
      const target=[...battle.enemies,battle.location].find(foe=>foe.id===b);
      if (target) return actorArt(state,target);
    }
    if (op==='set'&&a==='ally'&&state.party[b]) return actorArt(state,state.party[b]);
    if (['gain','pay','apply'].includes(op)&&Object.hasOwn(tokenRules,a)) return tokenArt(a);
    if (op==='choose-target'&&b?.[0]?.[0]==='apply'&&Object.hasOwn(tokenRules,b[0][1])) return tokenArt(b[0][1]);
  }
  return null;
}

function rewardAddCards(draft) {
  if (!draft.add?.some(Boolean)) return button('Draw an extra card','resolve',{css:'primary'});
  return `<div class="reward-add-cards" aria-labelledby="rewards-add">${draft.add.map((card,index)=>card?
    artButton(entryArt(card),'resolve',{value:index,css:'virtue-choice',label:`Add ${describeCard(card).name}`,rewardCard:'add-'+index}):'').join('')}</div>`;
}

function rewardScreen() {
  const draft=state.reward;
  const zoom=rewardsZoom;
  const advance=draft.locked?'continue':'claim';
  const canAdvance=completedRewardAction(state)===advance;
  const advanceButton=!spectating()&&(state.party.length===1||draft.manualAdvance)
    ?proceedButton(!draft.locked?'Perform Virtues':state.depth===-1?'Choose Starting Ranks':'Continue to Map',
      'advance-rewards',{type:advance},!canAdvance)
    :'';
  const partyBonus=draft.bonus?`<span class="reward-party-bonus" data-reward-card="region-bonus">${artImage(virtueArt(draft.bonus))}
    <span>Party Region Bonus <strong>${escape(draft.bonus)}</strong></span></span>`:'';
  if (!draft.locked) return `<main class="shell rewards">
    <div class="reward-draft-layout">${rewardsBoard(draft)}</div>
    <div class="phase-footer">
      <div class="reward-progress">${button(`${toolbarIcon('zoom')}<small aria-hidden="true">${zoom}×</small>`,'rewards-zoom',{
        css:'rewards-zoom',controls:'rewards-tabletop',keyshortcuts:keyShortcut('zoomKey'),
        label:`Rewards board zoom, ${zoom} times. Activate to cycle.`
      })}${partyBonus}<span class="sub">${draft.picks.flat().filter(index=>index!==null).length} / ${draft.picks.flat().length} pairs selected</span></div>
      ${advanceButton}
    </div>
  </main>`;

  const index=displayedHero();
  const hero={...state.party[index],...(spectating()?online.room.teammateViews?.[index]:null)};
  const current=draft.tasks[index];
  const rack=rewardVirtueRack(draft,index);
  let nextTask=0;
  const task=selectedTask===null||spectating()?null:current[selectedTask];
  const choices=task&&task!=='Add'?new Set(rewardOptions(state,activeHero,task).map(option=>option.key)):null;
  const deckWidth=Math.max(hero.deck.length,hero.energy.length+hero.heroic.length,task==='Add'?(draft.add?.length??0):0);
  return `<main class="shell rewards">
    <div class="rewards-resolution">
      ${rack.length?`<section class="virtue-rack" style="--virtue-count:${rack.length}" aria-label="${heroes[hero.id].name}’s Virtues"><h2>Virtues</h2>
        <div class="virtue-cards">${rack.map(({virtue,completed},index)=>{
          const rewardCard='virtue-'+index;
          if (completed) return `<div class="virtue-complete" data-reward-card="${rewardCard}" role="img" aria-label="${escape(virtue)} completed">
            ${artImage(virtueArt(virtue))}</div>`;
          const value=nextTask++;
          return artButton(virtueArt(virtue),'task',{value,pressed:selectedTask===value,label:`Resolve ${virtue}`,rewardCard});
        }).join('')}</div>
      </section>`:''}
      <section class="reward-decks" style="--deck-card-count:${deckWidth}" aria-label="${heroes[hero.id].name}’s Decks">
        <div class="reward-deck-list ${choices?'reward-deck-choosing':''}">
          ${task==='Add'?`<div class="reward-add-panel"><section class="reward-add-choices"><h4 id="rewards-add" tabindex="-1">Cards available to add</h4>${rewardAddCards(draft)}</section></div>`:''}
          ${deckSections(hero,'rewards',null,task,choices)}
        </div>
      </section>
    </div>
    <div class="phase-footer">
      <div class="reward-progress">${partyBonus}<span class="sub">${draft.tasks.flat().length} Virtues remaining</span></div>
      ${advanceButton}
    </div>
  </main>`;
}

function formationScreen() {
  const name=escape(heroes[state.party[displayedHero()].id].name);
  const title=spectating()?`Starting rank for ${name}`:`Drag ${name} to your desired starting rank.`;
  return `<main class="shell formation">
    <div class="formation-board" data-card-play-zone>
      <section class="formation-stage" aria-labelledby="formation-title">
        <h1 id="formation-title" tabindex="-1">${title}</h1>
        ${tabletop('Battlefield starting ranks','formation','./art/boards/battlefield.jpg',heroPieces())}
      </section>
    </div>
    ${spectating()?'':`<footer class="phase-footer">
      ${proceedButton('Confirm Ranks '+more,'confirm-formation',{type:'confirm-formation'})}
    </footer>`}
  </main>`;
}

function mapPosition() {
  return encounterName(state.node)??'Start';
}

function zenithEncounterFace(name,css='') {
  return `<span class="map-zenith-encounter ${css}">
    <img class="map-zenith-portrait" src="./art/hexes/zenith-heart.jpg" alt="">
    <strong>${escape(name)}</strong>
  </span>`;
}

function mapHexFaces(node, visible, topOnly=false) {
  const encounter = encounters[node.encounter] ?? node;
  if (encounter.final) {
    const top='./art/hexes/zenith-top.png';
    const bottom='./art/hexes/zenith-bottom.png';
    if (!visible) return `<img src="${top}" alt="">${topOnly?'':`<img src="${bottom}" alt="">`}`;
    const location=locations[node.location];
    return `${zenithEncounterFace(encounterLabel(encounter.name,node.depth))}${topOnly?'':`<img src="${location?gamePath(faceURL(location.face)):bottom}" alt="${location?escape(location.name):''}">`}`;
  }
  const back = `/assets/hex-back/${encounter.region}`;
  const top=`<img src="${gamePath(visible?encounter.hex:`${back}/${encounter.boss?'boss':'combat'}`)}" alt="${visible?escape(encounterLabel(encounter.name,node.depth)):''}">`;
  if (topOnly) return top;
  const location = visible ? locations[node.location] : null;
  return `${top}
    <img ${visible?'':'class="location-back"'} src="${gamePath(location?faceURL(location.face):`${back}/location`)}" alt="${location?escape(location.name):''}">`;
}

const campfireHelp = 'Heal to full HP. Once per game. This can be used anytime out of combat. (Heroic Difficulty: Heal 5 HP)';
const campfireReminder=createCampfireReminder(()=>window.localStorage,storageKey('myria-campfire-reminder'));
let showCampfireReminder=false;
let closeCampfireReminderOverlay=()=>{};
const canUseCampfire=()=>Boolean(state&&['map','rewards','formation'].includes(state.phase)&&!state.campfire);
function campfireReminderOptions() {
  const room=inRoom()?online.room:null;
  return {
    scope:room?['online',room.id,room.seat]:['offline',offlineOwner??''],
    defaultMaxHP:heroHP,
    canAct:screen==='run'&&!panel&&!spectating()&&!activeCampfireUse&&
      (!room||!online.busy&&Number.isInteger(room.seat)&&Boolean(state.party[room.seat])),
    canRest:()=>canUseCampfire()&&campfireNeedsHealing(state)
  };
}

function mapTable(preview = false) {
  const next=availableNodes(state);
  const reachable=new Set(preview?[]:next.map(node=>node.id));
  const future=new Set();
  const follow=node=>{
    if (future.has(node.id)) return;
    future.add(node.id);
    availableNodes({...state,depth:node.depth,node}).forEach(follow);
  };
  next.forEach(follow);
  const cleared=new Set(state.history);
  const revealed=new Set([...(state.revealedNodes??[]),...cleared]);
  const currentHex=state.node?.id??'Start';
  const voting=votes();
  const ballots=inRoom()?(online.room.travelBallots??state.party.map((_,seat)=>voting.ready.includes(seat)?voting.travel:null)):[];
  const routeCounts=new Map(tallyRouteBallots(ballots).map(({id,count})=>[id,count]));
  const nodes=state.route.flat().map(node=>{
    const encounter=encounters[node.encounter]??node;
    const visible=revealed.has(node.id);
    const complete=cleared.has(node.id);
    const canTravel=reachable.has(node.id)&&visible&&!complete;
    const skipped=!complete&&node.id!==currentHex&&!future.has(node.id);
    const canPreview=visible&&!complete&&!skipped;
    const proposed=canTravel&&voting.travel===node.id;
    const count=canTravel?(routeCounts.get(node.id)??0):0;
    const odds=count?routeVotePercent(count,state.party.length):null;
    const name=visible?encounterLabel(encounter.name,node.depth):regions[encounter.region].name+' · Unrevealed';
    return `<button type="button" class="board-piece map-hex ${skipped?'map-skipped':''} ${complete?'map-cleared':''}" style="${point(mapHex(node.id))}"
      data-act="${canTravel?'travel':'view-map-hex'}" data-val="${node.id}" ${canPreview&&!preview?'data-map-preview="hex"':''}
      aria-label="${escape(name+(canTravel?', choose path':complete?', completed':skipped?', inaccessible':'')+
        (count?`, ${count} of ${state.party.length} votes, ${odds}`:'')+(proposed&&inRoom()?', your vote':''))}"
      ${canTravel&&inRoom()?`aria-pressed="${proposed&&voting.ready.includes(activeHero)}"`:''}
      ${canPreview?'':'disabled'}>
      <span class="map-hex-face map-face-front">${mapHexFaces(node,visible)}</span>
      ${!preview&&pendingMapReveal?.ids.includes(node.id)?`<span class="map-hex-face map-face-back" aria-hidden="true">${mapHexFaces(node,false)}</span>`:''}
      ${complete?'<span class="map-cleared-mark" aria-hidden="true"></span>':''}
      ${count?`<span class="map-vote"${proposed?' data-your-vote':''}>${count} / ${state.party.length} · ${odds}</span>`:''}
    </button>`;
  }).join('');
  const focusHex=mapHex(currentHex);
  const mobile=mobileRewards.matches;
  const nextHex=mobile&&!preview&&next.length?mapHex(next[0].id):focusHex;
  const focusColumns=[focusHex,...next.map(node=>mapHex(node.id))].map(hex=>(hex.left+hex.width/2)/100);
  const focusX=(Math.min(...focusColumns)+Math.max(...focusColumns))/2;
  const mapId=preview?'map-window-preview':'map-window-route';
  const canRest=canUseCampfire();
  return `<div class="map-board-layout">
      ${!preview&&inRoom()?`<p class="map-vote-progress">Pick a route · ${online.room.ready.length} / ${state.party.length} voted</p>`:''}
      <div id="${mapId}" class="map-board-window" role="region" aria-label="Myria hex map" tabindex="0"
        data-map-scroll="${preview?'preview':'route'}" data-map-focus="${(nextHex.top+nextHex.height/2)/100}"
        ${mobile?`data-map-focus-x="${focusX}"`:''} style="--map-zoom:${mapZoom}">
      <div class="tabletop-mat map-mat" style="--mat:url(${modImage('./art/boards/map.png')})">
        <div class="map-cover map-cover-left" aria-hidden="true"></div><div class="map-cover map-cover-right" aria-hidden="true"></div>
        <div class="map-cover map-cover-upgrade-left" aria-hidden="true"></div><div class="map-cover map-cover-upgrade-right" aria-hidden="true"></div>
        <img class="board-piece map-start" style="${point(mapHex('Start'))}" src="${gamePath('/assets/start')}" alt="Start">
        ${nodes}
        <img class="board-piece map-card" style="${point(mapCard)}" src="${gamePath(`/assets/map-card/${state.mapLetter}`)}" alt="Layout Map ${state.mapLetter}" tabindex="0" data-map-preview="card">
        <button type="button" data-act="map-campfire" data-map-preview="campfire" class="board-piece map-campfire ${state.campfire?'used':''}" style="${point(mapCampfire(currentHex))}"
          aria-label="${state.campfire?'Campfire, already used':'Campfire'}" aria-disabled="${!canRest}">
          <img src="${gamePath('/assets/campfire')}" alt=""><span class="campfire-label" aria-hidden="true">Campfire</span></button>
      </div></div>
      ${button(`${toolbarIcon('zoom')}<small aria-hidden="true">${mapZoom}×</small>`,'map-zoom',{
        css:'map-zoom',label:`Map zoom, ${mapZoom} times. Activate to cycle.`,controls:mapId,keyshortcuts:keyShortcut('zoomKey')
      })}
    </div>`;
}

function routeScreen() {
  const health=showCampfireReminder?partyHealth(state.party,heroHP):null;
  return `<main class="shell map">${mapTable()}${health?`
    <aside class="campfire-reminder" aria-label="Campfire reminder">
      <p>Party HP <strong>${health.current} / ${health.maximum}</strong>. Rest at the campfire?</p>
      <div class="campfire-reminder-actions">${button('View campfire','campfire-reminder-view')}
        ${button('Not now','campfire-reminder-dismiss',{css:'quiet'})}</div>
    </aside>`:''}</main>`;
}

function closeMapPreview({animate=false}={}) {
  closingMapPreview?.remove();
  closingMapPreview=null;
  const preview=mapPreview,control=mapPreviewControl;
  control?.removeAttribute('data-map-preview-open');
  mapPreview=mapPreviewControl=null;
  if (!preview) return;
  if (!animate||control?.dataset.mapPreview!=='hex'||!control.isConnected||
      settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) {
    preview.remove();
    return;
  }

  const source=control.getBoundingClientRect();
  const box=preview.getBoundingClientRect();
  if (!source.width||!box.width) {
    preview.remove();
    return;
  }
  const art=preview.querySelector('.map-hover-art');
  const from=getComputedStyle(art).transform;
  const x=source.left+source.width/2-box.left-box.width/2;
  const y=source.top+source.height/2-box.top-box.height/2;
  const to=`translate(${x}px,${y}px) scale(${source.width/box.width})`;
  closingMapPreview=preview;
  preview.classList.add('map-preview-closing');
  for (const detail of preview.querySelectorAll('.map-hover-lineup,.map-hover-virtue,.hover-card-help')) {
    const opacity=getComputedStyle(detail).opacity;
    detail.getAnimations().forEach(animation=>animation.cancel());
    animateMotion(detail,[{opacity},{opacity:0}],{duration:95,fill:'forwards',easing:'ease-out'});
  }
  art.getAnimations().forEach(animation=>animation.cancel());
  const shrink=animateMotion(art,[{transform:from},{transform:to}],
    {duration:160,fill:'forwards',easing:'ease-in-out'});
  const release=()=>{
    preview.remove();
    if (closingMapPreview===preview) closingMapPreview=null;
  };
  shrink.finished.then(release,release);
}

function fitMapEnemies(widths,space) {
  const spacing=6;
  let best={scale:0,width:0,height:0};
  // Compare row lengths to keep cards the same height even when they have different widths.
  for (let columns=widths.length;columns>=1;columns--) {
    const rows=Math.ceil(widths.length/columns);
    const rowWidths=[],gaps=[];
    for (let i=0;i<widths.length;i+=columns) {
      const row=widths.slice(i,i+columns);
      rowWidths.push(row.reduce((sum,value)=>sum+value,0));
      gaps.push((row.length-1)*spacing);
    }
    const scale=Math.max(0,Math.min(1,(space.height-(rows-1)*spacing)/(rows*300),
      ...rowWidths.map((rowWidth,i)=>(space.width-gaps[i])/rowWidth)));
    if (scale>best.scale) best={scale,width:Math.ceil(Math.max(...rowWidths.map((rowWidth,i)=>rowWidth*scale+gaps[i]))),
      height:rows*300*scale+(rows-1)*spacing};
  }
  return best;
}

function placeMapDetails(hex,viewport,details,virtue,widths,confirmation) {
  const {left,top,width,height}=hex;
  const {screenWidth,screenHeight,inset,gap}=viewport;
  const leftEdge=left-gap,rightEdge=left+width+gap,topEdge=top-gap,bottomEdge=top+height+gap;
  const usableWidth=screenWidth-2*inset,usableHeight=screenHeight-2*inset;
  const spaces={
    left:{width:confirmation==='left'?0:leftEdge-inset,height:usableHeight},
    right:{width:confirmation==='right'?0:screenWidth-inset-rightEdge,height:usableHeight},
    above:{width:usableWidth,height:topEdge-inset},below:{width:usableWidth,height:screenHeight-inset-bottomEdge}
  };
  const place=(side,size)=>{
    const x=Math.max(inset,Math.min(left+(width-size.width)/2,screenWidth-inset-size.width));
    const y=Math.max(inset,Math.min(top+(height-size.height)/2,screenHeight-inset-size.height));
    return {...size,x:({left:leftEdge-size.width,right:rightEdge}[side]??x),
      y:({above:topEdge-size.height,below:bottomEdge}[side]??y)};
  };
  const sides=Object.keys(spaces);
  const enemiesBySide=Object.fromEntries(sides.map(side=>[side,place(side,fitMapEnemies(widths,spaces[side]))]));
  const virtuesBySide=Object.fromEntries(sides.map(side=>{
    const size=Math.max(0,Math.min(200,spaces[side].width,spaces[side].height));
    return [side,place(side,{width:size,height:size,scale:size/200})];
  }));
  // Prefer opposite sides when they fit equally well. At corners use adjacent sides if they have room.
  const pairs=[['left','right'],['right','left'],['above','below'],['below','above']];
  for (const a of sides) for (const b of sides) if (a!==b) pairs.push([a,b]);
  let best=null;
  for (const [virtueSide,enemySide] of pairs) {
    const v=virtuesBySide[virtueSide],e=enemiesBySide[enemySide];
    if (virtue&&details&&v.width&&e.width&&v.x<e.x+e.width&&e.x<v.x+v.width&&v.y<e.y+e.height&&e.y<v.y+v.height) continue;
    const score=(virtue?v.scale:0)+(details?e.scale:0);
    if (!best||score>best.score) best={score,v,e};
  }
  const position=(element,box)=>Object.assign(element.style,{left:box.x-left+'px',top:box.y-top+'px',width:box.width+'px'});
  if (virtue) position(virtue,best.v);
  if (details) {
    position(details,best.e);
    [...details.children].forEach((img,index)=>{
      img.style.width=widths[index]*best.e.scale+'px';
      img.style.height=300*best.e.scale+'px';
    });
  }
}

function openMapPreview(control,{travel=false,hover=false}={}) {
  if (!control.dataset.mapPreview||mapPreviewControl===control||control.querySelector('.map-face-back')||document.querySelector('.map-creation')) return;
  closeMapPreview();
  const anchor=control.getBoundingClientRect();
  const inset=8,gap=10,buttonWidth=76;
  const isHex=control.dataset.mapPreview==='hex';
  const isCampfire=control.dataset.mapPreview==='campfire';
  const screenWidth=document.documentElement.clientWidth,screenHeight=document.documentElement.clientHeight;
  const reserve=travel?gap+buttonWidth:0;
  const scaleLimit=Math.min((screenWidth-2*inset-reserve)/anchor.width,(screenHeight*.48)/anchor.height);
  const scale=Math.min(scaleLimit,hover?settings.hoverGrowth/100:1.5);
  if (!(anchor.width>0&&anchor.height>0&&scale>0)) return;
  const width=anchor.width*scale,height=anchor.height*scale;
  const center=anchor.left+anchor.width/2,middle=anchor.top+anchor.height/2;
  const confirmation=travel?(center<=screenWidth/2?'right':'left'):null;
  const minLeft=inset+(confirmation==='left'?reserve:0);
  const maxLeft=screenWidth-inset-width-(confirmation==='right'?reserve:0);
  const left=Math.max(minLeft,Math.min(center-width/2,maxLeft));
  let top=Math.max(inset,Math.min(middle-height/2,screenHeight-inset-height));
  const preview=document.createElement('div');
  preview.className='map-hover-preview map-hover-'+control.dataset.mapPreview;
  preview.popover='manual';
  if (travel) {
    preview.setAttribute('role','group');
    preview.setAttribute('aria-label',control.getAttribute('aria-label'));
  } else preview.setAttribute('aria-hidden','true');
  const art=document.createElement('div');
  art.className='map-hover-art';
  const image=control.matches('img')?control:control.querySelector('img');
  let fitLineup;
  if (isHex) {
    const node=state.route.flat().find(node=>node.id===control.dataset.val);
    const lineup=[...new Set(startingEnemies(node))];
    const bonus=encounters[node.encounter].bonus;
    art.append(control.querySelector('.map-face-front').cloneNode(true));
    const vote=control.querySelector('.map-vote');
    if (vote) art.append(vote.cloneNode(true));
    if (bonus) preview.insertAdjacentHTML('beforeend',artImage(virtueArt(bonus),'map-hover-virtue'));
    const virtue=preview.querySelector('.map-hover-virtue');
    let details;
    if (lineup.length) {
      details=document.createElement('div');
      details.className='map-hover-lineup';
      details.innerHTML=lineup.map(kind=>artImage(enemyCardArt(kind),'map-hover-enemy')).join('');
      preview.append(details);
    }
    const images=[...(details?.children??[])];
    fitLineup=()=>{
      const widths=images.map((img,index)=>300*(img.naturalHeight?img.naturalWidth/img.naturalHeight:
        enemies[lineup[index]].large?1425/938:5/7));
      placeMapDetails({left,top,width,height},{screenWidth,screenHeight,inset,gap},details,virtue,widths,confirmation);
    };
    for (const img of images) img.addEventListener('load',()=>{if (preview.isConnected) fitLineup();});
  } else {
    art.append(image.cloneNode(false));
    art.firstElementChild.removeAttribute('data-map-preview');
    art.firstElementChild.removeAttribute('tabindex');
    art.firstElementChild.removeAttribute('style');
    if (isCampfire) {
      art.append(control.querySelector('.campfire-label').cloneNode(true));
      Object.assign(art.style,{width:anchor.width+'px',height:anchor.height+'px',transform:`scale(${scale})`});
    }
    if (isCampfire&&settings.previewHelp) {
      const help=hoverHelpMarkup({below:[{title:'Campfire',rule:campfireHelp,art:[{symbol:'$',color:'#72cc70'}]}]});
      preview.insertAdjacentHTML('beforeend',help);
    }
    if (control.classList.contains('used')) preview.classList.add('used');
  }
  preview.append(art);
  if (travel) {
    preview.insertAdjacentHTML('beforeend',button('Travel','confirm-map-travel',{value:control.dataset.val,css:'primary map-travel-confirm'}));
    const confirm=preview.querySelector('.map-travel-confirm');
    confirm.style.width=buttonWidth+'px';
    confirm.style.left=(confirmation==='right'?width+gap:-reserve)+'px';
  }
  Object.assign(preview.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  const help=preview.querySelector('.hover-card-help');
  if (help) help.style.left=Math.max(inset,Math.min(center-120,innerWidth-248))-left+'px';
  (control.closest('dialog')??root).append(preview);
  control.setAttribute('data-map-preview-open','');
  mapPreview=preview;
  mapPreviewControl=control;
  preview.showPopover();
  fitLineup?.();
  const label=art.querySelector('.campfire-label');
  const labelSpace=label?Math.max(0,label.getBoundingClientRect().bottom-top-height):0;
  if (labelSpace) {
    top=Math.max(inset,Math.min(top,screenHeight-inset-height-labelSpace));
    preview.style.top=top+'px';
  }
  if (help) {
    const box=help.offsetHeight;
    help.style.top=(top+height+labelSpace+gap+box<=innerHeight-inset?height+labelSpace+gap:-box-gap)+'px';
  }
  if (!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const x=center-left-width/2,y=anchor.top+anchor.height/2-top-height/2;
    animateMotion(art,[{transform:`translate(${x}px,${y}px) scale(${isCampfire?1:1/scale})`},{transform:isCampfire?art.style.transform:'none'}],
      {duration:160,easing:'ease-out'});
    for (const detail of preview.querySelectorAll('.map-hover-lineup,.map-hover-virtue,.hover-card-help')) {
      animateMotion(detail,[{opacity:0},{opacity:1}],{duration:150,delay:150,fill:'backwards'});
    }
  }
}

for (const type of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(type,event=>{
  const control=event.target.closest('[data-map-preview]');
  if (!control||activeCampfireUse||cardSpotlightOpen()||event.pointerType==='touch'||control.contains(event.relatedTarget)) return;
  if (mobileRewards.matches&&control.dataset.mapPreview==='hex') return;
  if (type==='pointerover'||type==='focusin') openMapPreview(control,{hover:true});
  else if (mapPreviewControl===control) closeMapPreview({animate:true});
});
root.addEventListener('scroll',closeMapPreview,true);
window.addEventListener('resize',closeMapPreview);
window.addEventListener('blur',closeMapPreview);
root.addEventListener('pointerdown',event=>{
  if (event.pointerType!=='touch'||!event.isPrimary) return;
  if (event.target.closest('.map-travel-confirm')) return;
  closeMapPreview();
  const control=event.target.closest('[data-map-preview]');
  if (!control||control.dataset.mapPreview==='hex') return;
  mapPress={id:event.pointerId,x:event.clientX,y:event.clientY,held:false,timer:setTimeout(()=>{
    if (control.isConnected) openMapPreview(control);
    if (mapPress) mapPress.held=mapPreviewControl===control;
  },400)};
});
for (const type of ['pointermove','pointerup','pointercancel']) root.addEventListener(type,event=>{
  if (mapPress?.id!==event.pointerId) return;
  if (type==='pointermove'&&Math.hypot(event.clientX-mapPress.x,event.clientY-mapPress.y)<10) return;
  clearTimeout(mapPress.timer);
  if (mapPress.held&&type!=='pointercancel') suppressDragClick=true;
  if (type==='pointercancel') closeMapPreview();
  mapPress=null;
});
root.addEventListener('contextmenu',event=>{
  if (event.pointerType==='touch'&&event.target.closest('[data-map-preview]')) event.preventDefault();
});

function intentionCard(rank, damage, actor, index) {
  const item = intentionArt(rank);
  const targetsRank=rank===state.party[displayedHero()].rank;
  return button(`${artImage(item,targetsRank?'card-glow-warning':'')}<small aria-hidden="true">${damage}</small>`, 'card-face', {
    value:item.image, css:`intention-card intention-${CSS.escape(actor.id)}-${index}`,
    label:`${item.name} · ${damage} attack${targetsRank?' · Targets your rank':''}`
  });
}

function actorIntentions(actor) {
  const attackValues = intentionAttackValues(state,actor);
  return actor.intentions.map((rank,index)=>intentionCard(rank,attackValues[index],actor,index));
}

function pushControls(push,name) {
  if (!push) return '';
  return `<div class="push-controls" role="group" aria-label="${escape('Push '+name)}">
    ${button('Done','effect',{value:push.done,disabled:push.busy,css:'push-done',label:'Done pushing '+name})}
    ${push.directions.map(({direction,index})=>button(direction<0?'←':'→','effect',{
      css:'push-direction '+(direction<0?'push-short':'push-long'),value:index,disabled:push.busy,
      label:'Push '+name+(direction<0?' toward Short':' toward Long')
    })).join('')}
  </div>`;
}

const entranceBossKinds={
  androminusthewarlord:'BG01',fallenstar:'CR02',cessariospiritwarden:'UW04',
  theheartofcorruption:'Z18',mazaraklordofthemanor:'MA07'
};

const enemyArtSaveKey=storageKey('myria-enemy-art');
let enemyArtRun=null,enemyArtChoices={};

function prepareEnemyArt(actors) {
  const run=JSON.stringify([state.startedAt,state.seed]);
  const saved=enemyArtRun===run?null:read(enemyArtSaveKey);
  if (enemyArtRun!==run) {
    enemyArtRun=run;
    enemyArtChoices=saved?.[run]??{};
  }
  if (assignEnemyArt(actors,enemyArtChoices,actor=>localMods.enemyOptions(enemies[actor.kind].face))&&state.startedAt) {
    try {
      const entries=Object.entries(saved??read(enemyArtSaveKey)??{}).filter(([id])=>id!==run).slice(-15);
      localStorage.setItem(enemyArtSaveKey,JSON.stringify(Object.fromEntries([...entries,[run,enemyArtChoices]])));
    } catch { /* Art choices still work in this tab when storage is unavailable. */ }
  }
}

function enemyPieceMarkup(enemy,targets=[],enemyOptions=new Map(),snapshot=false,push) {
    const foe=enemies[enemy.kind];
    const shownEnemy=snapshot?enemy:presentedBoardTokens(`target:${enemy.id}`,enemy);
    const dotDamage=enemyStartDamage(state,shownEnemy);
    const lethal=enemy.hp>0&&enemy.hp<=dotDamage?' lethal-dot':'';
    const variant=chosenEnemyArt(enemyArtChoices,enemy);
    const tray=localMods.hasEnemyTray(variant,foe.face)||!localMods.hasEnemyCard(variant,foe.face);
    const variantAttribute=variant?` data-enemy-art-variant="${escape(variant)}"`:'';
    const effect=enemyOptions.get(enemy.id);
    const targetable=effect || targets.includes(enemy.id)&&!combatCardPlayBlocked();
    const slots=foe.large?2:1;
    const hasIntentionWell=foe.power!==null||enemy.intentions.length>0;
    const intentions=state.combat?actorIntentions(enemy):[];
    const emptyWells=hasIntentionWell?'<span class="tray-empty-well" aria-hidden="true"></span>'.repeat(Math.max(0,slots-intentions.length)):'';
    const entranceBoss=entranceBossKinds[state.node.encounter]===enemy.kind.replace(/\+$/,'');
    return `<div data-card-target="${enemy.id}" data-push-slot="${enemy.slot}" data-ping="target:${enemy.id}" data-ping-name="${escape(foe.name)}" data-event-anchor="target:${enemy.id}" ${entranceBoss?'data-boss-entrance':''} class="board-piece enemy-piece ${tray?'enemy-uses-tray':''} ${foe.large?'enemy-large':''} ${hasIntentionWell?'tray-has-intentions':''} ${targetable?'piece-targetable':''}" style="${point(enemySlot(enemy.slot,slots))}">
      <button class="enemy-face" type="button" data-act="${effect?'effect':targetable?'target':'card-face'}" data-val="${effect?.index??(targetable?enemy.id:foe.face)}"
        aria-label="${escape((effect?'Choose ':targetable?'Target ':'')+foe.name)}">
        <img class="enemy-tray-art" src="${gamePath(enemyTrayURL(foe.face))}"${variantAttribute} alt="">
        <img class="enemy-card-art" src="${gamePath(faceURL(foe.face))}"${variantAttribute} alt="">
      </button>
      ${enemy.hp===null?'':`<span class="tray-hp${lethal}" data-dot-damage="${dotDamage}" role="img" aria-label="${enemy.hp} of ${enemy.max} HP">${enemy.hp}</span>`}
      <div class="board-enemy-hud"><div class="enemy-card-hp${lethal}" data-dot-damage="${dotDamage}">${enemy.hp===null?'<span class="chip">No HP</span>':health(enemy.hp,enemy.max)}</div>
        <div class="board-intentions ${intentions.length>slots?'extra-intentions':''}">${intentions.join('')}${emptyWells}</div>
        ${boardTokens(shownEnemy)}
      </div>
      ${pushControls(push,foe.name)}
    </div>`;

}

function flipPiece(actor,front=false) {
  if (!actor) return null;
  const template=document.createElement('template');
  template.innerHTML=enemyPieceMarkup(actor,[],new Map(),!front);
  return template.content.firstElementChild;
}

function trappedRanks(battle) {
  const pending=new Set(pendingTraps());
  for (const event of pendingCombatMotion?.events??[]) {
    if (event.mode==='card-trigger'&&Number.isInteger(event.art[0]?.trapRank)) pending.add(event.from);
  }
  const armed=battle.heroes.flatMap((hero,seat)=>hero.played.flatMap(card=>{
    const slot=`played:${seat}:${card.key}`;
    return Number.isInteger(card.trap)&&(!card.done||pending.has(slot))?[{rank:card.trap,slot,...abilityArt(card.id)}]:[];
  }));
  return ranges.map((rank,index)=>{
    const traps=armed.filter(card=>card.rank===index);
    if (!traps.length) return '';
    const label=`${rank} rank · ${traps.map(card=>card.name).join(', ')}`;
    const {left,width}=enemySlot(index*2,2);
    return `<div class="board-piece rank-traps" style="${point({left,width})}">
      <span class="rank-trap-badge" role="img" tabindex="0" aria-label="${escape(label)}" title="${escape(label)}"
        data-trap-preview="${escape(JSON.stringify(traps))}"><span class="rank-trap-jaws" aria-hidden="true"></span>${traps.length>1?`<b aria-hidden="true">${traps.length}</b>`:''}</span>
    </div>`;
  }).join('');
}

function refreshTrapMarkers() {
  const mat=root.querySelector('main.battlefield .tabletop-mat');
  if (!mat||!state.combat) return;
  showTrapPreview();
  mat.querySelectorAll('.rank-traps').forEach(marker=>marker.remove());
  mat.insertAdjacentHTML('beforeend',trappedRanks(state.combat));
}

function barricadeFrame(actors) {
  const guarded=actors.filter(enemy=>protectedByBarricade(state,enemy));
  if (!guarded.length) return '';
  const first=guarded[0].slot,last=guarded.at(-1);
  const bounds=enemySlot(first,last.slot-first+(enemies[last.kind].large?2:1));
  const w=bounds.width*17+7;
  const post=`<path fill="#864720" stroke="#331b0c" d="M-3 0H3V87H-3Z"/>
    <path stroke="#e1aa64" d="M-2 4V84M1 32V59"/>
    <path stroke="#361c10" stroke-width="7" d="M0 21L21 0"/><path stroke="#bd803c" stroke-width="4" d="M0 21L21 0"/>
    <path fill="#4e5259" stroke="#f4ce92" d="M-5-5H22L16 4H4V16L-5 22ZM-4 75H4V85L0 90L-4 85Z"/>
    <path stroke="#ffdfaa" stroke-width="3" stroke-linecap="round" d="M0 81h.1M13 0h.1M0 13h.1"/>
    <path class="brace-glint" stroke="#ffecaf" stroke-width="3" d="M0 24V74"/>`;
  return `<svg class="barricade-frame" aria-hidden="true" viewBox="0 0 ${w} 96" style="left:${bounds.left-3.5/17}%;width:${w/17}%">
    <path fill="#82411e" stroke="#301509" d="M0 -4H${w}V4H0Z"/>
    <path stroke="#d9984c" d="M0 -3H${w}M6 1L${w*.55} 0L${w-6} 2"/>
    <g>${post}</g><g transform="translate(${w} 0) scale(-1 1)">${post}</g>
    <path fill="#202435" stroke="#ffcf76" stroke-width="2" d="M-7 -5L4 -8L15 -5Q15 9 4 15Q-7 9 -7 -5Z"/>
    <path fill="#ffda88" d="M-3 -2L4 -4L11 -2Q11 6 4 11Q-3 6 -3 -2Z"/>
    <path fill="#ae7433" d="M4 -4L11 -2Q11 6 4 11Z"/>
  </svg>`;
}

function combatBoard(battle,targets,boardOptions,resolvingEffect,hallwaySpend,awaitingChoice) {
  const actors=battle.enemies.filter(enemy=>enemy.hp===null||enemy.hp>0).sort((a,b)=>a.slot-b.slot);
  prepareEnemyArt(actors);
  const foes=actors.map(enemy=>enemyPieceMarkup(enemy,targets,boardOptions.enemies,false,boardOptions.pushes?.get(enemy.id))).join('');
  const location=locations[state.node.location];
  const effect=boardOptions.enemies.get('location');
  const targetable=effect || targets.includes('location')&&!combatCardPlayBlocked();
  const currentLocationRank=battle.location.slot/2;
  const sceneLocation=battle.location.hp===0?'':`<div data-card-target="location" data-push-slot="${battle.location.slot}" data-event-anchor="target:location" data-ping="target:location" data-ping-name="${escape(location.name)}" class="board-piece board-location ${targetable?'piece-targetable':''}" style="${point(locationSlot(currentLocationRank))}">
    <button type="button" data-act="${effect?'effect':targetable?'target':'card-face'}" data-val="${effect?.index??(targetable?'location':location.face)}"
      aria-label="${escape((effect?'Choose ':targetable?'Target ':'')+location.name+', '+ranges[currentLocationRank]+' Location')}"><img src="${gamePath(faceURL(location.face))}" alt=""></button>
    ${battle.location.max?health(battle.location.hp,battle.location.max):''}
    ${hallwaySpend}
    ${boardTokens(presentedBoardTokens('target:location',battle.location),true)}
    ${pushControls(boardOptions.pushes?.get('location'),location.name)}
    ${battle.location.intentions?.length?`<div class="board-intentions location-intentions">${actorIntentions(battle.location).join('')}</div>`:''}
  </div>`;
  const undealt=battle.intentionDeck?.length;
  const pile=`<div class="board-piece intention-stack" style="${point(intentionPile)}"
    role="img" aria-label="Intention Deck${undealt===undefined?'':' · '+undealt+' remaining'}">
    <img class="intention-pile" src="${gamePath('/assets/back/intention')}" alt="" draggable="false">
    ${undealt===undefined?'':`<span class="intention-count" aria-hidden="true">${undealt}</span>`}
  </div>`;
  const trapTargets=[...boardOptions.ranks??[]].map(([rank,{index}])=>{
    const slot=enemySlot(rank*2,2);
    const {top}=enemyRank(rank);
    return `<button type="button" class="board-piece piece-targetable trap-rank-target" data-act="effect" data-val="${index}"
      style="${point({...slot,top,height:slot.top+slot.height-top})}" aria-label="Trap ${ranges[rank]} rank"><span>${ranges[rank]}</span></button>`;
  }).join('');
  const region=encounters[state.node.encounter].region;
  return tabletop('Battlefield with Back, Middle, and Front hero ranks and six enemy slots','battle',`./art/boards/battlefield-${region}.webp`,
    heroPieces(battle,boardOptions,resolvingEffect,awaitingChoice)+foes+barricadeFrame(actors)+sceneLocation+pile+trappedRanks(battle)+trapTargets);
}

const visiblePileCards=entries=>heldCurseCards.size?entries.filter(entry=>entry.id!=='curse'||!heldCurseCards.has(entry.key)):entries;
const pileEntries = (actor,id) => id==='loss'?[...actor.loss,...(actor.energyLoss??[])]:visiblePileCards(actor[id]);
const combatPiles = {
  draw:{label:'Deck',back:'main'}, energyDeck:{label:'Energy Deck',back:'energy'},
  discard:{label:'Discard',glyph:'^'}, loss:{label:'Loss',glyph:'*'}
};
const sortedPileArt = pileCards => [...pileCards]
  .sort((a,b)=>(a.id??a).localeCompare(b.id??b,undefined,{numeric:true}))
  .map(entry=>typeof entry==='string'?energyArt(entry):entryArt(entry));
function makePileGallery(pileArt, pile, lazy = false) {
  return pileArt.length ? `<div class="deck-grid pile-gallery" data-pile="${pile}">${pileArt.map(item=>
    `<div class="pile-copy">${artButton(item,'card-face',{lazy,label:item.name})}</div>`
  ).join('')}</div>` : '<p class="sub">This pile is empty.</p>';
}
const galleryColumns = length => Math.ceil(Math.max(1,length)/Math.max(1,Math.ceil(length/8)));
const gallerySize = length => ` style="--gallery-columns:${galleryColumns(length)}"`;

function sharedDeckGallery(cards) {
  const tabs=screen==='run'?`<div class="deck-switch" role="group" aria-label="Shared deck piles">
    ${['draw','discard'].map(zone=>button(`${zone==='draw'?'Draw':'Discard'} · ${sharedDeckCards(sharedDeck,zone).length}`,'shared-deck-zone',{
      value:zone,pressed:sharedDeckZone===zone
    })).join('')}
  </div>`:'';
  if (sharedDeck==='main'&&sharedDeckZone==='discard') {
    const newestFirst=cards.toReversed().map(entry=>entryArt(entry));
    return tabs+makePileGallery(newestFirst,'shared',true);
  }
  const sorted=sortedPileArt(cards);
  if (sharedDeck!=='relic'||!cards.length) return tabs+makePileGallery(sorted,'shared',true);
  const stacks=new Map();
  for (const item of sorted) {
    if (!stacks.has(item.image)) stacks.set(item.image,{item,count:0});
    stacks.get(item.image).count++;
  }
  return tabs+`<div class="deck-grid pile-gallery" data-pile="shared">${[...stacks.values()].map(({item,count})=>
    `<div class="pile-copy relic-pile-card">${count===1?artButton(item,'card-face',{lazy:true})
      :cardStackPreview(item,count,true,{visible:Math.min(count,3)})}</div>`
  ).join('')}</div>`;
}
let effectSelectionContext=null;
let submittingEffectSelection=false;
let committedCardPose=null;
const effectSelections=new Set();
function syncEffectSelection(prompt) {
  const key=prompt?.handCount||prompt?.handLimit||prompt?.effectCount?JSON.stringify([state.combat.planId,prompt.context,prompt.label,prompt.choices]):null;
  if (key!==effectSelectionContext) {
    effectSelections.clear();
    submittingEffectSelection=false;
  }
  effectSelectionContext=key;
}
function playWithCardPose(resolve,control,draggedBox,draggedUpgrade) {
  const art=liftedCards.get(cardHoverPreview);
  const hovering=art&&art.clickControl===control;
  const upgrade=draggedUpgrade??(hovering?art.upgrade:null);
  const box=draggedBox??(hovering?(upgrade?cardHoverPreview.querySelector('.hover-card-art'):art.card).getBoundingClientRect():null);
  const slot=control?.closest('[data-motion-slot]')?.dataset.motionSlot??control?.dataset.rewardCard;
  if (!slot||!box?.width||!box.height) return resolve();
  const pose={slot,box,upgrade};
  committedCardPose=pose;
  const clear=()=>{ if (committedCardPose===pose) committedCardPose=null; };
  try {
    const pending=resolve();
    if (pending) return pending.finally(clear);
    clear();
  } catch (problem) {
    clear();
    throw problem;
  }
}
function selectEffectOption(index,control,draggedBox) {
  const prompt=localEndChoice?.prompt??state.combat.prompt;
  const count=prompt.effectCount??prompt.handCount??1;
  const limit=prompt.handLimit;
  if (submittingEffectSelection) return;
  if (count===1&&limit===undefined) return playWithCardPose(()=>apply({type:'choose-effect',option:index}),control,draggedBox);
  if (effectSelections.has(index)) effectSelections.delete(index);
  else if (limit===undefined||effectSelections.size<limit) effectSelections.add(index);
  if (limit!==undefined||effectSelections.size<count) {
    const keyboard=control.matches(':focus-visible');
    render();
    if (keyboard) root.querySelector(`:is(.choice-cards .choice-action,.hand-choice)[data-act="effect"][data-val="${index}"]`)
      ?.focus({preventScroll:true});
    return;
  }
  return submitEffectSelection(control,draggedBox);
}

function submitEffectSelection(control,draggedBox) {
  if (submittingEffectSelection) return;
  const context=effectSelectionContext;
  submittingEffectSelection=true;
  const reset=()=>{
    if (context!==effectSelectionContext || !submittingEffectSelection) return;
    submittingEffectSelection=false;
    effectSelections.clear();
    render();
  };
  try {
    const pending=playWithCardPose(()=>apply({type:'choose-effect',options:[...effectSelections]}),control,draggedBox);
    if (inRoom()&&pending) {
      render();
      return pending.finally(reset);
    }
  } catch (error) {
    reset();
    throw error;
  }
}

const handChoiceActions={
  discard:{label:'Discard',kind:'discard',mark:'discarded'},
  loss:{label:'Lose',kind:'lose',mark:'lost'},
  top:{label:'Put on top of deck',kind:'topdeck',mark:'topdecked'}
};
const handChoiceTriggerZones={TC06:'discard',RV06:'loss'};

const handChoiceAction=control=>handChoiceActions[control.closest('[data-hand-choice]')?.dataset.handChoice];
const handChoiceMark=(mark,className)=>`<span class="motion-hand-mark motion-hand-${mark} ${className}" aria-hidden="true"></span>`;

function handEffectOptions(battle) {
  const options = new Map();
  battle.prompt?.choices.forEach(([, ...steps],index)=>{
    const step=steps.find(([op,zone])=>op==='remove-hand'&&Object.hasOwn(handChoiceActions,zone));
    if (step) options.set(step[2],{index,zone:step[1],...handChoiceActions[step[1]]});
  });
  return options;
}
function resourceEffectOptions(battle,actor) {
  const energy=new Map(), played=new Map();
  const add=(options,key,choice)=>options.set(key,options.has(key)?null:choice);
  battle.prompt?.choices.forEach(([,step],index)=>{
    const [op,a,b]=step??[];
    if ((op==='ready'||op==='remove-energy')&&actor.energy[a]) {
      const action=op==='ready'?{action:'Refresh',mark:'refreshed'}:{action:'Lose',mark:'lost'};
      add(energy,a,{index,...action});
    }
    if (op==='take-from'&&a==='played'&&actor.played.some(card=>card.key===b)) {
      add(played,b,{index,action:'Return'});
    }
  });
  for (const options of [energy,played]) {
    for (const [key,choice] of options) if (!choice) options.delete(key);
  }
  return {energy,played};
}
function boardEffectOptions(battle) {
  const result = {heroes:new Map(),enemies:new Map(),ranks:new Map(),slots:new Map(),pushes:new Map()};
  const slots=heroSlots(state.party.length);
  const placed = new Set(battle.enemies.filter(enemy=>enemy.hp===null||enemy.hp>0).map(enemy=>enemy.id));
  if (battle.location.hp!==0) placed.add('location');
  const addTarget = (map,key,index) => map.set(key,map.has(key)?null:{index});
  battle.prompt?.choices.forEach(([, first,...rest],index)=>{
    const [op,a,b] = first??[];
    if (op==='set-trap'&&Number.isInteger(b)&&ranges[b]) addTarget(result.ranks,b,index);
    if (op==='do-push'&&placed.has(a)) {
      const push=result.pushes.get(a)??{done:battle.prompt.choices.findIndex(([,step])=>!step),directions:[]};
      if (canPushEnemy(state,a,b)) push.directions.push({direction:b,index});
      result.pushes.set(a,push);
    }
    let hero, enemy;
    if (op==='set'&&a==='target') enemy=b;
    if (op==='replay-at') enemy=b;
    if (op==='set'&&a==='ally') hero=b;
    if (op==='move-to') {
      if (!rest.length&&Number.isInteger(a)&&slots[a]!==undefined) addTarget(result.slots,a,index);
      const ally = rest.find(([step,field,value])=>step==='set'&&field==='ally'&&state.party[value]&&heroSlot(state.party,state.party[value])===a);
      if (ally) hero=ally[2];
    }
    if (placed.has(enemy)) addTarget(result.enemies,enemy,index);
    if (Number.isInteger(hero)&&state.party[hero]) addTarget(result.heroes,hero,index);
  });
  for (const options of Object.values(result)) {
    for (const [key,value] of options) if (!value) options.delete(key);
  }
  return result;
}
function optionalCostDetails([[op,resource,count],...effects]) {
  const title = token => token.charAt(0).toUpperCase()+token.slice(1);
  const token = op==='pay'?resource:null;
  const cost = token ? `Spend 1 ${title(token)}` : op==='lose-hp' ? `Lose ${resource} HP` :
    op==='hand'&&resource==='discard' ? `Discard ${count} ${count===1?'card':'cards'}` : null;
  if (!cost) return null;

  const steps=token&&Array.isArray(count)?[...count,...effects]:effects;
  const describe=([effect,value,amount],target='')=>{
    if (effect==='heal'&&Number.isInteger(value)) return {text:`heal ${value} HP`,glyph:'$',color:'#72cc70'};
    if ((effect==='gain'||effect==='apply')&&Number.isInteger(amount)) {
      return {text:`${effect} ${amount} ${title(value)}${target}`,token:value,
        prefix:`${title(effect)}${amount===1?'':' '+amount}`,suffix:title(value)+target};
    }
    return null;
  };
  const payoff=steps.flatMap(step=>step[0]==='choose-target'?step[2].map(action=>describe(action,' to an enemy')):[describe(step)]);
  if (!payoff.length||payoff.some(effect=>!effect)) return null;
  return {cost,token,payoff,label:`${cost} to ${payoff.map(effect=>effect.text).join(' and ')}`,
    glyph:op==='lose-hp'?'$':'^',color:op==='lose-hp'?'#912b34':'#343944'};
}

function choiceQuestion(label) {
  // Keep the original engine labels stable for saved choices and replays.
  if (label==='Choose a rank') return 'Choose a slot';
  if (label==='Put a card on top of your deck') return 'Choose 1 card to put on top of your deck';
  if (/^Choose an? (?:Energy )?card\b/.test(label)) return label.replace(/^Choose an? /,'Choose 1 ');
  return label==='Gain a tracker'||label==='Choose Focus or Mana'?'Choose a Special Token to gain':label;
}

function cardChoiceQuestion(prompt) {
  if (prompt.label==='Choose Energy to refresh') {
    const refresh=prompt.choices.filter(([,step])=>step?.[0]==='ready');
    const remaining=1+(refresh[0]?.find(step=>step?.[0]==='refresh')?.[1]??0);
    const count=Math.min(remaining,refresh.length);
    return `Choose ${count} Energy ${count===1?'card':'cards'} to refresh${count>1?' (one at a time)':''}`;
  }
  return choiceQuestion(prompt.label);
}

function choiceOverlay(battle,handOptions,boardOptions,resourceOptions,readyHandPrompt) {
  const direct = new Set([...handOptions.values(),...resourceOptions.energy.values(),...resourceOptions.played.values(),
    ...boardOptions.heroes.values(),...boardOptions.enemies.values(),
    ...boardOptions.ranks.values(),...boardOptions.slots.values()].map(option=>option.index));
  const choosingTarget = boardOptions.heroes.size || boardOptions.enemies.size;
  const {choices,label:question,context,handCount,handLimit,effectCount,targetGroups}=battle.prompt;
  const count=handCount??effectCount??1;
  const trinity=question==='Choose a token'&&battle.contexts[context]?.card==='AD08';
  const relicActivation=question==='Choose an activation effect'&&battle.contexts[context]?.relic;
  let cardOptions=0;
  const optional=choices.length===2&&choices[1].length===1&&choices[1][0]==='Skip'&&choices[0].length>1
    ?optionalCostDetails(choices[0].slice(1)):null;
  const options=choices.map(([label,...steps],index)=>{
    if (direct.has(index)) return '';
    if (optional&&index===0) {
      const {cost,token,payoff,label}=optional;
      const helpId=`choice-token-help-${index}`;
      const icon=({token,glyph,color})=>token?artImage(tokenArt(token)):
        `<span class="choice-cost-glyph" style="--symbol-color:${color}">${escape(glyph)}</span>`;
      const details=payoff.map(effect=>effect.token
        ?`<span>${escape(effect.prefix)} ${icon(effect)} ${escape(effect.suffix)}</span>`
        :`<span>${icon(effect)}${escape(effect.text.charAt(0).toUpperCase()+effect.text.slice(1))}</span>`).join('');
      return button(`<span class="choice-cost-icon" aria-hidden="true">${icon(optional)}</span>
        <span>${escape(cost)}</span><span class="choice-cost-payoff" aria-hidden="true">${details}</span>
        ${token?`<span id="${helpId}" class="choice-token-help" popover="manual" role="tooltip">${escape(tokenHelp(token))}</span>`:''}`,
        'effect',{value:index,label,describedBy:token?helpId:undefined,css:'primary choice-action choice-token choice-optional-cost'});
    }
    if (effectCount) {
      const [op,value,amount]=steps[0];
      const [text,glyph,color]={
        push:[`Push ${value}`,'%','#e49040'],
        gain:[`Gain ${amount} Mana`],
        heal:[`Heal ${value}`,'$','#72cc70'],
        draw:[`Draw ${value}`,'&','#23c6eb'],
        hand:[`Lose up to ${amount}`,'*','#ff735b']
      }[op];
      const icon=glyph?`<span class="choice-effect-glyph choice-cost-glyph" style="--symbol-color:${color}" aria-hidden="true">${escape(glyph)}</span>`:artImage(tokenArt(value));
      return button(`${icon}<span>${escape(text)}</span>`,'effect',{
        value:index,css:'primary choice-action choice-token',
        pressed:effectCount>1?effectSelections.has(index):undefined,
        disabled:submittingEffectSelection
      });
    }
    const item=promptArt(battle,steps);
    if (label==='Replay'&&question==='Replay Adrenaline Rush and lose it?') {
      const payoff=steps.flatMap(([op,value,amount])=>op==='gain'&&value==='move'?['Gain Move']:
        op==='draw'&&Number.isInteger(value)?[`Draw ${value}`]:
          op==='hand'&&value==='loss'&&Number.isInteger(amount)?[`Lose ${amount}`]:[]).join(', ');
      return button(`${item?artImage(item):''}<span>Replay</span><span class="choice-cost-payoff">${escape(payoff)}</span>`,
        'effect',{value:index,css:'primary choice-action choice-token'});
    }
    if (relicActivation&&steps[0]?.[0]==='add-energy') {
      return button(`${artImage({image:'/art/reference/Combat_Energy_Gem.png',name:''})}<span>${escape(label)}</span>`,
        'effect',{value:index,css:'primary choice-action choice-token'});
    }
    if (item?.image.startsWith('/assets/token/')) {
      const name=relicActivation&&steps[0]?.[0]==='gain'?label.replace(/^Gain /,`Gain ${steps[0][2]} `):
        label.charAt(0).toUpperCase()+label.slice(1);
      const id=`choice-token-help-${index}`;
      return button(`<img src="${escape(gamePath(item.image))}" alt="" draggable="false"><span>${escape(name)}</span>
        <span id="${id}" class="choice-token-help" popover="manual" role="tooltip">${escape(tokenHelp(item.name))}</span>`,
        'effect',{value:index,label:name,describedBy:id,css:'primary choice-action choice-token'});
    }
    if (item) {
      cardOptions++;
      return artButton(item,'effect',{value:index,label,css:'choice-art'});
    }
    return button(escape(label),'effect',{value:index,css:'primary choice-action',targetGroup:targetGroups?.[index],
      keyshortcuts:readyHandPrompt&&label==='Skip'?'Enter':undefined});
  }).join('');
  const targetLabel=choosingTarget&&!options?enemyPromptLabel(state,battle):null;
  return `<section class="combat-choice" ${effectCount?'data-effect-options':''} ${trinity?'data-trinity-options':''} ${cardOptions?`data-card-options style="--choice-card-count:${cardOptions}"`:''} role="dialog" aria-labelledby="combat-choice-question">
    <h3 id="combat-choice-question">${choiceSourceMarkup(battle)}${escape(optional?optional.label+'?':targetLabel?choiceQuestion(targetLabel):cardChoiceQuestion(battle.prompt))}</h3>
    ${battle.planId?`<p class="sub">${battle.prompt.context==='ready'?'Your choice resolves when the party ends the turn.':'Choose before committing this effect.'}</p>`:''}
    ${handLimit!==undefined?`<p class="sub" role="status">${effectSelections.size} selected</p>`:
      count>1?`<p class="sub" role="status">${effectSelections.size} of ${count} selected</p>`:''}
    ${options?`<div class="choice-cards" data-combat-scroll="choices">${options}</div>`:''}
    ${handLimit!==undefined?button('Done','confirm-hand-choice',{css:'primary',disabled:submittingEffectSelection}):''}</section>`;
}

function choiceSourceMarkup(battle) {
  const source = battle.prompt?.source ?? effectSource(battle.contexts[battle.prompt?.context]) ?? battle.waitingSource;
  return source ? `<span class="choice-source">${escape(source)}</span>` : '';
}

function battlefieldChoice(question,source,canCancel,action='') {
  return `<section class="combat-choice" role="dialog" aria-labelledby="combat-choice-question">
    <h3 id="combat-choice-question">${source}${escape(question)}</h3>
    ${action}${canCancel?button('Cancel','cancel',{css:'quiet'}):''}
  </section>`;
}

function innerStrengthTargetCount(run,hero,key) {
  const entry=run.combat.heroes[hero].hand.find(card=>card.key===key);
  return entry?.id==='LB09'?nearbyHeroes(run,hero,true).length:null;
}

function xPaymentForecast({type,hero,key,target},x) {
  const planning=combatPlanningState();
  let forecast;
  try { forecast=forecastCard(planning,{type,hero,key,target,x}); }
  catch { return ''; }
  const summary=forecast.changes.flatMap(change=>{
    const effects=[change.damage===undefined?'':`${damageRange(change)} damage`,
      change.healing?`+${change.healing} HP`:'',
      change.energy?`Gain ${change.energy} Energy`:'',
      change.push?`Push up to ${change.push} ${change.push===1?'rank':'ranks'}`:'',
      ...change.tokens.filter(token=>token.amount>0).map(token=>forecastToken(token))].filter(Boolean);
    return effects.length?[`<span><b>${escape(change.name)}</b> · ${effects.join(' · ')}</span>`]:[];
  });
  const eligible=innerStrengthTargetCount(planning,hero,key);
  let strengthChoice;
  if (eligible!==null) {
    const count=Math.min(x,eligible);
    const noun=count===1?'hero':'heroes';
    summary.push(`<span>Targets ${count} ${noun} for Strength</span>`);
    strengthChoice=`Choose ${count} ${noun} to gain Strength`;
  }
  if (forecast.followUp&&forecast.followUp!==strengthChoice) summary.push(`<span>${escape(forecast.followUp)}</span>`);
  return summary.join('')||'No immediate effect.';
}

function xPaymentMarkup(play,actor,entry) {
  const max=maximumX(actor);
  const amount=Math.min(max,play.amount);
  return `<form data-x-payment class="combat-choice x-payment" aria-label="Choose Energy to spend">
    <h3><span class="choice-source">${escape(describeCard(entry).name)}</span>Choose Energy to spend</h3>
    <div class="x-payment-forecast" role="status" aria-label="Effect preview">${xPaymentForecast(play,amount)}</div>
    <div class="x-payment-options">
      <div class="x-payment-stepper" role="group" aria-label="Energy to spend">
        ${button('←','adjust-x-payment',{value:-1,label:'Spend one less Energy',disabled:amount===0})}
        <output aria-live="polite">${amount} Energy</output>
        ${button('→','adjust-x-payment',{value:1,label:'Spend one more Energy',disabled:amount===max})}
      </div>
      <button class="btn primary" type="submit" data-proceed>Spend</button>
      ${button('Cancel','cancel-x-payment',{css:'quiet'})}
    </div>
  </form>`;
}

function sharedEffectPopup(effect) {
  const room=online.room;
  const waiting=effect.chooser!==null&&effect.chooser!==room.seat;
  const hero=waiting&&state.party[effect.chooser]?.id;
  const shade=state.party[effect.performer]?.id;
  return `<div class="event-popup shared-effect-popup" role="status"
    style="--effect-color:${heroColors[shade]??'var(--accent-light)'}">
    ${effect.image?`<img src="${escape(gamePath(effect.image))}" alt="" class="resolving-effect-art">`:''}
    <div><p class="resolving-effect-name">${escape(effect.name)}</p><p>${escape(choiceQuestion(effect.label))}</p>
      ${hero?`<small>Waiting for ${escape(heroes[hero].name)}</small>`:''}
    </div>
  </div>`;
}

function positionStackTab() {
  const tab=root.querySelector('.top-party .action-stack');
  if (!tab) return;
  tab.style.removeProperty('margin-inline-start');
  const row=tab.parentElement.getBoundingClientRect();
  const box=tab.getBoundingClientRect();
  const center=row.left+(row.width-box.width)/2;
  const shift=Math.max(0,Math.min(row.right-box.right,center-box.left));
  tab.style.marginInlineStart=shift+'px';
}

function positionSharedEffect() {
  const popup=root.querySelector('.board-hero > .shared-effect-popup');
  if (!popup) return;
  const tray=popup.parentElement.querySelector('.hero-mat').getBoundingClientRect();
  const half=popup.offsetWidth/2;
  const center=tray.left+tray.width/2;
  const clamped=Math.max(half+6,Math.min(innerWidth-half-6,center));
  popup.style.setProperty('--effect-shift',`${clamped-center}px`);
}

let choicePopupDrag;
let visibleChoiceKey=null;
let nextCombatChoice='';
let currentCombatChoice='';
const choicePopupPositions=new Map();
const defaultChoiceOffset={x:0,y:0};

function positionCombatChoice(menu,offset=choicePopupPositions.get(visibleChoiceKey)) {
  const frame=menu.parentElement.getBoundingClientRect();
  const keepTitleVisible=offset&&mobileRewards.matches;
  if (!offset&&menu.parentElement.hasAttribute('data-battlefield-choice')) {
    const board=root.querySelector('.combat-board-cell').getBoundingClientRect();
    offset={x:0,y:board.bottom+6+menu.offsetHeight/2-(frame.top+frame.height/2)};
  }
  offset??=defaultChoiceOffset;
  const xLimit=Math.max(0,(frame.width-menu.offsetWidth)/2-8);
  const yLimit=Math.max(0,(frame.height-menu.offsetHeight)/2-8);
  let minX=-xLimit, maxX=xLimit, minY=-yLimit, maxY=yLimit;
  if (keepTitleVisible) {
    const popup=menu.getBoundingClientRect();
    const title=menu.querySelector('h3').getBoundingClientRect();
    const left=(frame.width-popup.width)/2+title.left-popup.left;
    const top=(frame.height-popup.height)/2+title.top-popup.top;
    minX=8-left;
    maxX=frame.width-8-left-title.width;
    minY=8-top;
    maxY=frame.height-8-top-title.height;
  }
  const x=Math.max(minX,Math.min(maxX,offset.x));
  const y=Math.max(minY,Math.min(maxY,offset.y));
  menu.style.translate=`${x}px ${y}px`;
  return {x,y};
}

function effectPopupKey(combat,prompt) {
  const plan=combat?.planId;
  const trigger=plan?.startsWith('ease:')?plan.split(':').slice(0,2).join(':'):plan;
  return prompt?JSON.stringify([combatIdentity(),'effect',localEndChoice?null:trigger,prompt.context,prompt.source,prompt.label]):null;
}

function syncCombatChoicePosition() {
  const combat=screen==='run'&&state?.phase==='combat'?state.combat:null;
  const prompt=combat&&(localEndChoice?.prompt??combat.prompt);
  const scope=combat?combatIdentity():null;
  const promptKey=effectPopupKey(combat,prompt);
  const paymentKey=combat&&pendingXPlay?JSON.stringify([scope,'payment',pendingXPlay.hero,pendingXPlay.key]):null;
  const attackKey=combat&&selectedCard!==null?JSON.stringify([scope,'target',activeHero,selectedCard]):null;
  for (const key of choicePopupPositions.keys()) {
    if (key!==promptKey&&key!==paymentKey&&key!==attackKey) choicePopupPositions.delete(key);
  }
  const menu=root.querySelector('.combat-choice-popup > .combat-choice');
  visibleChoiceKey=menu?(menu.parentElement.hasAttribute('data-attack-targeting')?attackKey:
    menu.matches('[data-x-payment]')?paymentKey:promptKey):null;
  if (menu) positionCombatChoice(menu);
}

root.addEventListener('pointerdown',event=>{
  const menu=event.target.closest('.combat-choice-popup > .combat-choice');
  if (!menu||!visibleChoiceKey||!event.isPrimary||event.button!==0||
      event.target.closest('button,input,label,a,select,textarea,[contenteditable]')||
      event.pointerType==='touch'&&event.target.closest('.choice-cards')) return;
  choicePopupDrag={pointer:event.pointerId,key:visibleChoiceKey,x:event.clientX,y:event.clientY,offset:positionCombatChoice(menu)};
  menu.setPointerCapture(event.pointerId);
  event.preventDefault();
});
root.addEventListener('pointermove',event=>{
  const menu=event.target.closest('.combat-choice-popup > .combat-choice');
  if (!menu||choicePopupDrag?.pointer!==event.pointerId||choicePopupDrag.key!==visibleChoiceKey) return;
  const {x,y,offset}=choicePopupDrag;
  choicePopupPositions.set(visibleChoiceKey,positionCombatChoice(menu,{x:offset.x+event.clientX-x,y:offset.y+event.clientY-y}));
});
root.addEventListener('lostpointercapture',event=>{
  if (event.pointerId===choicePopupDrag?.pointer) choicePopupDrag=null;
});

function battlefield() {
  const readOnly=spectating();
  const scroll=name=>`data-combat-scroll="${name}"`;
  const presenting=combatPresentationPending();
  const prompt=localEndChoice?.prompt??state.combat.prompt;
  const keepChoice=Boolean(visibleChoiceKey&&visibleChoiceKey===effectPopupKey(state.combat,prompt));
  const hideChoice=presenting&&!keepChoice;
  const battle = readOnly||hideChoice?{...state.combat,prompt:null}:localEndChoice?
    {...state.combat,prompt:localEndChoice.prompt,contexts:{ready:localEndChoice.context},planId:'local-ready'}:state.combat;
  syncEffectSelection(readOnly?null:prompt);
  const handOptions = handEffectOptions(battle);
  const handIndex = displayedHero();
  const actor = {...battle.heroes[handIndex],hand:visibleCombatHand(handIndex,handOptions)};
  const resourceOptions=resourceEffectOptions(battle,actor);
  const resourceChoiceCount=resourceOptions.energy.size+resourceOptions.played.size;
  const choosingResources=resourceChoiceCount>0;
  const choosingOnlyResources=choosingResources&&resourceChoiceCount===battle.prompt.choices.length;
  const boardOptions = boardEffectOptions(battle);
  if (hideChoice&&!readOnly) {
    const {pushes}=boardEffectOptions(state.combat);
    for (const [id,push] of pushes) boardOptions.pushes.set(id,{...push,busy:true});
  }
  const publicEffect=inRoom()&&!presenting&&!battle.prompt?online.room.resolvingEffect:null;
  const resolvingEffect=publicEffect?{...publicEffect,performer:publicEffect.chooser??publicEffect.seat}:null;
  const anchoredEffect=resolvingEffect&&state.party[resolvingEffect.performer];
  const readyHandPrompt = handOptions.size>0&&battle.contexts[battle.prompt.context]?.heroic==='reaver';
  const cursesDamage=Boolean(darkPhantasm(battle));
  const teammate=readOnly?online.room.teammateViews?.[handIndex]:null;
  const transientDraws=new Map();
  if (!readOnly) {
    const hand=`hand:${handIndex}`;
    const pendingDraws=new Set();
    for (const {mode,from,to,art} of pendingCombatMotion?.events??[]) {
      if (mode==='deal'&&to?.startsWith(hand+':')) pendingDraws.add(to);
      if (mode==='hand-to-pile'&&from===hand) {
        for (const {id,key} of art) if (pendingDraws.has(`${hand}:${key}`)) transientDraws.set(key,{id,key});
      }
    }
  }
  const handCards=[...actor.hand,...transientDraws.values()];
  const xEntry=!readOnly&&pendingXPlay?.hero===handIndex
    ?actor.hand.find(entry=>entry.key===pendingXPlay.key):null;
  const showEnergy=actor.energy.length>0;
  const active = actor.hand.find(entry => entry.key === selectedCard);
  const definition = active ? describeCard(active) : null;
  const targets = definition ? combatTargets(state, activeHero, definition, active.id) : [];
  const inPlay = resourceOrder(resourceOptions.played.size?actor.played:abilitiesInPlay(actor),abilitySpent)
    .map(({entry,spent})=>({entry,spent,activatable:supportsActivation(entry.id)&&entry.ready&&!spent,
      condition:!spent&&cardConditionReady(state,handIndex,entry,true),
      triggerReady:entry.id==='SS01'&&!entry.done&&!actor.brilliance}));
  const pendingEnergy=autoEnergyPresentation?.readyKeys.get(handIndex);
  const energy = resourceOrder(actor.energy,source=>!(source.ready||pendingEnergy?.has(source.key)),energyPriority);
  const handSize=combatStripSize(handCards.length);
  const energySize=resourceStripSize(energy);
  const playSize=resourceStripSize(inPlay);
  const balanceResources=mobileRewards.matches&&!choosingResources&&energy.length>0&&inPlay.length>0;
  const allEnergySpent=energy.every(card=>card.spent);
  const energyShare=inPlay.length<2 ? 0.6 : allEnergySpent ? (inPlay.length===2?0.4:1/3) : 0.5;
  const resourceWeight=energySize.width+playSize.width;
  const resourceBalance=balanceResources?`data-mobile-resource-balance style="--mobile-energy-share:${energyShare}fr;
    --mobile-play-share:${1-energyShare}fr;--mobile-energy-weight:${resourceWeight*energyShare};
    --mobile-play-weight:${resourceWeight*(1-energyShare)}"`:'';
  const strips=[handSize,...(showEnergy?[energySize]:[]),...(inPlay.length?[playSize]:[])];
  const cardCount=Math.max(1,strips.reduce((sum,strip)=>sum+strip.width,0));
  const stripPixels=strips.reduce((sum,strip)=>sum+strip.pixels,0);
  const stripRems=strips.reduce((sum,strip)=>sum+strip.gaps*.35+Number(strip.resources)*.5,0)+(strips.length-1)*.45;
  const actionsBlocked=combatActionsBlocked()||Boolean(xEntry);
  const cardPlayBlocked=combatCardPlayBlocked();
  const readyToEnd=isReady();
  const hallwaySpend=!readOnly&&state.node.location==='MAL2'&&battle.location.hp>0&&actor.tokens.move
    ?button(`<span>Spend</span>${artImage(tokenArt('move'))}`,'hallway',{css:'hallway-spend',disabled:actionsBlocked||readyToEnd,
      label:'Spend 1 Move to deal 3 damage to the Neverending Hallway',nativeTitle:'Spend 1 Move to remove 3 HP'})
    :'';
  const batchDisabled=actionsBlocked||readyToEnd||!actor.energy.some(canBatchActivate);
  const {floating,available}=shownEnergy(handIndex,actor);
  const energyLabel=energyMeterLabel(floating,available);
  const energyMeter = `<img class="energy-gem" src="./art/reference/Combat_Energy_Gem.png" alt=""><span class="energy-value">${floating}/${available}</span>`;
  const boardDestinations=boardOptions.ranks.size+boardOptions.slots.size;
  const choosingBoardDestination=boardDestinations>0&&boardDestinations===battle.prompt?.choices.length;
  const choosingAttackTarget=Boolean(definition&&targets.length&&targets[0]!==null&&!cardPlayBlocked);
  const pendingPush=boardOptions.pushes.values().next().value;
  const pushBattle=hideChoice?state.combat:battle;
  const choice=xEntry?xPaymentMarkup(pendingXPlay,actor,xEntry):
    pendingPush?battlefieldChoice(choiceQuestion(pushBattle.prompt.label),choiceSourceMarkup(pushBattle),false,
      pendingPush.done<0?'':button('Done','effect',{value:pendingPush.done,disabled:pendingPush.busy,css:'primary'})):
    choosingAttackTarget?battlefieldChoice(cardTargetPrompt(state,activeHero,active),'',true):
    (choosingBoardDestination||choosingOnlyResources)?battlefieldChoice(cardChoiceQuestion(battle.prompt),choiceSourceMarkup(battle),canCancelCard()):
    battle.prompt&&selectedCard===null?choiceOverlay(battle,handOptions,boardOptions,resourceOptions,readyHandPrompt):'';
  const awaitingChoice=Boolean(choice)&&!readOnly&&!pendingPush?.busy;
  nextCombatChoice=choice?`<div class="target-prompt combat-choice-popup"${awaitingChoice?' data-choice-active':''}${!xEntry&&(pendingPush||choosingAttackTarget||choosingBoardDestination||choosingOnlyResources)?' data-battlefield-choice':''}${!xEntry&&pendingPush?' data-push-choice':''}${!xEntry&&choosingAttackTarget?' data-attack-targeting':''}>${choice}</div>`:'';
  const energyStrip=showEnergy?resourceStrip('energy','Energy',energySize,`<div class="resource-cards" ${scroll('resources')}>
        ${energy.map(({entry:source,index,spent},position) => {
          const relic = relics[source.id];
          const item = energyArt(source.id,source.upgraded);
          const ready = source.ready&&!actionsBlocked&&!readOnly;
          const bottomAction = readOnly||choosingResources?null:ready&&relic?.activate
            ? {action:'activate-resource-energy',label:'Activate for Energy',index}
            : relic?.loss?{action:'lose-relic',label:'Lose',index,disabled:actionsBlocked}
            : canDowngradeHeroicEnergy(source)&&!actionsBlocked
              ? {action:'downgrade',label:'Downgrade',index}
              : null;
          return `<div class="resource-stack ${spent?'spent-stack':''}" style="--stack-layer:${energy.length-position}" data-motion-slot="energy:${handIndex}:${source.key}" ${cardPingAttributes('energy',handIndex,source,item.name)}>${resourceFace(item,`energy-${source.key??handIndex+'-'+source.id+'-'+index}`,{
            spent,activation:ready?{type:'activate',index}:null,bottomAction,
            choice:resourceOptions.energy.get(index),
            condition:!choosingResources&&(canDowngradeHeroicEnergy(source)||energyConditionReady(state,handIndex,source)),
            heroicFace:source.type==='heroic'?(source.upgraded?'upgraded':'base'):null
          })}</div>`;
        }).join('')}</div>`):'';
  const playStrip=inPlay.length?resourceStrip('play','In-Play',playSize,`<div class="resource-cards" ${scroll('in-play')}>
        ${inPlay.map((card,position)=>{
          const {entry,spent,activatable,condition,triggerReady}=card;
          const item=entryArt(entry);
          const ready=activatable&&!actionsBlocked&&!readOnly;
          return `<div class="resource-stack ${spent?'spent-stack':''}" style="--stack-layer:${inPlay.length-position}" data-motion-slot="played:${handIndex}:${entry.key}" ${cardPingAttributes('played',handIndex,entry,item.name)}>${resourceFace(item,`ability-${entry.key}`,{
            spent,activating:entry.activating,activation:ready?{type:'enhancement',key:entry.key}:null,
            condition,triggerReady,choice:resourceOptions.played.get(entry.key)
          })}</div>`;
        }).join('')}
      </div>`):'';
  const zoom=battlefieldZoom();
  return `<main class="shell battlefield${anchoredEffect?' has-resolving-effect':''}${zoom>1?' battlefield-zoomed':''}" ${presentedCombatTurn(battle).enemyTurn?'data-opponent-turn':''} style="--battlefield-zoom:${zoom};--combat-card-count:${cardCount};--combat-fixed-width:calc(${stripPixels}px + ${stripRems}rem)">
    <div class="combat-board-cell" data-card-play-zone><div class="combat-board-fit">${combatBoard(battle,targets,selectedCard!==null?{heroes:new Map(),enemies:new Map()}:boardOptions,resolvingEffect,hallwaySpend,awaitingChoice)}</div></div>
    ${resolvingEffect&&!anchoredEffect?`<div class="target-prompt">${sharedEffectPopup(resolvingEffect)}</div>`:''}
    <section class="hand-area" style="--hand-count:${handCards.length}">
      <div class="hand-head">
        <div class="hand-info">
          <div class="piles" role="group" aria-label="Combat dashboard">
          <div class="trackers">
            <span class="special-tokens" role="group" aria-label="Special Tokens">
            ${[['focus','Focus'],['mana','Mana']].map(([id,name])=>{
              const count=presentedTokenCounts(`hero:${handIndex}`,actor)[id];
              const label=`${name} ${count}`;
              return `<span class="tracker-token" data-tracker="hero:${handIndex}:${id}" ${count>=10?'data-at-cap':''} role="img" aria-label="${label}" aria-description="${escape(tokenRules[id])}" title="${escape(tokenHelp(id,count))}"><img src="${gamePath(`/assets/token/${id}`)}" alt=""><b aria-hidden="true">${count}</b></span>`;
            }).join('')}</span>
            ${readOnly?`<span class="energy-count" data-motion-slot="energy-meter:${handIndex}" role="img" aria-label="${energyLabel}">${energyMeter}</span>`:button(energyMeter,'activate-energy',{
              css:'energy-count',motionSlot:`energy-meter:${handIndex}`,label:`Activate ready Energy without activation effects. ${energyLabel}`,
              nativeTitle:`${energyLabel}. Activate all ready Energy without activation effects (${keyHint('activateEnergyKey')}).`,
              keyshortcuts:keyShortcut('activateEnergyKey'),disabled:batchDisabled
            })}
          </div>
            ${[...Object.entries(combatPiles),['played',{label:'In-Play'}]].map(([id,pile])=>{
              const played=id==='played';
              const current=played?actor.played.length:readOnly?teammate?.piles?.[id]??null:pileEntries(actor,id).length;
              const size=shownPileCount(`${id}:${handIndex}`,current);
              const label=size>0?`${pile.label} · ${size}`:pile.label;
              return `<button type="button" class="btn pile-preview-trigger ${played?'in-play-preview-trigger':''}" data-act="${played?'in-play-preview':'view-pile'}"
              data-val="${id}:${handIndex}" data-party-hero="${handIndex}" data-preview-pile="${id}"
              aria-label="${escape(size===0?pile.label+' · Empty':label)}" aria-expanded="false" aria-controls="party-preview"
              ${size===0?'data-preview-empty':''} ${size===0||readOnly&&!played?'disabled':''}>
              ${played?toolbarIcon('decks'):pile.back?`<img class="pile-icon" src="${gamePath(`/assets/back/${pile.back}`)}" alt="">`:
                `<span class="pile-icon pile-glyph ${id}" aria-hidden="true">${pile.glyph}</span>`}
              <span class="pile-label">${escape(label)}</span>${size>0?`<span class="pile-count-mobile" aria-hidden="true">${size}</span>`:''}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="hand-actions">
          <div class="hand-extras">${!readOnly&&(!presenting||inRoom())&&(online.room?.queuedActions||waitingOnChoice())?`<span class="queue-status" role="status">${online.room?.queuedActions?
            `${online.room.queuedActions} queued`:`${heroes[state.party[battle.waitingFor].id].name} is choosing`}</span>`:''}</div>
          <div class="hand-turn-actions">
          ${button(`${toolbarIcon('zoom')}<small aria-hidden="true">${zoom}×</small>`,'battlefield-zoom',{
            css:'battlefield-zoom',label:`Battlefield zoom, ${zoom} times. Activate to cycle.`,controls:'combat-tabletop',keyshortcuts:keyShortcut('zoomKey')
          })}
          ${!readOnly?proceedButton('End Turn','end',
            {type:'end'},actionsBlocked||battle.prompt?.context==='ready'||Boolean(online.room?.readyQueued)):''}
          </div>
        </div>
      </div>
      <div class="combat-cards-frame"><div class="combat-cards ${handCards.length<=2?'small-hand':''}" ${resourceBalance} data-in-play-first ${settings.resizeResourceRows?'':`data-lock-rows="${expandedResourceRow}"`}>
        <div class="hand" style="${combatStripStyle(handSize)}"><div class="hand-scroll" ${scroll('hand')} aria-label="Ability cards">${handCards.map((entry,index) => {
          const offset=2*index-handCards.length+1;
          const arc=offset/Math.max(6,handCards.length-1);
          const fanStyle=`style="--fan-angle:${arc*7}deg;--fan-y:${(arc*arc-.5)*11}%"`;
          const item = entryArt(entry);
          const motionSlot=`data-motion-slot="hand:${handIndex}:${entry.key}" ${fanStyle}`;
          if (transientDraws.has(entry.key)) return `<div class="card-stack motion-arriving" ${motionSlot} data-transient-hand inert>${artButton(item,'card-face')}</div>`;
          const handSlot=motionSlot+' '+cardPingAttributes('hand',handIndex,entry,item.name);
          const definition = describeCard(entry);
          const cost = cardCost(state,handIndex,definition,entry.id);
          const spellFluxTarget = definition.type==='Enhancement' && actor.discounts?.Enhancement;
          const discountedCost = Number.isFinite(cost) && (cost!==definition.cost || spellFluxTarget) ? cost : undefined;
          const costChange = discountedCost===undefined ? 0 : cost-definition.cost;
          const costGlow = costChange<0 ? 'card-glow-discounted' : costChange>0 ? 'card-glow-warning' : '';
          const costLabel = costChange ? `, ${costChange>0?'increased':'reduced'} from ${definition.cost}` : '';
          const name = discountedCost===undefined ? item.name : `${item.name} · ${discountedCost} Energy${costLabel}`;
          const condition=cardConditionReady(state,handIndex,entry);
          const glow=condition&&costChange>=0?'card-glow-ready':'';
          const curseWarning=cursesDamage&&definition.type==='Curse'?'Lose 1 HP at the end of your turn.':'';
          const curseNotice=curseWarning?`<span class="play-block-reason card-warning-text" aria-hidden="true">${curseWarning}</span>`:'';
          const cardLabel=curseWarning?`${name} · ${curseWarning}`:name;
          const why=readOnly||cardPlayBlocked?'':playability(state,handIndex,entry);
          const costFace = {discountedCost,faceCss:curseWarning?'card-glow-warning':readOnly||cardPlayBlocked||why?'':`${costGlow} ${glow}`};
          if (readOnly) return `<div class="card-stack" ${handSlot}>${artButton(item,'card-face',{label:cardLabel,...costFace})}${curseNotice}</div>`;
          const effectChoice = handOptions.get(entry.key);
          if (effectChoice) return `<div class="card-stack" ${handSlot} data-hand-choice="${effectChoice.zone}">${artButton(item,'effect',{
            value:effectChoice.index,css:'hand-choice hand-choice-'+effectChoice.kind,
            label:effectChoice.zone==='top'?`Put ${name} on top of your deck`:`${effectChoice.label} ${name}`,...costFace,
            faceCss:handChoiceTriggerZones[entry.id]===effectChoice.zone?'card-glow-ready':costFace.faceCss,
            overlay:handChoiceMark(effectChoice.mark,'hand-choice-mark'),
            pressed:battle.prompt.handCount||battle.prompt.handLimit?effectSelections.has(effectChoice.index):undefined,
            disabled:battle.prompt.handLimit&&effectSelections.size>=battle.prompt.handLimit&&!effectSelections.has(effectChoice.index)
          })}${curseNotice}</div>`;
          if (cardPlayBlocked) return `<div class="card-stack" ${handSlot}>${artButton(item,'card-face',{label:cardLabel,...costFace})}${curseNotice}</div>`;
          const warning=Boolean(why&&why!=='Curse');
          const playableGlow=!curseWarning&&!readyToEnd&&!why&&!costGlow&&!glow?'card-glow-playable':'';
          const faceCss=`${costFace.faceCss} ${playableGlow}`;
          return `<div class="card-stack" ${handSlot}>${artButton(item, 'card', {value:entry.key, css:`hand-card ${why?'unplayable':''} ${condition?'condition-ready':''}`, label:`${cardLabel}${condition?' · Condition met':''}${why?' · '+why:''}`, pressed:selectedCard === entry.key,discountedCost,faceCss})}
            ${curseNotice||(why?`<span class="play-block-reason ${warning?'card-warning-text':''}" aria-hidden="true">${escape(why)}</span>`:'')}</div>`;
        }).join('') || '<p class="sub">No cards in hand.</p>'}</div></div>
        ${playStrip}${energyStrip}
      </div></div>
    </section>
  </main>`;
}

const defeatMessage=run=>`${run.defeatReason??(run.party.every(hero=>hero.hp<=0)?
  'All heroes exhausted':'A hero has lost their last Energy')}.`;

function resultScreen() {
  const victory=state.phase==='victory';
  const title=victory?'Victory!':'Defeat';
  const encounter=encounterName(state.node);
  const summary=victory
    ?state.debugOutcome?'Run won through Debug.':'The Heart of Corruption has fallen.'
    :encounter?`Your journey ended at ${encounter}.`:'Your journey has ended.';
  return `<main class="result" data-outcome="${state.phase}">
    <div class="title-toolbar result-sound">${soundMenu()}</div>
    <div class="result-inner">
      <div class="result-title">
        <p class="eyebrow">Legend of Myria</p>
        <h1 tabindex="-1">${title}</h1>
      </div>
      <div class="result-details">
        <p class="result-summary">${escape(summary)}</p>
        ${victory?'':`<p class="result-reason">${escape(defeatMessage(state))}</p>`}
        <ul class="result-party" aria-label="Heroes">${state.party.map(hero=>`<li>${escape(heroes[hero.id].name)}</li>`).join('')}</ul>
        <p class="result-stats">${elapsedRunTime()}</p>
        <div class="title-actions">${state.sandbox?'':button('Run Recap','run-recap')}${button('Main Menu','menu',{css:'primary',proceed:true})}</div>
      </div>
    </div>
  </main>`;
}

const terminalRun = run => ['victory','defeat'].includes(run?.phase);
const historyKey = () => `${offlineSaveKey(offlineOwner)}:history`;
const savedRuns = () => read(historyKey()) ?? [];
const erasedHistoryKey=owner=>offlineSaveKey(owner)+':history-erased';
function erasedBrowserRuns(owner) {
  if (!erasedBrowserHistory.has(owner)) erasedBrowserHistory.set(owner,new Set(read(erasedHistoryKey(owner))??[]));
  return erasedBrowserHistory.get(owner);
}

function eraseOfflineCopies(owner,ids) {
  const erased=erasedBrowserRuns(owner);
  const fresh=ids.filter(id=>!erased.has(id));
  if (!fresh.length) return;
  for (const id of fresh) {
    erased.add(id);
    removeStoredRun(owner,id).catch(()=>{});
  }
  try {
    localStorage.setItem(erasedHistoryKey(owner),JSON.stringify([...erased]));
    const key=offlineSaveKey(owner)+':history';
    const fallback=read(key);
    if (fallback) localStorage.setItem(key,JSON.stringify(fallback.filter(run=>!erased.has(run.id))));
  } catch {}
}

function syncOfflineRecap(owner,run,remove=false) {
  if (offlineDownload||!owner||!online.user||owner!==offlineOwner) return;
  const key=owner+':'+run.id;
  const syncKey=offlineSaveKey(owner)+':history-sync';
  const stamp=run.outcome+':'+run.finishedAt;
  if (remove) undoneRecaps.set(key,run.finishedAt);
  historySync=historySync.then(async()=>{
    if (!online.user||owner!==offlineOwner) return;
    const synced=read(syncKey)??{};
    if (!remove&&(!keepRunHistory(run)||erasedBrowserRuns(owner).has(run.id)||synced[run.id]===stamp||run.finishedAt<=undoneRecaps.get(key))) return;
    if (remove) {
      await onlineRequest('history',{owner,action:'delete',id:run.id});
      delete synced[run.id];
    } else {
      try { await onlineRequest('history',{owner,run}); }
      catch (problem) {
        if (problem.status===410) return eraseOfflineCopies(owner,[run.id]);
        if (problem.status!==413||!run.replay) throw problem;
        const {replay,...summary}=run;
        await onlineRequest('history',{owner,run:summary});
      }
      synced[run.id]=stamp;
    }
    try { localStorage.setItem(syncKey,JSON.stringify(synced)); } catch {}
  }).catch(()=>{ /* A later visit to Stats & History retries any unsynced recaps. */ });
}

async function syncStoredHistory(owner) {
  if (!owner||offlineDownload) return;
  const fallback=read(offlineSaveKey(owner)+':history')??[];
  const stored=await loadStoredRuns(owner).catch(()=>[]);
  for(const run of new Map([...fallback,...stored].map(run=>[run.id,run])).values()) syncOfflineRecap(owner,run);
}

function recordOfflineRun(run,outcome=run.phase) {
  if (run.sandbox||!keepRunHistory(run,outcome)) return Promise.resolve();
  const summary=summarizeRun(run,'offline',outcome);
  const key=historyKey(), owner=offlineOwner;
  if (erasedBrowserRuns(owner).has(summary.id)) return Promise.resolve();
  const entry=retainRecordedReplay(summary,savedRuns().find(old=>old.id===summary.id));
  let failed=false;
  return storeRun(owner,entry).catch(()=>{
    const saved=read(key)??[];
    const recap=retainRecordedReplay(entry,saved.find(old=>old.id===entry.id));
    try { localStorage.setItem(key,JSON.stringify([recap,...saved.filter(old=>old.id!==entry.id)])); }
    catch { failed=true; }
    return recap;
  }).then(recap=>{
    const sameIssue=Boolean(recapSaveIssue&&recapSaveIssue.owner===owner&&recapSaveIssue.id===entry.id);
    if (offlineOwner===owner&&sameIssue!==failed) {
      recapSaveIssue=failed?{owner,id:entry.id}:null;
      if (screen==='stats'||screen==='menu'||screen==='run'&&terminalRun(state)) render();
    }
    syncOfflineRecap(owner,recap);
    return recap;
  });
}

function recap(entry,seat=null) {
  const result={victory:'Victory',defeat:'Defeat',abandoned:'Abandoned'}[entry.outcome];
  const duration=Math.floor((entry.durationMs??0)/1000);
  const time=`${Math.floor(duration/60)}m ${duration%60}s`;
  const metadata=[
    entry.mode==='online'?'Online':'Offline',new Date(entry.finishedAt).toLocaleString(),
    entry.detail?.build&&formatGameVersion(entry.detail.build),entry.detail?.assisted&&'Debug used'
  ].filter(Boolean);
  const replayBadge=replayRecapBadge(entry);
  const facts=[
    ['Encounters cleared',entry.route.length],
    ...(entry.durationMs==null?[]:[[entry.mode==='online'?'Time elapsed':'Time played',time]]),
    ...(entry.turns===undefined?[]:[['Turns completed',entry.turns]]),
    ['Campfire',entry.campfire?'Used':'Unused']
  ];
  const deck=(label,cards)=>cards?.length?`<p><b>${label}</b> · ${escape(cards.join(', '))}</p>`:'';
  const route=entry.route.map(encounterLabel);
  const lastFight=entry.detail?.fights.at(-1);
  const lastDepth=lastFight?.depth??(entry.outcome==='defeat'?route.length:route.length-1);
  const lastEncounter=encounterLabel(entry.lastEncounter,lastDepth);
  const roster=entry.detail?`<div class="recap-roster" role="group" aria-label="Run stats by hero">
    ${button('Party overview','recap-seat',{value:'party',pressed:seat===null,css:'recap-party'})}
    ${entry.party.map((hero,index)=>{
      const {damage}=heroPerformance(entry,index);
      const difficulty=difficultySummary(hero.modifiers).full;
      const energyHero=entry.party.length<=2?heroes[secondHeroicEnergyHero(hero)]:null;
      return button(`${heroes[hero.id]?heroPortrait(hero.id):''}<span><b>${escape(hero.name)}</b>
        <small>${hero.hp} HP${damage===null?'':` · ${damage.toLocaleString()} damage`}</small><small>${escape(difficulty)}</small>
        ${energyHero?`<small>Second Heroic Energy · ${escape(energyHero.name)}</small>`:''}</span>`,
      'recap-seat',{value:index,pressed:index===seat,css:'recap-hero',label:`${hero.name}’s personal stats`});
    }).join('')}</div>`:'';
  return `<article class="run-recap recap-header${result?' run-outcome-'+entry.outcome:''}">
    <header class="recap-masthead">
      <div class="recap-identity">
        <strong class="recap-outcome">${result??''}</strong>
        <p class="recap-party-name">${escape(entry.party.map(hero=>hero.name).join(', '))}</p>
        <p class="recap-run-meta">${runDeviceMark(entry.device)} ${escape(metadata.join(' · '))}
          ${replayBadge?`<span class="chip recap-replay-badge">${replayBadge}</span>`:''}</p>
      </div>
      <dl class="recap-header-facts">${facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    </header>
    <div class="recap-details">
      <div class="recap-route">
        <p><b>Cleared</b> · ${escape(route.join(' → ')||'No encounters')}${lastEncounter&&entry.outcome!=='victory'?` · Last encounter: ${escape(lastEncounter)}`:''}</p>
        ${entry.seed===undefined?'':`<p class="recap-seed">Seed <b>${escape(entry.seed)}</b> ${button('Use Seed','reuse-seed',{value:entry.seed,css:'quiet'})}</p>`}
      </div>
      ${roster||entry.party.map(hero=>`<section><div><h3>${escape(hero.name)} · ${hero.hp} HP</h3>
        <p>${escape(difficultySummary(hero.modifiers).full)}</p>
        ${deck('Heroic Energy',hero.heroic)+deck('Ability Deck',hero.abilities)+deck('Energy Deck',hero.energy)}</div></section>`).join('')}
      ${!entry.detail&&entry.rewards.length?`<h3>Rewards</h3><ul>${entry.rewards.map(line=>`<li>${escape(line)}</li>`).join('')}</ul>`:''}
    </div></article>`;
}

function historyRuns() {
  const erased=erasedBrowserRuns(offlineOwner);
  const available=playtestHistoryView?[...importedRuns,...localRuns]:
    historyAccount?remoteRuns:[...importedRuns,...(currentRunRecap?[currentRunRecap]:[]),...remoteRuns,...savedRuns(),...localRuns]
      .filter(run=>run.imported||run.mode!=='offline'||!erased.has(run.id));
  const records=new Map();
  for (const record of available) {
    if (!keepRunHistory(record)) continue;
    const key=historyRecordKey(record);
    const previous=records.get(key);
    const run=mergeHistoricalRedDraws(restoreHistoricalRedDraws(retainRecordedReplay(record,previous)),previous);
    const device=previous?.device;
    records.set(key,!isRunDevice(run.device)&&isRunDevice(device)?{...run,device}:run);
  }
  return [...records.values()].map(restoreHistoricalAttackCredit).map(restoreTidecallerRecap).sort((a,b)=>b.finishedAt-a.finishedAt);
}

const selectedHistoryRun=()=>historyRuns().find(run=>run.mode+':'+run.id===selectedRun);

function statsScreen(runs,selected) {
  return statsView({runs,filter:statsFilter,tab:historyTab,selected,
    playtestHistoryView,
    historyLink:localHostingOnly||document.querySelector('meta[name="lom-pc-history"]')
      ?new URL('./history-link.html',import.meta.url).href:null,
    combatAspect:statsCombatAspect,region:statsRegion,
    recap,recapSeat,recapDeckSeat,recapRewardsSeat,loading:historyLoading,error:historyError,resultOutcome:resultRecapOrigin?.run.phase,
    ...statsOrder,statsUsageOrder,button,escape,historyAccount,runDeviceMark,artImage,mapHexFaces,abilityTypeCounts,
    filtersOpen:Boolean(root.querySelector('#stats-filter-controls:not([hidden])')),
    cardDetailsOpen:Boolean(root.querySelector('.stats-card-detail[open]')),
    actionDetailsOpen:Boolean(root.querySelector('.stats-action-details[open]')),
    canErase:online.user?.developer===true&&!offlineDownload&&!selected?.imported,
    historyTransfer,historyTransferNotice,
    historyAccounts:online.user?.developer===true?historyAccounts:null,
    preview:(art,css,count=1)=>count>1?cardStackPreview(art,count,true,{css,visible:Math.min(count,3)}):
      artButton(art,'card-face',{label:art.name,css,lazy:true})});
}

function selectRecapTab(tab) {
  const list=tab.closest('[data-recap-tab-group]');
  for (const candidate of list.querySelectorAll('[role="tab"]')) {
    const active=candidate===tab;
    candidate.setAttribute('aria-selected',String(active));
    candidate.tabIndex=active?0:-1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden=!active;
  }
  if (list.dataset.recapTabGroup==='deck') recapDeckSeat=Number(tab.dataset.val);
  else if (list.dataset.recapTabGroup==='rewards') recapRewardsSeat=Number(tab.dataset.val);
  else if (list.dataset.recapTabGroup==='regions') statsRegion=tab.dataset.val;
  else statsCombatAspect=tab.dataset.val;
  tab.focus({preventScroll:true});
}

const glossaryOptions=()=>({button,escape,artButton,tokenNames:Object.keys(tokenRules),zenithEncounterFace});

function updateGlossaryResults() {
  const {count,markup}=glossaryResults(glossaryTab,glossaryQuery,glossaryOptions());
  const results=root.querySelector('#glossary-results');
  results.innerHTML=markup;
  results.setAttribute('aria-labelledby','glossary-tab-'+glossaryTab);
  root.querySelector('[data-glossary-count]').textContent=`${count} ${count===1?'asset':'assets'}`;
}

function selectGlossaryTab(tab) {
  if (!Object.hasOwn(glossaryTabs,tab)) return;
  glossaryTab=tab;
  for (const candidate of root.querySelectorAll('.glossary-tabs [role="tab"]')) {
    const active=candidate.dataset.val===tab;
    candidate.setAttribute('aria-selected',String(active));
    candidate.tabIndex=active?0:-1;
    if (active) {
      candidate.focus({preventScroll:true});
      candidate.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  updateGlossaryResults();
  rememberView();
}

root.addEventListener('keydown',event=>{
  const tab=event.target.closest('[data-recap-tab-group] [role="tab"], .stats-tabs [role="tab"], .glossary-tabs [role="tab"]');
  if (!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  const tabs=[...tab.parentElement.querySelectorAll('[role="tab"]')];
  const current=tabs.indexOf(tab);
  const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
    (current+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  event.preventDefault();
  if (tab.dataset.act==='stats-tab') selectStatsTab(tabs[next].dataset.val);
  else if (tab.dataset.act==='glossary-tab') selectGlossaryTab(tabs[next].dataset.val);
  else selectRecapTab(tabs[next]);
});

function selectStatsTab(tab) {
  if (!Object.hasOwn(statsTabs,tab)||tab===historyTab) return;
  historyTab=tab;
  render();
  document.getElementById('stats-tab-'+tab)?.focus({preventScroll:true});
}

let recapNavigationFrame=0;
let recapJump=null;

function syncRecapNavigation() {
  recapNavigationFrame=0;
  const nav=root.querySelector('.recap-section-nav');
  if (!nav) { recapJump=null; return; }
  const navHeight=nav.getBoundingClientRect().height;
  nav.parentElement.style.setProperty('--recap-nav-height',`${navHeight}px`);
  const links=Array.from(nav.querySelectorAll('[data-act="recap-jump"]'));
  let active=links[0];
  if (recapJump?.nav===nav&&recapJump.scroll===window.scrollY) {
    active=links.find(link=>link.dataset.val===recapJump.id)??active;
  } else {
    recapJump=null;
    const stickyBottom=(parseFloat(getComputedStyle(nav).top)||0)+navHeight;
    for (const link of links) {
      const heading=document.getElementById('recap-'+link.dataset.val);
      if (heading.getBoundingClientRect().top>stickyBottom+12) break;
      active=link;
    }
    const page=document.scrollingElement;
    const viewportHeight=Math.max(page.clientHeight,window.innerHeight);
    if (window.scrollY>0&&page.scrollHeight-viewportHeight-window.scrollY<=1) active=links.at(-1);
  }

  const previous=nav.querySelector('[aria-current]');
  if (active===previous) return;
  previous?.removeAttribute('aria-current');
  active.setAttribute('aria-current','location');
  const rail=nav.getBoundingClientRect();
  const item=active.getBoundingClientRect();
  nav.scrollLeft+=item.left-rail.left+(item.width-rail.width)/2;
}

function scheduleRecapNavigation() {
  if (!recapNavigationFrame&&root.querySelector('.recap-section-nav')) {
    recapNavigationFrame=requestAnimationFrame(syncRecapNavigation);
  }
}

window.addEventListener('scroll',scheduleRecapNavigation,{passive:true});
window.addEventListener('resize',scheduleRecapNavigation);

function jumpToRecapSection(id) {
  const target=root.querySelector('#recap-'+CSS.escape(id));
  if (!target) return;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start',behavior:'instant'});
  const nav=root.querySelector('.recap-section-nav');
  if (nav) recapJump={nav,id:/^combat-\d+$/.test(id)?'combats':id,scroll:window.scrollY};
  scheduleRecapNavigation();
}

function focusStatsFilter(selector) {
  const filter=root.querySelector(selector);
  const target=filter?.getClientRects().length?filter:root.querySelector('[data-act="stats-filter-toggle"]');
  target?.focus({preventScroll:true});
}

async function openStatsHistory({keepSelection=false,fromResult=false,account=keepSelection?historyAccount:'',focusAccount='',startTab='stats'}={}) {
  const request=++historyRequest;
  if (!keepSelection||fromResult) {
    recapSeat=null;
    recapDeckSeat=null;
    recapRewardsSeat=null;
  }
  if (!keepSelection) historyListPosition=null;
  historyAccount=account=online.user?.developer===true?account:'';
  const onlineRun=inRoom();
  const completed=terminalRun(state)?state:null;
  if (fromResult&&completed) {
    const entry=summarizeRun(completed,onlineRun?'online':'offline',completed.phase,onlineRun?online.room.seat:null,
      {device:onlineRun?online.room.device:completed.device,
        accountNames:onlineRun?online.room.players.map(player=>player.accountName??player.name??player.user):[]});
    const saved=onlineRun?null:await recordOfflineRun(completed);
    if (request!==historyRequest||state!==completed) return;
    resultRecapOrigin={run:completed,room:online.room,activeHero,spectatedHero};
    currentRunRecap=retainRecordedReplay(entry,saved);
    selectedRun=currentRunRecap.mode+':'+currentRunRecap.id;
    if (onlineRun) leaveRoomView();
    screen='stats';
    panel=null;
    return render({focusHeading:true});
  }
  resultRecapOrigin=null;
  if (!keepSelection) {
    currentRunRecap=null;
    selectedRun=null;
    if (!focusAccount) historyTab=startTab;
  }
  const pendingSave=!account&&!onlineRun&&completed?recordOfflineRun(completed):null;
  if (onlineRun) leaveRoomView();
  screen='stats';
  panel=null;
  historyError='';
  historyTransferNotice='';
  importedRuns=[];
  localRuns=[];
  remoteRuns=[];
  historyLoading=true;
  const focusSelector=()=>focusStatsFilter(`${focusAccount} [data-history-account]`);
  render({focusHeading:!keepSelection&&!focusAccount});
  if (focusAccount) focusSelector();
  const getRemote=async()=>{
    const runs=[];
    const erased=[];
    if (!offlineDownload) {
      let offset=0;
      do {
        const page=await onlineRequest('history?'+new URLSearchParams({offset,...(account?{account}:{})}));
        runs.push(...page.runs);
        if (offset===0&&page.erased) erased.push(...page.erased);
        offset=page.next??null;
      } while (offset!==null&&request===historyRequest&&screen==='stats');
    }
    return {runs,erased};
  };
  await pendingSave;
  if (request!==historyRequest||screen!=='stats') return;
  if (!account) syncStoredHistory(offlineOwner);
  const [offline,remote,directory,imports]=await Promise.allSettled([
    account?[]:loadStoredRuns(offlineOwner),getRemote(),
    online.user?.developer===true?(focusAccount&&historyAccounts.length?{accounts:historyAccounts}:onlineRequest('history?accounts=1')):null,
    account?[]:loadImportedRuns(offlineOwner)
  ]);
  if (request!==historyRequest||screen!=='stats') return;
  if (offline.status==='fulfilled') localRuns=offline.value;
  if (imports.status==='fulfilled') importedRuns=imports.value;
  else historyTransferNotice='Imported runs could not be loaded.';
  if (remote.status==='fulfilled') {
    remoteRuns=remote.value.runs;
    eraseOfflineCopies(offlineOwner,remote.value.erased);
    if (currentRunRecap?.mode==='online'&&!remoteRuns.some(run=>run.id===currentRunRecap.id)) currentRunRecap=null;
  }
  else historyError=historyAccount?'This account’s history is unavailable.':'Online history is unavailable. Local records are still shown.';
  if (directory.status==='fulfilled') historyAccounts=directory.value?.accounts??[];
  else if (!historyError) historyError='The account list is unavailable.';
  historyLoading=false;
  const selectorFocused=focusAccount&&(document.activeElement?.hasAttribute('data-history-account')||
    document.activeElement?.dataset.act==='stats-filter-toggle');
  render();
  if (selectorFocused) focusSelector();
}

async function eraseSelectedHistoryRun() {
  const run=selectedHistoryRun(), selection=selectedRun, account=historyAccount, owner=offlineOwner;
  if (!run||run.imported||panel!=='erase-run'||online.user?.developer!==true||eraseRunPending) return;
  eraseRunPending=true;
  eraseRunError='';
  render();
  try {
    const result=await onlineRequest('history',{action:'erase',account:account||null,id:run.id,mode:run.mode});
    if (run.mode==='offline'&&result.own) eraseOfflineCopies(owner,[run.id]);
    if (screen!=='stats'||account!==historyAccount||owner!==offlineOwner) return;
    remoteRuns=remoteRuns.filter(entry=>entry.id!==run.id||entry.mode!==run.mode);
    if (currentRunRecap?.id===run.id&&currentRunRecap.mode===run.mode) currentRunRecap=null;
    if (selectedRun!==selection) return;
    const position=historyListPosition;
    panel=null;
    selectedRun=null;
    historyListPosition=null;
    render({focusHeading:true});
    if (position) window.scrollTo(0,position.scroll);
    document.querySelector('#announcement').textContent='Run erased.';
  } catch (problem) {
    if (screen==='stats'&&account===historyAccount&&selectedRun===selection) {
      const message=problem.message||'The run could not be erased.';
      if (panel==='erase-run') eraseRunError=message;
      else error=message;
    }
  } finally {
    eraseRunPending=false;
    if (screen==='stats'&&(panel==='erase-run'||error)) render();
  }
}

async function onlineReplay(run) {
  if (playtestHistoryView) {
    if (run.replayAvailable&&!run.replay) {
      const query=new URLSearchParams({run:run.id,mode:run.mode});
      const {run:record}=await playtestHistoryRequest(query);
      return restoreTidecallerRecap(restoreHistoricalAttackCredit(restoreHistoricalRedDraws(record)));
    }
    return run;
  }
  if (!run.imported&&run.replayAvailable&&!run.replay&&!offlineDownload) {
    const query=new URLSearchParams({run:run.id,mode:run.mode,...(historyAccount?{account:historyAccount}:{})});
    const record=(await onlineRequest('history?'+query)).run;
    return record?restoreTidecallerRecap(restoreHistoricalAttackCredit(restoreHistoricalRedDraws(record))):run;
  }
  return run;
}

function showRunReplay(run,replay=playback(run)) {
  runReplay={run,replay};
  replayStep=0;
  screen='replay';
  panel=null;
  render({focusHeading:true});
}

function moveReplay(step) {
  const bounded=Math.min(runReplay.replay.frames.length-1,Math.max(0,step));
  if (bounded===replayStep) return;
  replayStep=bounded;
  render();
  if (!root.contains(document.activeElement)) root.querySelector('[data-replay-step]')?.focus({preventScroll:true});
}

async function openRunReplay() {
  const id=selectedRun;
  const request=historyRequest;
  const run=historyRuns().find(item=>item.mode+':'+item.id===id);
  if (!run) return;
  try {
    const record=await onlineReplay(run);
    if (screen==='stats'&&selectedRun===id&&request===historyRequest) showRunReplay(record);
  } catch {
    if (request!==historyRequest) return;
    error='This replay is unavailable. Try opening it again.';
    render();
  }
}

async function exportStats() {
  if (historyLoading||historyTransfer) return;
  const request=historyRequest;
  const selected=selectedHistoryRun();
  const records=selected?[selected]:filterRuns(historyRuns(),statsFilter);
  if (!records.length) return;
  historyTransfer=true;
  historyTransferNotice='Preparing run export…';
  render();
  try {
    const runs=[];
    let missingReplays=0;
    for (let index=0;index<records.length;index+=6) {
      const batch=await Promise.all(records.slice(index,index+6).map(async run=>{
        const record=await onlineReplay(run).catch(()=>run);
        if (run.replayAvailable&&!record.replay) missingReplays++;
        const {imported,replayAvailable,...recap}=record;
        return recap;
      }));
      if (request!==historyRequest||screen!=='stats') return;
      runs.push(...batch);
    }
    const blob=new Blob([JSON.stringify({schema:1,exportedAt:new Date().toISOString(),runs})],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=selected?'Myria-run-'+selected.id.replace(':','-')+'.json':'Myria-runs.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    historyTransferNotice=`Exported ${runs.length} ${runs.length===1?'run':'runs'}.`+
      (missingReplays?` Replay unavailable for ${missingReplays}.`:'');
  } catch {
    if (request===historyRequest) historyTransferNotice='The runs could not be exported.';
  } finally {
    historyTransfer=false;
    if (screen==='stats') render();
  }
}

async function importHistoryFiles(files) {
  if (!files.length||historyAccount||historyLoading||historyTransfer) return;
  const owner=offlineOwner, request=historyRequest;
  const stillHere=()=>request===historyRequest&&screen==='stats'&&owner===offlineOwner;
  historyTransfer=true;
  historyTransferNotice='Importing runs…';
  render();
  try {
    const runs=[];
    let invalidFiles=0,invalidRuns=0,duplicates=0,ineligible=0;
    const seen=new Set(historyRuns().map(historyRecordKey));
    for (const file of files) {
      let parsed;
      try { parsed=readRunHistoryExport(await file.text()); }
      catch { invalidFiles++; continue; }
      invalidRuns+=parsed.invalid;
      for (const run of parsed.runs) {
        if (!keepRunHistory(run)) { ineligible++; continue; }
        const key=historyRecordKey(run);
        if (seen.has(key)) { duplicates++; continue; }
        seen.add(key);
        runs.push(run);
      }
    }
    if (!stillHere()) return;
    const added=runs.length?await storeImportedRuns(owner,runs):0;
    const imported=await loadImportedRuns(owner);
    if (!stillHere()) return;
    importedRuns=imported;
    if (added) historyTab='history';
    duplicates+=runs.length-added;
    historyTransferNotice=[
      `Imported ${added} ${added===1?'run':'runs'}.`,
      duplicates?`Skipped ${duplicates} ${duplicates===1?'duplicate':'duplicates'}.`:'',
      invalidFiles?`Unreadable files: ${invalidFiles}.`:'',
      invalidRuns?`Invalid runs: ${invalidRuns}.`:'',
      ineligible?`Abandoned before a combat win: ${ineligible}.`:''
    ].filter(Boolean).join(' ');
  } catch {
    if (stillHere()) historyTransferNotice='Run import could not finish. Existing runs will be skipped if you try again.';
  } finally {
    historyTransfer=false;
    if (screen==='stats') render();
  }
}

function abilityTypeCounts(deck,selectedType=undefined) {
  const counts=new Map();
  for (const entry of deck) {
    const type=describeCard(typeof entry==='string'?{id:entry}:entry)?.type??'Other';
    counts.set(type,(counts.get(type)??0)+1);
  }
  const types=[...new Set([...Object.keys(abilityTypeHelp),...counts.keys()])];
  const items=types.filter(type=>counts.has(type)).map(type=>{
    const css=`${type.toLowerCase()}-count`;
    const text=`${counts.get(type)} ${type}`;
    return selectedType===undefined?`<span class="${css}">${text}</span>`:
      button(text,'filter-reward-type',{value:type,css:`reward-type-count ${css}`,pressed:selectedType===type,controls:'rewards-ability-cards'});
  });
  return items.length?`<span class="in-play-breakdown">${items.join('')}</span>`:'';
}

function deckEnergyFaces(loadout,liveEnergy) {
  const basic=[],relicCards=[];
  loadout.energy.forEach((id,index)=>{
    (id==='basic'?basic:relicCards).push([energyArt(id),`r-${index}`]);
  });
  const heroic=loadout.heroic.map((item,index)=>{
    const source=liveEnergy?.find(energy=>energy.type==='heroic'&&energy.id===item.id) ?? item;
    return [energyArt(source.id,source.upgraded),`e-${index}`,energyArt(source.id,true)];
  });
  return [...basic,...heroic,...relicCards];
}

function deckSections(loadout,prefix,liveEnergy,task,choices) {
  const selectedType=prefix==='rewards'?rewardTypeFilters.get(displayedHero())??null:undefined;
  const abilityFaces = loadout.deck.map(entry=>{
    const {next,type}=describeCard(typeof entry==='string'?{id:entry}:entry);
    if (typeof entry==='string') return [abilityArt(entry),undefined,undefined,undefined,type];
    return [entryArt(entry),`c-${entry.key}`,abilityArt(next),abilityArt(cards[next]?.next),type];
  });
  const energyFaces=deckEnergyFaces(loadout,liveEnergy);
  return [['ability','Ability Deck',abilityFaces],['energy','Energy Deck',energyFaces]].map(([id,name,faces])=>
      `<section class="run-deck-group" aria-labelledby="${prefix}-${id}">
        <h4 id="${prefix}-${id}" tabindex="-1">${name} <span class="sub">${faces.length} cards</span>
          ${id==='ability'?abilityTypeCounts(loadout.deck,selectedType):''}</h4>
        <div class="run-deck-cards"${prefix==='rewards'&&id==='ability'?' id="rewards-ability-cards"':''}>${faces.map(([item,key,upgrade,following,type])=>{
          const rewardCard=prefix==='rewards'?key:undefined;
          const typeStyle=id==='ability'&&selectedType&&selectedType!==type?'reward-type-muted':'';
          if (!choices?.has(key)) return artButton(item,'card-face',{label:item.name,rewardCard,css:typeStyle});
          const result=task==='Improve'&&upgrade?'Upgrade to '+(key.startsWith('e-')?item.name+'+':upgrade.name):
            task==='Refine'?'Remove permanently':'Replace with the top Main Deck card';
          return `<div class="virtue-option" data-virtue-drag-note="${escape(result)}"${task==='Improve'&&following?` data-next-upgrade="${escape(gamePath(following.image))}"`:''}>${artButton(item,'resolve',{
            value:key,css:`virtue-choice ${typeStyle}`,label:`${task} ${item.name}. ${result}.`,rewardCard
          })}${task==='Improve'&&upgrade?artImage(upgrade,'virtue-upgrade-face'):''}</div>`;
        }).join('')}</div>
      </section>`).join('');
}

function deckGallery() {
  const hero = state.party[deckHero];
  const size=Math.max(hero.deck.length,hero.energy.length+hero.heroic.length);
  const markup=`<section class="run-deck">
    ${!inRoom()&&state.party.length>1 ? `<div class="deck-switch" aria-label="Party heroes">${state.party.map((member,i)=>
      button(heroes[member.id].name,'deck-hero',{value:i,pressed:deckHero===i})).join('')}</div>` : `<h3>${heroes[hero.id].name}</h3>`}
    ${deckSections(hero,'deck',state.combat?.heroes[deckHero].energy)}
  </section>`;
  return {size,markup};
}

function closePanel() {
  const action = panel;
  rebindingKey = null;
  panel = action==='abandon-run'||action==='patch-notes'&&patchNotesFromSettings||action==='mods'&&screen==='run'?'settings':null;
  if (action==='patch-notes') patchNotesFromSettings = false;
  render();
  if (action==='patch-notes') (panel?root.querySelector('#panel'):root).querySelector('[data-act="patch-notes"]')?.focus({preventScroll:true});
  if (action==='rulebook') root.querySelector('[data-act="rulebook"]')?.focus({preventScroll:true});
  if (action==='account') {
    const opener=online.user?'online-settings':accountMode==='register'?'online-register':'online-account';
    root.querySelector(`[data-act="${opener}"]`)?.focus({preventScroll:true});
  }
  if (action==='lobby-close') root.querySelector('[data-act="online-confirm-close"]')?.focus({preventScroll:true});
  if (action==='active-lobby-close') {
    activeLobbyToClose=null;
    root.querySelector('[data-act="menu-mode"][data-val="online"]')?.focus({preventScroll:true});
  }
  if (action==='abandon-run') root.querySelector('[data-act="abandon-run"]')?.focus();
  if (action==='mods') root.querySelector('[data-act="mods"]')?.focus({preventScroll:panel!=='settings'});
  if (action==='erase-run') root.querySelector('[data-act="erase-run"]')?.focus({preventScroll:true});
  if (action==='shared-deck') root.querySelector(`[data-act="shared-deck"][data-val="${sharedDeckOpener}"]`)?.focus({preventScroll:true});
  if (['map-view','deck','upgrades','settings','debug','log','reference'].includes(action)) {
    root.querySelector(`[data-act="${action}"]`)?.focus({preventScroll:true});
  }
}

function adventureLogBody() {
  const groups=adventureLogSections(state.log,visibleEvents(),state.logCardAt,state.logArtAt);
  return groups.length?groups.map(({title,rows},index)=>{
    const id='log-preview-'+index;
    const recent=rows.slice(0,3);
    return `<section class="adventure-log-section"><h3>
      ${recent.length?button(escape(title),'log-preview',{value:id,css:'quiet log-section-heading',describedBy:id}):escape(title)}
    </h3>
    ${recent.length?`<div id="${id}" class="log-section-preview" role="tooltip" popover="manual">
      ${recent.map(({text,art})=>`<div class="log-preview-event"><span>${escape(text)}</span>
        <div>${art.slice(0,3).map(item=>artImage(item)).join('')}</div></div>`).join('')}
    </div>`:''}
    ${rows.length?`<ul class="combat-log">${rows.map(({text,art})=>`<li>
      ${art.length?`<div class="log-entry-art">${art.map(item=>artButton(item,'card-face',{label:item.name,lazy:true})).join('')}</div>`:''}
      <span>${escape(text)}</span></li>`).join('')}</ul>`:''}</section>`;
  }).join(''):'<p class="sub">Adventure events will appear here.</p>';
}

function adventureLogDock() {
  return `<aside class="adventure-log-dock" aria-labelledby="log-dock-title">
    <header class="log-dock-head"><h2 id="log-dock-title">Adventure Log</h2>
      <div>
        ${button('Pop out','log-popout',{css:'quiet',label:'Open Adventure Log as popup'})}
        ${button('Hide','log-hide',{css:'quiet',label:'Hide pinned Adventure Log'})}
      </div>
    </header>
    <div class="log-dock-body" tabindex="0" aria-label="Adventure Log entries">${adventureLogBody()}</div>
  </aside>`;
}

function dialog(openPatchUpdates) {
  if (!panel) return '';
  let body = '';
  let title;
  let panelClass = '';
  let panelStyle = '';
  let panelActions = '';
  if (panel === 'active-lobby-close') {
    title='Close your active lobby?';
    panelClass='close-lobby-dialog';
    body=`<p>Closing this lobby abandons the current run for everyone.</p>
      <div class="dialog-actions">${button('Cancel','close',{css:'quiet'})}
      ${button('Close Lobby','online-close',{css:'primary'})}</div>`;
  } else if (panel === 'lobby-close') {
    title = 'Close this lobby?';
    panelClass = 'close-lobby-dialog';
    body = `<p>Everyone will return to the main menu. Your invite link will work again when you reopen the lobby.</p>
      ${button('Close Lobby','online-close',{css:'primary'})}`;
  } else if (panel === 'abandon-run') {
    title='Abandon Run?';
    const description=state.sandbox?'This ends your sandbox session.':
      inRoom()?'This ends the adventure for everyone and records it as Abandoned.':
        'This ends your saved adventure and records it as Abandoned.';
    body=`<p>${description}</p><div class="dialog-actions">${button('Cancel','close',{css:'quiet'})}
      ${button('Abandon Run','confirm-abandon-run',{css:'primary'})}</div>`;
  } else if (panel === 'erase-run') {
    const run=selectedHistoryRun();
    if (!run) return '';
    const name=historyAccounts.find(account=>account.id===historyAccount)?.name??(online.user?.displayName||online.user?.name);
    title='Erase this run?';
    body=`<p><strong>${escape(run.party.map(hero=>hero.name).join(', '))}</strong> · Seed ${escape(run.seed)}
      · ${escape(name)} · ${escape(new Date(run.finishedAt).toLocaleString())}</p>
      <p>${run.mode==='online'?'This permanently erases the shared recap and replay for every participant.':
        'This permanently erases the recap and any replay from the account history.'}</p>
      ${eraseRunError?`<p role="alert">${escape(eraseRunError)}</p>`:''}
      <div class="dialog-actions">${button('Cancel','close',{css:'quiet'})}
        ${button(eraseRunPending?'Erasing…':'Erase Run','confirm-erase-run',{css:'primary',disabled:eraseRunPending})}</div>`;
  } else if (panel === 'account') {
    title = online.user?'Account Settings':accountMode==='register'?'Create Account':'Legend of Myria Account';
    panelClass = 'account-dialog';
    body = online.user?`${online.user.linkedWebsite?'<p class="sub">Manage your account from the game website.</p>':accountSettingsMarkup(online.user)}
      <div class="account-signout">${button('Log Out','online-logout',{css:'quiet'})}</div>`:
      online.connection==='ready'?`${signInForm(true,accountMode)}
        ${accountMode==='login'?button('Create Account','online-register',{css:'quiet'}):button('Sign In','online-account',{css:'quiet'})}`:
      onlineConnection({...online,button,escape});
  } else if (panel === 'mods'&&canUseMods()) {
    const {mods,enabled,errors,name,busy,notice}=modLibrary;
    title='Mods';
    panelClass='mods-panel';
    body=`<div class="mods-folder"><div>
      <strong>Local Mods Folder</strong>
      <div class="sub">${name?escape(name):'Choose a folder to load your mods.'}</div>
      </div><div class="dialog-actions">
        ${button('Choose Folder','mods-choose',{disabled:busy})}
        ${button('Open Folder','mods-open',{css:'quiet',disabled:busy||!name})}
        ${name?button(toolbarIcon('reload'),'mods-reload',{
          css:'quiet mods-reload',label:'Reload Mods',nativeTitle:'Reload Mods',disabled:busy
        }):''}
      </div></div>
      <input type="file" webkitdirectory multiple data-mod-folder hidden>
      <input type="file" webkitdirectory multiple data-mod-browse hidden>
      ${notice?`<p role="status">${escape(notice)}</p>`:''}
      ${errors.length?`<ul class="mods-errors">${errors.map(message=>`<li>${escape(message)}</li>`).join('')}</ul>`:''}
      ${mods.length?`<ul class="mods-list" aria-label="Local mods">${mods.map(mod=>`<li>
        ${mod.icon?`<img src="${localMods.fileURL(mod.icon)}" width="56" height="56" alt="">`:'<span aria-hidden="true"></span>'}
        <strong>${escape(mod.name)}</strong>
        ${button(enabled.has(mod.id)?'Enabled':'Disabled','mods-toggle',{value:mod.id,pressed:enabled.has(mod.id),
          label:'Enable '+mod.name,disabled:busy,css:'quiet'})}
      </li>`).join('')}</ul>`:name&&!notice?'<p class="sub">No mods found in this folder.</p>':''}`;
  } else if (panel === 'rulebook') {
    title = '2027 Rulebook';
    panelClass = 'large-dialog rulebook-panel';
    body = `<iframe class="rulebook-frame" src="./rulebook?v=${encodeURIComponent(gameVersion)}" title="Legend of Myria 2027 Rulebook"></iframe>`;
  } else if (panel === 'reference') {
    title = 'Player Reference';
    panelClass = 'large-dialog reference-panel';
    body = playerReference({escape,gamePath,button,tokenRules,virtues,virtueFace,settings});
  } else if (panel === 'patch-notes') {
    title = 'Patch Notes';
    panelClass = 'large-dialog patch-notes-panel';
    body = groupPatchNotes().map(({end,range,recent,name,icon,highlights,patches})=>`<details class="patch-update" data-patch-update="${end}"
      ${(openPatchUpdates?.has(end)??recent)?'open':''}>
      <summary>
        <span class="patch-update-heading">
          <span class="patch-update-title">${toolbarIcon(icon)}<span class="patch-update-name">${escape(name)}</span></span>
          <span class="patch-update-range">${escape(range)}</span>
        </span>
        ${highlights.length?`<span class="patch-update-highlights">${highlights.map(([title,note])=>`<span><strong>${escape(title)}.</strong> ${escape(note)}</span>`).join('')}</span>`:''}
      </summary>
      <div class="patch-update-entries">
        ${patches.map(({version,tags,notes})=>`<section class="patch-entry">
          <h3>${escape(version)}</h3>
          <ul class="patch-tags" aria-label="Change categories">${tags.map(tag=>`<li>${escape(patchTags[tag])}</li>`).join('')}</ul>
          <ul class="patch-changes">${notes.map(note=>`<li>${escape(note)}</li>`).join('')}</ul>
        </section>`).join('')}
      </div>
    </details>`).join('');
  } else if (panel === 'multiplayer-diagnostics') {
    title='Multiplayer Diagnostics';
    body=`<dl class="recap-metrics" data-multiplayer-diagnostics>${multiplayerDiagnosticRows()}</dl>`;
  } else if (panel === 'settings') {
    title = screen==='run'&&state?`Settings · ${state.sandbox?'Sandbox':'Standard'}`:'Settings';
    const descriptionId=name=>`setting-description-${name}`;
    const settingCopy=(name,label,description)=>`<span><span id="setting-label-${name}">${label}</span><br>
      <small class="sub" id="${descriptionId(name)}">${description}</small></span>`;
    const settingAttributes=name=>`data-setting="${name}" aria-labelledby="setting-label-${name}" aria-describedby="${descriptionId(name)}"`;
    const checkbox=(name,label,description,hover=false)=>`<label class="setting${hover?' hover-setting':''}">
      ${settingCopy(name,label,description)}<input type="checkbox" ${settingAttributes(name)} ${(name==='autoReady'?autoReadyEnabled():settings[name])?'checked':''}></label>`;
    const keybinds=[
      ['proceedKey','Proceed'],
      ['pingKey','Ping'],
      ['undoKey','Undo'],
      ...(online.user?.creator?[['heroStatsKey','Hero Aspects']]:[]),
      ...(canUseMods()?[['toggleModsKey','Toggle All Mods']]:[]),
      ['zoomKey','Zoom'],
      ['cycleHeroKey','Cycle Heroes'],
      ['mapKey','Open Map'],
      ['referenceKey','Player Reference'],
      ['openSettingsKey','Settings'],
      ['logKey','Adventure Log'],
      ['decksKey','Decks'],
      ['activateCardKey','Activate Focused Card'],
      ['activateEnergyKey','Activate All Energy'],
    ];
    body = `${audioControls('settings-audio')}
      <label class="setting">${settingCopy('scale','Text size','Scales the game’s interface text.')}
        <select ${settingAttributes('scale')}><option value="100" ${settings.scale === 100 ? 'selected' : ''}>100%</option><option value="115" ${settings.scale === 115 ? 'selected' : ''}>115%</option><option value="130" ${settings.scale === 130 ? 'selected' : ''}>130%</option></select></label>
      ${checkbox('fastMode','Fast Mode','Faster animations and transitions.')}
      ${checkbox('autoActivateEnergy','Auto-Activate Energy','Energy with no effect at turn start.')}
      ${checkbox('autoReady','Auto Ready','Ends your turn when there’s nothing left to do.')}
      ${checkbox('reduceAnimations','Reduce Animations','Still title art, less motion.')}
      ${checkbox('enhanceImmersion','Enhance Immersion','More big')}
      <section class="settings-previews" aria-labelledby="preview-settings-heading">
        <h3 id="preview-settings-heading">Previews</h3>
        <label class="setting hover-setting">${settingCopy('hoverGrowth','Hover Growth','Sets card size on hover.')}
          <span class="setting-range">
            <input type="range" ${settingAttributes('hoverGrowth')} min="${hoverGrowthMin}" max="${hoverGrowthMax}" step="${hoverGrowthStep}" value="${settings.hoverGrowth}">
            <output>${settings.hoverGrowth}%</output>
          </span>
        </label>
        ${checkbox('previewHelp','Preview help boxes','Rules and keywords on hover.')}
        ${online.user?.creator?checkbox('heroStats','Hero Aspects','Show run totals above hero trays.'):''}
        ${checkbox('hoverPiles','Hover Piles','Opens combat piles when you hover over their buttons.',true)}
        ${desktopCards.matches?checkbox('resizeResourceRows','Resize In-Play and Energy on Hover','Give the hovered row more room.',true):''}
        ${checkbox('battlefieldHoverGrowth','Battlefield Hover Growth','Enlarges battlefield pieces on hover.',true)}
      </section>
      <section class="settings-keybinds" aria-labelledby="keybind-heading">
        <h3 id="keybind-heading">Keybinds</h3>
        ${keybinds.map(([name,label])=>`<div class="setting"><span>${escape(label)}</span>
          <div class="keybind-actions">${[name,name+'Alt'].map((slot,index)=>button(
            rebindingKey===slot?'Press a key…':settings[slot]?`<kbd>${escape(settings[slot])}</kbd>`:'Add',
            'rebind-key',{value:slot,label:`Change ${label} ${index?'alternate':'primary'} keybind`})).join('')}
            ${button('Reset','reset-key',{value:name,css:'quiet',label:`Reset ${label} keybinds`,
              disabled:[name,name+'Alt'].every(slot=>(settings[slot]??'')===defaultKey(slot)&&rebindingKey!==slot)})}</div>
        </div>`).join('')}
        ${rebindingKey?`<p class="sub" role="status">Press a key to assign it. ${rebindingKey.endsWith('Alt')?'Delete clears the alternate key. ':''}Esc cancels.</p>`:''}
      </section>${online.room?button('Multiplayer Diagnostics','online-diagnostics',{css:'quiet'}):''}
      ${screen==='run'&&state.seed!==undefined?`<p>${state.sandbox?'Sandbox seed':'Adventure seed'} · <strong>${escape(state.seed)}</strong></p>`:''}${versionButton()}
      ${screen==='run'&&!terminalRun(state)?`<footer class="settings-run-actions">
        <div class="dialog-actions">
          ${canUseMods()?button(toolbarIcon('mods'),'mods',{css:'menu-icon',label:'Mods',nativeTitle:'Mods'}):''}
          ${button('Abandon Run','abandon-run',{css:'abandon-run-action',disabled:!canLead(),describedBy:'abandon-run-description'})}
        </div>
        <p class="sub" id="abandon-run-description">Ends the current adventure.</p>
        ${canLead()?'':'<p class="sub">Only the host can abandon a shared run.</p>'}</footer>`:''}`;
  } else if (panel === 'debug') {
    title = 'Debug';
    panelClass = 'large-dialog debug-panel';
    body = debugPanel(state,debugView,escape,button,debugError,state.phase==='map'?availableNodes(state):[],
      inRoom()?online.room.previousPhaseAvailable:phaseHistory.length>0);
  } else if (panel === 'deck') {
    title = 'Party Decks';
    const gallery=deckGallery();
    panelClass = 'large-dialog deck-panel sized-card-gallery';
    panelStyle = gallerySize(gallery.size);
    body = gallery.markup;
  } else if (panel === 'upgrades') {
    title = 'Upgrades';
    panelClass = 'large-dialog setup-upgrades';
    body = setupUpgrades(setup[setupSeat]);
  } else if (panel === 'shared-deck') {
    const cards=sharedDeckCards(sharedDeck,sharedDeckZone);
    title = sharedDecks[sharedDeck].label;
    panelClass = 'large-dialog deck-panel sized-card-gallery shared-deck-panel'+(sharedDeck==='relic'?' relic-deck-panel':'');
    panelStyle = gallerySize(sharedDeck==='relic'?new Set(cards).size:cards.length);
    body = sharedDeckGallery(cards);
  } else if (panel === 'map-view') {
    title = `Minimap · ${escape(mapPosition())}`;
    panelClass = 'large-dialog map-panel';
    body = mapTable(true);
  } else if (panel === 'log') {
    title = 'Adventure Log';
    panelClass = 'large-dialog adventure-log';
    panelActions = desktopLog.matches&&screen==='run'?button('Pin to Right','log-pin',{css:'quiet'}):'';
    body = adventureLogBody();
  } else return '';
  const useSubmenuSurface=['patch-notes','settings','reference','deck','upgrades','shared-deck','map-view','log','debug','mods'].includes(panel);
  return `<dialog id="panel" class="${panelClass}${useSubmenuSurface?' submenu-surface':''}"${panelStyle} aria-labelledby="panel-title"><div class="dialog-head"><h2 id="panel-title">${title}</h2><div class="dialog-actions">
    ${panelActions}${panel==='settings'?button('×','close',{css:'quiet settings-close',label:'Close settings',nativeTitle:'Close settings'}):button('Close','close',{css:'quiet'})}</div></div>
    ${panelClass?`<div class="large-dialog-body">${body}</div>`:body}</dialog>`;
}

function stackCardPositions(force=false) {
  const positions=new Map();
  if (!force&&!root.querySelector('[data-stack-card-key]')&&!submittingCards.size&&!online.room?.stack?.queued.some(entry=>entry.cardKey!==undefined)) return positions;
  for (const art of root.querySelectorAll('[data-stack-card-key] img, [data-motion-slot^="hand:"] img')) {
    const row=art.closest('[data-stack-card-key],[data-motion-slot]');
    const stacked=row.hasAttribute('data-stack-card-key');
    const key=stacked?row.dataset.stackCardKey:row.dataset.motionSlot.split(':').at(-1);
    if (stacked||!positions.has(key)) positions.set(key,{art,stacked,box:art.getBoundingClientRect()});
  }
  return positions;
}
function animateStackTransfers(before) {
  for (const [key,end] of stackCardPositions(true)) {
    const start=before.get(key);
    if (!start||start.stacked===end.stacked||!start.box.width||!end.box.width) continue;
    const flight=start.art.cloneNode();
    flight.className='stack-card-flight';
    Object.assign(flight.style,{left:end.box.left+'px',top:end.box.top+'px',width:end.box.width+'px',height:end.box.height+'px'});
    document.body.append(flight);
    const appearing=animateMotion(flight,[
      {transform:`translate(${start.box.left-end.box.left}px,${start.box.top-end.box.top}px) scale(${start.box.width/end.box.width},${start.box.height/end.box.height})`},
      {transform:'none'}
    ],{duration:280,easing:'ease-out'});
    appearing.finished.then(()=>flight.remove(),()=>flight.remove());
  }
}

function positionErrorToast() {
  const toast=root.querySelector('.error-toast');
  if (toast) toast.style.top=Math.max(0,root.querySelector('.top')?.getBoundingClientRect().bottom??0)+6+'px';
}

function paintErrorToast() {
  const message=error||(toastPinned?toastMessage:'');
  if (message!==toastMessage) {
    clearTimeout(toastTimer);
    toastMessage=message;
    toastPinned=false;
    if (message) toastTimer=setTimeout(()=>{
      if (!toastPinned&&toastMessage===message) dismissErrorToast();
    },1000);
  }
  root.querySelector('.error-toast')?.remove();
  if (!message) return;
  const toast=document.createElement('div');
  toast.className='error-toast';
  toast.setAttribute('popover','manual');
  toast.innerHTML=`<div role="alert">${button(escape(message),'pin-error',{
    label:toastPinned?message:message+' · Click to keep open',pressed:toastPinned,css:'error-message'
  })}</div>${button('×','dismiss-error',{label:'Dismiss error',css:'error-dismiss'})}`;
  root.append(toast);
  positionErrorToast();
  toast.showPopover();
}

function dismissErrorToast() {
  clearTimeout(toastTimer);
  error=toastMessage='';
  toastPinned=false;
  root.querySelector('.error-toast')?.remove();
}

function showUndoNotice(name) {
  document.querySelector('#announcement').textContent=`${name} undid the last action.`;
  document.querySelector('.undo-toast')?.remove();
  const toast=document.createElement('div');
  toast.className='undo-toast';
  toast.setAttribute('popover','manual');
  toast.setAttribute('aria-hidden','true');
  toast.innerHTML=`<span>${escape(name)}</span>${toolbarIcon('undo')}`;
  const toolbarBottom=root.querySelector('.top')?.getBoundingClientRect().bottom??0;
  toast.style.setProperty('--toolbar-bottom',Math.max(0,toolbarBottom)+'px');
  document.body.append(toast);
  toast.showPopover();
  const fade=toast.animate([{opacity:1},{opacity:0}],{
    delay:2500,duration:settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches?0:300,
    fill:'forwards',easing:'ease-out'
  });
  fade.finished.then(()=>toast.remove(),()=>toast.remove());
}

function flipHeroicEnergy(image,previousArt) {
  const holder=image.parentElement;
  const previous=image.cloneNode(false);
  previous.src=previousArt;
  previous.classList.add('resource-flip-out');
  holder.append(previous);
  const duration=145;
  animateMotion(previous,[
    {transform:'perspective(700px) rotateY(0deg)',visibility:'visible'},
    {transform:'perspective(700px) rotateY(90deg)',visibility:'hidden'}
  ],{duration,easing:'ease-in',fill:'forwards'});
  const arrive=animateMotion(image,[
    {transform:'perspective(700px) rotateY(-90deg)'},
    {transform:'perspective(700px) rotateY(0deg)'}
  ],{duration,delay:duration,easing:'ease-out',fill:'backwards'});
  const card=holder.closest('.resource-card');
  card.classList.add('resource-flipping');
  const finish=()=>{
    previous.remove();
    card.classList.remove('resource-flipping');
  };
  arrive.finished.then(finish,finish);
}

function coverOutgoingPhase() {
  root.querySelector('dialog[open]')?.close();
  root.inert=true;
  const travel=playMapTravel(pendingMapTravel,{hold:true});
  const travelDelay=travel?.duration??0;
  const restDelay=pendingCampfireRest?playCampfireRest(root,gamePath('/assets/campfire'),pendingCampfireRest,travelDelay).duration:0;
  pendingMapTravel=pendingCampfireRest=null;
  const veil=document.createElement('div');
  veil.className='motion-phase-cover';
  veil.setAttribute('aria-hidden','true');
  document.body.append(veil);
  const fade=animateMotion(veil,[{opacity:0},{opacity:1}],
    {duration:pendingPhaseIntro?.resuming?1000:460,delay:Math.max(0,travelDelay+restDelay-180),fill:'both',easing:'ease-in-out'});
  const cover={veil,fade,travel,ready:false};
  phaseBlackout=cover;
  fade.finished.then(()=>{
    if (phaseBlackout!==cover) return;
    cover.ready=true;
    render({focusHeading:true});
  },()=>{});
}

function holdTurnDividers() {
  const battlefield=root.querySelector('main.battlefield');
  if (!battlefield) return;
  const layer=document.createElement('div');
  layer.className='combat-strip-hold';
  layer.setAttribute('aria-hidden','true');
  const addLine=(left,top,width,height,color)=>{
    if (!width||!height) return;
    const line=document.createElement('span');
    Object.assign(line.style,{position:'absolute',left:left+'px',top:top+'px',width:width+'px',
      height:height+'px',backgroundColor:color});
    layer.append(line);
  };
  for (const row of battlefield.querySelectorAll('.combat-resources:not([hidden])')) {
    const box=row.getBoundingClientRect();
    const style=getComputedStyle(row);
    for (const [side,width,height,color] of [
      ['left',parseFloat(style.borderLeftWidth),box.height,style.borderLeftColor],
      ['top',box.width,parseFloat(style.borderTopWidth),style.borderTopColor]
    ]) {
      if (style.getPropertyValue('border-'+side+'-style')==='solid' && color!=='rgba(0, 0, 0, 0)') {
        addLine(box.left,box.top,width,height,color);
      }
    }
  }
  for (const separator of battlefield.querySelectorAll('[data-combat-divider]')) {
    const {left,top,width,height}=separator.getBoundingClientRect();
    if (getComputedStyle(separator).visibility==='visible') {
      addLine(left,top,width,height,getComputedStyle(separator).backgroundColor);
    }
  }
  document.body.append(layer);
  turnDividerHold=layer;
}

function releaseTurnDividers() {
  turnDividerHold?.remove();
  turnDividerHold=null;
  root.querySelector('[data-turn-dividers-held]')?.removeAttribute('data-turn-dividers-held');
}

function holdCombatStrips(includeSeparators=false,includeOverflow=false,sharedClip=false) {
  const layer=document.createElement('div');
  layer.className='combat-strip-hold';
  layer.setAttribute('aria-hidden','true');
  const battlefield=root.querySelector('main.battlefield');
  if (battlefield) layer.dataset.rows=getComputedStyle(battlefield).gridTemplateRows;
  const frame=sharedClip?battlefield?.querySelector('.combat-cards-frame'):null;
  const frameBox=frame?.getBoundingClientRect();
  const clips=new Map();
  for (const image of root.querySelectorAll('.combat-cards-frame [data-motion-slot] .art-button img')) {
    const box=image.getBoundingClientRect();
    const scroller=image.closest('[data-combat-scroll]');
    const strip=scroller?.getBoundingClientRect();
    if (!box.width||!box.height||!strip) continue;
    if (!includeOverflow&&(box.right<=Math.max(0,strip.left)||box.left>=Math.min(innerWidth,strip.right)||
        box.bottom<=strip.top||box.top>=strip.bottom)) continue;
    const clip=frame??scroller;
    const clipBox=frameBox??strip;
    let group=clips.get(clip);
    if (!group) {
      group=document.createElement('div');
      group.className='combat-strip-copy';
      group.dataset.heldStrip=frame?'frame':scroller.dataset.combatScroll;
      Object.assign(group.style,{left:clipBox.left+'px',top:clipBox.top+'px',width:clipBox.width+'px',height:clipBox.height+'px'});
      layer.append(group);
      clips.set(clip,group);
    }
    const copy=image.cloneNode(false);
    const slot=image.closest('[data-motion-slot]');
    copy.dataset.heldSlot=slot.dataset.motionSlot;
    const style=getComputedStyle(image);
    const filter=style.filter==='none'?getComputedStyle(image.closest('.art-button')).filter:style.filter;
    copy.removeAttribute('class');
    Object.assign(copy.style,{left:box.left-clipBox.left+box.width/2+'px',top:box.top-clipBox.top+box.height/2+'px',
      width:image.offsetWidth+'px',height:image.offsetHeight+'px',rotate:style.rotate,
      opacity:style.opacity,borderRadius:style.borderRadius,boxShadow:style.boxShadow,filter,
      outline:style.outline,outlineOffset:style.outlineOffset,zIndex:getComputedStyle(slot).zIndex});
    group.append(copy);
  }
  if (includeSeparators) for (const divider of root.querySelectorAll('[data-combat-divider]')) {
    const box=divider.getBoundingClientRect();
    if (!box.height||!box.width) continue;
    const copy=divider.cloneNode(false);
    copy.dataset.heldDivider=divider.dataset.combatDivider;
    copy.removeAttribute('data-combat-divider');
    Object.assign(copy.style,{inset:`${box.top}px auto auto ${box.left}px`,height:box.height+'px'});
    layer.append(copy);
  }
  return layer.childElementCount?layer:null;
}

function startCampfireUse(healing,options) {
  closeMapPreview();
  root.inert=true;
  const modal=root.querySelector('dialog[open]');
  if (modal) modal.inert=true;
  const scene=playCampfireRest(root,gamePath('/assets/campfire'),healing,0,{
    ...options,
    renderDeck:options.onRest?(preview,tab)=>renderPartyPreview(preview,Number(tab.dataset.campfireHero),'',tab.dataset.partyInfo):undefined,
    positionDeck:positionPartyPreview,
    bindDeckHover:bindCardHover,
    clearDeckHover:clearCardHover,
    inspectCard:target=>{
      const card=hoveredClickTarget(target)??target.closest('#campfire-deck-preview .art-button');
      if (!card?.closest('#campfire-deck-preview')) return false;
      showCardPreview(card,card.querySelector('img').getAttribute('src'));
      return true;
    }
  });
  scene.phase=state.phase;
  activeCampfireUse=scene;
  const finish=()=>{
    if (activeCampfireUse!==scene) return;
    root.inert=Boolean(activePhaseIntro||phaseBlackout||menuNavigation||resultTransition||activeRewardMotion);
    const dialog=root.querySelector('dialog[open]');
    if (dialog) dialog.inert=false;
    root.querySelector('.map-campfire')?.focus({preventScroll:true});
    activeCampfireUse=null;
    advanceCompletedRewards();
  };
  scene.finished.then(finish,finish);
}

let sceneArtWait=null,combatArtFailures={identity:null,faces:new Map()};
function render(options = {}) {
  if (sceneArtWait) {
    if (screen==='run'&&state===sceneArtWait.state&&state?.phase===sceneArtWait.phase) {
      sceneArtWait.renderAgain=true;
      return;
    }
    sceneArtWait.controller.abort();sceneArtWait.title?.cancel();sceneArtWait=null;
  }
  if (openingMenu&&screen==='menu') return;
  closeCampfireReminderOverlay();
  showCampfireReminder=campfireReminder.shouldShow(state,campfireReminderOptions());
  syncModsAccount();
  const artIdentity=screen==='run'&&state?.phase==='combat'?JSON.stringify([state.startedAt,state.node?.id,modArtRevision]):null;
  if (combatArtFailures.identity!==artIdentity) combatArtFailures={identity:artIdentity,faces:new Map()};
  warmRunArt(screen==='run'?state:null);
  if (panel==='debug'&&!canDebugRun()) panel=null;
  if (activeCampfireUse&&(screen!=='run'||state.phase!==activeCampfireUse.phase)) {
    if (cardSpotlight.closest('.motion-campfire-rest')) dismissCardPreview({immediate:true});
    activeCampfireUse.cancel();
  }
  if (screen!=='run'||state?.phase!=='rewards'||!state.reward?.locked) rewardTypeFilters.clear();
  if (screen!=='run'||state?.phase!=='rewards'||state.reward?.locked) rewardsZoom=1;
  if (screen!=='run'||state?.phase!=='combat') mobileBattlefieldZoom=boardZoomScales[0];
  if (screen!=='run'||state?.phase!=='map'&&panel!=='map-view') mapZoom=1;
  spentReflow?.();
  const previousHover=cardHoverPreview&&{
    identity:cardHoverPreview.dataset.hoverIdentity,
    slot:cardHoverPreview.dataset.sourceSlot,
    virtueSlot:cardHoverPreview.dataset.virtueSlot,
    boardAnchor:cardHoverPreview.dataset.boardAnchor,
    box:cardHoverPreview.querySelector('.hover-card-art').getBoundingClientRect()
  };
  clearCardHover();
  if (root.querySelector('.rank-threat-detail:popover-open')) markThreatSources();
  closeMapPreview();
  clearCardForecast(enemyChoicePreview);
  showTrapPreview();
  if (resultTransition&&!options.revealResult) {
    if (screen==='run'&&(terminalRun(state)||state.phase==='rewards')) return;
    stopRunCombatMotion();
    resultTransition=null;
    root.inert=false;
  }
  const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (activeRewardMotion) {
    if (motion&&screen==='run') {
      activeRewardMotion.renderAgain=true;
      return;
    }
    activeRewardMotion.cancel();
    activeRewardMotion=null;
    root.inert=Boolean(menuNavigation||activePhaseIntro||resultTransition);
  }
  if (!motion||screen!=='run'||state.phase!=='map') document.querySelector('.map-creation')?.remove();
  if (menuNavigation?.leaving) return;
  if (menuNavigation&&(!motion||menuNavigation.screen!==screen)) finishMenuNavigation(menuNavigation);
  if (!menuNavigation&&motion&&renderedScreen&&(renderedScreen==='menu')!==(screen==='menu')) {
    beginMenuNavigation(options.ending);
    return;
  }
  if (activePhaseIntro&&(!motion||screen!=='run'||state.phase!==activePhaseIntro.phase||
      state.phase==='rewards'&&(!activePhaseIntro.resuming&&state.reward.locked||runAct(state)!==activePhaseIntro.act))) {
    activePhaseIntro=null;
    root.removeAttribute('data-phase-transition');
    root.inert=Boolean(menuNavigation);
    stopRunCombatMotion();
  }
  if (phaseBlackout&&(!motion||screen!=='run')) {
    phaseBlackout.fade.cancel();
    phaseBlackout.veil.remove();
    phaseBlackout.travel?.remove();
    phaseBlackout=null;
    root.inert=Boolean(menuNavigation);
  }
  if (phaseBlackout&&!phaseBlackout.ready) return;
  if (activeRouteRoll) {
    if (screen==='run') return;
    activeRouteRoll.remove();
    activeRouteRoll=null;
    root.inert=Boolean(menuNavigation);
  }
  if (pendingRouteRoll&&screen==='run') {
    const roll=pendingRouteRoll;
    pendingRouteRoll=null;
    root.inert=true;
    const animation=playRouteRoll(roll,{reduced:!motion});
    activeRouteRoll=animation;
    animation.finished.then(()=>{
      if (activeRouteRoll!==animation) return;
      animation.remove();
      activeRouteRoll=null;
      root.inert=Boolean(menuNavigation);
      render({focusHeading:true});
    });
    return;
  }
  if (motion&&screen==='run'&&pendingPhaseIntro&&!pendingPhaseIntro.instantBlack&&
      (!pendingPhaseIntro.resuming||!menuNavigation)&&renderedScreen&&!phaseBlackout) {
    coverOutgoingPhase();
    return;
  }
  if (screen!=='run'||settings.reduceAnimations) stopRunCombatMotion();
  const combatIntensity=motion&&settings.enhanceImmersion?3:1;
  closePartyPreview();
  if (activeDrag) endBoardDrag();
  keyboardReward=null;
  if (pendingBattleResult) {
    pendingBattleResult=false;
    const terminal=terminalRun(state);
    clearResolvedCombatChoices();
    root.inert=true;
    let deaths=[];
    if (pendingCombatMotion) {
      const {events,before}=pendingCombatMotion;
      pendingCombatMotion=null;
      // The outgoing board stays visible until the result. Apply normal end-turn feedback when the enemy turn starts.
      if (events.some(event=>event.mode==='turn-banner'&&event.art[0].team==='enemy')) {
        const endTurn=root.querySelector('[data-act="end"]');
        if (endTurn) endTurn.disabled=true;
      }
      deaths=events.filter(event=>event.mode==='death'&&event.from?.startsWith('target:enemy-'));
      playCombatMotion(events,before,captureCombatAnchors(events),gamePath,0,paintCombatTurn,undefined,undefined,stageBoardTokens,
        {heroCount:state.party.length,flipPiece,onThreatResolved:resolvePlayedThreat,combatEnding:true,combatWon:state.phase!=='defeat',bossEncounter:encounters[state.node.encounter].boss,
          finisherSeat:activeHero,hoverGrowth:settings.hoverGrowth,intensity:combatIntensity});
    }
    const reveal=()=>{
      if (resultTransition!==transition) return;
      render({revealResult:true,focusHeading:true});
    };
    const defeat=state.phase==='defeat';
    const transition=playCombatEnd(root,reveal,{deaths,final:terminal,defeat,onOutro:clearCombatResultOverlays,onReveal:resultArt.reveal});
    resultTransition=transition;
    transition.catch(()=>{}).finally(()=>{
      if (resultTransition!==transition) return;
      resultTransition=null;
      root.inert=Boolean(activePhaseIntro||menuNavigation||activeRewardMotion);
      root.querySelector('.result h1')?.focus({preventScroll:true});
    });
    return;
  }
  const outgoingVirtues=motion&&screen==='run'&&state.phase==='formation'?captureRewardView(root,'.rewards-resolution'):null;
  const previousStackCards=motion?stackCardPositions():null;
  const { focusHeading = false } = options;
  if (state && !Number.isFinite(state.elapsedMs)) {
    const now = Date.now();
    state.elapsedMs = Number.isFinite(state.startedAt) ? Math.max(0,(state.finishedAt??now)-state.startedAt) : 0;
    if (['victory','defeat'].includes(state.phase)) state.finishedAt ??= now;
    persist();
  }
  const scrolled = window.scrollY;
  const previousRewardBoard=motion&&screen==='run'&&state.phase==='rewards'&&!state.reward?.locked
    ?root.querySelector('[data-reward-draft]'):null;
  const previousMenu=root.querySelector('.main-menu');
  const menuScroll=previousMenu?.classList.contains('menu-open')===Boolean(menuSection)?previousMenu?.scrollTop??0:0;
  const setupScroll = root.querySelector('main.setup')?.scrollTop ?? 0;
  const setupSectionScroll = new Map([...root.querySelectorAll('[data-setup-section]')].map(section=>
    [section.dataset.setupSection,section.scrollTop]));
  const oldDialogBody = root.querySelector('.large-dialog-body');
  const previousPatchNotes=oldDialogBody?.closest('.patch-notes-panel');
  const openPatchUpdates=previousPatchNotes?new Set([...previousPatchNotes.querySelectorAll('[data-patch-update][open]')]
    .map(update=>Number(update.dataset.patchUpdate))):null;
  const previousNavStep=root.querySelector('.run-nav')?.dataset.runStep;
  logDockScroll = root.querySelector('.log-dock-body')?.scrollTop ?? logDockScroll;
  const dialogScroll = oldDialogBody?.scrollTop ?? 0;
  const stripScroll = [...root.querySelectorAll('[data-combat-scroll]')].map(strip=>[strip.dataset.combatScroll,strip.scrollLeft]);
  const animateResources = screen==='run'&&state.phase==='combat'&&!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!animateResources&&redStripHold) {
    redStripHold.remove();
    redStripHold=null;
    redStripAnimation?.cancel();
    redStripAnimation=null;
  }
  if (autoEnergyPresentation&&(!motion||screen!=='run'||state.phase!=='combat'||
      state.node.id!==autoEnergyPresentation.node||state.combat.round!==autoEnergyPresentation.round)) {
    clearTimeout(autoEnergyPresentation.timer);
    autoEnergyPresentation=null;
  }
  const pendingEvents=pendingCombatMotion?.events??[];
  const autoStart=animateResources?pendingEvents.findIndex(event=>event.mode==='auto-energy'):-1;
  let stagedAutoEnergy;
  if (autoStart>0&&!autoEnergyPresentation) {
    const events=pendingEvents.slice(autoStart);
    const readyKeys=new Map(events.filter(event=>event.mode==='auto-energy').map(({art:[cue]})=>[cue.seat,new Set(cue.keys)]));
    const meters=new Map();
    for (const {mode,to,art} of events) {
      if (mode==='energy-gain'&&!meters.has(to)) meters.set(to,art[0].before);
    }
    // Lay out the ready cards for RED. Measure the spent layout only once activation begins.
    stagedAutoEnergy=autoEnergyPresentation={events,readyKeys,meters,node:state.node.id,round:state.combat.round};
  }
  const stackingAbility=pendingEvents.some(event=>event.mode==='ability-stack');
  const turningOver=pendingEvents.some(event=>event.mode==='turn-banner');
  if (!animateResources) releaseTurnDividers();
  else if (!turnDividerHold&&pendingEvents.some(event=>event.mode==='turn-banner'&&event.art[0]?.team==='enemy')) holdTurnDividers();
  const previousResources=desktopCards.matches&&!turningOver?resourceLayout(root.querySelector('.battlefield .hand-area')):null;
  const handPrefix=`hand:${displayedHero()}:`;
  const drawingHand=pendingEvents.some(({mode,to})=>mode==='deal'&&to?.startsWith(handPrefix));
  const heldStrips=animateResources&&!redStripHold&&turningOver?holdCombatStrips(!turnDividerHold):null;
  const layoutLayer=animateResources&&!inRoom()&&!turningOver&&!redStripHold&&!combatLayoutHold&&
    (drawingHand||pendingEvents.some(({mode,from,art})=>art.length&&from?.split(':')[1]===String(displayedHero())&&
      ['energy-gain','energy-activate','ability-stack','cleanup-hand','cleanup-played','hand-to-pile'].includes(mode)))?holdCombatStrips(true):null;
  if (drawingHand&&layoutLayer) {
    const visible=new Set(state.combat.heroes[displayedHero()].hand.map(({key})=>handPrefix+key));
    for (const {mode,from,art} of pendingEvents) {
      if (mode==='cleanup-hand'||mode==='hand-to-pile') {
        for (const {key} of art) visible.add(`${from}:${key}`);
      }
    }
    for (const copy of layoutLayer.querySelectorAll(`[data-held-slot^="${handPrefix}"]`)) {
      if (!visible.has(copy.dataset.heldSlot)) copy.remove();
    }
  }
  const oldLayout=layoutLayer||heldStrips&&drawingHand?new Map([...root.querySelectorAll(combatLayoutSelector)].map(node=>
    [spentLayoutKey(node),node.getBoundingClientRect()])):null;
  // A play can remove a card without a resource animation. Capture live positions
  // again on interrupted slides so rapid plays continue from the displayed frame.
  const priorHand=animateResources&&desktopCards.matches&&!turningOver&&!redStripHold
    ? new Map([...root.querySelectorAll(handLayoutSelector)].map(node=>
      [spentLayoutKey(node),oldLayout?.get(spentLayoutKey(node))??node.getBoundingClientRect()])) : null;
  const oldHandWidth=oldLayout&&root.querySelector('[data-combat-scroll="hand"]')?.getBoundingClientRect().width;
  let redDelay=0, resourceSlide=Infinity, resourceSlideDuration=0, playedArrival=Infinity, handArrival=0, handDraw=Infinity;
  let lastAutoActivation=0;
  const rowSlides=new Map(combatLayoutHold?.rowSlides);
  const previousPoses=new Map();
  if (animateResources) for (const card of root.querySelectorAll('[data-resource-card]')) {
    const image = card.querySelector('img');
    const pose = getComputedStyle(image);
    const box=image.getBoundingClientRect();
    previousPoses.set(card.dataset.resourceCard,{
      angle:parseFloat(pose.rotate)||0,
      width:image.offsetWidth*(parseFloat(pose.scale)||1),
      stackLayer:getComputedStyle(card.closest('.resource-stack')).zIndex,
      heroicFace:card.dataset.heroicFace,
      art:image.getAttribute('src'), x:box.x+box.width/2,y:box.y+box.height/2
    });
  }
  const previousRewardDecks=root.querySelector('.reward-deck-list');
  const rewardDeckScroll=previousRewardDecks?.scrollTop??0;
  const draftScroll=[...root.querySelectorAll('.reward-draft-layout,.reward-draft')].map(board=>[board.scrollLeft,board.scrollTop]);
  const addPanel=motion&&previousRewardDecks?.querySelector('.reward-add-panel:not([data-closing])');
  const previousAdd=addPanel&&{node:addPanel,box:addPanel.getBoundingClientRect(),viewport:previousRewardDecks.getBoundingClientRect()};
  const mapScroll = new Map([...root.querySelectorAll('[data-map-scroll]')].map(map=>[map.dataset.mapScroll,[map.scrollTop,map.scrollLeft]]));
  root.toggleAttribute('data-online-combat',inRoom()&&screen==='run'&&state?.phase==='combat');
  root.classList.toggle('adventure-viewport', ['menu','players','setup'].includes(screen) || screen==='run'&&['rewards','formation','map','victory','defeat'].includes(state.phase));
  root.classList.toggle('combat-viewport', screen==='run'&&state.phase==='combat');
  const previousTable=root.querySelector('[data-tabletop]');
  const previousScroll=previousTable?.scrollLeft??0;
  const focusedDebugField = document.activeElement?.dataset.debugField;
  const focusedDebugToken = document.activeElement?.hasAttribute('data-debug-token');
  const focused = document.activeElement?.closest('[data-act]');
  const lastAct = focused?.dataset.act;
  const lastVal = focused?.dataset.val;
  const lastResource = focused?.closest('[data-resource-card]')?.dataset.resourceCard;
  document.documentElement.style.fontSize = settings.scale + '%';
  document.documentElement.classList.toggle('no-motion', settings.reduceAnimations);
  document.documentElement.classList.toggle('slow-mode', !settings.fastMode);
  setSlowMotion(!settings.fastMode);
  const heroId=screen==='run'?state.party[displayedHero()]?.id:screen==='setup'?setup[setupSeat]?.id:null;
  if (heroId) {
    root.dataset.heroTheme=heroId;
    root.style.setProperty('--hero-color',heroColors[heroId]);
  } else {
    root.removeAttribute('data-hero-theme');
    root.style.removeProperty('--hero-color');
  }
  syncHeroBackdrop();
  root.classList.toggle('title-backdrop',screen==='menu');
  syncMenuBackdrop();
  const statsRuns=screen==='stats'?historyRuns():null;
  const selectedRecap=statsRuns?.find(run=>run.mode+':'+run.id===selectedRun);
  const showTop=!['menu','stats','glossary'].includes(screen)&&!(screen==='run'&&terminalRun(state));
  nextCombatChoice='';
  const body = screen === 'menu' ? menu() : screen==='glossary'?glossaryView(glossaryTab,glossaryQuery,glossaryOptions()):screen==='stats'?statsScreen(statsRuns,selectedRecap):screen==='replay'?
    replayView(runReplay.run,runReplay.replay,replayStep,{button,escape,portrait:heroPortrait,preview:(art,css)=>artButton(art,'card-face',{css,lazy:true})}):
    screen==='online' ? lobbyMarkup({...online,privateHost:Boolean(document.querySelector('meta[name="lom-pc-history"]')),button,escape,heroes,continueRoom:room=>onlineContinue(room,false,true)}) : screen==='players' ? playerCountScreen() : screen === 'setup' ? setupScreen()
    : state.phase === 'rewards' ? rewardScreen() : state.phase === 'map' ? routeScreen() : state.phase === 'formation' ? formationScreen()
    : state.phase === 'combat' ? battlefield() : resultScreen();
  const prompt=localEndChoice?.prompt??state?.combat?.prompt;
  const selection=screen==='run'&&state.phase==='combat'&&
    (prompt?JSON.stringify([prompt.context,prompt.label,prompt.choices]):pendingXPlay?`x:${pendingXPlay.key}`:
      selectedCard!==null?`target:${selectedCard}`:null);
  if (renderedCombatChoice&&renderedCombatChoice!==selection) hoverResumePoint=mousePoint;
  const previousChoice=renderedCombatChoice;
  renderedCombatChoice=selection;
  if (!combatChoiceLayer.isConnected) root.append(combatChoiceLayer);
  const choiceScroll=combatChoiceLayer.querySelector('.choice-cards')?.scrollLeft;
  if (currentCombatChoice!==nextCombatChoice) {
    combatChoiceLayer.innerHTML=nextCombatChoice;
    currentCombatChoice=nextCombatChoice;
    const choices=combatChoiceLayer.querySelector('.choice-cards');
    if (choices&&previousChoice===selection&&choiceScroll!==undefined) choices.scrollLeft=choiceScroll;
  }
  const trayCaptions=motion?new Map([...root.querySelectorAll('.hero-tray-caption')].map(label=>
    [label.closest('.board-hero').dataset.eventAnchor,getComputedStyle(label).opacity])):null;
  for (const child of [...root.childNodes]) if (child!==combatChoiceLayer) child.remove();
  root.insertAdjacentHTML('afterbegin',`${showTop?top():''}
    ${screen==='stats'||screen==='glossary'?`<div class="title-toolbar page-tools">${titleAccountTools()}</div>`:''}
    ${saveIssue?'<div class="notice" role="alert">Latest adventure progress could not be saved. Keep this tab open to continue from here.</div>':''}
    ${recapSaveIssue&&recapSaveIssue.owner===offlineOwner?'<div class="notice" role="alert">Browser storage could not save the run recap.</div>':''}
    ${settingsSaveIssue?'<div class="notice" role="alert">Browser storage could not save your settings.</div>':''}
    ${showingLogDock()?`<div class="run-dock-layout">${body}${adventureLogDock()}</div>`:body}
    ${screen==='run'?'<div data-event-popup></div>':''}${dialog(openPatchUpdates)}
    ${screen==='run'?'<section id="party-preview" class="submenu-surface" popover="manual" aria-labelledby="party-preview-title"></section>':''}`);
  let entryArtFallbacks=combatArtFailures.faces;
  for (const image of root.querySelectorAll('main.battlefield img:not([data-enemy-art-variant])')) {
    const failed=entryArtFallbacks.get(new URL(image.getAttribute('src'),document.baseURI).href);
    if (failed) artFallback(image,failed.label);
  }
  const entryArtPath=path=>entryArtFallbacks.get(new URL(gamePath(path),document.baseURI).href)?.src??gamePath(path);
  let loadingTitle;
  const finishRender=()=>{
  if (trayCaptions?.size) for (const label of root.querySelectorAll('.hero-tray-caption')) {
    const previous=trayCaptions.get(label.closest('.board-hero').dataset.eventAnchor);
    const opacity=getComputedStyle(label).opacity;
    if (previous!==undefined&&previous!==opacity) label.animate([{opacity:previous},{opacity}],{duration:150,easing:'ease'});
  }
  recapJump=null;
  scheduleRecapNavigation();
  if (renderedScreen&&screen!==renderedScreen) sound('transition');
  const resultRecapPhase=resultRecapOrigin&&selectedRun===currentRunRecap?.mode+':'+currentRunRecap?.id
    ?resultRecapOrigin.run.phase:undefined;
  const result=screen==='run'&&terminalRun(state)?root.querySelector('main.result'):null;
  resultArt.sync(result,result&&JSON.stringify([state.startedAt,state.phase]),motion,Boolean(options.revealResult));
  selectMusic(trackFor(screen,state?.phase,state&&adventureActNumber(state),resultRecapPhase));
  renderedScreen=screen;
  root.querySelectorAll('.reward-draft-layout,.reward-draft').forEach((board,index)=>{
    const [left,top]=draftScroll[index]??[Math.max(0,(board.scrollWidth-board.clientWidth)/2),0];
    board.scrollTo(left,top);
  });
  if (previousRewardBoard) animateRewardPicks(previousRewardBoard);
  const mainMenu=root.querySelector('.main-menu');
  if (mainMenu) mainMenu.scrollTop=menuScroll;
  const dockBody=root.querySelector('.log-dock-body');
  if (dockBody) dockBody.scrollTop=logDockScroll;
  root.toggleAttribute('data-spectating',spectating());
  if (spectating()) {
    for (const control of root.querySelectorAll('main button:not(.in-play-preview-trigger,.battlefield-zoom,.rewards-zoom,.map-zoom,.reward-type-count), main select, main input')) control.disabled=true;
  }
  const popupLayer = root.querySelector('[data-event-popup]');
  const clock=root.querySelector('.run-clock');
  clock?.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch') clock.open=true;});
  clock?.addEventListener('pointerleave',event=>{
    if(event.pointerType!=='touch'&&!clock.matches(':focus-within')) clock.open=false;
  });
  clock?.addEventListener('focusout',event=>{
    if(!clock.contains(event.relatedTarget)&&!clock.matches(':hover')) clock.open=false;
  });
  syncRunClock();
  if (popupLayer && !panel) popupLayer.innerHTML = popupMarkup();
  paintPing();
  if (!hoverAvailable()) setSharedHover(null,null);
  const table=root.querySelector('[data-tabletop]');
  if(table) {
    if(table.dataset.tabletop===previousTable?.dataset.tabletop)table.scrollLeft=previousScroll;
    else if(table.scrollWidth>table.clientWidth) table.scrollLeft=(table.scrollWidth-table.clientWidth)*.42;
  }
  const rewardDecks = root.querySelector('.reward-deck-list');
  const addSelection=pendingRewardMotion?.plan.type==='add'?pendingRewardMotion.plan.cards[0]?.from:null;
  if (motion||rewardDecks?.querySelector('.reward-add-panel')) animateAddPanel(rewardDecks,previousAdd,addSelection,Boolean(pendingRewardMotion));
  if (rewardDecks) rewardDecks.scrollTop = rewardDeckScroll;
  for (const section of root.querySelectorAll('[data-setup-section]')) {
    section.scrollTop=setupSectionScroll.get(section.dataset.setupSection)??0;
  }
  fitCombatResources(previousResources);
  for (const [key,scroll] of stripScroll) {
    const strip = root.querySelector(`[data-combat-scroll="${key}"]`);
    if (strip) strip.scrollLeft = scroll;
  }
  for (const map of root.querySelectorAll('[data-map-scroll]')) {
    const position = mapScroll.get(map.dataset.mapScroll);
    map.scrollTop = position?.[0] ?? map.firstElementChild.offsetHeight*Number(map.dataset.mapFocus)-map.clientHeight/2;
    map.scrollLeft = position?.[1] ?? (map.dataset.mapFocusX
      ?map.firstElementChild.offsetWidth*Number(map.dataset.mapFocusX)-map.clientWidth/2
      :(map.scrollWidth-map.clientWidth)/2);
  }
  let transitionDelay=0;
  const travelDelay=playMapTravel(pendingMapTravel)?.duration??0;
  pendingMapTravel=null;
  const introDelay=travelDelay+(pendingCampfireRest?playCampfireRest(root,gamePath('/assets/campfire'),pendingCampfireRest,travelDelay).duration:0);
  pendingCampfireRest=null;
  const phaseIntro=pendingPhaseIntro;
  pendingPhaseIntro=null;
  const startPhaseIntro=(intro,delay)=>{
    activePhaseIntro=intro;
    if (!intro.resuming) root.dataset.phaseTransition=intro.phase;
    root.inert=true;
    const timing=(loadingTitle??playPhaseTransition({...intro,delay,
      instantBlack:Boolean(intro.instantBlack||phaseBlackout||intro.resuming&&menuNavigation)})).reveal();
    if (intro.resuming&&menuNavigation?.veil) {
      menuNavigation.veil.remove();
      menuNavigation.veil=null;
    }
    if (!intro.resuming&&intro.phase==='map'&&pendingMapReveal?.creating) {
      // During the fade, reveal the staged creation scene. Start its card animation once the fade ends.
      playMapReveal(root.querySelector('main .map-mat'),true,timing.duration);
      pendingMapReveal=null;
    }
    timing.finished.then(()=>{
      if (activePhaseIntro!==intro) return;
      activePhaseIntro=null;
      root.removeAttribute('data-phase-transition');
      root.inert=Boolean(menuNavigation||activeRewardMotion);
      root.querySelector('.run-nav h1')?.focus({preventScroll:true});
      if (intro.resuming) {
        advanceCompletedRewards();
        scheduleAutoReady();
        return;
      }
      if (intro.phase==='map'&&pendingMapReveal) {
        playMapReveal(root.querySelector('main .map-mat'),pendingMapReveal.creating);
        pendingMapReveal=null;
      }
      if (intro.phase==='rewards') {
        const board=root.querySelector('.reward-draft');
        if (board) {
          pendingRewardDeal=false;
          playRewardsArrival(board,0);
        }
        animateMotion(root.querySelector('.run-act strong'),[{translate:'0 100%',opacity:0},{translate:'0 0',opacity:1}],
          {duration:280,easing:'ease-out'});
      }
    });
    return timing;
  };
  const entryIntro=motion&&(phaseIntro?.phase==='combat'||phaseIntro?.resuming)?startPhaseIntro(phaseIntro,introDelay):null;
  const battleDelay=entryIntro?.duration??introDelay;
  const combatIntro=pendingBattleIntro&&motion?planCombatIntro(root,Math.max(introDelay,battleDelay-250),combatIntensity):null;
  const revealAt=phaseIntro?.resuming?entryIntro?.revealAt??0:0;
  if (pendingCombatMotion) {
    const {events,before,previousPiles,autoEnergy}=pendingCombatMotion;
    const beats=stagedAutoEnergy?events.slice(0,autoStart):events;
    pendingCombatMotion=null;
    if (previousHover?.boardAnchor) restoreCardHover(previousHover);
    const playbackDelay=phaseIntro?.resuming?Math.max(battleDelay,revealAt+(menuNavigation?720:0)):
      pendingBattleIntro?battleDelay+520:0;
    transitionDelay=playCombatMotion(beats,before,captureCombatAnchors(beats),entryArtPath,Math.max(playbackDelay,combatIntro?.readyAt??0),paintCombatTurn,
      delay=>{redDelay=delay;},
      (slot,at)=>{ if (slot.startsWith(`energy:${displayedHero()}:`)) lastAutoActivation=Math.max(lastAutoActivation,at); },
      stageBoardTokens,
      {heroCount:state.party.length,interactive:inRoom(),turnSequence:autoEnergy||autoStart===0,heldStrips:heldStrips??redStripHold??layoutLayer??combatLayoutHold?.layer,
        onResourceSlide:(at,duration,from)=>{
          const [zone,seat]=from.split(':');
          if (desktopCards.matches && Number(seat)===displayedHero()) {
            const start=performance.now()+motionTime(at);
            if (start>(rowSlides.get(zone)?.at??0)) rowSlides.set(zone,{at:start,duration});
          }
          if (at>=resourceSlide) return;
          resourceSlide=at;
          resourceSlideDuration=duration;
        },
        onPlayArrival:(slot,at)=>{
          if (slot.startsWith(`played:${displayedHero()}:`)) playedArrival=Math.min(playedArrival,at);
        },
        onHandArrival:at=>{handArrival=Math.max(handArrival,at);},
        onHandDraw:(slot,at)=>{ if (slot.startsWith(handPrefix)) handDraw=Math.min(handDraw,at); },
        onPileTransfer:(pile,delta,delay,card,sourcePile)=>stagePileTransfer(pile,delta,delay,card,previousPiles?.get(pile),sourcePile),
        onIntentionArrival:refreshThreatBadges,onThreatResolved:resolvePlayedThreat,onTrapTrigger:refreshTrapMarkers,flipPiece,
        onTransientHandDone:()=>{ if (root.querySelector('[data-transient-hand]')) render(); },
        bossEncounter:encounters[state.node.encounter].boss,hoverGrowth:settings.hoverGrowth,intensity:combatIntensity});
    if (stagedAutoEnergy) stagedAutoEnergy.timer=setTimeout(()=>{
      if (autoEnergyPresentation!==stagedAutoEnergy) return;
      const {events}=stagedAutoEnergy;
      autoEnergyPresentation=null;
      pendingCombatMotion={events,before:captureCombatAnchors(events),autoEnergy:true};
      render();
    },combatPlaybackRemaining()+motionTime(140));
  } else {
    syncIntentionPresentation();
    syncSummonPresentation();
    syncBoardMovement();
    syncFlipPresentation();
  }
  const inCombat=screen==='run'&&state.phase==='combat';
  const playingAbilities=inCombat?[...resolvingCards(state.combat)]:[];
  if (inCombat&&!inRoom()) for (const {command,item,queuedFrom} of queuedLocalPlays()) {
    playingAbilities.push({...item,hero:command.hero,key:command.key,queued:true,queuedFrom});
  }
  const promptContext=inCombat&&(localEndChoice?.context??state.combat.contexts[state.combat.prompt?.context]);
  if (promptContext&&
      !playingAbilities.some(card=>card.copy&&card.hero===promptContext.hero)) {
    const preview=localEndChoice||state.combat.planId;
    const key='planned-'+(localEndChoice?'ready':state.combat.prompt?.context);
    const entry=promptContext.entry;
    if (preview&&entry&&state.combat.heroes[promptContext.hero].hand.some(card=>card.key===entry.key)) {
      playingAbilities.push({...abilityArt(entry.id),hero:promptContext.hero,id:entry.id,key:entry.key,active:true,
        origin:`hand:${promptContext.hero}:${entry.key}`});
    } else if (!promptContext.stagedPlay) {
      const copy=promptContext.stagedTrigger??effectChoiceCard(state.combat,promptContext,key);
      if (copy&&!playingAbilities.some(card=>card.key===copy.key)) playingAbilities.push({...copy,active:true});
    }
  }
  syncPlayedAbilityMotion(playingAbilities.map(card=>({...card,anchor:`hero:${card.hero}`})),gamePath,motion);
  if ((heldStrips||redStripHold&&(turningOver||redDelay))&&(redDelay||transitionDelay)) {
    const hold=redStripHold=heldStrips??redStripHold;
    if (heldStrips) document.body.append(hold);
    const duration=redDelay||transitionDelay;
    redStripAnimation?.cancel();
    const animation=redStripAnimation=animateMotion(hold,[{opacity:1},{opacity:1}],{duration,fill:'both'});
    const release=()=>{
      if (redStripAnimation!==animation) return;
      redStripAnimation=null;
      hold.remove();
      redStripHold=null;
      root.querySelector('.combat-strip-hidden')?.classList.remove('combat-strip-hidden');
      root.querySelector('main.battlefield')?.style.removeProperty('grid-template-rows');
    };
    animation.finished.then(release,release);
    // Resource faces already interpolate their rotation, position and size below.
    if (oldLayout) animateCombatLayout(oldLayout,{duration:220,delay:duration,includeResources:false,handWidth:oldHandWidth});
  }
  if (turnDividerHold) root.querySelector('main.battlefield')?.setAttribute('data-turn-dividers-held','');
  if (redStripHold) root.querySelector('.combat-cards-frame')?.classList.add('combat-strip-hidden');
  const revealHand=Number.isFinite(handDraw)?handDraw:handArrival;
  const revealResources=Math.max(lastAutoActivation,Number.isFinite(resourceSlide)?resourceSlide:0);
  const releaseForDrawOrSlide=stackingAbility&&revealHand&&revealResources?
    Math.min(revealResources,revealHand):Math.max(revealResources,revealHand,handArrival);
  const releaseLayoutAt=Number.isFinite(playedArrival)?Math.min(releaseForDrawOrSlide||Infinity,playedArrival):releaseForDrawOrSlide;
  if (layoutLayer&&releaseLayoutAt) {
    const duration=releaseLayoutAt===revealResources&&resourceSlideDuration?resourceSlideDuration:Number.isFinite(handDraw)?220:260;
    const hold={layer:layoutLayer,animation:null,oldLayout,handWidth:oldHandWidth,duration,releaseAt:performance.now()+motionTime(releaseLayoutAt)};
    combatLayoutHold=hold;
    document.body.append(layoutLayer);
    hold.animation=animateMotion(layoutLayer,[{opacity:1},{opacity:1}],{duration:releaseLayoutAt,fill:'both'});
    const reveal=()=>{
      layoutLayer.remove();
      if (combatLayoutHold!==hold) return;
      combatLayoutHold=null;
      root.querySelector('.hand-play-through')?.classList.remove('combat-layout-hidden','hand-play-through');
    };
    hold.animation.finished.then(reveal,reveal);
  } else layoutLayer?.remove();
  const now=performance.now();
  const sameHand=priorHand?.size && priorHand.keys().next().value.startsWith(handPrefix);
  if (sameHand && priorHand.size>root.querySelectorAll(handLayoutSelector).length)
    handSlideUntil=now+motionTime(245);
  const slideHand=sameHand && handSlideUntil>now;
  if (slideHand) {
    animateCombatLayout(priorHand,{selector:handLayoutSelector,duration:(handSlideUntil-now)/motionTime(1)});
    // A longer resource animation must not pull settled cards back to their old slots.
    if (combatLayoutHold) combatLayoutHold.handReleased=true;
  }
  if (combatLayoutHold) {
    const {layer,oldLayout,handWidth,duration,releaseAt,handReleased}=combatLayoutHold;
    root.querySelector('.combat-cards-frame')?.classList.add('combat-layout-hidden','hand-play-through');
    for (const copy of layer.querySelectorAll('[data-held-slot^="hand:"]')) {
      const live=root.querySelector(`.hand [data-motion-slot="${CSS.escape(copy.dataset.heldSlot)}"]`);
      if (live) copy.style.visibility='hidden';
    }
    // Keep the live neighbors at their old positions until the active card
    // starts moving to the spent stack. Preserve the schedule across redraws.
    if (desktopCards.matches && Number.isFinite(resourceSlide)) {
      combatLayoutHold.rowSlides=rowSlides;
      combatLayoutHold.activating=new Set(pendingEvents.map(event=>event.from));
    }
    if (combatLayoutHold.activating) {
      for (const stack of root.querySelectorAll('.resource-stack[data-motion-slot]')) {
        const slot=stack.dataset.motionSlot;
        if (!oldLayout.has(slot)||combatLayoutHold.activating.has(slot)) continue;
        const copy=layer.querySelector(`[data-held-slot="${CSS.escape(slot)}"]`);
        if (copy) copy.style.visibility='hidden';
        stack.setAttribute('data-slide-aside','');
      }
    }
    const delay=Math.max(0,releaseAt-performance.now())/motionTime(1);
    animateCombatLayout(oldLayout,{duration,delay,handWidth:handReleased?undefined:handWidth,
      selector:handReleased?'.combat-cards .resource-stack[data-motion-slot], [data-combat-divider]':combatLayoutSelector});
  }
  pendingBattleIntro=false;
  combatIntro?.play();
  syncBossEntrance(root);
  scheduleCombatPresentation();
  if (!popupEvent&&visualQueue.length) advanceVisual();
  const deal=pendingRewardDeal;
  pendingRewardDeal=false;
  if (motion&&phaseIntro&&!entryIntro) {
    const delay=Math.max(transitionDelay,combatPlaybackRemaining()/motionTime(1));
    startPhaseIntro(phaseIntro,delay);
  } else if (motion&&!activePhaseIntro) {
    const board=deal&&root.querySelector('.reward-draft');
    if (board) playRewardsArrival(board,transitionDelay);
    const nav=root.querySelector('.run-nav');
    if (nav&&previousNavStep&&nav.dataset.runStep!==previousNavStep) {
      const frames=[{opacity:.45},{opacity:1}];
      animateMotion(nav.querySelector('[aria-current="step"]'),frames,{duration:230});
      animateMotion(nav.querySelector('.run-nav-info'),frames,{duration:230});
    }
  }
  if (phaseBlackout) {
    phaseBlackout.veil.remove();
    phaseBlackout.travel?.remove();
    phaseBlackout=null;
    root.inert=Boolean(activePhaseIntro||menuNavigation);
  }
  const party = root.querySelector('.top-party .party-pills');
  const selectedHero = party?.querySelector('[aria-pressed="true"]');
  if (selectedHero) {
    const row = party.getBoundingClientRect(), pill = selectedHero.getBoundingClientRect();
    if (pill.right>row.right) party.scrollLeft+=pill.right-row.right+2;
    else if (pill.left<row.left) party.scrollLeft-=row.left-pill.left+2;
  }
  if (animateResources) {
    // When the tray first splits, resize the row and its clipping boundary
    // together. Translating full-height cards into a half-height clip cuts them off.
    const splitting=previousResources?.energyOnly && root.querySelector('.play-area + .energy-area');
    if (splitting) {
      animateMotion(splitting,[{height:'100%'},{height:getComputedStyle(splitting).height}],
        {duration:260,easing:'ease-in-out'});
    }
    for (const card of root.querySelectorAll('[data-resource-card]')) {
      if (splitting&&splitting.contains(card)) continue;
      const pose = previousPoses.get(card.dataset.resourceCard);
      const angle = card.matches('.spent,.activating') ? 90 : 0;
      const image = card.querySelector('img');
      if (!image.offsetWidth) continue;
      if (combatLayoutHold&&!card.closest('[data-slide-aside]')) continue;
      if (image.matches('.motion-resource-covered,.motion-resource-turning')) continue;
      if (!pose?.width) continue;
      if (pose.heroicFace==='upgraded'&&card.dataset.heroicFace==='base') flipHeroicEnergy(image,pose.art);
      else {
        const box=image.getBoundingClientRect();
        const dx=pose.x-box.x-box.width/2,dy=pose.y-box.y-box.height/2;
        const zone=card.closest('.resource-stack').dataset.motionSlot?.split(':')[0];
        const slide=(combatLayoutHold?.rowSlides??rowSlides).get(zone);
        const timing={duration:slide?.duration??260,delay:slide?Math.max(0,slide.at-performance.now())/motionTime(1):redDelay,
          easing:'ease-in-out',fill:'backwards'};
        if (Math.abs(dx)>1||Math.abs(dy)>1) {
          const stack=card.closest('.resource-stack');
          const layer=desktopCards.matches||stack.classList.contains('spent-stack')?{}:{zIndex:pose.stackLayer==='auto'?30:pose.stackLayer};
          animateMotion(stack,[{translate:`${dx}px ${dy}px`,...layer},{translate:'0 0',...layer}],timing);
        }
        if (Math.abs(pose.angle-angle)>=.5||Math.abs(pose.width-image.offsetWidth)>1) animateMotion(image,[
          {rotate:`${pose.angle}deg`,scale:pose.width/image.offsetWidth},
          {rotate:`${angle}deg`,scale:1}
        ],timing);
      }
    }
  }
  if (redStripHold?.dataset.rows) {
    const battlefield=root.querySelector('main.battlefield');
    if (battlefield) battlefield.style.gridTemplateRows=redStripHold.dataset.rows;
  }
  const modal = document.querySelector('#panel');
  if (modal) {
    modal.showModal();
    if (panel==='account'&&online.user) wireAccountSettings(modal,online.user,onlineRequest,result=>{
      receiveRoom(result);
      closePanel();
      document.querySelector('#announcement').textContent='Account settings saved.';
    });
    if (panel==='patch-notes'&&previousPatchNotes) modal.querySelector('.large-dialog-body').scrollTop=dialogScroll;
    if (panel==='debug' && oldDialogBody?.closest('.debug-panel')) {
      modal.querySelector('.large-dialog-body').scrollTop = dialogScroll;
      const field = focusedDebugField && modal.querySelector(`[data-debug-field="${focusedDebugField}"]`);
      (field ?? (focusedDebugToken ? modal.querySelector('[data-debug-token]') : null))?.focus({preventScroll:true});
    }
  }
  if (pendingCampfireUse) {
    const healing=pendingCampfireUse;
    pendingCampfireUse=null;
    startCampfireUse(healing,{reduced:!motion});
  } else if (activeCampfireUse&&screen==='run'&&activeCampfireUse.phase===state.phase) {
    root.inert=true;
    if (modal) {
      modal.inert=true;
      activeCampfireUse.raiseAboveMap();
    }
    activeCampfireUse.refreshAnchor();
  }
  if (pendingMapReveal&&!activePhaseIntro) {
    playMapReveal(root.querySelector('main .map-mat'),pendingMapReveal.creating);
    pendingMapReveal=null;
  }
  if (focusHeading) {
    window.scrollTo(0, 0);
    if (!panel) root.querySelector('h1, .menu-open .menu-action')?.focus({preventScroll:true});
  } else {
    const setupPage = root.querySelector('main.setup');
    if (setupPage) setupPage.scrollTop = setupScroll;
    window.scrollTo(0, scrolled);
    if (lastAct && !panel && !combatChoiceLayer.contains(document.activeElement)) {
      const scope = lastResource?root.querySelector(`[data-resource-card="${CSS.escape(lastResource)}"]`):root;
      const match = scope && [...scope.querySelectorAll('[data-act]')].find(el => el.dataset.act === lastAct && el.dataset.val === lastVal && !el.disabled);
      (match ?? (lastResource ? scope?.querySelector('.resource-inspect') : null))?.focus({preventScroll:true});
    }
  }
  paintSharedHovers();
  if (cardInspection?.inspectedHeroSeat!=null&&cardSpotlightOpen()) {
    paintHeroTrayHelp(cardSpotlight,cardInspection.inspectedHeroSeat);
    if (!cardInspection.animation||cardSpotlight.hasAttribute('data-inspection-ready')) positionCardPreview();
  }
  positionStackTab();
  positionSharedEffect();
  syncCombatChoicePosition();
  paintErrorToast();
  const rewardMotion=pendingRewardMotion;
  pendingRewardMotion=null;
  if (motion&&screen==='run'&&state.phase==='rewards'&&rewardMotion) {
    holdRewardPlayback(playRewardMotion(root,rewardMotion.plan,rewardMotion.before,{outgoing:rewardMotion.outgoing}),
      completedRewardAction(state)==='continue');
  } else if (outgoingVirtues) {
    holdRewardPlayback(playFormationSlide(root,outgoingVirtues));
  }
  if (!activeRewardMotion&&!cardHoverPreview) restoreCardHover(previousHover);
  if (previousStackCards?.size) animateStackTransfers(previousStackCards);
  paintMenuArrival(revealAt);
  closeCampfireReminderOverlay=attachCampfireReminder(root);
  rememberView();
  advanceCompletedRewards();
  scheduleAutoReady();
  };
  const battlefieldView=screen==='run'&&state.phase==='combat'&&root.querySelector('main.battlefield');
  if (!battlefieldView||!motion) releaseCombatAttacks();
  const enteringBattle=battlefieldView&&(pendingBattleIntro||previousTable?.dataset.tabletop!=='battle');
  const scene=enteringBattle?battlefieldView:screen==='run'&&pendingPhaseIntro&&
    ['rewards','map','formation'].includes(state.phase)&&root.querySelector('main');
  if (scene) {
    if (motion&&pendingPhaseIntro&&!pendingMapTravel&&!pendingCampfireRest) {
      loadingTitle=playPhaseTransition({...pendingPhaseIntro,instantBlack:true});
      phaseBlackout?.veil.remove();
      phaseBlackout?.travel?.remove();
      menuNavigation?.veil?.remove();
    }
    const wait={controller:new AbortController(),state,phase:state.phase,title:loadingTitle,renderAgain:false};
    sceneArtWait=wait;root.inert=true;
    const incoming=enteringBattle?pendingCombatMotion?.events.flatMap(event=>event.art)??[]:[];
    const signal=wait.controller.signal;
    const ready=prepareSceneView(scene,signal,incoming,path=>modImage(path),Boolean(loadingTitle));
    const effects=enteringBattle&&motion?prepareCombatAttacks()?.warm(attackFamilies(state,cards),signal):null;
    void Promise.all([ready.catch(error=>{
      console.warn('Scene art preparation failed',error);
      return new Map();
    }),effects]).then(([fallbacks])=>{
      if (sceneArtWait!==wait||signal.aborted) return;
      sceneArtWait=null;
      if (enteringBattle) for (const [url,face] of fallbacks) if (combatArtFailures.faces.size<128||combatArtFailures.faces.has(url)) combatArtFailures.faces.set(url,face);
      entryArtFallbacks=combatArtFailures.faces;
      root.inert=Boolean(activePhaseIntro||phaseBlackout||menuNavigation||resultTransition||activeRewardMotion);
      finishRender();
      if (wait.renderAgain) render();
    });
    return;
  }
  finishRender();
}

let autoReadyTurn;
const autoReadySeats=new Set();

function prepareAutoReadyTurn() {
  const turn=combatIdentity();
  if (autoReadyTurn!==turn) {
    autoReadyTurn=turn;
    autoReadySeats.clear();
  }
}

function scheduleAutoReady() {
  if (!autoReadyEnabled()||screen!=='run'||state.phase!=='combat'||panel||root.inert||
      spectating()||activeDrag||cardSpotlightOpen()||selectedCard!==null||
      combatActionsBlocked()||combatPresentationPending()||isReady()||online.busy||
      online.room?.queuedActions||online.room?.readyQueued||submittingCards.size) return;
  prepareAutoReadyTurn();
  if (autoReadySeats.has(activeHero)||!canAutoReady(state,activeHero)) return;
  const ready=root.querySelector('button[data-act="end"]:not(:disabled)');
  if (!ready) return;
  const seat=activeHero;
  queueMicrotask(()=>{
    if (!ready.isConnected||!autoReadyEnabled()||autoReadySeats.has(seat)||isReady(seat)) return;
    autoReadySeats.add(seat);
    ready.click();
  });
}

function holdRewardPlayback(playback,finalVirtue=false) {
  if (!playback) return;
  activeRewardMotion=playback;
  root.inert=true;
  const release=()=>{
    if (activeRewardMotion!==playback) return;
    activeRewardMotion=null;
    root.inert=Boolean(menuNavigation||activePhaseIntro||resultTransition);
    if (playback.renderAgain) render();
    if (!root.inert) root.querySelector('main .virtue-rack button, main .board-reward, main.formation h1')?.focus({preventScroll:true});
    advanceCompletedRewards();
  };
  playback.finished.then(()=>{
    if (finalVirtue&&['formation','map'].includes(state?.phase)) setTimeout(release,rewardAdvanceDelay);
    else release();
  });
}

function playRewardsArrival(board,delay) {
  const duration=playRewardDeal(board,gamePath,delay);
  const bonus=pendingRewardBonus;
  pendingRewardBonus=null;
  if (!bonus) return;
  const before=captureRewardCards(root);
  holdRewardPlayback(playRewardMotion(root,{type:'region-bonus',cards:[{from:'region-bonus',to:'region-bonus'}],
    caption:`Gained from defeating ${bonus}`},before,{delay:duration}));
}

const rewardAdvanceDelay=1000;
function advanceCompletedRewards() {
  const type=screen==='run'&&!root.inert&&!panel&&!spectating()&&state?.party.length>1&&!state.reward?.manualAdvance
    ?completedRewardAction(state):null;
  if (type&&automaticRewardAction?.run===state) return;
  clearTimeout(automaticRewardAction?.timer);
  automaticRewardAction=null;
  if (!type) return;
  const run=state;
  const advance={run,timer:setTimeout(async()=>{
    if (automaticRewardAction!==advance) return;
    try {
      if (state===run&&screen==='run'&&!root.inert&&!panel&&!spectating()) await apply({type});
    } catch (problem) {
      error=problem.message;
      paintErrorToast();
    } finally {
      if (automaticRewardAction===advance) automaticRewardAction=null;
      if (state===run&&inRoom()) advanceCompletedRewards();
    }
  },rewardAdvanceDelay)};
  automaticRewardAction=advance;
}

function rememberView() {
  if (playtestHistoryView) return;
  try {
    sessionStorage.setItem(viewKey,JSON.stringify({
      screen:screen==='replay'?'stats':screen,glossaryTab,glossaryQuery,sandbox:screen==='run'&&state.sandbox===true,sandboxSetup:screen==='setup'&&sandboxSetup,room:online.room?.id,hosting:online.hosting,resuming:online.resuming,adventureMode,adventureSeed,setup,playerCount,setupSeat,panel,patchNotesFromSettings,seed:state?.seed,revision:state?.revision,activeHero,selectedTask,
      syncSetupDifficulty,deckHero,sharedDeck,sharedDeckZone,sharedDeckOpener,historyTab,historyAccount,selectedRun,recapSeat,historyListPosition,statsFilter,sequentialBuildFilter:true,excludeAbandonedByDefault:true,statsOrder,statsUsageOrder,localVotes,logDockPinned,logDockOpen,logDockScroll
    }));
  } catch {}
}

function restoreView() {
  const view = read(viewKey,'sessionStorage');
  if (!view) {
    if (state && performance.getEntriesByType('navigation')[0]?.type==='reload') screen = 'run';
    return;
  }
  adventureSeed=typeof view.adventureSeed==='string'?view.adventureSeed:'';
  logDockPinned=view.logDockPinned===true;
  logDockOpen=view.logDockOpen===true;
  logDockScroll=Number.isFinite(view.logDockScroll)?view.logDockScroll:0;
  if (view.screen==='glossary') {
    screen='glossary';
    glossaryTab=Object.hasOwn(glossaryTabs,view.glossaryTab)?view.glossaryTab:'all';
    glossaryQuery=typeof view.glossaryQuery==='string'?view.glossaryQuery:'';
    return;
  }
  if (view.screen==='stats'||view.panel==='run-history') {
    screen='stats';
    historyTab=Object.hasOwn(statsTabs,view.historyTab)?view.historyTab:view.selectedRun?'history':'stats';
    historyAccount=typeof view.historyAccount==='string'?view.historyAccount:'';
    selectedRun=typeof view.selectedRun==='string'?view.selectedRun:null;
    recapSeat=Number.isInteger(view.recapSeat)&&view.recapSeat>=0&&view.recapSeat<6?view.recapSeat:null;
    const position=view.historyListPosition;
    historyListPosition=Number.isFinite(position?.scroll)&&Number.isFinite(position?.top)?position:null;
    statsFilter={...statsFilter,...view.statsFilter};
    delete statsFilter.fullTracking;
    if (!view.excludeAbandonedByDefault) delete statsFilter.abandoned;
    if (!view.sequentialBuildFilter&&statsFilter.build) statsFilter.build=formatGameVersion(statsFilter.build);
    statsOrder=view.statsOrder??statsOrder;
    statsUsageOrder=view.statsUsageOrder??statsUsageOrder;
    return;
  }
  if (view.room) return;
  if (['players','setup'].includes(view.screen)) {
    screen = view.screen;
    sandboxSetup=screen==='setup'&&view.sandboxSetup===true;
    adventureMode=['offline','online'].includes(view.adventureMode)?view.adventureMode:(view.screen==='setup'?'offline':null);
    playerCount=Number.isInteger(view.playerCount)&&heroSlots(view.playerCount)?.length?view.playerCount:1;
    setupSeat=Number.isInteger(view.setupSeat)&&view.setupSeat>=0&&view.setupSeat<playerCount?view.setupSeat:0;
    setup = Array.from({length:playerCount},(_,seat)=>{
      const hero=view.setup?.[seat];
      if (!Object.hasOwn(heroes,hero?.id)) return null;
      return {id:hero.id,mentor:playerCount<=2&&Object.hasOwn(heroes,hero.mentor)?hero.mentor:null,
        modifiers:difficultyModifierIds.filter(modifier=>hero.modifiers?.includes(modifier))};
    });
    syncSetupDifficulty=view.syncSetupDifficulty!==false;
    if (localMultiHeroSetup()&&syncSetupDifficulty) setSharedSetupModifiers(sharedSetupModifiers());
  }
  if (view.screen==='run'&&state&&Boolean(view.sandbox)===Boolean(state.sandbox)) screen = 'run';
  if (view.screen==='online') {
    screen = 'online';
    if (!onlineQuery.has('online')) {
      online.hosting ||= Boolean(view.hosting||view.hostingCapacity);
      online.resuming=Boolean(view.resuming);
    }
  }
  if (view.panel==='patch-notes') {
    panel = view.panel;
    patchNotesFromSettings = view.patchNotesFromSettings===true;
  }
  if (view.panel==='replace'&&screen==='players'&&state&&!terminalRun(state)) replaceAdventurePending=true;
  if (view.panel==='settings' || view.panel==='rulebook' && screen==='menu' ||
    view.panel==='deck' && screen==='setup' && setup[setupSeat]) panel = view.panel;
  if (screen!=='run' || state.seed!==view.seed || state.revision!==view.revision) return;

  if (Array.isArray(view.localVotes?.ready)) localVotes=view.localVotes;
  activeHero = Number.isInteger(view.activeHero) && state.party[view.activeHero] ? view.activeHero : 0;
  if (state.reward?.locked && state.reward.tasks[activeHero]?.[view.selectedTask]) selectedTask = view.selectedTask;
  if (view.panel==='deck') {
    deckHero = Number.isInteger(view.deckHero) && state.party[view.deckHero] ? view.deckHero : activeHero;
    panel = view.panel;
  } else if (view.panel==='shared-deck' && Object.hasOwn(sharedDecks,view.sharedDeck)) {
    sharedDeck = view.sharedDeck;
    sharedDeckZone = view.sharedDeckZone==='discard'?'discard':'draw';
    sharedDeckOpener = [`${sharedDeck}:draw`,`${sharedDeck}:discard`].includes(view.sharedDeckOpener)?view.sharedDeckOpener:`${sharedDeck}:draw`;
    panel = view.panel;
  } else if (['map-view','log'].includes(view.panel) || canDebugRun()&&view.panel==='debug') {
    panel = view.panel;
  }
}

function persist() {
  checkpointRunClock();
  if (inRoom()) {
    try { sessionStorage.setItem(onlineClockKey(online.room),String(state.elapsedMs)); } catch {}
    return;
  }
  try {
    writeOfflineSave(offlineOwner,state,undoHistory,phaseHistory);
    saveIssue=false;
  }
  catch { saveIssue=true; }
  if (terminalRun(state)&&!state.sandbox) void recordOfflineRun(state);
}

function checkpointRunClock() {
  if (runClockStarted===null) return false;
  const now = performance.now();
  state.elapsedMs += now-runClockStarted;
  runClockStarted = now;
  return true;
}

function pauseRunClock() {
  if (!checkpointRunClock()) return false;
  runClockStarted = null;
  return true;
}

function syncRunClock() {
  clearInterval(runTimer);
  const timer = root.querySelector('.run-timer-value');
  const submenu=root.querySelector('[data-clock-times]');
  const update=()=>{
    const elapsed=runClockMilliseconds();
    timer.textContent=formatRunClock(elapsed);
    const rows=phaseTimeRows(summarizePhaseTiming(state,elapsed)?.phaseTimes);
    const phases=Object.entries(phaseTimeLabels);
    submenu.innerHTML=rows.length?`<table><thead><tr><th scope="col">Act</th>${phases.map(([,label])=>
      `<th scope="col">${label}</th>`).join('')}<th scope="col" class="act-time-total">Total</th></tr></thead><tbody>
      ${rows.map(([act,times])=>{
        const total=phases.reduce((sum,[phase])=>sum+(times[phase]??0),0);
        return `<tr><th scope="row">${actNumerals[act-1]}</th>${phases.map(([phase])=>
          `<td>${times[phase]===undefined?'—':formatRunClock(times[phase])}</td>`).join('')}
          <td class="act-time-total">${formatRunClock(total)}</td></tr>`;
      }).join('')}</tbody></table>`:
      '<p>Phase timing is unavailable for this run.</p>';
  };
  if (timer && state.finishedAt==null && document.visibilityState==='visible' && document.hasFocus()) {
    runClockStarted ??= performance.now();
    runTimer=setInterval(update,1000);
  } else if (pauseRunClock()) persist();
  if (timer) update();
}

function runClockMilliseconds() {
  if (inRoom()&&state.startedAt) return Math.max(0,(state.finishedAt??Date.now())-state.startedAt);
  const openTime = runClockStarted===null ? 0 : performance.now()-runClockStarted;
  return state.elapsedMs+openTime;
}

function elapsedRunTime() { return formatRunClock(runClockMilliseconds()); }

function formatRunClock(milliseconds) {
  const elapsed = Math.floor(milliseconds/1000);
  const hours = Math.floor(elapsed/3600);
  const minutes = String(Math.floor(elapsed/60)%60).padStart(2,'0');
  const seconds = String(elapsed%60).padStart(2,'0');
  return hours?`${hours}:${minutes}:${seconds}`:`${minutes}:${seconds}`;
}
function prepareCard(key) {
  const battle = state?.combat;
  if (screen!=='run'||panel||!battle||combatCardPlayBlocked()||!inRoom()&&queuedLocalPlays().some(play=>play.command.key===key)) return null;
  const actor = battle.heroes[activeHero];
  const entry = actor.hand.find(card=>card.key===key);
  if (!entry) return null;
  const why = playability(state,activeHero,entry);
  if (why) throw Error(why);
  const definition=describeCard(entry);
  const xCost=definition.cost==='X';
  const targets=combatTargets(state,activeHero,definition,entry.id);
  return {key,hero:activeHero,xCost,targets,untargeted:targets[0]===null};
}

function playPreparedCard(card,target,keyboard=false) {
  const actor=state.combat.heroes[card.hero];
  const command={type:'play',hero:card.hero,key:card.key,target,...(card.xCost?{x:0}:{})};
  if (card.xCost&&maximumX(actor)>0) {
    const eligible=innerStrengthTargetCount(combatPlanningState(),card.hero,card.key);
    const amount=eligible===null?actor.floating:Math.min(actor.floating,eligible);
    pendingXPlay={...command,amount};
    selectedCard=null;
    render();
    if (keyboard) root.querySelector('[data-x-payment] [data-proceed]')?.focus({preventScroll:true});
    return;
  }
  const pending=apply(command);
  if (keyboard) {
    const next = root.querySelector('.combat-board-cell .piece-targetable[data-act="effect"], .combat-board-cell .piece-targetable [data-act="effect"]')
      ?? root.querySelector('.push-controls button, .choice-cards button, .hand-choice, .resource-choice, .hand-card') ?? root.querySelector('[data-act="end"]:not(:disabled)');
    next?.focus({preventScroll:true});
  }
  return pending;
}

function resourceActivation(control) {
  const type = control.dataset.dragActivate;
  const resource = Number(control.dataset.resource);
  return type==='activate'?{type,hero:activeHero,index:resource}:{type,hero:activeHero,key:resource};
}

function persistSettings() {
  try {
    localStorage.setItem(settingsKey,JSON.stringify(settings));
    settingsSaveIssue=false;
  } catch { settingsSaveIssue=true; }
}

function assignKeybind(slot,key) {
  const other=key&&keybindSlots.find(binding=>binding!==slot&&settings[binding]===key);
  if (other) {
    const previous=settings[slot];
    settings[other]=validKeybind(other,previous)?previous:other.endsWith('Alt')?'':
      freeKeybind(other,new Set([key,...keybindSlots.filter(binding=>binding!==slot).map(binding=>settings[binding])]));
  }
  settings[slot]=key;
}

function finishKeybind(slot,key) {
  if (key!==undefined) {
    assignKeybind(slot,key);
    persistSettings();
  }
  rebindingKey=null;
  render();
  root.querySelector(`[data-act="rebind-key"][data-val="${slot}"]`)?.focus();
}

function selectActiveHero(index) {
  if (inRoom() || !state.party[index] || state.combat?.prompt || localEndChoice) return;
  activeHero=index;
  pendingXPlay=null;
  selectedTask=null;
  selectedCard=null;
  document.querySelector('#announcement').textContent=`${heroes[state.party[index].id].name} selected.`;
  render();
}

function cycleHeroView(index) {
  if (!inRoom()) return selectActiveHero(index);
  spectatedHero=index===activeHero?null:index;
  pendingXPlay=null;
  selectedCard=null;
  render();
}

function showRewardDrop(control) {
  const [row,col]=control.dataset.val.split(',').map(Number);
  const zone=root.querySelector('.reward-drop');
  const deselect=state.reward.picks[activeHero].some((pick,index)=>index%2===row&&pick===col);
  const hint=root.querySelector('.reward-draft-instruction');
  hint.setAttribute('data-hint-dismissed','');
  zone.textContent=deselect?'Drag here to deselect':hint.dataset.dropLabel;
  zone.setAttribute('aria-label',deselect?'Deselect this reward pair':'Select this reward pair');
  zone.hidden=false;
  zone.disabled=false;
  zone.classList.remove('reward-drop-confirmed');
  return {row,col,zone,control,deselect};
}

const rewardReturnDuration=180;
function returnRewardPair(drag) {
  const {reward}=drag;
  const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const carried=drag.lifted?.map(entry=>entry.node)??[...drag.ghost.querySelectorAll('img')];
  const poses=motion?carried.map(image=>({image:image.cloneNode(false),box:image.getBoundingClientRect()})):[];
  const key=reward.control.dataset.val;
  const label=reward.zone.textContent;
  endBoardDrag();
  const homes=[...reward.control.querySelectorAll('img')].map(image=>image.getBoundingClientRect());
  const flights=poses.flatMap(({image,box},index)=>{
    const home=homes[index];
    if (!box.width||!box.height||!home?.width||!home.height) return [];
    image.className='reward-return-card'+(reward.deselect?'':' pair-local');
    image.alt='';
    image.setAttribute('aria-hidden','true');
    image.removeAttribute('style');
    image.dataset.rewardOwner=state.party[activeHero].id;
    image.style.setProperty('--owner-color',heroColors[image.dataset.rewardOwner]);
    Object.assign(image.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    document.body.append(image);
    const flight=animateMotion(image,[{transform:'none'},
      {transform:`translate(${home.left-box.left}px,${home.top-box.top}px) scale(${home.width/box.width},${home.height/box.height})`}],
      {duration:rewardReturnDuration,easing:'ease-out',fill:'both'});
    return [{image,flight}];
  });
  if (flights.length) {
    const returning={label};
    rewardReturns.set(key,returning);
    reward.control.classList.add('pair-returning');
    reward.zone.hidden=false;
    reward.zone.disabled=true;
    reward.zone.classList.add('reward-drop-confirmed');
    Promise.allSettled(flights.map(({flight})=>flight.finished)).then(()=>{
      for (const {image} of flights) image.remove();
      if (rewardReturns.get(key)!==returning) return;
      rewardReturns.delete(key);
      root.querySelector(`.board-reward[data-val="${key}"]`)?.classList.remove('pair-returning');
      const zone=root.querySelector('.reward-drop.reward-drop-confirmed');
      const last=[...rewardReturns.values()].at(-1);
      if (!zone) return;
      if (last) zone.textContent=last.label;
      else {
        zone.hidden=true;
        zone.disabled=false;
        zone.classList.remove('reward-drop-confirmed');
      }
    });
  }
  try {
    error='';
    return sendRewardDrop(reward);
  } catch (problem) {
    error=problem.message;
    render();
  }
}

function sendRewardDrop(reward) {
  if (!spectating()&&state.phase==='rewards'&&!state.reward.locked) {
    const {row,col}=reward;
    const deselect=state.reward.picks[activeHero].some((pick,i)=>i%2===row&&pick===col);
    sound(deselect?'back':'confirm');
    return apply({type:'pick',hero:activeHero,row,col});
  }
}

function resolveVirtueCard(control,draggedBox,draggedUpgrade) {
  const task=selectedTask;
  const {val}=control.dataset;
  selectedTask=null;
  const option=val===undefined?undefined:/^\d+$/.test(val)?Number(val):val;
  return playWithCardPose(()=>apply({type:'resolve-reward',hero:activeHero,task,option}),control,draggedBox,draggedUpgrade);
}

function mobileVirtueConfirmation(control) {
  return mobileRewards.matches&&selectedTask!==null&&control.matches('.virtue-choice[data-act="resolve"]')&&
    ['Add','Improve'].includes(state?.reward?.tasks[activeHero]?.[selectedTask]);
}

function dragCardAppearance(node,fallback) {
  const style=getComputedStyle(node);
  const surface=fallback&&getComputedStyle(fallback);
  const preserveOutline=style.outlineStyle!=='none';
  return {filter:style.filter!=='none'?style.filter:surface?.filter??'none',
    outline:preserveOutline?style.outline:surface?.outline??'none',
    outlineOffset:preserveOutline?style.outlineOffset:surface?.outlineOffset??'0px',
    boxShadow:style.boxShadow,borderRadius:style.borderRadius,fontSize:style.fontSize};
}

function captureDragCards(control) {
  const lifted=cardHoverPreview&&liftedCards.get(cardHoverPreview);
  const grown=lifted?.clickControl&&control.contains(lifted.clickControl)?lifted:null;
  const images=[...control.querySelectorAll('img, .discounted-cost:not([hidden])')];
  return images.map(placeholder=>{
    const isCost=placeholder.matches('.discounted-cost');
    const node=placeholder===grown?.placeholder?grown.card:placeholder;
    const upgrade=!isCost&&grown?.card===node?grown.upgrade:null;
    const visible=upgrade?cardHoverPreview.querySelector('.hover-card-art'):
      isCost&&grown?cardHoverPreview.querySelector('.discounted-cost')??node:node;
    return {node,upgrade,box:visible.getBoundingClientRect(),
      appearance:dragCardAppearance(upgrade?node:visible,node.closest('.discounted-face')??control)};
  });
}

function liftDraggedCards(drag) {
  const layer=document.createElement('div');
  layer.className='live-card-drag';
  layer.setAttribute('aria-hidden','true');
  const lifted=drag.cards.filter(({node,box})=>drag.control.contains(node)&&box.width&&box.height);
  if (!lifted.length) return null;
  for (const entry of lifted) {
    const {node,box,appearance}=entry;
    entry.style=node.getAttribute('style');
    const placeholder=entry.placeholder=node.cloneNode(false);
    placeholder.style.visibility='hidden';
    node.replaceWith(placeholder);
    if (entry.upgrade) {
      entry.originalSource=node.getAttribute('src');
      node.src=entry.upgrade;
    }
    Object.assign(node.style,appearance,{position:'absolute',left:box.left-drag.x+'px',top:box.top-drag.y+'px',
      width:box.width+'px',height:box.height+'px',translate:'none',transform:'none',margin:'0'});
    layer.append(node);
  }
  drag.lifted=lifted;
  root.setAttribute('data-card-dragging','');
  root.append(layer);
  return layer;
}

function moveDraggedCard(drag,event) {
  const node=drag.liftedLayer??drag.ghost;
  const place=(x,y)=>Object.assign(node.style,{left:x+'px',top:y+'px'});
  const position=drag.glide;
  if (!position) {
    place(event.clientX,event.clientY);
    return;
  }
  position.targetX=event.clientX;
  position.targetY=event.clientY;
  if (position.frame) return;
  place(position.x,position.y);
  position.at=performance.now();
  const advance=now=>{
    position.frame=0;
    if (activeDrag!==drag||drag.settling) return;
    const dx=position.targetX-position.x, dy=position.targetY-position.y;
    const distance=Math.hypot(dx,dy);
    const elapsed=Math.max(1,now-position.at);
    const step=distance<.5?1:1-Math.min(92/distance,Math.exp(-elapsed/48));
    position.x+=dx*step;
    position.y+=dy*step;
    position.at=now;
    place(position.x,position.y);
    if (step<1) position.frame=requestAnimationFrame(advance);
  };
  position.frame=requestAnimationFrame(advance);
}

function settleDraggedCards(drag,validDrop,finish) {
  if (!drag.lifted?.length||settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const frames=drag.lifted.map(({node,placeholder})=>{
    const from=node.getBoundingClientRect(), home=placeholder.getBoundingClientRect();
    if (!from.width||!from.height||!home.width||!home.height) return null;
    const grows=Math.abs(from.width-home.width)>1||Math.abs(from.height-home.height)>1;
    if (validDrop&&!grows) return null;
    const dx=validDrop?0:home.left+home.width/2-from.left-from.width/2;
    const dy=validDrop?0:home.top+home.height/2-from.top-from.height/2;
    return animateMotion(node,[{transform:'none'},
      {transform:`translate(${dx}px,${dy}px) scale(${home.width/from.width},${home.height/from.height})`}],
      {duration:145,easing:'ease-out',fill:'forwards'});
  }).filter(Boolean);
  if (!frames.length) return false;
  drag.settling=frames;
  if (drag.arrow) drag.ghost.remove();
  clearCardForecast(drag);
  drag.hover?.classList.remove('board-drop-hover');
  Promise.allSettled(frames.map(animation=>animation.finished)).then(()=>{
    if (activeDrag===drag) finish();
  });
  return true;
}

function endBoardDrag() {
  const drag = activeDrag;
  activeDrag = null;
  if (!drag) return;
  if (drag.glide?.frame) cancelAnimationFrame(drag.glide.frame);
  if (drag.rewardScrollFrame) cancelAnimationFrame(drag.rewardScrollFrame);
  drag.virtueNote?.remove();
  if (!drag.ghost) {
    if (drag.panning&&root.hasPointerCapture(drag.pointer)) root.releasePointerCapture(drag.pointer);
    if (drag.sourceHover&&cardHoverPreview===drag.sourceHover&&!targetingHover()&&hoverPointer&&
        !inCardHoverArea(document.elementFromPoint(...hoverPointer))) shrinkCardHover();
    return;
  }
  root.removeAttribute('data-card-dragging');
  if (drag.targeted) {
    delete drag.control.dataset.targetingSource;
    if (drag.sourceHover&&cardHoverPreview===drag.sourceHover) {
      delete drag.sourceHover.dataset.targetingDrag;
      if (!drag.sourceHover.hasAttribute('data-targeting-selection')) shrinkCardHover();
    }
  }
  drag.settling?.forEach(animation=>animation.cancel());
  for (const {node,placeholder,style,originalSource} of drag.lifted??[]) {
    if (style===null) node.removeAttribute('style');
    else node.setAttribute('style',style);
    if (originalSource) node.src=originalSource;
    placeholder.replaceWith(node);
  }
  drag.liftedLayer?.remove();
  drag.ghost.remove();
  drag.forecast?.remove();
  clearCardForecast(drag);
  if (drag.pair) drag.zone.hidden=true;
  drag.zone.classList.remove('card-drop-untargeted','board-drop-hover');
  delete drag.zone.dataset.effectDrop;
  for (const tile of drag.destinations) {
    tile.classList.remove('board-drop-legal','board-drop-hover');
    if (tile.matches('.reward-side-target')) tile.hidden=true;
  }
  if (root.hasPointerCapture(drag.pointer)) root.releasePointerCapture(drag.pointer);
}

function dropDestination(drag,event) {
  const hit = document.elementFromPoint(event.clientX,event.clientY);
  if (drag.untargeted) return hit?.closest('[data-card-play-zone]');
  return hit?.closest('.board-drop-legal');
}

function updateDropHighlight(drag,pointer) {
  const target=dropDestination(drag,pointer);
  if (target===drag.hover) return;
  drag.hover?.classList.remove('board-drop-hover');
  drag.hover=target;
  target?.classList.add('board-drop-hover');
}

function scrollRewardDrag(drag) {
  drag.rewardScrollFrame=0;
  const board=drag.rewardViewport;
  if (activeDrag!==drag||drag.settling||!board.isConnected) return;
  const {left,right,top,bottom}=board.getBoundingClientRect();
  const {clientX,clientY}=drag.rewardPointer;
  if (clientX<left||clientX>right||clientY<top||clientY>bottom) return;
  const edge=36;
  const speed=(point,low,high)=>Math.max(0,point-high+edge)/3-Math.max(0,low+edge-point)/3;
  const leftBefore=board.scrollLeft, topBefore=board.scrollTop;
  board.scrollBy(speed(clientX,left,right),speed(clientY,top,bottom));
  if (board.scrollLeft===leftBefore&&board.scrollTop===topBefore) return;
  updateDropHighlight(drag,drag.rewardPointer);
  drag.rewardScrollFrame=requestAnimationFrame(()=>scrollRewardDrag(drag));
}

function updateTargetArrow(drag,event) {
  const canvas=drag.ghost;
  const scale=Math.min(devicePixelRatio,2);
  const width=Math.round(innerWidth*scale), height=Math.round(innerHeight*scale);
  if (canvas.width!==width||canvas.height!==height) {
    canvas.width=width;
    canvas.height=height;
  }
  const context=canvas.getContext('2d');
  context.setTransform(scale,0,0,scale,0,0);
  context.clearRect(0,0,innerWidth,innerHeight);
  const source = drag.sourceHover?.querySelector('.hover-card-art').getBoundingClientRect()
    ??drag.origin??(drag.control.querySelector('img')??drag.control).getBoundingClientRect();
  const x=source.left+source.width/2, y=source.top+source.height/2;
  const tipX=event.clientX, tipY=event.clientY;
  const dx=tipX-x, dy=tipY-y, length=Math.hypot(dx,dy);
  if (length<2) return;

  const active=Boolean(drag.targeted&&drag.hover);
  if (drag.arrowTarget!==active) {
    canvas.classList.toggle('target-arrow-locked',active);
    drag.arrowColor=getComputedStyle(canvas).color;
    drag.arrowTarget=active;
  }
  const ux=dx/length, uy=dy/length;
  const lift=Math.min(150,length*.6)*Math.abs(ux);
  const c1x=x+dx*.24, c1y=y+dy*.24-lift;
  const c2x=tipX-dx*.34, c2y=tipY-dy*.34;
  const head=Math.min(24,length*.42), wing=head*.55;
  const baseX=tipX-ux*head, baseY=tipY-uy*head;
  const neckX=tipX-ux*head*.7, neckY=tipY-uy*head*.7;
  const shaftWidth=Math.min(5,head*.45);
  const color=drag.arrowColor;

  const shaft=new Path2D();
  shaft.moveTo(x,y);
  shaft.bezierCurveTo(c1x,c1y,c2x,c2y,neckX,neckY);
  context.save();
  context.lineCap='round';

  const wisp=new Path2D();
  wisp.moveTo(x,y);
  wisp.bezierCurveTo(c1x-wing*1.8,c1y+head,c2x+wing,c2y-head*1.8,neckX,neckY);
  wisp.moveTo(x,y);
  wisp.bezierCurveTo(c1x+wing,c1y-head,c2x-wing*1.4,c2y+head,neckX,neckY);
  context.strokeStyle=color;
  context.globalAlpha=.32;
  context.lineWidth=1.3;
  context.stroke(wisp);

  const body=context.createLinearGradient(x,y,tipX,tipY);
  body.addColorStop(0,'#fff4d4');
  body.addColorStop(.26,color);
  body.addColorStop(.78,color);
  body.addColorStop(1,'#fff8f1');
  context.strokeStyle=body;
  context.shadowColor=color;
  context.shadowBlur=9*scale;
  for (const [alpha,thickness] of [[.15,4],[.40,2],[.87,1]]) {
    context.lineWidth=shaftWidth*thickness;
    context.globalAlpha=alpha;
    context.stroke(shaft);
  }
  context.shadowBlur=0;
  context.strokeStyle='#fffaf0';
  context.globalAlpha=.80;
  context.lineWidth=1.25;
  context.setLineDash([1,10,2,18]);
  context.stroke(shaft);
  context.setLineDash([]);

  const point=new Path2D();
  point.moveTo(tipX,tipY);
  point.lineTo(baseX-uy*wing,baseY+ux*wing);
  point.lineTo(neckX,neckY);
  point.lineTo(baseX+uy*wing,baseY-ux*wing);
  point.closePath();
  context.lineJoin='round';
  context.globalAlpha=.54;
  context.fillStyle=body;
  context.fill(point);
  context.globalAlpha=.90;
  context.lineWidth=1.4;
  context.strokeStyle='#fff8eb';
  context.shadowColor=color;
  context.shadowBlur=8*scale;
  context.stroke(point);
  context.restore();
}

function clearCardForecast(drag,{keepTriggers=false}={}) {
  const entries=drag.cardForecast??[];
  for (const {badge,anchor} of entries) {
    badge.remove();
    anchor.classList.remove('board-forecast-target');
    anchor.style.removeProperty('--forecast-color');
  }
  drag.cardForecast = [];
  if (!keepTriggers) syncForecastTriggers(drag,[]);
  if (entries.length) repositionPlayedAbilities();
}

function positionForecastTriggers(view) {
  for (const {source,node} of view?.forecastTriggers?.values()??[]) {
    const box=source.getBoundingClientRect();
    const strip=source.closest('.resource-cards')?.getBoundingClientRect();
    const visible=box.width&&box.height&&getComputedStyle(source).visibility==='visible'&&
      (!strip||box.right>strip.left&&box.left<strip.right);
    Object.assign(node.style,{left:box.left+box.width/2+'px',top:box.top+box.height/2+'px',
      width:source.offsetWidth+'px',height:source.offsetHeight+'px',rotate:getComputedStyle(source).rotate,
      visibility:visible?'visible':'hidden'});
  }
}

function syncForecastTriggers(view,triggers) {
  const shown=view.forecastTriggers??new Map();
  const slots=new Set(triggers.map(trigger=>trigger.slot).filter(Boolean));
  for (const [slot,entry] of shown) {
    if (slots.has(slot)&&entry.source.isConnected) continue;
    entry.node.remove();
    shown.delete(slot);
  }
  for (const slot of slots) {
    if (shown.has(slot)) continue;
    const source=root.querySelector(`[data-motion-slot="${CSS.escape(slot)}"] .resource-inspect img`);
    if (!source?.offsetWidth||!source.offsetHeight||getComputedStyle(source).visibility!=='visible') continue;
    const node=document.createElement('div');
    node.className='forecast-trigger-card';
    node.setAttribute('aria-hidden','true');
    const face=source.cloneNode(false);
    face.removeAttribute('style');
    face.alt='';
    node.append(face);
    document.body.append(node);
    const scale=settings.hoverGrowth/100;
    face.style.scale=scale;
    if (!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const filter=getComputedStyle(face).filter;
      animateMotion(face,[{scale:1,filter:source.classList.contains('card-glow-ready')?filter:'none'},
        {scale,filter}],{duration:140,easing:'ease-out'});
    }
    shown.set(slot,{source,node});
  }
  view.forecastTriggers=shown;
  positionForecastTriggers(view);
}

function renderCardForecast(drag, target) {
  let forecast;
  try {
    forecast=forecastCard(combatPlanningState(),{...drag.card,target});
  } catch {
    forecast={changes:[],followUp:'Effects resolve on play'};
  }
  const targetAnchor=target==null?undefined:'target:'+target;
  paintCardForecast(drag,forecast,{target:targetAnchor});
  return Boolean(targetAnchor||forecast.changes.some(change=>change.id.startsWith('target:')||forecast.maxX));
}

const enemyChoicePreview={cardForecast:[]};
const trapPreview={};

function showTrapPreview(marker) {
  if (!marker?.isConnected||panel||activeDrag||cardSpotlightOpen()) marker=null;
  const traps=marker?JSON.parse(marker.dataset.trapPreview):[];
  syncForecastTriggers(trapPreview,traps);
  trapPreview.marker=marker;
  const outside=traps.filter(({slot})=>trapPreview.forecastTriggers.get(slot)?.node.style.visibility!=='visible');
  const key=outside.map(trap=>trap.slot).join(',');
  if (trapPreview.fallback?.dataset.slots!==key) {
    trapPreview.fallback?.remove();
    trapPreview.fallback=null;
    if (outside.length) {
      const fallback=document.createElement('div');
      fallback.className='trap-preview-faces';
      fallback.dataset.slots=key;
      fallback.setAttribute('aria-hidden','true');
      fallback.innerHTML=outside.map(trap=>artImage(trap)).join('');
      document.body.append(fallback);
      trapPreview.fallback=fallback;
      if (!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animateMotion(fallback,[{scale:100/settings.hoverGrowth,opacity:0},{scale:1,opacity:1}],
          {duration:140,easing:'ease-out'});
      }
    }
  }
  if (trapPreview.fallback) {
    const box=marker.getBoundingClientRect();
    const {offsetWidth:width,offsetHeight:height}=trapPreview.fallback;
    const x=Math.max(8,Math.min(box.left+(box.width-width)/2,innerWidth-width-8));
    const y=box.bottom+8+height<=innerHeight?box.bottom+8:Math.max(8,box.top-height-8);
    Object.assign(trapPreview.fallback.style,{left:x+'px',top:y+'px'});
  }
}

for (const type of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(type,event=>{
  const marker=event.target.closest('[data-trap-preview]');
  if (!marker||event.pointerType==='touch'||marker.contains(event.relatedTarget)) return;
  if (type==='focusin'&&!marker.matches(':focus-visible')) return;
  const entering=type==='pointerover'||type==='focusin';
  const remains=type==='pointerout'?marker.matches(':focus-visible'):marker.matches(':hover');
  showTrapPreview(entering||remains?marker:null);
});
document.addEventListener('click',event=>{
  if (event.pointerType!=='touch'&&!mobileRewards.matches) return;
  const marker=event.target.closest('[data-trap-preview]');
  if (marker||trapPreview.marker) showTrapPreview(marker);
},true);
window.addEventListener('blur',()=>showTrapPreview());

function showEnemyChoiceForecast(piece) {
  clearCardForecast(enemyChoicePreview,{keepTriggers:Boolean(piece||selectedCard!==null)});
  if (!piece||panel||activeDrag||cardSpotlightOpen()) return;
  const control=piece.querySelector('[data-act="target"],[data-act="effect"]');
  if (!control) return;
  const target=piece.dataset.cardTarget;
  let command;
  if (control.dataset.act==='target') {
    const card=prepareCard(selectedCard);
    if (card) command={type:'play',hero:card.hero,key:card.key,target};
  } else if (state.combat.prompt?.context==='ease') {
    const ease=tidecallerEaseChoice(state,activeHero);
    if (ease) command={type:'tidecaller-ease',hero:activeHero,key:ease.key,target};
  } else if (state.combat.prompt) command={type:'choose-effect',option:Number(control.dataset.val),target};
  if (!command) return;
  enemyChoicePreview.zone=piece.closest('[data-card-play-zone]');
  let forecast;
  try { forecast=forecastCard(command.type==='play'?combatPlanningState():state,command); }
  catch { forecast={changes:[],followUp:enemyPromptLabel(state)??'Effects resolve when chosen'}; }
  paintCardForecast(enemyChoicePreview,forecast,{target:'target:'+target});
}

for (const type of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(type,event=>{
  const selector='[data-card-target].piece-targetable';
  const piece=event.target.closest(selector);
  if (!piece||event.pointerType==='touch'||piece.contains(event.relatedTarget)) return;
  if (type==='focusin'&&!event.target.matches(':focus-visible')) return;
  const entering=type==='pointerover'||type==='focusin';
  const retained=type==='pointerout'?
    root.querySelector(`${selector} :focus-visible`)?.closest(selector):root.querySelector(`${selector}:hover`);
  showEnemyChoiceForecast(entering?piece:retained);
});
for (const type of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(type,event=>{
  const button=event.target.closest('[data-target-group]');
  if (!button||event.pointerType==='touch'||button.contains(event.relatedTarget)) return;
  const entering=type==='pointerover'||type==='focusin';
  const retained=type==='pointerout'?button.matches(':focus-visible'):button.matches(':hover');
  clearCardForecast(enemyChoicePreview);
  if (!entering&&!retained) return;
  enemyChoicePreview.zone=root.querySelector('[data-card-play-zone]');
  if (!enemyChoicePreview.zone) return;
  const group=JSON.parse(button.dataset.targetGroup);
  const option=Number(button.dataset.val);
  const actual=state.combat?.prompt?.targetGroups?.[option];
  let forecast={changes:[]};
  if (actual?.join(',')===group.join(',')) {
    try { forecast=forecastCard(state,{type:'choose-effect',option}); }
    catch { /* A simultaneous online action can close the choice. */ }
  }
  paintCardForecast(enemyChoicePreview,{...forecast,targetGroups:[group]});
});
root.addEventListener('pointerdown',()=>clearCardForecast(enemyChoicePreview),true);

function forecastToken({id,amount,minAmount,chance,additional},gain=false) {
  const delta=value=>`${value>0?'+':''}${value}`;
  const name=escape(gain?id[0].toUpperCase()+id.slice(1):id);
  const count=minAmount!==undefined?`${gain?minAmount:delta(minAmount)}–${gain?amount:delta(amount)}`:
    additional?`${chance===undefined?'up to ':''}${amount} more`:gain?(amount===1?'':amount):delta(amount);
  return `<span class="forecast-token">${count?count+' ':''}<img src="${gamePath(tokenArt(id).image)}" alt="">${name}${chance<1?` (${hitPercent(chance)})`:''}</span>`;
}

function paintCardForecast(view,forecast,{target,stack=false,initial=false,color}={}) {
  clearCardForecast(view,{keepTriggers:true});
  const anchors = new Map([...view.zone.querySelectorAll('[data-event-anchor]')].map(piece=>[piece.dataset.eventAnchor,piece]));
  const primary = anchors.get(target);
  const {followUp,source,activations=[],triggers=[]}=forecast;
  syncForecastTriggers(view,triggers);
  const changes=[...forecast.changes];
  const alternatives=new Set((forecast.targetOptions??forecast.targetGroups?.flat())?.map(id=>'target:'+id));
  for (const id of alternatives) {
    if (id!==target&&anchors.has(id)&&!changes.some(change=>change.id===id)) {
      changes.push({id,name:anchors.get(id).dataset.pingName,tokens:[],targetOption:true});
    }
  }
  if (!primary&&!changes.some(change=>anchors.has(change.id))&&(triggers.length||activations.length)&&view.card) {
    const hero=view.card.hero;
    changes.push({id:'hero:'+hero,name:heroes[state.party[hero].id].name,tokens:[]});
  }
  if (!primary&&!changes.some(change=>anchors.has(change.id))) return false;
  if (primary && !changes.some(change=>change.id===target)) {
    const name = target==='target:location' ? locations[state.node.location].name : primary.dataset.pingName;
    changes.unshift({id:target,name,target:true,tokens:[]});
  }
  const attributed=new Set(changes.flatMap(change=>Object.values(change.sources??{}).flat()));
  const otherTriggers=[...new Set(triggers.map(trigger=>trigger.name))].filter(name=>!attributed.has(name)&&name!==source);
  for (const [index,change] of changes.entries()) {
    const {id,name,damage,chance,healing,tokens,gainOptions,energy,defeated,mayDefeat,defeatChance,transformed,transformChance,push,pushMoves=[]}=change;
    const anchor = anchors.get(id);
    if (!anchor) continue;
    const attribution=effect=>change.sources?.[effect]?.length?
      ` <small>· ${change.sources[effect].map(escape).join(', ')}</small>`:'';
    const effects = [
      damage!==undefined?`${damageRange(change)} damage${chance<1?` (${hitPercent(chance)})`:''}${attribution('damage')}`:'',
      healing?`+${healing} HP${attribution('healing')}`:'',
      energy?`Gain ${energy} Energy${attribution('energy')}`:'',
      gainOptions?`Gain ${gainOptions.map(token=>forecastToken(token,true)).join(' or ')}`:'',
      ...tokens.map(token=>{
        const gain=id.startsWith('hero:')&&token.amount>0&&(token.minAmount??0)>=0;
        return (gain?'Gain ':'')+forecastToken(token,gain)+attribution(token.id);
      }),
      defeated?'Defeated':mayDefeat?(defeatChance===undefined?
        (forecast.maxX?'Defeat depends on Energy':'May defeat'):`Defeated (${hitPercent(defeatChance)})`):'',
      transformed?`Flips to ${escape(transformed)}${transformChance<1?` (${hitPercent(transformChance)})`:''}`:''
    ].filter(Boolean);
    if ((push||pushMoves.length)&&!effects.length) continue;
    const detail=change.targetOption?(forecast.targetGroups?.length===1?'In this group':'Possible target'):
      (id===target||index===0&&!primary)&&followUp&&!/^(Push |Choose a push direction\b)/.test(followUp)&&followUp;
    const badge = document.createElement('div');
    badge.className = 'card-forecast';
    badge.dataset.forecastFor = id;
    if (stack) badge.classList.add('stack-target-forecast');
    if (color) badge.style.setProperty('--forecast-color',color);
    badge.setAttribute('role','status');
    badge.innerHTML = (initial?'<small>On play</small>':'')+`<strong>${escape(name)}</strong>`
      + (effects.length?`<div class="forecast-effects">${effects.map(effect=>`<span>${effect}</span>`).join('')}</div>`:'')
      + (detail?`<small>${source?escape(source)+' · ':''}${escape(detail)}</small>`:effects.length?'':'<small>No immediate change</small>')
      + (index===0&&otherTriggers.length?`<small>Triggers ${otherTriggers.map(escape).join(', ')}</small>`:'')
      + (index===0 && activations.length?`<small>Energy activations</small>${activations.map(relic=>
        `<small class="forecast-relic"><b>${escape(relic.name)}</b> · ${escape(relic.description??'Resolve its effect.')}</small>`).join('')}`:'');
    root.append(badge);
    if (stack||id.startsWith('target:')&&(effects.length||change.targetOption||alternatives.has(id))) anchor.classList.add('board-forecast-target');
    if (color) anchor.style.setProperty('--forecast-color',color);
    view.cardForecast.push({badge,anchor});
  }
  placeCardForecasts(view.cardForecast);
  return view.cardForecast.length>0;
}

function placeCardForecasts(entries) {
  if (!entries.length) return;
  const gap = 5;
  const placed = [];
  const boxes = entries.map(({badge,anchor})=>({
    badge,anchor:(anchor.querySelector('.hero-mat')??anchor).getBoundingClientRect(),size:badge.getBoundingClientRect(),
    viewport:anchor.closest('.tabletop-scroll')?.getBoundingClientRect(),
    trackerBottom:anchor.querySelector('.rank-threat')?.getBoundingClientRect().bottom??0
  }));
  for (const {badge,anchor,size:{width,height},trackerBottom,viewport} of boxes) {
    const offscreen=viewport&&(anchor.right<=viewport.left||anchor.left>=viewport.right);
    badge.style.visibility=offscreen?'hidden':'';
    if (offscreen) continue;
    const left = Math.max(gap,Math.min(anchor.left+(anchor.width-width)/2,innerWidth-width-gap));
    const nearby = placed.filter(box=>left<box.right+gap && left+width+gap>box.left);
    let below = Math.max(anchor.bottom,trackerBottom)+gap;
    let above = anchor.top-height-gap;
    for (const box of nearby.toSorted((a,b)=>a.top-b.top)) {
      if (below<box.bottom+gap && below+height+gap>box.top) below=box.bottom+gap;
    }
    for (const box of nearby.toSorted((a,b)=>b.top-a.top)) {
      if (above<box.bottom+gap && above+height+gap>box.top) above=box.top-height-gap;
    }
    const fitsBelow = below+height<=innerHeight-gap;
    const fitsAbove = above>=gap;
    const useAbove = fitsAbove && (!fitsBelow ||
      !badge.dataset.forecastFor.startsWith('hero:')&&anchor.top-above-height<below-anchor.bottom);
    const top = useAbove ? above : Math.min(below,innerHeight-height-gap);
    Object.assign(badge.style,{left:left+'px',top:top+'px'});
    placed.push({left,right:left+width,top,bottom:top+height});
  }
  repositionPlayedAbilities();
}

const locationSpotlightFaces=new Set(Object.values(locations).map(({face})=>faceURL(face).split('?')[0]));

function spotlightHeightLimit(path) {
  const asset=new URL(gamePath(path),document.baseURI).pathname.slice(gameBase.length);
  if (asset.startsWith('/assets/hero-mat/')) return 750;
  if (asset==='/art/boards/battlefield.jpg'||asset==='/art/boards/battlefield-battlegrounds.webp'||
    asset==='/assets/back/intention'||/^\/assets\/(intention|token|virtue|hex-back)\//.test(asset)||
    asset.startsWith('/art/hexes/')||locationSpotlightFaces.has(asset)) return 500;
  return 650;
}

function positionCardPreview() {
  const preview=cardSpotlight;
  const image=preview.querySelector(':scope > img');
  if (!cardInspection) return;
  const ratio=cardInspection.aspect||(image.naturalHeight?image.naturalWidth/image.naturalHeight:5/7);
  const mobile=mobileRewards.matches;
  const sideSpace=preview.hasAttribute('data-spotlight-navigation')?104:20;
  const fit=mobile?Math.min(innerWidth*2/(3*ratio),innerHeight-20):
    Math.min(cardInspection.heightLimit,innerHeight-20,(innerWidth-sideSpace)/ratio);
  preview.style.width=fit*ratio+'px';
  const space=cardDetailSpace(preview.querySelector(':scope > .hover-card-upgrade'));
  const heroHelp=preview.querySelector('.hero-tray-help');
  const above=heroHelp?heroHelp.offsetHeight+10:0;
  const upgrades=preview.querySelector('.spotlight-upgrades,.spotlight-confirm');
  const tokenBox=preview.hasAttribute('data-token-help')?preview.querySelector('.hover-card-below'):null;
  const below=upgrades?upgrades.offsetHeight+10+(!mobile&&innerWidth<720?74:0):tokenBox?tokenBox.offsetHeight+10:0;
  const height=Math.min(fit,innerHeight-20-space-above-below);
  const reserved=above||below;
  const top=reserved?Math.max(10+space+above,Math.min((innerHeight-height)/2,innerHeight-height-below-10)):space;
  Object.assign(preview.style,{width:height*ratio+'px',height:height+'px',top:top?top+'px':'',
    bottom:reserved?'auto':'',marginTop:reserved?'0':''});
  if (preview.hasAttribute('data-inspection-ready')) positionSpotlightHelp();
}

const desktopResourceActions=matchMedia('(hover:hover) and (pointer:fine)');
const mobileRewards=matchMedia('(pointer:coarse)');
mobileRewards.addEventListener('change',()=>{
  syncHeroBackdrop();
  syncMenuBackdrop();
  rewardsZoom=1;
  mapZoom=1;
  if (screen==='run'&&(state.phase==='map'||panel==='map-view'||state.phase==='rewards'&&!state.reward.locked)) render();
});
const handEase='cubic-bezier(.19,.82,.22,1)';
const previewGrowthTime=75;
const previewShrinkTime=150;
const rewardHoverSelector='.rewards :is(.board-reward img,.art-button img)';
const cardHoverControls='.art-button, .resource-card, .enemy-face, .board-location > button, .intention-card';
const virtueDragCard='.rewards-resolution .reward-deck-list button[data-reward-card]';
const draggableCards=`.hand-choice,.hand-card:not(.unplayable),[data-drag-activate],[data-drag-reward],${virtueDragCard}`;
const boardHoverControls='.hero-mat';
const fastPreviewMenus='dialog[open], #party-preview:popover-open, .log-entry-art, .log-section-preview:popover-open';
const cardImages='img[src*="/assets/face/"], img[src*="/art/zenith-heart/"], img[src*="/assets/virtue/"], img[src*="/assets/intention/"], img[src$="/assets/curse"], img[src$="/assets/corruption"]';
let hoverCard, cardHoverPreview, hoverPointer, hoverResumePoint, mousePoint, renderedCombatChoice;
const closingCardPreviews=new Set();
const liftedCards=new WeakMap();
const targetingHover=()=>cardHoverPreview&&(
  activeDrag?.sourceHover===cardHoverPreview||cardHoverPreview.hasAttribute('data-targeting-selection')
);
function releaseHoverCard(face) {
  if (!face) return;
  const lifted=liftedCards.get(face);
  if (lifted) {
    lifted.rowObserver?.disconnect();
    const marker=face.querySelector('.ping-marker');
    if (marker&&lifted.pingSource) lifted.pingSource.append(marker);
    const {card,placeholder,style,enemy,rewardPair}=lifted;
    rewardPair?.removeAttribute('data-reward-preview');
    lifted.sourceControl?.removeAttribute('data-hero-tray-hover');
    if (enemy) enemy.removeAttribute('data-enemy-preview');
    if (placeholder) {
      if (style===null) card.removeAttribute('style');
      else card.setAttribute('style',style);
      placeholder.replaceWith(card);
      if (hoverCard===placeholder) hoverCard=card;
    }
    liftedCards.delete(face);
  }
  face.remove();
  if (face.dataset.boardAnchor) syncBattlefieldHoverMotion();
}
function holdActivationHover(key) {
  if (hoverCard?.closest('[data-resource-card]')?.dataset.resourceCard===`ability-${key}`&&cardHoverPreview) {
    hoverResumePoint=hoverPointer;
  }
}

let activeFanSlot;
const fanNeighbors=[];
function setFanFocus(control) {
  activeFanSlot?.removeAttribute('data-fan-focus');
  for (const slot of fanNeighbors) slot.style.removeProperty('--fan-room');
  fanNeighbors.length=0;
  activeFanSlot=desktopCards.matches?control?.closest('.hand-scroll > .card-stack,.resource-cards > .resource-stack'):null;
  if (!activeFanSlot) return;
  activeFanSlot.setAttribute('data-fan-focus','');
  const spent=activeFanSlot.matches('.spent-stack');
  for (const direction of [-1,1]) {
    let slot=activeFanSlot;
    for (const room of [10,5]) {
      slot=direction<0?slot.previousElementSibling:slot.nextElementSibling;
      if (!slot||slot.matches('.spent-stack')!==spent) break;
      slot.style.setProperty('--fan-room',direction*room+'%');
      fanNeighbors.push(slot);
    }
  }
}
const handReturns=new WeakMap();
function clearCardHover() {
  setFanFocus(null);
  releaseHoverCard(cardHoverPreview);
  for (const face of closingCardPreviews) releaseHoverCard(face);
  closingCardPreviews.clear();
  hoverCard=cardHoverPreview=null;
}
function shrinkCardHover() {
  setFanFocus(null);
  const face=cardHoverPreview;
  hoverCard=cardHoverPreview=null;
  if (!face) return;
  const lifted=liftedCards.get(face);
  lifted?.rowObserver?.disconnect();
  let sourcePose=lifted?.pose;
  if (!sourcePose||settings.reduceAnimations||matchMedia('(prefers-reduced-motion:reduce)').matches) {
    releaseHoverCard(face);
    return;
  }
  closingCardPreviews.add(face);
  face.dataset.shrinking='';
  const artwork=face.querySelector('.hover-card-art');
  const current=getComputedStyle(artwork).transform;
  const source=lifted?.placeholder??lifted?.enemy?.querySelector('.enemy-tray-art');
  const home=source?.getBoundingClientRect();
  const resting=face.getBoundingClientRect();
  const fan=source&&handPose(source);
  let offscreen=false;
  if (home?.width&&home.height&&resting.width&&resting.height) {
    const angle=fan?.angle??(parseFloat(getComputedStyle(source).rotate)||0);
    const sideways=Math.abs(angle)%180===90;
    const ratio=resting.width/resting.height;
    const width=fan?.width??(lifted.enemy?home.width:Math.min(sideways?home.height:home.width,(sideways?home.width:home.height)*ratio));
    const x=home.left+home.width/2-resting.left-resting.width/2;
    const y=home.top+home.height/2-resting.top-resting.height/2;
    sourcePose=`translate(${x}px,${y}px) rotate(${angle}deg) scale(${width/resting.width})`;
    const clip=source.closest('.reward-deck-list')?.getBoundingClientRect();
    offscreen=Boolean(clip&&(home.bottom<=clip.top||home.top>=clip.bottom));
  }
  artwork.removeAttribute('data-hover-hit');
  artwork.removeAttribute('data-hover-draggable');
  artwork.getAnimations().forEach(animation=>animation.cancel());
  const flip=artwork.querySelector('.hover-virtue-flip');
  if (flip) {
    const from=getComputedStyle(flip).transform;
    flip.getAnimations().forEach(animation=>animation.cancel());
    animateMotion(flip,[{transform:from},{transform:'rotateY(0deg)'}],
      {duration:previewShrinkTime,fill:'both',easing:'ease-in-out'});
  }
  face.querySelector('.hover-resource-actions')?.remove();
  const ping=face.querySelector(':scope > .ping-marker');
  if (ping) artwork.append(ping);
  // Restore DOM stacking immediately. The button's own translate follows the fan.
  if (fan) {
    const button=fan.button;
    const box=artwork.getBoundingClientRect();
    const matrix=new DOMMatrixReadOnly(current);
    const scale=artwork.offsetWidth*Math.hypot(matrix.a,matrix.b)/fan.width;
    const angle=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
    const dx=box.left+box.width/2-home.left-home.width/2;
    const dy=box.top+box.height/2-home.top-home.height/2;
    closingCardPreviews.delete(face);
    releaseHoverCard(face);
    const start=`rotate(${-fan.tilt}deg) translate(${dx}px,${dy}px) rotate(${angle-fan.turn}deg) scale(${scale})`;
    const returning=button.animate([{transform:start},{transform:'rotate(0deg) translate(0px,0px) rotate(0deg) scale(1)'}],
      {duration:225,easing:handEase});
    handReturns.set(button,returning);
    return;
  }
  const frames=[{transform:current,opacity:1},{transform:sourcePose,opacity:offscreen?0:1}];
  const shrink=animateMotion(artwork,frames,{duration:previewShrinkTime,easing:'ease-in',fill:'both'});
  const finish=()=>{
    closingCardPreviews.delete(face);
    releaseHoverCard(face);
  };
  shrink.finished.then(finish,finish);
}
const heroAspectNumber=new Intl.NumberFormat('en',{maximumFractionDigits:2});

function inspectedHeroSeat(control) {
  if (screen!=='run'||!control?.matches('.hero-mat')) return null;
  const anchor=control.closest('[data-event-anchor]')?.dataset.eventAnchor;
  return anchor?.startsWith('hero:')?Number(anchor.slice(5)):null;
}

function heroTrayHelp(seat,tray=false) {
  const aspects=online.user?.creator===true&&settings.heroStats&&screen==='run'&&seat!==null&&state.party[seat]?
    (inRoom()?state.heroAspects?.[seat]:heroRunAspects(state,seat,heroTurnOpen(state)?supply(state.combat.heroes[seat]):null)):null;
  const player=tray||seat===null?'':roomPlayerName(seat);
  if (!aspects&&!player) return '';
  const title=player?`<strong class="hero-tray-player-name">${escape(player)}</strong>`:'';
  const markup=aspects?[['Offense',aspects.offense],['Defense',aspects.defense],['Control',aspects.control]].map(([label,value])=>
    `<div><strong>${label}:</strong> ${heroAspectNumber.format(value)} <span class="hero-aspect-rate" title="Per energy">${aspects.energy>0?`(${heroAspectNumber.format(value/aspects.energy)})`:'(—)'}</span></div>`).join(''):'';
  return `<div class="hover-help-box hero-tray-help${tray?' hero-tray-aspects':''}" style="--hover-help-color:${heroColors[state.party[seat].id]}">${title}${markup}</div>`;
}

function paintHeroTrayHelp(preview,seat) {
  preview.querySelector('.hero-tray-help')?.remove();
  preview.insertAdjacentHTML('beforeend',heroTrayHelp(seat));
  return preview.querySelector('.hero-tray-help');
}

function toggleHeroAspects() {
  settings.heroStats=!settings.heroStats;
  persistSettings();
  render();
  document.querySelector('#announcement').textContent=settings.heroStats?'Hero Aspects enabled.':'Hero Aspects disabled.';
}

function hoverHelpMarkup(help) {
  const boxes=(items,placement)=>items?.length?`<div class="hover-card-help hover-card-${placement}">
    ${items.map(({title,rule,art})=>`<div class="hover-help-box">
      ${art.length?`<span class="hover-help-icons">${art.map(icon=>typeof icon==='string'
        ?`<img src="${escape(gamePath(icon))}" alt="">`
        :icon.image?`<span class="tactical-type-crop" style="--type-art:url('${escape(modImage(icon.image))}')" aria-hidden="true"></span>`
          :`<span class="hover-help-glyph" style="color:${icon.color}">${escape(icon.symbol)}</span>`).join('')}</span>`:''}
      <div><strong>${escape(title)}</strong><p>${escape(rule)}</p></div>
    </div>`).join('')}
  </div>`:'';
  return `${boxes(help.left,'ranks')}${boxes(help.right,'effects')}${boxes(help.below,'below')}`;
}

function placeHoverHelp(face, card, inset, gap, warningSpace, sides={}, below=0) {
  const {left,top,right,bottom,width,height}=card;
  const bounds={left:inset,top:inset,right:innerWidth-inset,bottom:innerHeight-inset};
  const lanes={
    left:{...bounds,left:bounds.left+(sides.outerLeft??0),right:left-gap-(sides.left??0)},
    right:{...bounds,left:right+gap+(sides.right??0),right:bounds.right-(sides.outerRight??0)},
    above:{...bounds,bottom:top-gap-warningSpace},
    below:{...bounds,top:bottom+gap+below}
  };
  const placed=[];
  const groups=[
    ['ranks',184,['left','right','above','below']],
    ['effects',270,['right','left','above','below']],
    ['below',width,['below','above','right','left']]
  ];
  for (const [name,preferredWidth,order] of groups) {
    const group=face.querySelector('.hover-card-'+name);
    if (!group) continue;
    group.hidden=false;
    group.style.removeProperty('left');
    placeGroup:
    for (const scale of [1,.8,.65]) for (const direction of order) {
      const lane=lanes[direction];
      const side=direction==='left'||direction==='right';
      const roomWidth=lane.right-lane.left;
      const roomHeight=lane.bottom-lane.top;
      if (roomWidth<124||roomHeight<26) continue;
      const wide=!side&&group.children.length>1&&roomWidth>=320;
      group.classList.toggle('hover-help-columns',wide);
      group.style.width=Math.min((wide?Math.max(preferredWidth,380):preferredWidth),roomWidth/scale)+'px';
      const w=group.offsetWidth*scale,h=group.offsetHeight*scale;
      if (h>roomHeight) continue;
      const x=direction==='left'?lane.right-w:direction==='right'?lane.left:left+(width-w)/2;
      const y=direction==='above'?lane.bottom-h:direction==='below'?lane.top:top+(height-h)/2;
      const horizontal=side?[x]:[x,...placed.flatMap(box=>[box.left-gap-w,box.right+gap]),lane.left,lane.right-w];
      const vertical=side?[y,...placed.flatMap(box=>[box.top-gap-h,box.bottom+gap]),lane.top,lane.bottom-h]:[y];
      for (const candidateX of horizontal) for (const candidateY of vertical) {
        const gx=Math.max(lane.left,Math.min(candidateX,lane.right-w));
        const gy=Math.max(lane.top,Math.min(candidateY,lane.bottom-h));
        const box={left:gx,top:gy,right:gx+w,bottom:gy+h,group,direction};
        if (placed.some(other=>box.left<other.right+gap&&box.right>other.left-gap&&
            box.top<other.bottom+gap&&box.bottom>other.top-gap)) continue;
        Object.assign(group.style,{left:(gx-left)+'px',top:(gy-top)+'px',scale:String(scale)});
        placed.push(box);
        break placeGroup;
      }
    }
    if (!group.style.left) group.hidden=true;
  }

  // When ranks and effects share an edge, center them together as one stack.
  for (const direction of ['left','right']) {
    const stack=placed.filter(box=>box.direction===direction);
    if (stack.length<2) continue;
    const stackTop=Math.min(...stack.map(box=>box.top));
    const stackBottom=Math.max(...stack.map(box=>box.bottom));
    let minShift=bounds.top-stackTop,maxShift=bounds.bottom-stackBottom;
    for (const box of stack) for (const other of placed) {
      if (other.direction===direction||box.left>=other.right+gap||box.right<=other.left-gap) continue;
      if (box.top>=other.bottom+gap) minShift=Math.max(minShift,other.bottom+gap-box.top);
      if (box.bottom<=other.top-gap) maxShift=Math.min(maxShift,other.top-gap-box.bottom);
    }
    const centeredShift=(top+bottom-stackTop-stackBottom)/2;
    const shift=Math.max(minShift,Math.min(centeredShift,maxShift));
    for (const box of stack) {
      box.top+=shift;
      box.bottom+=shift;
      box.group.style.top=(box.top-top)+'px';
    }
  }
  return placed;
}

function copyPreviewHighlight(image, card, control) {
  const target=control?.closest('.enemy-face')?.closest('.enemy-piece')
    ??control?.closest('.piece-targetable, .board-forecast-target');
  const styles=[...new Set([card,card.closest('.discounted-face'),control])].filter(Boolean)
    .map(element=>getComputedStyle(element));
  const outlined=styles.find(style=>style.outlineStyle!=='none'&&parseFloat(style.outlineWidth)>0);
  const shadow=styles.find(style=>style.boxShadow!=='none');
  if (outlined) {
    image.style.outline=outlined.outline;
    image.style.outlineOffset=outlined.outlineOffset;
  } else if (target) {
    const ring=getComputedStyle(target,'::after');
    if (ring.borderTopStyle!=='none') {
      image.style.outline=ring.borderTop;
      image.style.outlineOffset='-2px';
    }
  }
  if (shadow&&!cardGlowClasses.some(name=>card.classList.contains(name))) image.style.boxShadow=shadow.boxShadow;
}

function hoverResourceActions(control) {
  if (!desktopResourceActions.matches||!control?.matches('.resource-card')) return;
  const actions=[...control.querySelectorAll('.resource-action:not(:disabled)')];
  if (!actions.length) return;
  const area=document.createElement('div');
  area.className='hover-resource-actions';
  area.hidden=true;
  for (const action of actions) {
    const proxy=action.cloneNode(true);
    proxy.className='btn resource-action';
    proxy.removeAttribute('data-act');
    proxy.removeAttribute('data-val');
    proxy.tabIndex=-1;
    if (action.dataset.act==='activate-resource'&&control.matches('[data-drag-activate]')) proxy.dataset.hoverActivate='';
    proxy.addEventListener('click',()=>action.click());
    area.append(proxy);
  }
  return area;
}

function inCardHoverArea(node) {
  if (!node) return false;
  const enemy=hoverCard?.matches('.enemy-face')?hoverCard.closest('.enemy-piece'):null;
  return hoverCard?.contains(node)||enemy?.contains(node)||
    cardHoverPreview?.contains(node);
}

function hoverCardDetails(control) {
  const option=control?.closest('.virtue-option');
  const message=control?.closest('.card-stack')?.querySelector('.play-block-reason');
  if (message) {
    const note=message.cloneNode(true);
    note.classList.replace('play-block-reason','playability-note');
    note.classList.add('hover-card-note');
    return note;
  }
  const upgrade=option?.querySelector('.virtue-upgrade-face');
  if (!upgrade) return;
  const detail=upgrade.cloneNode(false);
  detail.className='hover-card-upgrade';
  return detail;
}

const cardDetailSpace=detail=>detail?.matches('.playability-note,.hover-card-upgrade')?detail.offsetHeight+7:0;

function appendTrayOverlays(container,tray) {
  const enemy=tray.matches('.enemy-piece');
  container.classList.add(enemy?'enemy-preview':'hero-tray-preview');
  if (enemy) {
    container.classList.toggle('enemy-large',tray.classList.contains('enemy-large'));
    container.classList.toggle('tray-has-intentions',tray.classList.contains('tray-has-intentions'));
  }
  const overlays=enemy?'.tray-hp, .board-enemy-hud > .board-intentions, .board-enemy-hud > .mat-tokens'
    :':scope > .mat-hp, :scope > .mat-tokens:not(:empty)';
  for (const overlay of tray.querySelectorAll(overlays)) {
    const copy=overlay.cloneNode(true);
    copy.classList.add('tray-preview-overlay');
    if (copy.matches('.board-intentions')) {
      for (const button of copy.querySelectorAll('button')) button.inert=true;
    }
    container.append(copy);
  }
}

function appendLocationIntention(container,location) {
  const intentions=location?.querySelector('.location-intentions')?.cloneNode(true);
  if (!intentions) return;
  intentions.classList.add('tray-preview-overlay');
  intentions.inert=true;
  container.append(intentions);
}

function helpForCard(control,path,enemy) {
  const target=control?.matches('.enemy-face,.board-location > button')
    ?control.closest('[data-card-target]')?.dataset.cardTarget:undefined;
  const hero=control?.closest('.board-hero')?.dataset.eventAnchor;
  const battle=state?.combat;
  const unit=control?.matches('.hero-mat')?battle?.heroes[Number(hero?.slice('hero:'.length))]:
    target==='location'?battle?.location:battle?.enemies.find(foe=>foe.id===target);
  const tokens=unit?Object.keys(unit.tokens).filter(token=>unit.tokens[token]>0):[];
  const printed=cardHoverHelp(path,tokens);
  const intentions=new Set([...enemy?.querySelectorAll('.intention-card img')??[]].map(img=>img.getAttribute('src')));
  const below=[...intentions].flatMap(path=>cardHoverHelp(path)?.below??[]);
  return below.length?{...printed,below:[...(printed?.below??[]),...below]}:printed;
}

// The hand button carries the tilt, so the detached preview needs its unrotated width.
function handPose(image) {
  const button=desktopCards.matches&&image.closest('.hand-scroll .card-stack > .art-button,.resource-stack .resource-inspect');
  if (!button) return null;
  // Hand tilt lives on the button. Spent cards turn the image inside it.
  const tilt=parseFloat(getComputedStyle(button).rotate)||0;
  const turn=parseFloat(getComputedStyle(image).rotate)||0;
  return {button,tilt,turn,angle:tilt+turn,width:image.offsetWidth};
}
function showHoverCard(card,control,{showHelp,board,menu},animate=true,retainedBox) {
  const enemy=board&&control?.matches('.enemy-face')?control.closest('.enemy-uses-tray'):null;
  let restartingBox,restartingAngle=0;
  for (const closing of closingCardPreviews) {
    const lifted=liftedCards.get(closing);
    if (lifted?.placeholder!==card&&(!enemy||lifted?.enemy!==enemy)) continue;
    const returning=closing.querySelector('.hover-card-art');
    restartingBox=returning.getBoundingClientRect();
    if (lifted.placeholder===card) card=lifted.card;
    closingCardPreviews.delete(closing);
    releaseHoverCard(closing);
    break;
  }
  const location=board&&control?.matches('.board-location > button');
  const source=enemy?.querySelector('.enemy-tray-art')??card;
  if (!source) return;
  const fan=handPose(source);
  const returning=fan&&handReturns.get(fan.button);
  if (returning?.playState==='running') {
    const box=source.getBoundingClientRect();
    const matrix=new DOMMatrixReadOnly(getComputedStyle(fan.button).transform);
    restartingAngle=fan.angle+Math.atan2(matrix.b,matrix.a)*180/Math.PI;
    const width=source.offsetWidth*Math.hypot(matrix.a,matrix.b);
    restartingBox={left:box.left+(box.width-width)/2,top:box.top,width,height:box.height};
    returning.cancel();
  }
  const {left,top,width,height}=source.getBoundingClientRect();
  if (!width||!height||!source.naturalWidth) return;
  const ratio=enemy?width/height:card.naturalWidth/card.naturalHeight;
  const angle=fan?.angle??(parseFloat(getComputedStyle(source).rotate)||0);
  const sideways=Math.abs(angle)%180===90;
  const baseWidth=fan?.width??(enemy?width:Math.min(sideways?height:width,(sideways?width:height)*ratio));
  const heroTray=board&&control?.matches('.hero-mat');
  const help=showHelp?helpForCard(control,card.getAttribute('src'),enemy):null;
  const inset=8,gap=10;
  const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const face=document.createElement('div');
  face.className='hover-card-face'+(motion&&animate?' hover-card-motion':'');
  if (help?.color) face.style.setProperty('--hover-help-color',help.color);
  face.toggleAttribute('data-reaver-theme',help?.color===heroColors.reaver);
  face.setAttribute('aria-hidden','true');
  face.setAttribute('popover','manual');
  const artwork=document.createElement('div');
  artwork.className='hover-card-art';
  if (location) artwork.classList.add('hover-location');
  const identity=hoverIdentity(hoverCard);
  const pingSource=card.closest('[data-ping]');
  const clickControl=control?.matches('.resource-card')?control.querySelector('.resource-inspect'):
    control?.closest('[data-act]')??card.closest('[data-act]');
  if (clickControl?.matches('.hand-card[aria-pressed=true]')&&root.querySelector('[data-attack-targeting]')) {
    face.dataset.targetingSelection='';
  }
  const slot=card.closest('[data-motion-slot]')?.dataset.motionSlot;
  if (slot) face.dataset.sourceSlot=slot;
  if (clickControl?.matches('.virtue-rack [data-act="task"]')) face.dataset.virtueSlot=clickControl.dataset.rewardCard;
  const boardAnchor=board&&!control?.matches('.intention-card')&&control?.closest('[data-event-anchor]')?.dataset.eventAnchor;
  if (boardAnchor) face.dataset.boardAnchor=boardAnchor;
  if (clickControl) {
    artwork.dataset.hoverHit='';
    if (clickControl.closest(draggableCards)&&!spectating()&&!panel) artwork.dataset.hoverDraggable='';
  }
  let placeholder,style;
  const rewardPair=card.closest('.board-reward');
  if (enemy) {
    enemy.setAttribute('data-enemy-preview','');
    artwork.style.setProperty('--tray-preview-border',getComputedStyle(enemy,'::after').borderTop);
    artwork.append(source.cloneNode(false));
    appendTrayOverlays(artwork,enemy);
  } else {
    placeholder=card.cloneNode(false);
    placeholder.classList.add('hover-card-slot');
    style=card.getAttribute('style');
    copyPreviewHighlight(card,card,control);
    if (rewardPair) {
      if (rewardPair.matches(':hover,:focus-visible')) rewardPair.setAttribute('data-reward-preview','');
      card.style.filter=getComputedStyle(card).filter;
      face.setAttribute('data-reward-highlight','');
    }
    if (card.closest('.reward-deck-choosing')) {
      const {opacity,filter}=getComputedStyle(card);
      card.style.opacity=opacity;
      card.style.filter=filter;
    }
    card.replaceWith(placeholder);
    if (hoverCard===card) hoverCard=placeholder;
    artwork.append(card);
    if (heroTray) {
      control.setAttribute('data-hero-tray-hover','');
      appendTrayOverlays(artwork,control);
    }
    if (location) appendLocationIntention(artwork,control.closest('.board-location'));
  }
  const cost=control?.querySelector('.discounted-cost');
  if (cost) artwork.append(cost.cloneNode(true));
  const choiceMark=clickControl?.querySelector(':scope > .hand-choice-mark')?.cloneNode(true);
  if (choiceMark) {
    choiceMark.classList.replace('hand-choice-mark','hover-hand-mark');
    artwork.append(choiceMark);
  }
  const intentionDamage=board&&control?.matches('.intention-card')&&control.querySelector('small');
  if (intentionDamage) artwork.append(intentionDamage.cloneNode(true));
  const actions=hoverResourceActions(control);
  const details=hoverCardDetails(control);
  const upgrade=details?.matches('.hover-card-upgrade')?details.getAttribute('src'):null;
  const following=upgrade&&control.closest('.virtue-option')?.dataset.nextUpgrade;
  if (upgrade) {
    face.dataset.upgradePreview='';
    const flip=document.createElement('div');
    flip.className='hover-virtue-flip';
    details.className='hover-virtue-upgraded-side';
    Object.assign(details.style,{outline:card.style.outline,outlineOffset:card.style.outlineOffset,boxShadow:card.style.boxShadow});
    card.replaceWith(flip);
    flip.append(card,details);
    for (const [side,path] of [['previous',card.getAttribute('src')],['next',following]]) {
      if (!path) continue;
      const neighbor=document.createElement('img');
      neighbor.className=`hover-virtue-side hover-virtue-${side}`;
      neighbor.src=path;
      neighbor.alt='';
      face.append(neighbor);
    }
    if (motion&&animate) {
      const turn=animateMotion(flip,[{transform:'rotateY(0deg)'},{transform:'rotateY(180deg)'}],
        {duration:150,fill:'both',easing:'ease-in-out'});
      turn.finished.then(()=>{face.dataset.upgradeShown='';},()=>{});
    } else {
      flip.style.transform='rotateY(180deg)';
      face.dataset.upgradeShown='';
    }
  }
  face.append(artwork);
  if (details&&!upgrade) artwork.append(details);
  if (actions) face.append(actions);
  face.dataset.hoverIdentity=identity??'';
  cardHoverPreview=face;
  setFanFocus(control);
  const widthLimit=Math.min(innerWidth-2*inset,(innerHeight-2*inset)*ratio);
  const smallerPreview=enemy||card.matches('img[src*="/assets/virtue/"]');
  const performingVirtues=screen==='run'&&state.phase==='rewards'&&state.reward.locked;
  const growth=(settings.hoverGrowth+(smallerPreview||performingVirtues?-10:menu||rewardPair?10:0))/100;
  const comparisons=upgrade?1+Number(Boolean(following)):0;
  const comparisonLimit=(innerWidth-2*inset-comparisons*gap)/(1+comparisons*.8);
  const desiredWidth=Math.min(widthLimit,baseWidth*growth,comparisonLimit);
  const heroHelp=heroTray?paintHeroTrayHelp(face,inspectedHeroSeat(control)):null;
  face.style.width=desiredWidth+'px';
  (control?.closest('.motion-campfire-rest')??root).append(face);
  face.showPopover();
  if (boardAnchor) syncBattlefieldHoverMotion();
  const warningSpace=cardDetailSpace(details)+(heroHelp?heroHelp.offsetHeight+gap:0);
  const sizeX=retainedBox?.width??Math.min(desiredWidth,(innerHeight-2*inset-warningSpace)*ratio);
  const sizeY=retainedBox?.height??sizeX/ratio;
  const sides={left:upgrade?sizeX*.8+gap:0,right:following?sizeX*.8+gap:0};
  const fanBounds=fan&&activeFanSlot?.getBoundingClientRect();
  const center=fanBounds?fanBounds.left+fanBounds.width/2:left+width/2;
  const x=retainedBox?.left??Math.max(inset+sides.left,Math.min(center-sizeX/2,innerWidth-inset-sizeX-sides.right));
  const y=retainedBox?.top??Math.max(inset+warningSpace,Math.min(top+(height-sizeY)/2-(fan&&!placeholder?.closest('.resource-stack')?baseWidth*.22:0),innerHeight-inset-sizeY));
  Object.assign(face.style,{left:x+'px',top:y+'px',width:sizeX+'px',height:sizeY+'px'});
  const push=enemy?.querySelector(':scope > .push-controls');
  if (push) {
    const overlay=push.cloneNode(true);
    Object.assign(overlay.style,{width:width+'px',height:height+'px',scale:`${sizeX/width} ${sizeY/height}`});
    for (const control of overlay.querySelectorAll('button')) {
      control.dataset.hoverPush=control.dataset.val;
      control.removeAttribute('data-act');
      control.tabIndex=-1;
    }
    artwork.append(overlay);
  }
  const dx=left+width/2-x-sizeX/2,dy=top+height/2-y-sizeY/2;
  const pose=`translate(${dx}px,${dy}px) rotate(${angle}deg) scale(${baseWidth/sizeX})`;
  const lifted={card,placeholder,style,pose,enemy,rewardPair,clickControl,upgrade,sourceControl:control,pingSource};
  const marker=pingSource?.querySelector(':scope > .ping-marker');
  if (marker) artwork.append(marker);
  liftedCards.set(face,lifted);
  if (desktopCards.matches&&placeholder?.closest('.combat-resources')) {
    // The popover leaves the row. Its placeholder still follows the row's transition,
    // and its content width is upright even when a spent card is rotated.
    lifted.rowObserver=new ResizeObserver(([entry])=>{
      if (cardHoverPreview!==face||!entry.contentRect.width||activeDrag?.sourceHover===face) return;
      const w=Math.min(entry.contentRect.width*growth,widthLimit,comparisonLimit,(innerHeight-2*inset-warningSpace)*ratio);
      const h=w/ratio;
      const left=Math.max(inset,Math.min(center-w/2,innerWidth-inset-w));
      const y=Math.max(inset+warningSpace,Math.min(top+(height-h)/2,innerHeight-inset-h));
      Object.assign(face.style,{left:left+'px',top:y+'px',width:w+'px',height:h+'px'});
      if (help&&face.hasAttribute('data-hover-ready')) placeHoverHelp(face,face.getBoundingClientRect(),inset,gap,warningSpace,sides);
    });
    lifted.rowObserver.observe(placeholder);
  }
  const revealDetails=()=>{
    if (cardHoverPreview!==face) return;
    if (help) {
      // Help content stays out of the animated artwork and is measured once the art settles.
      face.insertAdjacentHTML('beforeend',hoverHelpMarkup(help));
      placeHoverHelp(face,face.getBoundingClientRect(),inset,gap,warningSpace,sides);
    }
    face.dataset.hoverReady='';
    const ping=artwork.querySelector(':scope > .ping-marker');
    if (ping) face.append(ping);
    if (actions) actions.hidden=false;
  };
  if (motion&&animate) {
    const start=restartingBox?`translate(${restartingBox.left+restartingBox.width/2-x-sizeX/2}px,${restartingBox.top+restartingBox.height/2-y-sizeY/2}px) rotate(${restartingAngle}deg) scale(${restartingBox.width/sizeX})`:pose;
    const frames=[{transform:start},{transform:'translate(0,0) rotate(0deg) scale(1)'}];
    const growth=fan?artwork.animate(frames,{duration:176,easing:handEase,fill:'both'}):
      animateMotion(artwork,frames,{duration:previewGrowthTime,easing:'ease-out',fill:'both'});
    growth.finished.then(revealDetails,()=>{});
  } else revealDetails();
}
function hoverCardAt(target) {
  if (target.closest('.stats-screen')) return;
  const popup=root.querySelector('.combat-choice-popup:not([data-attack-targeting])');
  const pushTarget=popup?.hasAttribute('data-push-choice')&&target.closest('.enemy-piece:has(> .push-controls)');
  if (popup&&!pushTarget&&!target.closest('.combat-choice-popup,.hand-choice,.resource-choice')) return;
  if (target.closest('.virtue-complete,.reward-type-muted,.reward-deck-choosing .art-button:not(.virtue-choice),.pair-returning,[data-map-scroll],.map-hover-preview,.hallway-spend')) return;
  const desktop=desktopCards.matches;
  if (!desktop&&target.closest('.action-stack')) return;
  const rewards=screen==='run'&&state.phase==='rewards';
  const draft=rewards&&!state.reward?.locked&&!panel;
  const menuPreview=Boolean(target.closest(fastPreviewMenus));
  const draftHover=draft&&!menuPreview;
  const virtue=target.closest('img[src*="/assets/virtue/"]');
  if (!desktop&&rewards&&!draftHover&&!menuPreview&&!virtue) return;
  const control=target.closest('.enemy-piece')?.querySelector('.enemy-face')
    ??target.closest('.resource-card')??target.closest(cardHoverControls+', '+boardHoverControls);
  const board=Boolean(control?.closest('[data-tabletop="battle"], [data-tabletop="formation"]'));
  if (board&&(!settings.battlefieldHoverGrowth||control.matches('[data-card-target] :is([data-act="target"],[data-act="effect"])'))) return;
  if (control?.classList.contains('resource-flipping')) return;
  const card=virtue??(draftHover?target.closest(rewardHoverSelector):
    control?.querySelector('.enemy-card-art')??control?.querySelector('img')??(desktop||menuPreview?target.closest(cardImages):null));
  if (!card||desktop&&!board&&!card.matches(cardImages)) return;
  return {
    anchor:draftHover||virtue||!control?card:control, card, control,
    options:{board,menu:menuPreview,showHelp:card.matches('img[src*="/assets/virtue/"]')||(settings.previewHelp&&!menuPreview)}
  };
}

function hoverIdentity(anchor) {
  const control=anchor?.closest('[data-act]');
  if (!control) return;
  const phase=screen==='run'?state.phase:screen;
  const seat=screen==='setup'?setupSeat:screen==='run'?displayedHero():null;
  return JSON.stringify([phase,panel,seat,control.dataset.act,control.dataset.val,
    control.closest('[data-resource-card]')?.dataset.resourceCard,
    (anchor.matches('img')?anchor:anchor.querySelector('.enemy-card-art, img'))?.getAttribute('src')]);
}

function restoreCardHover(previous) {
  if (!previous?.identity||!hoverPointer||hoverResumePoint||root.inert) return;
  const [x,y]=hoverPointer;
  const {box,slot,virtueSlot,boardAnchor}=previous;
  const within=x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom;
  const original=slot?root.querySelector(`[data-motion-slot="${CSS.escape(slot)}"] img`):
    virtueSlot?root.querySelector(`.virtue-rack [data-act="task"][data-reward-card="${CSS.escape(virtueSlot)}"] img`):
    boardAnchor?root.querySelector(`[data-event-anchor="${CSS.escape(boardAnchor)}"] :is(.enemy-face,.hero-mat,.board-location > button) img`):null;
  const targeting=original?.closest('.hand-card[aria-pressed=true]')&&root.querySelector('[data-attack-targeting]');
  const retained=original&&(within||targeting);
  const target=retained?original:document.elementFromPoint(x,y);
  if (!target||!root.contains(target)) return;
  const next=hoverCardAt(target);
  if (!next||hoverIdentity(next.anchor)!==previous.identity) return;
  hoverCard=next.anchor;
  showHoverCard(next.card,next.control,next.options,false,retained?box:undefined);
  if (!cardHoverPreview) hoverCard=null;
}

function hoveredClickTarget(target) {
  const art=target.closest('.hover-card-art[data-hover-hit]');
  if (!art||!cardHoverPreview?.contains(art)) return null;
  const lifted=liftedCards.get(cardHoverPreview);
  const push=target.closest('[data-hover-push]')?.dataset.hoverPush;
  return push===undefined?lifted?.clickControl:
    lifted?.enemy?.querySelector(`:scope > .push-controls [data-val="${CSS.escape(push)}"]`);
}

function beginCardHover(next,event,fanTarget=false) {
  if (hoverResumePoint) {
    if (Math.hypot(event.clientX-hoverResumePoint[0],event.clientY-hoverResumePoint[1])<3) return;
    const previousTarget=document.elementFromPoint(...hoverResumePoint);
    if (next&&previousTarget&&hoverCardAt(previousTarget)?.anchor===next.anchor) return;
    hoverResumePoint=null;
  }
  if (!next||hoverCard===next.anchor) return;
  shrinkCardHover();
  hoverPointer=[event.clientX,event.clientY];
  hoverCard=next.anchor;
  if (fanTarget) sound('hover');
  const grow=()=>{
    if (hoverCard!==next.anchor||activeDrag||cardSpotlightOpen()) return;
    const pointedAt=document.elementFromPoint(...hoverPointer);
    const current=fanTarget&&next.anchor.isConnected?next:(root.contains(pointedAt)||pointedAt?.closest('#campfire-deck-preview'))&&hoverCardAt(pointedAt);
    if (!current||current.anchor!==hoverCard) return;
    const tray=current.control?.closest('.enemy-uses-tray')?.querySelector('.enemy-tray-art');
    const art=tray??current.card;
    if (!art.complete) art.addEventListener('load',grow,{once:true});
    else showHoverCard(current.card,current.control,current.options);
  };
  grow();
}
const canBeginCardHover=event=>event.pointerType!=='touch'&&!activeDrag&&!targetingHover()&&
  !inCardHoverArea(event.target)&&!cardSpotlightOpen();
let previousMousePoint;
for (const type of ['pointermove','pointerdown']) document.addEventListener(type,event=>{
  if (event.pointerType==='mouse') {
    previousMousePoint=mousePoint;
    mousePoint=[event.clientX,event.clientY];
  }
},true);
function hoverSoundTarget(node) {
  if (!(node instanceof Element)||node.closest('[inert]')) return null;
  const button=node.closest('button, summary, a[href], [role="button"], [role="tab"]');
  const card=node.closest(cardHoverControls+', '+cardImages);
  return node.closest('.enemy-piece')??(card?button??card:
    button?.matches(':disabled, [aria-disabled="true"]')?null:button);
}

function bindCardHover(surface) {
  surface.addEventListener('pointerover',event=>{
    if (event.pointerType!=='mouse'||event.buttons||activeDrag||cardSpotlightOpen()) return;
    const target=hoverSoundTarget(event.target);
    const previous=cardHoverPreview?.contains(event.relatedTarget)?hoverSoundTarget(hoverCard):hoverSoundTarget(event.relatedTarget);
    if (target&&target!==previous&&!cardHoverPreview?.contains(event.target)) sound('hover');
  });
  surface.addEventListener('pointerover',event=>{
    if (!canBeginCardHover(event)) return;
    const next=hoverCardAt(event.target);
    if (!next?.options.board) beginCardHover(next,event);
  });
  surface.addEventListener('pointermove',event=>{
    if (hoverCard&&event.pointerType!=='touch') hoverPointer=[event.clientX,event.clientY];
    // Use the resting slots, not the moving images, to browse overlapping cards.
    if (activeFanSlot&&event.pointerType==='mouse'&&!event.buttons&&!activeDrag&&!targetingHover()&&
        !cardSpotlightOpen()&&activeFanSlot.parentElement&&
        (cardHoverPreview?.contains(event.target)||activeFanSlot.parentElement.contains(event.target))) {
      const row=activeFanSlot.parentElement;
      // Upright cards expose their left edges. Spent cards expose their right edges.
      let hit;
      for (const slot of row.children) {
        const box=slot.getBoundingClientRect();
        if (event.clientX<box.left||event.clientX>=box.right||event.clientY<box.top||event.clientY>box.bottom) continue;
        hit=slot;
        if (slot.matches('.spent-stack')) break;
      }
      if (hit&&hit!==activeFanSlot&&!hit.inert) {
        const target=hit.querySelector('.art-button:not(:disabled) img');
        if (target) {
          beginCardHover(hoverCardAt(target),event,true);
          return;
        }
      }
    }
    if (!canBeginCardHover(event)) return;
    const next=hoverCardAt(event.target);
    if (!next?.options.board) return;
    if (previousMousePoint) {
      const [x,y]=previousMousePoint;
      if (x===event.clientX&&y===event.clientY) return;
      const previousTarget=document.elementFromPoint(x,y);
      if (previousTarget&&hoverCardAt(previousTarget)?.anchor===next.anchor) return;
    }
    hoverResumePoint=null;
    beginCardHover(next,event);
  });
  surface.addEventListener('pointerout',event=>{
    if (!targetingHover()&&inCardHoverArea(event.target)&&!inCardHoverArea(event.relatedTarget)) shrinkCardHover();
  });
  surface.addEventListener('pointerdown',event=>{
    if (targetingHover()) return;
    if (event.pointerType==='touch'||!inCardHoverArea(event.target)) clearCardHover();
    else hoverPointer=[event.clientX,event.clientY];
  },true);
  surface.addEventListener('wheel',event=>{
    if (event.ctrlKey||!event.cancelable||!cardHoverPreview?.contains(event.target)) return;
    const lifted=liftedCards.get(cardHoverPreview);
    const source=lifted?.placeholder??lifted?.sourceControl;
    for (let section=source?.parentElement;section;section=section.parentElement) {
      const {overflowX,overflowY}=getComputedStyle(section);
      const scrollX=/^(auto|scroll)$/.test(overflowX)&&section.scrollWidth>section.clientWidth;
      const scrollY=/^(auto|scroll)$/.test(overflowY)&&section.scrollHeight>section.clientHeight;
      if (!scrollX&&!scrollY) continue;
      const sideways=scrollX&&!scrollY&&!event.deltaX;
      const unit=event.deltaMode===1?16:event.deltaMode===2?(sideways?section.clientWidth:section.clientHeight):1;
      const left=scrollX?(sideways?event.deltaY:event.deltaX)*unit:0;
      const top=scrollY?event.deltaY*unit:0;
      const canScroll=(delta,position,max)=>delta<0&&position>0||delta>0&&position<max-1;
      if (!canScroll(left,section.scrollLeft,section.scrollWidth-section.clientWidth)&&
          !canScroll(top,section.scrollTop,section.scrollHeight-section.clientHeight)) continue;
      event.preventDefault();
      section.scrollBy({left,top,behavior:'instant'});
      return;
    }
  },{capture:true,passive:false});
}
bindCardHover(root);
root.addEventListener('wheel',event=>{
  if (event.ctrlKey||event.defaultPrevented||!event.cancelable||event.deltaX||!event.deltaY) return;
  const strip=event.target.closest('.resource-cards');
  if (!strip||strip.scrollWidth<=strip.clientWidth) return;
  const before=strip.scrollLeft;
  const unit=event.deltaMode===1?16:event.deltaMode===2?strip.clientWidth:1;
  strip.scrollBy({left:event.deltaY*unit,behavior:'instant'});
  if (strip.scrollLeft!==before) event.preventDefault();
},{passive:false});
root.addEventListener('wheel',event=>{
  if (screen!=='run'||state.phase!=='rewards'||!state.reward.locked||panel||root.inert||
      event.ctrlKey||event.defaultPrevented||!event.deltaY||event.target.closest('.reward-deck-list')) return;
  const deck=root.querySelector('.reward-deck-list');
  if (!deck||deck.scrollHeight<=deck.clientHeight) return;
  const unit=event.deltaMode===1?16:event.deltaMode===2?deck.clientHeight:1;
  event.preventDefault();
  deck.scrollBy({top:event.deltaY*unit,behavior:'instant'});
},{passive:false});
function combatChoiceScroll(target) {
  const source=hoveredClickTarget(target)??target;
  return source.closest('.combat-choice-popup')?.querySelector('.choice-cards');
}

root.addEventListener('wheel',event=>{
  if (event.ctrlKey||event.defaultPrevented||!event.cancelable) return;
  const choices=combatChoiceScroll(event.target);
  if (!choices||choices.scrollWidth<=choices.clientWidth) return;
  const delta=event.deltaX||(choices.scrollHeight<=choices.clientHeight?event.deltaY:0);
  if (!delta) return;
  const unit=event.deltaMode===1?16:event.deltaMode===2?choices.clientWidth:1;
  event.preventDefault();
  choices.scrollBy({left:delta*unit,behavior:'instant'});
},{passive:false});

function dismissCardHoverOnScroll() {
  if (targetingHover()||(!hoverCard&&!closingCardPreviews.size)) return;
  hoverResumePoint=mousePoint??hoverPointer;
  clearCardHover();
}
root.addEventListener('scroll',dismissCardHoverOnScroll,true);
window.addEventListener('scroll',dismissCardHoverOnScroll);
window.addEventListener('resize',()=>{ if (!targetingHover()) clearCardHover(); });
window.addEventListener('blur',()=>{
  if (activeDrag?.targeted) endBoardDrag();
  if (!targetingHover()) clearCardHover();
});

function showLogPreview(section,y) {
  const preview=section.querySelector('.log-section-preview');
  if (!preview) return;
  root.querySelectorAll('.log-section-preview:popover-open').forEach(open=>{
    if (open!==preview) open.hidePopover();
  });
  if (!preview.matches(':popover-open')) preview.showPopover();
  const dock=section.closest('.adventure-log-dock');
  const container=(dock??section.closest('dialog')).getBoundingClientRect();
  const edge=dock?container.left:container.right;
  const left=Math.max(6,Math.min(edge-preview.offsetWidth-12,innerWidth-preview.offsetWidth-6));
  const above=y-preview.offsetHeight-10;
  const top=y+preview.offsetHeight+12<=innerHeight?y+10:Math.max(6,above);
  Object.assign(preview.style,{left:left+'px',top:top+'px'});
}
for (const type of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(type,event=>{
  const section=event.target.closest('.adventure-log-section');
  if (!section||event.pointerType==='touch'||section.contains(event.relatedTarget)) return;
  if (type==='pointerover'||type==='focusin') {
    showLogPreview(section,type==='pointerover'?event.clientY:event.target.getBoundingClientRect().bottom);
  } else section.querySelector('.log-section-preview:popover-open')?.hidePopover();
});
root.addEventListener('scroll',()=>{
  root.querySelector('.log-section-preview:popover-open')?.hidePopover();
},true);
function spotlightUpgradeSeries(path) {
  const face=Number(path.match(/\/assets\/face\/(\d+)/)?.[1]);
  const heroic=Object.keys(heroes).find(id=>heroes[id].face===face||heroes[id].face+1===face);
  if (heroic) return [false,true].map(upgraded=>({
    ...energyArt(heroic,upgraded),name:`${heroes[heroic].energyName} · ${upgraded?'Upgraded':'Base'}`
  }));
  const family=Object.keys(cards).filter(id=>cards[id].core);
  let start=family.find(id=>cards[id].face===face);
  if (!start) return [];
  for (let ancestor; (ancestor=family.find(id=>cards[id].next===start));) start=ancestor;
  const tiers=[];
  for (let id=start; id&&cards[id]; id=cards[id].next) tiers.push(abilityArt(id));
  return tiers.length>1?tiers:[];
}

function markSpotlightTier(path) {
  const current=gamePath(path).split('?')[0];
  for (const button of cardSpotlight.querySelectorAll('[data-spotlight-tier]')) {
    if (button.dataset.spotlightTier.split('?')[0]===current) button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  }
}

function showSpotlightHelp(help) {
  cardSpotlight.querySelectorAll('.hover-card-help,.spotlight-help-overflow').forEach(group=>group.remove());
  cardSpotlight.toggleAttribute('data-token-help',Boolean(help?.token));
  if (mobileRewards.matches&&!help?.token) return;
  if (help) cardSpotlight.insertAdjacentHTML('beforeend',hoverHelpMarkup(help));
  cardSpotlight.style.setProperty('--hover-help-color',help?.color??'#405b78');
  cardSpotlight.toggleAttribute('data-reaver-theme',help?.color===heroColors.reaver);
}

const cardGlowClasses=['card-glow-playable','card-glow-discounted','card-glow-warning','card-glow-ready'];

function showSpotlightTier(button) {
  const scene=cardInspection;
  if (!scene||scene.closing||button.hasAttribute('aria-current')) return;
  const preview=cardSpotlight;
  const path=button.dataset.spotlightTier;
  preview.querySelector(':scope > :is(.hover-card-note,.hover-card-upgrade)')?.remove();
  preview.querySelector('.discounted-cost').hidden=true;
  const image=preview.querySelector(':scope > img');
  image.classList.remove(...cardGlowClasses);
  image.src=path;
  image.alt=button.getAttribute('aria-label');
  markSpotlightTier(path);
  showSpotlightHelp(cardHoverHelp(path));
  positionCardPreview();
}

const spotlightZones='.hand,.resource-cards,.party-preview-cards,.deck-grid,.run-deck-cards,'+
  '.setup-upgrade-cards,.choice-cards,.reward-draft-mat,.tabletop-mat,.reward-add-cards,.log-section-preview,.glossary-gallery';
const spotlightFaces='.art-button[data-act="card"],[data-act="card-face"],.virtue-choice,.hero-mat[data-act="active"],.board-reward';

function spotlightCards(control) {
  const zone=control.closest(spotlightZones);
  if (!zone||!control.matches(spotlightFaces)) return [control];
  const deck=zone.matches('.run-deck-cards');
  const area=zone.closest('.combat-cards,#party-preview,#campfire-deck-preview,#glossary-results')||
    (deck&&zone.closest('.starter-deck,.run-deck,.reward-decks'))||zone;
  const selector=control.matches('.hero-mat')?'.hero-mat[data-act="active"]':
    control.matches('.board-reward')?'.board-reward':spotlightFaces;
  const skipIntentions=zone.matches('.tabletop-mat')&&!control.matches('.intention-card');
  return [...area.querySelectorAll(selector)].filter(card=>area.contains(card.closest(deck?'.run-deck-cards':spotlightZones))&&
    !(skipIntentions&&card.matches('.intention-card'))&&!card.disabled&&!card.closest('[hidden],[inert]')&&card.querySelector('img')&&card.getClientRects().length);
}

function adjacentSpotlightPile(control,direction) {
  const preview=control.closest('#party-preview:popover-open');
  const pile=direction>0&&preview?.dataset.pile==='draw'?'energyDeck':
    direction<0&&preview?.dataset.pile==='energyDeck'?'draw':null;
  return pile&&root.querySelector(`[data-preview-pile="${pile}"][data-party-hero="${preview.dataset.hero}"]:not(:disabled)`);
}

function browseSpotlight(direction) {
  const scene=cardInspection;
  if (!scene||scene.closing) return;
  const cards=spotlightCards(scene.control);
  const index=cards.indexOf(scene.control);
  if (index<0) return;
  let control=cards[index+direction];
  if (!control) {
    const pile=adjacentSpotlightPile(scene.control,direction);
    if (!pile) return;
    openPartyPreview(pile,true,false,{browsing:true});
    const faces=root.querySelectorAll('#party-preview:popover-open .party-preview-cards .art-button');
    control=direction>0?faces[0]:faces[faces.length-1];
  }
  if (!control?.isConnected) return;
  const face=control.querySelector('.enemy-card-art,.pair-ability')??control.querySelector('img');
  if (!face) return;
  control.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  showCardPreview(control,face.getAttribute('src'),{browsing:true});
}

function showCardPreview(control,path,{browsing=false}={}) {
  const submenu=control.closest('#party-preview:popover-open');
  if (submenu) {
    clearTimeout(partyPreviewTimer);
    submenu.dataset.pinned='true';
  }
  const lifted=liftedCards.get(cardHoverPreview);
  const fromHover=lifted?.clickControl===control;
  const from=fromHover?cardHoverPreview.querySelector('.hover-card-art').getBoundingClientRect():null;
  clearCardHover();
  clearCardForecast(enemyChoicePreview);
  showTrapPreview();
  closeMapPreview();
  const preview=cardSpotlight;
  const previous=browsing?cardInspection:null;
  previous?.animation?.cancel();
  previous?.subject?.classList.remove('spotlight-source-hidden');
  const host=control.closest('dialog[open]')??document.body;
  if (preview.parentElement!==host) host.append(preview);
  const image=preview.querySelector(':scope > img');
  const enemy=control.matches('.enemy-face')?control.closest('.enemy-uses-tray'):null;
  const location=control.closest('.board-location');
  const source=control.matches('img')?control:
    enemy?control.querySelector('.enemy-tray-art'):
      [...control.querySelectorAll('img')].find(art=>art.getAttribute('src')===path)??control.querySelector('img');
  const box=source?.getBoundingClientRect();
  const aspect=enemy&&box?.height&&box.width?box.width/box.height:
    source?.naturalHeight?source.naturalWidth/source.naturalHeight:0;
  const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const zenith=control.querySelector('.glossary-zenith-face');
  const subject=enemy??(zenith||control.matches('.hero-mat,.board-location > button')?control:source);
  const angle=Number.parseFloat(source?getComputedStyle(source).rotate:0)||0;
  const home={box,angle};
  const slot=source?.closest('[data-motion-slot]')?.dataset.motionSlot;
  const confirm=mobileVirtueConfirmation(control);
  const upgrade=confirm&&control.closest('.virtue-option')?.querySelector('.virtue-upgrade-face');
  const scene={enemy,aspect,subject,source,home,slot,motion,path:source?.getAttribute('src'),control,confirm,
    heightLimit:spotlightHeightLimit(path),inspectedHeroSeat:inspectedHeroSeat(control)};
  cardInspection=scene;
  const cards=confirm?[]:spotlightCards(control);
  const index=cards.indexOf(control);
  for (const arrow of preview.querySelectorAll('[data-spotlight-step]')) {
    const direction=Number(arrow.dataset.spotlightStep);
    arrow.hidden=index<0||!(cards[index+direction]||adjacentSpotlightPile(control,direction));
  }
  preview.toggleAttribute('data-spotlight-navigation',Boolean(preview.querySelector('.spotlight-arrow:not([hidden])')));
  preview.toggleAttribute('data-spotlight-motion',motion);
  preview.removeAttribute('data-spotlight-closing');
  delete preview.dataset.inspectionReady;
  preview.querySelectorAll('.tray-preview-overlay, :scope > small,.glossary-zenith-face').forEach(overlay=>overlay.remove());
  if (zenith) preview.append(zenith.cloneNode(true));
  preview.querySelector('.spotlight-upgrades,.spotlight-confirm')?.remove();
  preview.classList.remove('enemy-preview','hero-tray-preview','enemy-large','tray-has-intentions');
  if (enemy) appendTrayOverlays(preview,enemy);
  if (control.matches('.hero-mat')) appendTrayOverlays(preview,control);
  const locationTokens=location?.querySelector('.location-tokens')?.cloneNode(true);
  if (locationTokens) {
    locationTokens.classList.add('tray-preview-overlay');
    preview.append(locationTokens);
  }
  const locationHealth=control.matches('.board-location > button')&&location?.querySelector('.health')?.cloneNode(true);
  if (locationHealth) {
    locationHealth.classList.add('tray-preview-overlay');
    preview.append(locationHealth);
  }
  if (control.matches('.board-location > button')) appendLocationIntention(preview,location);
  const damage=control.matches('.intention-card')&&control.querySelector('small');
  if (damage) preview.append(damage.cloneNode(true));
  const cost=control.querySelector('.discounted-cost')?.textContent;
  const badge=preview.querySelector('.discounted-cost');
  badge.hidden=cost===undefined;
  badge.textContent=cost??'';
  preview.querySelector(':scope > :is(.hover-card-note,.hover-card-upgrade)')?.remove();
  const detail=confirm?null:hoverCardDetails(control);
  if (detail) preview.append(detail);
  for (const glow of cardGlowClasses) image.classList.toggle(glow,Boolean(source?.classList.contains(glow)));
  image.alt=control.getAttribute('aria-label')||source?.alt||'Card artwork';
  if (cost!==undefined) image.alt+=` · ${cost} Energy`;
  image.onload=positionCardPreview;
  if (source?.dataset.enemyArtVariant) image.dataset.enemyArtVariant=source.dataset.enemyArtVariant;
  else delete image.dataset.enemyArtVariant;
  image.src=enemy?source.src:gamePath(path);
  image.classList.toggle('enemy-tray-art',Boolean(enemy));
  image.toggleAttribute('data-tray-exhausted',Boolean(source?.hasAttribute('data-tray-exhausted')));
  const token=path.match(/\/assets\/token\/([a-z]+)(?:[?#]|$)/)?.[1];
  const help=token&&Object.hasOwn(tokenRules,token)?{
    token:true,below:[{title:token[0].toUpperCase()+token.slice(1),rule:tokenRules[token],art:[]}]
  }:helpForCard(control,control.querySelector('.enemy-card-art')?.getAttribute('src')??path,enemy);
  showSpotlightHelp(help);
  paintHeroTrayHelp(preview,scene.inspectedHeroSeat);
  const tiers=confirm?[]:spotlightUpgradeSeries(path);
  if (tiers.length) {
    preview.insertAdjacentHTML('beforeend',`<div class="spotlight-upgrades" role="group" aria-label="Card upgrades" style="--tier-count:${tiers.length}">${tiers.map(tier=>
      `<button type="button" class="btn art-button" data-spotlight-tier="${escape(gamePath(tier.image))}" aria-label="${escape(tier.name)}">${artImage(tier)}</button>`
    ).join('')}</div>`);
    markSpotlightTier(path);
  }
  if (confirm) preview.insertAdjacentHTML('beforeend',`<div class="spotlight-confirm">
    <button type="button" class="btn primary" data-spotlight-confirm>Confirm</button>
    <button type="button" class="btn" data-spotlight-cancel>Cancel</button>
  </div>`);
  positionCardPreview();
  document.getSelection()?.removeAllRanges();
  if (!browsing) promoteSpotlight(preview);
  if (scene.inspectedHeroSeat!==null) positionCardPreview();
  subject?.classList.add('spotlight-source-hidden');
  const reveal=()=>{
    if (cardInspection!==scene||scene.closing) return;
    scene.animation?.cancel();
    preview.dataset.inspectionReady='';
    if (upgrade) {
      const revealUpgrade=()=>{
        image.src=upgrade.src;
        image.alt=control.getAttribute('aria-label');
      };
      if (motion) {
        const flip=animateMotion(image,[{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],
          {duration:110,easing:'ease-in',fill:'forwards'});
        flip.finished.then(()=>{
          if (cardInspection!==scene||scene.closing) return flip.cancel();
          revealUpgrade();
          flip.cancel();
          animateMotion(image,[{transform:'rotateY(-90deg)'},{transform:'rotateY(0deg)'}],
            {duration:110,easing:'ease-out'});
        },()=>{});
      } else revealUpgrade();
    }
    positionSpotlightHelp();
    if (!browsing) preview.querySelector('[data-spotlight-confirm],.spotlight-upgrades button[aria-current="true"]')?.focus({preventScroll:true});
    else if (document.activeElement.matches('.spotlight-arrow[hidden]')) {
      preview.querySelector('.spotlight-arrow:not([hidden])')?.focus({preventScroll:true});
    }
  };
  if (!browsing&&motion&&box?.width&&box.height) {
    const start=spotlightPose(from??box,fromHover?0:angle);
    scene.animation=animateMotion(preview,[{transform:start},{transform:'none'}],
      {duration:80,easing:'ease-out',fill:'both'});
    scene.animation.finished.then(reveal,()=>{});
  } else reveal();
}

function spotlightPose(box,angle) {
  const centered=cardSpotlight.getBoundingClientRect();
  const sideways=Math.abs(angle)%180===90;
  const x=box.left+box.width/2-centered.left-centered.width/2;
  const y=box.top+box.height/2-centered.top-centered.height/2;
  const scaleX=(sideways?box.height:box.width)/centered.width;
  const scaleY=(sideways?box.width:box.height)/centered.height;
  return `translate(${x}px,${y}px) rotate(${angle}deg) scale(${scaleX},${scaleY})`;
}

function positionSpotlightHelp() {
  if (cardSpotlight.hasAttribute('data-token-help')) {
    for (const arrow of cardSpotlight.querySelectorAll('.spotlight-arrow')) arrow.style.removeProperty('--spotlight-gap');
    return;
  }
  if (mobileRewards.matches) return showSpotlightHelp(null);
  const preview=cardSpotlight;
  const overflow=preview.querySelector('.spotlight-help-overflow');
  if (overflow) {
    preview.append(...overflow.children);
    overflow.remove();
  }
  const groups=[...preview.querySelectorAll('.hover-card-help')];
  for (const group of groups) {
    group.hidden=false;
    group.removeAttribute('style');
  }
  const box=preview.getBoundingClientRect();
  const upgradeBox=preview.querySelector('.spotlight-upgrades')?.getBoundingClientRect();
  const below=upgradeBox?upgradeBox.bottom-box.bottom:0;
  const gap=10;
  const previous=preview.querySelector('[data-spotlight-step="-1"]:not([hidden])');
  const next=preview.querySelector('[data-spotlight-step="1"]:not([hidden])');
  const sides={outerLeft:previous?previous.offsetWidth+gap:0,outerRight:next?next.offsetWidth+gap:0};
  const placed=placeHoverHelp(preview,box,8,gap,cardDetailSpace(preview.querySelector(':scope > :is(.hover-card-note,.hover-card-upgrade)')),
    sides,below);
  const leftEdge=Math.min(box.left,...placed.filter(group=>group.direction==='left').map(group=>group.left));
  const rightEdge=Math.max(box.right,...placed.filter(group=>group.direction==='right').map(group=>group.right));
  previous?.style.setProperty('--spotlight-gap',(box.left-leftEdge+gap)+'px');
  next?.style.setProperty('--spotlight-gap',(rightEdge-box.right+gap)+'px');
  const missing=groups.filter(group=>group.hidden);
  if (!missing.length) return;
  const tray=document.createElement('div');
  tray.className='spotlight-help-overflow';
  tray.setAttribute('aria-label','More card help');
  tray.style.top=(innerHeight-box.top-8)+'px';
  if (upgradeBox) tray.style.maxHeight=Math.max(0,Math.min(150,innerHeight-upgradeBox.bottom-16))+'px';
  for (const group of missing) {
    group.hidden=false;
    group.removeAttribute('style');
    group.classList.remove('hover-help-columns');
    tray.append(group);
  }
  preview.append(tray);
}

function dismissCardPreview({immediate=false}={}) {
  const scene=cardInspection;
  if (!scene||scene.closing&&!immediate) return;
  scene.closing=true;
  const preview=cardSpotlight;
  const from=immediate?null:getComputedStyle(preview).transform;
  scene.animation?.cancel();
  delete preview.dataset.inspectionReady;
  const finish=()=>{
    scene.subject?.classList.remove('spotlight-source-hidden');
    if (cardInspection!==scene) return;
    if (preview.matches(':popover-open')) preview.hidePopover();
    if (preview.parentElement!==document.body) document.body.append(preview);
    scene.animation?.cancel();
    cardInspection=null;
  };
  if (immediate) return finish();
  let source=scene.source;
  if (!source?.isConnected&&scene.slot) {
    const slot=root.querySelector(`[data-motion-slot="${CSS.escape(scene.slot)}"]`);
    source=[...slot?.querySelectorAll('img')??[]].find(image=>image.getAttribute('src')===scene.path);
  }
  const liveBox=source?.isConnected&&source.getBoundingClientRect();
  const box=liveBox?.width&&liveBox.height?liveBox:scene.home.box;
  const angle=liveBox?Number.parseFloat(getComputedStyle(source).rotate)||0:scene.home.angle;
  if (!scene.motion||!box?.width||!box.height) return finish();
  preview.setAttribute('data-spotlight-closing','');
  scene.animation=preview.animate([{transform:from},{transform:spotlightPose(box,angle)}],
    {duration:100,easing:'ease-in',fill:'both'});
  scene.animation.finished.then(finish,finish);
}

function clearResolvedCombatChoices() {
  const choices='.target-prompt,.push-controls,.shared-effect-popup';
  for (const choice of root.querySelectorAll(choices)) choice.style.visibility='hidden';
  for (const piece of root.querySelectorAll('.piece-targetable')) piece.classList.remove('piece-targetable');
}

function clearCombatResultOverlays() {
  if (state.phase==='defeat') {
    for (const member of root.querySelectorAll('.party-combat-member')) {
      const hero=state.party[Number(member.dataset.partyHero)];
      const label=member.querySelector('[data-party-health]');
      const tab=member.querySelector('.party-pill');
      const exhausted=hero.hp<=0;
      const health=heroHealthLabel(hero.hp);
      tab.setAttribute('aria-label',tab.getAttribute('aria-label').replace(' · '+label.textContent+' · ',' · '+health+' · '));
      label.textContent=health;
      member.classList.toggle('party-exhausted',exhausted);
      if (exhausted) member.style.setProperty('--party-hero-color','#898989');
    }
  }
  clearPopup();
  dismissCardPreview({immediate:true});
  for (const popover of root.querySelectorAll(':popover-open')) popover.hidePopover();
  for (const dialog of root.querySelectorAll('dialog[open]')) dialog.close();
  for (const details of root.querySelectorAll('details[open]')) details.open=false;
  root.querySelector('[data-event-popup]')?.replaceChildren();
  // Keep the outgoing battlefield geometry for the recorded attack and death animations.
  const overlays='.board-move,.hallway-spend,.adventure-log-dock,.action-stack,.shared-hover-names,.shared-hover-detail';
  for (const overlay of root.querySelectorAll(overlays)) {
    overlay.style.visibility='hidden';
  }
}

let partyPreviewTimer,partyPreviewTrigger;

function partyPreviewControls(member) {
  if (!member) return [];
  return member.hasAttribute('data-preview-pile')?[member]:member.querySelectorAll('.party-pill,.party-counts');
}

function closePartyPreview(restoreFocus=false) {
  clearTimeout(partyPreviewTimer);
  const preview=root.querySelector('#party-preview:popover-open');
  if (!preview) return;
  if (preview.contains(hoverCard)) clearCardHover();
  const member=partyPreviewAnchor(preview);
  preview.hidePopover();
  for (const control of partyPreviewControls(member)) control.setAttribute('aria-expanded','false');
  if (restoreFocus) partyPreviewTrigger?.focus({preventScroll:true});
  partyPreviewTrigger=null;
}

function partyPreviewAnchor(preview) {
  const hero=`[data-party-hero="${preview.dataset.hero}"]`;
  return preview.dataset.pile
    ?root.querySelector(`${hero}[data-preview-pile="${preview.dataset.pile}"]`)
    :root.querySelector(`.party-member${hero}`);
}

function positionPartyPreview(preview,member=partyPreviewAnchor(preview),space) {
  if (!member) return;
  const anchor=member.getBoundingClientRect();
  const belowTop=space?.top??anchor.bottom;
  const belowSpace=(space?.bottom??innerHeight-8)-belowTop;
  const aboveSpace=space?0:anchor.top-8;
  const above=!space&&belowSpace<preview.scrollHeight&&aboveSpace>belowSpace;
  preview.style.maxHeight=Math.max(0,above?aboveSpace:belowSpace)+'px';
  preview.style.top=(above?anchor.top-preview.offsetHeight:belowTop)+'px';
  preview.style.left=Math.max(8,Math.min(anchor.left,innerWidth-preview.offsetWidth-8))+'px';
}

function openPartyPreview(member,pinned=false,focus=false,{browsing=false,trigger}={}) {
  if (!pinned&&(member?.hasAttribute('data-preview-empty')||
      !settings.hoverPiles&&member?.hasAttribute('data-preview-pile'))) return;
  clearTimeout(partyPreviewTimer);
  const preview=root.querySelector('#party-preview');
  if (!member || member.disabled || !preview || panel || activeDrag || cardSpotlightOpen()&&!browsing) return;
  const index=Number(member.dataset.partyHero);
  const pile=member.dataset.previewPile??'';
  if (preview.matches(':popover-open')) {
    const sameView=preview.dataset.hero===String(index)&&preview.dataset.pile===pile;
    if (!pinned && (sameView || preview.dataset.pinned==='true')) return;
    const same=sameView && preview.dataset.pinned==='true';
    closePartyPreview(same && focus);
    if (same) return;
  }
  preview.dataset.pinned=pinned;
  renderPartyPreview(preview,index,pile,member.dataset.partyInfo);
  preview.showPopover();
  paintPing();
  positionPartyPreview(preview);
  partyPreviewTrigger=trigger??(pile?member:member.querySelector('.party-counts')??member.querySelector('.party-pill'));
  for (const control of partyPreviewControls(member)) control.setAttribute('aria-expanded','true');
  if (focus) (preview.querySelector('.party-preview-cards button')??partyPreviewTrigger)
    .focus({preventScroll:true});
}

function renderPartyPreview(preview,index,pile,partyInfo) {
  const inPlayOnly=pile==='played';
  const actor=state.phase==='combat'?state.combat.heroes[index]:null;
  const inPlay=actor?.played??[];
  const ongoing=new Set(actor?abilitiesInPlay(actor):[]);
  const hero=state.party[index];
  const section=(label,faces,empty,css='')=>`<section class="${css}">${label?`<h3>${label}</h3>`:''}${
    faces.length?`<div class="party-preview-cards">${faces.join('')}</div>`:`<p class="sub">${empty}</p>`
  }</section>`;
  const card=(item,spent=false,ping='')=>`<div class="${spent?'party-preview-spent':''}" ${ping}>
    ${artButton(item,'card-face',{label:item.name})}
  </div>`;
  const zoneCard=(zone,entry,item,spent)=>card(item,spent,cardPingAttributes(zone,index,entry,item.name));
  const playedCards=()=>section(`${inPlayOnly?'':'In Play'}${abilityTypeCounts(inPlay)}`,
    inPlay.map(entry=>zoneCard('played',entry,entryArt(entry),!ongoing.has(entry)||abilitySpent(entry))),'No cards in play.');
  preview.dataset.pile=pile;
  preview.dataset.hero=index;
  preview.classList.toggle('party-preview-decks',!actor);
  preview.classList.add('sized-card-gallery');
  preview.innerHTML=`<div class="party-preview-head">
    <div><h2 id="${preview.id}-title">${inPlayOnly?'In-Play':combatPiles[pile]?.label??heroes[hero.id].name}</h2>
      ${pile?'':`<p class="sub">${escape(partyInfo)}</p>`}</div>
  </div>
  ${inPlayOnly?playedCards():pile?section('',sortedPileArt(visiblePileCards(pileTransfers.get(`${pile}:${index}`)?.entries??pileEntries(actor,pile))).map(item=>card(item)),'This pile is empty.')
    :actor?section('Hand',visibleCombatHand(index).map(entry=>zoneCard('hand',entry,entryArt(entry))),'No cards in hand.')
    +section(`Energy · ${energyLeft(actor)} available · ${actor.floating} floating`,
      resourceOrder(actor.energy,source=>!source.ready,energyPriority).map(({entry:source,spent})=>zoneCard('energy',source,energyArt(source.id,source.upgraded),spent)),'No Energy cards in play.')
    +(inPlay.length?playedCards():'')
    :partyDeckPreview(hero,inRoom()?online.room.teammateViews?.[index]:null,section,card)}`;
  const widestRow=Math.max(0,...[...preview.querySelectorAll('.party-preview-cards')].map(row=>row.childElementCount));
  preview.style.setProperty('--gallery-columns',galleryColumns(widestRow));
}

function partyDeckPreview(hero,teammate,section,card) {
  const loadout=teammate??hero;
  const energy=deckEnergyFaces(loadout).map(([item])=>item);
  return section(`Ability Deck · ${loadout.deck.length} cards${abilityTypeCounts(loadout.deck)}`,
    loadout.deck.map(entry=>card(entryArt(entry))),'No ability cards.','party-preview-ability')
    +section(`Energy Deck · ${energy.length} cards`,energy.map(item=>card(item)),'No Energy cards.');
}

root.addEventListener('pointerover',event=>{
  if (event.pointerType==='touch') return;
  if (event.target.closest('#party-preview')) return clearTimeout(partyPreviewTimer);
  const member=event.target.closest('[data-party-hero]');
  if (member && !member.contains(event.relatedTarget)) openPartyPreview(member);
});
root.addEventListener('pointerout',event=>{
  const region=event.target.closest('[data-party-hero], #party-preview');
  const preview=root.querySelector('#party-preview:popover-open');
  if (!region || !preview || preview.dataset.pinned==='true' || region.contains(event.relatedTarget)) return;
  if (event.relatedTarget?.closest?.('#party-preview')) return;
  clearTimeout(partyPreviewTimer);
  partyPreviewTimer=setTimeout(()=>closePartyPreview(),130);
});
let spotlightSwipe;
let swallowSpotlightClick=false;
document.addEventListener('pointerdown',()=>{swallowSpotlightClick=false;},true);
cardSpotlight.addEventListener('pointerdown',event=>{
  if (event.pointerType!=='touch'||!event.isPrimary||!mobileRewards.matches||
      !cardSpotlight.hasAttribute('data-spotlight-navigation')||event.target!==cardSpotlight.firstElementChild) return;
  spotlightSwipe={id:event.pointerId,x:event.clientX,y:event.clientY};
});
cardSpotlight.addEventListener('pointercancel',()=>{spotlightSwipe=null;});
cardSpotlight.addEventListener('pointerup',event=>{
  if (event.pointerId!==spotlightSwipe?.id) return;
  const dx=event.clientX-spotlightSwipe.x;
  const dy=event.clientY-spotlightSwipe.y;
  spotlightSwipe=null;
  if (Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.3) return;
  swallowSpotlightClick=true;
  browseSpotlight(dx<0?1:-1);
});
document.addEventListener('click',event=>{
  if (cardSpotlightOpen()) {
    const arrow=event.target.closest('#card-preview [data-spotlight-step]');
    const tier=event.target.closest('#card-preview [data-spotlight-tier]');
    if (!swallowSpotlightClick) {
      if (event.target.closest('#card-preview [data-spotlight-confirm]')&&cardInspection?.confirm&&!cardInspection.closing) {
        const {control}=cardInspection;
        const box=cardSpotlight.getBoundingClientRect();
        const face=cardSpotlight.firstElementChild;
        const upgradedFace=control.closest('.virtue-option')?.querySelector('.virtue-upgrade-face');
        const upgrade=face.src===upgradedFace?.src?face.getAttribute('src'):undefined;
        dismissCardPreview({immediate:true});
        try {
          if (control.isConnected) resolveVirtueCard(control,box,upgrade);
        } catch (problem) { error=problem.message; render(); }
      } else if (arrow) browseSpotlight(Number(arrow.dataset.spotlightStep));
      else if (tier) showSpotlightTier(tier);
      else dismissCardPreview();
    }
    swallowSpotlightClick=false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  const preview=root.querySelector('#party-preview:popover-open');
  const source=hoveredClickTarget(event.target)??event.target;
  if (!preview||source.closest('#party-preview')) return;
  const heroTab=source.closest('.top-party .party-pill');
  if (heroTab&&!preview.dataset.pile) return;
  const anchor=partyPreviewAnchor(preview);
  closePartyPreview();
  if (!heroTab&&anchor?.contains(source)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
desktopLog.addEventListener('change',()=>{
  if (screen==='run'&&logDockPinned) render();
});
window.addEventListener('resize',()=>{
  if (cardSpotlightOpen()) positionCardPreview();
  const partyPreview=root.querySelector('#party-preview:popover-open');
  if (partyPreview) positionPartyPreview(partyPreview);
  positionStackTab();
  positionSharedEffect();
  const combatChoice=root.querySelector('.combat-choice-popup > .combat-choice');
  if (combatChoice) positionCombatChoice(combatChoice);
  placeCardForecasts(enemyChoicePreview.cardForecast);
  for (const view of [enemyChoicePreview,activeDrag]) positionForecastTriggers(view);
  if (trapPreview.marker) showTrapPreview(trapPreview.marker);
  positionErrorToast();
  positionThreatDetail();
});
root.addEventListener('scroll',event=>{
  if (trapPreview.marker) showTrapPreview(trapPreview.marker);
  if (event.target.matches?.('.resource-cards,.combat-cards')) {
    for (const view of [enemyChoicePreview,activeDrag]) positionForecastTriggers(view);
  }
  if (!event.target.matches?.('.tabletop-scroll')) return;
  positionSharedEffect();
  placeCardForecasts(enemyChoicePreview.cardForecast);
  for (const view of [enemyChoicePreview,activeDrag]) positionForecastTriggers(view);
  positionThreatDetail();
},true);

function positionThreatDetail(detail=root.querySelector('.rank-threat-detail:popover-open')) {
  if (!detail) return;
  const badge=detail.parentElement.getBoundingClientRect();
  const {width,height}=detail.getBoundingClientRect();
  const inset=4;
  const left=Math.max(inset,Math.min(badge.left+(badge.width-width)/2,innerWidth-width-inset));
  const above=badge.top-height-inset;
  const top=above>=inset?above:Math.min(badge.bottom+inset,innerHeight-height-inset);
  Object.assign(detail.style,{left:left+'px',top:Math.max(inset,top)+'px'});
}

function markThreatSources(badge) {
  const detail=badge?.querySelector('.rank-threat-detail');
  const open=root.querySelector('.rank-threat-detail:popover-open');
  if (open!==detail) {
    open?.hidePopover();
    detail?.showPopover();
  }
  if (detail) positionThreatDetail(detail);
  const ids=new Set(badge?.dataset.threatSources.split(' ')??[]);
  for (const piece of root.querySelectorAll('[data-card-target]')) {
    piece.classList.toggle('threat-source',ids.has(piece.dataset.cardTarget));
  }
}
for (const type of ['pointerover','focusin','pointerout','focusout']) root.addEventListener(type,event=>{
  const badge=event.target.closest('[data-threat-sources]');
  if (!badge||mobileRewards.matches||event.pointerType==='touch'||badge.contains(event.relatedTarget)) return;
  if (type==='focusin'&&!badge.matches(':focus-visible')) return;
  const next=type==='pointerover'||type==='focusin'?badge:
    root.querySelector(type==='pointerout'?'[data-threat-sources]:focus-visible':'[data-threat-sources]:hover');
  markThreatSources(next);
});
root.addEventListener('click',event=>{
  const badge=event.target.closest('button.rank-threat');
  if (!badge||!mobileRewards.matches||cardSpotlightOpen()) return;
  markThreatSources(badge.querySelector(':popover-open')?undefined:badge);
});
document.addEventListener('pointerdown',event=>{
  if (!mobileRewards.matches) return;
  const badge=root.querySelector('.rank-threat:has(.rank-threat-detail:popover-open)');
  if (badge&&!badge.contains(event.target)) markThreatSources();
},true);

for (const type of ['pointerover','focusin','pointerout','focusout']) root.addEventListener(type,event=>{
  const choice=event.target.closest('.choice-token');
  if (!choice||event.pointerType==='touch'||choice.contains(event.relatedTarget)) return;
  const entering=type==='pointerover'||type==='focusin';
  if (type==='focusin'&&!choice.matches(':focus-visible')) return;
  const next=entering?choice:root.querySelector(type==='pointerout'?'.choice-token:focus-visible':'.choice-token:hover');
  const help=next?.querySelector('.choice-token-help');
  const open=root.querySelector('.choice-token-help:popover-open');
  if (open===help) return;
  open?.hidePopover();
  if (!help) return;
  help.showPopover();
  const anchor=next.getBoundingClientRect();
  help.style.left=`${Math.max(8,Math.min(anchor.left+(anchor.width-help.offsetWidth)/2,innerWidth-help.offsetWidth-8))}px`;
  const above=anchor.top-help.offsetHeight-6;
  help.style.top=`${above>=8?above:Math.max(8,Math.min(anchor.bottom+6,innerHeight-help.offsetHeight-8))}px`;
});

function outsideDialog(event, dialog) {
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open || event.target!==dialog) return false;
  const box = dialog.getBoundingClientRect();
  return event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom;
}


function drainLocalPlays() {
  localQueuedPlays=queuedLocalPlays();
  if (screen!=='run'||!heroTurnOpen(state)||state.combat.prompt||!localQueuedPlays.length) return;
  const {command}=localQueuedPlays.shift();
  try {
    apply(command,{fromQueue:true});
  } catch (problem) {
    error=problem.message;
    render();
    queueMicrotask(drainLocalPlays);
  }
}

function apply(command,{fromQueue=false}={}) {
  if (spectating()&&command.type!=='campfire') return;
  if (command.type==='end'&&autoReadyEnabled()&&isReady()) {
    prepareAutoReadyTurn();
    autoReadySeats.add(activeHero);
  }
  if (command.type==='enhancement') holdActivationHover(command.key);
  if (inRoom()) {
    if (['debug','undo'].includes(command.type)) return changeRoom('action',{command});
    const id=online.room.id;
    const {startedAt,phase,depth,node,combat,revision,reward}=state;
    const energy=Number.isInteger(command.index)?combat?.heroes[activeHero].energy[command.index]:null;
    const stage={startedAt,phase,depth,node:node?.id??null,round:combat?.round??null,
      locked:reward?.locked??null,revision};
    if (command.type==='pick') {
      const pair=reward?.rows?.[command.row]?.[command.col];
      stage.pair=pair?[pair.card.id,pair.card.hit,pair.virtue].join('/'):'';
    }
    if (['resolve-reward','reveal-add'].includes(command.type)) stage.tasks=reward?.tasks[activeHero]?.join('/');
    if (['choose-effect','cancel-card'].includes(command.type)&&combat?.prompt) {
      if (combat.planId) command={...command,plan:combat.planId};
      else stage.choice=effectChoiceSignature(combat.prompt);
    }
    if (online.protocol===onlineProtocol&&isProceed(command)&&!['claim','continue'].includes(command.type)) {
      const ready=online.room.ready.includes(activeHero)&&
        (command.type!=='travel'||travelVote(online.room,activeHero)===command.id);
      command={...command,ready:!ready};
    }
    const payload={command:energy?{...command,sourceKey:energy.key}:command,stage,defer:true};
    if (command.type==='play'&&(submittingCards.has(command.key)||
        online.room.stack?.queued.some(entry=>entry.cardKey===command.key))) return;
    const staged=stageOnlineCard(command);
    if (staged) sound('play');
    const settle=()=>{
      if (staged&&submittingCards.get(staged.cardKey)===staged) return submittingCards.delete(staged.cardKey);
      return false;
    };
    gameRequests=gameRequests.then(async()=>{
      try {
        while (onlineTaskFinished) await onlineTaskFinished;
        if (online.room?.id===id) await changeRoom('action',payload,staged?{settle,staged}:undefined);
      } finally {
        if (settle()&&online.room?.id===id) render();
      }
    });
    if (staged) queueMicrotask(()=>{
      if (online.room?.id===id&&submittingCards.get(staged.cardKey)===staged) render();
    });
    return gameRequests;
  }
  if (command.type==='play'&&state.combat.prompt&&heroTurnOpen(state)&&!localEndChoice) {
    const entry=state.combat.heroes[command.hero].hand.find(card=>card.key===command.key);
    if (!entry||queuedLocalPlays().some(play=>play.command.key===command.key)) return;
    const slot=`hand:${command.hero}:${command.key}`;
    const queuedFrom=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion:reduce)').matches
      ?(committedCardPose?.slot===slot?committedCardPose.box:
        root.querySelector(`[data-motion-slot="${slot}"] img`)?.getBoundingClientRect()):null;
    localQueuedPlays.push({command,item:{...entryArt(entry),id:entry.id},fight:combatIdentity(),queuedFrom});
    sound('play');
    selectedCard=null;
    render();
    document.querySelector('#announcement').textContent=`${describeCard(entry).name} queued.`;
    return;
  }
  let readyChoices;
  if (localEndChoice&&command.type==='choose-effect') {
    const plan=localEndChoice;
    if (!Object.hasOwn(plan.values,command.option)) throw Error('Choose an available option.');
    readyChoices={...plan.choices,[plan.heroic]:plan.values[command.option]};
    localEndChoice=null;
    command={type:'end'};
  }
  if (localEndChoice&&command.type==='cancel-card') {
    localEndChoice=null;
    return render();
  }
  if (localParty()&&command.type==='end'&&!isReady()&&canReady(state,activeHero,command)) {
    const plan=planEndTurn(state,activeHero,readyChoices);
    if (plan.prompt) {
      localEndChoice=plan;
      selectedCard=null;
      return render();
    }
    readyChoices=plan.choices;
  }
  checkpointRunClock();
  const before = state.phase;
  const jumping = command.type==='debug' && command.action==='jump-encounter';
  const previous = state;
  const voting=isProceed(command)&&usesReady(command);
  if (voting) {
    if (!canReady(state,activeHero,command)) throw Error('Finish your current choices before readying.');
    const next=readinessVote(localVotes,command,activeHero);
    if (command.type==='end') {
      next.endPlans={...localVotes.endPlans};
      if (next.ready.includes(activeHero)) next.endPlans[activeHero]=readyChoices;
      else delete next.endPlans[activeHero];
      if (next.ready.length===state.party.length) command={type:'end',endPlans:next.endPlans};
    }
    if (command.type==='travel') panel=null;
    if (next.ready.length<state.party.length) {
      localVotes=next.ready.length?next:{ready:[],travel:null};
      recordDecision(state,state,{type:'ready',ready:next.ready.includes(activeHero)},activeHero,localVotes);
      persist();
      if (next.ready.includes(activeHero)) {
        const nextHero=state.party.map((_,offset)=>(activeHero+offset+1)%state.party.length)
          .find(index=>!next.ready.includes(index));
        return selectActiveHero(nextHero);
      }
      return render();
    }
  }
  const rewinding=command.type==='debug'&&command.action==='previous-phase';
  const phaseCheckpoint=rewinding?phaseHistory.at(-1):undefined;
  const autoActivateEnergy=previous.party.map(()=>settings.autoActivateEnergy===true);
  state = dispatch(previous,command,{allowDebug:canDebugRun(),phaseCheckpoint,autoActivateEnergy});
  if (voting||before!==state.phase||state.combat?.prompt||previous.combat?.round!==state.combat?.round||
      ['formation-move','campfire','debug'].includes(command.type)) localVotes={ready:[],travel:null};
  else if (command.type==='pick') localVotes.ready=unchangedRewardVotes(localVotes.ready,previous,state);
  else localVotes.ready=localVotes.ready.filter(index=>index!==(command.hero??activeHero));
  recordDecision(previous,state,command,activeHero,localVotes);
  if (['victory','defeat'].includes(state.phase)) {
    pauseRunClock();
    state.finishedAt ??= Date.now();
  }
  if (command.type==='play') {
    if (!fromQueue) sound('play');
    selectedCard = null;
  }
  if (rewinding) {
    phaseHistory.pop();
    while (undoHistory.at(-1)?.revision>=phaseCheckpoint.revision) undoHistory.pop();
    removeUndoneRecap(previous);
  } else if (command.type==='cancel-card') {
    while (undoHistory.at(-1)?.revision>=previous.cardCheckpoint.revision) undoHistory.pop();
  } else {
    const {replay,...snapshot}=previous;
    undoHistory.push(snapshot);
    if (undoHistory.length>undoLimit) undoHistory.shift();
    if (before!==state.phase) {
      phaseHistory.push(snapshot);
      if (phaseHistory.length>undoLimit) phaseHistory.shift();
    }
  }
  if (rewinding) {
    localQueuedPlays=[];
    stopRunCombatMotion();
    clearPopup();
  } else presentEvents(previous,before!==state.phase||jumping||command.type==='cancel-card');
  if (before!==state.phase||previous.combat?.round!==state.combat?.round||jumping) {
    localEndChoice=null;
      activePing=null;
  }
  if (before !== state.phase || jumping) {
    panel = null;
    pendingXPlay=null;
    if (!debugPile(state,debugView.hero,debugView.zone)) debugView.zone = 'deck';
    activeHero = 0;
    selectedTask = null;
    selectedCard = null;
  }
  persist();
  if (!pendingBattleResult) announceRunLog(command.type==='cancel-card'?'Card action canceled.':state.log[0] ?? '');
  const rewardStep=command.type==='pick'?{type:'claim'}:command.type==='resolve-reward'?{type:'continue'}:null;
  const seat=activeHero;
  const nextHero=rewardStep&&localParty()&&command.hero===seat&&
      !canReady(previous,seat,rewardStep)&&canReady(state,seat,rewardStep)
    ?state.party.map((_,offset)=>(seat+offset+1)%state.party.length).find(index=>!canReady(state,index,rewardStep))
    :undefined;
  if (nextHero!==undefined&&!pendingRewardMotion) return selectActiveHero(nextHero);

  const run=state;
  render({focusHeading:before !== state.phase || jumping || command.type==='claim'});
  if (nextHero!==undefined) {
    const switchHero=()=>{
      if (screen==='run'&&state===run&&activeHero===seat) selectActiveHero(nextHero);
    };
    if (activeRewardMotion) activeRewardMotion.finished.then(switchHero);
    else switchHero();
  }
  if (localQueuedPlays.length) queueMicrotask(drainLocalPlays);
}
const canAbandonRun=()=>screen==='run'&&state&&!terminalRun(state)&&canLead();
function abandonRun() {
  if (!canAbandonRun()||panel!=='abandon-run') return;
  if (inRoom()) return changeRoom('close',{abandon:true});
  pauseRunClock();
  if (state.sandbox) {
    clearSandboxSave();
    state=restoreOfflineSave();
  } else {
    const abandoned={...state,finishedAt:Date.now()};
    localStorage.removeItem(offlineSaveKey(offlineOwner));
    recordOfflineRun(abandoned,'abandoned');
    state=null;
    saveIssue=false;
    undoHistory=[];
    phaseHistory=[];
  }
  localQueuedPlays=[];
  localEndChoice=null;
  localVotes={ready:[],travel:null};
  clearPopup();
  panel=null;
  menuSection=null;
  screen='menu';
  render({focusHeading:true});
}
function canCancelCard() {
  return screen==='run' && !panel && !spectating() && state?.phase==='combat' &&
    (selectedCard!==null || localEndChoice!==null || Boolean(state.combat.prompt?.cancelable&&state.cardCheckpoint));
}
function cancelCard() {
  if (!canCancelCard()) return;
  const cancelTargeting=selectedCard!==null;
  selectedCard = null;
  if ((state.combat.prompt||localEndChoice)&&!cancelTargeting) apply({type:'cancel-card'});
  else render();
}
function removeUndoneRecap(run) {
  if (!run.sandbox&&terminalRun(run)) {
    const id=summarizeRun(run,'offline').id;
    syncOfflineRecap(offlineOwner,{id,finishedAt:run.finishedAt??Date.now()},true);
    removeStoredRun(offlineOwner,id).catch(()=>{});
    try { localStorage.setItem(historyKey(),JSON.stringify(savedRuns().filter(entry=>entry.id!==id))); } catch {}
  }
}

function undo() {
  if (spectating()) return;
  if (inRoom() || !undoHistory.length) return;
  localQueuedPlays=[];
  pauseRunClock();
  const elapsedMs = state.elapsedMs;
  const previous=state;
  removeUndoneRecap(previous);
  state = {...undoHistory.pop()};
  holdRewardAdvanceAfterUndo(state);
  while (phaseHistory.at(-1)?.revision>=state.revision) phaseHistory.pop();
  restoreBattleState(state);
  localVotes={ready:[],travel:null};
  localEndChoice=null;
  state.elapsedMs = elapsedMs;
  trackPhaseTiming(previous,state);
  recordDecision(previous,state,{type:'undo'},activeHero);
  clearPopup();
  selectedTask = null;
  selectedCard = null;
  debugError = '';
  if (!debugPile(state,debugView.hero,debugView.zone)) debugView.zone = 'deck';
  persist();
  render();
  showUndoNotice(online.user?.displayName||online.user?.name||'Local player');
  root.querySelector('[data-act="undo"]:not(:disabled)')?.focus({preventScroll:true});
}

root.addEventListener('error',event=>{
  if (event.target.matches('.enemy-tray-art')) event.target.closest('.enemy-piece').classList.remove('enemy-uses-tray');
},true);
root.addEventListener('click', event => {
  const mapCard=event.target.closest('img.map-card[data-map-preview="card"]');
  if (mapCard) return showCardPreview(mapCard,mapCard.getAttribute('src'));
  const hovered=hoveredClickTarget(event.target);
  const control = event.target.closest('[data-act]')??hovered;
  if (!control || control.disabled) return;
  const { act, val } = control.dataset;
  if (act==='mute-all') {
    settings.muteAll=!settings.muteAll;
    const speaker=root.querySelector('.title-sound');
    if (speaker) speaker.dataset.muted=String(settings.muteAll);
    control.setAttribute('aria-pressed',String(settings.muteAll));
    control.title=settings.muteAll?'Unmute all sound':'Mute all sound';
    setAudioSettings(settings);
    persistSettings();
    return;
  }
  if (!['card-face','card','activate','play','target','energy','task','resolve','reward-pair','drop-reward','formation-rank','downgrade'].includes(act))
    sound(buttonSound(act));
  const art=event.target.closest('img');
  const rewardArt=art??(hovered===control?liftedCards.get(cardHoverPreview)?.card:null);
  const rewardFace=act==='reward-pair'&&control.matches('.board-reward')&&
    !rewardArt?.classList.contains('pair-virtue')&&(rewardArt||mobileRewards.matches);
  const heroFace=act==='active'&&control.matches('.hero-mat')&&art;
  if (act==='card-face'||act==='card'||rewardFace||heroFace) {
    const face=control.querySelector('.enemy-card-art')??(heroFace?control.querySelector('img'):rewardFace?rewardArt:art)
      ??control.querySelector('.pair-ability, img');
    if (face) showCardPreview(control,face.getAttribute('src'));
    return;
  }
  if (act==='pin-error') {
    toastPinned=true;
    clearTimeout(toastTimer);
    control.setAttribute('aria-pressed','true');
    control.setAttribute('aria-label',toastMessage);
    return;
  }
  if (act==='dismiss-error') return dismissErrorToast();
  if (!toastPinned) error = '';
  try {
    if (act==='map-zoom') {
      const map=control.parentElement.querySelector('[data-map-scroll]');
      const mat=map.firstElementChild;
      const x=(map.scrollLeft+map.clientWidth/2-mat.offsetLeft)/mat.offsetWidth;
      const y=(map.scrollTop+map.clientHeight/2-mat.offsetTop)/mat.offsetHeight;
      closeMapPreview();
      const scales=mobileRewards.matches?boardZoomScales:desktopMapZoomScales;
      const zoom=mapZoom=scales[(scales.indexOf(mapZoom)+1)%scales.length];
      map.style.setProperty('--map-zoom',zoom);
      map.scrollTo(mat.offsetLeft+x*mat.offsetWidth-map.clientWidth/2,mat.offsetTop+y*mat.offsetHeight-map.clientHeight/2);
      control.querySelector('small').textContent=`${zoom}×`;
      control.setAttribute('aria-label',`Map zoom, ${zoom} times. Activate to cycle.`);
      return;
    }
    if (act==='ready-reminder') {
      if (!isReady()) return;
      if (inRoom()) return changeRoom('ping',{target:'ready-reminder'});
      sound('ping',2);
      flashReadyReminder();
      return;
    }
    if (act==='battlefield-zoom') {
      const table=root.querySelector('#combat-tabletop');
      const center=(table.scrollLeft+table.clientWidth/2)/table.scrollWidth;
      const zoom=boardZoomScales[(boardZoomScales.indexOf(battlefieldZoom())+1)%boardZoomScales.length];
      if (mobileRewards.matches) mobileBattlefieldZoom=zoom;
      else desktopBattlefieldZoom=zoom;
      const field=table.closest('.battlefield');
      field.classList.toggle('battlefield-zoomed',zoom>1);
      field.style.setProperty('--battlefield-zoom',zoom);
      control.querySelector('small').textContent=`${zoom}×`;
      control.setAttribute('aria-label',`Battlefield zoom, ${zoom} times. Activate to cycle.`);
      table.scrollLeft=center*table.scrollWidth-table.clientWidth/2;
      positionSharedEffect();
      return;
    }
    if (act==='rewards-zoom') {
      const table=root.querySelector('main.rewards:not(.reward-draft-outgoing) #rewards-tabletop');
      if (!table) return;
      const frame=table.querySelector('.reward-draft-frame');
      const centerX=(table.scrollLeft+table.clientWidth/2-frame.offsetLeft)/frame.offsetWidth;
      const centerY=(table.scrollTop+table.clientHeight/2-frame.offsetTop)/frame.offsetHeight;
      const scales=mobileRewards.matches?boardZoomScales:desktopRewardsScales;
      const zoom=rewardsZoom=scales[(scales.indexOf(rewardsZoom)+1)%scales.length];
      table.toggleAttribute('data-reward-zoomed',zoom>1);
      table.style.setProperty('--reward-zoom',zoom);
      table.scrollTo(frame.offsetLeft+centerX*frame.offsetWidth-table.clientWidth/2,
        frame.offsetTop+centerY*frame.offsetHeight-table.clientHeight/2);
      const hint=table.querySelector('.reward-draft-instruction');
      hint.textContent=zoom>1?'Pan from the open board. Drag pairs to the middle.':hint.dataset.dropLabel;
      hint.removeAttribute('data-hint-dismissed');
      hint.style.setProperty('--reward-hint-offset','0ms');
      const hintMotion=hint.getAnimations()[0];
      if (hintMotion) hintMotion.currentTime=0;
      control.querySelector('small').textContent=`${zoom}×`;
      control.setAttribute('aria-label',`Rewards board zoom, ${zoom} times. Activate to cycle.`);
      return;
    }
    if (control.hasAttribute('data-preview-pile')) return openPartyPreview(control,true,event.detail===0);
    if (act==='party-preview') return openPartyPreview(control.closest('[data-party-hero]'),true,event.detail===0);
    if (act.startsWith('online-')) return onlineClick(act,val);
    if (act === 'menu') {
      online.joinChoice=null;
      if (playtestHistoryView) return location.assign('/');
      const outcome=screen==='run'?state?.phase:screen==='stats'?currentRunRecap?.outcome:null;
      const ending=['victory','defeat'].includes(outcome)?outcome:null;
      resultRecapOrigin=null;
      localEndChoice=null;
      if (online.room) leaveRoomView();
      if (state?.sandbox) {
        pauseRunClock();
        clearSandboxSave();
        state=restoreOfflineSave();
      }
      sandboxChoicePending=false;
      sandboxSetup=false;
      if (screen==='online') {
        online.invite='';
        online.hosting=false;
        online.resuming=false;
        const url=new URL(location.href);
        url.searchParams.delete('online');
        url.searchParams.delete('host');
        url.searchParams.delete('room');
        history.replaceState(null,'',url);
      }
      clearPopup(); activePing=null; screen='menu'; panel=null; menuSection=null; replaceAdventurePending=false;
      return render({focusHeading:true,ending});
    }
    if (act==='menu-expand') {
      const previous=control.getBoundingClientRect();
      const motion=!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      const opening=menuSection!==val, fadeDuration=220;
      document.querySelector('.menu-button-overlay')?.remove();
      if (motion&&opening) fadeMenuButtonsOut(control,fadeDuration);
      replaceAdventurePending=false;
      sandboxChoicePending=false;
      sandboxSetup=false;
      menuSection=opening?val:null;
      if (menuSection==='start') {
        setup=[];
        syncSetupDifficulty=true;
        adventureMode=offlineDownload?'offline':null;
        adventureSeed='';
        playerCount=1;
        setupSeat=0;
      }
      render();
      if (menuSection==='join') void refreshListedLobbies();
      const expander=root.querySelector(`[data-act="menu-expand"][data-val="${val}"]`);
      expander?.focus({preventScroll:true});
      if (expander&&motion) {
        const position=expander.getBoundingClientRect();
        const offset=previous.top-position.top;
        const travel=Math.abs(offset)>1?310:0;
        if (travel) animateMotion(expander,[{translate:`0 ${offset}px`,zIndex:3},{translate:'0 0',zIndex:3}],
          {duration:travel,easing:'cubic-bezier(.2,.7,.25,1)'});
        const fadeIn=[{opacity:0},{opacity:1}];
        if (opening) {
          animateMotion(root.querySelector('#'+expander.getAttribute('aria-controls')),fadeIn,
            {duration:180,delay:Math.max(travel,fadeDuration),fill:'both',easing:'ease-out'});
        } else for (const button of otherMenuButtons(expander)) {
          button.inert=true;
          const fade=animateMotion(button,fadeIn,{duration:fadeDuration,delay:travel,fill:'backwards',easing:'ease-out'});
          fade.finished.then(()=>{button.inert=false;},()=>{button.inert=false;});
        }
      }
      return;
    }
    if (act==='menu-mode') {
      replaceAdventurePending=false;
      sandboxChoicePending=false;
      adventureMode=val;
      if (val==='online'&&!localHostingOnly&&online.user&&!websiteHosting()) return onlineOperation(async()=>{
        receiveRoom(await onlineRequest('session'));
        await startOnlineFromMenu();
      });
      return render();
    }
    if (act==='glossary') {
      screen='glossary';
      panel=null;
      glossaryTab='all';
      glossaryQuery='';
      return render({focusHeading:true});
    }
    if (act==='glossary-tab'&&screen==='glossary') return selectGlossaryTab(val);
    if (act==='stats-history') {
      const bounds=control.getBoundingClientRect();
      const history=event.detail>0&&event.clientX>=bounds.left+bounds.width/2;
      return openStatsHistory({startTab:history?'history':'stats'});
    }
    if (act==='run-recap') return openStatsHistory({fromResult:true});
    if (act==='result-recap-back'&&resultRecapOrigin) {
      const origin=resultRecapOrigin;
      resultRecapOrigin=null;
      state=origin.run;
      activeHero=origin.activeHero;
      spectatedHero=origin.spectatedHero;
      if (origin.room) {
        online.room=origin.room;
        const url=new URL(location.href);
        url.searchParams.set('room',origin.room.id);
        history.replaceState(null,'',url);
        scheduleRoomPoll();
      }
      screen='run';
      panel=null;
      return render({focusHeading:true});
    }
    if (act==='stats-run') {
      historyTab='history';
      historyListPosition={scroll:window.scrollY,top:control.getBoundingClientRect().top};
      selectedRun=val;
      const run=selectedHistoryRun();
      recapSeat=run&&statsFilter.mode!==allOnlineMode?onlineAccountSeat(run):null;
      recapDeckSeat=null;
      recapRewardsSeat=null;
      return render({focusHeading:true});
    }
    if (act==='recap-seat') {
      const run=selectedHistoryRun();
      if (run?.detail&&(val==='party'||run.party[Number(val)])) recapSeat=val==='party'?null:Number(val);
      render();
      root.querySelector('[data-act="recap-seat"][aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if (act==='recap-hero-tab'||act==='combat-aspect-tab'||act==='region-tab') return selectRecapTab(control);
    if (act==='recap-jump') return jumpToRecapSection(val);
    if (act==='page-scroll-top') {
      recapJump=null;
      window.scrollTo({top:0,left:0,behavior:settings.reduceAnimations||menuMotionPreference.matches?'instant':'smooth'});
      return;
    }
    if (act==='stats-all') {
      const id=selectedRun, position=historyListPosition;
      historyTab='history';
      selectedRun=null;
      historyListPosition=null;
      render({focusHeading:!position});
      if (position) {
        const row=root.querySelector(`[data-act="stats-run"][data-val="${CSS.escape(id)}"]`);
        const scroll=row?window.scrollY+row.getBoundingClientRect().top-position.top:position.scroll;
        row?.focus({preventScroll:true});
        window.scrollTo(0,scroll);
      }
      return;
    }
    if (act==='stats-tab') return selectStatsTab(val);
    if (act==='stats-filter-toggle') {
      const controls=root.querySelector('#stats-filter-controls');
      controls.hidden=!controls.hidden;
      control.setAttribute('aria-expanded',String(!controls.hidden));
      return;
    }
    if (act==='stats-sort') {
      const [sortKind,sort]=val.split(':');
      const column=control.closest('th');
      updateStatsSort(sortKind,sort,column?column.getAttribute('aria-sort')==='descending':control.getAttribute('aria-pressed')!=='true');
      render();
      root.querySelector(`[data-act="stats-sort"][data-val="${CSS.escape(val)}"]`)?.focus({preventScroll:true});
      return;
    }
    if (act==='stats-export') return exportStats();
    if (act==='erase-run'&&online.user?.developer===true&&selectedHistoryRun()&&!selectedHistoryRun().imported) {
      eraseRunError='';
      panel='erase-run';
      return render();
    }
    if (act==='confirm-erase-run') return eraseSelectedHistoryRun();
    if (act==='run-replay') return openRunReplay();
    if (act==='stats-import') return root.querySelector('[data-run-import]').click();
    if (act==='replay-exit') {
      runReplay=null; screen='stats'; panel=null;
      return render({focusHeading:true});
    }
    if (act==='replay-back'||act==='replay-forward') return moveReplay(replayStep+(act==='replay-back'?-1:1));
    if (act==='reuse-seed') {
      resultRecapOrigin=null;
      if (online.room) leaveRoomView();
      setup=[]; playerCount=1; setupSeat=0;
      syncSetupDifficulty=true;
      adventureSeed=val; adventureMode=offlineDownload?'offline':null;
      panel=null; screen='players'; replaceAdventurePending=false; sandboxChoicePending=false; sandboxSetup=false;
      return render({focusHeading:true});
    }
    if (act==='adventure-mode') { adventureMode=val; replaceAdventurePending=false; sandboxChoicePending=false; return render(); }
    if (act==='player-count') {
      playerCount=Number(val);
      if (setup.length!==playerCount) { setup=[]; setupSeat=0; }
      return render();
    }
    if (act==='confirm-adventure'&&adventureMode==='online'&&localHostingOnly) return root.querySelector('a[href="lomserver://host"]')?.click();
    if (act==='confirm-adventure'&&adventureMode==='online') return onlineClick('online-host');
    if (act==='new-cancel') {
      replaceAdventurePending=false;
      render();
      const countAction=screen==='menu'?'menu-player-count':'player-count';
      root.querySelector(`[data-act="${countAction}"][data-val="${playerCount}"]`)?.focus();
      return;
    }
    if (['confirm-adventure','menu-player-count','new-confirm','choose-sandbox','choose-standard'].includes(act)) {
      const choseType=act==='choose-sandbox'||act==='choose-standard';
      if (choseType&&(!sandboxChoicePending||!mayStartSandbox())) return;
      if (act==='new-confirm'&&!replaceAdventurePending) return;
      if (act==='menu-player-count') {
        playerCount=Number(val);
        if (setup.length!==playerCount) { setup=[]; setupSeat=0; }
      }
      if (!choseType&&act!=='new-confirm'&&mayStartSandbox()) {
        replaceAdventurePending=false;
        sandboxChoicePending=true;
        render();
        root.querySelector('#sandbox-choice')?.focus();
        return;
      }
      sandboxChoicePending=false;
      sandboxSetup=act==='choose-sandbox';
      if (!sandboxSetup&&act!=='new-confirm'&&state&&!terminalRun(state)) {
        replaceAdventurePending=true;
        render();
        root.querySelector('#replace-adventure')?.focus();
        return;
      }
      replaceAdventurePending=false;
      if (setup.length!==playerCount) setup=Array.from({length:playerCount},()=>null);
      screen='setup';
      panel=null;
      return render({focusHeading:true});
    }
    if (act==='setup-seat') {
      setupSeat=Number(val);
      return render({focusHeading:true});
    }
    if (act==='setup-standard') {
      setSetupModifiers(setupSeat,[]);
      render();
      root.querySelector('[data-act="setup-standard"]')?.focus({preventScroll:true});
      return;
    }
    if (act==='choose-players') {
      screen = menuSection==='start'?'menu':'players';
      return render({focusHeading:true});
    }
    if (act==='rebind-key') {
      rebindingKey = val;
      render();
      root.querySelector(`[data-act="rebind-key"][data-val="${val}"]`)?.focus();
      return;
    }
    if (act==='reset-key') {
      assignKeybind(val,defaultKey(val));
      return finishKeybind(val+'Alt',defaultKey(val+'Alt'));
    }
    if (act === 'resume') {
      screen='run'; activeHero=0; selectedTask=null; selectedCard=null;
      replaceAdventurePending=false;
      prepareRunResume();
      return render({focusHeading:true});
    }
    if (act==='activate-resource') return apply(resourceActivation(control.closest('[data-drag-activate]')));
    if (act==='activate-resource-energy') return apply({type:'activate',hero:activeHero,index:Number(val),energyOnly:true});
    if (act==='map-view') {
      if (state.phase==='map') {
        root.querySelector('main [data-map-scroll]').focus({preventScroll:true});
        return;
      }
      panel = act;
      return render();
    }
    if (act==='campfire-reminder-dismiss') {
      campfireReminder.dismiss(state,campfireReminderOptions().scope,heroHP);
      showCampfireReminder=false;
      closeCampfireReminderOverlay();
      control.closest('.campfire-reminder')?.remove();
      root.querySelector('[data-map-scroll="route"]')?.focus({preventScroll:true});
      return;
    }
    if (act==='campfire-reminder-view') {
      if (campfireReminder.shouldShow(state,campfireReminderOptions())) root.querySelector('.map-campfire')?.click();
      return;
    }
    if (act==='map-campfire') {
      if (activeCampfireUse||control.getAttribute('aria-disabled')==='true') return;
      return startCampfireUse(state.party.map(({hp})=>({before:hp,after:hp})),{
        origin:control,reduced:settings.reduceAnimations||matchMedia('(prefers-reduced-motion: reduce)').matches,
        restAvailable:()=>campfireNeedsHealing(state),
        onRest:async()=>{
          const scene=activeCampfireUse;
          const party=state.party;
          scene.resting=true;
          try {
            await apply({type:'campfire'});
            if (!state?.campfire) throw Error(error||'The party could not rest. Try again.');
            return party.map(({hp},index)=>campfireHealingChange(state.party[index],hp));
          } finally {
            scene.resting=false;
          }
        }
      });
    }
    if (act==='debug') {
      if (!canDebugRun()) return;
      debugView.hero = activeHero;
      debugView.zone = debugPile(state,activeHero,'hand') ? 'hand' : 'deck';
      debugView.filter = '';
      debugError = '';
      panel = 'debug';
      return render();
    }
    if (act==='undo') return undo();
    if (act==='debug-tab') {
      debugView.tab = val;
      debugError = '';
      render();
      root.querySelector(`[data-act="debug-tab"][data-val="${val}"]`)?.focus({preventScroll:true});
      return;
    }

    if (act==='upgrades') { panel=act; return render(); }
    if (act==='deck') {
      deckHero=activeHero;
      panel=act;
      render();
      if (val==='energy') root.querySelector('#deck-energy')?.focus();
      return;
    }
    if (act==='deck-hero') { deckHero=Number(val); return render(); }
    if (act==='shared-deck') {
      sharedDeckOpener=val;
      [sharedDeck,sharedDeckZone]=val.split(':');
      panel=act;
      return render();
    }
    if (act==='shared-deck-zone') {
      sharedDeckZone=val;
      render();
      root.querySelector('[data-act="shared-deck-zone"][aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    if (act==='log'&&desktopLog.matches&&logDockPinned) {
      logDockOpen=!logDockOpen;
      return render();
    }
    if (act==='log-pin'||act==='log-popout'||act==='log-hide') {
      logDockPinned=act!=='log-popout';
      logDockOpen=act==='log-pin';
      panel=act==='log-popout'?'log':null;
      render();
      if (act==='log-pin') root.querySelector('.log-dock-body')?.focus({preventScroll:true});
      if (act==='log-hide') root.querySelector('[data-act="log"]')?.focus({preventScroll:true});
      return;
    }
    if (['settings','log','rulebook','reference'].includes(act)) { panel = act; return render(); }
    if (act==='log-preview') {
      const section=control.closest('.adventure-log-section');
      const preview=section.querySelector('.log-section-preview');
      if (preview.matches(':popover-open')&&event.pointerType==='touch') preview.hidePopover();
      else showLogPreview(section,control.getBoundingClientRect().bottom);
      return;
    }
    if (act==='reference-jump') {
      const heading=root.querySelector('#reference-'+CSS.escape(val));
      if (heading) {
        const body=heading.closest('.large-dialog-body');
        const jumps=body.querySelector('.reference-jumps');
        body.scrollTop+=heading.getBoundingClientRect().top-jumps.getBoundingClientRect().bottom-8;
        heading.focus({preventScroll:true});
      }
      return;
    }
    if (act==='mods'&&canUseMods()&&(['menu','stats','glossary'].includes(screen)||screen==='run'&&panel==='settings'&&!terminalRun(state))) {
      panel=act;
      return render();
    }
    if (act==='mods-choose') return chooseModsFolder();
    if (act==='mods-open') return openModsFolder();
    if (act==='mods-reload') return reloadModsFolder();
    if (act==='mods-toggle'&&panel==='mods'&&canUseMods()&&!modLibrary.busy&&modLibrary.mods.some(mod=>mod.id===val)) {
      if (modLibrary.enabled.has(val)) modLibrary.enabled.delete(val);
      else modLibrary.enabled.add(val);
      return refreshEnabledMods();
    }
    if (act==='patch-notes') {
      patchNotesFromSettings = panel==='settings';
      panel = act;
      return render();
    }
    if (act==='abandon-run'&&canAbandonRun()) {
      panel=act;
      return render();
    }
    if (act==='confirm-abandon-run') return abandonRun();
    if (act === 'close') return closePanel();
    if (act==='random-heroes'&&screen==='setup'&&localMultiHeroSetup()) {
      const available=Object.keys(heroes);
      const sharedModifiers=syncSetupDifficulty?sharedSetupModifiers():null;
      setup=Array.from({length:playerCount},(_,seat)=>({
        id:available.splice(Math.floor(Math.random()*available.length),1)[0],
        mentor:null,
        modifiers:[...(sharedModifiers??setup[seat]?.modifiers??[])]
      }));
      if (playerCount===2) {
        setup.forEach((entry,seat)=>{
          const mentors=mentorChoices(seat);
          entry.mentor=mentors[Math.floor(Math.random()*mentors.length)];
        });
      }
      return render();
    }
    if (act === 'hero' || act === 'random-hero') {
      const random = act==='random-hero';
      const available = Object.keys(heroes).filter(id=>!setup.some((entry,index)=>index!==setupSeat&&entry?.id===id));
      const unreserved=available.filter(id=>!setup.some((entry,index)=>index!==setupSeat&&entry?.mentor===id));
      const heroIds=unreserved.length?unreserved:available;
      const id = random?heroIds[Math.floor(Math.random()*heroIds.length)]:val;
      const previous = setup[setupSeat];
      if (!random&&previous?.id===id) return;
      const modifiers=localMultiHeroSetup()&&syncSetupDifficulty?sharedSetupModifiers():previous?.modifiers??[];
      setup[setupSeat]={id,mentor:null,modifiers:[...modifiers]};
      if (playerCount<=2) {
        for (const entry of setup) if (entry?.mentor===id) entry.mentor=null;
        const mentors=mentorChoices(setupSeat);
        setup[setupSeat].mentor=random?mentors[Math.floor(Math.random()*mentors.length)]:
          mentors.includes(previous?.mentor)?previous.mentor:mentors[0];
      }
      return render();
    }
    if (act === 'choose-mentor') {
      if (setup[setupSeat].mentor===val) return;
      setup[setupSeat].mentor=val;
      return render();
    }
    if (act === 'begin') {
      if (sandboxSetup&&!mayStartSandbox()) return;
      const seed=parseSeed(adventureSeed);
      const next=createRun(setup,seed??crypto.getRandomValues(new Uint32Array(1))[0],gameVersion);
      if (sandboxSetup) next.sandbox=true;
      else if (state) {
        try { recordOfflineRun(state,terminalRun(state)?state.phase:'abandoned'); } catch {}
      }
      sandboxSetup=false;
      state = next;
      state.device=currentRunDevice();
      localVotes={ready:[],travel:null};
      state.startedAt = Date.now();
      state.elapsedMs = 0;
      startReplay(state);
      undoHistory.length = 0;
      phaseHistory.length = 0;
      Object.assign(debugView,{hero:0,zone:'hand',target:'hero',filter:''});
      activeHero = 0; selectedTask = null; selectedCard = null;
      pendingRewardDeal=true;
      pendingPhaseIntro=actPhaseIntro(state);
      screen = 'run'; persist(); return render({focusHeading:true});
    }
    if (act === 'active') {
      if (!control.matches('.top-party .party-pill')) return selectActiveHero(Number(val));
      if (control.getAttribute('aria-disabled')==='true') return;
      const index=Number(val);
      const preview=root.querySelector('#party-preview:popover-open');
      const keepPreview=preview?.dataset.pile==='';
      const pinned=preview?.dataset.pinned==='true';
      if (index===displayedHero()) {
        if (keepPreview&&preview.dataset.hero===val) return closePartyPreview();
        return openPartyPreview(control.closest('[data-party-hero]'),true,event.detail===0,{trigger:control});
      }
      cycleHeroView(index);
      if (keepPreview) {
        const member=root.querySelector(`.party-member[data-party-hero="${index}"]`);
        openPartyPreview(member,pinned);
      }
      return;
    }
    if (act==='advance-rewards'&&(state.party.length===1||state.reward?.manualAdvance)) {
      const type=completedRewardAction(state);
      if (type) return apply({type});
    }
    if (act==='reward-pair') {
      const [row,col]=val.split(',').map(Number);
      return sendRewardDrop({row,col});
    }
    if (act==='drop-reward'&&keyboardReward) {
      const reward=keyboardReward;
      keyboardReward=null;
      reward.zone.hidden=true;
      return sendRewardDrop(reward);
    }
    if (act==='filter-reward-type') {
      const hero=displayedHero();
      if (rewardTypeFilters.get(hero)===val) rewardTypeFilters.delete(hero);
      else rewardTypeFilters.set(hero,val);
      return render();
    }
    if (act === 'task') {
      const index=Number(val);
      if (selectedTask===index) {
        sound('back');
        selectedTask=null;
        render();
        root.querySelector(`[data-act="task"][data-val="${index}"]`)?.focus({preventScroll:true});
        return;
      }
      const virtue=state.reward.tasks[activeHero][index];
      const focus=event.detail===0;
      selectedTask=index;
      if (virtue==='Add' && state.reward.add===null) {
        sound('confirm');
        return Promise.resolve(apply({type:'reveal-add',hero:activeHero,task:index})).then(()=>goToRewardSection('add',{focus}));
      }
      const options=rewardOptions(state,activeHero,virtue);
      if (virtue==='Add'||options.length) {
        sound('confirm');
        render();
        goToRewardSection(virtue==='Add'?'add':options.some(choice=>choice.key.startsWith('c-'))?'ability':'energy',{focus});
        return;
      }
      selectedTask=null;
      return apply({type:'resolve-reward',hero:activeHero,task:index});
    }
    if (act==='resolve') {
      if (mobileVirtueConfirmation(control)) return showCardPreview(control,control.querySelector('img').getAttribute('src'));
      return resolveVirtueCard(control);
    }
    if (act === 'formation-rank') return apply({type:'formation-move',hero:activeHero,slot:Number(val)});
    if (act === 'confirm-formation') return apply({type:'confirm-formation'});
    if (act==='travel'&&canReady(state,activeHero,{type:'travel',id:val})&&!control.querySelector('.map-face-back')&&!document.querySelector('.map-creation')) {
      if (mobileRewards.matches) return openMapPreview(control,{travel:true});
      return apply({type:'travel',id:val});
    }
    if (act==='confirm-map-travel') {
      const valid=mapPreviewControl?.dataset.val===val&&canReady(state,activeHero,{type:'travel',id:val});
      closeMapPreview();
      if (valid) return apply({type:'travel',id:val});
      return;
    }
    if (act==='view-map-hex'&&mobileRewards.matches&&control.dataset.mapPreview==='hex') return openMapPreview(control);
    if (act === 'move') { selectedCard = null; return apply({type:'move',hero:activeHero,slot:Number(val)}); }
    if (act==='activate-energy') return apply({type:act,hero:activeHero});
    if (['lose-relic','downgrade'].includes(act)) return apply({type:act,hero:activeHero,index:Number(val)});
    if (act === 'hallway') return apply({type:act,hero:activeHero});
    if (act==='confirm-hand-choice'&&state.combat.prompt?.handLimit) return submitEffectSelection(control);
    if (act === 'effect') return (state.combat.prompt?.effectCount||control.matches('.hand-choice,.resource-choice'))?
      selectEffectOption(Number(val),control):apply({type:'choose-effect',option:Number(val)});
    if (act === 'end') { selectedCard = null; return apply({type:'end'}); }
    if (act==='adjust-x-payment'&&pendingXPlay) {
      const max=maximumX(state.combat.heroes[pendingXPlay.hero]);
      const amount=Math.max(0,Math.min(max,Math.min(max,pendingXPlay.amount)+Number(val)));
      pendingXPlay.amount=amount;
      control.form.querySelector('output').value=`${amount} Energy`;
      control.form.querySelector('.x-payment-forecast').innerHTML=xPaymentForecast(pendingXPlay,amount);
      positionCombatChoice(control.form);
      const [less,more]=control.form.querySelectorAll('[data-act="adjust-x-payment"]');
      less.disabled=amount===0;
      more.disabled=amount===max;
      if (control.disabled&&event.detail===0) {
        control.form.querySelector('[data-proceed]').focus({preventScroll:true});
      }
      return;
    }
    if (act==='cancel-x-payment') {
      pendingXPlay=null;
      return render();
    }
    if (act === 'cancel') return cancelCard();
    if (act === 'target') {
      const card = prepareCard(selectedCard);
      if (card) return playPreparedCard(card,val,event.detail===0);
    }
  } catch (problem) { error = problem.message; render(); }
});
for (const eventName of ['selectstart','dragstart']) root.addEventListener(eventName,event=>{
  if (event.target.closest?.('#card-preview,.art-button,.board-piece')) event.preventDefault();
});
root.addEventListener('pointerdown',event=>{
  suppressDragClick = false;
  backdropPress = outsideDialog(event,event.target) ? event.target : null;
  if (activeDrag || keyboardReward || panel || cardSpotlightOpen() || event.button!==0 || !event.isPrimary ||
      event.target.closest('.bottom-zone')) return;
  const rewardViewport=event.target.closest('.reward-draft[data-reward-zoomed]');
  const panFrame=event.target.closest('.reward-draft-frame');
  if (rewardViewport&&(rewardViewport.dataset.rewardBoard==='mobile'||panFrame)&&!event.target.closest('button')) {
    activeDrag={rewardViewport,panFrame,panOrigin:[rewardViewport.scrollLeft,rewardViewport.scrollTop],
      pointer:event.pointerId,x:event.clientX,y:event.clientY};
    return;
  }
  if (spectating()) return;
  const hoverAction=event.target.closest('[data-hover-activate]')&&liftedCards.get(cardHoverPreview)?.clickControl;
  const control=(hoveredClickTarget(event.target)??hoverAction??event.target).closest(`${draggableCards},[data-drag-hero]`);
  if (!control) return;
  const hero = control.hasAttribute('data-drag-hero') ? Number(control.dataset.val) : null;
  const activation = control.hasAttribute('data-drag-activate') ? resourceActivation(control) : null;
  const pair = control.hasAttribute('data-drag-reward');
  const virtueCard=control.matches(virtueDragCard);
  if (virtueCard&&mobileVirtueConfirmation(control)) return;
  const handChoice=control.classList.contains('hand-choice')?{
    option:Number(control.dataset.val),action:handChoiceAction(control).label.toLowerCase()
  }:null;
  const card = hero===null && !activation && !pair && !handChoice && !virtueCard ? prepareCard(Number(control.dataset.val)) : null;
  if (hero===null && !card && !activation && !pair && !handChoice && !virtueCard) return;
  const targeted=Boolean(card&&!card.untargeted);
  const sourceHover=targeted&&liftedCards.get(cardHoverPreview)?.clickControl===control?cardHoverPreview:null;
  const cards=!targeted&&hero===null&&(event.pointerType==='mouse'||virtueCard)?captureDragCards(control):null;
  activeDrag = {card,hero,activation,pair,handChoice,virtueCard,control,cards,targeted,sourceHover,
    rewardViewport:pair?rewardViewport:null,pointer:event.pointerId,x:event.clientX,y:event.clientY};
});
root.addEventListener('pointermove',event=>{
  const drag = activeDrag;
  if (!drag || drag.pointer!==event.pointerId||drag.settling) return;
  if (drag.panOrigin) {
    if (drag.rewardViewport.dataset.rewardBoard==='desktop'&&
        document.elementFromPoint(event.clientX,event.clientY)?.closest('.reward-draft-frame')!==drag.panFrame) {
      endBoardDrag();
      return;
    }
    if (!drag.panning) {
      if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return;
      drag.panning=true;
      root.setPointerCapture(event.pointerId);
    }
    drag.rewardViewport.scrollTo(drag.panOrigin[0]+drag.x-event.clientX,drag.panOrigin[1]+drag.y-event.clientY);
    event.preventDefault();
    return;
  }
  if (!drag.ghost) {
    if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8) return;
    if (drag.sourceHover&&drag.sourceHover===cardHoverPreview) drag.sourceHover.dataset.targetingDrag='';
    else {
      drag.sourceHover=null;
      clearCardHover();
    }
    if (drag.targeted) drag.control.dataset.targetingSource='';
    const reward=drag.pair?showRewardDrop(drag.control):null;
    drag.zone = reward?.zone??root.querySelector(drag.virtueCard?'.rewards-resolution':'[data-card-play-zone]');
    drag.untargeted = Boolean(drag.activation || drag.handChoice || drag.card?.untargeted);
    drag.destinations = [];
    if (reward) {
      drag.reward=reward;
      drag.destinations=[reward.zone];
      for (const side of reward.zone.parentElement.querySelectorAll('.reward-side-target')) {
        side.hidden=false;
        drag.destinations.push(side);
      }
    } else if (drag.virtueCard) {
      const target=drag.control.dataset.act==='resolve'&&drag.zone.querySelector('.virtue-rack button[aria-pressed="true"]');
      if (target) {
        drag.destinations=[target];
        const note=drag.virtueNote=document.createElement('span');
        note.className='virtue-drag-note';
        note.setAttribute('aria-hidden','true');
        note.textContent=drag.control.closest('.virtue-option')?.dataset.virtueDragNote??'Add to your Ability Deck';
        root.append(note);
      }
    } else if (drag.hero!==null) {
      drag.destinations = [...drag.zone.querySelectorAll('[data-hero-slot]')].filter(tile=>{
        const slot=Number(tile.dataset.heroSlot);
        return state.phase==='formation'?heroSlot(state.party,state.party[drag.hero])!==slot:canMoveHero(inRoom()?combatPlanningState():state,drag.hero,slot);
      });
    } else if (!drag.untargeted) {
      drag.destinations = [...drag.zone.querySelectorAll('[data-card-target]')].filter(tile=>drag.card.targets.includes(tile.dataset.cardTarget));
    }
    const sourceImage = drag.control.querySelector('img');
    drag.areaPreview = Boolean(drag.card && drag.untargeted && renderCardForecast(drag,drag.card.targets[0]));
    drag.arrow = drag.targeted || drag.areaPreview;
    if (drag.cards) {
      drag.origin=sourceImage.getBoundingClientRect();
      drag.liftedLayer=liftDraggedCards(drag);
    }
    if (drag.arrow) drag.ghost=document.createElement('canvas');
    else if (drag.liftedLayer) drag.ghost=drag.liftedLayer;
    else if (reward) {
      drag.ghost=document.createElement('div');
      drag.ghost.append(...[...drag.control.querySelectorAll('img')].map(img=>img.cloneNode()));
    } else drag.ghost=sourceImage.cloneNode();
    if (drag.ghost!==drag.liftedLayer) {
      drag.ghost.className=drag.arrow?'target-arrow':reward?'dragged-piece dragged-reward':'dragged-piece';
      drag.ghost.setAttribute('aria-hidden','true');
      if (!drag.arrow) drag.ghost.style.width=Math.min(sourceImage.getBoundingClientRect().width*(reward?2:1),140)+'px';
      root.append(drag.ghost);
    }
    if (drag.hero===null&&!drag.targeted&&!settings.reduceAnimations&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drag.glide={x:drag.x,y:drag.y};
    }
    root.setPointerCapture(event.pointerId);
    if (drag.targeted) root.setAttribute('data-card-dragging','');
    if (drag.untargeted) drag.zone.classList.add('card-drop-untargeted');
    if (drag.handChoice) drag.zone.dataset.effectDrop='Drop to '+drag.handChoice.action;
    for (const tile of drag.destinations) tile.classList.add('board-drop-legal');
  }
  const previous=drag.hover;
  updateDropHighlight(drag,event);
  if (drag.rewardViewport) {
    drag.rewardPointer={clientX:event.clientX,clientY:event.clientY};
    if (!drag.rewardScrollFrame) scrollRewardDrag(drag);
  }
  if (drag.liftedLayer||!drag.arrow) moveDraggedCard(drag,event);
  if (drag.arrow) {
    updateTargetArrow(drag,event);
    if (drag.targeted && drag.hover!==previous) {
      if (drag.hover) renderCardForecast(drag,drag.hover.dataset.cardTarget);
      else clearCardForecast(drag,{keepTriggers:true});
    }
  }
  if (drag.hero!==null&&state.phase==='combat'&&drag.hover!==previous) {
    drag.forecast?.remove();
    if (drag.hover) {
      const slot=Number(drag.hover.dataset.heroSlot);
      const threat=incomingDamage(state,{details:true,hiddenIntentions:unrevealedIntentions(),move:{hero:drag.hero,slot}})[slot];
      const forecast=document.createElement('span');
      forecast.className='move-forecast';
      forecast.textContent=threatDamageLabel(threat);
      drag.hover.append(forecast);
      drag.forecast=forecast;
    }
  }
  event.preventDefault();
});
root.addEventListener('pointerup',event=>{
  const drag = activeDrag;
  if (!drag||drag.pointer!==event.pointerId||drag.settling) return;
  if (!drag.ghost) return endBoardDrag();
  drag.virtueNote?.remove();
  if (drag.targeted&&event.pointerType==='mouse') hoverResumePoint=[event.clientX,event.clientY];
  const tile=dropDestination(drag,event);
  suppressDragClick=true;
  if (drag.reward&&tile) return returnRewardPair(drag);
  const animatedCard=tile&&!drag.reward?(drag.lifted?.[0]?.node??(drag.handChoice?drag.ghost:null)):null;
  const animationBox=animatedCard?.getBoundingClientRect();
  const finish=()=>{
    endBoardDrag();
    if (!tile) return;
    error='';
    try {
      if (drag.virtueCard) resolveVirtueCard(drag.control,animationBox,drag.lifted?.[0]?.upgrade);
      else if (drag.activation) playWithCardPose(()=>apply(drag.activation),drag.control,animationBox);
      else if (drag.handChoice) selectEffectOption(drag.handChoice.option,drag.control,animationBox);
      else if (drag.card) playWithCardPose(
        ()=>playPreparedCard(drag.card,drag.untargeted?drag.card.targets[0]:tile.dataset.cardTarget),drag.control,animationBox);
      else {
        selectedCard=null;
        apply({type:state.phase==='formation'?'formation-move':'move',hero:drag.hero,slot:Number(tile.dataset.heroSlot)});
      }
    } catch (problem) { error=problem.message; render(); }
  };
  if (animationBox||!settleDraggedCards(drag,Boolean(tile),finish)) finish();
});
root.addEventListener('pointercancel',event=>{
  if (activeDrag?.pointer===event.pointerId) endBoardDrag();
});
root.addEventListener('lostpointercapture',event=>{
  if (event.target===root && activeDrag?.pointer===event.pointerId&&!activeDrag.settling) endBoardDrag();
});
root.addEventListener('click',event=>{
  if (spectating()&&event.target.closest('main')&&!event.target.closest('.in-play-preview-trigger,.battlefield-zoom,.rewards-zoom,.map-zoom')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (suppressDragClick && event.detail!==0) {
    suppressDragClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  if (backdropPress && outsideDialog(event,backdropPress)) {
    backdropPress = null;
    closePanel();
  }
  // Only the exposed row background toggles. Never steal a card or action click.
  if (desktopCards.matches&&!panel&&event.target.matches('.resource-cards,.combat-resources')) {
    const tray=event.target.closest('.combat-cards[data-lock-rows]');
    if (tray?.querySelector('.play-area + .energy-area')) {
      const row=event.target.closest('.play-area')?'play':'energy';
      expandedResourceRow=expandedResourceRow===row?'':row;
      tray.dataset.lockRows=expandedResourceRow;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
  }
  if (canCancelCard() && event.target.closest('.battlefield') &&
      !event.target.closest('button, input, label, .board-piece, .combat-choice, .hover-card-art')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelCard();
  }
},true);
document.addEventListener('keydown',event=>{
  if (event.isComposing || event.defaultPrevented || sceneArtWait || resultTransition || activePhaseIntro || phaseBlackout || activeRewardMotion ||
      activeCampfireUse&&!cardSpotlightOpen() || menuNavigation || openingMenu) return;
  if (document.querySelector('#menu-audio:popover-open')||
      ['Enter',' '].includes(event.key)&&event.target.closest('[popovertarget="menu-audio"]')) return;
  if (event.key==='Escape'&&mobileRewards.matches&&mapPreview) {
    closeMapPreview();
    event.preventDefault();
    return;
  }
  const clock=event.target.closest('.run-clock[open]');
  if (clock&&event.key==='Escape') { event.preventDefault(); clock.open=false; return; }
  if (online.user?.creator===true&&screen==='run'&&!panel&&!activeDrag&&!root.inert&&
      matchesKey('heroStatsKey',event.key?.toLowerCase()??'')&&!event.target.closest('input, textarea, select, [contenteditable]')&&
      !event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.shiftKey) {
    event.preventDefault();
    if (!event.repeat) toggleHeroAspects();
    return;
  }
  if (cardSpotlightOpen()) {
    if (cardSpotlight.hasAttribute('data-spotlight-navigation')&&
        ['ArrowLeft','ArrowRight'].includes(event.key)&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) browseSpotlight(event.key==='ArrowLeft'?-1:1);
      return;
    }
    const closesMenu=matchesKey(menuKeybinds[panel],event.key.toLowerCase())&&
      !event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey;
    if (event.key==='Escape'||closesMenu) {
      event.preventDefault();
      if (!event.repeat) {
        dismissCardPreview();
        if (closesMenu) closePanel();
      }
    }
    return;
  }
  const key = event.key.toLowerCase();
  if (['enter',' '].includes(key)&&event.target.closest('.campfire-reminder button')) return;
  if (key==='escape'&&pendingXPlay&&!panel) {
    event.preventDefault();
    pendingXPlay=null;
    render();
    return;
  }
  if (key==='escape'&&event.repeat) { event.preventDefault(); return; }
  if (key==='escape'&&!panel&&sandboxChoicePending) {
    event.preventDefault();
    sandboxChoicePending=false;
    render();
    root.querySelector(screen==='menu'?`[data-act="menu-player-count"][data-val="${playerCount}"]`:'[data-act="confirm-adventure"]')?.focus();
    return;
  }
  if (key==='escape'&&!panel&&replaceAdventurePending&&root.querySelector('#replace-adventure')) {
    event.preventDefault();
    root.querySelector('#replace-adventure [data-act="new-cancel"]')?.click();
    return;
  }
  if (key==='escape'&&screen==='menu'&&!panel&&menuSection) {
    event.preventDefault();
    root.querySelector('[data-act="menu-expand"][aria-expanded="true"]')?.click();
    return;
  }
  if (screen==='replay'&&!panel&&(key==='arrowleft'||key==='arrowright')&&!event.target.closest('input')) {
    event.preventDefault();
    moveReplay(replayStep+(key==='arrowleft'?-1:1));
    return;
  }
  const partyTab=event.target.closest('.party-pill[data-act="active"]');
  if (key==='i' && partyTab && !panel && state?.phase!=='combat' && !event.repeat) {
    event.preventDefault();
    openPartyPreview(partyTab.closest('[data-party-hero]'),true,true);
    return;
  }
  if (key==='escape' && root.querySelector('#party-preview:popover-open')) {
    event.preventDefault();
    closePartyPreview(Boolean(event.target.closest('#party-preview')));
    return;
  }
  if (key==='escape') {
    const help=root.querySelector('.choice-token-help:popover-open');
    if (help) {
      event.preventDefault();
      help.hidePopover();
      return;
    }
  }
  const previewControl=event.target.closest('#party-preview button, [data-act="party-preview"], [data-preview-pile], .reward-type-count');
  if (previewControl&&['enter',' '].includes(key)) {
    event.preventDefault();
    if (!event.repeat) previewControl.click();
    return;
  }
  if (keyboardReward&&!panel&&key==='escape') {
    event.preventDefault();
    keyboardReward.zone.hidden=true;
    keyboardReward.control.focus();
    keyboardReward=null;
    return;
  }
  if (panel==='settings' && rebindingKey) {
    if (key==='tab'&&(keybindAction(rebindingKey)!=='pingKey'||event.shiftKey)) return;
    event.preventDefault();
    if (key==='escape') finishKeybind(rebindingKey);
    else if (!event.ctrlKey&&!event.metaKey&&!event.altKey) {
      const binding={tab:'Tab',enter:'Enter'}[key]??key.toUpperCase();
      if (validKeybind(rebindingKey,binding)) finishKeybind(rebindingKey,binding);
      else if (rebindingKey.endsWith('Alt')&&['backspace','delete'].includes(key)) finishKeybind(rebindingKey,'');
    }
    return;
  }
  if (event.key==='Escape' && activeDrag) {
    endBoardDrag();
    suppressDragClick = true;
    return;
  }
  if (key==='escape' && canCancelCard()) {
    event.preventDefault();
    cancelCard();
    return;
  }
  if (activeDrag || event.target.closest('input, textarea, select, [contenteditable]') ||
      event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (canUseMods()&&matchesKey('toggleModsKey',key)&&!root.inert&&!modLibrary?.busy&&modLibrary?.mods.length) {
    event.preventDefault();
    if (!event.repeat) {
      modLibrary.enabled=new Set(modLibrary.enabled.size?[]:modLibrary.mods.map(mod=>mod.id));
      refreshEnabledMods();
    }
    return;
  }
  if (matchesKey('zoomKey',key)&&(!panel||panel==='map-view')&&!keyboardReward&&!root.inert) {
    const surface=panel?root.querySelector('#panel'):root.querySelector('main:not(.reward-draft-outgoing)');
    const zoom=surface?.querySelector(':is([data-act="rewards-zoom"],[data-act="battlefield-zoom"],[data-act="map-zoom"]):not(:disabled)');
    if (zoom) {
      event.preventDefault();
      if (!event.repeat) zoom.click();
      return;
    }
  }
  const cycleHero=matchesKey('cycleHeroKey',key);
  if (!panel&&screen==='setup'&&(cycleHero||key==='arrowleft'||key==='arrowright')) {
    const tiles=[...root.querySelectorAll('.hero-tile:not(:disabled)')];
    if (!tiles.length) return;
    event.preventDefault();
    if (cycleHero&&event.repeat) return;
    const selected=tiles.findIndex(tile=>tile.getAttribute('aria-pressed')==='true');
    const direction=key==='arrowleft'?-1:1;
    const index=selected<0?(direction===1?0:tiles.length-1):(selected+direction+tiles.length)%tiles.length;
    const id=tiles[index].dataset.val;
    tiles[index].click();
    const tile=root.querySelector(`.hero-tile[data-val="${CSS.escape(id)}"]`);
    tile?.focus({preventScroll:true});
    if (cycleHero) tile?.scrollIntoView({block:'nearest',inline:'nearest'});
    return;
  }
  const menuAction=Object.keys(menuKeybinds).find(action=>matchesKey(menuKeybinds[action],key));
  if (panel&&menuAction===panel) {
    event.preventDefault();
    if (!event.repeat) closePanel();
    return;
  }
  if (!panel) {
    const action=menuAction;
    if (action==='deck'&&screen==='setup') {
      const heading=root.querySelector('#starter-deck-title');
      if (heading) { event.preventDefault(); heading.focus(); }
      return;
    }
    if (action==='deck'&&screen==='run'&&!spectating()) {
      event.preventDefault();
      if (!event.repeat) {
        deckHero=activeHero;
        panel='deck';
        render();
      }
      return;
    }
    const opener=action&&root.querySelector(`[data-act="${action}"]:not(:disabled)`);
    if (opener) {
      event.preventDefault();
      if (!event.repeat) opener.click();
      return;
    }
  }
  if (!panel&&screen==='run'&&cycleHero&&state.party.length>1&&
      (inRoom()||!state.combat?.prompt)) {
    event.preventDefault();
    if (!event.repeat) {
      const seats=partyTabOrder();
      cycleHeroView(seats[(seats.indexOf(displayedHero())+1)%seats.length]);
    }
    return;
  }
  if (!panel&&!cardSpotlightOpen()&&matchesKey('pingKey',key)&&screen==='run'&&
      (state.phase==='combat'||state.phase==='rewards'&&!state.reward.locked)) {
    event.preventDefault();
    if (!event.repeat) {
      const pointedAt=mousePoint&&document.elementFromPoint(...mousePoint);
      const target=pingTarget(pointedAt)??pingTarget(event.target.matches(':focus-visible')?event.target:null);
      if (target) sendPing(target);
      else document.querySelector('#announcement').textContent='Point to a card, hero, or board piece to ping it.';
    }
    return;
  }
  if (spectating()&&!panel) {
    if (key==='escape') {
      event.preventDefault();
      cycleHeroView(activeHero);
    }
    return;
  }
  if (!panel&&mobileRewards.matches&&key===' '&&event.target.closest('[data-drag-reward]')&&!event.repeat) {
    event.preventDefault();
    const pair=event.target.closest('[data-drag-reward]');
    keyboardReward=showRewardDrop(pair);
    keyboardReward.zone.focus({preventScroll:true});
    return;
  }
  if (!panel&&keyboardReward&&event.target===keyboardReward.zone&&['enter',' '].includes(key)) {
    event.preventDefault();
    if (!event.repeat) keyboardReward.zone.click();
    return;
  }
  if (key==='enter'&&!panel&&screen==='setup'&&!setup[setupSeat]) {
    const random=root.querySelector('[data-act="random-hero"]:not(:disabled)');
    if (random) {
      event.preventDefault();
      if (!event.repeat) random.click();
      return;
    }
  }
  if (key==='enter'&&!panel) {
    const skip=root.querySelector('.combat-choice-popup [aria-keyshortcuts="Enter"]');
    if (skip) {
      event.preventDefault();
      if (!event.repeat) skip.click();
      return;
    }
  }
  if (matchesKey('proceedKey',key)) {
    if (key==='enter'&&event.target.closest('.energy-count,[data-act="effect"]')) return;
    if (!panel&&(state?.combat?.prompt?.handCount||state?.combat?.prompt?.handLimit)) return;
    const surface=panel?root.querySelector('#panel'):root;
    const focusedCount=screen==='players'&&!panel?event.target.closest('[data-act="player-count"]'):null;
    const next=(focusedCount?.getAttribute('aria-pressed')==='false'?focusedCount:null)??surface?.querySelector('[data-proceed]:not(:disabled)');
    if (next) {
      event.preventDefault();
      if (!event.repeat) next.click();
      return;
    }
  }
  if (panel || screen!=='run') return;
  const draft=state.phase==='rewards'?state.reward:null;
  const pair=key==='i'&&draft&&!draft.locked?event.target.closest('.board-reward'):null;
  if (pair) {
    event.preventDefault();
    if (!event.repeat) showCardPreview(pair,pair.querySelector('.pair-ability').getAttribute('src'));
    return;
  }
  if (!inRoom() && matchesKey('undoKey',key) && undoHistory.length) {
    event.preventDefault();
    if (!event.repeat) undo();
    return;
  }
  if (!state.combat||combatCardPlayBlocked()) return;
  if (matchesKey('activateEnergyKey',key)&&!combatActionsBlocked()) {
    const energy=root.querySelector('[data-act="activate-energy"]:not(:disabled)');
    if (!energy) return;
    event.preventDefault();
    if (!event.repeat) energy.click();
    return;
  }
  const control=event.target.closest('[data-drag-activate]');
  if (!control||!matchesKey('activateCardKey',key)||combatActionsBlocked()) return;
  event.preventDefault();
  if (event.repeat) return;
  error='';
  try { apply(resourceActivation(control)); }
  catch (problem) { error=problem.message; render(); }
});
function commitXPayment() {
  if (!pendingXPlay) return;
  const {type,hero,key,target,amount}=pendingXPlay;
  const x=Math.min(amount,maximumX(state.combat.heroes[hero]));
  pendingXPlay=null;
  const pending=apply({type,hero,key,target,x});
  if (pending) render();
}

root.addEventListener('submit', event => {
  const xPayment=event.target.closest('[data-x-payment]');
  if (xPayment) {
    event.preventDefault();
    try {
      commitXPayment();
    } catch (problem) {
      error=problem.message;
      render();
    }
    return;
  }
  const form = event.target.closest('[data-debug-command]');
  if (!form) return;
  event.preventDefault();
  if (panel!=='debug'||!canDebugRun()) return;
  const command = Object.fromEntries(new FormData(form,event.submitter));
  debugError = '';
  try {
    apply({...command,type:'debug',action:form.dataset.debugCommand,hero:debugView.hero,zone:debugView.zone});
  } catch (problem) {
    debugError = problem.message;
    render();
  }
});
root.addEventListener('input', event => {
  const field = event.target;
  if (screen==='glossary'&&field.hasAttribute('data-glossary-search')) {
    glossaryQuery=field.value;
    updateGlossaryResults();
    rememberView();
  }
  if (field.hasAttribute('data-volume')) {
    settings[field.dataset.setting]=field.valueAsNumber;
    field.nextElementSibling.value=field.value+'%';
    setAudioSettings(settings);
    persistSettings();
    return;
  }
  if (field.matches('[data-setting="hoverGrowth"]')) field.nextElementSibling.value=field.value+'%';
  if (field.hasAttribute('data-run-seed')) {
    adventureSeed=field.value;
    rememberView();
  }
  if (!field.hasAttribute('data-debug-search')) return;
  debugView.filter = field.value;
  const query = field.value.trim().toLowerCase();
  const select = field.form.querySelector('[data-debug-catalog]');
  for (const choice of select.options) choice.hidden = choice.disabled = !choice.textContent.toLowerCase().includes(query);
  const match = [...select.options].find(choice=>!choice.disabled);
  select.value = match?.value ?? '';
  field.form.querySelector('button[value="add"]').disabled = !match;
});
root.addEventListener('change', event => {
  const control = event.target;
  if (control.hasAttribute('data-replay-step')) moveReplay(control.valueAsNumber);
  else if (control.hasAttribute('data-mod-folder')&&canUseMods()&&panel==='mods') {
    const files=[...control.files];
    if (!files.length) return;
    const name=files[0].webkitRelativePath.split('/')[0];
    control.value='';
    updateModLibrary(async()=>({
      ...await readModLibrary(files.map(file=>[file.webkitRelativePath.slice(name.length+1),file])),handle:undefined,name,
      enabled:name===modLibrary?.name?modLibrary.enabled:new Set()
    }));
  } else if (control.hasAttribute('data-run-import')) {
    const files=[...control.files];
    control.value='';
    importHistoryFiles(files);
  } else if (control.hasAttribute('data-history-account')) {
    const focusAccount=control.closest('.stats-filter-preview')?'.stats-filter-preview':'#stats-filter-controls';
    openStatsHistory({account:control.value,focusAccount});
  } else if (control.dataset.statsGallerySort) {
    const sortKind=control.dataset.statsGallerySort;
    updateStatsSort(sortKind,control.value,control.value==='name');
    render();
    root.querySelector(`[data-stats-gallery-sort="${CSS.escape(sortKind)}"]`)?.focus({preventScroll:true});
  } else if (control.dataset.statsFilter) {
    const key=control.dataset.statsFilter;
    const scope=control.closest('.stats-filter-preview')?'.stats-filter-preview':'#stats-filter-controls';
    statsFilter[key]=control.value;
    render();
    focusStatsFilter(`${scope} [data-stats-filter="${key}"]`);
  } else if (control.dataset.debugField || control.hasAttribute('data-debug-token')) {
    const field = control.dataset.debugField ?? 'token';
    debugView[field] = field==='hero' ? Number(control.value) : control.value;
    if (field==='zone') debugView.filter = '';
    if (field==='hero') debugView.target = 'hero';
    debugError = '';
    render();
  } else if (control.hasAttribute('data-sync-setup-difficulty')&&localMultiHeroSetup()) {
    syncSetupDifficulty=control.checked;
    if (syncSetupDifficulty) setSharedSetupModifiers(sharedSetupModifiers());
    render();
    root.querySelector('[data-sync-setup-difficulty]')?.focus({preventScroll:true});
  } else if (control.dataset.field) {
    const { field, index } = control.dataset;
    if(field==='modifier') {
      const previous=setup[index].modifiers.filter(modifier=>modifier!==control.value);
      const modifiers=control.checked?[...previous,control.value]:previous;
      setSetupModifiers(index,modifiers);
    } else setup[index][field] = field === 'rank' ? Number(control.value) : control.value;
    render();
    if (field==='modifier') root.querySelector(`[data-field="modifier"][value="${control.value}"]`)?.focus({preventScroll:true});
  } else if (control.dataset.setting) {
    const key = control.dataset.setting;
    const scroll=control.closest('dialog')?.scrollTop??0;
    settings[key] = control.type==='checkbox' ? control.checked : Number(control.value);
    persistSettings();
    if (Object.hasOwn(audioDefaults,key)) {
      setAudioSettings(settings);
      if (key==='sfxVolume'||key==='masterVolume') sound('click');
      return;
    }
    if (control.type==='checkbox') sound('click');
    if (key==='autoActivateEnergy'&&online.room) syncEnergyPreference(online.room.id);
    render();
    const dialog=root.querySelector('#panel');
    if (dialog) dialog.scrollTop=scroll;
    root.querySelector(`[data-setting="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
  }
});
root.addEventListener('cancel', event => {
  event.preventDefault();
  closePanel();
}, true);
document.addEventListener('visibilitychange',syncRunClock);
let sharedPointerPosition=null;
function updateSharedPointer() {
  if (!sharedPointerPosition||!hoverAvailable()) return;
  const {x,y}=sharedPointerPosition;
  const pointedAt=document.elementFromPoint(x,y);
  if (!root.contains(pointedAt)) return clearSharedPointer();
  const normalize=(value,min,size)=>Math.round(Math.max(0,Math.min(1,(value-min)/size))*1000);
  const point=({left,top,width,height})=>[normalize(x,left,width),normalize(y,top,height)];
  let target=sharedHoverTarget(pointedAt);
  if (!target) {
    for (const [id,selector] of Object.entries(sharedBoards)) {
      const board=pointedAt.closest(selector);
      if (board) { target={kind:'board',target:id,element:board}; break; }
    }
  }
  setSharedHover(target,point({left:0,top:0,width:innerWidth,height:innerHeight}),
    target?point(target.element.getBoundingClientRect()):null);
}
function sharePointer(event) {
  if (!hoverAvailable()||!event.isPrimary||event.pointerType==='touch'&&!event.buttons) return;
  sharedPointerPosition={x:event.clientX,y:event.clientY};
  updateSharedPointer();
}
function clearSharedPointer() {
  sharedPointerPosition=null;
  setSharedHover(null);
}
for (const event of ['pointermove','pointerover','pointerdown']) root.addEventListener(event,sharePointer);
root.addEventListener('pointerleave',clearSharedPointer);
for (const event of ['pointerup','pointercancel']) root.addEventListener(event,event=>{
  if (event.isPrimary&&event.pointerType==='touch') clearSharedPointer();
});
root.addEventListener('focusin',event=>{
  const card=sharedHoverTarget(event.target);
  if (card&&hoverAvailable()&&!panel&&event.target.matches(':focus-visible')) setSharedHover(card);
});
root.addEventListener('focusout',event=>{
  if (!currentSharedHover?.pointer&&sharedHoverTarget(event.target)) setSharedHover(null);
});
window.addEventListener('blur',clearSharedPointer);
function repositionSharedCursors() {
  updateSharedPointer();
  if (online.room?.hovers?.length) paintSharedHovers();
}
root.addEventListener('scroll',repositionSharedCursors,true);
window.addEventListener('resize',repositionSharedCursors);
window.addEventListener('scroll',()=>{ repositionSharedCursors(); positionErrorToast(); });
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) clearSharedPointer();
});
window.addEventListener('blur',syncRunClock);
window.addEventListener('focus',syncRunClock);
window.addEventListener('pagehide',()=>{
  clearInterval(runTimer);
  if(pauseRunClock())persist();
});
window.addEventListener('pageshow',event=>{ if(event.persisted)syncRunClock(); });
let roomPollTimer;
let roomPollRequest=null,roomPollFailures=0;
let updatesStream=null,updatesRoom=null,pushedRevision=-1,pushedRoom=null;

function closeRoomUpdates() {
  updatesStream?.close();
  updatesStream=null;
  updatesRoom=null;
  pushedRevision=-1;
  pushedRoom=null;
}

function applyPushedRoom() {
  if (!pushedRoom||online.busy) return;
  const {room}=pushedRoom;
  if (room.id!==online.room?.id||room.revision<=online.room.revision) {
    pushedRoom=null;
    return;
  }
  if (activeDrag&&!room.run?.combat?.prompt&&room.run?.phase===state?.phase) return;
  const snapshot=pushedRoom;
  pushedRoom=null;
  roomPollFailures=0;
  receiveRoom(snapshot);
}

function subscribeRoomUpdates(room) {
  if (updatesRoom===room.id) return;
  if (document.querySelector('meta[name="lom-direct-host"]')) {
    if (typeof WebSocket==='undefined') return;
    closeRoomUpdates();
    updatesRoom=room.id;
    updatesStream=watchRoom(room.id,snapshot=>{
      if (online.room?.id!==room.id||snapshot.heartbeat) return;
      if (snapshot.hovers) {
        online.room.hovers=snapshot.hovers;
        if (hoverAvailable()) paintSharedHovers();
        return;
      }
      const next=snapshot.room;
      if (next?.id!==room.id) return;
      if (next.runId===online.room.runId) showRoomPing(next);
      if (next.revision<=online.room.revision||pushedRoom?.room.revision>=next.revision) return;
      pushedRoom=snapshot;
      applyPushedRoom();
      if (!pushedRoom) scheduleRoomPoll();
    },()=>scheduleRoomPoll(true));
    return;
  }
  if (typeof EventSource==='undefined') return;
  closeRoomUpdates();
  updatesRoom=room.id;
  const stream=updatesStream=onlineRoomUpdates(room.id);
  stream.addEventListener('snapshot',event=>{
    if (updatesStream!==stream) return;
    try {
      const snapshot=JSON.parse(event.data);
      if (snapshot.room?.id!==room.id) return;
      if (snapshot.room.runId===online.room.runId) showRoomPing(snapshot.room);
      if (snapshot.room.revision<=online.room.revision||pushedRoom?.room.revision>=snapshot.room.revision) return;
      pushedRoom=snapshot;
      applyPushedRoom();
    } catch {
      scheduleRoomPoll(true);
    }
  });
  stream.addEventListener('revision',event=>{
    if (updatesStream!==stream||!/^\d+$/.test(event.data)) return;
    pushedRevision=Math.max(pushedRevision,Number(event.data));
    if (pushedRevision>online.room?.revision) scheduleRoomPoll(true);
  });
}

function multiplayerDiagnosticRows() {
  const stats=multiplayerDiagnostics();
  return [
    ['Connection',roomPollFailures?'Reconnecting':online.room?'Connected':'Disconnected'],
    ['Server protocol',online.protocol],['Room revision',online.room?.revision],['Last action acknowledged',stats.lastAck],
    ['Recent request median',stats.median===null?null:stats.median+' ms'],
    ['Recent request p95',stats.p95===null?null:stats.p95+' ms'],
    ['Recent request p99',stats.p99===null?null:stats.p99+' ms'],
    ['Requests',stats.requests],['No-content responses',stats.unchanged],['Failed requests',stats.failures],
    ['Retried actions',stats.retries],['Duplicate acknowledgements',stats.duplicateAcks]
  ].map(([label,value])=>`<div><dt>${label}</dt><dd>${escape(value??'—')}</dd></div>`).join('');
}
document.addEventListener('visibilitychange',()=>{ if (!document.hidden&&online.room) scheduleRoomPoll(true); });
function leaveRoomView() {
  pendingRouteRoll=null;
  closeRoomUpdates();
  online.joinChoice=null;
  submittingCards.clear();
  pauseRunClock();
  if (inRoom()) persist();
  clearSharedPointer();
  delete online.room;
  resetRoomPoll();
  document.querySelector('.undo-toast')?.remove();
  spectatedHero=null;
  state=restoreOfflineSave();
  const url=new URL(location.href);
  url.searchParams.delete('room');
  history.replaceState(null,'',url);
}

function setOfflineAccount(user) {
  const owner=user?`${user.studio?'studio':'player'}:${user.name}`:null;
  if (owner===offlineOwner) return;
  const viewingOfflineRun=screen==='run'&&!inRoom();
  if (viewingOfflineRun) { pauseRunClock(); persist(); }
  if (state?.sandbox) clearSandboxSave();
  const legacy=readOfflineSave(null);
  const adopt=owner&&!offlineOwner&&!read(legacySaveOwnerKey)&&!readOfflineSave(owner)&&legacy;
  offlineOwner=owner;
  try {
    localStorage.setItem(offlineOwnerKey,JSON.stringify(owner));
    if (adopt) {
      const run=legacy.checkpointOnly?{...legacy.run,checkpointOnly:true}:legacy.run;
      writeOfflineSave(owner,run,legacy.history,legacy.phases);
      localStorage.setItem(legacySaveOwnerKey,JSON.stringify(owner));
    }
  } catch {}
  if (!inRoom()) state=restoreOfflineSave(readOfflineSave()??(adopt?legacy:null));
  if (viewingOfflineRun&&(!adopt||!state)) { screen='menu'; panel=null; }
}

const onlineClockKey=room=>`${storageKey('myria-clock')}-${room.id}${room.run?.startedAt?`:${room.run.startedAt}`:''}`;

function syncEnergyPreference(id) {
  const enabled=settings.autoActivateEnergy===true;
  gameRequests=gameRequests.then(async()=>{
    if (online.room?.id===id) await onlineRequest(`rooms/${id}/energy-preference`,{enabled});
  }).catch(problem=>{
    if (online.room?.id!==id) return;
    error='Could not update Energy auto-activation for this room. '+problem.message;
    paintErrorToast();
  });
}

function receiveRoom(snapshot,{force=false}={}) {
  const previousUser=online.user;
  setOfflineAccount(snapshot.user);
  online.user=snapshot.user;
  if (snapshot.protocol) online.protocol=snapshot.protocol;
  if (previousUser?.name!==online.user?.name||previousUser?.studio!==online.user?.studio) online.lobbies=[];
  if (online.user&&(previousUser?.name!==online.user.name||previousUser?.studio!==online.user.studio)) syncStoredHistory(offlineOwner);
  online.rooms=snapshot.rooms??[];
  online.hostLobby=snapshot.hostLobby??null;
  if (!snapshot.room) return;
  const old=online.room;
  const phase=old?.run?.phase;
  const room=snapshot.room;
  if (old?.id===room.id && old.revision>room.revision) return;
  if (old?.id===room.id&&room.connections===undefined) room.connections=old.connections;
  if (!force&&old?.id===room.id&&old.revision===room.revision) {
    online.room=room;
    if (room.connections!==old.connections) paintPartyConnections();
    if (hoverAvailable()) paintSharedHovers();
    showRoomPing(room);
    return;
  }
  if (old?.id!==room.id||phase!==room.run?.phase||old?.run?.depth!==room.run?.depth||
      old?.run?.reward?.locked!==room.run?.reward?.locked) setSharedHover(null,null);
  if (old?.id!==room.id||old?.runId!==room.runId) resetRoomPoll();
  online.room=room;
  subscribeRoomUpdates(room);
  if (old?.id!==room.id||old?.runId!==room.runId) scheduleRoomPoll();
  if (old?.id!==room.id&&room.autoActivateEnergy!==(settings.autoActivateEnergy===true)) syncEnergyPreference(room.id);
  online.invite='';
  const url=new URL(location.href);
  url.searchParams.delete('host');
  url.searchParams.delete('online');
  url.searchParams.set('room',room.id);
  history.replaceState(null,'',url);
  if (!room.run) {
    const editable=screen==='setup'&&old?.id===room.id&&!force&&!old.players[old.seat]?.confirmed;
    const draft=editable?setup[setupSeat]:null;
    setupSeat=room.seat;
    playerCount=room.players.length;
    setup=room.players.map(player=>player.id?{id:player.id,mentor:player.mentor,modifiers:[...(player.modifiers??[])]}:null);
    if (draft&&!room.players[setupSeat].confirmed&&!setup.some((choice,index)=>index!==setupSeat&&choice?.id===draft.id)) {
      setup[setupSeat]=draft;
      if (!mentorChoices(setupSeat).includes(draft.mentor)) draft.mentor=null;
    }
    const first=screen!=='setup';
    screen='setup';
    render({focusHeading:first});
    return;
  }
  const first=!old?.run||old.id!==room.id||old.run.startedAt!==room.run.startedAt;
  const previous=first?null:state;
  if (room.actionNotice&&room.actionNotice.id!==old?.actionNotice?.id) error=room.actionNotice.message;
  if (first) {
    pauseRunClock();
    clearPopup();
    undoHistory.length=0;
    phaseHistory.length=0;
    spectatedHero=null;
  }
  state=room.run;
  const roll=room.travelRoll;
  if (previous?.phase==='map'&&state.phase==='combat'&&roll?.winner===state.node?.id&&roll.choices.length>1) {
    pendingRouteRoll={...roll,choices:roll.choices.map(choice=>{
      const node=previous.route.flat().find(node=>node.id===choice.id);
      return {...choice,label:encounterName(node)??choice.id};
    })};
  }
  if (first&&screen==='setup'&&state.phase==='rewards') {
    pendingRewardDeal=true;
    pendingPhaseIntro=actPhaseIntro(state);
  } else if (first&&(screen==='menu'||screen==='online'&&online.resuming)) prepareRunResume();
  state.elapsedMs=previous?.elapsedMs??(Number(sessionStorage.getItem(onlineClockKey(room)))||0);
  activeHero=room.seat;
  screen='run';
  const jump=first||phase!==state.phase;
  if (jump) {
    activePing=null;
    panel=null; selectedTask=null; selectedCard=null;
    pendingXPlay=null;
  }
  if (['victory','defeat'].includes(state.phase)) pauseRunClock();
  if (previous) {
    if (previous.combat?.round!==state.combat?.round) {
      activePing=null;
      pendingXPlay=null;
    }
    if (room.phaseRewindRevision>old.revision) {
      stopRunCombatMotion();
      clearPopup();
    } else presentEvents(previous,jump);
    if (pendingXPlay&&state.phase==='combat') {
      const {hero,key,target}=pendingXPlay;
      const card=state.combat.heroes[hero]?.hand?.find(entry=>entry.key===key);
      if (!card||!heroTurnOpen(state)||playability(state,hero,card)||
          !combatTargets(state,hero,describeCard(card),card.id).includes(target??null)) {
        pendingXPlay=null;
      }
    }
    if (!pendingBattleResult&&!resultTransition&&state.log[0]!==previous.log[0]) announceRunLog(state.log[0]??'');
    if (activeDrag) endBoardDrag();
  }
  render({focusHeading:jump});
  showRoomPing(room);
  if (!first&&room.undoNotice?.revision>old.revision) {
    const player=room.players[room.undoNotice.seat];
    showUndoNotice(player?.user||player?.accountName||'A teammate');
  }
}

function showClosedLobby(message,{mainMenu=false}={}) {
  const id=online.room.id;
  leaveRoomView();
  online.rooms=online.rooms.filter(room=>room.id!==id);
  panel=null;
  if (mainMenu) {
    online.hosting=false;
    online.resuming=false;
    online.invite='';
    screen='menu';
    menuSection=null;
    error='';
    render({focusHeading:true});
    document.querySelector('#announcement').textContent=message;
  } else {
    screen='online';
    error=message;
    render({focusHeading:true});
  }
}

function resetRoomPoll() {
  clearTimeout(roomPollTimer);
  roomPollRequest?.abort();
  roomPollRequest=null;
  roomPollFailures=0;
}

function scheduleRoomPoll(immediate=false) {
  clearTimeout(roomPollTimer);
  if (!online.room||roomPollRequest) return;
  applyPushedRoom();
  const interval=Math.min(10000,(hoverAvailable()?750:2000)*2**Math.min(roomPollFailures,4));
  const needsUpdate=pushedRevision>online.room.revision;
  const stackWait=online.room.stackWaitMs;
  const waitForStack=Number.isFinite(stackWait)&&!roomPollFailures&&document.visibilityState==='visible'&&!activeDrag;
  const pollDelay=waitForStack?Math.min(interval,Math.max(75,stackWait)):interval;
  roomPollTimer=setTimeout(async()=>{
    if (!online.room) return;
    const {id,revision}=online.room;
    const request=roomPollRequest=new AbortController();
    const {signal}=request;
    try {
      if (!online.busy) {
        const hover=hoverAvailable()?'&presence=1&hover='+encodeURIComponent(JSON.stringify(online.room.hovers??[])):'';
        const connections='&connections='+encodeURIComponent(JSON.stringify(online.room.connections??[]));
        const advanced=document.visibilityState==='visible'&&online.room.stackWaiting&&!activeDrag?
          await onlineRequest(`rooms/${id}/action`,{...(online.protocol===onlineProtocol?{protocol:onlineProtocol,revision,runId:online.room.runId}:{}),command:{type:'resolve-stack'}},{signal}):null;
        if (signal.aborted) return;
        const snapshot=advanced??await onlineRequest(`rooms/${id}?revision=${revision}&ping=${online.room.ping?.id??0}${hover}${connections}`,undefined,{signal});
        if (signal.aborted) return;
        if (online.room?.id===id) roomPollFailures=0;
        if (snapshot&&online.room?.id===id&&!online.busy) {
          if (snapshot.room) {
            const choice=snapshot.room.run?.combat?.prompt;
            if (!activeDrag||choice||snapshot.room.run?.phase!==state?.phase) receiveRoom(snapshot);
          } else if (online.room.revision===revision) {
            if (snapshot.hovers) online.room.hovers=snapshot.hovers;
            if (snapshot.connections) {
              online.room.connections=snapshot.connections;
              paintPartyConnections();
            }
            if (snapshot.hovers) paintSharedHovers();
          }
        }
      }
    } catch (problem) {
      if (signal.aborted) return;
      if (online.room?.id===id) roomPollFailures++;
      if ([403,410].includes(problem.status)&&online.room?.id===id) {
        const message=problem.status===410||!online.room.run?problem.message:'This lobby was reset. Join again to play.';
        showClosedLobby(message,{mainMenu:problem.status===410});
      } else if (problem.status===401 && online.room?.id===id) {
        leaveRoomView();
        setOfflineAccount(null);
        online.user=null;
        online.invite=id;
        online.joinChoice={code:id,listed:false};
        screen='online';
        error='Your session expired. Sign in to reconnect.';
        render();
      }
    } finally {
      if (roomPollRequest===request) {
        roomPollRequest=null;
        const diagnostics=root.querySelector('[data-multiplayer-diagnostics]');
        if (diagnostics) diagnostics.innerHTML=multiplayerDiagnosticRows();
        scheduleRoomPoll();
      }
    }
  },!online.busy&&!roomPollFailures&&(immediate||needsUpdate&&!activeDrag)?0:pollDelay+(roomPollFailures?Math.random()*250:0));
}

async function onlineOperation(task,{preserve=false,onError}={}) {
  if (online.busy) return;
  online.busy=true;
  let finish;
  onlineTaskFinished=new Promise(resolve=>{ finish=resolve; });
  error='';
  try { await task(); }
  catch (problem) {
    error=onError?.(problem)??problem.message;
    if (preserve) paintErrorToast();
    else render();
  } finally {
    online.busy=false;
    onlineTaskFinished=null;
    finish();
    scheduleRoomPoll();
    scheduleAutoReady();
    if (screen==='run'&&state?.phase==='map'&&
        campfireReminder.shouldShow(state,campfireReminderOptions())!==showCampfireReminder) render();
  }
}

function changeRoom(operation,payload={},submission=null) {
  return onlineOperation(async()=>{
    const previous=online.room;
    const {id,revision}=previous;
    const path=`rooms/${id}/${operation}`;
    if (operation==='action'&&websiteHost&&online.protocol!==onlineProtocol) throw Error('This LOM Server needs a compatible version.');
    const action=operation==='action'&&online.protocol===onlineProtocol?{protocol:onlineProtocol,actionId:onlineActionId(),
      runId:payload.stage?.startedAt??previous.runId}:null;
    const submit=rev=>action?submitOnlineAction(path,{revision:rev,...payload,...action}):
      onlineRequest(path,{revision:rev,...payload});
    let next;
    try { next=await submit(revision); }
    catch (problem) {
      if (problem.status!==409) throw problem;
      const latest=await onlineRequest('rooms/'+id);
      if (online.room?.id!==id) return;
      receiveRoom(latest);
      const current=latest.room;
      const {type:kind,plan}=payload.command??{};
      if (kind==='choose-effect'||kind==='cancel-card') {
        const battle=current.run?.combat;
        if (plan?battle?.planId!==plan:
            payload.stage?.choice&&effectChoiceSignature(battle?.prompt)!==payload.stage.choice) return;
      }
      const samePhase=previous.run?.phase===current.run?.phase&&previous.run?.depth===current.run?.depth;
      const picksUnchanged=kind==='pick'&&!current.run?.reward?.locked&&
        String(previous.run?.reward?.picks[previous.seat])===String(current.run?.reward?.picks[current.seat]);
      const sameTurn=payload.command&&isProceed(payload.command)&&previous.run?.combat?.round===current.run?.combat?.round&&
        previous.run?.reward?.locked===current.run?.reward?.locked&&
        (kind!=='travel'||travelVote(previous,previous.seat)===travelVote(current,current.seat))&&
        previous.ready.includes(previous.seat)===current.ready.includes(current.seat);
      const lobbyReady=operation==='hero'&&!current.run;
      const samePing=operation==='ping'&&samePhase&&previous.run?.combat?.round===current.run?.combat?.round&&previous.runId===current.runId;
      const sameAdventure=operation==='close'&&payload.abandon&&previous.run?.startedAt===current.run?.startedAt;
      if ((!sameAdventure&&!samePing&&(!samePhase||!picksUnchanged&&!sameTurn&&!lobbyReady))||current.revision===revision) throw problem;
      next=await submit(current.revision);
    }
    if (online.room?.id!==id) return;
    submission?.settle();
    if (operation==='close'&&payload.abandon) {
      receiveRoom(next);
      leaveRoomView();
      screen='menu';
      panel=null;
      menuSection=null;
      return render({focusHeading:true});
    }
    if (operation==='close'||operation==='leave') {
      receiveRoom(next);
      return showClosedLobby(operation==='close'?'Lobby closed.':'You left the lobby.',{mainMenu:operation==='close'});
    }
    if (payload.command?.type==='play') {
      selectedCard=null;
    }
    if (['cancel-card','undo'].includes(payload.command?.type)) clearPopup();
    if (payload.command?.type==='travel') panel=null;
    receiveRoom(next,{force:operation==='hero'||operation==='unready'});
  },{preserve:operation==='close',onError:problem=>{
    if (!submission?.settle()) return problem.message;
    const {cardKey,name,seat}=submission.staged;
    return state?.combat?.heroes[seat]?.hand?.some(card=>card.key===cardKey)?
      `${name} returned to your hand. ${problem.message}`:problem.message;
  }});
}

function refreshOnlineSession() {
  if (onlineSessionRequest) return onlineSessionRequest;
  online.connection='checking';
  onlineSessionRequest=onlineRequest('session').then(async snapshot=>{
    online.connection='ready';
    receiveRoom(snapshot);
  }).catch(()=>{
    online.connection='unavailable';
  }).finally(()=>{ onlineSessionRequest=null; });
  return onlineSessionRequest;
}

const activeOnlineRooms = () => online.rooms.filter(room=>!['victory','defeat'].includes(room.phase));
const openOnlineLobby = async () => receiveRoom(await onlineRequest('rooms',{}),{force:true});

async function refreshListedLobbies() {
  const account=online.user?.name;
  const paint=()=>{
    const region=root.querySelector('[data-open-lobbies]');
    if (!region) return;
    const focused=region.contains(document.activeElement);
    region.outerHTML=openLobbiesMarkup({...online,button,escape});
    if (focused) root.querySelector('[data-act="online-refresh-lobbies"]')?.focus({preventScroll:true});
  };
  if (localHostingOnly) {
    if (online.directLoading) return;
    online.directLoading=true;
    online.lobbyStatus='loading';
    paint();
    try { online.directLobbies=await readDirectLobbies(); online.lobbyStatus='' }
    catch { online.directLobbies=[]; online.lobbyStatus='error' }
    finally { online.directLoading=false; paint() }
    return;
  }
  if (onGameWebsite()&&!online.directLoading) {
    online.directLoading=true;
    readDirectLobbies().then(rooms=>{online.directLobbies=rooms},()=>{online.directLobbies=[]})
      .finally(()=>{online.directLoading=false;paint()});
  }
  if (online.lobbyStatus==='loading') return;
  online.lobbyStatus='loading';
  paint();
  try {
    const result=await onlineRequest('session?lobbies=1');
    if (online.user?.name===account) online.lobbies=result.lobbies;
    online.lobbyStatus='';
  } catch {
    online.lobbyStatus='error';
  }
  paint();
}

function chooseInviteAccount(code,listed=false) {
  online.invite=code;
  online.joinChoice={code,listed};
  screen='online';
  panel=null;
  render({focusHeading:true});
}

async function enterInvite(code,{listed=false,guestName=null}={}) {
  if (!/^[\w-]{12}$/.test(code)) throw Error('Enter a valid 12-character invite code.');
  const known=online.rooms.some(item=>item.id===code);
  if (!known&&!guestName&&!online.user) return chooseInviteAccount(code,listed);
  const inline=screen==='menu'&&menuSection==='join';
  online.invite=code;
  online.joining=true;
  if (!inline) render({focusHeading:true});
  try {
    const path='rooms/'+code;
    const signedIn=Boolean(online.user);
    const snapshot=await (known?onlineRequest(path):onlineRequest(path+'/join',{...(listed?{listed:true}:{}),...(guestName?{guestName}:{})}));
    if ((screen==='online'||inline&&screen==='menu'&&menuSection==='join')&&online.invite===code) {
      if (signedIn&&!snapshot.user) {
        const session=await onlineRequest('session');
        if (session.user) throw Error('Could not join with your account. Open the invite again.');
        receiveRoom(session);
        return chooseInviteAccount(code,listed);
      }
      menuRoomCode='';
      online.joinChoice=null;
      receiveRoom(snapshot,{force:true});
    }
  } finally {
    online.joining=false;
    if (inline&&online.invite===code) online.invite='';
    if (screen==='online'&&!online.room) render();
  }
}

async function showOnlineConnection() {
  const status=refreshOnlineSession();
  render({focusHeading:true});
  await status;
  if (screen!=='online'&&panel!=='account'&&!(screen==='menu'&&menuSection==='start')) return;
  render({focusHeading:true});
  if (panel||online.connection!=='ready') return;
  if (online.invite&&!online.hosting) return onlineOperation(()=>enterInvite(online.invite));
  if (online.hosting&&online.user&&!canCloseHostedLobby(online.hostLobby)) return onlineOperation(openOnlineLobby);
  if (!online.hosting&&!online.resuming) void refreshListedLobbies();
  const rooms=activeOnlineRooms();
  if (online.resuming&&rooms.length===1) return onlineClick('online-open',rooms[0].id);
}

const startingOnlineFromMenu=()=>screen==='menu'&&menuSection==='start'&&adventureMode==='online';

async function startOnlineFromMenu() {
  if (!startingOnlineFromMenu()||localHostingOnly) return;
  const hosted=online.hostLobby;
  if (online.user&&hosted?.running) {
    const {room}=await onlineRequest('rooms/'+hosted.id);
    if (!startingOnlineFromMenu()||localHostingOnly) return;
    if (room.seat===0&&room.run&&!terminalRun(room.run)) {
      activeLobbyToClose={id:room.id,startedAt:room.run.startedAt};
      panel='active-lobby-close';
    }
  } else if (online.user&&!canCloseHostedLobby(hosted)) return openOnlineLobby();
  render();
}

function closeHostedLobby() {
  if (online.room) return changeRoom('close');
  const active=panel==='active-lobby-close'?activeLobbyToClose:null;
  const hosted=online.hostLobby;
  if (!active&&!canCloseHostedLobby(hosted)) return;
  return onlineOperation(async()=>{
    const path='rooms/'+(active?.id??hosted.id);
    const close=async()=>{
      const {room}=await onlineRequest(path);
      const sameRun=room.run&&room.run.startedAt===active?.startedAt&&!terminalRun(room.run);
      if (room.seat!==0||(active?!sameRun:room.run)) throw Error('This lobby has changed. Open Online again.');
      return onlineRequest(path+'/close',{revision:room.revision,...(active?{abandon:true}:{})});
    };
    let latest;
    try { latest=await close(); }
    catch (problem) {
      if (problem.status===409) {
        try { latest=await close(); }
        catch (retryProblem) {
          if (retryProblem.status!==410) throw retryProblem;
        }
      } else if (problem.status!==410) throw problem;
    }
    receiveRoom(latest??await onlineRequest('session'));
    activeLobbyToClose=null;
    panel=null;
    render();
    document.querySelector('#announcement').textContent='Lobby closed.';
    root.querySelector('[data-act="online-host"],[data-online-form="rooms"] button')?.focus({preventScroll:true});
  },{preserve:true});
}

function onlineClick(action,id) {
  if (action==='online-diagnostics') { panel='multiplayer-diagnostics'; return render(); }
  if (['online-account','online-register','online-settings'].includes(action)) {
    accountMode=action==='online-register'?'register':'login';
    panel='account';
    return online.connection==='ready'?render():showOnlineConnection();
  }
  if (action==='online-host') {
    if (screen==='menu'&&online.user) return onlineOperation(openOnlineLobby,{preserve:true});
    online.hosting=true;
    online.resuming=false;
    online.invite='';
    screen='online';
    panel=null;
    return showOnlineConnection();
  }
  if (action==='online-retry') return showOnlineConnection();
  if (action==='online-enter'||action==='online-resume') {
    if (online.room) leaveRoomView();
    online.hosting=false;
    online.resuming=action==='online-resume';
    const rooms=activeOnlineRooms();
    if (online.resuming&&screen==='menu'&&rooms.length===1) return onlineClick('online-open',rooms[0].id);
    screen='online';
    panel=null;
    return showOnlineConnection();
  }
  if (action==='online-open') return onlineOperation(async()=>receiveRoom(await onlineRequest('rooms/'+id),{force:true}));
  if (action==='online-guest-sign-in') return onlineOperation(async()=>{
    const room=online.room;
    if (online.user||!room||room.run||room.seat===0) return;
    const snapshot=await onlineRequest('rooms/'+room.id+'/leave',{revision:room.revision});
    receiveRoom(snapshot);
    leaveRoomView();
    chooseInviteAccount(room.id);
  },{preserve:true});
  if (action==='online-refresh-lobbies') return refreshListedLobbies();
  if (action==='online-join-listed') return onlineOperation(async()=>{
    try { await enterInvite(id,{listed:true}); }
    catch (problem) {
      void refreshListedLobbies();
      throw problem;
    }
  },{preserve:true});
  if (action==='online-lobby-visibility') return onlineOperation(async()=>{
    const room=online.room;
    if (!room||room.seat!==0||room.run) return;
    const snapshot=await onlineRequest('rooms',{id:room.id,listed:id==='listed'});
    if (online.room?.id===room.id) receiveRoom(snapshot);
  },{preserve:true});
  if (action==='online-copy-code') return onlineOperation(async()=>{
    if (!online.hostLobby) return;
    if (!await copyOnlineLink(online.hostLobby.id,'Copy room code')) return;
    menuCodeCopied=true;
    render();
    document.querySelector('#announcement').textContent='Room code copied.';
  });
  if (action==='online-logout') return onlineOperation(async()=>{
    await onlineRequest('logout',{});
    setOfflineAccount(null);
    online.user=null;
    online.rooms=[];
    online.lobbies=[];
    online.hostLobby=null;
    menuCodeCopied=false;
    panel=null;
    render();
    root.querySelector('.title-account button')?.focus({preventScroll:true});
  });
  if (action==='online-confirm-hero') return changeRoom('hero',{...setup[setupSeat],device:currentRunDevice()});
  if (action==='online-unready') return changeRoom('unready');
  if (action==='online-start') return changeRoom('start',{seed:parseSeed(adventureSeed)});
  if (action==='online-leave') return changeRoom('leave');
  if (action==='online-kick'&&online.room?.canKickPlayers) return changeRoom('kick',{seat:Number(id)});
  if (action==='online-confirm-close') { panel='lobby-close'; return render(); }
  if (action==='online-close') return closeHostedLobby();
  if (action==='online-invite') return onlineOperation(async()=>{
    const localDirect=Boolean(document.querySelector('meta[name="lom-invite-origin"]'));
    const url=await roomInviteURL(online.room.id,location.href,localDirect);
    if (!await copyOnlineLink(url,'Copy invite link')) return;
    document.querySelector('#announcement').textContent='Invite link copied.';
  });
}

root.addEventListener('input',event=>{
  if (event.target.matches('.main-menu [name="code"]')) menuRoomCode=event.target.value;
});

root.addEventListener('submit',event=>{
  const kind=event.target.dataset.onlineForm;
  if (!kind) return;
  event.preventDefault();
  const values=new FormData(event.target);
  onlineOperation(async()=>{
    if (kind==='guest'||kind==='host-session') {
      const name=multiplayerName(values.get('player-name'));
      if (!name) throw Error(`Enter a name of 1–${playerNameLimit} characters.`);
      if (kind==='guest') {
        const choice=online.joinChoice;
        if (choice) await enterInvite(choice.code,{...choice,guestName:name});
      } else {
        receiveRoom(await onlineRequest('host-session',{name}));
        await openOnlineLobby();
      }
    } else if (kind==='session') {
      const credentials={username:values.get('username'),password:values.get('password'),mode:event.submitter?.value??'login'};
      const choice=screen==='online'&&online.joinChoice;
      const result=await onlineRequest('session',credentials);
      if (choice&&online.joinChoice===choice&&screen==='online') {
        const session=await onlineRequest('session');
        if (!session.user) throw Error('Sign-in did not stay active. Open the invite in your regular browser, or join as a guest.');
        receiveRoom(session);
        menuRoomCode='';
        return enterInvite(choice.code,choice);
      }
      receiveRoom(result);
      if (panel==='account') {
        closePanel();
        if (root.querySelector('[data-open-lobbies]')) void refreshListedLobbies();
      }
      else if (startingOnlineFromMenu()) await startOnlineFromMenu();
      else {
        render();
        if (online.hosting) {
          if (!canCloseHostedLobby(online.hostLobby)) await openOnlineLobby();
        } else if (online.invite) await enterInvite(online.invite);
      }
    } else if (kind==='rooms') {
      await openOnlineLobby();
    } else {
      const submit=event.submitter;
      if (submit) submit.disabled=true;
      try { await enterInvite(String(values.get('code')).trim()); }
      finally { if (submit) submit.disabled=false; }
    }
  },{preserve:true});
});

async function initializeOnline(restoreRoom,session) {
  if (localHostingOnly) {
    if (menuSection==='join') void refreshListedLobbies();
    await session;
    if (screen==='menu') render();
    return;
  }
  await session;
  const id=online.invite||restoreRoom;
  if (id && (screen==='menu'||screen==='online')) {
    screen='online';
    if (online.connection==='ready'&&(online.invite||online.rooms.some(room=>room.id===id))) {
      return onlineOperation(()=>enterInvite(id,{listed:onlineQuery.get('listed')==='1'}));
    }
  }
  if (screen==='menu'||screen==='online'||['run','setup'].includes(screen)&&!inRoom()) render();
  if (screen==='online'&&online.hosting&&online.user&&!id&&!canCloseHostedLobby(online.hostLobby)) await onlineOperation(openOnlineLobby);
}

const restoreRoom=!localHostingOnly&&read(viewKey,'sessionStorage')?.room;
if (!playtestHistoryView) restoreView();
if (!playtestHistoryView&&!offlineDownload&&(online.invite||online.hosting||onlineQuery.get('online')==='1')) {
  screen='online';
  panel=null;
}
async function startGame() {
  const session=offlineDownload?null:refreshOnlineSession();
  const owner=offlineOwner;
  if (owner&&!offlineDownload) {
    const preference=await modLibraryPreference(owner).catch(()=>null);
    if (preference?.enabled?.length) await restoreStartupMods(owner,session,preference);
  }
  render();
  if (!restoreRoom) void playMenuOpening();
  try {
    if (!offlineDownload) await initializeOnline(restoreRoom,session);
  } finally {
    if (screen==='stats') openStatsHistory({keepSelection:true});
  }
}
async function playtestHistoryRequest(query) {
  const response=await fetch('/api/playtest-history?'+query);
  if (!response.ok) throw new Error('Local playtest history is unavailable.');
  return response.json();
}

async function startPlaytestHistory() {
  screen='stats';
  historyTab=onlineQuery.get('tab')==='history'?'history':'stats';
  historyLoading=true;
  render({focusHeading:true});
  let revision=null;
  const refresh=async()=>{
    if (screen!=='stats'||selectedRun||panel||historyTransfer||document.hidden&&!historyLoading) return;
    let changed=false;
    try {
      const update=await playtestHistoryRequest(new URLSearchParams(revision===null?{}:{revision}));
      if (update.runs) {
        localRuns=update.runs;
        revision=update.revision;
        changed=true;
      }
      changed||=Boolean(historyError);
      historyError='';
    } catch {
      changed||=!historyError;
      historyError='Local playtest history is unavailable. Retrying…';
    }
    historyLoading=false;
    if (changed&&screen==='stats'&&!selectedRun&&!historyTransfer) render();
  };
  const poll=async()=>{
    await refresh();
    setTimeout(poll,2000);
  };
  try { importedRuns=await loadImportedRuns(offlineOwner); }
  catch { historyTransferNotice='Imported runs could not be loaded.'; }
  void poll();
}

if (playtestHistoryView) void startPlaytestHistory();
else void startGame();
