# Beta v579 multiplayer staging results

Measured December 8, 2026 on one local machine with Node 24.22.3, PostgreSQL 17.11 and 25 ms of simulated latency each way. The comparison runs the released v578 Node handler under a local CGI process-per-request and file-lock reproduction. It uses the same room fixtures, draft workload and client schedule as the PostgreSQL run. These are local implementation results. The live DreamHost host and the Render edge were outside the test.

The matrix starts authenticated clients together, polls an unchanged revision, sends concurrent draft picks in each room, reads the converged state, retries a committed request and reconnects a seat. The observer begins polling as soon as the action burst completes. Browser-visible convergence also includes the browser poll interval and rendering. Small cells have few samples, so extreme percentiles can be the maximum.

| Seats | Rooms | v578 action p50 / p95 / p99 (ms) | v579 action p50 / p95 / p99 (ms) | v579 HTTP convergence p50 / p95 / p99 (ms) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 171.5 / 175.1 / 175.1 | 60.6 / 62.1 / 62.1 | 57.5 / 57.5 / 57.5 |
| 1 | 6 | 393.9 / 595.1 / 595.1 | 58.9 / 61.1 / 61.1 | 57.1 / 57.1 / 57.1 |
| 1 | 12 | 908.6 / 1,077.5 / 1,124.3 | 62.5 / 65.1 / 65.1 | 59.1 / 59.1 / 59.1 |
| 1 | 24 | 2,171.2 / 2,522.9 / 2,586.3 | 59.8 / 85.1 / 89.9 | 56.2 / 58.5 / 61.8 |
| 2 | 1 | 177.6 / 250.7 / 250.7 | 59.3 / 63.2 / 63.2 | 53.5 / 54.8 / 54.8 |
| 2 | 6 | 716.9 / 1,272.8 / 1,272.8 | 61.9 / 78.8 / 78.8 | 58.3 / 59.6 / 59.6 |
| 2 | 12 | 1,706.0 / 2,842.0 / 2,960.4 | 66.1 / 86.3 / 87.6 | 58.1 / 60.4 / 60.4 |
| 2 | 24 | 4,566.1 / 7,463.4 / 7,940.6 | 73.7 / 105.3 / 110.1 | 55.6 / 61.0 / 62.9 |
| 3 | 1 | 176.8 / 332.3 / 332.3 | 58.6 / 67.0 / 67.0 | 54.8 / 56.1 / 56.1 |
| 3 | 6 | 1,045.5 / 1,857.9 / 1,969.7 | 72.5 / 82.7 / 82.7 | 106.9 / 108.2 / 108.2 |
| 3 | 12 | 2,622.5 / 4,763.2 / 5,041.3 | 79.5 / 103.0 / 106.3 | 56.4 / 58.6 / 58.8 |
| 3 | 24 | 7,494.6 / 13,869.7 / 14,579.6 | 89.0 / 142.4 / 153.8 | 74.4 / 96.1 / 101.3 |
| 6 | 1 | 351.0 / 592.1 / 592.1 | 70.1 / 85.3 / 85.3 | 58.1 / 58.2 / 58.2 |
| 6 | 6 | 2,143.6 / 4,045.8 / 4,269.7 | 91.9 / 121.7 / 126.0 | 56.7 / 61.0 / 61.0 |
| 6 | 12 | 5,819.1 / 10,912.9 / 11,550.7 | 109.3 / 173.3 / 203.0 | 80.2 / 108.5 / 114.2 |
| 6 | 24 | 17,144.8 / 32,953.1 / 34,489.3 | 178.5 / 292.1 / 319.7 | 187.1 / 248.7 / 255.8 |

Across each backend’s 16 cells, there were 172 duplicate requests and zero HTTP errors or timeouts. Every legacy retry advanced the revision and toggled a selection, producing 172 state inconsistencies. PostgreSQL returned the original receipt 172 times and recorded zero state inconsistencies. The separate integration test verifies Ready on the file and PostgreSQL implementations.

At 24 rooms and six players per room, the CGI lock wait p95 was 28,494 ms. PostgreSQL query time was 6.0 / 32.0 / 43.0 ms, including queries within the transaction. Client-pool wait was 58.0 / 190.0 / 216.0 ms, which is the first place to look during hosted load testing. Node plus the local test harness peaked at 413 MiB RSS and used 835 ms of CPU over the trial. The peak includes scripts and fixture state, so it cannot size a Render instance. Database CPU, provider limits and HTTP proxy overhead still need hosted instrumentation.

## Campaign and recovery

The direct policy exercised private selections, stack resolution and turn voting in rooms of all four party sizes. The six-player 458-action run cleared two encounters and lost its third. It stored 451 replay frames. The tests also restarted a real Node process and verified the persisted room and receipt. Headless Chrome opened the lobby and diagnostics at desktop and mobile viewport widths, then refreshed and restored the same signed-in seat.

The data import rehearsal used synthetic accounts and legacy state, verifying login with a preserved password hash, room and archive identity, replay frames and a retained history erasure. The broader hosted rehearsal still needs cross-origin cookies, real Studio account continuity, actual DreamHost and Render measurements, long-duration concurrent play, and a database restore.

See the [full load samples by configuration](multiplayer-load-results.jsonl), the [campaign summaries](multiplayer-campaign-results.jsonl) and the [hosted staging runbook](multiplayer-staging.md).

## Beta v581 Render smoke test

On December 8, 2026, Render deployed commit `b5e9122` to a free Node web service with a separate private PostgreSQL 17 database. The HTTPS health check returned protocol 2 with PostgreSQL storage. The production DreamHost page continued serving Beta v580. [Staging game](https://legend-of-myria-online-smoke.onrender.com/lom/game/)

- The real HTTPS transport passed smoke scenarios for 1, 2, 3 and 6 players. It verified public listings, guest joins, invite-only visibility, full and started room filtering, shared hover, Energy preferences, and an unchanged poll returning HTTP 204.
- Simultaneous draft picks each received a distinct authoritative revision. A parallel retry with the same action ID produced a single revision advance and one duplicate acknowledgment in each scenario. All 20 sampled action responses succeeded. Median was 224 ms, p95 was 459 ms and p99 was 523 ms. These are small, warm-service samples including network latency and retries.
- Chrome showed a listed room to a signed-out visitor, joined it as Guest 1, and recovered the same guest seat after refreshing. The host and a guest recovered the same active six-player run after a confirmed Render restart. The saved action receipt still identified a retry after restart.
- The hosted smoke test used synthetic accounts and one room at a time. Production acceptance still requires comparable hosted workloads, long concurrent adventures, measurement of synchronization delay and server and database resources, DreamHost-to-Render account integration, and a backup restore rehearsal. The free Render instance sleeps when idle, so these timings do not represent an always-on deployment.
