import { createHash } from 'node:crypto';
import {
  availableNodes, canBatchActivate, campfireNeedsHealing, canDowngradeHeroicEnergy, canMoveHero, canReady,
  cardCost, combatTargets, completedRewardAction, createRun, describeCard, dispatch, forecastCard, heroTurnOpen,
  incomingDamage, maximumX, playability, rewardOptions, supply, tidecallerEaseChoice
} from '../public/engine.js';
import { enemies, encounterName, heroes, heroSlot, heroSlots, locations, relics } from '../public/content.js';
import { abilitiesOnActivate } from '../public/effects-2027.js';
import { summarizeRun } from '../public/run-history.js';
import { recordDecision, startReplay } from '../public/run-replay.js';
import { patchNotes } from '../public/patch-notes.js';
import { adventureActNumber } from '../public/run-stats.js';

const ended=state=>['victory','defeat'].includes(state.phase);
const nameOf=id=>heroes[id]?.name??relics[id]?.name??'Basic Energy';
const displayFoe=actor=>enemies[actor.kind]?.name??actor.name;

export function quickParty(seed,ids,mentors) {
  const order=Object.keys(heroes).map(id=>[id,createHash('sha256').update(JSON.stringify([seed,id])).digest('hex')])
    .sort((a,b)=>a[1].localeCompare(b[1])).map(([id])=>id);
  const party=ids??order.slice(0,3);
  if (!party.length||party.length>6||new Set(party).size!==party.length||party.some(id=>!Object.hasOwn(heroes,id))) {
    throw Error('Choose one to six distinct hero IDs.');
  }
  if (mentors&&(party.length>2||mentors.length!==party.length)) {
    throw Error('Supply one second Heroic Energy per hero in a one- or two-hero party.');
  }
  const extras=mentors??order.filter(id=>!party.includes(id));
  return party.map((id,seat)=>({id,...(party.length<=2?{mentor:extras[seat]}:{})}));
}

function visibleCard(card) {
  const {id,key}=card;
  const {name,type,cost,positions,range,effects}=describeCard(card);
  return {id,key,name,type,cost,positions,range,effects};
}

function describeFoe(actor,location) {
  return {id:actor.id,name:location??displayFoe(actor),hp:actor.hp,slot:actor.slot,
    tokens:actor.tokens,intentions:actor.intentions};
}

function draftValue(card) {
  const def=describeCard(card);
  const effort=def.cost==='X'?2:def.cost??5;
  const effects=def.effects??[];
  return (def.range??0)*.5-effort*.7+(def.positions?.length??0)*.35+
    (def.type==='Aggressive'?2.2:0)+effects.length*.6+
    effects.reduce((score,[step,amount])=>score+(step==='hit'?1+(typeof amount==='number'?amount*.45:.6):
      step==='heal'||step==='draw'?1.2:0),0);
}

function rewardChoices(state,add,includeRevisions=false) {
  const advance=completedRewardAction(state);
  if (advance) {
    add(advance,{type:advance});
    if (!includeRevisions||advance==='continue') return;
  }
  const {reward}=state;
  if (!reward.locked) {
    for (const [hero,picks] of reward.picks.entries()) {
      const slot=picks.indexOf(null);
      const rows=includeRevisions?reward.rows.map((_,row)=>row):slot<0?[]:[slot%2];
      for (const row of rows) {
        const taken=new Set(reward.picks.flatMap(other=>other.filter((_,index)=>index%2===row)));
        reward.rows[row].forEach(({card,virtue},col)=>{
          if (taken.has(col)&&!includeRevisions) return;
          const selected=picks.some((pick,index)=>index%2===row&&pick===col);
          const verb=selected?'deselects':taken.has(col)?'takes':'drafts';
          const score=draftValue(card)+({Improve:1.4,Discover:1,Hone:.8,Refine:.2}[virtue]??0);
          add(`${nameOf(state.party[hero].id)} ${verb} ${describeCard(card).name} with ${virtue}`,
            {type:'pick',hero,row,col},score,{card:visibleCard(card),virtue});
        });
      }
    }
    return;
  }
  for (const [hero,tasks] of reward.tasks.entries()) {
    for (const [task,virtue] of tasks.entries()) {
      if (virtue==='Add'&&!reward.add) {
        add('Reveal cards for Add',{type:'reveal-add',hero,task});
        continue;
      }
      const options=virtue==='Add'?reward.add.flatMap((card,key)=>card?[{key,label:describeCard(card).name,score:draftValue(card)}]:[]):
        rewardOptions(state,hero,virtue).map(option=>{
          const card=state.party[hero].deck.find(entry=>'c-'+entry.key===option.key);
          const score=virtue==='Improve'?(card?draftValue(card):.8):-(card?draftValue(card):0);
          return {...option,score};
        });
      for (const {key,label,score} of options.length?options:[{label:'',score:0}]) {
        add(label?`${virtue} · ${label}`:virtue,{type:'resolve-reward',hero,task,option:key},score);
      }
    }
  }
}

const tokenValue={bleed:2,poison:1.4,vulnerable:1.25,blind:1.5,weak:1.3,mark:1,
  tough:.9,block:1.4,stealth:1.65,strength:1.1,keen:1,power:.4,move:.35,focus:.65,mana:.65,ward:.5};

function forecastScore(state,forecast) {
  return (forecast?.changes??[]).reduce((score,change)=>{
    const foe=change.id.startsWith('target:');
    const target=foe?(change.id==='target:location'?state.combat.location:
      state.combat.enemies.find(actor=>'target:'+actor.id===change.id)):null;
    const damage=change.damage??0;
    const hit=(damage+(change.minDamage??damage))/2;
    const targetHP=target?.hp;
    const factor=change.id==='target:location'?1.12:1;
    const dealt=foe&&targetHP!==null?Math.min(targetHP??hit,hit)*factor:0;
    const defeat=foe?(change.defeated?1:change.defeatChance??0)*4:0;
    return score+dealt+defeat+2*(change.healing??0)+(change.energy??0)*.9+
      (change.tokens??[]).reduce((sum,token)=>sum+Math.max(0,token.amount)*(tokenValue[token.id]??.25),0);
  },0);
}

function combatChoices(state,add) {
  const {combat}=state;
  const slots=heroSlots(state.party.length);
  const attacks=incomingDamage(state);
  const danger=(threat,partySlots)=>{
    return state.party.reduce((total,hero,seat)=>{
      if (hero.hp<=0) return total;
      const hit=threat[partySlots[seat]].damage;
      return total+Math.min(hero.hp,hit)+(hit>=hero.hp?8:0);
    },0);
  };
  const currentSlots=state.party.map(hero=>heroSlot(state.party,hero));
  const currentDanger=danger(attacks,currentSlots);
  const exposedExhausted=(threat,partySlots)=>state.party.filter((hero,seat)=>
    hero.hp<=0&&threat[partySlots[seat]]?.damage>0).length;
  const currentExhaustedExposure=exposedExhausted(attacks,currentSlots);

  const plan=command=>{
    const preview=forecastCard(state,command);
    return {score:forecastScore(state,preview),preview};
  };
  for (const [hero,actor] of combat.heroes.entries()) {
    const owner=nameOf(state.party[hero].id);
    const ease=tidecallerEaseChoice(state,hero);
    for (const [name,step] of ease?.targets??[]) {
      add(`${owner} uses Tidecaller’s Ease on ${name}`,{type:'tidecaller-ease',hero,key:ease.key,target:step[2]},3);
    }
    if (!heroTurnOpen(state)) continue;
    for (const entry of actor.hand) {
      if (playability(state,hero,entry)) continue;
      const definition=describeCard(entry);
      const cost=cardCost(state,hero,definition,entry.id);
      const payments=cost==='X'?Array.from({length:maximumX(actor)+1},(_,index)=>index):[undefined];
      for (const target of combatTargets(state,hero,definition,entry.id)) for (const x of payments) {
        const command={type:'play',hero,key:entry.key,target,...(x===undefined?{}:{x})};
        const {score,preview}=plan(command);
        const name=target==='location'?locations[state.node.location].name:
          target===null?'':displayFoe(combat.enemies.find(foe=>foe.id===target));
        const efficiency=score-.68*(x??cost);
        const lasting=abilitiesOnActivate[entry.id]&&!(actor.played.some(card=>card.id===entry.id))?2.5:0;
        add(`${owner} plays ${definition.name}${name?' on '+name:''}${x===undefined?'':' for '+x+' Energy'}`,
          command,efficiency+lasting+(preview.followUp?.startsWith('Choose') ? .55 : 0),{forecast:preview});
      }
    }
    for (const entry of actor.played) if (entry.ready&&!entry.done&&abilitiesOnActivate[entry.id]) {
      const command={type:'enhancement',hero,key:entry.key};
      const {score,preview}=plan(command);
      add(`${owner} activates ${describeCard(entry).name}`,command,Math.max(.15,score),{forecast:preview});
    }
    for (const [index,source] of actor.energy.entries()) {
      const relic=relics[source.id];
      const name=relic?.name??nameOf(source.id);
      if (source.ready) {
        const command={type:'activate',hero,index};
        if (relic?.activate) {
          const {score,preview}=plan(command);
          add(`${owner} activates ${name}`,command,.3+score,{forecast:preview});
        } else add(`${owner} activates ${name}`,command,-5);
      }
      if (canDowngradeHeroicEnergy(source)) add(`${owner} downgrades ${name}`,{type:'downgrade',hero,index},-5);
      if (relic?.loss) add(`${owner} loses ${name} for its effect`,{type:'lose-relic',hero,index},-8);
    }
    if (actor.energy.some(canBatchActivate)) add(`${owner} activates unused Energy`,{type:'activate-energy',hero},-5);
    if (state.node.location==='MAL2'&&combat.location.hp>0&&actor.tokens.move) {
      add(`${owner} spends Move on Neverending Hallway`,{type:'hallway',hero},4);
    }
    for (const slot of slots.keys()) {
      if (!canMoveHero(state,hero,slot)) continue;
      const after=[...currentSlots];
      const other=after.indexOf(slot);
      if (other>=0) after[other]=after[hero];
      after[hero]=slot;
      const moved=incomingDamage(state,{move:{hero,slot}});
      const saved=currentDanger-danger(moved,after);
      add(`${owner} moves to slot ${slot+1}`,{type:'move',hero,slot},saved-.2,
        {exhaustedExposureReduction:currentExhaustedExposure-exposedExhausted(moved,after)});
    }
  }
  if (state.party.every((_,seat)=>canReady(state,seat,{type:'end'}))) add('End the party turn',{type:'end'});
  return attacks;
}

export function decision(state,includeRevisions=false) {
  const actions=[];
  const add=(label,command,score=0,details)=>{
    actions.push({label,command,score,...(details ? {details} : {})});
  };
  const battle=state.phase==='combat'?state.combat:null;
  const prompt=battle?.prompt;
  const observation={
    revision:state.revision,phase:state.phase,act:adventureActNumber(state),round:battle?.round,
    party:state.party.map(({id,hp,rank,deck},seat)=>{
      const actor=battle?.heroes[seat];
      return {id,name:nameOf(id),hp,rank,slot:heroSlot(state.party,state.party[seat]),
        deck:deck.map(visibleCard),...(actor?{
          focus:actor.focus,mana:actor.mana,energyAvailable:supply(actor),tokens:actor.tokens,
          hand:actor.hand.map(visibleCard),played:actor.played.map(card=>({...visibleCard(card),ready:card.ready,done:card.done})),
          energy:actor.energy.map(({id,ready,upgraded})=>({id,name:nameOf(id),ready,upgraded})),
          drawCount:actor.draw.length,discard:actor.discard.map(visibleCard),loss:actor.loss.map(visibleCard)
        }:{})};
    }),campfireUsed:state.campfire,log:state.log.slice(0,12)
  };
  if (battle) {
    const location=locations[state.node.location].name;
    Object.assign(observation,{encounter:encounterName(state.node),location:describeFoe(battle.location,location),
      enemies:battle.enemies.filter(foe=>!foe.dead&&foe.hp!==0).map(foe=>describeFoe(foe))});
  }
  if (prompt) {
    observation.prompt={label:prompt.label,source:prompt.source,seat:battle.contexts[prompt.context]?.hero,
      min:prompt.handLimit===undefined?prompt.effectCount??prompt.handCount??1:0,
      max:prompt.handLimit??prompt.effectCount??prompt.handCount??1,
      options:prompt.choices.map(([label,step],index)=>{
        const card=step?.[0]==='remove-hand'?battle.heroes[battle.contexts[prompt.context]?.hero]?.hand.find(item=>item.key===step[2]):null;
        return {index,label,...(step?{effect:step}:{}),...(card?{card:visibleCard(card)}:{})};
      })};
    if (includeRevisions&&prompt.cancelable&&state.cardCheckpoint) add('Cancel the current card',{type:'cancel-card'});
  } else if (state.phase==='combat') observation.incoming=combatChoices(state,add);
  else if (state.phase==='rewards') rewardChoices(state,add,includeRevisions);
  else if (state.phase==='formation') {
    add('Confirm formation',{type:'confirm-formation'},1);
    for (const [hero,member] of state.party.entries()) for (const slot of heroSlots(state.party.length).keys()) {
      if (slot!==heroSlot(state.party,member)) add(`Move ${nameOf(member.id)} to slot ${slot+1}`,{type:'formation-move',hero,slot});
    }
  } else if (state.phase==='map') {
    for (const node of availableNodes(state)) {
      if (!state.revealedNodes.includes(node.id)) continue;
      const label=`${encounterName(node)} · ${locations[node.location].name}`;
      add(label,{type:'travel',id:node.id},/Reinforcements|Essence Collector|Cursed Pillar/.test(label)?-.5:0,
        {encounter:node.encounter,location:node.location});
    }
  }
  if (['rewards','formation','map'].includes(state.phase)&&!state.campfire&&campfireNeedsHealing(state)) {
    const missing=state.party.reduce((sum,hero)=>sum+10-hero.hp,0);
    const rest=state.phase==='map'&&missing>=(state.depth>=2?3:state.party.length*4);
    add('Rest at campfire',{type:'campfire'},rest?3:-10);
  }
  return {...observation,actions:actions.map((item,index)=>({index,...item}))};
}

export function quickPolicy(view) {
  if (view.prompt) {
    const {label,min,max,options}=view.prompt;
    const deleter=/lose|discard/i.test(label);
    const weight=option=>option.card?-(draftValue(option.card))+(option.card.type==='Curse'?6:0):
      /skip|finish|no thanks|do not/i.test(option.label)?-.5:/heal|draw|refresh/i.test(option.label)?1:0;
    const sorted=[...options].sort((a,b)=>weight(b)-weight(a));
    const take=min===0&&deleter?Math.min(max,sorted.filter(option=>option.card?.type==='Curse').length):min;
    return {options:sorted.slice(0,take).map(option=>option.index)};
  }
  const preferred=view.actions.reduce((best,action)=>!best||action.score>best.score?action:best,null);
  return {choice:preferred?.index};
}

export function commandFrom(view,selection) {
  if (view.prompt) {
    if (view.actions?.[selection?.choice]?.command.type==='cancel-card') return {type:'cancel-card'};
    const {options}=selection??{};
    const {min,max}=view.prompt;
    if (!Array.isArray(options)||options.length<min||options.length>max||new Set(options).size!==options.length||
      options.some(index=>!Number.isInteger(index)||!view.prompt.options[index])) {
      throw Error(`Choose ${min===max?min:`${min}–${max}`} distinct prompt option indices.`);
    }
    return {type:'choose-effect',options};
  }
  const {choice}=selection??{};
  if (!Number.isInteger(choice)||!view.actions[choice]) throw Error('Choose an available action index.');
  return view.actions[choice].command;
}

function initialState(setup,seed) {
  const state=createRun(setup,seed,patchNotes[0].version);
  state.startedAt=Date.now();
  state.elapsedMs=0;
  startReplay(state);
  return state;
}

function applyPlaytestCommand(state,command,elapsedMs) {
  const next=dispatch(state,command,{allowDebug:false,elapsedMs});
  recordDecision(state,next,command,0);
  return next;
}

export function createPlaytestGame(setup,seed) {
  const party=structuredClone(setup);
  const session=(initial,initialSeed)=>{
    let state=initial;
    let currentSeed=initialSeed;
    let view;
    const observe=()=>view??=decision(state,true);
    const getResult=()=>({
      status:ended(state)?state.phase:'in progress',
      phase:state.phase,act:adventureActNumber(state),revision:state.revision,
      points:state.stats.detail.fights.filter(fight=>fight.result==='won').length
    });
    return {
      getObservation() {
        const {actions,...observation}=observe();
        return structuredClone(observation);
      },
      getLegalActions() {
        const {actions,prompt,revision}=observe();
        return structuredClone({revision,actions,prompt});
      },
      executeAction(selection) {
        if (ended(state)) throw Error('This run has ended.');
        if (selection?.revision!==undefined&&selection.revision!==state.revision) throw Error('This decision is stale.');
        state=applyPlaytestCommand(state,commandFrom(observe(),selection),state.elapsedMs);
        view=undefined;
        return getResult();
      },
      cloneState() { return session(structuredClone(state),currentSeed); },
      reset(nextSeed=currentSeed) {
        state=initialState(party,nextSeed);
        view=undefined;
        currentSeed=nextSeed;
        return getResult();
      },
      getResult,
      getReplay() { return structuredClone(state.replay); }
    };
  };
  return session(initialState(party,seed),seed);
}

export async function playDirect(setup,seed,{choose=quickPolicy,maxActions=2000,onStep,onMetrics,planner}={}) {
  const timer=performance.now();
  let state=initialState(setup,seed);
  let error;
  while (!ended(state)&&state.revision<maxActions) {
    try {
      const start=onMetrics&&performance.now();
      const view=decision(state);
      const enumerated=onMetrics&&performance.now();
      if (!view.actions.length&&!view.prompt) throw Error(`No legal action in ${state.phase} (revision ${state.revision}).`);
      const proposed=planner?.(state,view);
      const command=commandFrom(view,proposed??await choose(structuredClone(view)));
      const selected=onMetrics&&performance.now();
      state=applyPlaytestCommand(state,command,Math.round(performance.now()-timer));
      if (onMetrics) onMetrics({enumerationMs:enumerated-start,selectionMs:selected-enumerated,
        dispatchMs:performance.now()-selected,previews:view.actions.filter(action=>action.details?.forecast).length});
      onStep?.(state,view,command);
    } catch (problem) {
      error=problem instanceof Error?problem.message:String(problem);
      break;
    }
  }
  if (!ended(state)&&!error) error=`Stopped at the ${maxActions}-action limit.`;
  state.finishedAt=Date.now();
  state.elapsedMs=Math.round(performance.now()-timer);
  const recap=summarizeRun(state,'offline',ended(state)?state.phase:'abandoned');
  return {recap,actions:state.revision,error};
}
