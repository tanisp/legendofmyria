# Legend of Myria 2027 Playable Beta

Double-click **Play Legend of Myria.command** on Mac, or run `node server.mjs` with Node 22 or newer from this folder and open [the local beta](http://localhost:8787/). Keep the server running while playing. The game saves one 2027 adventure in the current browser. The earlier prototype used a separate save.

Game releases count up from **Beta v1**. Add each release at the top of `public/patch-notes.js` with the next whole number and one or more `tags` from `patchTags`. Run history uses the historical build aliases in that file to display the matching patch number.

## GitHub checkout

For a complete offline copy, download **Legend-of-Myria-Local.zip** from the [latest game release](https://github.com/tanisp/legendofmyria/releases/latest). Extract it, then use the included launcher or run `node server.mjs` with Node.js 22 or newer. Use [http://localhost:8787/](http://localhost:8787/) to play. The ZIP includes the art and rulebook, and the source archive on GitHub is the checkout described below.

Run `node --test` from `lom-video-game/` to verify the game engine and online room service. The checkout includes the browser code, generated game data, web artwork, and rulebook. For a fully illustrated local game or web package, point the server or packager at the original Legend of Myria asset workspace.

```sh
MYRIA_ASSET_ROOT="/path/to/Legend of Myria" node server.mjs
MYRIA_ASSET_ROOT="/path/to/Legend of Myria" node tools/package-web.mjs /tmp/myria-web-staging --public
```

The asset workspace contains `TTS Assets/`, `Basic Components/`, `Heroes/`, and `Codex/lom-studio/Assets/`. The catalog generation tools use the original workspace layout and Studio export. The generated files and a [snapshot of the 2027 rulebook](content/Rulebook%202027.md) are included. You can also [play the hosted beta](https://tanisperez.com/lom/game/).

## Playing

Choose one to six players on this device. Each player chooses a hero and difficulty modifiers. At one or two players, choose a second Heroic Energy for each hero. In Rewards, use the party buttons to switch heroes and drag a top and bottom pair to the center for each hero. Click either card to inspect it. Claim the party’s Rewards and resolve each hero’s Virtues. After opening Rewards, drag heroes into their starting slots and confirm to open the Map. Click a highlighted hex to reveal the reachable paths, then click a revealed destination to confirm travel.

On the Battlefield, click a hero’s board piece or party button to switch to their hand, Energy, and in-play cards. Heroes can act in any order during the shared Hero Turn. Click cards to inspect them, or drag them onto the Battlefield or a valid target to play them. Use End Party Turn when everyone is finished. Enter is the default Proceed key and can be changed in Settings. An unfinished choice can be resumed from a save.

This build uses the 160-card Main Deck, 64 Core tiers, four starter ability designs, 18 Relics, eight heroes, 13 mashes, and 13 Locations from the tabletop content. The Zenith uses the 99-HP Heart and the current Corrupted Heroes.

## Stats & History

For playtest handoffs and lessons from previous runs, see the [playtest log](PLAYTEST-LOG.md).

Open Stats & History from the main menu or open the recap after a run. Select a run to inspect its draft, fights, Virtues, and decks. Filter by mode, party size, hero, difficulty, game version, or Debug usage. Export one run or the filtered sample as JSON for playtesting. Offline results stay in the browser and online results appear for participants in those runs. Older summaries remain available with the fields they originally recorded.

Select **Replay run** in a run recap to step backward or forward through its recorded decisions. **Open replay file** loads a single-run JSON export into the same viewer. Runs from before decision recording show a recap timeline. A game in progress when recording was introduced can only record actions from that point on.

Abandoned runs are excluded by default. Set the Abandoned runs filter to Include to count them as non-wins for run win rates. Use the Standard sample and a consistent version, difficulty, and party size when comparing results. Card and Relic win rates group runs in which the item was owned or used. They measure association with those runs. Unclaimed cards count as passed once the draft or Add reveal is finished.

## Web staging

The local server also serves the landing page at `/lom/` and the game at `/lom/game/`. The root and mounted game URLs share the same browser save on a given origin. For an Apache staging build, run `node tools/package-web.mjs /tmp/myria-web-staging` with a new output directory. The generated `lom/` directory contains the landing page, game, rendered rulebook, and public assets. Stage those two routes alongside the existing Studio route. Deploying the game does not require copying the Studio checkout, its accounts, or its artwork library.

The static package supports local play. Build with `--public` for the website to disable local Undo and Debug. Enable the room service to expose Online Co-op.

## Refreshing the downloadable release

Run this after updating the game artwork, rules, or code. The packager reads the current asset files from the original workspace and includes the current rulebook. For new or relocated exports, regenerate the catalog first. Replace the tracked `public/art/` images too when changing a board, combat half-hex, or backdrop the game uses from that directory.

```sh
MYRIA_ASSET_ROOT="/path/to/Legend of Myria" node tools/package-download.mjs
```

The maintainer command uses `zip` and `unzip`. Add `--optimize` with the `sharp` Node package installed to make a smaller WebP archive. A local Sharp installation can instead be supplied with `MYRIA_SHARP_MODULE=/absolute/path/to/sharp`. The player only needs Node.js and a browser.

After pushing the matching Git tag, such as `video-game-v342`, run the same command with `--publish` and an authenticated GitHub CLI. It creates the release if needed and attaches the ZIP and SHA-256 checksum. Running it again on the same version refreshes both attachments. Each new beta tag can have its own download.

## Tabletop source and effects

The [2027 catalog](content/2027-catalog.json) maps the December 2 ability and Energy exports to the game’s existing face numbers. Enemy and Location faces come from the November 28 export and its later replacements. The revised faces, trays, and half-hexes from `TTS Assets/2027/Beta v448 Assets` are bundled with the game. The pinned `TTS Assets/2027/TS_Save_422.json` supplies deck order and other mash metadata. The Relic deck has two copies of all 18 cards. The Heart mash’s summon supply has four Corrupted Hero variants and two Corruptors. The combat half-hexes in `public/art/hexes/` supply the region bonuses shown in Map and Rewards.

Ability programs in `public/effects-2027.js` were authored from Studio notation and checked against sampled current printed ability faces. The older Studio snapshot supplies structured text, costs, and subtypes where the TTS save lacks them. Current faces supply the printed artwork and the updated enemy, Relic, and Location effects. The command runtime supports targeting, token and hit resolution, prompts, enhancements, sustains, losses, upgrades, summoning and flips. Complex card combinations still need individual tabletop comparison, and a full campaign win at printed HP has yet to be verified without fixtures.

Run `node tools/import-2027.mjs` to regenerate the catalog and `node tools/build-2027.mjs` to regenerate the browser data. Both commands accept `--check` to verify the generated files. The local server serves the original files from the catalog on loopback.

## Code and checks

- `public/data-2027.js` is generated card and encounter data. `public/content.js` assembles the browser definitions and map.
- `public/effects-2027.js` defines card programs. `public/effect-runtime.js` executes ordered effects and stores prompts for save and resume. `public/enemy-rules.js` defines enemy and Location behavior.
- `public/engine.js` owns validated commands, RNG, decks, combat and campaign transitions. `dispatch(state, command)` returns a new serializable state.
- Run `node --test` from this folder. Tests exercise each ability program through its play entry point, all 18 Relics, all 13 mashes, the Twins and Planning Tent, the Heart flip, Corrupted Hero summons, campaign transitions, and combat-choice resume.


## Backfill run stats from saved replays

Use **Export Run JSON** on each Run Recap to include its replay. **Export Filtered JSON** is useful for the run list. It may omit replays, so include the individual exports for any runs you want to audit. The tool accepts multiple files and prefers the copy with a replay when it sees the same run and account seat twice.

```sh
node tools/backfill-run-stats.mjs first-run.json second-run.json
node tools/backfill-run-stats.mjs --output corrected-runs.json first-run.json second-run.json
```

For an administrator with access to the history server, pass `--offline-history /path/to/offline-history` to audit that directory and its replay files in one step. This mode only reports counts and run IDs.

The first command reports what can be recovered. The second writes a new Stats export and refuses to overwrite a file. Neither changes saved runs or hosted data. In the report, each metric has a recovered count and a completion status. A metric can be complete with zero recovered events.

- **RED draws** reuse the verified opening-hand reconstruction for Beta v472–v511. The tool can recover part of a run when only some opening hands are confirmed.
- **Blind and Stealth check draws** use the printed Hit, Miss, or Crit from the replay and cross-check the number of flips against the earlier per-hero counters. This rule needs a complete offline recording and skips ambiguous combats.
- **Unused healing by card** and **unused ready Energy by card** need source or cleanup evidence that the older snapshots do not reliably capture. Their existing totals remain available where the game recorded them. Replays recorded starting with Beta v519 can recover these two per-card stats for a fully recorded combat from its structured events.

Beta v519 records structured events by decision. The visual replay still shows undone decisions, while the backfill uses only the surviving branch. Offline recap exports retain the event journal. The online server retains its own journal and omits it from account replay exports to protect other seats' card and resource information.

To add a metric, add a rule to `tools/replay-stats-backfill.mjs` and test it against both a recoverable replay and one with missing or ambiguous evidence. Preserve metrics that the game already recorded and make the rule safe to run on its own output.

## Online co-op

Open **Start Adventure** on the main menu. Choose **Offline** and select how many heroes will share the device, or choose **Online** to sign in and open the hero selection lobby. Guests can open the reusable invite link or enter the room code under **Join Adventure**. A guest seat can be resumed in the same browser. The lobby grows up to six players and the host can start solo. Everyone confirms their hero with **Ready**, then the host chooses **Begin Adventure**. Use **Continue Offline** for the account’s save in this browser and **Continue Online** for online runs or lobbies. The host can close the lobby before a run starts. Reopening it clears the previous seats. Each player signs in and chooses their own hero. A two-player room also uses a second Heroic Energy for each hero. The host starts the adventure and advances the party between phases. During combat, the hero tabs show Ready status. The party turn ends when every living hero is ready, and any resulting choice goes to the affected player.

For a local room server, set `MYRIA_DATA_DIR` to a private directory and run `node server.mjs`. Keep that directory outside the public files and back it up to retain rooms and accounts. The public route uses a short-lived CGI process and HTTPS polling every two seconds while the game tab is visible. The room service uses the same engine as local play and controls the seats, commands, and save. The production landing page signs into both online play and Studio for existing Studio users. New player accounts can use online play. Host access covers lobby and phase controls. Signed-in developers have Undo and Debug controls in offline and online runs. The online room service checks developer permissions for each command.

Press X to cycle through read-only teammate views during an online run. Press Escape to return to the hero you control. Run `node --test` to exercise the room service through opening Rewards, formation, travel, combat, reconnect, and seat permissions.


## LOM Server

Extract the LOM Server ZIP and use its launcher. This hosts a same-version game website for up to six players and opens a local dashboard. See [server setup and updates](lom-server/README.txt). The packaged mode uses the local file-backed room service. Production and managed PostgreSQL deployments use their existing launch paths.

To build the ZIP from an asset workspace, use `node tools/package-download.mjs dist --server`. If an original export has moved and exists on the live site, `--public-asset-fallback` fills that missing route from the currently published art. `--optimize` uses installed Sharp to compress artwork.
