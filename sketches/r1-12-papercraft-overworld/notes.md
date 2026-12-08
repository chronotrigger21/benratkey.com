# r1-12 Papercraft overworld

**Concept:** A console-RPG-style island overworld built from cut card stock: kraft cliffs, moss layers, paper roads, mountains, a forest, a bridge and a harbor. Each site section is a town, and a little paper traveler on a stand hops along the roads to get there.

**Judge:**
- Does traveling feel good (the walk, the hop, the camera follow), or is the walk too slow when you just want a page?
- The towns as sections: Projects market (one stall per project), the Writing press village, the Guestbook inn, the About cottage (with Pepper and two cats), the Contact post office by the harbor, the Friends village past the mountain pass, and the Colophon lighthouse.
- The 3/4 oblique papercraft style compared with the isometric islands in r1-01 and r1-02.
- Phone: you only see part of the island, and the camera follows the token.

**Try:** Tap a town's tag and the token walks the shortest route there, then an entry card pops up with real item names, a copy slot and a placeholder "Enter" button. Tap the town you're in to reopen its card. On desktop, arrow keys or WASD step to the next town along a road in that direction, and Esc closes the card. Drag to pan; pinch or the mouse wheel zooms. Tap another town mid-walk and the token reroutes at the next junction.

**Shortcuts:** Every link inside the cards just shows a placeholder toast. Stall labels are tiny at desktop scale. Towns are hand-placed and routes use Dijkstra over road lengths. Clouds are cutouts on a separate layer that drift (shadows offset below), with no real lighting. The ground is built as SVG and then frozen into an SVG image, because the live drop-shadow filters made repaints too slow. That's why the small ground text (stall names, INN, POST) sits on the label layer, always on top. Under reduced motion, clouds, the windmill and the boat stay still, and the token jumps straight to its destination.

**Tech:** Plain SVG + JS (ES module), no libraries. Space Grotesk via the shared tokens.css.
