# Sketch round 2: approved plan

Approved by Ben on 2026-12-08, one question at a time. It supersedes `round-2-draft.md`, which is kept for the record. Round 1's verdicts are in `sketch-round-1-results.md`.

**Goal:** 11 fuller prototypes, plus a performance spike that picks the renderer for the world, built on evidence. Round 2 still explores. Combining the winners into one site is round 3's job.

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | The Wire | The Wire becomes Ben's **microblog**: short posts (a couple of hundred words or fewer) shown as telegrams. It's part of What Hath God Wrought, no longer a second view of the long posts. It's the baseline in every blog variant. |
| 2 | Sorting the broadsheet | Only **real series** get grouped (Weekly round up, Worldview interviews), each in its own column box. **Recency and length** decide each post's size and position. **Back issues** (past front pages) and **the morgue** (a plain index by date) cover the chronology. **Form labels** (Letter, Review, Dispatch…) versus no labels is one of the things the variants test. No invented subject categories. |
| 3 | Order | The performance spike and the blog variants run **in parallel**. The world prototypes start after Ben sends the Pixel numbers. **Renderer chosen 2026-12-09: WebGL** (see step 0e). |
| 4 | Count | **5 blog variants** (each with a front page, the Wire and one post page) and **6 world prototypes** built in layers. The bench pages don't count and aren't rated. |
| 5 | Performance | The **Pixel 10a** must be smooth: p95 frame time ≤ 16.7 ms during the bench script. Slower devices must stay usable, through an automatic **lighter tier**. Bench devices: the Pixel 10a, Ben's wife's ~3-year-old iPhone, an iPhone SE (2nd gen) and a couple of older Androids. |
| 5b | Reaching the bench | A **temporary bench server on the home network** (`192.168.0.132`), serving only the bench pages and recording each run's results to a file. It runs only for the benchmarking session. The gallery stays tailnet-only. |
| 6 | Paper or dev mode | Every visit **opens in paper mode**. The chosen mode lasts until the tab closes. `?mode=dev` opens straight into dev mode. The console lives inside dev mode. |
| 7 | Project pages | World prototype 1 shows **four project page formats** side by side: Hard 17 opens a manual adapted from r1-16, and Mosswick, Monoco and Memex each open a different papercraft page. Ben's hunch is that the manual belongs to the handheld idea space; this comparison tests that. |
| 8 | Parked ideas | Filed in Monoco, Ideas › Hobby Projects, as three tasks: a handheld-console project (#5340), the pop-up atlas (#5341) and the sketch concepts to recycle (#5342). `sketch-round-1-results.md` stays the full record. Round 1 is tagged `sketch-round-1` in git. |

## Sequence

1. **Batch 1, in parallel:** the performance spike (Track A, step 0) and the 5 blog variants (Track B).
2. **Ben's session:** he runs the bench on each device over the temporary bench server and reviews the blog variants in the gallery. Then the bench server stops.
3. **Renderer decision:** from the numbers, plus Ben's view of how faithful each bench scene looks.
4. **Batch 2:** the 6 world prototypes on the chosen renderer.
5. **Ben reviews batch 2.** His verdicts for the whole round go in `docs/sketch-round-2-results.md`, as in round 1.

Builder subagents run in batches of up to 6 (round 1 hit the 5-hour usage limit at about 9 builder starts; stopped builders resume via SendMessage after the reset).

## Shared rules for round 2

Everything in `CLAUDE.md` and `sketches/_shared/BUILDER.md` still applies: Ben writes every word of copy (copy slots everywhere else), real project names and post titles, phone and desktop, `prefers-reduced-motion`, and **never overwrite a round 1 folder**. Round 2 adds:

- **Fuller than round 1.** Each prototype works across its own pages: links between them work, the back button works, and nothing is a dead end apart from clearly marked placeholders.
- **Routes in the URL.** Each page or island has a URL (a hash or query route is fine on the static gallery server) and survives a reload.
- **Copy slots for every telegram, excerpt and post body.** Dates and word counts on telegrams are placeholders, marked as such in the sketch's notes.
- **Ambience** comes from r1-13's model (season, hour and a daily weather seed), with a debug control to scrub it.
- `sketches/_shared/BUILDER.md` gets a round 2 section with these rules, and the performance rules below for the world prototypes.

## Track A, step 0: the performance spike

**Goal:** find out what costs frames in r1-01 and r1-03, then pick a renderer on evidence.

**0a. Profile the current sketches.** Take Chromium performance traces of r1-01 and r1-03 (headless, with the CPU slowed 4–6×). Suspects: about 2,200 SVG nodes, live `feGaussianBlur` shadows and glow filters, and animated SVG waves. Write the findings into the spike's notes.

**0b. A shared bench harness** (`sketches/_shared/bench/`):
- an on-screen frame-time meter;
- a `?bench` mode that plays a fixed 10–15 s script: a camera glide across the archipelago, a landing on the Projects island, then the paper-to-dev flip and back;
- results: p50, p95 and p99 frame times, frames over budget, device, browser, screen size, device pixel ratio and estimated refresh rate;
- three runs per page per device;
- when served by the bench server, results are sent to it automatically; otherwise they show on screen with a copy button.

**0c. The bench pages.** Each one draws the same fixed scene (the r1-01/r1-03 archipelago and the dev-mode flip), as close in look as the renderer allows:

| Folder | Renderer |
|---|---|
| `r2-bench-baseline` | r1-03 copied as-is, plus the harness, as the baseline. r1-03's own folder is untouched. |
| `r2-bench-svg` | Optimized SVG/DOM: pre-rendered shadows, no live filters, layers moved only with CSS transforms. |
| `r2-bench-canvas` | Canvas 2D: islands cached as offscreen bitmaps, redrawing only what moves. |
| `r2-bench-webgl` | WebGL (three.js, version pinned, orthographic camera): flat-shaded card faces with real or baked shadows. The wireframe comes from edge geometry plus a cheap glow, with no full-screen bloom. |

Each bench page also builds its **lighter tier**: static waves, baked shadows and a simpler dev-mode glow. It switches on automatically when the first few seconds measure too slow, or under `prefers-reduced-motion`, and can be forced with `?tier=lite`. The bench script runs both tiers.

**0d. The temporary bench server** (`tools/bench-server.py`):
- stdlib Python, run by hand for Ben's session only (no systemd unit);
- bound to `192.168.0.132` on its own port;
- serves only the `r2-bench-*` folders and `_shared/`;
- accepts result posts and appends them as JSON lines to `bench-results/results.jsonl`, which is committed as the evidence;
- no root, no firewall or router changes.

**Pre-flight check** before Ben's session: run every bench page in headless Chromium with the CPU slowed down. This is only a rough stand-in. With no GPU here, WebGL falls back to software rendering and looks far worse than it would on a phone.

**0e. The decision.** Pick the renderer that meets the Pixel target with the most headroom, keeps the lighter tier usable on the iPhone SE and the old Androids, and still looks like r1-01/r1-03 to Ben. Record it in this file.

**Decided 2026-12-09: WebGL (three.js r187).** Ben ran the bench on six devices (the Pixel 10a, an iPhone 15, an iPhone SE 2nd gen, a Pixel 1 and a ThinkPad X240; numbers in `docs/perf-spike.md`). WebGL was best or tied on every device and the only renderer to hold 60 fps on both iPhones; optimized SVG crashed on the iPhone 15 and stuttered on the SE; Canvas missed the target on both iPhones. Ben reviewed `r2-bench-webgl` on his Pixel and found no dealbreakers in its look: "We'll tune as we go and polish things along the way." The world prototypes start from `sketches/r2-bench-webgl/`.

In the gallery, the bench pages sit in their own **Bench** section with no ratings.

## Track B: the blog (5 variants, r2-01 to r2-05)

### Shared baseline

Each variant is three linked pages: the **broadsheet** front page, **the Wire** and **one post page**.

- **The broadsheet:**
  - The newest post is the lead.
  - Long posts span more columns; short ones take a single column.
  - Real series sit in column boxes: Weekly round up (3 issues) and Worldview interviews (2).
  - A "Latest from the Wire" element shows the newest 2–3 telegrams.
  - Back issues and the morgue are reachable from the page. Each variant shows at least one back issue, such as a 2021–2023 front page, and the morgue as a plain list of every post by date.
- **The Wire:**
  - About 10 telegram forms, newest first. Each one is a copy slot ("Telegram: one thought, under 200 words").
  - Each form shows its word count as the "charge".
  - Only telegrams the visitor hasn't seen print slowly onto the tape. Older ones are already printed. A small reset control replays the arrival for review.
  - Telegrams have no titles.
- **The post page:** the same post in every variant so they compare fairly: **"advice to my past self"** (Jul 13, 2023). It has its title, date and form label (where the variant uses labels), and the body is a copy slot.
- **Palette and type** start from r1-26: Space Grotesk, oxblood on newsprint, and the desk-green Wire. Ambience shifts the palette between day and night.
- **Navigation:** a way back to benratkey.com (a placeholder), RSS (a placeholder), and links between the three pages.

### What varies

Each variant takes a different mix. These are starting assignments: a builder may adjust one if a combination fights itself, and must say so in its notes.

| Variant | Masthead | Columns | Labels | Latest from the Wire | Back issues | Signature detail |
|---|---|---|---|---|---|---|
| r2-01 Refined | r1-26's, tightened | r1-26's rhythm | Form labels | The masthead ear | A strip of years in the footer | The closest to r1-26: fix its rough edges only |
| r2-02 Dense | Compact, single line | More, narrower columns | None | A strip of tape under the masthead | Folded papers in a stack | The most content above the fold |
| r2-03 Gilded | Large, airy | Fewer, wider columns | Form labels | A sidebar column of slips | Archive index cards | A gilded drop cap with the pointer shimmer from r1-24 |
| r2-04 Evening edition | Changes with the time of day ("Morning/Evening Edition") | r1-26's rhythm | None | A boxed bulletin | A calendar of editions | Ambience drives the palette strongly; "See also" cross-references between posts (from r1-21) |
| r2-05 Display face | Archivo Expanded, Krona One or Dela Gothic One | Mixed widths by length | Form labels | Telegram slips pinned to the page | A stack of editions by year | The Wire also carries an automatic bulletin when a long post is published |

## Track A: the world (6 prototypes, r2-06 to r2-11)

These start after the renderer decision. Every one has:
- the paper/dev toggle, opening in paper mode each visit, with the mode kept until the tab closes and `?mode=dev` supported;
- the frame meter behind `?debug`;
- the lighter tier.

1. **r2-06 World base:**
   - The archipelago, with a larger Projects island whose size and landmarks come from the project list, seeded deterministically (r1-04's generator is the reference). A debug control adds and removes projects to show it growing.
   - Real routes: a URL per island and project page, and a working back button.
   - Four project pages to compare:
     - **Hard 17:** its manual, adapted from r1-16 into this folder, with "Play now" on the cover.
     - **Mosswick:** a paper sheet unfolds from the island, with "Play now" at the top, then the story and the screenshots.
     - **Monoco:** the camera glides down, the landmark grows into a papercraft diorama of the project, and the screenshots stand around it as paper cards.
     - **Memex:** a kraft folder with tabbed sections and screenshots paper-clipped inside (kraft and ink).

   The other projects' islands lead to a placeholder.
2. **r2-07 Base plus ambience:** time of day and weather from r1-13, in both paper and dev mode. A debug scrubber.
3. **r2-08 Base plus the console:** the r1-28 console lives inside dev mode. Its commands drive the world: `ambience`, `open <island>`, `mode`, and the easter eggs, including the Konami code.
4. **r2-09 Taste variant, the Projects island:** a different take on its size and how it grows. Forked from r2-06.
5. **r2-10 Taste variant, the paper-to-dev transition:** a different transition style. Forked from r2-06.
6. **r2-11 Taste variant, the wireframe palette:** a different dev-mode color scheme. Forked from r2-06.

r2-09 to r2-11 each change one thing, so each answers one question.

### Added 2026-12-09: four mainland shapes (r2-12 to r2-15)

Ben liked r2-09's big Projects mainland and asked how it grows, how much room it has, and whether new projects need new land. Tested: r2-09 puts 3 projects inland and the rest on 12 coastal headlands, then pushes headlands further out; the core and its interior never take projects. At 18 projects it's a starburst that works; at 27 it sprawls into the other islands. Screenshots: `sketches/_shots/r2-09-growth-{9,18,27}.png`. He asked for 3–4 shape variants before his review. Each forks r2-09, holds 30 projects on phone and desktop, and adds debug "Fill to 12/18/24/30" buttons and `growth/` screenshots.

7. **r2-12 Surveyed plots:** a pre-sized mainland with about 30 surveyed plots; projects infill empty lots, and the silhouette doesn't change until a new quarter is reclaimed.
8. **r2-13 Spiral:** a coil from the oldest project at the centre to the newest at the tip; the timeline is the shape.
9. **r2-14 Growth rings:** one round landmass that accretes evenly, ring by ring, like tree rings.
10. **r2-15 Terraced hill:** a hill town that grows upward as well as outward.

## Gallery

- `tools/build-gallery.mjs` gets the round 2 entries and two new groups: **Round 2** (rated) and **Bench** (unrated). Round 1 stays in the gallery below them, with its ratings kept.
- Blog cards show the front page, with links to the Wire and the post page.
- "Copy results" outputs round 2 lines in the round 1 format: `r2-03 Gilded: ★ - note text`.

## Later, at the build phase (not round 2)

- **A posting PWA for the Wire:** a small app on Ben's phone for publishing telegrams, like his other personal apps. The site's telegram storage format gets decided with it.
- The Ghost JSON export for the real post content and word counts.
