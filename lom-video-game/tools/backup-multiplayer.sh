#!/bin/sh
set -eu
umask 077

: "${DATABASE_URL:?Set DATABASE_URL to the database being backed up}"
: "${BACKUP_DIR:?Set BACKUP_DIR to a private, durable backup directory}"

stamp=$(date -u +%Y%m%dT%H%M%SZ)
work=$(mktemp -d "$BACKUP_DIR/.myria-$stamp.XXXXXX")
trap 'rm -rf "$work"' EXIT HUP INT TERM
PGDATABASE="$DATABASE_URL" pg_dump --format=custom --no-owner --no-acl --file="$work/database.dump"
pg_restore --list "$work/database.dump" >/dev/null
(cd "$work" && shasum -a 256 database.dump > SHA256SUMS)
name="myria-$stamp-${work##*.}"
mv "$work" "$BACKUP_DIR/$name"
printf '%s\n' "$BACKUP_DIR/$name"
