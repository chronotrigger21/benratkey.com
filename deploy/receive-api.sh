#!/bin/bash
# Forced command for a CI API deploy key (see deploy/DEPLOY.md, "The API"). Reads a gzipped tarball
# of api/ (with its node_modules, built in CI) on stdin, unpacks it as a new release, switches to
# it, restarts the PM2 process and checks /api/health; if the new release doesn't answer, it goes
# back to the previous one. The key can do nothing else.
#
# It works on the tree it's installed in (<tree>/bin/receive-api). <tree>/PM2_NAME names the
# process, <tree>/ecosystem.config.cjs defines it, and <tree>/shared/.env holds the settings (PORT
# among them).
set -euo pipefail
root=$(dirname "$(dirname "$(readlink -f "$0")")")
app=$(cat "$root/PM2_NAME")
port=$(sed -n 's/^PORT=//p' "$root/shared/.env")
rel="$root/releases/$(date -u +%Y%m%d-%H%M%S)"
mkdir -p "$rel"
reject() {
  rm -rf "$rel"
  echo "api deploy rejected: $1" >&2
  exit 1
}
tar -xz -C "$rel" --no-same-owner || reject "bad upload"
[ -f "$rel/server.js" ] && [ -f "$rel/.tree" ] && [ -d "$rel/node_modules/yaml" ] || reject "incomplete upload"
node --check "$rel/server.js" || reject "server.js doesn't parse"
tree=$(cut -c1-7 "$rel/.tree")
# Copy saves commit to the repo and every commit deploys: skip the restart when api/ didn't change.
if [ -f "$root/current/.tree" ] && cmp -s "$rel/.tree" "$root/current/.tree"; then
  rm -rf "$rel"
  echo "api unchanged ($tree)"
  exit 0
fi
"$root/bin/backup" predeploy "$tree" || echo "warning: predeploy backup failed" >&2
prev=$(readlink -f "$root/current" 2>/dev/null || true)
switch() { ln -sfn "$1" "$root/current.tmp" && mv -T "$root/current.tmp" "$root/current"; }
healthy() {
  for _ in $(seq 1 20); do
    curl -fsS "http://127.0.0.1:$port/api/health" >/dev/null 2>&1 && return 0
    sleep 0.5
  done
  return 1
}
switch "$rel"
# The first deploy registers the process (from the tree's copy of deploy/ecosystem.config.cjs).
if pm2 describe "$app" >/dev/null 2>&1; then
  pm2 restart "$app" --update-env >/dev/null
else
  pm2 start "$root/ecosystem.config.cjs" --only "$app" >/dev/null && pm2 save >/dev/null
fi
if ! healthy; then
  if [ -n "$prev" ] && [ -d "$prev" ]; then switch "$prev"; pm2 restart "$app" --update-env >/dev/null; fi
  rm -rf "$rel"
  echo "api deploy rejected: $tree didn't answer /api/health; back on $(basename "${prev:-none}")" >&2
  exit 1
fi
find "$root/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -5 | xargs -r rm -rf
echo "api deployed $(basename "$rel") ($tree)"
