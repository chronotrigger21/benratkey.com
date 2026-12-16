# Deploying benratkey.com

Static files served by nginx on the Oracle VPS (`ssh oracle`, 192.9.135.45), deployed the way Bit by
Bit is: CI pipes a tarball of `dist/` over SSH to a key pinned to a forced command. The API (`api/`)
deploys the same way with its own key; see "The API (staging)". Production (step 7) isn't set up
yet; see "Later" at the end.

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

## The API (staging)

`api/` is a small Node + SQLite service (no framework; `yaml` is its one dependency) for the admin
app at `/admin/`: the login and the Copy and Telegram tabs, later the Guestbook tab. On the VPS:

| | Staging |
|---|---|
| Tree | `/var/www/benratkey-api-next/` (`bin/`, `releases/`, `current`, `shared/`, `backups/`) |
| Process | PM2 `benratkey-api-next`, `node server.js`, 127.0.0.1:**3006** (`deploy/ecosystem.config.cjs`) |
| Settings and secrets | `shared/.env` (mode 600), read through `BR_ENV_FILE`; the keys are listed at the top of `api/server.js` |
| Database | `shared/benratkey.db`: login sessions and attempts for now (Ben's words live in git) |
| nginx | `location /api/` in `benratkey-next`, behind the staging password |
| Deploy key secret | `STAGING_API_SSH_KEY`, forced command `bin/receive-api` |
| Backups | `bin/backup` (`deploy/backup-benratkey-api.sh`): nightly at 08:09 UTC, and before each deploy |

**How a deploy works.** After the static deploy, CI runs `npm ci --omit=dev --prefix api`, writes
api/'s git tree hash to `api/.tree`, and pipes a tarball of `api/` to the API key. `receive-api`
skips everything when the tree hash matches the live release (every Copy save is a commit, and most
commits don't touch `api/`). Otherwise it snapshots the database, switches `current`, restarts the
process (starting it on the first deploy) and checks `/api/health`; if the new release doesn't
answer within 10 seconds, it switches back. It keeps five releases.

**Saving copy.** A Copy-tab save commits one file to `reboot` through the GitHub contents API, as
Ben (the token's owner). That push runs CI, which deploys it to staging in about 3 minutes. If the
file changed since the page loaded, the save is refused (409) and the app asks Ben to reload. After
launch, `COPY_BRANCH` and the Save to staging / Publish choice change this (build plan).

**Sending a telegram** works the same way: each send, edit and delete is one commit of one file in
`content/wire/<year>/` to `COPY_BRANCH`, as Ben, and staging shows it at `/writing/wire/` about 3
minutes later. It needs nothing new on the VPS: the token's Contents permission covers the tree and
blob reads and deletes, and nginx already passes `DELETE` through `/api/`.

**Locally:** `npm run api` (local mode: reads and writes `content/` on disk, password
`local-dev-password`, database in `/tmp`) and `npm run dev`; Vite passes `/api/` through. Then
http://masamune:5173/admin/. Saves in local mode change your working tree; nothing is committed.

### First-time setup

Each step changes the VPS or GitHub, so each one needs Ben's OK. Steps 1, 2 and 4 to 6 were done on
2026-12-12 (the nginx site's backup: `/etc/nginx/benratkey-next.bak-2026-12-12`); step 3 is Ben's.

1. **The tree** (from masamune):
   ```
   scp deploy/receive-api.sh deploy/backup-benratkey-api.sh deploy/ecosystem.config.cjs oracle:/tmp/
   ssh oracle 'sudo mkdir -p /var/www/benratkey-api-next/{bin,releases,shared,backups} \
     && sudo chown -R ubuntu:ubuntu /var/www/benratkey-api-next \
     && cd /var/www/benratkey-api-next && echo benratkey-api-next > PM2_NAME \
     && install -m 755 /tmp/receive-api.sh bin/receive-api && install -m 755 /tmp/backup-benratkey-api.sh bin/backup \
     && install -m 644 /tmp/ecosystem.config.cjs ecosystem.config.cjs \
     && rm /tmp/receive-api.sh /tmp/backup-benratkey-api.sh /tmp/ecosystem.config.cjs'
   ```

2. **The settings**, without the two secrets (the salt is made on the VPS and never printed):
   ```
   ssh oracle 'cd /var/www/benratkey-api-next/shared && umask 077 && cat > .env <<EOF
   BR_ENV=staging
   PORT=3006
   BR_DB=/var/www/benratkey-api-next/shared/benratkey.db
   BR_ORIGINS=https://next.benratkey.com
   GITHUB_REPO=chronotrigger21/benratkey.com
   COPY_BRANCH=reboot
   IP_SALT=$(openssl rand -hex 32)
   EOF'
   ```

3. **The two secrets** (Ben, so neither passes through Claude):
   - The password hash: on masamune, `node api/hash-password.js` asks for the password twice and
     prints one `ADMIN_PASSWORD_HASH=…` line.
   - The GitHub token: github.com → Settings → Developer settings → Fine-grained tokens → Generate:
     repository access **only `chronotrigger21/benratkey.com`**, permission **Contents: Read and
     write** (Metadata: Read comes with it), an expiry you'll remember to renew.
   - Add both lines to the file: `ssh oracle`, then `nano /var/www/benratkey-api-next/shared/.env`,
     with `GITHUB_TOKEN=…` and the `ADMIN_PASSWORD_HASH=…` line. Then `pm2 restart
     benratkey-api-next` (it reads the file at start).
   - Until then the API still runs: the login answers "isn't set up" without the hash, and the Copy
     tab says so without the token.

   - **The Guestbook's push** (step 6, optional): `NTFY_TOPIC=<a long, unguessable topic>` in the
     same file (a topic of its own, not boxdash's), then `pm2 restart benratkey-api-next`, and
     subscribe to the topic in the ntfy app. Each new entry pushes its name, place, piece and
     words; a tap opens `/admin/#guestbook/<id>`. Without the line, nothing is sent.

4. **nginx**: the `location /api/` block in `deploy/nginx-benratkey-next.conf`. Re-copy the site file
   (staging step 4 above), keeping certbot's lines: easiest is to paste the block into
   `/etc/nginx/sites-available/benratkey-next` by hand (`sudo cp -p` it first), then
   `sudo nginx -t && sudo systemctl reload nginx`.

5. **The deploy key**, as for the static site:
   ```
   ssh-keygen -t ed25519 -C benratkey-api-next-deploy -N '' -f /tmp/benratkey-api-next-deploy
   ssh oracle 'cp -p ~/.ssh/authorized_keys ~/.ssh/authorized_keys.bak-$(date +%F) && cat >> ~/.ssh/authorized_keys' \
     <<<"restrict,command=\"/var/www/benratkey-api-next/bin/receive-api\" $(cat /tmp/benratkey-api-next-deploy.pub)"
   gh secret set STAGING_API_SSH_KEY < /tmp/benratkey-api-next-deploy
   shred -u /tmp/benratkey-api-next-deploy /tmp/benratkey-api-next-deploy.pub
   ```

6. **The nightly backup** (`crontab -e` on the VPS), next to Mosswick's and NovaPump's:
   ```
   9 8 * * * /var/www/benratkey-api-next/bin/backup >> /var/www/benratkey-api-next/backups/backup.log 2>&1
   ```

7. **Check it**: re-run the latest CI run. The API step should print `api deployed <timestamp>
   (<tree>)` and `pm2 ls` should show `benratkey-api-next` online. Then open
   https://next.benratkey.com/admin/ (on the Pixel too: Add to Home screen installs it), log in, and
   save a slot: a `Copy: …` commit lands on `reboot` and staging shows it about 3 minutes later.

If `deploy/receive-api.sh`, `deploy/backup-benratkey-api.sh` or `deploy/ecosystem.config.cjs`
change, copy them into the tree again by hand (step 1). CI can't update them.

## Dependabot before launch

GitHub reads `.github/dependabot.yml` only from the default branch, `main`, which keeps the 2023 site
until launch. This repo's copy sets `target-branch: reboot`, so it starts working once that one file
is also on `main` (a push to `main`, so Ben's call). Dependabot's security alerts and security-fix PRs
only look at `main`'s manifests whatever this file says, so until launch they don't cover `reboot`;
the weekly version updates do. At launch, drop both `target-branch` lines.

## Later

- **The API in production** (step 7): `/var/www/benratkey-api`, PM2 `benratkey-api`, port 3007,
  `location /api/` in the production site, its own key, `.env` and database, set up like staging's.
- **The version archive** (step 6): it repeats three.js in many sketch folders. Store each copy once on
  the server and share the archive between releases, so a normal deploy uploads only what changed.
- **Production** (step 7): the `/var/www/benratkey` tree with `ENV` = `production`, its own deploy key
  (`PRODUCTION_SSH_KEY`), `nginx-benratkey.conf` (tested on the VPS's address before DNS moves), a
  `main` deploy job, the Ghost redirects, and `www` → bare domain.
- **The Ghost redirects** (step 5): `deploy/redirects-benratkey.conf` is an nginx `map` (generated by
  `npm run redirects`; a unit test keeps it in step with the posts). Copy it to
  `/etc/nginx/snippets/`, include it at the top of the production site's file (http context, outside
  `server`), and add to its `server`:
  `if ($benratkey_redirect) { return 301 $benratkey_redirect; }` and
  `location ~ ^/content/images/size/w\d+/(?<rest>.+)$ { return 301 /content/images/$rest; }`.
  `tools/serve-dist.mjs` applies the same file, so the smoke test checks it.
- **The email sign-up** (step 5): done on 2026-12-12 with Ben's OK. The CSP's `form-action` allows
  `https://buttondown.com` (`benratkey-security-headers.conf`, which production will share), so the
  Gazette's plain HTML form can post there. The previous snippet is kept on the VPS as
  `/etc/nginx/snippets/benratkey-security-headers.conf.bak-2026-12-12`.
