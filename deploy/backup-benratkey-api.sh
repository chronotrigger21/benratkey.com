#!/usr/bin/env bash
# Backs up the API's SQLite database on the VPS. Installed as <tree>/bin/backup.
#
#   backup                    nightly (cron)
#   backup predeploy <tree>   before each API deploy (bin/receive-api calls it)
#
# Nightly runs keep a gzipped snapshot locally (14 days) and write a plain-SQL dump to
# /home/ubuntu/backups/vps-backups/<tree name>/db.sql. The box's main backup job
# (/home/ubuntu/backups/backup.sh, cron 08:10 UTC) commits and pushes that repo offsite.
# The database holds only sessions and login attempts for now; the Guestbook adds visitors' words.
set -euo pipefail

root=$(dirname "$(dirname "$(readlink -f "$0")")")
name=$(basename "$root")
DB="$root/shared/benratkey.db"
LOCAL="$root/backups"
OFFSITE="/home/ubuntu/backups/vps-backups/$name"

if [ ! -f "$DB" ]; then
  echo "no database at $DB yet; nothing to back up"
  exit 0
fi

snapshot() { # $1 = destination file
  sqlite3 "$DB" ".backup '$1'"
  if [ "$(sqlite3 "$1" 'PRAGMA integrity_check')" != "ok" ]; then
    echo "ERROR: integrity check failed for $1" >&2
    exit 1
  fi
  gzip -f "$1"
}

if [ "${1:-}" = "predeploy" ]; then
  mkdir -p "$LOCAL/predeploy"
  snapshot "$LOCAL/predeploy/$name-$(date -u +%Y%m%dT%H%M%SZ)-${2:-unknown}.db"
  find "$LOCAL/predeploy" -name '*.db.gz' -printf '%T@ %p\n' | sort -rn | tail -n +11 | cut -d' ' -f2- | xargs -r rm --
  echo "predeploy snapshot done"
  exit 0
fi

echo "=== $name backup $(date -u '+%F %T') UTC ==="
mkdir -p "$LOCAL/daily"
snapshot "$LOCAL/daily/$name-$(date -u +%F).db"
find "$LOCAL/daily" -name "$name-*.db.gz" -mtime +14 -delete

if [ -d "$(dirname "$OFFSITE")" ]; then
  mkdir -p "$OFFSITE"
  sqlite3 "$DB" .dump > "$OFFSITE/db.sql.tmp"
  mv "$OFFSITE/db.sql.tmp" "$OFFSITE/db.sql"
  echo "offsite dump staged ($(stat -c%s "$OFFSITE/db.sql") bytes)"
fi
echo "=== done ==="
