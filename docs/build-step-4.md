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

## Done (part 2: the Telegram tab)

Planned and approved by Ben on 2026-12-11 (all ten choices as proposed), built the same day.

- **`api/telegram-text.js`** (no imports; the admin app bundles it) and **`api/telegram.js`** (adds
  the file format, with `yaml`): one module for the API, the admin app and the build, so the charge
  is counted the same way everywhere.
  - **The charge:** a word is a run of non-space characters with a letter or digit in it, so a link
    is one word, "well-known" is one, a lone "—" is none. 1 to 200 words, and at most 2,000
    characters. The place line is one line of up to 80 characters; projects are up to 10 slugs.
  - **Plain text:** line breaks kept (one blank line at most), bare `http(s)://` links become links
    at build time, no Markdown.
  - **The file**, as the plan gives it, plus `edited:` (added by an edit) and `projects:` (the
    "Connected to" links): `content/wire/<year>/<YYYY-MM-DDTHHMM>.md`, `-2`, `-3`… when a minute is
    taken. `sent` is the server's clock in the time zone the phone reports, with its offset; the
    year folder and file name use that local time. An edit keeps `sent` and the file name.
  - **Numbers** run in order of `sent` (the moment, across zones and years; ties by file name),
    from 1, worked out every time: deleting a telegram moves the later ones down. Links use the
    file name, never the number.
- **The API:** `GET/POST/PUT/DELETE /api/admin/wire`, behind the login (403 `login: true`, never
  401) and the Origin check. Each send, edit and delete is one commit to `COPY_BRANCH` (`reboot`):
  `Telegram: 2026-12-11T1432`, `Telegram (edited): …`, `Telegram (deleted): …`. A stale edit or
  delete is a 409; an edit that changes nothing commits nothing. Files that don't parse are listed
  apart, so they can be deleted from the tab. On GitHub the list costs two calls (content/'s
  listing gives wire/'s tree SHA, then one recursive tree), and file texts are cached in memory by
  blob SHA, so a long Wire costs one call per new or changed telegram.
- **The Telegram tab:** the text box with the live charge and a gauge (red and Send disabled over
  200), the place line (it remembers the last one), project chips, and a live preview of the slip
  (r3-02's form: No., charge, filed, from). The draft is kept in localStorage until it's sent.
  Below: every telegram as its slip, newest 30 first, with Edit (in place) and Delete (confirms,
  and says later numbers move down). After each change the list renumbers locally, with no reload.
- **The build:** `tools/prerender/wire.mjs` loads `content/wire/**` into `content.wire` (through
  `loadContent`), numbered and charged. **A bad file stops the build** in every environment: broken
  front matter, an unknown field, a file name that doesn't match `sent`, a charge over 200, or an
  unknown project. `build.json` counts the telegrams.
- **`/writing/wire/`:** a plain stand-in page (the slips, newest first) so telegrams show on
  staging about 3 minutes after they're sent. Step 5 replaces it with the Gazette's Wire page.
- In dev, a change under `content/wire/` reloads only `/writing/wire/`, not the admin app.
- Tests: `test/unit/telegram.test.js` (the charge, links, times across DST and odd offsets, the
  file, numbering, the build's loader, the stand-in page, every route, both sources); a smoke test
  of the tab with the API mocked (the limit, the preview, the draft surviving a reload, send, edit,
  delete). Run end to end locally against the real API in local mode too.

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
2. ~~The Telegram tab~~ (done 2026-12-11, part 2 above).
3. The Wire's real pages land with the Gazette (step 5), from `content.wire`, replacing the
   `/writing/wire/` stand-in. "Connected to" in a project's Notes tab comes with them.
4. The nightly SQLite backup is already running (part 1's VPS setup).
