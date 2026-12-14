# The paper lobby

Guestbook round 2, variant 08. Built 2026-12-13. Shares `_shared/frontdesk.js`, `ledger.js` and `map.js` with 07 and 09.

**The idea.** The lobby drawn with the same kit as the knick-knacks and the world (`lobby.js`, a model like any piece), so going in feels like the island's own world, only closer. It looks like round 1's dollhouse, but you stand inside it, looking at the desk: floor boards and a rug, the timber walls with a leaded window, the chart of the islands and the visitors counter, an inglenook fire, the stair, a long-case clock, a lantern, a bench and a plant. On the desk: the closed register, the bell, a lamp (its pool of light drawn on the floor and desk), the ink and pen.

**Reading.**
- Tap the register ("The guestbook / Tap to open"). It lifts off the desk and grows into the open book, which is then drawn gone from the desk.
- A ruled register: eight guests a page, one row each (number and date, the knick-knack, the name, their words, and a small map). Tap a row for its slip: the whole entry, a bigger map, "See it on the island".
- On a phone the row folds onto two lines, so the words sit under the name.
- "Put it back" lays it back on the desk. Outside, tap any knick-knack and you go in, open at its row.

**Signing.** The bell carries a paper tag: "Ring to sign / the guestbook". The rest is as in 07.

**Filling up.** The island grows lobes; the register holds everyone, eight to a page, so 200 guests are 25 pages.

**Dev mode:** the lobby becomes a wireframe of the model, like the world under the surface.

**Copy slots:** as in 07.

**Friction:** medium. The most entries per page, the least of each one on show until you tap.

**Open questions.**
- Is the register too much like a table? The slip is where each entry gets its due.
- The lobby is one fixed view. It could turn a little as you move, or use the time of day for its window and lamp.
