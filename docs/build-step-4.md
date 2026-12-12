# Build step 4: the API and the admin app

Step 4 of `docs/build-plan.md`. Started 2026-12-11, right after the Memex pop-up was approved.

## Done (part 1: the login and the Copy tab)

- **`api/`**: a small Node 24 service, plain `node:http` and `node:sqlite`, with `yaml` as its one
  dependency and its own `package.json` and lockfile (Mosswick's conventions, in plain JS).
  - `server.js` (settings from the environment or `BR_ENV_FILE`), `app.js` (the routes), `auth.js`,
    `db.js`, `slots.js`, `source.js`, `hash-password.js`.
  - **The login** (decision 10): one account; the password stored only as a scrypt hash
    (`ADMIN_PASSWORD_HASH`, made with `node api/hash-password.js`, at least 16 characters); 90-day
    sessions in an HttpOnly, Secure, SameSite=Strict cookie scoped to `/api/admin`, stored hashed;
    5 failed tries per address per 15 minutes and 30 per hour overall (addresses stored salted and
    hashed). POST and PUT must carry the site's own `Origin`.
  - **The Copy tab's API**: lists every slot in `content/**/*.yaml` with each file's blob SHA, and
    saves one value as one commit through the GitHub contents API (`Copy: projects.memex.story`).
    A save whose SHA isn't current is refused (409), so a stale page never overwrites newer words.
  - **Editing a value in place**: the `yaml` library can't round-trip these files (it re-spaces
    comments and reflows flow lists), so `setSlot` splices the new value into the file's own text,
    keeps the comment (the prompt), writes multi-line values as `|-` blocks, and then re-parses: if
    anything but that one value changed, it refuses. Tests run it over every slot of every file.
  - Local mode (`CONTENT_SOURCE=local`) reads and writes `content/` on disk, for dev and tests.
- **`/admin/`**: a prerendered shell (`site/pages/admin.mjs`, never indexed, robots.txt already
  disallows it) and the app (`site/admin/app.js`, `site/styles/admin.css`), phone first.
  - Log in; tabs Copy, Telegram (later in step 4) and Guestbook (step 6).
  - Copy: slots page by page (site-wide, the world, then each project), empty ones first; the
    prompt, a required/optional chip, a text box, a character count, a preview of how the slot will
    read on the site (or the dashed prompt when empty), Save, and the commit it made. "Empty only"
    hides the filled ones. A 409 offers Reload; leaving with unsaved edits asks first.
  - Installable: `manifest.webmanifest` and two icons (`tools/admin/icon.svg`, rendered by
    `tools/admin/icons.mjs`). No service worker: the app is useless offline anyway.
- **Deploy files** (`deploy/receive-api.sh`, `deploy/ecosystem.config.cjs`,
  `deploy/backup-benratkey-api.sh`, the `location /api/` block in `nginx-benratkey-next.conf`), the
  CI step that ships `api/` with its own key, and the setup steps in `deploy/DEPLOY.md`, "The API
  (staging)". Set up on the VPS on 2026-12-12.
- Tests: `test/unit/api.test.js` (slots, passwords, the routes, the GitHub client); a smoke test of
  `/admin/` with the API mocked. `npm run dev` passes `/api/` to `npm run api`.

## Choices made on the way

- The API ships separately from the static site (its own tarball, key and forced command), so the
  static deploy and its web root stay exactly as they were, and API code never sits in the web root.
- Every Copy save is a commit, and every commit to `reboot` deploys; the API's receive script skips
  the restart when `api/`'s tree hash hasn't changed, so saving copy never bounces the API.
- Commits come from the token's owner (Ben), so his words are committed as him.
- Port 3006 for staging's API, 3007 reserved for production (3001 to 3005 and 8082 are taken).

## Next

1. ~~The VPS setup~~ (done 2026-12-12 with Ben's OK: the tree, the settings, nginx's `/api/`, the
   deploy key, the 08:09 UTC backup). Ben's two secrets remain (`deploy/DEPLOY.md`, "The API
   (staging)", step 3: the password hash and the GitHub token).
2. The Telegram tab (later in this step): the 200-word charge, a commit per telegram to
   `content/wire/<year>/`, editing and deleting.
3. The Wire's build side lands with the Gazette (step 5).
