# The keeper’s room

**Concept:** Climb the island's lighthouse instead of going into the cottage: the view opens out of the lantern like an iris into the round room under it. Windows all round show the world's sky and sea (at night the beam passes over them); a stove stands in for the fireplace, with a shelf over it for the clock and the season. Drag to look round; the panels in front lift away. The bio is in the keeper's log on the desk, and every tag has a name and a copy slot.

**Judge:**
- Lighthouse or cottage: does this room feel more like "Ben's place" than the study, or less cosy?
- The bio in a log you have to open, against 01's card that's always there.
- The shelves here are a stand-in for a Memex feed ("lately, from Memex"); the panel's Shelf row swaps in the 2023 books to compare.
- Claude as a little boxy paper critter by the server.

**Try:** Tap the About island, then the tag at the lighthouse (or the lighthouse). Drag to look round (← → keys too). Tap the log on the desk; leave it open a while and Bramble comes to sit on its page. Tap the stove, the clock (three times) and then the desk's bottom-left drawer, the lamp, the computer, the handheld, the breadboard, the server and the critter, the windows, the mushroom, the shelves; tap the floor near Big Boy. `?in` climbs straight up; `?shelf=books` for the 2023 books.

**Shortcuts:** As in 01: the room is painted on a 2D canvas with the world's colours and projection, not in its WebGL. The Memex shelf is a stand-in with no data. No zoomies here (they're in 01 and 03). The bio, the log's entries and every caption are copy slots.

**Tech:** The world with the About island taken over through `window.__world`; `keeper.js` builds the round room from `_shared/furniture.js`'s pieces (a stove and a log added for it).
