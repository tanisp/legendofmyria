import { cards, encounters, heroes, relics } from './content.js';

export function parseSeed(value) {
  const seed = String(value ?? '').trim();
  if (!seed) return undefined;
  if (!/^\d{1,10}$/.test(seed) || Number(seed)>0xffffffff) {
    throw Error('Enter a whole-number seed from 0 to 4294967295.');
  }
  return Number(seed);
}

export function summarizeRun(run, mode, outcome=run.phase, seat=null) {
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
      name:heroes[hero.id].name, hp:hero.hp, modifiers:hero.modifiers,
      ...(seat===null||seat===index?{
        abilities:hero.deck.map(card=>cards[card.id].name),
        energy:hero.energy.map(id=>relics[id]?.name??'Basic Energy'),
        heroic:hero.heroic.map(source=>heroes[source.id].energyName+(source.upgraded?'+':''))
      }:{})
    })),
    rewards:run.log.filter(line=>/ claimed .+ and | resolved /.test(line)).reverse()
  };
}
