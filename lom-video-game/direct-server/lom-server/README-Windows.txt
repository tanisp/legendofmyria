LOM SERVER FOR WINDOWS x64

1. Extract the whole ZIP on the Windows PC. Node.js and Caddy are included.
2. Reserve the PC's LAN address in your router. Forward public TCP 443 to
   TCP 443 on that LAN address. Allow inbound TCP 443 for Caddy in Windows
   Firewall. Keep ports 8791 and 8792 private.
3. Run Start Direct LOM Server.cmd and enter your public IPv4 address or a
   hostname that points to it. An IPv4 uses an sslip.io name as on the Mac.
   Caddy obtains HTTPS over port 443. Keep the PC awake and this window open.
4. In the private dashboard, click Host Adventure. Test the public game address
   from a device using cellular data, then share the room invite.
5. If your public IP changes, run Configure Direct LOM Server.cmd to set the
   new address. For a stable invite, use a DNS hostname you keep up to date.

One internet-facing port 443 on a router can point to one computer at a time.
If it points at a Mac today, change that rule to the PC when switching hosts.
Your router needs a reachable public IPv4 for this configuration. Use
Start LOM Server.cmd for the tunnel if you cannot receive incoming connections.

To launch from the website, first configure direct hosting as above, then
run Enable Website Hosting.cmd once. Keep the extracted folder in place.
Your friends can join with the public room invite from your dashboard.

Compatible Windows updates install automatically. You can also use Check
for Updates in the private dashboard. The game process restarts briefly
while Caddy keeps the public address. Your room, saved progress and invite
carry over. The dashboard tells you when an update needs a manual install.

To switch from a manually updated build, stop it and start this package.
The same %LOCALAPPDATA%\LOM Server directory retains rooms and TLS settings.
Back up that directory while the server is stopped.
