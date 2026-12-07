import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readReplayExport } from './public/run-replay.js';
import { parseSeed, seedKey } from './public/seed.js';
import { isRunDevice, keepRunHistory } from './public/run-history.js';
import { backfillRedDraws, needsRedDrawBackfill } from './public/red-draw-history.js';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string';
const number = value => Number.isFinite(value);
const optional = (value, matches) => value == null || matches(value);
const list = (value, matches) => Array.isArray(value) && value.every(matches);
const words = value => list(value,text);
const numbers = value => list(value,number);
const fields = (value, names, matches) => names.every(name=>optional(value[name],matches));
const identifier = value => text(value) && /^[a-zA-Z0-9_+ .-]{1,100}$/.test(value) &&
  !Object.hasOwn(Object.prototype,value) && value!=='prototype';
const ids = value => list(value,identifier);
const counts = value => object(value) && Object.entries(value).every(([key,value])=>identifier(key)&&number(value));
const namedTotals = value => object(value) && Object.entries(value).every(([key,row])=>identifier(key)&&counts(row));
const cardRef = value => object(value) && ['card','energy','heroic'].includes(value.type) && identifier(value.id);
const deck = value => object(value) && fields(value,['cards','energy','heroic'],ids);
const use = value => object(value) && identifier(value.id) &&
  fields(value,['seat','played','replayed','activated','energy','drawn','leftInHand','damage','kills','dealt','triggered','lost'],number) &&
  fields(value,['dotDamage','hpSaved','healed','overhealing','readyAtCleanup','drawnOutsideRed','removedUnplayed','cardsDrawn','cardsDrawnOutsideRed','pushRanks','enemiesPushed','tokensGenerated',
    'energyRefreshed','energyRefreshedOutsideRed','energyPlayedOutsideRed','cardsLost','cardsDiscarded','breakpointsMet','tokensSpent','tokensConsumed','energyGenerated','refreshed','downgraded'],amount=>number(amount)&&amount>=0) &&
  fields(value,['damageByType','mitigationByType','playsByRank','tokensCreated'],counts) &&
  optional(value.extraPlays,amount=>Number.isInteger(amount)&&amount>=0) &&
  optional(value.presentRounds,rounds=>list(rounds,round=>Number.isInteger(round)&&round>0)) &&
  fields(value,['tokensSpentByType','tokensConsumedByType'],map=>
    counts(map)&&Object.values(map).every(amount=>Number.isInteger(amount)&&amount>=0));
const source = value => use(value) && identifier(value.type) &&
  fields(value,['tokensApplied','heroDebuffsApplied','cursesGiven'],amount=>Number.isInteger(amount)&&amount>=0);
const hit = value => object(value) && number(value.amount) && source(value.source) && identifier(value.target) &&
  fields(value,['totalDamage','enemiesHit','locationsHit'],number) &&
  optional(value.overkillDamage,amount=>number(amount)&&amount>=0&&amount<=value.amount) &&
  optional(value.totalOverkillDamage,amount=>number(amount)&&amount>=0&&amount<=(value.totalDamage??value.amount));
const opponent = value => object(value) && fields(value,['seen','defeated','flipped','damageTaken'],number) &&
  optional(value.damageMitigated,amount=>number(amount)&&amount>=0) && optional(value.defeatedBy,counts);
const enemyInstance = value => object(value) && identifier(value.kind) && number(value.hpLost) && value.hpLost>=0 &&
  counts(value.bySeat) && Object.values(value.bySeat).every(amount=>amount>=0&&amount<=value.hpLost);
const fight = value => object(value) && identifier(value.encounter) && identifier(value.location) &&
  ['won','lost','ongoing'].includes(value.result) && number(value.rounds) &&
  fields(value,['depth','durationMs','damageDealt'],number) &&
  list(value.party,hero=>deck(hero) && number(hero.startHp) && number(hero.damage) && number(hero.healed) &&
    fields(hero,['endHp','damageDealt','kills','healingGiven','overhealing'],number) &&
    fields(hero,['defenseProvided'],amount=>number(amount)&&amount>=0) &&
    fields(hero,['unusedEnergy','energyCleanupRounds'],amount=>Number.isInteger(amount)&&amount>=0) &&
    fields(hero,['damageByType','tokenDamage','tokenGains','tokensApplied','tokensConsumed','tokenPeaks','appliedTokenPeaks','prevented','wardBlocks','attackChecks','attackCheckDraws','combatDamageByRound','combatCursesByRound','combatEnemyCursesByRound',
      'heroTokenGains','heroTokenPeaks','heroTokenUses','tokensUsed','tokensSpent','marksConsumed','tokenBreakpoints','control'],counts) &&
    fields(hero,['actionTotals','tokenImpactByType','heroTokenImpact','indirectTokenImpact'],namedTotals) &&
    optional(hero.biggestHit,hit) && optional(hero.biggestAreaHit,hit)) &&
  fields(value,['energyOutsideRed','enemiesPushed','cardsDrawnOutsideRed','cardsLostInRed','presenceTrackedFromRound','enemyTokensGenerated'],amount=>Number.isInteger(amount)&&amount>=0) &&
  list(value.cards,use) && list(value.relics,use) && optional(value.heroicUses,rows=>list(rows,use)) && optional(value.basicEnergyUses,rows=>list(rows,use)) && list(value.sources,source) &&
  object(value.enemies) && Object.entries(value.enemies).every(([id,row])=>identifier(id)&&opponent(row)) &&
  optional(value.enemyInstances,rows=>object(rows)&&Object.entries(rows).every(([id,row])=>identifier(id)&&enemyInstance(row))) &&
  fields(value,['actions','tokenGains','tokensApplied','tokensConsumed','damageByType','tokenPeaks','appliedTokenPeaks',
    'heroTokenGains','heroTokenPeaks','heroTokenUses','tokensUsed','tokensSpent','marksConsumed','tokenBreakpoints'],counts) &&
  fields(value,['tokenDamage','tokenImpactByType','heroTokenImpact','indirectTokenImpact','actionTotals'],namedTotals) &&
  optional(value.biggestHit,hit) && optional(value.biggestAreaHit,hit) &&
  ['cardFlow','abilityUsageTracking','energyTracking','nonRedActionTracking','actionPhaseTracking','supportTracking','areaHitTracking','cardImpactTracking','enemyEffectsTracking','locationEffectsTracking','enemyMitigationTracking']
    .every(key=>optional(value[key],flag=>typeof flag==='boolean')) &&
  optional(value.locationStats,place=>opponent(place)&&namedTotals(place.bySeat)&&
    optional(place.damageToEnemies,amount=>number(amount)&&amount>=0) &&
    optional(place.tokensCreated,amount=>Number.isInteger(amount)&&amount>=0) &&
    optional(place.destroyedRound,amount=>Number.isInteger(amount)&&amount>0)) &&
  (value.alternatives===undefined||list(value.alternatives,node=>object(node)&&
    fields(node,['encounter','location'],identifier)));
const pick = value => object(value) && identifier(value.id) && optional(value.seat,number);
const detail = value => object(value) && optional(value.build,identifier) &&
  optional(value.mapVirtuesSeen,ids) &&
  optional(value.mapReveals,nodes=>list(nodes,node=>object(node)&&identifier(node.id)&&
    identifier(node.encounter)&&identifier(node.location)&&number(node.depth))) &&
  optional(value.phaseTimes,entries=>list(entries,entry=>object(entry)&&['rewards','formation','map','combat'].includes(entry.phase)&&
    ['draft','virtues','formation','map','combat'].includes(entry.step)&&Number.isInteger(entry.act)&&entry.act>=1&&entry.act<=4&&
    number(entry.durationMs)&&entry.durationMs>=0)) && optional(value.phaseTimesPartial,flag=>typeof flag==='boolean') &&
  list(value.decks,deck) && list(value.fights,fight) &&
  list(value.campfires,fire=>object(fire)&&number(fire.depth)&&numbers(fire.before)&&numbers(fire.after)) &&
  list(value.drafts,draft=>object(draft)&&list(draft.pairs,row=>list(row,pair=>pick(pair)&&identifier(pair.virtue)))&&
    list(draft.adds,pick)) &&
  list(value.virtues,use=>object(use)&&identifier(use.name)&&number(use.seat)&&
    optional(use.before,cardRef)&&optional(use.after,cardRef)) &&
  (value.deckChanges===undefined||list(value.deckChanges,change=>pick(change)&&optional(change.source,identifier)&&optional(change.depth,number)));

const replayActor = actor => object(actor) && fields(actor,['id'],identifier) &&
  fields(actor,['hp','slot','abilityCount','energyCount'],number) &&
  fields(actor,['hand','inPlay'],ids) && optional(actor.intentions,numbers) && optional(actor.tokens,counts) &&
  optional(actor.piles,numbers) && optional(actor.energy,sources=>list(sources,source=>object(source)&&identifier(source.id)));
const replayFrame = frame => fields(frame,['phase','encounter','location','card'],identifier) &&
  optional(frame.round,number) && optional(frame.notes,words) && optional(frame.prompt,text) &&
  frame.party.every(replayActor) && optional(frame.foes,foes=>list(foes,replayActor)) &&
  optional(frame.locationState,replayActor) && optional(frame.cards,cards=>list(cards,cardRef)) &&
  optional(frame.destinations,nodes=>list(nodes,node=>object(node)&&fields(node,['encounter','location'],identifier))) &&
  optional(frame.rewards,reward=>list(reward.rows,row=>list(row,pair=>pick(pair)&&identifier(pair.virtue)))&&
    optional(reward.tasks,tasks=>list(tasks,words))&&
    optional(reward.picks,picks=>list(picks,row=>list(row,pick=>reward.summary?numbers(pick):optional(pick,number))))&&
    optional(reward.adds,adds=>list(adds,id=>optional(id,identifier)))&&optional(reward.bonus,text));

export const offlineHistoryId = id => text(id) && /^(?:\d{1,10}|s(?:[a-f0-9]{4}){1,24}):\d{1,16}$/.test(id);
export function validOfflineRecap(run) {
  let seed;
  try { seed=parseSeed(run?.seed); } catch { return false; }
  if (!object(run)||run.mode!=='offline'||!['victory','defeat','abandoned'].includes(run.outcome)||
      !offlineHistoryId(run.id)||seed===undefined||!run.id.startsWith(seedKey(seed)+':')||
      !Number.isSafeInteger(run.finishedAt)||run.finishedAt<=0||
      !fields(run,['turns','durationMs'],number)||!optional(run.device,isRunDevice)||!words(run.route)||!words(run.rewards)||
      !list(run.party,hero=>object(hero)&&identifier(hero.id)&&text(hero.name)&&number(hero.hp)&&ids(hero.modifiers)&&
        fields(hero,['abilities','energy','heroic'],words)&&fields(hero,['deckIds','energyIds'],ids)&&
        optional(hero.secondHeroicEnergyHeroId,identifier)&&
        optional(hero.heroicIds,sources=>list(sources,source=>object(source)&&identifier(source.id)))&&
        (!hero.deckIds||ids(hero.energyIds)))||run.party.length<1||run.party.length>6||!optional(run.detail,detail)) return false;
  if (run.replay===undefined) return true;
  try {
    // The game stores references to catalog assets, never externally supplied image URLs.
    const {replay}=readReplayExport(JSON.stringify({schema:1,runs:[run]}));
    return replay.frames.every(replayFrame);
  } catch { return false; }
}

const ownerKey = user => createHash('sha256').update(user).digest('hex');
const accountFolder = (directory,user) => resolve(directory,'offline-history',ownerKey(user));
const json = path => JSON.parse(readFileSync(path,'utf8'));
const atomic = (path,value) => {
  writeFileSync(path+'.new',JSON.stringify(value),{mode:0o600});
  renameSync(path+'.new',path);
};

export function storeOfflineRecap(directory,user,name,run) {
  const folder=accountFolder(directory,user);
  if (existsSync(resolve(folder,run.id+'.erased'))) return false;
  if (!keepRunHistory(run)) return true;
  mkdirSync(folder,{recursive:true,mode:0o700});
  const path=resolve(folder,run.id+'.json');
  const {replay,replayAvailable,...summary}=run;
  if (!isRunDevice(summary.device)&&existsSync(path)) {
    const {device}=json(path);
    if (isRunDevice(device)) summary.device=device;
  }
  atomic(resolve(folder,'account.json'),{user,name});
  if (replay) atomic(resolve(folder,run.id+'.replay'),replay);
  atomic(path,{...summary,...(replay?{replayAvailable:true}:{})});
  return true;
}

export function removeOfflineRecap(directory,user,id) {
  for (const suffix of ['.json','.replay']) {
    try { unlinkSync(resolve(accountFolder(directory,user),id+suffix)); }
    catch (error) { if (error.code!=='ENOENT') throw error; }
  }
}

export function eraseOfflineRecap(directory,user,id) {
  const folder=accountFolder(directory,user);
  mkdirSync(folder,{recursive:true,mode:0o700});
  atomic(resolve(folder,id+'.erased'),true);
  removeOfflineRecap(directory,user,id);
}

export function erasedOfflineRecaps(directory,user) {
  const folder=accountFolder(directory,user);
  return (existsSync(folder)?readdirSync(folder):[])
    .filter(file=>file.endsWith('.erased')).map(file=>file.slice(0,-7)).filter(offlineHistoryId);
}

export function offlineHistory(directory,user,id) {
  const folder=accountFolder(directory,user);
  if (!existsSync(folder)) return [];
  const files=id?[id+'.json']:readdirSync(folder).filter(file=>offlineHistoryId(file.slice(0,-5))&&file.endsWith('.json'));
  return files.flatMap(file=>{
    const path=resolve(folder,file);
    if (!existsSync(path)||existsSync(resolve(folder,file.slice(0,-5)+'.erased'))) return [];
    const summary=json(path);
    if (!keepRunHistory(summary)) return [];
    const needsBackfill=needsRedDrawBackfill(summary);
    if (!needsBackfill&&(!id||!summary.replayAvailable)) return [summary];
    const pathToReplay=resolve(folder,file.slice(0,-5)+'.replay');
    try {
      const replay=json(pathToReplay);
      const corrected=needsBackfill?backfillRedDraws(summary,replay).run:summary;
      return [id?{...corrected,replay}:corrected];
    } catch (error) {
      if (error.code!=='ENOENT'&&!(error instanceof SyntaxError)) throw error;
      return [summary];
    }
  });
}

export function offlineHistoryAccounts(directory) {
  const root=resolve(directory,'offline-history');
  return (existsSync(root)?readdirSync(root):[]).flatMap(folder=>{
    if (!/^[a-f0-9]{64}$/.test(folder)) return [];
    const path=resolve(root,folder,'account.json');
    return existsSync(path)?[json(path)]:[];
  });
}
