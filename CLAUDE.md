# benratkey.com reboot

Ben is rebuilding his personal website, benratkey.com, from scratch with Claude Code. It replaces a sparse Ghost blog. There is no CMS: the site is hand-built and self-hosted like his other apps (Docker + Caddy on his Oracle Cloud VPS).

Read these before doing anything:

- `docs/brief.md`: goals, audience, taste profile, design principles, content inventory, and the concept list
- `docs/sketch-round-1.md`: round 1's plan (28 home-page sketches, done)
- `docs/sketch-round-1-results.md`: Ben's verdict on every sketch, verbatim, plus a summary
- `docs/sketch-round-2.md`: the **approved** round 2 plan (settled with Ben on 2026-12-08); `docs/round-2-draft.md` is the superseded draft, kept for the record
- `docs/sketch-round-2-results.md`: Ben's verdict on round 2, verbatim, plus a summary
- `docs/sketch-round-3.md`: the **approved** round 3 plan (settled with Ben on 2026-12-10)
- `docs/sketch-round-3-results.md`: Ben's verdict on round 3, verbatim, plus a summary

## Where we are

Phases: brainstorm (done) → taste sampler (done) → sketch round 1 (done, tagged `sketch-round-1`) → **round 2: a performance spike plus 15 fuller prototypes (all built, including four mainland shapes r2-12 to r2-15 added 2026-12-09; renderer chosen: WebGL; rated 2026-12-10, see `docs/sketch-round-2-results.md`)** → **round 3: combine the winners (approved 2026-12-10, see `docs/sketch-round-3.md`; all 7 built; rated 2026-12-11, see `docs/sketch-round-3-results.md`: winners r3-01 world, r3-03 lobes mainland, r3-06 pop-up folder pages, r3-02 Gazette)** → build for real.

Infrastructure: work is on the branch `reboot`, pushed to the public GitHub repo `chronotrigger21/benratkey.com` (Ben approved this on 2026-12-09; round 1 is tagged `sketch-round-1`). Pushes to `reboot` are fine; `main` and any deploy still need Ben's OK. The gallery (`sketches/index.html`) is served tailnet-only at http://masamune:8472/ by the user unit `benratkey-sketches` (`tools/benratkey-sketches.service`). `tools/build-gallery.mjs` screenshots sketches into the gallery; `sketches/_shared/BUILDER.md` holds the conventions every builder subagent follows.

Ben isn't in a hurry and has plenty of usage, so wide exploration is deliberate. Many rough sketches beat a few polished ones at this stage.

## Rules that always apply

- **Ben writes every word of real copy.** Never write prose in his voice. Wherever copy goes, put a visible copy slot: a dashed box with a short, sparse prompt, such as "One line: who you are". Labels, navigation words, project names, and post titles are fine to fill in.
- **Use real content names**, not lorem ipsum: real project names and real blog post titles from `docs/brief.md`.
- **Keep every version.** Never overwrite a sketch. A new idea is a new folder. The archive feeds the site's colophon later.
- **Cleverness vs. usability:** an original, unorthodox site is the whole point, but navigation should stay intuitive. Treat this as a loose guideline, not a hard rule. If a sketch is deliberately high-friction to test an idea, say so in its notes.
- Respect `prefers-reduced-motion`. Every sketch must work on a phone (Ben browses on a Pixel) and on desktop.
- Ask Ben before anything hard to undo: deleting files, pushing, changing DNS, or deploying anything public.
