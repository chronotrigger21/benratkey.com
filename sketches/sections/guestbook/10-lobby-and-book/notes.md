# The lobby and the book

Guestbook concept 10. Built 2026-12-15: the mix Ben asked for after round 2 (his reply is in `docs/sections/guestbook.md`). It shares `_shared/frontdesk.js`, `ledger.js` and `map.js` with 07–09; its room is a copy of 08's (`lobby.js`), so 08 stays as it was rated.

**The idea.** 08's paper lobby with 09's book. Go in through the inn's door and you're in the lobby drawn with the world's own kit: the timbers and limewash, the inglenook fire, the stair, the long-case clock, the chart and the visitors' counter, lamplight on the desk. On the desk lies 09's book, closed: thick, in dark cloth with brass corners, a gilt title, month tabs standing out of its fore-edge, and a ribbon. The bell beside it wears 08's paper tag: "Ring to sign / the guestbook".

**Reading.**
- Tap the book ("The guestbook / Tap to open"). It lifts off the desk to the middle of the room, still closed, and its cover swings open; the lobby dims behind it.
- Entries run on, as many as fit a page (four to six), each with the guest's knick-knack, their words in full and a printed map of where it stands. Tap the map for the entry's slip, with a bigger map and "See it on the island".
- The month tabs jump to a month, the ribbon to the newest; « ‹ › » and the slider page through. "Put it back" closes the book and lays it on the desk.
- Outside, tap any knick-knack and you go in with the book open at its entry.

**Signing.** Ring the bell (its tag stays in the corner while you read). The signer comes up; the last step goes outside to show the spot in pencil; once signed you're back in the lobby with the book open at your entry.

**Filling up.** The island grows lobes as guests come, up to 160 guests (three lobes, as in the fill study). Past 160 the island stops growing and shows the newest 160; everyone is in the book. The panel's Fill row has 0, 8, 40, 120, 160 and 250.

**Dev mode:** the lobby becomes a wireframe of the model; the book keeps its dev look.

**Copy slots:** the invitation, Ben's first entry, the signer's lines, the write prompt, and what happens next.

**Friction:** medium, as in 08: a tap to go in and a tap to open, in return for the sense of place.

**Open questions.**
- Next is building it for real: the API for entries and approval, and the admin app's tab.
- The lobby could take the world's time of day (window light, the lamp at night).
