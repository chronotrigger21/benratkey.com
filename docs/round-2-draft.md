# Round 2: draft plan (superseded)

> **Superseded on 2026-12-08 by `sketch-round-2.md`, the approved plan.** Kept for the record.

Drafted 2026-12-08 from Ben's round 1 review (`sketch-round-1-results.md`). **This is a proposal.** Go through the open questions with Ben and settle them before building anything; then rewrite this file as the approved plan.

## Where round 1 landed

- **The site:** the papercraft archipelago (r1-01) with a dev-mode toggle (r1-03) that reveals glowing wireframes. Ben called r1-03 the single best sketch. On top of it sit two layers: live ambience (r1-13) and the developer console easter egg (r1-28).
- **The blog:** the Gazette broadsheet (r1-26) is close. Ben expects one of about 5 variants to be about 90% right.
- **Blocker:** performance. r1-01 lags slightly on Ben's Pixel 10a, and r1-03 is "subpar". It must run smoothly across devices.

## Proposed shape: two tracks

### Track A: the world

**Step 0: a performance spike, before any fuller prototype.** Find out what costs frames in r1-01 and r1-03. Likely suspects: about 2,200 SVG nodes, live `feGaussianBlur` drop shadows and glow filters, and animated SVG waves. Then build one fixed test scene (the archipelago plus the dev-mode transition) in 2–3 renderers and measure them:
- **Optimized SVG/DOM:** pre-rendered shadows, no live filters, layers moved only with CSS transforms.
- **Canvas 2D:** islands cached as offscreen bitmaps, redrawing only what moves.
- **WebGL (three.js r187, orthographic):** flat-shaded card faces with real or baked shadows. The wireframe would come from edge geometry plus a cheap glow, not full-screen bloom.

Each test page gets an on-screen frame-time meter and a `?bench` mode that plays a scripted camera glide and dev-mode flip, then reports p50 and p95 frame times. Ben runs it on the Pixel 10a and pastes the numbers. The result is a recommended renderer, chosen on evidence.

**Then the fuller prototypes, on the winning renderer:**
- A **larger Projects island that grows** as projects are added. Island size and landmark placement are driven by data and seeded deterministically; r1-04's generator is the reference.
- **Ambience integrated** into the archipelago: time of day and weather from r1-13, in both paper and dev mode.
- **Dev mode as the console's home:** the r1-28 console opens naturally from dev mode, and commands drive the world (`ambience`, `open`, easter eggs).
- **Real navigation:** deep links and URLs per island, a working back button, and at least one inner page reached by landing on an island (for example a project page).
- A few variants where Ben's taste needs testing: how large the Projects island is, the transition style, and the wireframe palette.

### Track B: the blog

- Ben offered to write more detailed thoughts on the Gazette. **Get those first**: they are the brief for this track.
- About 5 close variants of r1-26 (index page, and maybe one post page each). Axes to vary: the masthead treatment, column rhythm and density, how the Wire view appears (a whole-page mode, a per-post detail, or a hidden easter egg), the day/night palette under ambience, and a **gilded drop cap** borrowed from r1-24 (Ben loved its shimmer).
- Possibly one cross-breed: the Gazette plus the encyclopedia's "see also" cross-references between posts (r1-21; Ben floated r1-21 for the blog).

## Open questions for Ben

1. **Gazette notes:** will you write them up before Track B starts? (Recommended.)
2. **Order:** run Track A's performance spike first and Track B in parallel? Or finish one track first?
3. **Count:** CLAUDE.md plans "about 12 fuller prototypes". Is the split above roughly right (about 6 for the world, 5–6 for the blog)?
4. **Performance target:** is the Pixel 10a the baseline, or should a cheaper or older phone also run it smoothly?
5. **Default mode:** paper by default with dev mode as the reveal? Or remember each visitor's choice (r1-03 does now)?
6. **r1-16 The manual:** use it as the template for project pages inside the world (each island's project opens its manual)? Ben marked it "up for discussion".
7. **Parked ideas** (pop-up atlas, contour survey, stained glass, power-on handheld, cartridge shelf, and others): file them as future-project ideas in Monoco, or keep them only in `sketch-round-1-results.md`?
