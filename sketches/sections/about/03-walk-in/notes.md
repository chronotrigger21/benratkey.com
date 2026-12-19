# Walk in

**Concept:** Go in through the cottage's door: it grows to fill the screen and swings open, and you're standing in the study, close up, facing one wall. Swipe (or the arrows on the card, or ← →) to turn to the next wall: the desk, the fire, the shelves, the window, and round again. Each wall has its own part of the bio on a card beside the room (on a phone, under it). The walls behind you lift away with what stands against them, so you always see the wall you face and a bit of the next one.

**Judge:**
- Standing inside, one wall at a time, against 01's whole diorama and 05's free turn.
- The bio split across four walls: does each part sit well with its wall (work at the desk, off the clock by the fire, reading at the shelves, what's next and how to reach you at the window)?
- Tags here carry names and facts only, no copy slots (the words are on the walls' cards). 01 and 05 put a slot on every tag.
- Claude as a sticker on the monitor's bezel.
- The zoomies up the bookcase: they come once in a while when you're at the shelves (or from the panel).

**Try:** Tap the About island, then the "Come in" tag at the door (or the cottage). Swipe the room, or tap the wall names on the card. At the desk: Bramble on the keyboard, the computer (it opens the console), the lamp, the handheld, the breadboard, the server, Claude's sticker. At the fire: Pepper, the fire, the clock (wind it), the barn print. At the shelves: the books (the 2023 list), the snake now and then, the zoomies. At the window: the sky as it is in the world, the mushroom, Big Boy (tap the floor near him and he pounces). `?in` walks straight in; `?in&wall=fire` starts at that wall.

**Shortcuts:** The room is painted on a 2D canvas with the world's colours and projection, like 01 and 05. No locked drawer here (it's in 01 and 05). Every word of the bio is a copy slot.

**Tech:** The world with the About island taken over through `window.__world`; `walkin.js` lays out the room from `_shared/furniture.js`'s pieces (the window turned onto the right wall) and lists the four stops: the turn that faces each wall, where to look and how much to show. The camera is a fixed fit worked out each frame from the stop you're at, stepping back a little mid-turn.
