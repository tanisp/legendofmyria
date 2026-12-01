import { cards, encounters, heroes, relics } from './content.js?v=1.60';
import { replayForSeat } from './run-replay.js?v=1.87';

export function parseSeed(value) {
  const seed = String(value ?? '').trim();
  if (!seed) return undefined;
  if (!/^\d{1,10}$/.test(seed) || Number(seed)>0xffffffff) {
    throw Error('Enter a whole-number seed from 0 to 4294967295.');
  }
  return Number(seed);
}

export function summarizeRun(run, mode, outcome=run.phase, seat=null, {includeReplay=true}={}) {
  const route = new Map(run.route.flat().map(node=>[node.id,node.encounter]));
  const finishedAt = run.finishedAt ?? Date.now();
  return {
    id: `${run.seed}:${run.startedAt ?? finishedAt}`,
    seed:run.seed, mode, outcome, finishedAt,
    durationMs:mode==='offline'?run.elapsedMs:run.startedAt?finishedAt-run.startedAt:null,
    turns:run.stats?.turns,
    campfire:run.campfire,
    route:run.history.map(id=>encounters[route.get(id)]?.name).filter(Boolean),
    lastEncounter:encounters[run.node?.encounter]?.name,
    party:run.party.map((hero,index)=>({
      id:hero.id, name:heroes[hero.id].name, hp:hero.hp, modifiers:hero.modifiers,
      ...(seat===null||seat===index?{
        abilities:hero.deck.map(card=>cards[card.id].name),
        energy:hero.energy.map(id=>relics[id]?.name??'Basic Energy'),
        heroic:hero.heroic.map(source=>heroes[source.id].energyName+(source.upgraded?'+':'')),
        deckIds:hero.deck.map(card=>card.id), energyIds:[...hero.energy], heroicIds:hero.heroic.map(source=>({...source}))
      }:{})
    })),
    ...(run.stats?.detail?{detail:historyDetail(run,seat)}:{}),
    ...(run.replay?{replayAvailable:true,...(includeReplay?{replay:replayForSeat(run.replay,seat)}:{})}:{}),
    rewards:run.log.filter(line=>/ claimed .+ and | resolved /.test(line)).reverse()
  };
}

export function historyDetail(run,seat) {
  const detail=structuredClone(run.stats.detail);
  if (seat!==null) {
    const hideDeck=(deck,index)=>{
      if (index===seat||!deck.cards) return;
      deck.cardCount=deck.cards.length;
      deck.energyCount=deck.energy.length;
      delete deck.cards;
      delete deck.energy;
      delete deck.heroic;
    };
    detail.decks.forEach(hideDeck);
    for (const fight of detail.fights) fight.party.forEach(hideDeck);
  }
  const last=detail.fights.at(-1);
  if (last?.result==='ongoing'&&run.combat) {
    last.rounds=run.combat.round;
    last.durationMs=last.startMs===null||run.elapsedMs===undefined?null:Math.max(0,run.elapsedMs-last.startMs);
    last.party.forEach((hero,index)=>{hero.endHp=run.party[index].hp;});
  }
  return detail;
}
