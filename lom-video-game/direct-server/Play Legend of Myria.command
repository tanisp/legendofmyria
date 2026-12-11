#!/bin/zsh
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
myria_node="$(command -v node || true)"
if [[ -z "$myria_node" && -x /Applications/ChatGPT.app/Contents/Resources/node ]]; then
  myria_node=/Applications/ChatGPT.app/Contents/Resources/node
fi
if [[ -z "$myria_node" ]]; then
  print -u2 'Node.js 22.13 or newer with built-in SQLite is required. Open this folder in Codex or run the server with your installed Node.js.'
  read -r '?Press Return to close.'
  exit 1
fi
if [[ ! -f download-assets.json ]] && curl --silent --fail --max-time 2 http://127.0.0.1:8787/ | grep -Eq '<script type="module" src="\./app\.js\?v=v[0-9]+"></script>'; then
  exec open 'http://localhost:8787/'
fi
exec "$myria_node" server.mjs 8787 --open
