# Legend of Myria playtests

Before starting a playtest, read [the playtest log](PLAYTEST-LOG.md). Include that instruction when delegating a run. After the run, have the playtester append their own observations and next experiment to the log, including a run that ends early.

For each attempt, try a strategy that builds on prior results. Use the replay or run recap to pick a pivotal turn and a campaign-level decision. Record one decision that worked, one that failed, the alternatives available at the time, and what to try next at each scale. The first Zenith win through normal play is the first milestone. Record it with its version, seed, party, model if known, and replay. Keep playtesting after wins to improve the win rate. Check whether successful strategies hold up across random seeds and hero lineups, and use losses to choose the next adjustment.

Follow the user's conditions for the current run. Unless the user says otherwise, randomly select three distinct heroes without rerolling for a preferred lineup and use a fresh random seed. Leave route, draft, and campfire decisions to the playtester unless the user specifies those choices. Play through normal game controls with Debug and Undo disabled for attempts to beat the game.

## Working on the video game

Start with the [project overview](docs/project-overview.md). Use this checkout's engine, content and tests as the baseline. Live builds, local saves and the external art workspace have their own state.

For stats, charts, comparisons, and run recaps, use the shared [Present Data skill](../.agents/skills/present-data/SKILL.md) with the [Myria stats and recap guidance](../.agents/skills/myria-ui-design/references/stats-and-recaps.md).

For player-facing layout, presentation, and interaction changes, read the [Myria UI design skill](../.agents/skills/myria-ui-design/SKILL.md). For mixed changes, use it alongside gameplay verification.

Use the repository skills for [gameplay and UI verification](../.agents/skills/myria-verify-change/SKILL.md), [tabletop content imports](../.agents/skills/myria-import-content/SKILL.md), and [video game releases](../.agents/skills/myria-release/SKILL.md) when the task calls for them. See [replay stats backfill](README.md#backfill-run-stats-from-saved-replays) for historical stats work.

Use disposable saves and rooms for technical verification. Preserve active adventures, completed recaps and private assets. Release only through authorized destinations and report the verified Beta number for each destination.
