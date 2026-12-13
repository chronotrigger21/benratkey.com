# The dollhouse inn

Guestbook concept 06 (★ in the plan). Built 2026-12-13.

**The idea.** The inn is a dollhouse with six guest rooms, four upstairs and two downstairs beside the lobby (desk, bell, stairs). It's a new kit model, `dollhouse.js`. Land on the island and the camera comes to the inn. The roof lifts off and floats above it, a little transparent, while the inn's front comes away. Inside, the six newest guests are staying: each knick-knack stands in its room, with a numbered tag on the door.

**How the roof comes off.** The world rebuilds the inn open-fronted, and the overlay draws the roof in the world's face colours exactly where it was, then lifts it. A new dev hook, `__world.rebuild()`, builds the world again from the island defs. That costs a hitch on a phone, which is fine for a prototype; the real thing would animate the roof in the shader.

**Reading.**
- Tap a door tag and that guest's card hangs off their room.
- "The register" is the book, with everyone in it.
- Tap any piece out on the island and the register opens at its page.

**Signing is checking in.**
1. "Check in (sign)": the usual steps. The last one frames the room you'll take, the room of whoever has stayed longest, and says who checks out.
2. Sign: your piece appears in that room in pencil.
3. Then the moment: the departing guest's knick-knack hops out of the door and across the meadow to its spot on the island, and the camera follows it. It stays there for good.

**Filling up.** The rooms are a queue. Six guests stay at a time, and everyone before them stands on the island, which widens as it fills (the bench's rule). The inn shows who's new; the island shows everyone who came before.

**Copy slots:** the invitation (the register), Ben's first entry, the tray's line, the write prompt, and what checking in means.

**Friction:** medium. The inn is the star, and the island is its garden. The check-out walk is the most theatrical moment of the six.

**Open questions.**
- Six rooms is a small window onto "new". Should the inn grow a floor as the Guestbook gets busier?
- After a reload, your pencil piece sits in the last room. The prototype doesn't remember which room you took.
