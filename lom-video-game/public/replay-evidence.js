// Keep pending events out of game state so previews, undo snapshots, and online
// board projections cannot serialize them. The replay owns committed events.
const pending=new WeakMap();
export const beginReplayEvidence=(state,restoresRevision)=>pending.set(state,{events:[],restoresRevision});
export function takeReplayEvidence(state) {
  const events=pending.get(state);
  pending.delete(state);
  return events;
}

export function replaySource(source) {
  if (!source) return undefined;
  const {type,id,seat,tokenCredits}=source;
  return {type,id,seat,...(tokenCredits?.length?{credits:tokenCredits.map(({id,seat})=>({id,seat}))}:{})};
}

export function replayTarget(state,actor) {
  if (!actor) return undefined;
  let seat=state.party.indexOf(actor);
  if (seat<0) seat=state.combat?.heroes.indexOf(actor)??-1;
  if (seat>=0) return {type:'hero',seat,id:state.party[seat].id};
  if (actor.id==='location') return {type:'location',id:state.node.location};
  if (actor.kind) return {type:'enemy',id:actor.kind,instance:actor.id};
}

export function recordReplayEvidence(state,event) {
  const events=pending.get(state)?.events;
  if (!events) return;
  const {phase,node,combat}=state;
  events.push({...event,phase,node:node?.id,depth:node?.depth,encounter:node?.encounter,location:node?.location,round:combat?.round});
}

const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const string=value=>typeof value==='string'&&value.length<=120;
const optional=(value,check)=>value===undefined||check(value);
const seat=value=>Number.isInteger(value)&&value>=0&&value<6;
const basicRef=value=>object(value)&&optional(value.type,string)&&optional(value.id,string)&&optional(value.instance,string)&&
  optional(value.seat,seat);
const ref=value=>basicRef(value)&&optional(value.credits,credits=>Array.isArray(credits)&&credits.every(basicRef));
const eventKinds=new Set(['fight','damage','healing','overkill','attack-check','card-draw','card-play','card-stat',
  'token-created','token-used','token-impact','opponent-effect','effect-avoided','action','energy-cleanup','virtue','deck-change','campfire']);

function validEvent(event) {
  return object(event)&&eventKinds.has(event.kind)&&
    ['phase','node','encounter','location','field','outcome','category','token','usage','result','rank'].every(key=>optional(event[key],string))&&
    ['depth','round','amount','attempted','count','bonus','floating'].every(key=>optional(event[key],Number.isFinite))&&
    ['red','applied','defeated','prevented','consumed'].every(key=>optional(event[key],value=>typeof value==='boolean'))&&
    ['source','target','before','after'].every(key=>optional(event[key],ref))&&
    optional(event.credits,credits=>Array.isArray(credits)&&credits.every(ref));
}

export function validReplayEvidence(evidence) {
  return object(evidence)&&evidence.version===1&&Number.isSafeInteger(evidence.revision)&&
    optional(evidence.restoresRevision,Number.isSafeInteger)&&
    Array.isArray(evidence.events)&&evidence.events.every(validEvent);
}

// The visual timeline keeps undone decisions for playback. Stat consumers follow
// only the surviving branch and skip segments with no structured recording.
export function committedReplayEvidence(replay) {
  const branch=[];
  for (const frame of replay?.frames??[]) {
    const evidence=frame.evidence;
    if (evidence?.version!==1) {
      branch.length=0;
      continue;
    }
    if (evidence.restoresRevision!==undefined) {
      const restored=branch.findLastIndex(entry=>entry.revision===evidence.restoresRevision);
      branch.length=restored+1;
    }
    branch.push(evidence);
  }
  return branch.flatMap(frame=>frame.events);
}
