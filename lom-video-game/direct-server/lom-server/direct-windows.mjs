import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isIPv4 } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = resolve(process.env.LOM_SERVER_DATA_DIR ??
  join(process.env.LOCALAPPDATA ?? homedir(), 'LOM Server'));
const hostFile = join(dataDir, 'direct-host.txt');
const dashboard = 'http://127.0.0.1:8792/';
const caddy = join(root, 'runtime', 'caddy.exe');

function publicHostname(input) {
  const value = input.trim().toLowerCase();
  if (isIPv4(value)) return 'lom-' + value.replaceAll('.', '-') + '.sslip.io';
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value)) {
    throw Error('Enter a public DNS hostname or public IPv4 address.');
  }
  return value;
}

await mkdir(dataDir, { recursive: true });
const saved = await readFile(hostFile, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '';
  throw error;
});
let host = saved.trim();
if (!host || process.argv.includes('--configure')) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    host = publicHostname(await input.question('Public DNS hostname or public IPv4 address: '));
  } finally {
    input.close();
  }
  await writeFile(hostFile, host + '\n');
}
host = publicHostname(host);

const settings = `{
 admin off
 auto_https disable_redirects
 skip_install_trust
 storage file_system {
  root "${join(dataDir,'tls').replaceAll('\\','/')}"
 }
}
https://${host} {
 tls {
  issuer acme {
   dir https://acme-v02.api.letsencrypt.org/directory
   disable_http_challenge
  }
 }
 @game path /lom/game /lom/game/* /healthz
 handle @game {
  reverse_proxy 127.0.0.1:8791 {
   header_up Host ${host}
  }
 }
 respond 404
}
`;
const config = join(dataDir, 'Caddyfile');
await writeFile(config, settings);
const proxy = spawn(caddy, ['run', '--config', config, '--adapter', 'caddyfile'], { cwd: root, stdio: 'inherit' });
const proxyEnded = once(proxy, 'exit');
let server;
let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  if (server?.connected) server.send({ type: 'shutdown' }, () => {});
  if (proxy.exitCode === null && proxy.signalCode === null) proxy.kill();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
try {
  await Promise.race([once(proxy, 'spawn'), proxyEnded.then(() => { throw Error('Caddy did not start.'); })]);
  server = spawn(process.execPath, ['lom-server.mjs', '--port', '8791', '--dashboard-port', '8792'], {
    cwd: root,
    env: { ...process.env, LOM_DIRECT_ORIGIN: 'https://' + host, LOM_SERVER_DATA_DIR: dataDir },
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  const serverEnded = once(server, 'exit');
  try {
    const publicGame = 'https://' + host + '/lom/game/';
    for (let attempt = 0; attempt < 60; attempt++) {
      if (server.exitCode !== null || proxy.exitCode !== null || stopping) break;
      const status = await fetch(dashboard + 'status', { signal: AbortSignal.timeout(500) })
        .then(response => response.json()).catch(() => null);
      if (status?.gameURL === publicGame && status.dataDir === dataDir) {
        console.log('Public game: ' + publicGame);
        console.log('Check the public address from outside your home network before sending it.');
        const browser = spawn('explorer.exe', [dashboard], { stdio: 'ignore' });
        browser.on('error', () => console.log('Open ' + dashboard + ' in your browser.'));
        break;
      }
      if (attempt === 59) throw Error('LOM Server did not start. Check ports 8791 and 8792 and close any other LOM Server.');
      await delay(250);
    }
    const result = await Promise.race([serverEnded, proxyEnded]);
    if (!stopping && result[0] !== 0) process.exitCode = 1;
  } finally {
    stop();
    await serverEnded;
  }
} finally {
  stop();
}
