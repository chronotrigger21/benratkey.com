# Seed contact sheet

**What it is:** build step 2's seed pick (decision 5 of `docs/build-plan.md`). The Projects mainland grows at build time on one seed, the same shape on every device, and Ben picks that seed here.

**Judge:** open `index.html` (http://masamune:8472/seeds/). Each row is a seed at 10, 18 and 30 projects, on desktop and phone. The first 10 projects are the real ones; the rest are imagined workshops showing how the island would grow. Mark one ★ (and any others ✓), then Copy picks.

**How it was made:** `tools/seed-sheet.mjs` screenshots the built site (staging build of the real `site/world/`) at the overview in fixed noon light, with reduced motion, using the dev hooks `?seed=N&n=N`. Seeds 7 (r3-03's default) and 42 (r3-03's second seed) are included; the other ten were vetted in Node first, so every one grows cleanly to 30.

**Things to know:**
- With the real 10 projects, every seed already has one lobe: the starting island has 12 plots, and a lobe arrives whenever fewer than 3 are empty.
- Growth no longer follows the screen's long axis (r3-03 grew wider on desktop and taller on a phone). Some seeds still come out wide (8) or tall (314, not shown), and a wide island sits small on a phone.
- The light and weather are pinned to noon for the comparison; the live site follows the clock.
- Headless SwiftShader rendering, lite tier (no MSAA, no glow).

## Ben's pick (2026-12-11)

Pasted from the sheet's Copy picks, verbatim:

```
Seed contact sheet picks: ★ seed 64 ✗ seed 3 ✗ seed 7 ✗ seed 8 ✗ seed 11 ✗ seed 19 ✗ seed 42 ✗ seed 101 ✗ seed 256 ✗ seed 777 ✗ seed 1234 ✗ seed 2026
```

Seed 64 went into `content/world.yaml`. The shots weren't retaken after Time Travel's date moved to 2026-08-11 (Ben: no need), so they show the old placement of the buildings; the land is the same.
