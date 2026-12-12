# benratkey.com reboot

Ben is rebuilding his personal website, benratkey.com, from scratch with Claude Code. It replaces a sparse Ghost blog. There is no CMS: the site is hand-built and self-hosted like his other apps (nginx, PM2 and certbot on his Oracle Cloud VPS; no Docker).

Read these before doing anything:

- `docs/brief.md`: goals, audience, taste profile, design principles, content inventory, and the concept list
- `docs/sketch-round-1.md`: round 1's plan (28 home-page sketches, done)
- `docs/sketch-round-1-results.md`: Ben's verdict on every sketch, verbatim, plus a summary
- `docs/sketch-round-2.md`: the **approved** round 2 plan (settled with Ben on 2026-12-08); `docs/round-2-draft.md` is the superseded draft, kept for the record
- `docs/sketch-round-2-results.md`: Ben's verdict on round 2, verbatim, plus a summary
- `docs/sketch-round-3.md`: the **approved** round 3 plan (settled with Ben on 2026-12-10)
- `docs/sketch-round-3-results.md`: Ben's verdict on round 3, verbatim, plus a summary
- `docs/build-plan.md`: the **approved** build plan (settled with Ben on 2026-12-11): structure, tooling, hosting, content, the admin app, pop-up and section design loops, order of work, launch checklist and the after-launch list

## Where we are

Phases: brainstorm (done) → taste sampler (done) → sketch round 1 (done, tagged `sketch-round-1`) → **round 2: a performance spike plus 15 fuller prototypes (all built, including four mainland shapes r2-12 to r2-15 added 2026-12-09; renderer chosen: WebGL; rated 2026-12-10, see `docs/sketch-round-2-results.md`)** → **round 3: combine the winners (approved 2026-12-10, see `docs/sketch-round-3.md`; all 7 built; rated 2026-12-11, see `docs/sketch-round-3-results.md`: winners r3-01 world, r3-03 lobes mainland, r3-06 pop-up folder pages, r3-02 Gazette)** → **build for real: planned 2026-12-11, see `docs/build-plan.md`. Step 1, the scaffold: done 2026-12-11; staging is live at https://next.benratkey.com (password in Ben's hands) and every push to `reboot` that passes CI deploys there. Step 2, the world: done 2026-12-11 (r3-03 on real paths, peel at 0.75×, the mainland grown at build time on seed 64, Ben's pick, the `grow` egg, the plain fallback pages; the Pixel bench passed with a flat 60 fps in both tiers; `docs/build-step-2.md`). Step 3, the pop-up folder framework: built 2026-12-11 (`docs/build-step-3.md`): the pop-up folder on real paths, the model format, the workbench at http://masamune:8472/popups/workbench/, and the gallery's Pop-ups groups. The Memex pop-up: done 2026-12-11 (06, the reading room, is `site/world/popup/models/memex.js`; the loop's history is in `docs/popups/memex.md`). Step 4, the API and the admin app: part 1 built 2026-12-11 (`docs/build-step-4.md`: the login and the Copy tab, live on staging since 2026-12-12 as PM2 `benratkey-api-next` on port 3006; it waits for Ben's password hash and GitHub token). The Monoco pop-up: done 2026-12-12 (06, the lighthouse in night blue, is `site/world/popup/models/monoco.js`; the loop's history is in `docs/popups/monoco.md`).**

Infrastructure: work is on the branch `reboot`, pushed to the public GitHub repo `chronotrigger21/benratkey.com` (Ben approved this on 2026-12-09; round 1 is tagged `sketch-round-1`). Pushes to `reboot` are fine; `main` and any deploy still need Ben's OK. Pushes to `reboot` deploy to `next.benratkey.com` (password-protected), which Ben approved in the build plan. Any further VPS change (nginx, certbot, PM2, `deploy/receive.sh`, keys) and anything touching production still needs his OK. The gallery (`sketches/index.html`) is served tailnet-only at http://masamune:8472/ by the user unit `benratkey-sketches` (`tools/benratkey-sketches.service`). `tools/build-gallery.mjs` screenshots sketches into the gallery; `sketches/_shared/BUILDER.md` holds the conventions every builder subagent follows.

## Working on the site

- `npm run dev`: Vite on http://masamune:5173 (tailnet). A plugin renders the same pages as the build, on request.
- `npm run build`: `vite build` bundles `site/entries/*.js`, then `tools/prerender.mjs` writes one HTML file per route (`tools/prerender/routes.mjs`) into `dist/`, plus `robots.txt` and `build.json`. `SITE_ENV` is `staging` (default) or `production` (refuses empty required slots).
- **The world** is `site/world/` (ported from `sketches/r3-03-mainland-lobes`; `sketches/r3-01-world/FORKING.md` is still the map of its modules). Its data comes from `content/` at build time through the Vite virtual module `virtual:world-data` (`tools/prerender/world.mjs`): the projects (`content/projects/<slug>.yaml`, in `added` order), the island cards (`content/world.yaml`), the copy, and the mainland grown on `world.mainland.seed`. `site/boot.js` (a classic script in `<head>`) picks the world or the plain page before first paint; `?nogl` forces the plain page. Dev hooks, off in production: `?debug`, `?bench`, `?seed=N`, `?n=N`, `?popups=stand-ins`. `tools/seed-sheet.mjs` rebuilds the seed contact sheet.
- **Pop-ups:** a project opens the plain kraft folder (`site/world/pages/folder.js`) unless its content file names a model (`popup: <id>` → `site/world/popup/models/<id>.js`), which opens the pop-up folder (`pages/popup.js`, kit in `site/world/popup/`). A model is `export default function model(k)` with no imports (`k` is `popup/parts.js`; keep it backward compatible). Concepts live in `sketches/popups/<project>/<nn-name>/` (`model.js`, `notes.md`; conventions in `sketches/_shared/BUILDER.md`). `npm run workbench` checks them and rebuilds the workbench (http://masamune:8472/popups/workbench/); `node tools/build-gallery.mjs --only <project>/<nn-name>` shoots them into the gallery.
- Templates are plain JS in `site/pages/` using the escaping `html` tag from `tools/prerender/html.mjs`. Copy lives in `content/*.yaml`; a field whose comment starts `required ·` or `optional ·` is a copy slot, and the rest of the comment is its prompt. Render it with `slot(ctx, 'file.key')`. `npm run slots` lists them.
- `npm test`: Vitest (`test/unit/`), including growth (same seed and list → same island; built plots never move). Smoke test of the built site: `tools/smoke-masamune.sh` here (uses the persistent headless Chromium), `npm run test:smoke` in CI. `npm run preview` serves `dist/` the way nginx does (no SPA fallback).
- **The API and the admin app:** `api/` (its own `package.json`; Node + `node:sqlite`, `yaml` only) serves `/api/`; `/admin/` is the admin app (`site/admin/`). Locally, `npm run api` (local mode: reads and writes `content/` on disk, password `local-dev-password`) plus `npm run dev`, then http://masamune:5173/admin/. Copy saves on the VPS commit to `reboot` through the GitHub API.
- Deploys and the VPS: `deploy/DEPLOY.md`.

Ben isn't in a hurry and has plenty of usage, so wide exploration is deliberate. In the build phase, the design loops (the pop-ups, and the section round) still explore widely: three concepts per pop-up, two or three per section, every one kept.

## Rules that always apply

- **Ben writes every word of real copy.** Never write prose in his voice. Wherever copy goes, put a visible copy slot: a dashed box with a short, sparse prompt, such as "One line: who you are". Labels, navigation words, project names, and post titles are fine to fill in.
- **Use real content names**, not lorem ipsum: real project names and real blog post titles from `docs/brief.md`.
- **Keep every version.** Never overwrite a sketch. A new idea is a new folder. The archive feeds the site's colophon later. In the build phase, `sketches/` is frozen: the real site's code lives in `site/` and copies from it, and new pop-up and section concepts go in `sketches/popups/` and `sketches/sections/` (the workbench build in `sketches/popups/workbench/` and the gallery files are tooling, regenerated as needed).
- **Cleverness vs. usability:** an original, unorthodox site is the whole point, but navigation should stay intuitive. Treat this as a loose guideline, not a hard rule. If a sketch is deliberately high-friction to test an idea, say so in its notes.
- Respect `prefers-reduced-motion`. Every sketch must work on a phone (Ben browses on a Pixel) and on desktop.
- Ask Ben before anything hard to undo: deleting files, pushing, changing DNS, or deploying anything public.
