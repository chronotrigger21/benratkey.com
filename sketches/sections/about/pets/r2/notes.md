# The pets, round 2 (Claude's build notes, 2026-12-18)

Round 1 (`../r1/`, rated 2026-12-18) with the gaps Ben saw closed. Nothing else about the pets
changed: the same poses, coats, sizes, 8 sides and Pepper's darker ears with dark tips (Ben's
picks, already the defaults).

**The gaps, and what closed them:**
- **Behind the head** (all three): the neck's end was left open inside the head, and from some
  angles behind, the skull didn't cover it, so the background showed through. The neck now runs
  on into the skull (`headPoint` carries a head-local point to wherever the head sits) and closes
  there.
- **Where the legs meet the body** (Big Boy's zoomies, Bramble's walk): each leg's top was open
  just inside the body, and showed as a leg swung out. Each leg now starts higher, well inside the
  body (`legTop`), and is closed.
- **The tail's base** (found while checking, worst on Pepper's rump from behind): open the same
  way; it now starts inside the rump, closed (`tailRings`).
- **The rump's end** was a flat disc from behind; one smaller ring rounds it off.

**On the bench:** `?t=<seconds>` freezes the motion at a given moment (with `?frozen=1`), to
inspect a frame of a gallop or a walk. Checked headless: every pose from behind and the side, the
gallop and the walk at several moments; no gaps, no console errors.
