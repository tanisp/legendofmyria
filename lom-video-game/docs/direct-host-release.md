# Direct host release

The website uses the main public folder and PostgreSQL service. The LOM Server download overlays direct-server on the shared game files. Run node tools/check-direct-batching.mjs for the room test.

For release builds, update the versioned staticRoot in direct-server/server.mjs. Bundle the overlaid public/app.js as an ESM file with esbuild, defining import.meta.url as location.href to connect back to the host. Upload that immutable bundle with CORS enabled and set direct-server/client.json to its URL and SHA-384 integrity value. Run node tools/package-download.mjs --server --public-asset-fallback and verify the ZIP. Keep save directories outside the archive.

Upload the matching website assets, client and numbered ZIP before switching release.json. Use tools/server-release-manifest.mjs with --resume-from only for builds tested with an active room, saved choices and action retries. Keep old assets and ZIPs available. Back up the host with the SQLite online backup API and retain the marker and history directories. Check the dashboard version, stored rooms and external invite after the upgrade.
