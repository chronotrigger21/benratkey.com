# Deploying benratkey.com

Static files served by nginx on the Oracle VPS (`ssh oracle`, 192.9.135.45), deployed the way Bit by
Bit is: CI pipes a tarball of `dist/` over SSH to a key pinned to a forced command. The API (step 4
of `docs/build-plan.md`) and production (step 7) aren't set up yet; see "Later" at the end.

| | Staging | Production (at launch) |
|---|---|---|
| Address | https://next.benratkey.com (password, never indexed) | https://benratkey.com |
| Deploys from | every push to `reboot` that passes CI | every push to `main` that passes CI |
| Build | `SITE_ENV=staging`: copy slots show as dashed boxes, `noindex`, a build stamp | `SITE_ENV=production`: refuses empty required slots |
| Tree on the VPS | `/var/www/benratkey-next/` | `/var/www/benratkey/` |
| nginx site | `benratkey-next` | `benratkey` |
| Deploy key secret | `STAGING_SSH_KEY` | `PRODUCTION_SSH_KEY` |

Both trees hold `bin/receive` (a copy of `deploy/receive.sh`), `releases/`, `current` (a symlink to
the live release) and `ENV` (`staging` or `production`).

## How a deploy works

1. CI (`.github/workflows/ci.yml`) runs the unit tests, builds with `SITE_ENV=staging`, and runs the
   Playwright smoke test against that build.
2. It pipes `tar -czf - dist/` over SSH. The deploy key's line in `~ubuntu/.ssh/authorized_keys` is
   `restrict,command="/var/www/benratkey-next/bin/receive" ssh-ed25519 …`, so the key can only run
   that script.
3. `receive` unpacks into `releases/<timestamp>`, checks for `index.html`, `404.html` and a
   `build.json` whose `env` matches the tree's `ENV` (so a staging build can never land in
   production, or the reverse), repoints `current` in one step, and keeps the five newest releases.
4. CI fetches `https://next.benratkey.com/build.json` (the one path outside the password) and checks
   it names the commit it just built.

GitHub secrets: `STAGING_SSH_KEY` (private half of the staging deploy key), `VPS_KNOWN_HOSTS` (the
VPS's host key lines), `VPS_HOST` (192.9.135.45). Until `STAGING_SSH_KEY` exists, CI skips the
deploy with a warning.

## Roll back

```
ssh oracle
ls /var/www/benratkey-next/releases
ln -sfn /var/www/benratkey-next/releases/<older> /var/www/benratkey-next/current.tmp \
  && mv -T /var/www/benratkey-next/current.tmp /var/www/benratkey-next/current
```

The next push deploys over it again.

## By hand

To deploy from masamune without CI (the normal SSH key, so the guardrail asks first):

```
SITE_ENV=staging npm run build
tar -C dist -czf - . | ssh oracle /var/www/benratkey-next/bin/receive
```

## First-time setup: staging

Each step changes the VPS or DNS, so each one needs Ben's OK.

1. **DNS** (Ben, at Tiger Technologies): an `A` record for `next.benratkey.com` → `192.9.135.45`.
   No `AAAA`: the VPS has no IPv6. Check with `dig +short next.benratkey.com`.

2. **The tree**, with the receive script:
   ```
   scp deploy/receive.sh oracle:/tmp/benratkey-receive
   ssh oracle 'sudo mkdir -p /var/www/benratkey-next/{bin,releases} \
     && echo staging | sudo tee /var/www/benratkey-next/ENV >/dev/null \
     && sudo install -m 755 /tmp/benratkey-receive /var/www/benratkey-next/bin/receive \
     && sudo chown -R ubuntu:ubuntu /var/www/benratkey-next && rm /tmp/benratkey-receive'
   ```

3. **The password** (Ben runs this himself on the VPS; `openssl` prompts for the password twice, so
   it never passes through Claude or the shell history). Any username works:
   ```
   hash=$(openssl passwd -6) && printf 'ben:%s\n' "$hash" | sudo tee /etc/nginx/benratkey-next.htpasswd >/dev/null
   sudo chown root:www-data /etc/nginx/benratkey-next.htpasswd && sudo chmod 640 /etc/nginx/benratkey-next.htpasswd
   unset hash
   ```
   The `&&` matters: if the two passwords don't match, nothing is written (a bare `ben:` line would be
   a user with an empty hash). Check with `sudo cat` that the line reads `ben:$6$…`. nginx rereads the
   file on every request, so changing the password needs no reload.

4. **nginx**:
   ```
   scp deploy/nginx-benratkey-next.conf deploy/benratkey-security-headers.conf deploy/benratkey-next-headers.conf oracle:/tmp/
   ssh oracle 'sudo cp /tmp/benratkey-security-headers.conf /tmp/benratkey-next-headers.conf /etc/nginx/snippets/ \
     && sudo cp /tmp/nginx-benratkey-next.conf /etc/nginx/sites-available/benratkey-next \
     && sudo ln -s /etc/nginx/sites-available/benratkey-next /etc/nginx/sites-enabled/benratkey-next \
     && sudo nginx -t && sudo systemctl reload nginx'
   ```

5. **The certificate**, once DNS resolves: `sudo certbot --nginx -d next.benratkey.com --redirect`.

6. **The deploy key**, made on masamune in `/tmp` (RAM-backed), installed, stored as a GitHub secret,
   then destroyed locally:
   ```
   ssh-keygen -t ed25519 -C benratkey-next-deploy -N '' -f /tmp/benratkey-next-deploy
   ssh oracle 'cp -p ~/.ssh/authorized_keys ~/.ssh/authorized_keys.bak-$(date +%F) && cat >> ~/.ssh/authorized_keys' \
     <<<"restrict,command=\"/var/www/benratkey-next/bin/receive\" $(cat /tmp/benratkey-next-deploy.pub)"
   gh secret set STAGING_SSH_KEY < /tmp/benratkey-next-deploy
   gh secret set VPS_HOST --body 192.9.135.45
   grep '^192\.9\.135\.45 ' ~/.ssh/known_hosts | gh secret set VPS_KNOWN_HOSTS
   shred -u /tmp/benratkey-next-deploy /tmp/benratkey-next-deploy.pub
   ```

7. **Check it**: push to `reboot` (or re-run the latest CI run). The deploy step should print
   `deployed <timestamp> to staging`, the check step `staging is on <sha>`, and the browser should ask
   for the password.

If `deploy/receive.sh` changes, copy it to `/var/www/benratkey-next/bin/receive` again by hand (step
2's `scp` and `install`). CI can't update it.

## Dependabot before launch

GitHub reads `.github/dependabot.yml` only from the default branch, `main`, which keeps the 2023 site
until launch. This repo's copy sets `target-branch: reboot`, so it starts working once that one file
is also on `main` (a push to `main`, so Ben's call). Dependabot's security alerts and security-fix PRs
only look at `main`'s manifests whatever this file says, so until launch they don't cover `reboot`;
the weekly version updates do. At launch, drop both `target-branch` lines.

## Later

- **The API** (step 4): Node + SQLite under PM2 on the next free port (`pm2 ls`), `location /api/`
  proxied in both nginx sites, its own database for staging, and a nightly backup like Mosswick's
  `backup-mosswick.sh`.
- **The version archive** (step 6): it repeats three.js in many sketch folders. Store each copy once on
  the server and share the archive between releases, so a normal deploy uploads only what changed.
- **Production** (step 7): the `/var/www/benratkey` tree with `ENV` = `production`, its own deploy key
  (`PRODUCTION_SSH_KEY`), `nginx-benratkey.conf` (tested on the VPS's address before DNS moves), a
  `main` deploy job, the Ghost redirects, and `www` → bare domain.
