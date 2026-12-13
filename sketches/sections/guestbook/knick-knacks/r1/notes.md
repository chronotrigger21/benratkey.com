# Knick-knacks, round 1: Claude's notes

37 pieces: every ★ and ✓ from the step 6 brainstorm, plus the three maybes that aren't pets
(dovecote, rabbit, candle). Built 2026-12-12 for phase 1 of the Guestbook loop
(`docs/sections/guestbook.md`).

- **Turntables:** http://masamune:8472/sections/guestbook/bench/ (`?dev=1`, `?night=1`, `?still=1`,
  `#<id>` jumps to a piece)
- **On the island:** http://masamune:8472/sections/guestbook/bench/island/guestbook/ (the panel sets
  `?fill=0|each|10|40|150`, `?seed=`, `?size=0.6|0.8|1`, `?amb=`, `?mode=dev`)
- **Rating form:** http://masamune:8472/_forms/step-6-knick-knacks-r1.html
- Rebuild with `npm run knickbench` (checks every model and every option value, then builds both pages).

## The format

One module per piece, no imports: `export default { id, name, group, mark, order, where, options,
glows?, moves?, season?, secret?, grows?, build(k, o) }`. `k` is the kit in `site/world/knicks/kit.js`
(the world's primitives, plus `ball`, `rod`, transforms, `map`, motion tags and `bias`); `o` is the
visitor's choices. The front of a piece is +x; `place()` turns it so facing 0 looks at the viewer.

## What moves and what glows

- **Moves** (shader tags, animated on the turntables only so far): windmill and pinwheel (spin),
  gramophone (the record spins), flag (flutter), boat and duck (bob), candle (flicker).
- **Glows at night** (lamp glass plus a lamp point): lantern, candle, jack-o'-lantern, little CRT,
  owl's eyes.
- **Grows by itself:** the sapling has first year / second / third / fifth+ as a choice here; in the
  real thing its age would come from the entry's date.

## Shortcuts and open questions

- **No motion in the world yet.** The world bakes geometry once, so the island view's pieces stand
  still. Moving them means per-prop animation in the world's shader (the motion tags are already on
  the meshes). Question 6 on the form.
- **The turntables aren't the WebGL renderer.** They redraw the same faces, colours, culling and
  ordering on a 2D canvas each frame (`tools/knickbench/turntable.js`), so a piece can turn. The
  island view is the real renderer.
- **Lamp halos** use the world's usual size (radius 9), a little big for pieces this small.
- **Dev mode:** the world turns every prop's shadow into a soft light pool; at 40+ pieces they fog
  the meadow. Question 8.
- **The island grows by simply widening** (the radius steps up until the slots fit, and buildWorld
  slides it clear of the mainland). It's a stand-in: phase 2's concepts decide real growth.
- **Slots** are a jittered hex grid (13 apart at full size) on the meadow and the beach, plus two
  rings in the water off the front half. Random fills pick a piece, then a free slot it can stand
  on; facings are random within about ±90° of the viewer.
- **The secret snake** only appears in "one of each". **Seasonal pieces** appear whatever the date.
- **Playing card:** the suit is drawn, the rank isn't.
- **Fixed while testing:** the jack-o'-lantern's face floated off the ball (now wrapped round it),
  the gramophone's horn showed its dark mouth, the crane had a stray base, the windmill's sails were
  too small, the lantern's handle read as a flag.

## After Ben's ratings (2026-12-13)

19 kept (`../tray.json`). The decal fixes, the inns, the motion in the world and the dev glow
switch are described in `docs/sections/guestbook.md` ("After the ratings").
