#!/bin/sh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' "Install Node.js 22.13 or newer with built-in SQLite and reopen this launcher."
  read -r unused
  exit 1
fi
node lom-server.mjs --open
if [ "$?" -ne 0 ]; then read -r unused; fi
