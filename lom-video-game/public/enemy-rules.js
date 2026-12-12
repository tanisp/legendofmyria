import { enemies } from './content.js?v=v670';
import { actorArt, enemyArt, tokenArt, hpChange, visual, combatMotion } from './visual-events.js?v=v449';
import { recordEnemy, recordEnemyInstance } from './run-stats.js?v=v556';

const vampires = new Set(['MA07','MA07+','MA09','MA10']);
const corruptedHeroes = ['Z06','Z08','Z09','Z14'];
const hits = {
  BG01:'weak', 'BG01+':'weak', BG07:'blind', 'BG07+':'blind',
  MA05:'weak', 'MA05+':'weak', 'MA07+':'bleed', MA08:'curse', MA09:'bleed', MA10:'bleed',
  UW01:'blind', 'UW01+':'blind', CR01:'blind', CR04:'weak', CR05:'curse', 'CR05+':'curse',
  Z18:'curse', Z06:'blind', Z08:'vulnerable', Z09:'curse', Z14:'weak'
};
export const enemyAttackToken = kind => hits[kind];
const mitigationTokens=new Set(['block','tough','stealth']);
const healingOrDefenseEffects=new Set(['BG01+','BG02','BG02+','BG04','BG04+','BG07','BG07+','MA09','UW03+','UW04+','Z01']);
export const enemyCanMitigate=kind=>['blind','weak'].includes(enemyAttackToken(kind))||healingOrDefenseEffects.has(kind)||
  kind.startsWith('UW07')||enemies[kind]?.innate.some(token=>mitigationTokens.has(token));
const curseEffects=new Set(['MA03','MA03+','MA07','UW03+','UW04+','UW06','CR03']);
export const enemyGivesCurses=kind=>enemyAttackToken(kind)==='curse'||curseEffects.has(kind);
const curseLocations=new Set(['UWL2','UWL3','CRL1','ZL01']);
export const locationGivesCurses=id=>curseLocations.has(id);
const tokenLocations=new Set(['BGL2','UWL1','MAL1','CRL2']);
export const locationCreatesTokens=id=>tokenLocations.has(id);

export function createEnemyRules(api) {
  const { active, addToken, take, log, shuffle, loseHP, curse, resolveDeaths } = api;
  const applies = (state, id) => state.node.location === id && state.combat.location.hp !== 0;
  const hasSlot = (actor, rank, slot = actor.slot) => Math.floor(slot / 2) <= rank &&
    Math.floor((slot + (enemies[actor.kind].large ? 1 : 0)) / 2) >= rank;
  const locationRank = state => state.combat.location.slot/2;
  const inRange = (state, rank) => active(state.combat).filter(enemy => hasSlot(enemy, rank));
  const matches = (state, kind) => active(state.combat).filter(enemy => enemy.kind === kind);
  const curseFrom=(state,foe,zone,count)=>curse(state,zone,count,{type:'enemy',id:foe.kind});
  const curseFromLocation=(state,zone,count)=>curse(state,zone,count,{type:'location',id:state.node.location});
  const healFoe = (state,enemy,amount,healer=enemy) => {
    if (enemy.hp === null) return;
    const previous = enemy.hp;
    enemy.hp = Math.min(enemy.max,previous+amount);
    if (enemy.hp>previous) {
      recordEnemy(state,healer.kind,'damageMitigated',enemy.hp-previous);
      combatMotion(state,'hp','target:'+enemy.id,null,[{previous,hp:enemy.hp,label:`+${amount} HP`,hit:false}]);
      visual(state, `${enemies[enemy.kind].name} recovered ${enemy.hp-previous} HP · ${hpChange(previous,enemy.hp)}`, [enemyArt(enemy.kind)]);
    }
  };

  function makeEnemy(state, kind, slot, hp = enemies[kind].hp, summoned = false) {
    recordEnemy(state,kind,'seen');
    const definition = enemies[kind];
    const actor = {id:'enemy-'+state.nextKey++,kind,slot,max:hp,hp,tokens:{},intentions:[],dead:false};
    recordEnemyInstance(state,actor);
    if (summoned) combatMotion(state,'summon',null,'target:'+actor.id,[{...enemyArt(kind),slot,actor:structuredClone(actor)}]);
    for (const token of definition.innate) addToken(state,actor,token,1);
    return actor;
  }
  function placeSummonedEnemy(state,kind,slot,hp) {
    state.combat.enemies.push(makeEnemy(state,kind,slot,hp,true));
  }
  function summon(state, kind, {count=1, hp=enemies[kind].hp, repeatable=false, location, source, at} = {}) {
    let remaining = count;
    while (remaining > 0) {
      const battle = state.combat;
      const alive = active(battle);
      const supply = battle.summons.indexOf(kind);
      if (!repeatable && supply === -1) break;
      const size=kind=>enemies[kind].large?2:1;
      const occupied = alive.reduce((sum, foe) => sum + size(foe.kind),0);
      const width = size(kind);
      if (occupied + width > 6) break;
      const previousSlots = alive.map(foe=>foe.slot);
      let slot = 0;
      if (location === 'short' || location === 'long') {
        slot = location === 'short' ? 0 : 4;
        if (location === 'short') {
          let position = width;
          for(const foe of alive) {foe.slot=position;position+=size(foe.kind);}
        } else if (alive.some(foe => foe.slot < slot+width && slot < foe.slot+size(foe.kind))) break;
      } else if (location === 'back') slot = Math.max(0,...alive.map(foe=>foe.slot+size(foe.kind)));
      else {
        const beforeSource=location==='front'?-1:alive.indexOf(source);
        const index=at===undefined?Math.max(0,beforeSource):alive.filter(foe=>foe.slot<at).length;
        const previous=alive[index-1];
        const freeFrom=previous?previous.slot+size(previous.kind):0;
        slot=at??(beforeSource<0?0:Math.max(freeFrom,source.slot-width));
        let position=slot+width;
        const following=alive.slice(index);
        for (const foe of following) position=Math.max(position,foe.slot)+size(foe.kind);
        if (position<=6) {
          position=slot+width;
          for (const foe of following) {
            foe.slot=Math.max(position,foe.slot);
            position=foe.slot+size(foe.kind);
          }
        } else {
          // Close gaps only when the summon would otherwise run past the back of the board.
          position=0;
          for (const foe of alive.slice(0,index)) {
            foe.slot=position;
            position+=size(foe.kind);
          }
          slot=position;
          position+=width;
          for (const foe of following) {
            foe.slot=position;
            position+=size(foe.kind);
          }
        }
      }
      if (slot+width>6) break;
      if (!repeatable) battle.summons.splice(supply,1);
      const moves=alive.flatMap((foe,index)=>foe.slot===previousSlots[index]?[]:
        [{anchor:'target:'+foe.id,old:previousSlots[index],slot:foe.slot}]);
      if (moves.length) combatMotion(state,'summon-shift',null,null,[{anchors:moves.map(move=>move.anchor),moves}]);
      placeSummonedEnemy(state,kind,slot,hp);
      log(state,`Summoned ${enemies[kind].name}.`);
      visual(state, `Summoned ${enemies[kind].name}`, [enemyArt(kind)],'summon');
      remaining--;
    }
    return count-remaining;
  }
  function summonCorruptedHeroes(state,source) {
    const alive=active(state.combat);
    const present=new Set(alive.map(foe=>foe.kind));
    const available=corruptedHeroes.filter(kind=>!present.has(kind));
    if (!available.length||alive.reduce((slots,foe)=>slots+(enemies[foe.kind].large?2:1),0)>=6) return;
    for (const kind of shuffle(state,available)) if (!summon(state,kind,{repeatable:true,source})) break;
  }
  function flip(state, foe, next = enemies[foe.kind].alternate) {
    if (!next) return;
    const face=()=>({...enemyArt(foe.kind),actor:{...foe,tokens:{...foe.tokens},intentions:[...foe.intentions]}});
    const previous = face();
    foe.kind = next;
    recordEnemy(state,next,'flipped');
    if (enemies[next].hp === null) foe.hp = null;
    const art=[previous,face()];
    combatMotion(state,'enemy-flip','target:'+foe.id,'target:'+foe.id,art);
    for (const token of enemies[next].innate) addToken(state,foe,token,1);
    log(state,`${enemies[next].name} flipped.`);
    visual(state, `${previous.name} flipped to ${enemies[next].name}`, art,'transform','target:'+foe.id);
    if (applies(state,'UWL2')) curseFromLocation(state,'discard');
    if (next === 'MA07+') summon(state,'MA02',{count:3,repeatable:true,source:foe});
    if (next === 'UW03+') curseFrom(state,foe);
    if (next === 'Z18+') summonCorruptedHeroes(state,foe);
  }

  function onDeath(state, defeated) {
    const kind = defeated.kind;
    if (applies(state,'UWL2')) curseFromLocation(state,'discard');
    if (applies(state,'MAL3')) {
      loseHP(state,state.combat.location,state.combat.location.hp);
      placeSummonedEnemy(state,kind,defeated.slot,5);
      log(state,'The Graveyard returned the defeated enemy at 5 HP.');
      visual(state, `The Graveyard returned ${enemies[kind].name} at 5 HP`, [actorArt(state,state.combat.location),enemyArt(kind)],'summon');
    }
    const foes = active(state.combat);
    if (vampires.has(kind) && (kind==='MA09'||foes.some(foe=>foe.kind==='MA09'))) {
      summon(state,'MA02',{at:defeated.slot});
    }
    if (kind==='BG06'&&!state.combat.enemyTurn) {
      for (const hobgoblin of foes.filter(enemy=>enemy.kind==='BG07'||enemy.kind==='BG07+')) {
        for (const enemy of foes) addToken(state,enemy,'tough',1,false,{type:'enemy',id:hobgoblin.kind});
        visual(state, `${enemies[hobgoblin.kind].name} granted Tough to all enemies`, [enemyArt(hobgoblin.kind),tokenArt('tough')]);
      }
    }
    for (const enemy of foes) {
      if (kind==='BG06'&&enemy.kind==='BG01+') {
        take(state,enemy,'strength');
        addToken(state,enemy,'block',1,false,{type:'enemy',id:enemy.kind});
      }
      if (defeated.tokens.weak && ['MA05','MA05+'].includes(enemy.kind)) addToken(state,enemy,'block',1);
      if (kind==='MA09'&&enemy.kind==='MA07') flip(state,enemy);
      if (kind==='CR01'&&enemy.kind==='CR02+') addToken(state,enemy,'strength',1);
      if (kind==='CR05+') addToken(state,enemy,'keen',1);
    }
  }

  function onDamage(state, target, damage, fromAttack) {
    if (!target.kind || !fromAttack || !damage) return;
    if (target.kind==='MA01') addToken(state,target,'weak',1);
    if (target.kind.startsWith('UW07')) addToken(state,target,'tough',1);
  }
  function afterDealingDamage(state, actor) {
    if (actor.kind==='CR04') loseHP(state,actor,actor.hp);
    if (actor.kind==='UW03+') matches(state,'UW04+').forEach(foe=>healFoe(state,foe,10,actor));
    if (actor.kind==='CR04') matches(state,'CR07+').forEach(foe=>addToken(state,foe,'ward',1));
  }
  function onHeroBleed(state) {
    for (const healer of matches(state,'MA09')) for(const foe of active(state.combat)) healFoe(state,foe,2,healer);
  }
  function onMove(state, foe, previous) {
    if (!applies(state,'CRL1')) return;
    const rank=locationRank(state);
    if (!hasSlot(foe,rank,previous)&&hasSlot(foe,rank)) curseFromLocation(state,'shuffle',2);
  }

  function tactical(state, foe, focus) {
    const battle = state.combat;
    const summonFromTactical=(kind,options)=>summon(state,kind,{repeatable:true,source:foe,...options});
    switch(foe.kind) {
      case 'BG01': {
        focus();
        addToken(state,foe,'keen',2);
        if(summonFromTactical('BG06',{count:foe.tokens.keen}) < foe.tokens.keen) flip(state,foe);
        break;
      }
      case 'BG02': case 'BG02+': case 'BG04': case 'BG04+':
        if (battle.round % 2 === (foe.kind.startsWith('BG02')?1:0)) {
          focus();
          addToken(state,foe,'keen',1);addToken(state,foe,'tough',1);
        }
        break;
      case 'BG06': focus(); addToken(state,foe,'keen',1);break;
      case 'MA03': case 'MA03+': focus(); curseFrom(state,foe,'top');break;
      case 'MA05+': if (foe.tokens.block) focus(); addToken(state,foe,'keen',foe.tokens.block??0);break;
      case 'MA07':
        focus();
        curseFrom(state,foe,'discard',1+active(battle).filter(enemy=>enemy.id!==foe.id&&vampires.has(enemy.kind)).length);
        if (take(state,foe,'power')) summonFromTactical('MA09');
        break;
      case 'UW01': case 'UW01+':
        focus();
        if (summonFromTactical('UW05',{count:foe.kind==='UW01+'?2:1})) loseHP(state,foe,5);
        break;
      case 'UW04': {
        focus();
        const front = matches(state,'UW03')[0];
        if (front) flip(state,front);
        if (!matches(state,'UW03').length) flip(state,foe);
        break;
      }
      case 'UW04+': focus(); healFoe(state,foe,10);curseFrom(state,foe,'discard',3);break;
      case 'UW06': focus(); curseFrom(state,foe);break;
      case 'CR02': focus(); summonFromTactical('CR01');flip(state,foe);break;
      case 'CR02+': {
        focus();
        const target = matches(state,'CR01').sort((a,b)=>a.hp-b.hp)[0];
        if (target) { loseHP(state,target,target.hp);resolveDeaths(state); }
        flip(state,foe,'CR02');
        break;
      }
      case 'CR03': focus(); curseFrom(state,foe,'shuffle');break;
      case 'CR05': case 'CR05+': focus(); addToken(state,foe,'strength',1);break;
      case 'CR07': case 'CR07+':
        focus();
        loseHP(state,foe,5);
        if (foe.hp>0) summonFromTactical('CR04',{count:Math.floor((foe.max-foe.hp)/10)});
        break;
      case 'Z01':
        focus();
        addToken(state,foe,'keen',2);
        active(battle).filter(enemy=>enemy.kind.startsWith('Z18')).forEach(enemy=>addToken(state,enemy,'tough',1,false,{type:'enemy',id:foe.kind}));
        break;
      case 'Z18':
        focus();
        addToken(state,foe,'keen',2);
        if (foe.tokens.keen>=8) { foe.tokens={};flip(state,foe); }
        else if (take(state,foe,'power')) {
          summonFromTactical('Z01',{location:'short'});
          summonFromTactical('Z01',{location:'long'});
        }
        break;
      case 'Z18+':
        focus();
        addToken(state,foe,'ward',1);
        summonCorruptedHeroes(state,foe);
        break;
    }
  }
  function locationTactical(state, focus) {
    const battle = state.combat;
    if (battle.location.hp===0) return;
    const foes = active(battle);
    const grant=(foe,token)=>addToken(state,foe,token,1,false,{type:'location',id:state.node.location});
    switch(state.node.location) {
      case 'BGL2': {
        const targets=inRange(state,locationRank(state));
        if (targets.length) focus();
        for (const enemy of targets) {grant(enemy,'keen');grant(enemy,'tough');}
        break;
      }
      case 'BGL3':
        focus();
        if (summon(state,'BG06',{hp:3,repeatable:true,location:'back'})) loseHP(state,battle.location,1);
        break;
      case 'UWL1': {
        const targets=inRange(state,locationRank(state));
        if (targets.length) focus();
        targets.forEach(foe=>grant(foe,'stealth'));
        break;
      }
      case 'ZL01': focus(); curseFromLocation(state,'shuffle');break;
      case 'MAL1': {
        const targets=foes.filter(foe=>foe.hp!==null&&foe.hp<=9);
        if (targets.length) focus();
        targets.forEach(foe=>grant(foe,'ward'));
        break;
      }
      case 'CRL2':
        if (foes.length) {focus();grant(foes[0],'block');grant(foes.at(-1),'strength');}
        break;
    }
  }
  function attackValue(state, foe) {
    const base = enemies[foe.kind].power;
    if (foe.kind !== 'CR02+') return base;
    const colors = matches(state,'CR01');
    return base + (colors.length ? Math.min(...colors.map(actor=>actor.hp)) : 0);
  }
  return {
    makeEnemy, onDeath, onDamage, afterDealingDamage, onHeroBleed, onMove, tactical,
    locationTactical, attackValue, attackToken:enemyAttackToken,
    damageImmune:(state,target)=>applies(state,'BGL1')&&target.kind&&hasSlot(target,locationRank(state)),
    movementBlocked:state=>applies(state,'MAL2')
  };
}
