# When the island fills

A study, not a concept: Ben asked to see the Guestbook at 40, 80, 120, 160 and 200 guests, grown two ways, before choosing (or capping the island and keeping the rest in the book). Built 2026-12-13, with the tall timber inn. In all three the island itself holds about 90 before anything changes (a lobe arrives once 55% of its dry spots are taken).

**The idea.** Land on the Guestbook and the camera frames the whole group. The panel's Grow row switches the way, its Fill row the number of guests. Tap a piece for its guest.

**Lobes** (`?grow=lobes`). Guests sign one at a time, each taking a free spot (seeded). When fewer than four spots are left on dry land, a lobe arrives: a rounded piece of land on the nearest stretch of coast, rarely straight behind the inn. Each layer (sand, the dark sheet, the meadow) is the old layer smooth-unioned with the lobe (the mainland's field, from `site/world/grow.js`), so land is only ever added and nothing on the island moves. Each lobe gets a tree. Its beach is even all round; the front beach stays the base island's.

**Annex islets** (`?grow=annex`). The island keeps its size and holds the first 90; each further 40 start an islet with a signpost, in the same island group (so they move together, clear of the mainland).

**Cap** (`?grow=cap`). The island keeps its size and shows the newest 90; everyone older lives only in the book.

**Open questions.**
- Lobes keep one island but change its silhouette as it grows; islets keep the island as designed and make a small archipelago.
- A mix is possible: a lobe or two, then islets; or lobes up to a size, then the cap.
