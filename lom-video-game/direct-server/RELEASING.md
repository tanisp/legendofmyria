# Publish matching LOM Server and game builds

Build the server from the same numbered tag used for the DreamHost game. Use
`node tools/package-download.mjs OUTPUT --server --public-asset-fallback`.
Extract the ZIP and run `python3 tools/prepare-windows-server.py PACKAGE NODE_ZIP
NODE_CHECKSUMS CADDY_ZIP CADDY_CHECKSUMS` with the official Windows x64 Node and
Caddy archives and their publisher checksum files. Rezip the `LOM Server`
directory as `LOM-Server-Windows-x64-vN.zip`.

Test the install on Windows. The LOM Windows release check also runs a fixture
update through the real Windows installer. Separately test recovery across
the actual previous and new game versions before advertising compatibility.
Verify both seats, saved combat, and an acknowledged action in a disposable
save directory.

When publishing to GitHub, publish the matching Windows ZIP, checksum, and
`LOM-Server-Windows-release.json` on the numbered release. Generate the update
manifest from the exact ZIP with this command.

```sh
node tools/server-release-manifest.mjs LOM-Server-Windows-x64-vN.zip --windows --resume-from PREVIOUS_VERSION > LOM-Server-Windows-release.json
```

Add `--resume-from` once for each version proven compatible. Omit it for a
manual-only upgrade. Make the game release GitHub's latest release only when
all assets and the matching website build are ready. Windows checks the
manifest on the latest release and downloads the fixed ZIP from the numbered
tag. Releases without a Windows manifest leave the running server alone.
Keep the Mac/Linux update manifest and package on their existing feed.

The v645 automatic-update bootstrap is published separately from the original
v645 Windows ZIP. It needs to be installed once on existing Windows hosts.
