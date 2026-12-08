# r1-05 Pop-up book atlas

**Concept:** A cloth-bound atlas lying open on a table. Each spread is one region of the site, and its papercraft scenery pops up off the page as the spread opens and folds flat again as you turn away.

**Judge:**
- The hero moment: turn a page slowly (drag it) and watch one scene fold down while the next rises. Is it physical enough to carry the site?
- Real V-fold mechanics put every pop-up on the gutter, so each scene reads as layered stage flats and labels sitting on the fold bend around the corner ("Lumiere", "Home"). Charming, or too hard to read?
- Phone: the camera sits close, and you tap a page to glide to it. Does it still read as a book?
- Is a whole book (five spreads) the right size for a home page, or should it be one spread that opens on load?

**Try:** Drag a page sideways to turn it by hand (let go past about a third and it finishes). Or tap the outer page edges, the round arrow buttons, ← → keys, or keys 1–5. The ribbon tabs jump to a region and flip through the spreads in between. Click a pop-up or a line in the printed key to open its placeholder card. The contents peaks are links. Look for a snake by the About signpost. On phone: swipe to turn, tap a page to look closer, and the chips under the book are the readable list.

**Shortcuts:** Pages are stiff boards (realistic for pop-up books) with no paper curl. Every pop-up is a V-fold glued across the gutter, all sharing one fold angle, so they fold in lockstep and never collide. No pull-tabs or off-gutter mechanisms. Silhouettes are a "skyline" with no holes, so anything that overhangs is filled to the ground. Labels on the pop-ups are small on phone, which is why the caption repeats them as chips. The guestbook form saves nothing. Opening a link shows a placeholder card. Reduced motion: no cover-opening intro, pop-ups already raised, page changes cross-fade.

**Tech:** three.js r187 (vendored in `lib/`, no addons). I chose real 3D because the fold geometry is the point: each pop-up wing is an extruded card shape (with real card thickness), and its pose is solved every frame from the two page angles. It's a single-vertex rigid fold, where the spine direction keeps fixed angles to both glue lines. The book has shadow-mapped lighting. All art (pages, cards, cloth, table) is drawn procedurally into canvas textures in Space Grotesk.
