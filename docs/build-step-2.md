# Build step 2: the world

Claude's build notes for step 2 of `docs/build-plan.md`, written 2026-12-11. What was ported, what changed on the way, and what's still open.

## What's done

- **r3-03 on real paths.** `site/world/` is `sketches/r3-03-mainland-lobes/js/` (r3-01's world with the lobed mainland) moved into the build. Hash routes became real paths, and every path is a prerendered HTML page:
  - `/`, `/projects/`, `/writing/`, `/guestbook/`, `/about/`, `/contact/`, `/friends/`, `/colophon/`
  - `/projects/<slug>/` (Story) and `/projects/<slug>/screenshots/`, `/how-its-built/`, `/notes/`
  - 49 pages in all. Each carries the world's shell and a plain page; `site/boot.js` picks one before first paint.
- **The peel at 0.75×** (`site/world/flip.js`, `PEEL_SPEED`): 1.67 s going under and 1.47 s surfacing, up from 1.25 s and 1.1 s. Under reduced motion it's still the 320 ms crossfade. The `?debug` speed slider now multiplies the new pace.
- **The mainland grows at build time.** `tools/prerender/world.mjs` grows it from `content/projects/` on the seed in `content/world.yaml` and hands it to the browser in `virtual:world-data` (about 14 kB gzipped). `grow.js` only loads in the browser for previews. One shape on every device: lobes no longer lean toward the screen's long axis.
- **The `grow` egg** (dev mode, console; listed by `ls -a` as `.grow`): `grow` adds one imagined project, `grow 30` fills to 30, `grow reset` puts the real island back. New land rises out of the sea. Nothing is saved.
- **The plain pages** (`site/pages/world.mjs`, `site/styles/plain.css`): parchment, kraft cards, the chart as paper tags, each project's folder as tabs. Shown without JavaScript, without WebGL 2, if the world fails to start, or with `?nogl`.
- **The seed contact sheet**: `sketches/seeds/` (http://masamune:8472/seeds/), made by `tools/seed-sheet.mjs`.
- **Content files:** `content/projects/<slug>.yaml` (10 projects) and `content/world.yaml` (the intro line, the island cards, the console's motd and whoami, the seed). Every sentence is a copy slot.
- **Tests:** growth (same seed and list give the same island; adding a project never moves a built plot; at least 3 plots stay empty), world data, routes, and a smoke test that loads every path's plain page and starts the world on five paths.
- **The production CSP** (no inline scripts or styles) now also applies in `npm run preview` and the smoke test. The sketches' inline `style="…"` attributes were moved into JavaScript.

## Choices made on the way (Ben may want to change these)

- **The 10 projects' `added` dates** decide growth order (never shown). Most are the GitHub repo's creation date. Home server uses boxdash's repo; Time Travel has no repo, so its date (2026-08-11) is the day Ben made the skill.
- **Landmarks for the new projects:** Home server got the server hut (the cut AI agent's). Bit by Bit and Lyra's World got the generic workshop. The pop-up loop is the natural place to give them their own.
- **The folder has a fourth tab, Notes**, as the build plan's paths list it. Its copy slot is optional; "connected to" links will appear there later.
- **Each project file has six copy slots:** `summary` and `story` (required), and `audience`, `shots`, `built`, `notes` (optional). The summary feeds the Projects list on the plain page and link previews.
- **`/writing/` is a world path for now**: the Writing island and its card. Step 5 replaces it with the Gazette and decides the hand-off. Its post titles aren't links yet.
- **Island cards:** placeholder items with nowhere to go say "not built yet" when tapped (only GitHub, on Contact, is a link). "Now" was dropped from About, since decision 15 skips /now.
- **Dev hooks are off in production** (`?debug`, `?bench`, `?seed`, `?n`). `?mode=dev`, `?tier`, `?amb`, `?nogl` and the console eggs work everywhere.
- **Storage keys** are `brc:*` (mode, tier, flip, console history, hits).

## The seed (2026-12-11): 64

Ben marked seed 64 ★ and the other eleven ✗ on the contact sheet (`sketches/seeds/notes.md` has his picks verbatim); it's `mainland.seed` in `content/world.yaml`. With the ten real projects it's the starting island plus one arm: 2 pieces of land, 17 plots. At 18 projects a bulge arrives, and at 30 two more arms (3 and 5 pieces of land; 23 and 36 plots).

## The bench on Ben's Pixel (2026-12-11): passed

Ben ran https://next.benratkey.com/?bench on his Pixel 10a (Chrome 158, 411×785 at DPR 2.625, 60 Hz) against staging at c76fb9f: 3 runs per tier, about 700 frames each. The raw runs are the last six lines of `bench-results/results.jsonl` (no bench server on staging, so they came back through Copy).

| Tier | p50 | p95 | p99 | mean | max | Frames > 16.7 / > 33.3 |
|---|---|---|---|---|---|---|
| full (median of 3) | 16.7 | 16.8 | 16.8 | 16.7 | 33.3 | 1 / 0 |
| lite (median of 3) | 16.7 | 16.8 | 16.8 | 16.7 | 33.4 | 1 / 0 |

- **A flat 60 fps in both tiers, in every phase** (idle, glide, land, the switch to dev mode, the dev glide, the switch back to paper). 16.8 is the frame timer's jitter around 16.7, as in the round 2 bench, so this meets the p95 ≤ 16.7 ms target. The lite tier works, but the Pixel doesn't need it.
- **One frame in each run drops, always at the switch to dev mode** (`toDev`; one lite run had none): a single 33 ms frame, probably the first use of the dev materials or the console being built. Nobody will see it. If it ever matters, warm those up beforehand (`renderer.compile` on the dev scene).
- The display ran at 60 Hz, as every device did in round 2. Smooth Display wasn't tested here; in round 2 the Pixel still measured 60 Hz with it on, with the same numbers.

## Shortcuts

- **three.js is the bulk of the world's main chunk** (about 190 kB gzipped, as in the sketch). `import * as THREE` keeps the whole library; trimming it is a later optimization.
- **The world's JavaScript arrives in two hops:** the tiny entry checks WebGL 2, then imports the world. A `modulepreload` for the world chunk would save a round trip.
- **Tested headless** (SwiftShader, which always drops to the lite tier) **and on Ben's Pixel** (the bench above). No other phones yet.
- Everything the sketches listed as shortcuts still applies (`sketches/r3-01-world/notes.md`, `sketches/r3-03-mainland-lobes/notes.md`), except the per-device lobes, which are gone.
