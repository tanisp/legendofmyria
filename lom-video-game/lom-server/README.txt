LOM SERVER

Extract the entire ZIP and install Node.js 22 or newer once. Open
Start LOM Server.command on macOS or Start LOM Server.cmd on Windows.
On Linux or from a terminal, run: node lom-server.mjs --open

By default, the server creates an Internet address. On first launch it
downloads a checksum-verified Cloudflare helper. The dashboard opens at
http://127.0.0.1:8790/. Click Host Adventure and create a LOM Server
account or sign in. Open a lobby and copy its invitation. Friends can
open the link in any supported browser. They do not need the ZIP, a
VPN, or a Cloudflare account. HTTPS is provided by Cloudflare. Share
the generated address only with people you want to invite.

The game and artwork are served by this device. Keep the server on
while playing. Ctrl+C stops the server and closes its Internet link.
The free temporary address changes when you restart. Sign in with the
same LOM Server account on the new address to resume saved seats.
Guests depend on the browser cookie for the original address and
cannot reclaim that seat after it changes.

For trusted Wi-Fi, run node lom-server.mjs --lan --open. For only
this device, run node lom-server.mjs --local --open.

For a stable Internet address, arrange an HTTPS reverse proxy or
tunnel that you control. Forward the host at the root to
http://127.0.0.1:8791 and preserve the HTTPS hostname in the Host
header. Run:
  node lom-server.mjs --public-url https://YOUR-HOST --open
Or copy lom-server.example.json to lom-server.json, add "publicUrl"
with your bare HTTPS origin, and use the launcher. The public URL mode
binds the game process to loopback for the proxy. Port 8790 must stay
private. This mode uses your own HTTPS setup.

On a local network with multiple adapters, add "lanAddress" to your
lom-server.json with the private IPv4 address players can reach.
The default game and dashboard ports can also be changed in this file.

The dashboard shows the installed version, game address and rooms.
Check for Updates checks the Legend of Myria website for new builds. Stop the
server and extract the new package to a new folder when updating.
The versioned game frontend is packaged with the server, so everyone
who joins uses the same version. There is no unattended installation.
Copy your custom lom-server.json into the new folder if you use one.

Accounts, adventures and replays live outside the extracted package.
The dashboard shows the save folder. To make a portable backup, stop
the server and copy that entire folder. Keep only one LOM Server
process running against each save folder.

WEBSITE RELAY AND LIVE UPDATES

With an approved same-origin website relay, set "websiteRelay": true
and "publicUrl" to the HTTPS origin that forwards to your game port.
The dashboard sends hosts to tanisperez.com and players stay on the
website. Rotating the upstream tunnel address requires updating the
relay and its configured origin together.

Check for Updates offers Install Update when a release explicitly lists
the running build as a compatible predecessor. The new ZIP downloads
and passes checksum validation first. The launcher drains and restarts
the game process while keeping the dashboard, external tunnel, room
store and action receipts. Players may see a brief reconnect. The game
page reloads when it observes a newer server build.

For each compatible release, verify that a saved room from every
allowed previous build can resume, publish that website frontend and
versioned ZIP, then generate and publish release.json last using
tools/server-release-manifest.mjs <archive> --resume-from <version>.
Omit --resume-from if compatibility is unknown or a migration needs
a completed adventure. Do not reuse a versioned ZIP filename.

Automatic updates are on by default on macOS and Linux. The launcher
checks the website once a minute. It keeps serving the old game while
downloading the ZIP, then drains the old process and briefly reconnects
players after replacement. An update for a website relay waits for the
matching website build. Set "automaticUpdates": false in lom-server.json
to check and install manually. Windows keeps the manual ZIP workflow.

For website-relay login, deployments may add a shared private
website-login-key in the local data directory and the relay's private
configuration. Website credentials are verified by tanisperez.com.
LOM Server consumes a signed short-lived identity ticket and stores no
website password. The localhost.run watcher keeps the relay target in
sync with authenticated tunnel registrations without restarting rooms.
