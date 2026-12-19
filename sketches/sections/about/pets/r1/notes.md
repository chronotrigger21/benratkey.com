# The pets, round 1 (Claude's build notes, 2026-12-18)

Pepper, Big Boy and Bramble as faceted papercraft, for the About study. Bench:
http://masamune:8472/sections/about/bench/ (`npm run petbench`, `tools/pets.mjs`).

**How they're built:** a new kit shape, `k.loft` (`site/world/knicks/kit.js`), sweeps rings along a
curved spine into a faceted tube, the way low-poly papercraft animals are folded. Each pet is one
file with no imports: a small rig (the body and neck as one loft, the head as another with the
eyes as decals, a tail, four legs with paws, ears) and poses as plain numbers. The coats are
painted facet by facet: stripes on alternate bands of the back, the belly and chest by which way
a facet faces. Every pose of a cat has the same parts, so two poses blend number by number (Big
Boy's pounce and gallop). Movement rebuilds the pet each frame (`build(k, o, t)`), as the world's
eggs already do.

**Pepper** (6 poses): asleep by the fire (breathing, a double thump of the tail now and then),
lying with her head up, curled up, sitting, standing, trotting. Choices: eyes closed or one eye
open while asleep (the egg), dark or plain ear tips, 8 or 6 sides.

**Big Boy** (5 poses): watching in a crouch (the tail tip twitches), the pounce (crouch, wiggle,
spring, land, every 4 seconds), zoomies (a gallop), sitting, standing. Ginger with marmalade
stripes on his back, forehead and tail, a pale belly, white socks, chin and chest.

**Bramble** (5 poses): sitting on your page, staring (head tipped up and to one side, an insistent
tail flick, a slow blink), sitting proud, a loaf, walking over, standing. 0.84 of Big Boy's size and
a little slimmer; grey, with darker bars only along the top of her back, a forehead stripe and
tail rings.

**Shortcuts and guesses:**
- **Pepper's ears are a shade darker** (`pupEar`) than her coat. In exactly her colour they
  vanished against her head (same colour, same shading); this is the fold's shade, not a second
  colour. The dark tips are a separate choice.
- **Each ear has an invisible anchor** (a zero-area face out to the side) so the near ear sorts in
  front of the head and the far ear behind it. Faces sort by centre point, and an ear's centre
  otherwise falls behind the head's.
- **Eye colours aren't modelled:** every eye is a dark almond. Ben gave no eye colours.
- **The pounce slides back to its start** after landing, so it can loop on the bench. In the study
  it would land and stay.
- **Zoomies is only a gallop on the spot:** the dash across the room, up the bookcase and back
  belongs to the concepts.
- **New card stocks** in `site/world/palette.js`: `pupEar`, `marmalade`, `ash`, `ashDark`, `earPink`.
- **Tested headless only:** every pose at three angles, paper, dev mode and night, desktop and
  Pixel 7 sizes, no console errors.
