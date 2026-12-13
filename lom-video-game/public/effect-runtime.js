import { cards, enemies, heroes, relics, heroSlots, heroSlot, heroSlotLabel, ranges, locations, negativeTokens } from './content.js?v=v449';
import { abilityArt, actorArt, effectSource, energyArt, tokenArt, hpChange, withCardLog, visual, combatMotion, pulseCard } from './visual-events.js?v=v449';
import { programs, stanceTriggers } from './effects-2027.js?v=v660';
import { recordHealing, recordUse, recordDeckChange, recordConsumed, recordActionValue, recordTokenBreakpoints, mergeTokenCredits,
  recordIndirectTokenImpact, recordCardEffect, recordAbilityPlay, recordCardFlow, recordControl, energyCardSource, recordCardPresence,
  combatStatsPaused, withoutCombatStats } from './run-stats.js?v=v674';

export const nearbyHeroes = (state,index,includeSelf=false) => state.party.flatMap((hero,i)=>
  hero.hp>0&&(i===index?includeSelf:Math.abs(heroSlot(state.party,hero)-heroSlot(state.party,state.party[index]))===1)?[i]:[]);

export function partyEnergyLossPrompt(battle,seat) {
  const prompt=battle?.prompt;
  if (!Array.isArray(prompt?.partyEnergyLoss)||prompt.partyEnergyLoss[seat]!==null) return null;
  return {...prompt,partyEnergyLoss:true,choices:energyLossChoices(battle.heroes[seat])};
}

const energyLossChoices=actor=>actor.energy.map((source,index)=>[source.name,['remove-energy',index]]);

function occupiesRank(enemy,rank) {
  const lastSlot=enemy.slot+(enemies[enemy.kind]?.large?1:0);
  return Math.floor(enemy.slot/2)<=rank&&Math.floor(lastSlot/2)>=rank;
}

function sharesLocationRank(enemy,location) {
  return occupiesRank(enemy,location.slot/2);
}

function targetPriority(target) {
  return (target.hp===null?2:0)+Number(target.id==='location');
}

function consecutiveTargets(candidates,anchor,count) {
  const offset=candidates.indexOf(anchor);
  if (offset<0||count<=0) return [];
  const length=Math.min(candidates.length,count);
  const start=Math.min(offset,candidates.length-length);
  return candidates.slice(start,start+length);
}

function consecutiveEnemyTargets(candidates,target,count) {
  if (!candidates.includes(target)||count<=0) return [];
  const foes=candidates.filter(foe=>foe.kind);
  const location=candidates.find(foe=>foe.id==='location');
  const anchor=target===location?foes.filter(foe=>sharesLocationRank(foe,location))
    .sort((left,right)=>targetPriority(left)-targetPriority(right))[0]:target;
  const group=[target];
  if (!anchor||count===1) return group;
  if (anchor!==target) group.push(anchor);
  const fillEnemies=hasHP=>{
    const eligible=foes.filter(foe=>foe===anchor||(!group.includes(foe)&&(foe.hp!==null)===hasHP));
    group.push(...consecutiveTargets(eligible,anchor,count-group.length+1).filter(foe=>foe!==anchor));
  };
  const fillLocation=()=>{
    if (location&&!group.includes(location)&&group.length<count&&group.some(foe=>sharesLocationRank(foe,location))) {
      group.push(location);
    }
  };
  fillEnemies(true);
  if (location?.hp>0&&target!==location) {
    // If no selected enemy shares the Location's rank, including it requires room for a neighbor as well.
    if (count-group.length>=2&&!group.some(foe=>sharesLocationRank(foe,location))) {
      const neighbor=foes.find(foe=>sharesLocationRank(foe,location));
      if (neighbor) group.push(neighbor);
    }
    fillLocation();
  }
  fillEnemies(false);
  fillLocation();
  return group;
}

function consecutiveEnemyGroups(candidates,target,count) {
  if (!candidates.includes(target)||count<=0) return [];
  const foes=candidates.filter(foe=>foe.kind);
  const location=candidates.find(foe=>foe.id==='location');
  const sameRank=location?foes.filter(foe=>sharesLocationRank(foe,location)):[];
  if (count===1||target===location&&!sameRank.length) return [[target]];
  const groups=[];
  const addWindows=(length,includeLocation)=>{
    for (let start=0;length>0&&start+length<=foes.length;start++) {
      const window=foes.slice(start,start+length);
      if (target!==location&&!window.includes(target)) continue;
      if (includeLocation) {
        const inRank=window.filter(foe=>sameRank.includes(foe)).length;
        if (!inRank||target===location&&inRank<Math.min(sameRank.length,length)) continue;
      }
      const members=includeLocation?[...window,location]:window;
      groups.push([target,...members.filter(foe=>foe!==target)]);
    }
  };
  for (let size=Math.min(count,candidates.length);size>0&&!groups.length;size--) {
    if (target!==location) addWindows(size,false);
    if (location) addWindows(size-1,true);
  }
  const preferred=consecutiveEnemyTargets(candidates,target,count);
  const first=groups.findIndex(group=>group.length===preferred.length&&group.every(foe=>preferred.includes(foe)));
  if (first>=0) {
    groups.splice(first,1);
    groups.unshift(preferred);
  }
  return groups.length?groups:[[target]];
}

const hitSpendResource = options => options.spend?.[0]??(options.powerApply?'power':
  options.markApply||options.markSteps||options.markDamage||options.markReplay?'mark':null);

export function createEffects(api) {
  const { active, targetsInRange, combatTargets, addToken, take, damage, hit, draw, playEnergy, refreshEnergy, resolveDeaths, heroHP,
    finishIfNeeded, pushEnemy, previewPush, moveHero, drawMain, cardInstance, enterPlay, enemyRules } = api;
  const actorFor = (state, context) => state.combat.heroes[context.hero];
  const enemyFor = (state, context) => [...state.combat.enemies,state.combat.location].find(target=>target.id===context.target);
  const cardName = entry => cards[entry.id]?.name ?? entry.id;
  const available = (entry, type) => type==='any' || cards[entry.id]?.type===type;
  const tokenCount = (actor, name) => name==='focus'||name==='mana'?actor[name]:actor.tokens[name]??0;
  function evaluate(state, context, expr, actor=actorFor(state,context), excludedTokens, breakpoint) {
    if (typeof expr==='number' || typeof expr==='boolean') return expr;
    if (expr==='X') return context.x ?? 0;
    const target=enemyFor(state,context);
    const evalHere = value=>evaluate(state,context,value,actor,excludedTokens,breakpoint);
    const ownToken = name=>excludedTokens?.has(name)?0:tokenCount(actor,name);
    const enemyToken = name=>excludedTokens?.has(name)?0:target?.tokens[name]??0;
    switch (expr?.[0]) {
      case 'sum': return expr.slice(1).reduce((sum,item)=>sum+evalHere(item),0);
      case 'times': return evalHere(expr[1])*evalHere(expr[2]);
      case 'gte': {
        const met=evalHere(expr[1])>=evalHere(expr[2]);
        if (met&&expr[1]?.[0]==='stat') breakpoint?.(expr,expr[1][1],1);
        return met;
      }
      case 'if': return evalHere(evalHere(expr[1])?expr[2]:expr[3]);
      case 'per': {
        const groups=Math.floor(ownToken(expr[1])/expr[2]);
        breakpoint?.(expr,expr[1],groups);
        return groups*expr[3];
      }
      case 'half-up': {
        const groups=Math.ceil(ownToken(expr[1])/2);
        breakpoint?.(expr,expr[1],groups);
        return groups;
      }
      case 'stat': return ownToken(expr[1]);
      case 'flag': return Boolean(actor[expr[1]]);
      case 'enemy-has': return Number(Boolean(enemyToken(expr[1])));
      case 'enemy-negatives': return negativeTokens.filter(token=>enemyToken(token)>0).length;
      case 'enemy-negative-count': return negativeTokens.reduce((sum,token)=>sum+enemyToken(token),0);
      case 'count-enemies': return active(state.combat).filter(enemy=>negativeTokens.some(token=>enemy.tokens[token])).length;
      case 'in-play': return actor.played.filter(entry=>entry.key!==context.key&&available(entry,expr[1])).length>=expr[2];
      case 'count-played': return actor.played.filter(entry=>available(entry,expr[1])&&
        (expr[2]!=='other'||entry.key!==context.key)).length;
      case 'last-count': return context.lastCount ?? 0;
      case 'last-cost': return context.lastCost ?? 0;
      default: throw Error('Unknown 2027 effect value '+JSON.stringify(expr));
    }
  }
  function attackValueTokens(expression) {
    if (!Array.isArray(expression)) return [];
    const [op,...args]=expression;
    if (['per','half-up','stat','enemy-has'].includes(op)) return [args[0]];
    if (['enemy-negatives','enemy-negative-count'].includes(op)) return negativeTokens;
    return args.flatMap(attackValueTokens);
  }

  function describeEnemyEffects(state,context,steps,includeAmounts=true) {
    const count=expression=>{
      if (!includeAmounts) return '';
      const value=Math.max(0,Math.floor(evaluate(state,context,expression)||0));
      return `${value} `;
    };
    return [...new Set((steps??[]).flatMap(([op,a,b])=>{
      switch (op) {
        case 'apply': return `apply ${count(b)}${a.charAt(0).toUpperCase()+a.slice(1)} to`;
        case 'hit': return 'attack';
        case 'push': return includeAmounts?`push up to ${count(a).trim()} times`:'push';
        case 'damage': return `deal ${count(a)}damage to`;
        case 'execute': return 'defeat if its HP is low enough';
        case 'erode': return 'turn its Block or Tough into Weak';
        case 'copy-negative': return a==='in'?'copy a negative token from an adjacent enemy onto':'copy its negative token to adjacent enemies';
        case 'replay-at': return `replay ${cards[a].name} against`;
        default: return [];
      }
    }))].join(' and ');
  }
  // Conditions apply to the current hero and selectable targets. Choices and draws stay unresolved.
  function hasReadyCondition(state,hero,entry,steps,inPlay,targets) {
    const current=state.combat.heroes[hero];
    const context={hero,card:entry.id,key:entry.key};
    const cloneActor=actor=>({...actor,tokens:{...actor.tokens}});
    function ready(program,context,actor) {
      const value=expr=>evaluate(state,context,expr,actor);
      const canSpend=resource=>resource==='mark'?enemyFor(state,context)?.tokens.mark>0:tokenCount(actor,resource)>0;
      const valueCondition=expr=>{
        if (!Array.isArray(expr)) return false;
        // Current totals set an effect's value. Only a threshold or a discrete bonus can make it ready.
        if (expr[0]==='per') return expr[2]>1&&value(expr)>0;
        if (expr[0]==='enemy-has') return value(expr)>0;
        if (expr[0]==='if') return Boolean(value(expr[1]))||valueCondition(expr[3]);
        return expr.slice(1).some(valueCondition);
      };
      const childReady=(program,next=context)=>ready(program,next,cloneActor(actor));
      for (const [op,a,b,scope] of program) {
        switch(op) {
          case 'when': if(value(a)) return true; break;
          case 'spend':
          case 'optional-spend': if (canSpend(a)) return true; break;
          case 'optional-hp': if (state.party[hero].hp>0) return true; break;
          case 'optional-discard': if ((actor.hand?.length??0)-(inPlay?0:1)>=a) return true; break;
          case 'choose-neighbor':
            if (scope&&canSpend(scope)&&enemyScope(state,context,'neighbors').length) return true;
            break;
          case 'hit': {
            const options=b??{};
            const resource=hitSpendResource(options);
            if (resource&&canSpend(resource)||valueCondition(a)||valueCondition(options.apply?.[1])||
                options.conditionalApply&&value(options.conditionalApply[1])) return true;
            if ((options.markEach||options.blindBonus)&&enemyScope(state,context,options.scope)
              .some(foe=>options.markEach&&foe.tokens.mark>0||options.blindBonus&&foe.tokens.blind>0)) return true;
            break;
          }
          case 'choice': if (b.some(([, ...steps])=>childReady(steps))) return true; break;
          case 'choose-target':
            if (targetsInRange(state,a??cards[context.card]?.range??2)
              .some(foe=>childReady(b,{...context,target:foe.id}))) return true;
            break;
          case 'ally':
            if (nearbyHeroes(state,hero,a==='self-or-adjacent').length&&childReady(b)) return true;
            break;
          case 'repeat': if (valueCondition(a)||value(a)>0&&childReady(b)) return true; break;
          case 'apply':
            if (valueCondition(b)||scope==='poisoned'&&enemyScope(state,context,scope).length) return true;
            break;
          case 'gain':
            if (valueCondition(b)) return true;
            if (!scope||scope==='self-and-adjacent') {
              if (a==='focus'||a==='mana') actor[a]=Math.min(10,actor[a]+value(b));
              if (a==='stealth'||a==='power') actor.tokens[a]=(actor.tokens[a]??0)+value(b);
            }
            break;
          case 'damage':
          case 'draw':
          case 'execute':
          case 'heal':
          case 'push':
          case 'refresh': if (valueCondition(a)) return true; break;
        }
      }
      return false;
    }
    return targets.some(target=>ready(steps,{...context,target},{
      ...cloneActor(current),played:inPlay?current.played:[...current.played,entry]
    }));
  }
  function enemyScope(state, context, scope) {
    if (scope==='neighbors'||scope==='neighbor-choice'||['consecutive','target-group'].includes(scope?.[0])) api.requirePushDirection(state);
    const battle=state.combat, foes=active(battle), target=enemyFor(state,context);
    if (scope==='all') return targetsInRange(state,2);
    if (scope==='range') return targetsInRange(state,cards[context.card]?.range ?? 2);
    if (scope==='highest-hp') return foes.filter(foe=>foe.hp!==null).sort((a,b)=>b.hp-a.hp).slice(0,1);
    if (scope==='trap') return targetsInRange(state,2).filter(foe=>occupiesRank(foe,context.trap));
    if (scope==='poisoned') return targetsInRange(state,2).filter(foe=>foe.tokens.poison);
    if (scope==='neighbors'||scope==='neighbor-choice') {
      if (!target) return [];
      const candidates=targetsInRange(state,2);
      return candidates.filter(foe=>{
        if (foe===target) return false;
        if (target.id==='location') return sharesLocationRank(foe,target);
        if (foe.id==='location') return sharesLocationRank(target,foe);
        const targetEnd=target.slot+(enemies[target.kind]?.large?2:1);
        const foeEnd=foe.slot+(enemies[foe.kind]?.large?2:1);
        return foe.slot===targetEnd||target.slot===foeEnd||
          (target.hp===0&&foe.slot<targetEnd&&target.slot<foeEnd);
      }).sort((left,right)=>targetPriority(left)-targetPriority(right));
    }
    if (scope?.[0]==='target-group') {
      const candidates=targetsInRange(state,cards[context.card]?.range??2);
      return scope[1].map(id=>candidates.find(foe=>foe.id===id)).filter(Boolean);
    }
    if (scope?.[0]==='consecutive') return consecutiveScope(state,context,scope)[0]??[];
    return target && !target.dead && target.hp!==0?[target]:[];
  }
  function consecutiveScope(state,context,scope) {
    return consecutiveEnemyGroups(targetsInRange(state,cards[context.card]?.range??2),enemyFor(state,context),
      Math.floor(evaluate(state,context,scope[1])));
  }
  function friendlyScope(state,context,scope) {
    const index=context.hero;
    if (scope==='lowest-hp') {
      const living=state.party.map((_,i)=>i).filter(i=>state.party[i].hp>0);
      const lowest=Math.min(...living.map(i=>state.party[i].hp));
      return living.filter(i=>state.party[i].hp===lowest);
    }
    if (scope==='party') return state.party.map((_,i)=>i);
    if (scope==='self-and-adjacent') return [index,...nearbyHeroes(state,index)];
    if (scope==='adjacent-without-stealth') return nearbyHeroes(state,index).filter(i=>!state.combat.heroes[i].tokens.stealth);
    return [context.ally??index];
  }
  function append(state,context,steps) {
    if (!steps?.length) return;
    state.combat.queue.push(...steps.map(step=>({context,step})));
  }
  function prepend(state,context,steps,credits) {
    if (!steps?.length) return;
    state.combat.queue.unshift(...steps.map(step=>({context,step,...(credits?.length?{credits}:{})})));
  }
  function start(state, raw, steps, before=false) {
    const battle=state.combat, id=String(state.nextKey++);
    if (combatStatsPaused(state)) raw={...raw,untrackedStats:true};
    if (raw.replayDepth||raw.repeatedPlay) {
      recordUse(state,'cards',raw.card,raw.hero,'replayed');
      recordCardEffect(state,raw.cardSource,'extraPlays');
    }
    battle.contexts[id]=raw;
    (before?prepend:append)(state,id,steps);
    return id;
  }
  function stageChoiceCard(state,id,pumpStart) {
    const battle=state.combat, context=battle.contexts[id];
    if (context.stagedTrigger) return;
    const card=api.effectChoiceCard(battle,context,`effect-${id}`);
    if (!card) return;
    context.stagedTrigger=card;
    const previous=battle.motionEvents?.at(-1);
    if (previous?.id>pumpStart&&previous.mode==='card-trigger'&&previous.from===card.origin) {
      previous.mode='play-stage';
      previous.art=[{...previous.art[0],...card}];
    } else combatMotion(state,'play-stage',card.origin,`hero:${card.hero}`,[card]);
  }
  function option(state,id,label,choices,source,pumpStart) {
    if (!choices.length) return;
    stageChoiceCard(state,id,pumpStart);
    const battle=state.combat, context=battle.contexts[id];
    battle.prompt={context:id,label,choices,source:source??cards[context.choiceCard]?.name??effectSource(context)};
  }
  function choose(state,selection) {
    const prompt=state.combat.prompt;
    const chosen=Array.isArray(selection)?selection:[selection];
    const count=prompt?.effectCount??prompt?.handCount??1;
    const validCount=prompt?.handLimit===undefined?chosen.length===count:chosen.length<=prompt.handLimit;
    if (!prompt||!validCount||new Set(chosen).size!==chosen.length||
        chosen.some(index=>!Number.isInteger(index)||!prompt.choices[index])) {
      throw Error(prompt?.handLimit!==undefined?`Choose up to ${prompt.handLimit} different cards.`:
        count>1?`Choose ${count} different ${prompt.effectCount?'effects':'cards'}.`:'Choose an available option.');
    }
    state.combat.prompt=null;
    prepend(state,prompt.context,chosen.flatMap(index=>prompt.choices[index].slice(1)),prompt.credits);
    pump(state);
  }

  function loseEnergy(state,seat,index,source,redPhase,phase) {
    const battle=state.combat, actor=battle.heroes[seat];
    const [removed]=actor.energy.splice(index,1);
    if (!removed) return;
    (actor.energyLoss??=[]).push(removed);
    recordActionValue(state,'Lose Energy',1,seat,undefined,redPhase);
    recordCardEffect(state,source,'cardsLost');
    const art=[energyArt(removed.id,removed.upgraded)];
    combatMotion(state,'move',`energy:${seat}:${removed.key}`,'loss:'+seat,art);
    if (phase) battle.motionEvents.at(-1).partyMotion={phase,seat};
    recordCardEffect(state,energyCardSource(removed,seat),'lost');
    visual(state,`${heroes[state.party[seat].id].name} lost ${removed.name}`,art);
  }

  function losePartyEnergy(state,choices,context) {
    const phase='party-energy-loss:'+context;
    for (const [seat,index] of choices.entries()) {
      if (index>=0) loseEnergy(state,seat,index,undefined,undefined,phase);
    }
    api.finishDefeatIfNeeded(state);
  }

  function choosePartyEnergyLoss(state,seat,selection) {
    const battle=state.combat, prompt=partyEnergyLossPrompt(battle,seat);
    if (!prompt||!Number.isInteger(selection)||!prompt.choices[selection]) throw Error('Choose an available Energy card.');
    const pending=battle.prompt;
    pending.partyEnergyLoss[seat]=selection;
    if (pending.partyEnergyLoss.includes(null)) return;
    battle.prompt=null;
    losePartyEnergy(state,pending.partyEnergyLoss,pending.context);
    pump(state);
  }

  const resolvedState = (state,battle,serial=battle.motionSerial??0) => JSON.stringify([
    state.random,state.party,state.main,state.mainDiscard,
    battle.heroes,battle.enemies,battle.location,battle.summons,serial
  ]);
  function pump(state) {
    if (!state.combat||api.finishDefeatIfNeeded(state)) return;
    let remaining=2500;
    const pumpStart=state.combat.motionSerial??0;
    while (state.phase==='combat'&&!state.combat.prompt&&state.combat.queue.length) {
      if (--remaining===0) throw Error('This card interaction exceeded the resolution limit.');
      const battle=state.combat;
      const {context,step,credits}=battle.queue.shift();
      const source=battle.contexts[context];
      const phaseStep=['hero-turn-start','hero-turn-open','end-turn','enemy-stage','next-round'].includes(step[0])||
        source?.redPhase&&!source.card&&!source.heroic&&!source.relic;
      if (battle.victoryPending&&phaseStep&&finishIfNeeded(state)) break;
      // Card placement and its payment are reversible until an effect changes play.
      const before=state.cardCheckpoint&&!['commit-play','trigger-card','stage-choice-card','focus-staged-card'].includes(step[0])?resolvedState(state,battle):null;
      const automatic=source?.redPhase||source?.untrackedStats;
      // Older saves can have card effects queued under the former RED stats pause.
      const redTrigger=source?.heroic==='tidecaller'||source?.redPhase==='refresh'&&source.relic;
      const untracked=source?.untrackedStats&&!redTrigger;
      const resolve=()=>withCardLog(state,context,source,()=>run(state,context,step,pumpStart,credits));
      const serial=battle.motionSerial??0;
      try {
        if (untracked) withoutCombatStats(state,resolve);
        else resolve();
      } finally {
        api.recordForecastSources(state,battle,source,serial);
      }
      if (source?.redPhase) {
        for (const event of battle.motionEvents??[]) {
          if (event.id>serial) event.partyMotion={phase:source.redPhase,seat:source.hero};
        }
      }
      // A single effect can animate several cards or targets together. The next effect waits for it.
      if (source?.card||source?.heroic||source?.relic) {
        const first=battle.motionEvents?.find(event=>event.id>serial);
        if (first) first.sequential=true;
      }
      if (state.phase==='combat') {
        if (automatic||step[0]==='end-turn') withoutCombatStats(state,()=>api.queueExhaustionLoss(state));
        else api.queueExhaustionLoss(state);
      }
      if (before!==null) {
        const changed=battle.motionEvents?.some(event=>event.id>serial&&event.mode!=='play-stage');
        if (changed||before!==resolvedState(state,battle,serial)) delete state.cardCheckpoint;
      }
      if (state.phase==='combat'&&source?.stagedTrigger&&battle.prompt?.context!==context&&
          !battle.queue.some(job=>job.context===context)) api.landPlayedCards(state,source);
    }
    if (state.phase==='combat'&&!state.combat.prompt&&!state.combat.queue.length) {
      if (state.combat.victoryPending&&finishIfNeeded(state)) return;
      api.landPlayedCards(state);
      state.combat.contexts={};
    }
  }

  function run(state,id,[op,a,b,c,d],pumpStart,credits=[]) {
    const battle=state.combat, context=battle.contexts[id], actor=actorFor(state,context), hero=state.party[context.hero];
    const cardSource=context.cardSource??(context.relic?{type:'relics',id:context.relic,seat:context.hero}:
      context.card?{type:'cards',id:context.repeatedPlay&&context.choiceCard||context.card,seat:context.hero}:
      context.heroic?{type:'hero',id:context.heroic,seat:context.hero}:undefined);
    const sourceFor=(extra=[])=>{
      const tokenCredits=extra.length?mergeTokenCredits(credits,extra):credits;
      return tokenCredits.length?{...cardSource,tokenCredits}:cardSource;
    };
    const source=sourceFor();
    const recordPresent=entry=>recordCardPresence(state,{type:'cards',id:entry.id,seat:context.hero});
    const target=enemyFor(state,context), more=(steps,extra=[])=>prepend(state,id,steps,extra.length?mergeTokenCredits(credits,extra):credits);
    const tokenOrigin=(token,holder)=>holder?.[token+'Origins']?.at(-1);
    const fundedBy=(token,holder=token==='mark'?target:actor)=>mergeTokenCredits(
      [{id:token,seat:context.hero}],tokenOrigin(token,holder)?.tokenCredits);
    const conditionCredits=expr=>mergeTokenCredits(...attackValueTokens(expr)
      .filter(token=>!evaluate(state,context,expr,actor,new Set([token])))
      .map(token=>fundedBy(token)));
    const applyToken=(foe,token,amount,extra=[],origins)=>addToken(state,foe,token,amount,true,sourceFor(extra),undefined,origins);
    const redPhase=source?undefined:context.redPhase;
    const measure=(name,value,count)=>recordActionValue(state,name,value,context.hero,count,redPhase);
    const handAction=zone=>zone==='loss'?'Lose Ability':zone==='top'?'Topdeck':'Discard';
    const moveHand=(zone,entries)=>combatMotion(state,'hand-to-pile',
      'hand:'+context.hero,zone+':'+context.hero,entries.map(entry=>({...abilityArt(entry.id),id:entry.id,key:entry.key})),context.hero,entries.length);
    const recordHandRemoval=(zone,entries)=>{
      if (zone!=='discard'&&zone!=='loss') return;
      recordCardEffect(state,source,zone==='loss'?'cardsLost':'cardsDiscarded',entries.length);
      for (const entry of entries) recordCardFlow(state,context.hero,entry.id,'removedUnplayed');
    };
    const playHandTrigger=(entry,from)=>{
      enterPlay(actor,entry);
      recordAbilityPlay(state,context.hero,entry.id);
      const {hero,redPhase}=context;
      const play={hero,card:entry.id,key:entry.key,redPhase};
      if (from) {
        play.stagedTrigger={...abilityArt(entry.id),hero,id:entry.id,key:entry.key,origin:`played:${hero}:${entry.key}`};
        combatMotion(state,'play-stage',from,`hero:${hero}`,[play.stagedTrigger]);
      }
      const trigger=start(state,play,[]);
      prepend(state,trigger,programs[entry.id],credits);
    };
    const checkedBreakpoints=new Set();
    const resolvedValue=expr=>evaluate(state,context,expr,actor,undefined,(expression,token,count)=>{
      if ((token==='mana'||token==='focus')&&count>0&&!checkedBreakpoints.has(expression)) {
        checkedBreakpoints.add(expression);
        recordTokenBreakpoints(state,context.hero,token,count);
        recordCardEffect(state,source,'breakpointsMet',count);
      }
    });
    const val=expr=>Math.max(0,Math.floor(resolvedValue(expr)||0));
    const grant=(expr,apply)=>{
      const amount=val(expr);
      const missing=new Set(attackValueTokens(expr));
      if (!amount||!missing.size) return apply(amount);
      const count=()=>Math.max(0,Math.floor(evaluate(state,context,expr,actor,missing)||0));
      const origins=Array(Math.min(amount,count())).fill(source??null);
      for (const token of missing) {
        missing.delete(token);
        const extra=Math.max(0,Math.min(amount,count())-origins.length);
        origins.push(...Array(extra).fill(sourceFor(fundedBy(token,negativeTokens.includes(token)?target:actor))??null));
      }
      return apply(amount,origins);
    };
    const creditScaledAmount=(origins,field,actual)=>{
      if (!origins) return;
      const covered=credits.map(credit=>credit.id);
      for (const [index,origin] of origins.slice(0,Math.ceil(actual)).entries()) {
        recordIndirectTokenImpact(state,origin?.tokenCredits,field,Math.min(1,actual-index),covered);
      }
    };
    const prompt=(label,choices,source)=>{
      option(state,id,label,choices,source,pumpStart);
      if (choices.length&&credits.length) battle.prompt.credits=credits;
    };
    const chooseTarget=(label,choices,source)=>{
      if(choices.length===1) more(choices[0].slice(1));
      else prompt(label,choices,source);
    };
    const chooseEnemy=(label,choices,source)=>active(battle).length===1
      ?chooseTarget(label,choices,source):prompt(label,choices,source);
    const gain=(who,token,amount,origins)=>{
      const recipient = battle.heroes[who];
      addToken(state,recipient,token,amount,false,source,undefined,origins);
      const unseen=token==='stealth'&&amount&&recipient.played.find(entry=>entry.id==='SH02');
      if (unseen) {
        pulseCard(state,who,unseen);
        addToken(state,recipient,'keen',1,false,{type:'cards',id:unseen.id,seat:who,
          tokenCredits:mergeTokenCredits(credits,[{id:'stealth',seat:who}])});
      }
    };
    const pay=(resource)=>{
      if(resource==='mark') return target&&take(state,target,'mark',true,context.hero);
      if(resource==='focus'||resource==='mana') {
        if (actor[resource]<=0) return false;
        actor[resource]--;
        actor[resource+'Origins']?.pop();
        combatMotion(state,'spend','hero:'+context.hero,null,
          [{...tokenArt(resource),before:{[resource]:actor[resource]+1},after:{[resource]:actor[resource]}}]);
        recordConsumed(state,actor,resource,false,undefined,'spent');
        return true;
      }
      return take(state,actor,resource,false,undefined,undefined,'spent');
    };
    const canSpend=resource=>resource==='mark'?target?.tokens.mark:tokenCount(actor,resource);
    const namedTarget=foe=>foe.kind?enemies[foe.kind].name:locations[state.node.location].name;
    const groupScope=(scope,operation)=>{
      if (scope?.[0]!=='consecutive') return false;
      api.requirePushDirection(state);
      const groups=consecutiveScope(state,context,scope);
      const targetGroups=groups.map(group=>group.map(foe=>foe.id));
      const options=groups.map((group,index)=>[group.map(foe=>{
        const name=namedTarget(foe);
        const duplicates=active(battle).filter(other=>namedTarget(other)===name);
        return foe.kind&&duplicates.length>1?`${name} ${duplicates.indexOf(foe)+1}`:name;
      }).join(' + '),operation(['target-group',targetGroups[index]])]);
      if (options.length>1) {
        prompt('Choose a target group',options);
        battle.prompt.targetGroups=targetGroups;
      } else if (options.length) more(options[0].slice(1));
      return true;
    };
    const neighbors=()=>enemyScope(state,context,'neighbors');
    const survivingNeighbors=ids=>ids===undefined?neighbors():ids.map(id=>enemyFor(state,{target:id}))
      .filter(foe=>foe&&!foe.dead&&(foe.hp===null||foe.hp>0));
    const chooseNeighbor=(label,steps,resource,ids)=>{
      if (resource&&!canSpend(resource)) return;
      const candidates=survivingNeighbors(ids);
      prompt(label,candidates.map(foe=>[
        namedTarget(foe),['set','target',foe.id],...(resource?[['pay',resource,steps]]:steps),['set','target',context.target]
      ]));
      if (candidates.length) battle.prompt.targetOptions=candidates.map(foe=>foe.id);
    };
    const checkDeaths=()=>{resolveDeaths(state);return finishIfNeeded(state,true);};
    const recoverable=(zone,type)=>actor[zone].filter(entry=>entry.key!==context.key&&available(entry,type));
    function targetCandidates(range,steps,applicableOnly,selection=context) {
      const targets=targetsInRange(state,range??cards[context.card]?.range??2);
      if (!applicableOnly) return targets;
      return targets.filter(foe=>(selection.playedTarget==null||selection.playedTarget===foe.id)&&
        steps.some(step=>canResolve(step,{...selection,target:foe.id})));
    }
    function canResolve([effect,first,second,scope,applicableOnly],selection=context) {
      const value=expression=>evaluate(state,selection,expression);
      switch(effect) {
        case 'recover': return recoverable(first,second).length>0;
        case 'draw': return value(first)>0&&friendlyScope(state,selection,second).some(index=>{
          const recipient=battle.heroes[index];
          return recipient.draw.length||recipient.discard.length||recipient.infiniteDraw;
        });
        case 'play-energy': return (first??1)>0&&actor.energyDeck.length>0;
        case 'gain': return value(second)>0&&(!['focus','mana'].includes(first)||
          friendlyScope(state,selection,scope).some(index=>battle.heroes[index][first]<10));
        case 'heal': return value(first)>0&&friendlyScope(state,selection,second).some(index=>{
          const hp=state.party[index].hp;
          return hp>0&&hp<heroHP;
        });
        case 'apply': return value(second)>0&&(scope?.[0]==='consecutive'
          ?consecutiveScope(state,selection,scope).flat():enemyScope(state,selection,scope)).some(foe=>
          !enemies[foe.kind]?.immunity?.includes(first)&&!(foe.id==='location'&&['poison','bleed'].includes(first)));
        case 'spend': return first==='mark'?enemyFor(state,selection)?.tokens.mark>0:canSpend(first)>0;
        case 'choice': return second.some(([, ...steps])=>!steps.length||steps.some(step=>canResolve(step,selection)));
        case 'choose-target': return targetCandidates(first,second,true,applicableOnly?selection:{...selection,playedTarget:null}).length>0;
        case 'copy-negative': return first==='in'?enemyScope(state,selection,'neighbors').some(foe=>
          negativeTokens.some(token=>foe.tokens[token])):true;
        default: return true;
      }
    }

    switch(op) {
      case 'set': context[a]=b;break;
      case 'choice':
        if (b.length===1) prompt(a,b,c);
        else chooseTarget(a,b.filter(([, ...steps])=>!steps.length||steps.some(step=>canResolve(step))),c);
        break;
      case 'when': if(resolvedValue(a)) more(b,conditionCredits(a));break;
      case 'credited': more(b,a);break;
      case 'repeat': more(Array.from({length:Math.min(20,val(a))},()=>b).flat());break;
      case 'spend':
        if(canSpend(a)) more([['pay',a,b]]);
        break;
      case 'optional-spend':
        if(canSpend(a)) prompt(c??'Spend '+a+'?', [['Spend '+a,['pay',a,b]],['Skip']]);
        break;
      case 'pay': {
        const funding=fundedBy(a);
        if (pay(a)) {
          recordCardEffect(state,source,a==='mark'?'tokensConsumedByType':'tokensSpentByType',1,a);
          if (b) more(b,funding);
          if(a==='focus'||a==='mana') visual(state,`${heroes[hero.id].name} spent 1 ${a} · ${actor[a]+1} → ${actor[a]}`,[tokenArt(a)],'action','hero:'+context.hero);
          const light=(a==='power'||a==='mark')&&actor.played.find(entry=>entry.id==='LB02');
          if (light) {
            pulseCard(state,context.hero,light);
            more([['heal',1]],funding);
          }
        }
        break;
      }
      case 'gain': friendlyScope(state,context,c).forEach(i=>grant(b,(amount,origins)=>gain(i,a,amount,origins)));break;
      case 'apply': {
        if(c==='neighbor-choice') chooseNeighbor('Choose an adjacent enemy to apply '+a.charAt(0).toUpperCase()+a.slice(1)+' to',[['apply',a,b]]);
        else if (!groupScope(c,scope=>['apply',a,b,scope])) for (const foe of enemyScope(state,context,c)) grant(b,(amount,origins)=>applyToken(foe,a,amount,[],origins));
        break;
      }
      case 'choose-neighbor': chooseNeighbor(a,b,c,target?.dead?context.defeatedTargetNeighbors:undefined);break;
      case 'any-token': {
        const tokens=['strength','block','stealth','keen','tough','ward','move','power'];
        prompt('Choose a token',tokens.map(token=>[token,['gain',token,a]]));
        break;
      }
      case 'draw': {
        const recipientIndices=friendlyScope(state,context,b);
        const drawSource=d?{type:'cards',id:d,seat:context.hero}:source;
        for (const who of recipientIndices) {
          context.drawn=draw(state,who,val(a),c!==false,redPhase,context.hero,drawSource);
          recordCardEffect(state,drawSource,'cardsDrawn',context.drawn.length,undefined,redPhase);
        }
        break;
      }
      case 'heal': {
        const [amount,origins]=grant(a,(amount,origins)=>[amount,origins]);
        if (!amount) break;
        const zeal=context.heroic==='lightbringer';
        if (zeal&&!context.stagedTrigger) pulseCard(state,context.hero,actor.energy.find(source=>source.type==='heroic'&&source.id==='lightbringer'),'energy');
        const recipients=friendlyScope(state,context,b).filter(who=>state.party[who].hp>0);
        for (const [index,who] of recipients.entries()) {
          const recipient = state.party[who], previous = recipient.hp;
          recipient.hp=Math.min(heroHP,recipient.hp+amount);
          recordHealing(state,who,recipient.hp-previous,context.hero,amount,source,Number(index===0));
          const recovered=recipient.hp-previous;
          creditScaledAmount(origins,'healed',recovered);
          if (recovered>0) combatMotion(state,'hp','hero:'+who,null,
            [{previous,hp:recipient.hp,label:`+${amount} HP`,hit:false}]);
          if (recovered>0||zeal) {
            const art=[actorArt(state,recipient)];
            const name=heroes[recipient.id].name;
            const label=recovered>0?`${name} recovered ${recovered} HP · ${hpChange(previous,recipient.hp)}`:`${name} healed at full HP`;
            visual(state,label,art,'action','hero:'+who,art);
          }
        }
        actor.healed=true;
        for(const smite of actor.played.filter(entry=>entry.id==='LB11')) {
          pulseCard(state,context.hero,smite);
          actor.played.splice(actor.played.indexOf(smite),1);
          actor.hand.push(smite);
          recordPresent(smite);
          if (!Object.values(battle.contexts).some(play=>play.stagedPlay&&play.key===smite.key)) {
            combatMotion(state,'move',`played:${context.hero}:${smite.key}`,`hand:${context.hero}:${smite.key}`,[abilityArt(smite.id)]);
          }
        }
        break;
      }
      case 'ally': {
        const injuredOnly=c==='injured';
        const choices=nearbyHeroes(state,context.hero,a==='self-or-adjacent')
          .filter(i=>!injuredOnly||state.party[i].hp<heroHP);
        if (!choices.length&&injuredOnly&&context.heroic==='lightbringer') { more(b); break; }
        chooseTarget(injuredOnly?'Choose a hero to heal':'Choose a hero',
          choices.map(i=>[heroes[state.party[i].id].name,['set','ally',i],...b,['set','ally',context.ally??null]]));
        break;
      }
      case 'buff-distinct': {
        const remaining=val(a);
        if(remaining)chooseTarget('Choose a hero to gain Strength',
          nearbyHeroes(state,context.hero,true).filter(index=>!b.includes(index)).map(index=>[
            heroes[state.party[index].id].name,['set','ally',index],['gain','strength',1],['set','ally',null],
            ['buff-distinct',remaining-1,[...b,index]]
          ]));
        break;
      }
      case 'hand': {
        const which=b==='all'?actor.hand.length:val(b);
        if(!which || !actor.hand.length) break;
        if(b==='all') {
          // Snapshot the original hand so replacement plays keep their new draws.
          if ((a==='loss'&&actor.hand.some(entry=>entry.id==='RV06'))||
              (a==='discard'&&actor.hand.some(entry=>entry.id==='TC06'))) {
            context.lastCount=0;
            context.handRemovalStarted=false;
            more(actor.hand.map(entry=>['remove-hand',a,entry.key,true]));
            break;
          }
          context.lastCount=actor.hand.length;
          const moved = actor.hand.splice(0);
          actor[a].push(...moved);
          measure(handAction(a),moved.length);
          recordHandRemoval(a,moved);
          moveHand(a,moved);
          visual(state, `${heroes[hero.id].name} ${a==='loss'?'lost':'discarded'} ${moved.length} cards`, moved.map(card=>abilityArt(card.id)));
          break;
        }
        if(!c) {
          context.lastCount=0;
          context.handRemovalStarted=false;
        }
        const count=Math.min(which,actor.hand.length);
        if (context.card==='SS14'&&a==='loss') {
          // Wild Evocation lets the player stop at any number, including zero.
          prompt(`Choose up to ${count} ${count===1?'card':'cards'} to lose`,
            actor.hand.map(entry=>[cardName(entry),['remove-hand',a,entry.key,true]]));
          battle.prompt.handLimit=count;
          break;
        }
        const multi=a!=='top'&&count>1;
        if (multi&&count===actor.hand.length) {
          more(actor.hand.map(entry=>['remove-hand',a,entry.key,true]));
          break;
        }
        const label=a==='loss'?'lose':'discard';
        chooseTarget(multi?`Choose ${count} cards to ${label}`:a==='top'?'Put a card on top of your deck':`Choose a card to ${label}`,
          actor.hand.map(entry=>[cardName(entry),['remove-hand',a,entry.key,true],...(multi?[]:[['hand',a,which-1,true]])]));
        if (multi) state.combat.prompt.handCount=count;
        break;
      }
      case 'remove-hand': {
        const index=actor.hand.findIndex(entry=>entry.key===b);
        if(index<0) break;
        const [entry]=actor.hand.splice(index,1);
        if (context.heroic==='reaver') {
          pulseCard(state,context.hero,actor.energy.find(source=>source.type==='heroic'&&source.id==='reaver'),'energy');
        }
        const movement = a==='top' ? 'put a card on top of the deck' : a==='loss' ? 'lost a card' : 'discarded a card';
        visual(state, `${heroes[hero.id].name} ${movement}`, [abilityArt(entry.id)]);
        context.lastCost=Number(cards[entry.id]?.cost)||0;
        const first=!c||!(context.handRemovalStarted??context.lastCount);
        context.handRemovalStarted=true;
        context.lastCount=(context.lastCount??0)+1;
        const offersPlay=a==='loss'&&entry.id==='RV06';
        const playsInstead=a==='discard'&&entry.id==='TC06';
        measure(handAction(a),Number(!offersPlay&&!playsInstead),Number(first));
        if (offersPlay) prompt('Play Nerves of Steel instead?',[
          ['Play it',['recover-lost-card',entry.key]],['Lose it',['confirm-hand-loss',entry.id,true]]]);
        if (playsInstead) {
          context.lastCount--;
          playHandTrigger(entry);
          combatMotion(state,'move','hand:'+context.hero,'played:'+context.hero,[abilityArt(entry.id)]);
        } else {
          const zone=a==='top'?'draw':a;
          actor[zone].push(entry);
          moveHand(zone,[entry]);
          if (!offersPlay) recordHandRemoval(a,[entry]);
        }
        break;
      }
      case 'confirm-hand-loss':
        if (b) measure('Lose Ability',1,0);
        recordHandRemoval('loss',[{id:a}]);
        break;
      case 'recover-lost-card': {
        const index=actor.loss.findIndex(entry=>entry.key===a);
        if (index>=0) {
          const [entry]=actor.loss.splice(index,1);
          if (context.lastCount>0) context.lastCount--;
          recordPresent(entry);
          playHandTrigger(entry,`loss:${context.hero}`);
        }
        break;
      }
      case 'recover': {
        const zone=actor[a], options=recoverable(a,b);
        if(c) {
          for (const entry of options) {
            actor.hand.push(...zone.splice(zone.indexOf(entry),1));
            recordPresent(entry);
          }
          if(options.length) {
            combatMotion(state,'stack',a+':'+context.hero,'hand:'+context.hero,options.slice(0,3).map(entry=>abilityArt(entry.id)),context.hero);
            measure('Recover Ability',options.length);
            visual(state, `${heroes[hero.id].name} returned cards to hand`, options.map(entry=>abilityArt(entry.id)));
          }
        }
        else chooseTarget('Choose a card to return to your hand',options.map(entry=>[cardName(entry),['take-from',a,entry.key]]));
        break;
      }
      case 'take-from': {
        const index=actor[a].findIndex(entry=>entry.key===b);
        if(index>=0) {
          const [entry] = actor[a].splice(index,1);
          actor.hand.push(entry);
          recordPresent(entry);
          combatMotion(state,'move',a+':'+context.hero,`hand:${context.hero}:${entry.key}`,[abilityArt(entry.id)],context.hero);
          measure('Recover Ability',1);
          visual(state, `${heroes[hero.id].name} returned a card to hand`, [abilityArt(entry.id)]);
        }
        break;
      }
      case 'group-discard':
        for(const who of nearbyHeroes(state,context.hero,true)) start(state,{hero:who,effectName:effectSource(context),cardSource:source,redPhase:context.redPhase},[['hand','discard',a]]);
        break;
      case 'discard-drawn': {
        const discarded=actor.hand.filter(e=>context.drawn?.includes(e.key)&&available(e,a));
        for(const entry of discarded) {
          actor.discard.push(...actor.hand.splice(actor.hand.indexOf(entry),1));
        }
        if(discarded.length) {
          moveHand('discard',discarded);
          measure('Discard',discarded.length);
          recordHandRemoval('discard',discarded);
        }
        break;
      }
      case 'optional-discard':
        if(actor.hand.length>=a) prompt('Discard '+a+' cards?', [['Discard '+a,['hand','discard',a],...b],['Skip']]);
        break;
      case 'lose-curse': {
        const curses=actor.hand.filter(entry=>cards[entry.id].type==='Curse');
        if(curses.length) prompt('Lose a Curse?', [...curses.map(entry=>['Lose Curse',['remove-hand','loss',entry.key],a]),['Skip']]);
        break;
      }
      case 'purity': {
        const curses=actor.hand.filter(entry=>cards[entry.id].type==='Curse');
        if(curses.length) gain(context.hero,'power',1);
        for(const entry of curses) actor.loss.push(...actor.hand.splice(actor.hand.indexOf(entry),1));
        if(curses.length) measure('Lose Ability',curses.length);
        recordHandRemoval('loss',curses);
        if(curses.length) moveHand('loss',curses);
        break;
      }
      case 'play-energy': {
        const played=playEnergy(state,context.hero,a??1,redPhase);
        if (!redPhase) recordCardEffect(state,source,'energyPlayedOutsideRed',played);
        break;
      }
      case 'add-energy': {
        const amount=a??1, before=actor.floating;
        const energy=actor.energy.find(item=>context.energyKey===undefined?
          item.id===(context.relic??context.heroic):item.key===context.energyKey);
        const card=actor.played.find(item=>item.key===context.key);
        api.gainFloatingEnergy(state,context.hero,amount,energy??card,{zone:!energy&&card?'played':'energy',statSource:source});
        if(amount>0) measure('Add Floating Energy',amount);
        api.log(state,`${heroes[hero.id].name} added ${amount} floating Energy · ${before} → ${actor.floating}.`);
        break;
      }
      // Older saves can have this Limit Test step queued before the refresh.
      case 'activate-plain-energy':
        api.activatePlainEnergy(state,context.hero);
        break;
      case 'refresh': {
        const amount=val(a);
        if (amount<=0) break;
        if (!b) api.activatePlainEnergy(state,context.hero);
        const options=actor.energy.flatMap((source,i)=>source.ready?[]:[[relics[source.id]?.name??source.name,i]]);
        if (amount>=options.length) more(options.map(([,i],index)=>['ready',i,!b&&index===0]));
        else prompt('Choose Energy to refresh',options.map(([name,i])=>[name,['ready',i,!b],['refresh',amount-1,true]]));
        break;
      }
      case 'ready': {
        const energy=actor.energy[a];
        if (energy&&!energy.ready) recordCardEffect(state,source,'energyRefreshed',1,undefined,redPhase);
        refreshEnergy(state,context.hero,energy,redPhase,b);
        break;
      }
      case 'discount': actor.discounts[a]=b;break;
      case 'gain-main': {
        const card=drawMain(state);
        if(card) {
          const entry=cardInstance(state,card.id,card.hit);
          hero.deck.push(entry);actor.hand.push(entry);
          recordPresent(entry);
          combatMotion(state,'deal','main:draw',`hand:${context.hero}:${entry.key}`,[abilityArt(entry.id)],context.hero);
          recordDeckChange(state,context.hero,entry.id,context.card);
          measure('Add Ability',1);
        }
        break;
      }
      case 'fly': {
        const slots=heroSlots(state.party.length);
        prompt(slots.length===3?'Choose a rank':'Choose a slot',slots.flatMap((_,slot)=>
          slot===heroSlot(state.party,hero)?[]:[[heroSlotLabel(slots,slot),['move-to',slot]]]));
        break;
      }
      case 'move-to': moveHero(state,context.hero,a);break;
      case 'portal': {
        const others=state.party.flatMap((person,i)=>i===context.hero?[]:[
          [heroes[person.id].name,['move-to',heroSlot(state.party,person)],['gain','block',1],['set','ally',i],['gain','stealth',1],['set','ally',null]]]);
        chooseTarget('Swap with a hero',others);
        break;
      }
      case 'push': {
        const count=val(a);
        if (!count||!target||target.hp===0) break;
        const directions=[-1,1].filter(direction=>api.canPushEnemy(state,target.id,direction));
        if(directions.length&&!previewPush(state,target,count,effectSource(context))) prompt('Push '+namedTarget(target),[
          ...directions.map(direction=>[direction<0?'Toward Short':'Toward Long',['do-push',target.id,direction,count,...(b?[true]:[])]]),['Skip']]);
        break;
      }
      case 'do-push': {
        const moved=pushEnemy(state,a,b);
        if (moved) {
          measure('Push',1,Number(!d));
          if (!d&&a!=='location') {
            recordControl(state,'enemiesPushed',1,context.hero);
            recordCardEffect(state,source,'enemiesPushed');
          }
          recordCardEffect(state,source,'pushRanks',1);
        }
        if(c>1) more([['push',c-1,d||moved]]);
        break;
      }
      case 'trap': {
        const entry=actor.played.find(card=>card.key===context.key);
        if(entry) prompt('Choose a rank to trap',ranges.map((rank,i)=>[rank,['set-trap',entry.key,i]]));
        break;
      }
      case 'set-trap': {
        const entry=actor.played.find(card=>card.key===a);
        if(entry) { entry.trap=b; measure('Set Trap',1); }
        break;
      }
      // A save made during the old Snare Trap resolution can still have this queued.
      case 'trap-push': {
        const foe=active(state.combat).find(foe=>occupiesRank(foe,context.trap));
        if(foe) more([['set','target',foe.id],['push',a]]);
        break;
      }
      case 'damage': {
        for (const foe of enemyScope(state,context,b)) {
          const [amount,origins]=grant(a,(amount,origins)=>[amount,origins]);
          const dealt=damage(state,foe,amount,false,source);
          creditScaledAmount(origins,'damage',dealt);
        }
        checkDeaths();
        break;
      }
      case 'execute':
        if (target?.hp>0&&target.hp<=val(a)) {
          damage(state,target,target.hp,false,source,undefined,{abilityBonus:true});
        }
        checkDeaths();break;
      case 'optional-hp':
        if(hero.hp>0) prompt('Lose '+a+' HP?', [['Lose '+a+' HP',['lose-hp',a],...b],['Skip']]);
        break;
      case 'lose-hp': damage(state,hero,a,false,source);checkDeaths();break;
      case 'erode':
        if(target) chooseTarget('Choose a defense to turn into Weak',['block','tough'].flatMap(token=>target.tokens[token]?[
          [token,['convert-defense',token]]]:[]));
        break;
      case 'convert-defense': if(take(state,target,a)) applyToken(target,'weak',1);break;
      case 'copy-negative': {
        const neighbors=enemyScope(state,context,'neighbors');
        if(a==='out') {
          if (!neighbors.length) break;
          const options=negativeTokens.filter(token=>target?.tokens[token]).map(token=>[token,['apply',token,1,'neighbors']]);
          chooseTarget('Copy a negative token to adjacent enemies',options);
        } else {
          for(const foe of neighbors) {
            const options=negativeTokens.filter(token=>foe.tokens[token]).map(token=>[token,['apply',token,1]]);
            if (options.length===1) more(options[0].slice(1));
            else if (options.length) more([['choice','Copy a token from '+namedTarget(foe),options]]);
          }
        }
        break;
      }
      case 'crystal-curse': more([['crystal-pick',2+val(['per','mana',5,1]),[]]]);break;
      case 'crystal-pick':
        if(a>0) prompt('Choose a different negative token',['blind','weak','vulnerable','bleed','poison'].filter(token=>!b.includes(token)).map(token=>[
          token,['apply',token,1],['crystal-pick',a-1,[...b,token]]]));
        break;
      case 'evocation':
      case 'evocation-pick': {
        const x=context.x??0;
        if (x<=0) break;
        const choices=[
          ['Push',['push',x]],['Mana',['gain','mana',x]],['Heal',['heal',x]],['Draw',['draw',x]],['Lose',['hand','loss',x]]
        ].filter(([name])=>!b?.includes(name));
        const count=Math.min(a??x,choices.length);
        if (count<=0) break;
        if (count===choices.length) more(choices.map(([,step])=>step));
        else {
          prompt(`Choose ${count} Wild Evocation ${count===1?'effect':'effects'}`,choices);
          battle.prompt.effectCount=count;
        }
        break;
      }
      case 'intended-attack': {
        const powered=canSpend('power');
        const attack=powered?['hit',1,{apply:['weak']}]:['hit',1];
        const attacks=active(battle).reverse().flatMap(foe=>{
          const count=foe.intentions.filter(rank=>rank===hero.rank).length;
          return count?[['set','target',foe.id],...Array(count).fill(attack)]:[];
        });
        if (attacks.length) more(powered?[['pay','power',attacks]]:attacks);
        break;
      }
      case 'replay': {
        const key=context.key??context.replayedKey;
        const entry=(actor.tacticalPlays??actor.played).findLast(entry=>entry.key!==key&&cards[entry.id]?.type==='Tactical');
        if (entry) more([['replay-card',entry.id,entry.x??0,entry.key]]);
        break;
      }
      case 'replay-card': {
        if ((context.replayDepth??0)>=2) break;
        const definition=cards[a];
        const x=b??context.x??0;
        const targets=combatTargets(state,context.hero,definition,a);
        if (targets[0]===null) more([['replay-at',a,null,x,c]]);
        else prompt('Choose a replay target',targets.map(target=>[
          namedTarget(enemyFor(state,{target})),['replay-at',a,target,x,c]
        ]));
        break;
      }
      case 'replay-at': {
        // Resolve the original card's rules while crediting the card that caused the replay.
        const replay=start(state,{hero:context.hero,card:a,cardSource,target:b,x:c??context.x??0,
          replayedKey:d,replayDepth:(context.replayDepth??0)+1,redPhase:context.redPhase},[]);
        prepend(state,replay,[...programs[a],['finish']],credits);
        break;
      }
      case 'bonus-replay': prompt('Replay Adrenaline Rush and lose it?', [['Replay',['mark-loss',context.key],...programs.RV04.slice(0,3)],['Skip']]);break;
      case 'lose-self': {
        const index=actor.played.findIndex(item=>item.key===context.key);
        if(index>=0) {
          const [entry] = actor.played.splice(index,1);
          actor.loss.push(entry);
          if (!context.stagedPlay) combatMotion(state,'move','played:'+context.hero,'loss:'+context.hero,[abilityArt(entry.id)]);
          visual(state, `${heroes[hero.id].name} lost a card`, [abilityArt(entry.id)]);
        }
        break;
      }
      case 'mark-loss': {
        const entry=actor.played.find(item=>item.key===a);
        if(entry)entry.forceLoss=true;
        break;
      }
      case 'hit': {
        const specification=b??{};
        if (groupScope(specification.scope,scope=>['hit',a,{...specification,scope}])) break;
        const foes=enemyScope(state,context,specification.scope);
        // Fixed-target follow-ups keep their original target within the same card.
        const defeated=!specification.scope?target:specification.scope==='highest-hp'?
          enemyFor(state,{target:context.lastAttackDefeat}):null;
        const continuedAttack=!foes.length&&defeated?.hp===0&&context.attackDefeats?.includes(defeated.id);
        const continuedHP=continuedAttack?(context.attackDisplayHP?.[defeated.id]??0):undefined;
        if (continuedAttack) foes.push(defeated);
        if(!foes.length) break;
        const spendable=hitSpendResource(specification);
        if (spendable&&canSpend(spendable)&&!specification.decided) {
          const paidOrigin=tokenOrigin(spendable,spendable==='mark'?target:actor);
          more([['pay',spendable],['hit',a,{...specification,decided:true,paid:true,paidOrigin}]]);
          break;
        }
        if (specification.markEach&&!specification.decided) {
          const marked = foes.filter(foe=>foe.tokens.mark>0);
          if (marked.length) {
            more([
              ...marked.flatMap(foe=>[['set','target',foe.id],['pay','mark']]),
              ['set','target',context.target],
              ['hit',a,{...specification,decided:true,
                targetBonuses:Object.fromEntries(marked.map(foe=>[foe.id,specification.markEach])),
                targetBonusOrigins:Object.fromEntries(marked.map(foe=>[foe.id,tokenOrigin('mark',foe)]))}]
            ]);
            break;
          }
        }
        const attackerTokens={};
        context.flags ??= {strengthSource:tokenOrigin('strength',actor),strength:take(state,actor,'strength',false,undefined,attackerTokens)};
        const spentBonus=specification.paid?specification.spend?.[1]??0:0;
        const power=val(a)+spentBonus;
        const missing=new Set(attackValueTokens(a));
        const evaluatePower=()=>Math.max(0,Math.floor(evaluate(state,context,a,actor,missing)||0));
        let previous=missing.size?evaluatePower():power-spentBonus;
        const tokenBonuses=[];
        for (const token of missing) {
          missing.delete(token);
          const next=evaluatePower();
          if (next>previous) tokenBonuses.push([token,next-previous,[tokenOrigin(token,negativeTokens.includes(token)?target:actor)]]);
          previous=next;
        }
        if (spentBonus) tokenBonuses.push([specification.spend[0],spentBonus,[specification.paidOrigin]]);
        const hasAdjacentFollowUp=(specification.paid&&(specification.markDamage||specification.markReplay))||
          battle.queue.some(queued=>queued.context===id&&queued.step[0]==='choose-neighbor');
        const adjacent=hasAdjacentFollowUp?neighbors().map(foe=>foe.id):undefined;
        const results=hit(state,actor,heroes[hero.id].name,foes,power,{...context.flags,
          card:context.card,playKey:context.stagedTrigger?.key??context.key,statsSource:source,guaranteed:specification.guaranteed,blindBonus:specification.blindBonus,
          group:context.stagedTrigger?.key??id,targetBonuses:specification.targetBonuses,targetBonusOrigins:specification.targetBonusOrigins,
          tokenBonuses,attackerTokens,continuedHP});
        for (const result of results) {
          if (continuedAttack) {
            (context.attackDisplayHP??={})[result.target.id]=continuedHP-result.overkill;
          } else if (result.damage>0&&result.target.hp===0) {
            (context.attackDefeats??=[]).push(result.target.id);
            (context.attackDisplayHP??={})[result.target.id]=0-result.overkill;
            context.lastAttackDefeat=result.target.id;
          }
        }
        if (adjacent&&target?.hp<=0) context.defeatedTargetNeighbors=adjacent;
        const effects=[];
        const funding=specification.paid&&spendable
          ?mergeTokenCredits([{id:spendable,seat:context.hero}],specification.paidOrigin?.tokenCredits):[];
        for(const result of results) {
          if(result.hit&&specification.paid&&specification.markDamage) effects.push(['credited',funding,[['adjacent-damage',specification.markDamage,adjacent]]]);
          if(result.hit&&specification.paid&&specification.markSteps) effects.push(['credited',funding,specification.markSteps]);
          if(specification.focusPerDamage&&!specification.focusOnce&&result.damage) gain(context.hero,'focus',Math.floor(result.damage/specification.focusPerDamage));
          if(!result.hit||result.target.hp===0)continue;
          const foe=result.target;
          if(specification.apply?.length) {
            // A second string is another token; an expression is a stack count.
            if(typeof specification.apply[1]==='string'&&specification.apply[1]!=='X') specification.apply.forEach(token=>applyToken(foe,token,1));
            else grant(specification.apply[1]??1,(amount,origins)=>applyToken(foe,specification.apply[0],amount,[],origins));
          }
          if(specification.conditionalApply&&resolvedValue(specification.conditionalApply[1])) {
            applyToken(foe,specification.conditionalApply[0],1,conditionCredits(specification.conditionalApply[1]));
          }
          if(specification.bleedDamage&&result.damage) applyToken(foe,'bleed',1);
          const predator=result.damage&&actor.played.find(entry=>entry.id==='TC03');
          if(predator) {
            pulseCard(state,context.hero,predator);
            addToken(state,foe,'bleed',1,true,{type:'cards',id:predator.id,seat:context.hero});
          }
          const pushCount=(specification.push??0)+(specification.paid?(specification.bonusPush??0):0);
          if(pushCount) effects.push(['set','target',foe.id],['push',pushCount],['set','target',context.target]);
          if(specification.paid) {
            if(specification.powerApply||specification.markApply) applyToken(foe,specification.powerApply??specification.markApply,1,funding);
            if(specification.markReplay) effects.push(['credited',funding,[['neighbor-replay',context.card,adjacent]]]);
          }
        }
        if(specification.focusOnce&&results.some(result=>result.damage>0)) gain(context.hero,'focus',1);
        if(actor.played.some(entry=>entry.id==='TC03')&&results.some(result=>result.damage>0&&result.target.hp===0&&result.target.tokens.bleed)) effects.push(['heal',1]);
        if(!checkDeaths()) more(effects);
        break;
      }
      case 'adjacent-damage':
        chooseNeighbor('Choose an adjacent enemy to deal '+a+' damage to',[['damage',a]],undefined,b);break;
      case 'neighbor-replay': {
        const candidates=survivingNeighbors(b);
        chooseEnemy('Choose an adjacent enemy to replay '+cards[a].name+' against',candidates.map(foe=>[
          namedTarget(foe),['replay-at',a,foe.id]]));
        if (battle.prompt) battle.prompt.targetOptions=candidates.map(foe=>foe.id);
        break;
      }
      case 'finish':
        if(!checkDeaths()) api.compact(state);
        break;
      case 'stack-ability': {
        const entry=actor.played.find(card=>card.key===context.key);
        if (!entry?.activating) break;
        api.landPlayedCards(state,context);
        delete entry.activating;
        const slot=`played:${context.hero}:${entry.key}`;
        combatMotion(state,'ability-stack',slot,slot,[abilityArt(entry.id)]);
        break;
      }
      // Older saves may still include this trailing step.
      case 'exhaust-ability': {
        const entry=actor.played.find(card=>card.key===context.key);
        if (entry) entry.ready=false;
        break;
      }
      case 'spend-sustain': {
        const entry=actor.played.find(card=>card.key===context.key);
        if (entry) entry.done=true;
        break;
      }
      case 'commit-play': api.commitPlay(state,context);break;
      case 'stage-choice-card': stageChoiceCard(state,id,pumpStart);break;
      case 'focus-staged-card':
        combatMotion(state,'play-focus',null,`hero:${context.hero}`,[{key:context.stagedTrigger.key}]);
        break;
      case 'resolve-brilliance-copy': {
        const {card,hero}=context;
        const steps=programs[card]??[];
        const original=enemyFor(state,context);
        if (original&&!original.dead&&original.hp!==0) {
          more(steps);
          break;
        }
        const targets=combatTargets(state,hero,cards[card],card)
          .filter(target=>target!=='location'||!original?.kind||!original.dead);
        if (targets.length&&targets[0]!==null) {
          prompt('Choose an enemy',targets.map(target=>[
            namedTarget(enemyFor(state,{target})),['set','target',target],...steps
          ]),`${cards.SS01.name} · ${cards[card].name}`);
        } else {
          context.target=null;
          more(steps);
        }
        break;
      }
      case 'trigger-card': {
        const energy=context.heroic||context.relic;
        const source=energy
          ?actor.energy.find(item=>context.energyKey===undefined?item.id===energy:item.key===context.energyKey)
          :actor.played.find(entry=>entry.key===(context.choiceCardKey??context.key));
        pulseCard(state,context.hero,source,energy?'energy':'played');
        break;
      }
      case 'after-play': {
        const played=actor.played.find(entry=>entry.key===context.key), definition=cards[context.card];
        if(definition.type==='Aggressive') {
          actor.aggressive++;
          if(actor.aggressive===1&&actor.energy.some(source=>source.type==='heroic'&&source.id==='shifter')) {
            start(state,{hero:context.hero,heroic:'shifter'},[['trigger-card'],['draw',1]],true);
          }
        }
        if(played&&definition.type==='Sustain') {
          actor.sustains++;
          if(actor.sustains===1&&actor.energy.some(source=>source.type==='heroic'&&source.id==='adept')) {
            start(state,{hero:context.hero,heroic:'adept'},[['trigger-card'],
              ['choice','Choose Focus or Mana',[['Focus',['gain','focus',1]],['Mana',['gain','mana',1]]],heroes.adept.energyName]],true);
          }
          for(const entry of actor.played.filter(item=>item.key!==played.key&&!item.done&&stanceTriggers[item.id])) {
            const def=cards[entry.id];
            const steps=def.range===null?stanceTriggers[entry.id]:[['choose-target',def.range,stanceTriggers[entry.id]]];
            start(state,{hero:context.hero,card:entry.id,key:entry.key},[['trigger-card'],...steps,['spend-sustain']]);
          }
        }
        if(definition.type==='Tactical') {
          const follow=actor.played.filter(entry=>entry.id==='PF17'&&!entry.done&&entry.key!==context.key);
          for (const entry of follow) pulseCard(state,context.hero,entry);
          if(follow.length) more([['draw',follow.length,null,true,'PF17']]);
        }
        if(definition.type==='Enhancement') {
          if (context.card==='SS05') api.landPlayedCard(state,context);
          const flow=actor.played.filter(entry=>entry.id==='SS05');
          const burn=actor.played.filter(entry=>entry.id==='SS06');
          for (const entry of flow) pulseCard(state,context.hero,entry);
          if(flow.length) more([['draw',flow.length*2,null,true,'SS05']]);
          if(burn.length) {
            const [first,...copies]=burn;
            for (const entry of copies) pulseCard(state,context.hero,entry);
            start(state,{hero:context.hero,card:first.id,key:first.key},
              [['trigger-card'],['choose-target',2,[['apply','vulnerable',burn.length]]]],true);
          }
        }
        const brilliance=api.arcaneBrilliance(actor,definition);
        if(brilliance) {
          actor.brilliance=true;
          const {hero,card,key,target,playedTarget=target,x,cost,brillianceCopy}=context;
          const copy=brillianceCopy??{...abilityArt(card),hero,id:card,key:`brilliance-${key}`,copy:true,awaitFocus:true};
          if (!brillianceCopy) combatMotion(state,'play-stage',null,`hero:${hero}`,[copy]);
          delete context.brillianceCopy;
          // Replay the copy after the first card and its effects finish, using a fresh effect context.
          start(state,{hero,card,key,target:playedTarget,x,cost,choiceCard:brilliance.id,choiceCardKey:brilliance.key,
            cardSource:{type:'cards',id:brilliance.id,seat:hero},stagedTrigger:copy,repeatedPlay:true},
            [['trigger-card'],['focus-staged-card'],['resolve-brilliance-copy'],['after-play'],['finish']]);
        }
        break;
      }
      case 'choose-target': {
        const choices=targetCandidates(a,b,d).map(foe=>[namedTarget(foe),['set','target',foe.id],...b]);
        if (!d) chooseEnemy('Choose an enemy',choices,c);
        else if (context.playedTarget!=null) chooseTarget('Choose an enemy',choices,c);
        else prompt('Choose an enemy',choices,c);
        break;
      }
      case 'choose-energy-loss': {
        const choices=energyLossChoices(actor);
        if(choices.length===1)more(choices[0].slice(1));
        else prompt('Choose an Energy card to lose',choices);
        break;
      }
      case 'remove-energy':
        const lose=()=>loseEnergy(state,context.hero,a,source,redPhase);
        if (redPhase==='energy') withoutCombatStats(state,lose);
        else lose();
        if (!actor.energy.length) api.finishDefeatIfNeeded(state);
        break;
      case 'choose-party-energy-loss': {
        const choices=battle.heroes.map(({energy})=>energy.length>1?null:energy.length-1);
        if (choices.includes(null)) {
          battle.prompt={context:id,label:'Choose an Energy card to lose',source:context.effectName,choices:[],partyEnergyLoss:choices};
        } else losePartyEnergy(state,choices,id);
        break;
      }
      case 'enemy-stage': api.enemyStage(state,a,b,c);break;
      case 'check-combat-end':finishIfNeeded(state,battle.victoryPending);break;
      case 'next-round':api.endEnemyRound(state);break;
      case 'hero-turn-start': api.heroTurnStart(state);break;
      case 'hero-turn-open': api.openHeroTurn(state);break;
      case 'end-turn': api.completeHeroTurn(state);break;
      default: throw Error('Unimplemented 2027 action '+op);
    }
  }
  return {start,pump,choose,choosePartyEnergyLoss,hasReadyCondition,describeEnemyEffects};
}
