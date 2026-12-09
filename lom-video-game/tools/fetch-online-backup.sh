#!/bin/sh
set -eu
umask 077

: "${BACKUP_DIR:?Set the private backup directory}"
: "${BACKUP_ORIGIN:?Set the HTTPS multiplayer origin}"
: "${BACKUP_SIGNING_KEY:?Set the Ed25519 signing key file}"
case "$BACKUP_ORIGIN" in https://?*) ;; *) printf '%s\n' 'Backup origin must use HTTPS.' >&2; exit 1;; esac

work=$(mktemp -d "$BACKUP_DIR/.fetch.XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
curl -fsS --proto '=https' --connect-timeout 15 --max-time 90 --retry 2 --retry-max-time 180 \
  "$BACKUP_ORIGIN/healthz" -o "$work/health"
python3 -c 'import json,sys; data=json.load(open(sys.argv[1])); assert data.get("storage")=="postgres"' "$work/health"

timestamp=$(date +%s)
path=/internal/myria-backup
printf 'GET %s\n%s' "$path" "$timestamp" > "$work/message"
signature=$(openssl pkeyutl -sign -rawin -inkey "$BACKUP_SIGNING_KEY" -in "$work/message" | openssl base64 -A)
curl -fsS --proto '=https' --connect-timeout 15 --max-time 90 \
  -H "X-Myria-Backup-Time: $timestamp" -H "X-Myria-Backup-Signature: $signature" \
  "$BACKUP_ORIGIN$path" -o "$work/backup.json"
python3 - "$work/backup.json" <<'PY'
import base64
import json
import sys
with open(sys.argv[1]) as handle:
    envelope = json.load(handle)
assert envelope["format"] == 1
for name, size in (("key", 384), ("iv", 12), ("tag", 16)):
    assert len(base64.b64decode(envelope[name], validate=True)) == size
assert len(base64.b64decode(envelope["ciphertext"], validate=True)) > 0
PY
out="$BACKUP_DIR/myria-$(date -u +%Y%m%dT%H%M%SZ).json"
mv "$work/backup.json" "$out"
printf '%s saved %s\n' "$(date -u +%FT%TZ)" "${out##*/}"
