import { partyEnergyLossPrompt } from './effect-runtime.js?v=v660';
import { takeReplayEvidence, validReplayEvidence } from './replay-evidence.js?v=v556';
import { availableNodes } from './engine.js?v=v556';
import { cards, encounters, encounterName, enemies, heroes, heroSlot, locations, relics } from './content.js?v=v449';

const outcomeLabel={victory:'Victory!',defeat:'Defeat',abandoned:'Adventure abandoned'};
const locationName=id=>locations[id]?.name??'Location';
const energyName=id=>heroes[id]?.energyName??relics[id]?.name??'Basic Energy';
const abilityName=id=>cards[id]?.name??'Ability';
const copyTokens=tokens=>Object.fromEntries(Object.entries(tokens??{}).filter(([,count])=>count>0));

function snapshot(state, votes) {
  const battle=state.combat;
  const party=state.party.map((hero,seat)=>{
    const actor=battle?.heroes[seat];
    return {
      id:hero.id,hp:hero.hp,rank:hero.rank,slot:heroSlot(state.party,hero),
      ...(actor?{
        focus:actor.focus,mana:actor.mana,floating:actor.floating,tokens:copyTokens(actor.tokens),
        hand:actor.hand.map(card=>card.id),handCount:actor.hand.length,
        energy:actor.energy.map(({id,ready,upgraded})=>({id,ready,upgraded})),
        inPlay:actor.played.map(card=>card.id),
        piles:[actor.draw.length,actor.discard.length,actor.loss.length]
      }:{abilityCount:hero.deck.length,energyCount:hero.energy.length+hero.heroic.length})
    };
  });
  const reward=state.reward;
  const revealed=new Set(state.revealedNodes);
  return {
    phase:state.phase,encounter:state.node?.encounter,location:state.node?.location,depth:state.node?.depth,
    round:battle?.round,party,campfire:state.campfire,ready:[...(votes?.ready??[])],
    ...(battle?{
      foes:battle.enemies.filter(foe=>!foe.dead&&foe.hp!==0).map(foe=>({
        id:foe.kind,hp:foe.hp,slot:foe.slot,intentions:[...foe.intentions],tokens:copyTokens(foe.tokens)
      })),
      locationState:battle.location.hp===0?null:{
        hp:battle.location.hp,slot:battle.location.slot,intentions:[...(battle.location.intentions??[])],tokens:copyTokens(battle.location.tokens)
      },
      prompt:battle.prompt?.label
    }:{}),
    ...(state.phase==='map'?{destinations:availableNodes(state).map(node=>revealed.has(node.id)
      ?{encounter:node.encounter,location:node.location,depth:node.depth,region:encounters[node.encounter].region}
      :{region:encounters[node.encounter].region})}:{}),
    ...(state.phase==='rewards'&&reward?{
      rewards:{rows:reward.rows.map(row=>row.map(pair=>({id:pair.card.id,virtue:pair.virtue}))),
        picks:reward.picks.map(picks=>[...picks]),tasks:reward.tasks.map(tasks=>[...tasks]),locked:reward.locked,
        adds:reward.add?.map(card=>card?.id)??[],bonus:reward.bonus}
    }:{})
  };
}

function describeDecision(state,command,seat) {
  const actor=state.combat?.heroes[seat];
  const prompt=state.combat?.prompt?.partyEnergyLoss?partyEnergyLossPrompt(state.combat,seat):state.combat?.prompt;
  const who=state.party[seat]&&heroes[state.party[seat].id].name;
  const owned=(title,id)=>({title:who?who+' · '+title:title,card:id});
  switch(command.type) {
    case 'play': {
      const id=actor?.hand.find(card=>card.key===command.key)?.id;
      const target=command.target==='location'?locationName(state.node?.location)
        :enemies[state.combat?.enemies.find(foe=>foe.id===command.target)?.kind]?.name;
      return owned('Played '+abilityName(id)+(target?' → '+target:''),id);
    }
    case 'enhancement': {
      const id=actor?.played.find(card=>card.key===command.key)?.id;
      return owned('Activated '+abilityName(id),id);
    }
    case 'activate':
    case 'lose-relic':
    case 'downgrade':
      return owned(({activate:'Activated ', 'lose-relic':'Lost ',downgrade:'Downgraded '})[command.type]+energyName(actor?.energy[command.index]?.id));
    case 'activate-energy': return owned('Activated ready Energy');
    case 'choose-effect': return {...owned((prompt?.label??'Choice')+' → '+(
      command.options?.map(index=>prompt?.choices[index]?.[0]).filter(Boolean).join(', ')||prompt?.choices[command.option]?.[0]||'Resolved'
    )),
      publicTitle:owned(prompt?.label??'Resolved a choice').title};
    case 'cancel-card': return owned('Canceled the card action');
    case 'pick': {
      const pair=state.reward?.rows[command.row]?.[command.col];
      const selected=state.reward?.picks[seat]?.some((value,index)=>index%2===command.row&&value===command.col);
      return owned((selected?'Deselected ':'Picked ')+abilityName(pair?.card.id)+' · '+(pair?.virtue??'Virtue'),pair?.card.id);
    }
    case 'resolve-reward': return owned('Resolved '+(state.reward?.tasks[seat]?.[command.task]??'a Virtue'));
    case 'reveal-add': return owned('Revealed Add choices');
    case 'move': return owned('Moved ranks');
    case 'formation-move': return owned('Changed starting slot');
    case 'confirm-formation': return {title:'Confirmed starting formation'};
    case 'reveal-map': return {title:'Revealed travel options'};
    case 'route-ballot': {
      const node=command.id&&state.route.flat().find(node=>node.id===command.id);
      return owned(node?'Voted for '+encounterName(node):'Cleared their route vote');
    }
    case 'travel': {
      const node=state.route.flat().find(node=>node.id===command.id);
      const {routeRoll}=command;
      const votes=routeRoll?.choices.find(({id})=>id===command.id)?.count;
      const odds=routeRoll?.choices.length>1?` (${votes} of ${routeRoll.total} votes)`:'';
      return {title:'Traveled to '+(encounterName(node)??'Encounter')+odds};
    }
    case 'campfire': return {title:'Used the campfire'};
    case 'claim': return {title:'Claimed Rewards'};
    case 'continue': return {title:'Finished Rewards'};
    case 'end': return {title:'Ended the Hero Turn'};
    case 'ready': return owned(command.ready?'Readied':'Unreadied');
    case 'hallway': return owned('Spent Move on Neverending Hallway');
    case 'undo': return {title:'Undid the previous action'};
    case 'debug': return {title:command.action==='previous-phase'?'Debug · Restored previous phase':'Debug · '+command.action};
    default: return {title:command.type};
  }
}

export function startReplay(state) {
  state.replay={version:1,frames:[{...snapshot(state),title:'Opening draft',
    evidence:{version:1,revision:state.revision,events:[]}}]};
}

export function recordDecision(previous,next,command,seat,votes) {
  const owner=command.hero??previous.combat?.contexts[previous.combat?.prompt?.context]?.hero??seat;
  const replay=previous.replay??{version:1,partial:true,frames:[{...snapshot(previous),title:'Recording resumed here'}]};
  const notes=command.type==='undo'||command.type==='cancel-card'?[]
    :next.log.slice(0,Math.max(0,next.log.length-previous.log.length)).reverse();
  const recorded=takeReplayEvidence(next);
  const restoresRevision=command.type==='undo'?next.revision:recorded?.restoresRevision;
  const evidence=recorded||restoresRevision!==undefined||previous===next&&replay.frames.at(-1)?.evidence
    ?{version:1,revision:next.revision,restoresRevision,events:recorded?.events??[]}:undefined;
  next.replay={...replay,frames:[...replay.frames,{
    ...snapshot(next,votes),...describeDecision(previous,command,owner),seat:owner,notes,...(evidence?{evidence}:{})
  }]};
}

export function withoutReplayEvidence(replay) {
  return {...replay,frames:replay.frames.map(({evidence,...frame})=>frame)};
}

const replayCoverage=replay=>replay?.frames?.length?(replay.summary?1:replay.partial?2:3):0;

export function retainRecordedReplay(run, previous) {
  if (run.id!==previous?.id||run.mode!==previous.mode||run.outcome!==previous.outcome||
      run.finishedAt!==previous.finishedAt) return run;
  const coverage=replayCoverage(run.replay);
  if (replayCoverage(previous.replay)>coverage) return {...run,replayAvailable:true,replay:previous.replay};
  if (!coverage&&previous.replayAvailable&&!run.replayAvailable) return {...run,replayAvailable:true};
  return run;
}

export function replayRecapBadge(run) {
  if (run.replay?.frames?.length) {
    if (run.replay.summary) return 'Replay summary only';
    return run.replay.partial?'Replay incomplete':'';
  }
  return run.replayAvailable?'':'Replay summary only';
}

export function replayForSeat(replay,seat) {
  if (!replay||seat===null) return replay;
  // The server retains the full journal. Account exports must not reveal
  // another seat's draws, sources, or resource use through evidence fields.
  return {...replay,frames:replay.frames.map(({evidence,...frame})=>({
    ...frame,title:frame.seat!==seat?frame.publicTitle??frame.title:frame.title,
    notes:frame.seat===seat?frame.notes:[],
    ...(frame.seat!==seat&&frame.publicTitle?{card:undefined}:{}),
    party:frame.party.map((hero,index)=>index===seat?hero:{...hero,hand:undefined})
  }))};
}

function legacyFrames(run) {
  const detail=run.detail;
  const party=run.party.map(hero=>({id:hero.id}));
  const frames=[];
  const draftAt=depth=>{
    for(const [index,draft] of (detail?.drafts??[]).entries()) {
      if (draft.depth!==depth||!draft.pairs?.length) continue;
      const title=depth<0?'Opening draft':'Rewards after '+(encounterName(draft)??'Encounter');
      const picks=party.map((_,seat)=>draft.pairs.flatMap((row,r)=>row.flatMap((pair,c)=>pair.seat===seat?[[r,c]]:[])));
      frames.push({phase:'rewards',title,party,rewards:{rows:draft.pairs,picks,locked:draft.status==='claimed',summary:true,bonus:draft.bonus}});
      for(const virtue of detail.virtues?.filter(item=>item.draft===index)??[]) {
        frames.push({phase:'rewards',title:heroes[party[virtue.seat]?.id]?.name+' · '+virtue.name,party,
          cards:[virtue.before,virtue.after].filter(Boolean)});
      }
    }
  };
  const campAt=depth=>{
    for(const camp of detail?.campfires?.filter(item=>item.depth===depth)??[]) {
      frames.push({phase:'map',title:'Used the campfire',campfire:true,party:party.map((hero,i)=>({...hero,hp:camp.after[i]})),
        notes:[camp.before.join(' / ')+' → '+camp.after.join(' / ')+' HP']});
    }
  };
  draftAt(-1);
  campAt(-1);
  for(const [index,fight] of (detail?.fights??[]).entries()) {
    const depth=fight.depth??index;
    frames.push({phase:'map',encounter:fight.encounter,location:fight.location,depth,title:'Traveled to '+(encounterName({...fight,depth})??'Encounter'),
      party:party.map((hero,i)=>({...hero,hp:fight.party[i]?.startHp})),destinations:fight.alternatives});
    frames.push({phase:'combat',encounter:fight.encounter,location:fight.location,depth,round:fight.rounds,
      title:{won:'Encounter won',lost:'Encounter lost'}[fight.result]??'Encounter recorded',
      party:party.map((hero,i)=>({...hero,hp:fight.party[i]?.endHp})),
      notes:[fight.damageDealt+' damage dealt · '+fight.party.reduce((sum,hero)=>sum+hero.damage,0)+' damage taken']});
    draftAt(fight.depth);
    campAt(fight.depth);
  }
  if (!detail?.fights?.length) {
    frames.push(...(run.rewards??[]).map(title=>({phase:'rewards',title,party})));
    frames.push(...run.route.map(name=>({phase:'map',title:'Cleared '+name,party})));
  }
  frames.push({phase:run.outcome,title:outcomeLabel[run.outcome]??run.outcome,party:run.party.map(({id,hp})=>({id,hp}))});
  return frames;
}

export function playback(run) {
  const replay=run.replay;
  if (replay?.version===1&&replay.frames?.length) return {...replay};
  return {version:1,summary:true,frames:legacyFrames(run)};
}

export function readReplayExport(text) {
  const {schema,runs}=JSON.parse(text);
  const isObject=value=>value&&typeof value==='object'&&!Array.isArray(value);
  const objectList=value=>Array.isArray(value)&&value.every(isObject);
  const [run]=Array.isArray(runs)?runs:[];
  if (schema!==1||runs?.length!==1||!isObject(run)||!objectList(run.party)||!run.party.length||
      !Array.isArray(run.route)||!Object.hasOwn(outcomeLabel,run.outcome)) {
    throw Error('Choose a JSON export for one run.');
  }
  const replay=playback(run);
  if (replay.frames.length>10000||!replay.frames.every(frame=>isObject(frame)&&typeof frame.title==='string'&&
      (frame.evidence===undefined||validReplayEvidence(frame.evidence))&&
      objectList(frame.party)&&(frame.foes===undefined||objectList(frame.foes))&&
      (frame.destinations===undefined||objectList(frame.destinations))&&
      (frame.rewards===undefined||isObject(frame.rewards)&&Array.isArray(frame.rewards.rows)&&frame.rewards.rows.every(objectList))&&
      frame.party.every(hero=>hero.energy===undefined||objectList(hero.energy)))) {
    throw Error('This file does not contain a valid replay.');
  }
  return {run,replay};
}
