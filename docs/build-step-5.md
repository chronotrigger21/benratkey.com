# Build step 5: the Gazette

Step 5 of `docs/build-plan.md`. Planned and built 2026-12-12. Ben's answers to the choices are
under "Ben's answers"; what was built, and what's left for him, is under "Done" at the end.

## What the inputs hold

- **The Ghost export** (`~/ghost-export/…2026-12-12.zip`, kept out of the repo): 8 published posts,
  5 drafts (psychological upgrades, expediency is not a virtue, Summoning the future, and two nearly
  empty: "What Hath God Wrought" and "Hard17 - Blackjack Basic Strategy SRS Drilling"), the About
  page, 6 tags, no custom excerpts, one feature-image caption (#01's). Ghost's time zone is
  America/Los_Angeles. Its routes are Ghost's defaults (`/{slug}/`, `/tag/{slug}/`,
  `/author/{slug}/`), and `redirects.yaml` is empty.
- **What the posts contain:** paragraphs, h2/h3, bold and italics, links, 3 lists, 14 blockquotes,
  87 horizontal rules, 48 image cards (one with a caption), and 39 raw-HTML cards, all in "books I read in 2023",
  each a centred title / author / ★ rating block. Nothing else: no embeds, galleries,
  bookmarks or buttons.
- **Real word counts:** BEAST 4,695 · deepfates 5,009 · open letter 1,027 · advice 873 · books
  1,063 · #01 526 · #02 778 · #03 754 · philadelphia about 295 (r3-02's placeholders were 870 to 3,420).
- **Titles on Ghost** are "Weekly round up #01/#02/#03". The subtitles in the brief and r3-02
  ("AI and tech" and so on) aren't on Ghost. The interviews carry subtitles: "worldview interview
  with BEAST: identity, personhood, and the act of creation".
- **The 2023 versions:** the open letter matches Ghost word for word, except that Ghost adds the
  "1/2/2026 note". deepfates on Ghost has a rewritten, shorter intro (the 2023 series paragraph and
  the tweet link are gone). "philadelphia and vibecamp" is lowercase on the 2023 site, dated
  Monday, June 12, 2023.

## Choices (proposed)

1. **Import.** One-off `tools/import-ghost.mjs <zip>` turns Ghost's HTML into Markdown with
   Turndown (a dev dependency), which keeps every word as it is. Image cards become Markdown images
   pointing at the files in `archive/2026-ghost/images/`, copied to `content/writing/<slug>/`. The
   book cards keep their markup as small HTML blocks (`<div class="book">`, inline style dropped).
   Philadelphia comes from the 2023 HTML the same way.
   - **Proof that the words are exact:** a unit test renders every post and compares its text,
     word for word, against the post's Ghost page already in `archive/2026-ghost/html/` (and
     Philadelphia against `archive/2023-courier/`). It stays in the suite.
2. **Published posts only.** The drafts are **not** imported. The repo is public, so `draft: true`
   would still publish their words on GitHub. The About page waits for step 6, which has its HTML
   in the archive.
3. **Exactly as Ghost has it:** titles (including lowercase and the interview subtitles), slugs
   (so every redirect is one to one), dates with their offsets, Ghost's newer deepfates intro and
   the open letter's note. Philadelphia keeps its lowercase title.
4. **Form labels** (they drive the Morse rule): Interview (BEAST, deepfates), Letter (open letter,
   advice to my past self), Review (books I read in 2023), Dispatch (philadelphia and vibecamp),
   Round up (#01 to #03). Series: Weekly round up (Nos. 01 to 03) and Worldview interviews.
5. **A post file** is `content/writing/<slug>.md`: `title`, `date`, `form`, `series` + `no`,
   `image` / `image_alt` / `caption` (#01 to #03's feature images), `projects: []`, and optional
   `excerpt` and `pull` that Ben writes. Without an excerpt, the post's own opening lines are used,
   cut at a sentence. A `pull` must appear word for word in the post, or the build stops. The build
   stops on any bad file, like the Wire.
6. **Copy slots** go in a new `content/gazette.yaml`: the tagline under the masthead (optional),
   the Gazette's description (required, used for meta tags and feeds), the Wire's description
   (required), and the sign-up box's heading and line (required). r3-02's per-post standfirst and
   pull-quote slots go away, because real posts carry their own words. Labels (Front page, Price:
   free, Back issue, End of edition…) stay labels.
7. **The front page.** The column packing moves into the build (`tools/prerender/gazette.mjs`, unit
   tested), with the span thresholds recalibrated for about 295 to 5,009 words: the interviews get the
   widest columns, and the round-ups share the series box beside the lead (#03, with its image).
   Photos print in newsprint style on the front page (greyscale, multiplied onto the paper) and in
   full colour on post pages. The dateline shows the date of the newest post or telegram, not
   today's date, because the page is static. Space Grotesk only: the Archivo face and the debug
   toggle go away.
8. **Images.** The originals stay in `content/writing/<slug>/` as the record. The build makes 600-
   and 1200-pixel WebP copies with `sharp` (a dev dependency; the largest original is a 2.5 MB PNG),
   with `srcset`, width and height, and lazy loading.
9. **The Wire** (`/writing/wire/`, replacing the stand-in) is r3-02's desk with real telegrams:
   - Ben's text keeps its own case: no forced capitals, so links survive. Each line looks like a
     pasted strip of tape. "STOP" is a decorative end mark (aria-hidden).
   - On a first visit, the newest three print with the typing animation. The text is in the HTML
     the whole time, and JS only animates it, so the page reads fine without JS. Reduced motion
     prints instantly.
   - Each telegram's link is an anchor (`/writing/wire/#t-2026-12-11T2203`), with no page per
     telegram.
   - The front page's three pinned slips show the newest three, clipped to a few lines, with
     "more" opening the Wire.
   - **"Connected to"** lists the posts and telegrams that name a project in its Notes tab, in
     both the plain page and the world's folder.
10. **Feeds** are Atom with full text, with autodiscovery links on every page:
    - `/feed.xml`: everything;
    - `/writing/feed.xml`: posts;
    - `/writing/wire/feed.xml`: telegrams.
11. **Microformats:**
    - an h-card for Ben;
    - h-feed on the front page, the Morgue and the Wire;
    - h-entry on each post (name, published, content, form as category) and on each telegram
      (content only, no name).
    A sitemap at `/sitemap.xml` too (production only).
12. **Email: Buttondown** (comparison below). A plain HTML form with no JS, no iframe and no
    tracking script, plus two Buttondown RSS automations:
    - one email per post, from `/writing/feed.xml`;
    - a weekly Wire digest from `/writing/wire/feed.xml`, which skips weeks with nothing new.
    - The form posts to Buttondown, so the CSP's `form-action 'self'` needs `https://buttondown.com`
      added. That's an nginx header change on the VPS (staging now, production at launch), so it
      waits for Ben's OK.
    - Until Ben has an account, the form shows on staging with a dashed note in place of its
      action.
13. **Redirects** go in `deploy/redirects-benratkey.conf` (an nginx `map`, wired into the
    production site at launch; nothing changes on the VPS now):
    - each Ghost `/<slug>/` (and `/<slug>/amp/`) → `/writing/<slug>/`;
    - `/rss/` → `/writing/feed.xml`;
    - `/tag/*`, `/author/*`, `/page/*` → `/writing/`;
    - Ghost's `/content/images/…` → the new image paths;
    - the 2023 site's `blog.html`, `philadelphia-01.html`, `an-open-letter-to-jesus-christ.html`
      and `interview-deepfates.html`.
    - `/about/` needs nothing, because the path stays.
    A test checks that every URL in `archive/2026-ghost/urls.txt` lands on a real page. The preview
    server and the dev server apply the same map, so the smoke test can follow the redirects.
14. **The hand-off from the Writing island.** `/writing/` becomes the Gazette, so the Writing
    island no longer has a world path of its own.
    - Tapping it (or Writing in the chart) glides the camera to the telegraph office. Then a sheet
      of newsprint, drawn exactly like the top of the Gazette's front page, rises over the sea,
      and the browser loads `/writing/`, which paints that same sheet, so the join doesn't show.
      `/writing/` is prefetched as the glide starts.
    - "← benratkey.com" in the Gazette returns to the world, settled on the Writing island.
    - Reduced motion: a crossfade.
    - The island card's titles become the real latest posts, read at build time.
    - Alternative: open the island's card first, with "Read the Gazette" as the button. That needs
      the card to live at a path other than `/writing/`.
15. **Paths:**
    - `/writing/`;
    - `/writing/<slug>/` (9 posts);
    - `/writing/issue/2021/` to `/2024/` (2025 has no posts; 2026 is today's paper);
    - `/writing/morgue/`;
    - `/writing/wire/`;
    - the three feeds.
    Everything is prerendered. JS only fits the masthead, runs the Wire's arrival and marks what's
    new.
16. **Tests:**
    - unit: import fidelity, Morse, packing, the post and telegram loaders, feeds (well-formed,
      parsed back), microformats (parsed with `microformats-parser`), redirects, routes;
    - smoke: every Gazette path on phone and desktop with no console errors, the Wire's arrival,
      the hand-off from the Writing island, redirects through the preview server.

## Newsletter services (checked 2026-12-12)

| Service | Free tier | Automatic RSS-to-email | Cost for this site | Notes |
|---|---|---|---|---|
| **Buttondown** | 100 subscribers | Paid add-on, +$9/mo: per item, **or** a daily/weekly/monthly digest that only sends when there's something new | **$9/mo** to 100 subscribers; about $18/mo from 101 to 1,000 | Indie, Markdown, privacy-first, custom sending domain included, plain HTML form endpoint |
| Kit (ConvertKit) | 10,000 subscribers | Creator plan only: $33/mo (1,000 subs) | $33/mo | Strong, but a marketing tool; the embed is JS-first; Kit branding on free |
| MailerLite | 250 subscribers, 2,500 emails/mo | Comfort, from $12/mo; scheduled digests | $12/mo | Logo on free; the free tier was cut twice in a year |
| EmailOctopus | 2,500 subscribers, 10k emails/mo | None found in its docs | Free (manual sends) or $9/mo | Cheapest list, but each post would be sent by hand |
| beehiiv | 2,500 subscribers | Not on Free; paid plans from about $49/mo | $49/mo+ | A growth/ads platform, heavy branding; wrong fit |

**Recommendation: Buttondown with the RSS add-on.** It's the only one that does both jobs the
plan asks for (an email per post, and a weekly Wire digest that skips quiet weeks) at the low end,
and it fits the site's taste: plain HTML form, Markdown, no tracking push. To pay nothing until the list grows, start on
Buttondown's free tier without the add-on and send each post from its editor by hand, then turn on
the add-on later. The form and feeds don't change either way.

## Ben's answers (2026-12-12)

- The form labels are right (choice 4).
- The round-ups need no subtitles: r3-02's were made up. The titles stay "Weekly round up #01" and
  so on, and the Writing island's made-up list in `content/world.yaml` is gone (the build lists the
  real posts).
- Leave the drafts out (choice 2).
- Build the newsprint-sheet hand-off (choice 14) first, then fine-tune it together.
- Buttondown's **free tier** for now, sending each post by hand; reconsider the RSS add-on in a
  month (Monoco #5402, due 2027-01-12).

## Done (2026-12-12)

**Content.** `tools/import-ghost.mjs` imported the 8 published Ghost posts and Philadelphia (from
the 2023 site) into `content/writing/<slug>.md`, with their images in `content/writing/<slug>/`
(byte-for-byte copies of `archive/2026-ghost/images/`). The raw export stayed outside the repo. A
unit test compares every post's text, word for word, with its archived page: all 9 match. The
Gazette's copy slots and settings are in `content/gazette.yaml`.

**Code.**
- Build: `tools/prerender/writing.mjs` (the posts), `gazette.mjs` (Morse, columns, editions),
  `feeds.mjs`, `images.mjs` (WebP copies with `sharp`, cached in `node_modules/.cache/`),
  `redirects.mjs` (+ `npm run redirects` → `deploy/redirects-benratkey.conf`), and
  `image-size.mjs`. `tools/prerender.mjs` also writes `sitemap.xml` in production, which also requires
  `gazette.signup.buttondown` there.
- Pages: `site/pages/gazette.mjs` (front page, back issues, posts, the Morgue, the Wire, and
  `connectedTo`), styles `site/styles/gazette-head.css` (the paper, the top bar and the nameplate,
  shared with the world) and `gazette.css`, scripts `site/gazette/` (`app.js`, `fit.js`, `seen.js`).
- The paper's grain and fibers are now bitmap tiles (`site/styles/paper/`, made by
  `tools/paper-tiles.mjs` from r3-02's SVGs, which Chrome draws identically). As SVG filters they
  made every frame of the hand-off stall in headless Chromium, and cost the same on every scroll.
- The world: `site/world/handoff.js` and `styles/handoff.css`. `content/world.yaml` gives the
  Writing island `page: /writing/`; the router hands that path to the hand-off instead of routing
  it, and the build skips the island's world page. `site/boot.js` marks a return from the Gazette
  (`html.from-gazette`).
- "Connected to": the Notes tab of the plain project page and of both world folders lists the posts
  and telegrams that name the project, under "In the Gazette" (nothing names one yet).

**The hand-off, as built (for fine-tuning).**
- Leaving: the island (or Writing in the chart, or the console's `go /writing`) closes any card,
  glides the camera to the telegraph office (1.1 s), and 0.56 s in, the sheet rises (0.8 s,
  `cubic-bezier(.22, .75, .18, 1)`). Then the world stops drawing and the browser loads
  `/writing/`. The sheet is the front page's own top bar and nameplate, made by the build
  (`worldData.gazette`), with the same Wire ear count, so the Gazette paints exactly over it
  (checked by screenshot: identical on a phone). `/writing/` is prefetched when a pointer rests on
  the island and as the glide starts.
- No cross-document view transition after all. Chrome keeps the old page on screen until the new
  one paints, which hides the join on its own, and a transition only one page opted into logged
  errors (and drew strangely in the emulator).
- Coming back: "← benratkey.com" leaves `br:from` in sessionStorage. The world starts under plain
  paper, the camera on the Writing island. After the first frame, the paper slides down (0.8 s)
  and the camera pulls out to the overview (1.7 s). The paper also goes by itself after 4 s if
  the script never gets there.
- The back button from the Gazette restores the world from the back/forward cache: the sheet comes
  down and the camera pulls out.
- Reduced motion: no glide; the sheet fades in (0.3 s), and the paper fades out on the way back.

**Tests.** `test/unit/writing.test.js` and `gazette.test.js`: fidelity, the loader's refusals,
Morse, packing, editions, pages, microformats (`microformats-parser`), the feeds, the redirects
(every URL in `archive/2026-ghost/urls.txt` lands on a page; the committed nginx map matches),
"Connected to", and the hand-off's data. Smoke: every Gazette path on phone and desktop, the
Wire's arrival, the hand-off both ways, the redirects through the preview server, and the feeds
parsed by the browser. 138 unit tests and 162 smoke tests pass.

**Left for Ben.**
- Write the slots (`npm run slots`): the Gazette's description, the Wire's description, the
  sign-up heading and line, and optionally the tagline under the masthead.
- Make the Buttondown account and put its username in `content/gazette.yaml`
  (`signup.buttondown`). A production build refuses to run without it.
- **The CSP needs `form-action 'self' https://buttondown.com`** for the sign-up to post. It's in
  `deploy/benratkey-security-headers.conf` on the VPS, so it waits for his OK (staging now, or at
  launch).
- At launch: include `deploy/redirects-benratkey.conf` in the production site (deploy/DEPLOY.md).
- Try the hand-off on the Pixel and say what to change: timings, the rise, the return.
