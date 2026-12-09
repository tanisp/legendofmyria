# Legend of Myria playtest log

The first milestone is a full Zenith victory through normal play. The ongoing goal is to win more often across random seeds and hero lineups by learning from every run.

## How to use this log

1. Before starting, read the previous entries. Unless the user says otherwise, draw three distinct heroes at random without rerolling for a preferred lineup. Pick a question to test or a strategy to try, and make your own decisions during the run.
2. Afterward, append your own entry, even after a defeat or interrupted run. Record the beta version, tester or model if known, seed, difficulty, heroes, route, result, and any constraints. Include campfire timing and pre/post HP if you used it.
3. Record what you tried, why you chose it, what actually happened, and one change you would test next. Label possible explanations as hypotheses. Export the recap when available and record the seed and version so the run can be found again.

Review both scales after each run. At the turn level, use Replay to check a pivotal decision such as rank, targeting, play order, Energy spend, or when to press Ready. Note the alternatives that were actually legal with the hand and Energy available. At the campaign level, review route, draft and Virtue choices, deck shape, and campfire timing. For each scale, record what worked, what went wrong, and a concrete adjustment to try. After wins, carry forward the decisions that helped and test whether they hold up with a different seed and party. After losses, test an adjustment. Compare wins and completed runs under comparable versions, difficulties, and test conditions, and include the sample size when reporting a win rate.

If the user leaves campfire timing open, decide when to use it during play. Runs that deliberately delayed it are historical experiments.

The party loses as soon as every hero is exhausted at the same time. Use the fight record’s ending HP to verify who exhausted. A hero shown at 5 HP after Rewards may have recovered from 0 HP or finished the fight at 5 HP.

## Earlier runs

### Beta 1.85 · Seed 3110340230 · Reaver / Crow / Lightbringer

Normal, three heroes, no Debug or Undo. Won The Twins with Makeshift Barricade in 9 rounds, Hobgoblin with Reinforcements in 8, and Mazarak with Neverending Hallway in 14. Lost at the Zenith in round 4. The campfire after The Twins restored 5/5/6 HP to full.

- **Observed:** Rank swaps and cross-hero healing let Crow recover from 1 to 10 HP against Mazarak while two allies were exhausted. At the Zenith, Corruptors caused all three knockouts. The Cursed Pillar survived at 4/12 HP and Curses crowded the party's hands.
- **Next experiment:** Compare focusing the Corruptors early with destroying the Pillar early. Record how many attacks each Corruptor makes and how many Curses enter each hero's discard or deck, using the current beta rules.

### Beta 1.85 · Seed 3110340230 · Adept / Shifter / Tidecaller

Normal, three heroes, no Debug or Undo. Won the same Twins encounter in 4 rounds, taking 15 damage compared with 45 for the other party. Then won Infused Ursine with Frosthold and Fallen Star with Vilkatrax. Lost at the Zenith in round 3. The campfire after Infused Ursine restored 5/5/4 HP to full. All three entered the Zenith at 5 HP.

- **Observed:** Adept carried the last rounds of Fallen Star with both allies exhausted. At the Zenith, the two surviving Corruptors accounted for 16 of 22 damage and all three knockouts. The runs used different routes after The Twins.
- **Next experiment:** Track the hand, Energy, and legal routes to each Corruptor before committing the opening attacks. The outcome of the shared first encounter supports trying this lineup again, but the teams also drafted and played differently.

## Beta 1.86 · Delayed campfire experiment

Both runs used the hosted Beta 1.86 build, Normal difficulty, three heroes in local co-op, a fresh random seed, and the dedicated Playtester account. I used no Debug or Undo. The test called for saving the once-per-run campfire until the map stop immediately before the Zenith. Both parties fell at the third encounter with the campfire unused, so the timing and effect of that heal remain untested.

### Seed 340928332 · Reaver, Crow, Tidecaller

Defeat after 6m 49s. All HP figures in this entry follow party order.

| Encounter and Location | Result | Rounds | Damage dealt / taken |
| --- | --- | ---: | ---: |
| Hobgoblin · Planning Tent | Won | 7 | 40 / 31 |
| The Twins · Makeshift Barricade | Won | 6 | 44 / 23 |
| Androminus the Warlord · Reinforcements | Lost | 2 | 5 / 16 |

**What worked.** Opening draft gave Reaver Arcane Wave and Unyielding Iron, Crow Study of Affliction and Follow Up, and Tidecaller Divine Restoration and Trail Rations. After the Planning Tent fell in round 2, the remaining grunts kept stacking Tough. Regular Strikes barely moved their HP. Arcane Wave helped clear the grunts, and a rank swap let Reaver land a 5-HP Chop III on Hobgoblin while exhausted. Crow survived at 7 HP. Against the Twins, Tidecaller destroyed the Barricade with Shark Bite and recovered from 1 to 5 HP with Trail Rations and Divine Restoration. The party took down the Even Angrier Twin first and closed out against the remaining Twin.

**Where I lost the run.** I took the familiar Hobgoblin opener over Baleful Spirit. That choice committed me to a fight where small attacks lost value once the grunts accumulated Tough. I also spent some actions on those grunts after seeing that mitigation. We arrived at Androminus at 5/2/3 HP. I prioritized the 3-HP Reinforcements Location, but entered without a reliably playable 3 damage at Long range in round 1. In round 2, Whirlpool helped leave it at 1 HP, with four grunts and Androminus attacking. My last swap left projected damage at or above the HP of every active hero even at the low end of the Back range. All three went down in that enemy phase.

**Next-run adjustment.** Draft and confirm at least two usable Long-range attacks before entering a fight with a spawner. Check the actual valid targets and available Energy before making the first play. Against the Planning Tent, try removing it in round 1, then use bigger hits against the Hobgoblin or damage that can still get through the grunts' Tough. Before pressing the last Ready, compare the post-swap forecasts to current HP for all living heroes. At 5/2/3 HP, one survivor in the safest slot is more valuable than spreading attacks evenly.

**Hypothesis to test.** A fast Planning Tent kill could reduce enough attrition to make this route viable with a campfire held for Zenith. The alternative Baleful Spirit route can also threaten a low-HP party, especially in Middle. I would compare the specific Locations and opening long-range options before choosing the branch.


### Seed 2346834229 · Adept, Shifter, Tidecaller

Defeat after 11m 50s. All HP figures in this entry follow party order unless a rank is named.

| Encounter and Location | Result | Rounds | Damage dealt / taken |
| --- | --- | ---: | ---: |
| The Disrupter · Essence Collector | Won | 10 | 45 / 43 |
| Baleful Spirit · Ghostly Tendrils | Won | 5 | 31 / 13 |
| Cessario Spirit Warden · Thick Mist | Lost | 10 | 73 / 32 |

**What worked.** I opened with Empty Body and Nerves of Steel for Adept, Sweeping Strike and Reap for Shifter, and Light Ripple and Ocean's Fury for Tidecaller. The Essence Collector came down by round 3. Cross-healing and swaps kept the party going through Curse-heavy hands. At Baleful Spirit, Shifter's Sweeping Strike helped break the opening Middle pressure, and later swaps moved both living heroes out of a rank projected to take 9 damage. Shifter ended at 4 HP and Tidecaller at 3 HP. Since the Spirit lost health while spawning and the team could clear the Mist Walkers, I shifted attacks to the enemies. Ghostly Tendrils remained at full HP even though Ocean's Fury listed it as a valid target. I did not establish the cause.

**Where I lost the run.** Cessario was the only revealed third fight on the branch I chose. I entered at 5/4/3 HP with a sustained-damage deck. The opening forecast put 10 damage on Middle. I swapped Shifter into it, relying on a single Stealth and Tough to save him. It was a poor survival bet because even one landing hit could exhaust him. The Spirits progressively transformed into Unleashed Spirits with no HP displayed and continued attacking. After the Eternal transformation, Cessario went from 51 HP in round 6 to 80 HP in round 10 despite taking damage between those readings. Its preview showed a 10-HP heal and three Curses for all heroes. I spent several rounds keeping Adept alive through swaps, Block and adjacent healing while our damage stayed below the boss's recovery. Some attacks hit Spirits or lacked the range to hit Cessario, so the recap's 73 damage covers the encounter board as a whole. In the final phase, Adept was at 2 HP and no rank had a forecast below 2.

**Next-run adjustment.** Enter Cessario with a Middle-rank mitigation plan and concentrated boss damage. Check that the opening plan survives a hit before committing the swap. Move a protected high-HP hero there or stack enough mitigation if the draft allows it. Save Strength and high-damage cards for the same turn, plan who can attack the boss at Medium from each rank, and draft a finisher that benefits from applied negative tokens if available. Use tooltips to distinguish Block from Tough. In this run, Block halved a single 5-value hit to 2. Some attacks also used a range forecast after Blind or Stealth. At low HP, account for each hit and do not plan around its best case.

**Hypotheses to test.** Concentrated burst before or immediately after Cessario's transformation may work better than continually chipping away at it. I would inspect which actions trigger its heal and whether early damage to Caged Spirits changes its timing or reduces incoming attacks. The run does not show whether bursting Cessario sooner prevents transformation or whether Unleashed Spirits can be meaningfully disabled. A focused replay should track those interactions before attributing the outcome to balance.

## Beta 1.86 · Seed 162592405 · Tidecaller / Lightbringer / Adept

Hosted Normal three-hero local co-op on the Playtester account. The game picked three distinct heroes through Random Hero, one selection per seat. No Debug, Undo, or save edits. Defeat in **7m 16s**. HP figures are in party order.

| Encounter and Location | Result | Rounds | Damage dealt / taken |
| --- | --- | ---: | ---: |
| Moving Glacier · Frosthold | Won | 6 | 57 / 18 |
| Infused Ursine · Cosmic Stalactite | Won | 5 | 49 / 27 |
| Cessario Spirit Warden · Ghostly Tendrils | Won | 6 | 113 / 26 |
| The Heart of Corruption · Cursed Pillar | Lost | 3 | 42 / 28 |

**Opening and route.** I chose Moving Glacier over Dark Phantasm to avoid multiple Stealth targets and repeated Curses. Upgraded Shark Bite and Ray of Light, took Rain of Arrows for Middle, and put Soul Fist and another Sustain in Adept’s deck. Lightbringer exhausted during Glacier but contributed another attack just before Adept’s 5-damage Soul Fist ended the fight. For fight two I chose Ursine over Baleful Spirit with Essence Collector to avoid the Curse on every enemy death or flip. Ursine still hit all three heroes repeatedly and exhausted Lightbringer. The combat record shows **5/0/5 HP** at that win, with **5/5/5** on the map after recovery. The party never reached simultaneous exhaustion in either win.

**Campfire and Cessario.** Cessario was the only reachable third fight. I used the campfire on the map before entering, from **5/5/5 to 10/10/10 HP**. I swapped Tidecaller to Back so its Back-only attacks would be legal. Lightbringer and Tidecaller exhausted early, but one Caged Spirit died before it could flip and Adept stayed at 10 HP. Adept built Focus and Mana with cheap Sustains, hit the Eternal Warden for 13 with Soul Fist in round 5, and finished it in round 6. This run supports trying concentrated damage to outrun the Warden’s repeat healing. It does not isolate the effect of killing one Spirit.

**Zenith.** I entered on **5/5/10 HP**. The opening turn hit the Cursed Pillar for 8 and the Heart for 13 by round 2, leaving the Pillar alive and two 40-HP Corruptors on the board. I switched to focus-fire on the front Corruptor. Lightbringer landed an 8-damage Heavy Bolt and Tidecaller applied Weak, but the Corruptor still had 19 HP before the final Ready. The other stayed at 40. Lightbringer swapped into Front in round 2, which put Adept in Middle before Adept exhausted. Both Corruptors accounted for 13 damage and two knockouts. The Heart finished Lightbringer for the final knockout in round 3.

**Next experiment.** Before sending the final Ready in Zenith round 2, compare whole-party damage forecasts for each reachable rank assignment. Hold Move and defensive Energy for that decision when the party would otherwise lose its best attacker. If the opening hand can finish the Pillar, close out all 12 HP that turn. If it cannot, compare spending those actions on the Pillar with using them to establish damage, draw, or mitigation before the Corruptors appear. This run showed that a partially damaged Pillar and 21 damage to one Corruptor were insufficient.

## Beta v579 staging · Multiplayer transport · 2026-12-08

The direct policy submitted ordinary commands through the real HTTP interface with PostgreSQL behind it. Seed 42 checked one, two, three and six seats through defeat and exercised private choices, committed replays and reconnects. Seed 4192741714 encountered The Disrupter. Its six-hero party cleared that fight and Baleful Spirit, then lost to Mazarak. It submitted 458 acknowledged actions and stored 451 replay frames. The runner dropped connections and rebuilt the service twice, then verified the same room state and retried its last acknowledged command after each recovery. The test favored reproducible campaign coverage over comparing combat strategies. Next, reuse a policy that reaches Zenith and move the six-seat run into a continuous multi-room hosted workload.
