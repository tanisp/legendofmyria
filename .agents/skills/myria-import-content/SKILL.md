---
name: myria-import-content
description: Create or revise Legend of Myria tabletop components in LOM Studio, export a selected revision, and import the matching art and rules into the video game. Use the mod guide for personal replacement art.
---

# Studio to Myria tabletop assets

## Establish the source

Identify the affected cards, enemy faces and trays, locations, or combat half-hexes by printed ID and target game catalog index. Before working in Studio, confirm the intended project revision and use the stable Studio record ID where available. Use a supplied export when it matches the requested revision, sides and variants. Export any missing files from that same revision.

Use an authorized Studio workspace with access to the required project and art. Guest Studio can export the current Main content and edits to its temporary draft. Its access is limited to available public assets, and reloading discards the draft. Private branches, historical revisions and Mac-only art may require the owning workspace. If the intended source is unavailable, identify the missing revision or art and obtain an export from that workspace before importing.

## Create or export the components

1. For a create or update request, use an isolated Studio draft or a separate local working copy of the intended revision. In a supported Studio installation, **Settings → Project files → Save project file** makes a portable `.lomproject`. Open it in the designated copy or draft, since opening replaces the displayed working project. Use the supplied design, the appropriate template and approved artwork. Generate draft art only when requested. Preview both faces and check crop, legibility and missing-asset warnings. Editing or publishing Studio Main requires separate authorization.
2. Use the editor's **Export** for one component or select the intended records and use **Export Selected**. Choose **Individual PNGs** at the template's original size. Export the required fronts and backs as separate files. If the installed single-enemy view offers one side at a time, export each required side separately. Keep map and location PNG transparency. For enemies choose **Without trays** for plain card faces, **With trays** for game tray composites, or **Both** when the game needs both. Check the output names and dimensions so each face and variant reaches its intended route.
3. When structured fields are needed, export matching project JSON from the same displayed revision. Use **Project → Download project data** if the Studio build offers it. In builds with **Save project file**, the `.lomproject` ZIP contains a `manifest.json` with a `project` payload. Extract that payload into the `{ "project": ... }` JSON shape consumed by `tools/build-2027.mjs`. Keep the working archive intact. Record the Studio workspace and content revision, record and printed IDs, sides, tray variants, and the exported filename-to-game-route mapping. Studio's application version is separate from the content revision.

Use the installed Studio export UI and the Studio workspace's README for its version-specific controls. Keep the exported files in a scratch or working pack while checking them.

## Import and verify in the game

- Check the [project overview](../../../lom-video-game/docs/project-overview.md) for asset roots and generator inputs. `tools/import-2027.mjs` reads pinned tabletop exports under `TTS Assets/2027/`. `tools/build-2027.mjs` reads the catalog and sibling `tts-import-test/studio-main-snapshot.json`. Check paths and overrides before regenerating, and use `--check` with the matching inputs. `MYRIA_ASSET_ROOT` controls serving and packaging.
- Trace each change through `content/2027-catalog.json`, `public/data-2027.js`, `public/content.js` and the related rule module. Update relevant generator overrides so the next regeneration retains the change. Compare the diff for unexpected asset, ID or encounter changes.
- Verify the rendered face, tray or hex on its game route. For changed rules, test the normal command entry point for targeting, effect order and alternate faces as relevant. For personal art replacements, use the [mod workflow](../../../lom-video-game/mods/README.md).
