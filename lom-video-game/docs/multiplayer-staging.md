# Legend of Myria multiplayer staging

Beta v581 staging uses protocol 2. The live v580 game stays on DreamHost. The staging backend and database are separate resources.

## Free Render smoke test

Connect the Git staging branch with Blueprint path `lom-video-game/render.smoke.yaml`. It provisions one free web service and one private free PostgreSQL database. The service runs migrations at startup and serves the staging game and API on the same origin. Missing catalog art uses the public game art URLs. Use synthetic accounts and rooms. Keep auto-deploy off.

Open `/healthz` and confirm PostgreSQL readiness. Open `/lom/game/` in separate browser profiles and verify that a signed-in host can list a room, a logged-out guest can see it in Join Adventure and join it, and an invite-only room stays hidden from the list. Start a run, refresh the guest page, restart the service and confirm both seats can recover the same room and state.

Free web services sleep when idle and free PostgreSQL expires after 30 days. Use the paid staging configuration below for always-on behavior, the DreamHost frontend integration, and launch acceptance measurements after spending is approved. [Render free plans](https://render.com/docs/free)

## Run local staging

Install dependencies with `npm ci`. Use Node 24 and an empty PostgreSQL 17 database. Set `DATABASE_URL` through the local environment, then run `npm run migrate:online`. Run `MYRIA_ORIGIN=http://127.0.0.1:8787 npm start` and open `http://127.0.0.1:8787/lom/game/`. Check `/healthz` for storage `postgres` and protocol `2`. The browser’s **Multiplayer Diagnostics** is available in the lobby and in online settings. The file backend remains available with `MYRIA_DATA_DIR` alone.

Run `MYRIA_TEST_DATABASE_URL=<isolated connection> npm test`. The transport tests use disposable schemas and exercise the file and database adapters, retries, Ready votes, room ownership, the Studio exchange, route coverage, an actual Node restart and the import rehearsal. Python 3 is needed for the CGI route check.

Run `MYRIA_TEST_DATABASE_URL=<isolated connection> MYRIA_LEGACY_ROOT=<untouched v578 lom-video-game checkout> node tools/benchmark-multiplayer.mjs`. It creates its own fixture schemas and local HTTP listeners. It sends no traffic to DreamHost. Set `MYRIA_BENCH_PARTIES`, `MYRIA_BENCH_ROOMS`, `MYRIA_BENCH_BACKENDS` and `MYRIA_BENCH_LATENCY_MS` to select matrix cells. Use `node tools/playtest-multiplayer.mjs` with the same isolated database to exercise campaign decisions over HTTP. `MYRIA_PLAYTEST_SEED`, `MYRIA_PLAYTEST_PARTIES` and `MYRIA_PLAYTEST_ACTIONS` control those runs. All benchmark fixtures use synthetic accounts.

## Provision isolated hosted staging

1. Use an approved Render workspace. Connect the Git staging branch and select `lom-video-game/render.staging.yaml`. The Blueprint selects a paid always-on web instance and paid private PostgreSQL. It installs dependencies, runs migrations before deploy, starts the existing Node entry point and waits for a database-backed health check. Auto-deploy is disabled. Trigger a staging deploy explicitly after CI passes. [Blueprint reference](https://render.com/docs/blueprint-spec)
2. Host a separate frontend and Render API under the same HTTPS site. For example, use `staging-game.tanisperez.com` and `staging-game-api.tanisperez.com`. Use dedicated DNS records, confirm TLS, and set `MYRIA_ORIGIN` to the exact frontend origin. Host-only cookies keep local, staging and production accounts separate. A cross-site `onrender.com` API is unsuitable for this browser configuration. Verify the trusted Render ingress supplies the authenticated client IP before enabling `MYRIA_TRUST_RENDER_EDGE=1`. Keep direct network access to the web instance restricted. [Custom domains](https://render.com/docs/custom-domains)
3. Create a separate copy of the deployed game frontend and its asset routes on DreamHost. Package the staged code with `MYRIA_STAGED_ONLINE_API=https://<staging-api>/lom/game/api/online/ node tools/package-web.mjs <new output> --public --frontend-only` and overlay `<new output>/lom/game/` onto that copy without deleting files. This reuses the deployed art. The full art packager requires the original exports, several of which are currently absent from their catalog paths. Configure the exchange only once a **staging** Studio identity environment is available. Set `MYRIA_STAGED_STUDIO_EXCHANGE=/lom/game/api/online/studio-exchange` for packaging, set the same high-entropy key in DreamHost CGI configuration and Render, and set the ticket audience to the exact HTTPS API origin. Verify logged-out, player, Studio and guest flows in Chromium, Firefox, and Safari.
4. Start with fixture accounts. Replay a fixture export through the importer to an empty database. Shared profiles from Studio remain in Studio. Confirm the expected existing player and Studio identifiers, room membership, replay access and account run history using an approved encrypted copy before making a migration decision. Record count and content checks by category. Leave legacy session import off unless preserving them is separately approved. Guest sessions are host-cookie-bound and guest seats without cookie continuity require a separate recovery plan.
5. Capture deployed API and browser metrics with concurrent participants. Include idle polls, queue resolution, retries after an ambiguous commit, hover, Energy preferences, origin/cookie boundaries, guest recovery and late-act combat. Run a 30-minute soak at ten six-seat rooms and a burst at 24. Record service CPU/RSS, database CPU/connection saturation, lock waits, p50/p95/p99 action and visible update latency. The provisional gate is p95 action below 300 ms and p95 visible update below 1.5 s. Also require zero duplicate effects and no state inconsistencies, plus p95 reconnect under five seconds after connectivity returns. Compare against an isolated DreamHost clone only when permitted by its hosting limits.

## Data and recovery

The importer accepts a local copy of the DreamHost data directory. Run `node tools/import-online-store.mjs --source <copy>` to inventory it. Use `MYRIA_DEPLOY_ENV=staging node tools/import-online-store.mjs --source <copy> --apply` against an isolated empty database. It imports accounts including their password hashes, rooms, replay frames, archived adventures, offline history and erasure records in one transaction and validates totals. It declines to append to an occupied database. Session hashes are optionally included with `--include-sessions`. Credential-bound cookies must still be issued for the intended domain.

Render paid PostgreSQL provides continuous point-in-time recovery. Perform a staging restore to a new instance and validate accounts, open rooms, replay frames and receipts before launch. For a separately retained logical copy, schedule `tools/backup-multiplayer.sh` with PostgreSQL client tools and an encrypted destination. It verifies the archive catalog and writes a checksum. Transfer the dump out of the service region under the retention policy. Restore with `pg_restore` into a **new** staging database and check both the checksum and restored application state. Provider recovery, scheduled uploads and an actual PostgreSQL dump restore require hosted staging or the client utilities. [Render recovery and backups](https://render.com/docs/postgresql-backups)

At eventual approved cutover, pause new online starts and drain or preserve active rooms before taking the final locked consistent snapshot. Preserve the CGI store read-only. Apply an explicitly reviewed cutover import to a fresh target, verify content and host scope, then switch frontend API routing. Keep one writable backend. If the new backend has accepted writes, reconcile them before switching back.

## Room journal rollout

On hosted instances, deploy the journal-capable build with `MYRIA_ROOM_JOURNAL` unset. After the older build is off the service, set `MYRIA_ROOM_JOURNAL=1` and confirm `/healthz` reports `"roomJournal":true`. Each accepted action commits its state changes and receipt in the same transaction. A full snapshot replaces the journal after 16 changes, on phase transitions, and when a room operation writes the full state.

Set `MYRIA_ROOM_JOURNAL=0` to stop new journal writes while continuing to read existing changes. Keep the journal-capable build serving the database until all journal rows are materialized before rolling back to a build without journal support. The managed backup includes both the full snapshots and their pending changes.

## Scheduled backup for the free Render database

The backup job runs on DreamHost every Wednesday at 1:15 a.m. Pacific (4:15 a.m. Eastern) and stores an encrypted snapshot outside the web root. It wakes the Render service with its health check before signing a fresh HTTPS request. The Render endpoint accepts an Ed25519-signed request within 90 seconds and seals the database snapshot with AES-256-GCM and the RSA recovery public key. Only the public keys are configured on Render. PostgreSQL inbound access stays private.

Snapshots include game accounts, host lobbies, rooms, completed games, offline recaps and erasure records, replay frames, action receipts and the developer/creator configuration. Restore uses the schema migrations and requires an empty target schema. Browser sessions are recreated through normal sign-in.

Run the following from `lom-video-game` with `DATABASE_URL` provided privately and a fresh, explicitly named `MYRIA_DATABASE_SCHEMA`.

```sh
node tools/restore-online-backup.mjs /private/path/snapshot.json /private/path/recovery-key.pem
```

Restore in isolation first. Compare the reported record counts and restore the recorded developer and creator allowlists in the deployment configuration. Test returning account sign-in and an existing saved room before switching the API. Keep the recovery key in a separate secure copy. Restore failures and duplicate targets leave the target data unchanged.
