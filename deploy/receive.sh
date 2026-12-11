#!/bin/bash
# Forced command for a CI deploy key (see deploy/DEPLOY.md). Reads a gzipped
# tarball of dist/ on stdin, unpacks it as a new release and switches to it.
# The key can do nothing else.
#
# The same script serves staging and production: it works on the tree it's
# installed in (<tree>/bin/receive), and refuses a build made for the other
# one (<tree>/ENV holds "staging" or "production"; build.json says which
# target the upload was built for).
set -euo pipefail
root=$(dirname "$(dirname "$(readlink -f "$0")")")
want=$(cat "$root/ENV")
rel="$root/releases/$(date -u +%Y%m%d-%H%M%S)"
mkdir -p "$rel"
reject() {
  rm -rf "$rel"
  echo "deploy rejected: $1" >&2
  exit 1
}
tar -xz -C "$rel" --no-same-owner --no-same-permissions || reject "bad upload"
[ -f "$rel/index.html" ] && [ -f "$rel/404.html" ] || reject "no index.html or 404.html"
got=$(jq -r .env "$rel/build.json" 2>/dev/null) || reject "no build.json"
[ "$got" = "$want" ] || reject "a $got build can't go to $want"
chmod -R a+rX "$rel"
ln -sfn "$rel" "$root/current.tmp"
mv -T "$root/current.tmp" "$root/current"
# Keep the five newest releases for quick rollback.
find "$root/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -5 | xargs -r rm -rf
echo "deployed $(basename "$rel") to $want ($(jq -r .sha "$rel/build.json" | cut -c1-7))"
