// The deal has already popped its two rows from the end of main. Count slots
// before deduplicating faces. Never transmit draw order to a multiplayer client.
export function rewardArtWindow(run) {
  const dealt=run.reward.rows.flat().length;
  const count=Math.max(0,24-dealt);
  return {
    cards:run.main.slice(Math.max(0,run.main.length-count)).map(entry=>entry.id).sort(),
    relics:run.relicDeck.slice(-12).sort()
  };
}

export function attackFamilies(run,cards) {
  const families=new Set();
  for (const [seat,hero] of run.party.entries()) {
    for (const entry of [...(run.combat.heroes[seat]?.hand??[]),...(hero.deck??[])]) {
      const family=cards[entry.id]?.family;
      if (family) families.add(family);
    }
  }
  return families;
}
