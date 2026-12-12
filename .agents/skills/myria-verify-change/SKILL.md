---
name: myria-verify-change
description: Verify a Legend of Myria browser game behavior change with a disposable combat, UI, save, or multiplayer fixture. Use for timing, targeting, resource flow, recap, and mobile or desktop regressions.
---

# Verify a Myria change

Start with the [project overview](../../../lom-video-game/docs/project-overview.md). Use a new browser profile or a local fixture save, and give multiplayer tests a disposable room and data directory. Keep verification separate from [campaign playtesting](../../../lom-video-game/AGENTS.md).

- For combat rules, use `test/engine.test.js` and its encounter fixtures. Exercise the actual command path through `dispatch`. Check affected targets, effects, stats and the next phase. For a choice or queue fix, cover the sequence through resolution and reload or reconnect when the reported problem depends on it.
- For visual timing, replay the affected sequence in the rendered game at the relevant viewport and zoom. Record observable order or delays when timing matters. Lethal combat can render a separate defeat copy of the enemy. Check the displayed copy and the moment cards, tokens or HP change. For overlapping or clipped elements, inspect the bounding boxes and the parent that clips them.
- For saves and reports, use a synthetic checkpoint or recap in a clean browser context. Check both the saved data and the rendered result after reload. When simulating a storage failure, check what persists and which warning appears. Use the [backfill workflow](../../../lom-video-game/README.md#backfill-run-stats-from-saved-replays) when reconstructing historical stats from evidence.
- For multiplayer, use separate client sessions and verify the confirmed state for both seats. Check online authorization and reconnect behavior if touched. Use the [staging instructions](../../../lom-video-game/docs/multiplayer-staging.md) for PostgreSQL or the [release guide](../../../lom-video-game/docs/direct-host-release.md) for host-package upgrades.

For visible changes, use the [browser QA checklist](references/browser-ui-checks.md) for controlled screenshots and input checks.

Use the focused tests under `test/` and `npm test` when the change spans paths. Report whether verification used a browser viewport emulation, real device, file backend, PostgreSQL or actual package. Call out missing artwork when the fixture uses placeholders.
