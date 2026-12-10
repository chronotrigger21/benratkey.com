# r2-08 World + console

**Concept:** r2-06's WebGL world with r1-28's dev console built into dev mode. You type (or tap chips) to fly, open pages, change the light and read the renderer's real numbers. A handful of hidden commands and eggs (Pepper, the cats, a garter snake, paper cranes) live in the world itself, drawn in its papercraft and wireframe language.

**Judge:**
- **Does the console earn its place in dev mode?** Is it the reward for flipping under, or one more panel? Is the drawer the right size, and should it be dev-only?
- **The eggs.** Pepper trotting a lap of the About beach, two cats asleep by the cottage, the garter snake sliding out to bask on Writing, the Konami crane V. Which feel like the site, and which are too cute?
- **On your Pixel:** do the chips, the on-screen keyboard and the drawer get along? (Untested on a real phone; see Shortcuts.)
- `ambience` is a deliberately minimal stand-in (six flat presets). If you like driving it from the console, r2-07's real model would plug in here.

**Try:**
- **Open the console** (dev mode only): flip the switch to Under (or press **`**), then tap **>_ console** under the switch, press **`~`** or **`/`**, or tap the inspector's last line (`$ _`). On a phone the console drops in from the top and the inspector hides while it's open. **Esc**, **`~`**, × or `exit` closes it.
- **Typing:** Tab completes commands, islands, projects and presets (when it's ambiguous, it lists the options as links); → accepts the grey suggestion. ↑ ↓ walk the history, `!n` reruns entry n, Ctrl-L clears. Typos are fuzzy-matched ("did you mean…"). The chips under the log change with where you are, so a phone never needs the keyboard.
- **Commands** (`help` lists them; `help <command>` explains one):
  - `ls` lists the islands; `ls projects` lists what's on one; `ls -a` also shows the dotfiles
  - `cd <island>` glides there and lands; `cd ..` and `cd /` go back out; `pwd`
  - `open <island | project>`, for example `open hard-17`: it routes through the router, the console rolls away for the page, and the back button (or ×, Esc) returns you to where you typed it, with the console back
  - `mode paper` / `mode dev` (`surface` too). The console hides in paper mode.
  - `ambience dawn | noon | dusk | night | rain | fog | auto` (`amb` for short). `auto` follows your local clock. It lasts for the tab.
  - `stats`: real fps and p95 frame time over one second, draw calls, triangles, wire edges, islands, GPU, tier
  - `tier lite | full` switches the quality tier live (kept for the tab); `tier` alone shows the reason
  - `whoami` (copy slot), `history`, `clear`, `exit`
- **Hidden commands:** `pet pepper`, `pet cats`, `find snake`, `cat <dotfile>`, `hits`, `badges`, `konami`, `motd` (copy slot), `sound on|off`, `sudo`, `rm` (the islands flinch), `xyzzy`, `ping`, `echo`, `date`, `hello`, `man`.
- **The eggs:**
  - **Pepper:** `pet pepper` or `cat .pepper`. The camera goes to About, where a dachshund trots a lap of the beach and then stands. Again while she's running: she hops. Again once she's standing: another lap.
  - **The cats:** `pet cats`. Two cats (charcoal and ginger) appear asleep by the cottage on About.
  - **Garter snake:** `find snake` or `cat .garter-snake`. It slides out of the long grass on Writing to bask, tongue flicking. Run it again and it goes back.
  - **Konami:** ↑ ↑ ↓ ↓ ← → ← → B A anywhere, in either mode. On a phone, tap the compass rose as a d-pad: N N S S W E W E, then its middle twice (a small meter shows progress). A V of seven paper cranes, the lead one oxblood, crosses the view and the islands hop in a wave.
  - **Hit counter:** `hits`. A six-digit odometer with this browser's real visit count.
  - **Badges:** `badges`. "Best viewed in any browser", WebGL 2, three.js r187, no CMS, made with Claude Code, as 88×31-style buttons.
- Everything from r2-06 still works: islands, the four project pages, ×, Esc and back, the switch, `?debug`, `?bench`, `?tier=lite|full`.

**Pages:**
- `#/` overview
- `#/projects` the Projects island and its panel
- Project pages: `#/projects/hard-17` the manual, `#/projects/mosswick` the sheet, `#/projects/monoco` the diorama, `#/projects/memex` the folder
- "Page coming" cards: `#/projects/lumiere`, `#/projects/flight-awards`, `#/projects/ai-agent`, `#/projects/time-travel`, `#/projects/unciv`
- Other islands: `#/writing`, `#/guestbook`, `#/about`, `#/contact`, `#/friends`, `#/colophon`
- Console open on load: `?mode=dev&console` (or `?mode=dev&console#/projects`)
- Variants: `?mode=dev#/projects`, `?debug#/projects`

**Shortcuts:**
- **The ambience is minimal on purpose:** six flat presets (a colour multiply, an add, a fog band up the screen, lamp strength, and the dev floor and wire tint) plus a CSS rain layer. No sun angle, shadows, seasons or weather model (that's r2-07). It costs a few multiply-adds per pixel. The default is noon, which is exactly r2-06's look; `auto` uses the local clock (dawn 5–8, noon to 16:30, dusk to 19:30, then night).
- **Pepper's colour is a guess** (red-brown with darker ears). Tell me her real colouring. The cats' colours are guesses too.
- **The hit counter is real but local:** it counts loads of this page in this browser (localStorage `r2-08:hits`), not site-wide visits.
- **`~` in paper mode flips under** (it's Shift+`, which r2-06 already used for the flip); it only opens the console once you're in dev mode.
- **The eggs last until reload.** Nothing is saved except the console history, the ambience and the tier (all for the tab).
- The console's one-liners ("permission denied · this incident will be reported to Pepper", "status: unimpressed", "nothing happens") are interface text I wrote. Cut or replace anything that doesn't sound like you. `whoami` and `motd` are copy slots.
- **To make room for the console tab, the dev inspector panel moved down** (top 206px instead of r2-06's position).
- **Tested only headless** (SwiftShader at phone and desktop sizes, with Playwright typing commands, Tab, ↑, `open hard-17` and back, Konami by keys and by compass taps). The fit with a real Pixel's on-screen keyboard (it uses `visualViewport`) is untested.

**Tech:**
- three.js r187 (WebGL 2, vendored in `lib/`), forked from r2-06. Storage keys renamed `r2-08:`. No network requests beyond `../_shared/bench/`. Per frame, the work stays O(islands); no live blur.
- New modules (`js/`):
  - `console.js`: the drawer (WAAPI drop with overshoot), the parser, the commands, fuzzy matching, completion, history, context chips, and `createKonami()` (keys and the compass d-pad).
  - `ambience.js`: the presets, a 1.4 s tween (instant with reduced motion), `byClock()`, and the rain layer.
  - `eggs.js`: Pepper, the cats, the snake, the cranes and the hop wave. Each sprite is a few boxes and faces built with the boat's approach (paper faces, void faces and wire lines), made once in `GL.build` and placed with per-island offsets.
- Changed: `shaders.js` (the `AMB`/`DEVAMB` chunks in every fragment shader), `gl.js` (ambience uniforms, the clear colour, `makeSprite`/`setSprite`/`placeSprite`), `palette.js` (dog and cat materials), `main.js` (hooks marked "r2-08"), and `console.css` for the drawer, chips, badges, odometer and weather.
- Reduced motion: the drawer appears without the drop, ambience changes are instant, Pepper stands still, the snake appears in place, the cranes hang still for 5 s, and there's no hop wave or rain movement.
