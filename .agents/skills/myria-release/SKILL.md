---
name: myria-release
description: Prepare or verify a Legend of Myria video game beta release, tagged build, hosted game publication, or LOM Server package and upgrade. Use the Studio release workflow for Studio itself.
---

# Release a Myria beta

Work from `lom-video-game/`. Read the [project overview](../../../lom-video-game/docs/project-overview.md) and [release guide](../../../lom-video-game/docs/direct-host-release.md). Identify the requested destinations and distinguish their currently installed builds from the checked-out source. Release instructions describe the process. Authority to publish comes from the current task.

1. Check the intended source commits and latest Beta notes. Use `nextGameVersion` in `public/patch-notes.js` and update the relevant browser cache versions. Group completed sets of 50 patches under named milestones with highlights and expandable entries. Keep Recent Patches open by default. Keep the matching `video-game-vN` tag on the tested source.
2. Complete the checks for the actual change and validate the staged files or archive. For releases that advertise resumed play, test the exact previous and candidate host packages in a disposable room before using `--resume-from`. Preserve live rooms and saved replays using the release guide's backup and verification steps.
3. Publish to the authorized destinations in release-guide order. Confirm the served client and installed host independently. A local build, a Git tag, a downloadable archive and an installed build are distinct milestones. Report the Beta number at each destination and any package, platform or host that still needs verification.
