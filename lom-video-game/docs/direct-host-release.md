# Website and direct host releases

## Source and packages

Use `public/` as the shared game client. The LOM Server packager overlays the direct-host implementation from `direct-server/`, skips its historical `public/` overlay, and writes `client.json` with `bundled: true`. The managed PostgreSQL service is a separate deployment. Its Render blueprints and [staging notes](multiplayer-staging.md) apply when that service is part of the requested work.

From `lom-video-game/`, build into disposable output directories with the correct `MYRIA_ASSET_ROOT`:

```sh
node tools/package-web.mjs /path/to/new/web-stage --public
node tools/package-download.mjs /path/to/package-stage --server
```

For a server archive intended to reuse already published art, `--public-asset-fallback` can fill missing catalog image routes from the hosted game. Verify updated art against the supplied pack. The website staging tool builds files locally. Publishing uses the approved hosting workspace. Keep existing landing, Studio, rulebook and data routes in scope only if the release calls for changes there.

## Stage, validate and apply

To run the compatibility fixture against two extracted packages from a local checkout:

```sh
LOM_WINDOWS_TEST_PACKAGE="/path/to/previous/LOM Server" \
LOM_WINDOWS_TEST_CANDIDATE_DIR="/path/to/candidate/LOM Server" \
node --test test/windows-server-update.test.mjs
```

This fixture uses local storage and a simulated update feed. Verify Windows packaging and installer behavior on Windows when shipping that platform.

- Build from the intended tested commit. Check that the staged web client, server archive contents, patch notes and numbered Git tag identify the same Beta build.
- Test the previous and candidate host packages with a disposable active room. Check room and seat recovery, a pending choice when relevant, and retry of an acknowledged action. The checkout has `test/windows-server-update.test.mjs` for the package upgrade fixture and `tools/check-direct-batching.mjs` for a direct room check. The Windows package and distribution steps are in [direct-server/RELEASING.md](../direct-server/RELEASING.md).
- For the Mac/Linux feed, stage the exact ZIP expected by [the updater](../direct-server/lom-server/runtime-update.mjs) and generate `release.json` with `node tools/server-release-manifest.mjs <zip>`. Pass `--resume-from <version>` for each source build whose active-room upgrade has passed. The manifest hashes the supplied ZIP.
- Back up room storage using the host's supported backup path. For a running SQLite host, take a consistent backup using the SQLite backup API and retain the storage initialization marker and history data. Keep private host data separate from source and ZIPs.
- Stage and verify the versioned website assets and package bytes before changing the active website entry or publishing the update manifest. Keep earlier versioned assets and ZIPs available. Apply the update through the authorized host and keep its data directory in place.
- Verify the live website build, host dashboard build and online API build. Confirm saved room IDs, run identities and replay progress across the upgrade. Exercise the public invite or Continue with a disposable room when the release affects that flow. Record which platforms actually passed.

The Git repository has packaging and compatibility checks. Hosting configuration, access to install the build, and live room verification depend on the authorized deployment environment.
