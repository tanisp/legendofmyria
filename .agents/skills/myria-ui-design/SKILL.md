---
name: myria-ui-design
description: Design or revise Legend of Myria's player-facing browser UI, including mobile combat, card displays, title and menu screens, run recaps, and combat feedback. Use when changing what players see or interact with; use myria-verify-change alone for non-UI rule regressions.
---

# Design and polish Myria UI

Read the [project overview](../../../lom-video-game/docs/project-overview.md) and the relevant section of [Myria UI conventions](references/myria-ui-conventions.md). This skill works without the personal Game UI Design skill installed. For aggregate stats or recaps, also use [Myria stats and recaps](references/stats-and-recaps.md). For a new screen, substantial redesign, or explicit second opinion, read [optional critique guidance](references/critique.md).

1. Recreate the actual screen and state before editing. Use the latest correction as the acceptance criterion, not the earlier interpretation. Identify what must stay the same: existing text, order, desktop layout, data, or game rules. For a small correction, do not redesign the surface. For an open-ended redesign, use an accepted Myria screen as a visual reference and clarify only the choice that would materially affect the result.
2. Make the requested information or action easy to find where players already look. In combat preserve the board, selection and targeting; in menus preserve established labels and controls; in recaps group related values without merging their meanings. Use the game's existing styles, tokens, and components before creating another panel or pattern.
3. For layout and hierarchy, compare before/after in the same fixture: build, scene, viewport, input mode, and zoom. At least cover the reported mobile state and desktop if the code is shared. Exercise scrolling and the supported zoom states only when relevant. Measure bounds for geometry bugs and observe actual playback order for timing bugs. Use [myria-verify-change](../myria-verify-change/SKILL.md) when a UI patch also touches gameplay, persisted data, or multiplayer.
4. Iterate until the concrete checks pass or identify the remaining blocker. Report the change in player terms, what behavior was preserved, and what you checked. Label real device, browser emulation and live verification separately.
