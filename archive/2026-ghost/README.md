# The Ghost site (what-hath-god-wrought.ghost.io), captured 2026-12-11

A snapshot of the Ghost(Pro) site at www.benratkey.com, taken before it's retired (`docs/build-plan.md`, decision 4). It's for two things:
- the Colophon's version archive (screenshots);
- a backup of the posts and their images, independent of the Ghost JSON export.

The posts were imported into `content/writing/` on 2026-12-12 from Ben's Ghost JSON export (kept outside the repo, because it holds drafts and settings) with `tools/import-ghost.mjs`, taking the images from `images/` here. `test/unit/writing.test.js` checks the imported words against `html/` word for word.

## What's here

| Path | What |
|---|---|
| `urls.txt` | Every URL in Ghost's sitemap: the home page, About, 8 posts, the author page and 5 tag pages. There's no `/page/2/`. |
| `html/` | Each URL's HTML as served, plus `rss.xml` (the full text of all 8 posts) and the sitemaps. File names are the path with `/` → `_`; the home page is `index.html`. |
| `images/` | All 54 original images the pages use (40 JPEG, 14 PNG). Paths mirror Ghost's `/content/images/…`; Ghost's resized and WebP copies were reduced to their originals. |
| `screenshots/desktop/` | Full-page JPEGs at 1440 px wide, 1× |
| `screenshots/phone/` | Full-page JPEGs at 412 px wide, 2× (a Pixel-sized phone layout) |

**The posts on Ghost:**
- Weekly round up #01, #02, #03
- books I read in 2023
- advice to my past self
- an open letter to jesus christ
- the two worldview interviews (deepfates, BEAST)

"Philadelphia and Vibecamp" was never on Ghost. It's in `archive/2023-courier/philadelphia-01.html`.

## How it was made

- **Pages, the feed and images:** `curl` from the public site. Images came from `storage.ghost.io`, Ghost(Pro)'s image host.
- **Screenshots:** `tools/capture-ghost.mjs` (headless Chromium via Playwright). Each page is scrolled to the bottom first, so lazy images load.

The HTML is exactly as Ghost served it, so it still references Ghost's scripts and stylesheets and won't render the same way offline. The screenshots are the visual record.
