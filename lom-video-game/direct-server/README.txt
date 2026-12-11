LOM SERVER • Live hosting

Windows x64: Extract All, then double-click Start LOM Server.cmd.
The Windows ZIP includes Node.js. Saves are under %LOCALAPPDATA%\LOM Server.
Optional: run Enable Website Hosting.cmd once to launch from the website.
Mac: install Node.js 22.13 or newer and run Start LOM Server.command.
Keep the server terminal open and your computer awake.
Your private dashboard is http://127.0.0.1:8792/. Click Host Adventure.
Create a server account with a unique password. These accounts are separate
from website accounts. Copy the room invite from the dashboard or game.

The WebSocket sends each player their own room changes. Commands still get
acknowledgments over HTTP. If the connection drops, browsers retry automatically
and poll during the interruption. The private host address stays on this computer.
The public route is checked every 12 seconds. Cloudflare quick tunnels and the
Mac localhost.run fallback use temporary HTTPS addresses. They terminate TLS.
If the address changes, copy the current invite again. Players with local server
accounts can sign back in. Guest cookies cannot transfer across domains.
The public game client uses a checked static bundle from tanisperez.com.
The game engine, room state and saves remain on the host.

On Mac the launcher uses ~/Library/Application Support/LOM Server Direct.
Keep one server per save directory. Stop with Ctrl+C before copying saves.
For LAN only, run node lom-server.mjs --lan. For this device, use --local.
On Mac include --data-dir "$HOME/Library/Application Support/LOM Server Direct"
when running manually to use the same saves as the launcher.

Room saves
On the first launch the server imports rooms.json into rooms.sqlite, verifies
the imported state, and leaves rooms.json unchanged as a pre-migration backup.
The old JSON file does not contain subsequent progress. Keep the entire data
directory together, including rooms.sqlite.initialized, any -wal and -shm files,
and the completed and offline history folders. Stop the server before copying
or restoring this directory. Never open this directory with an older JSON-only
server. It would read stale game state.

Incremental updates
Refresh existing game tabs to enable smaller WebSocket updates. Each player
receives a full view on connection. If a change cannot be verified, the client
reconnects with full views. Older clients can still receive full views.
Online play disables Undo and Debug for every role. Offline rules are unchanged.

Compact action replies
When a live connection is available, the server confirms each saved move
with an action ID and revision. The browser waits for that revision or a
newer one on the same connection and fetches a full snapshot if necessary.
Online play keeps replay notes and reward summaries. Older clients can
still use full HTTP replies. Refresh existing tabs to use the new transport.

Offline play retains Adventure Log. Online rooms no longer build a separate
adventure log or store its per-line art. Older finished runs are unchanged.

Automatic upgrades
On macOS and Linux, compatible releases install after checksum verification.
Keep the host running and reconnect in the same browser. If a release needs
a manual update, stop the old launcher first and use the same save directory.
For Windows, see lom-server/README-Windows.txt. Never run two launchers on the same saves.

On Mac, run Enable Website Hosting.command once after extracting the package.
Keep the folder in place. In Start Adventure, choose Online, then Start Online
Adventure and allow the browser to open LOM Server Launcher. The launcher reuses
a running server. If you move the folder, rerun the installer.
The website lists only Listed tables on the site operator's configured host.
Other hosts can share direct invites. Joining opens the host's game address.
