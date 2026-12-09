LOM SERVER

Extract the entire ZIP and install Node.js 22 or newer once. Open
Start LOM Server.command on macOS or Start LOM Server.cmd on Windows.
On Linux or from a terminal, run: node lom-server.mjs --lan --open

The launcher starts the game server and opens the host-only dashboard at
http://127.0.0.1:8790/. Use Host Adventure, create a local account or sign
in, then open a lobby. Copy the invitation from the lobby to invite
players directly. Players open it in any supported browser and can join
as guests. They do not need the ZIP or a public Legend of Myria account.

The game and artwork are served by this device. For same-network play,
players need access to the host's private IP and port 8791. Use trusted
Wi-Fi or your home network. On plain HTTP, create a unique local account
password and keep traffic on that network. To play only on this device,
run node lom-server.mjs --open instead. Ctrl+C stops the server.

For internet play, first arrange an HTTPS reverse proxy or private
network tunnel that you control. A private Tailscale Serve URL is one
option if all players can access it. Forward the host at the root to
http://127.0.0.1:8791 and preserve the HTTPS hostname in the Host
header. Run:
  node lom-server.mjs --public-url https://YOUR-HOST --open
Or copy lom-server.example.json to lom-server.json, add "publicUrl"
with your bare HTTPS origin, and use the launcher. The public URL mode
binds the game process to loopback for the proxy. Port 8790 must stay
private. No tunnel is installed or started by LOM Server.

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
