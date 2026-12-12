# Legend of Myria video game

The GitHub repository also contains tabletop scripts and saves. Work in `lom-video-game/` for the browser game. LOM Studio, original tabletop exports, and personal mod packs come from separate workspaces.

## Start locally

Install Node.js 22 or newer. Use Node 24 when matching the multiplayer CI workflow. From `lom-video-game/`:

```sh
npm ci
MYRIA_BIND=127.0.0.1 MYRIA_DATA_DIR="$(mktemp -d)" npm start
```

Open [localhost:8787](http://localhost:8787/) or the mounted game at [localhost:8787/lom/game/](http://localhost:8787/lom/game/). For a disposable UI fixture, use a fresh browser profile and a spare port, for example `npm start -- 8788` with the same environment variables. Omit `DATABASE_URL` for local file-backed rooms. The browser stores offline Continue and history by origin. Keep fixture room storage separate from browser saves and any production data.

Run `npm test` for the local suite. Use `node --test test/engine.test.js` or the corresponding tests under [test/](../test/) for focused checks. Some transport cases require `MYRIA_TEST_DATABASE_URL` pointing to a disposable PostgreSQL instance. Package upgrade cases need actual release ZIP contents. See [multiplayer staging](multiplayer-staging.md) and [the release guide](direct-host-release.md).

## Code map

| Area | Entry points |
| --- | --- |
| Game and assets | [server.mjs](../server.mjs), [assets.mjs](../assets.mjs), [site/](../site/), [public/](../public/) |
| Commands and rules | [engine.js](../public/engine.js), [effect-runtime.js](../public/effect-runtime.js), [effects-2027.js](../public/effects-2027.js), [enemy-rules.js](../public/enemy-rules.js) |
| UI and motion | [app.js](../public/app.js), [style.css](../public/style.css), [combat-motion.js](../public/combat-motion.js) |
| Catalog and rulebook | [content/](../content/), [data-2027.js](../public/data-2027.js), [content.js](../public/content.js), [rulebook.mjs](../rulebook.mjs) |
| Recaps and replay | [run-stats.js](../public/run-stats.js), [run-history.js](../public/run-history.js), [stats-view.js](../public/stats-view.js), [run-replay.js](../public/run-replay.js), [history-storage.js](../public/history-storage.js) |
| Multiplayer | [online.mjs](../online.mjs), [online-postgres.mjs](../online-postgres.mjs), [direct-server/](../direct-server/), [migrations/](../migrations/) |

## What travels with the checkout

- The tracked rules, generated catalog, artwork under `public/`, and [rulebook snapshot](../content/Rulebook%202027.md) support development and engine tests. Some catalog-backed `/assets/` images require the original workspace. Use the downloadable local build for a fully illustrated offline reference.
- Set `MYRIA_ASSET_ROOT` for the server and packaging tools when you have the original asset tree. It includes the tabletop exports, Basic Components, Heroes and Studio assets. Catalog regeneration also needs the pinned tabletop inputs and sibling Studio snapshot described in the [content import skill](../../.agents/skills/myria-import-content/SKILL.md). The generators use their own relative input paths.
- Local mods use the [mod format](../mods/README.md). Personal mod art, site-only music, complete export packs, and live data stay in their owning workspaces. The original rulebook can be edited in its workspace and synchronized with the tracked snapshot when the task includes a rule change.

## Source and live builds

The newest entry in [patch-notes.js](../public/patch-notes.js) is the checkout's Beta build. Tags use `video-game-vN`. The [hosted game](https://tanisperez.com/lom/game/) and the player-hosted LOM Server each have their own installed build. Check the served client and host versions independently. [Direct host release guide](direct-host-release.md)

GitHub contains code and tests. Publishing the website requires access to its approved hosting workspace. Applying a player-hosted update and checking its saved rooms require access to that host. Release and recovery access, private assets and managed services belong to their respective environments.

## Start a new Codex session

Open the repository and point the task at `lom-video-game/` and its [AGENTS.md](../AGENTS.md). Describe the behavior to change, whether the task includes publication, and any asset pack or platform involved. Include the [project skills](../../.agents/skills/) if using a sparse checkout. [Codex project skill discovery](https://developers.openai.com/blog/skills-agents-sdk)

For gameplay experiments, start with the [playtest log](../PLAYTEST-LOG.md). For saved data repair, use the [replay stats backfill workflow](../README.md#backfill-run-stats-from-saved-replays).
