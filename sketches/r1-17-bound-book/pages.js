// Page content for the bound book. Index = physical page side.
// Even index = recto (right-hand page), odd = verso (left-hand page).
// Arabic folio n lives at index n + 5. Every bit of real prose is a copy slot.

const slot = (t, cls = "") => `<div class="copy-slot ${cls}">${t}</div>`;
// inline-safe slot for margin notes (a <div> inside <p> would break the paragraph)
const nslot = (t) => `<span class="copy-slot">${t}</span>`;
const sn = (html) =>
  `<span class="sn-wrap"><button class="sn-mark" type="button" aria-label="Show margin note">note</button><span class="sn">${html}</span></span>`;
const fnRef = (sym, id) => `<a class="fn-ref" href="#${id}" data-fn="${id}">${sym}</a>`;
const go = (p, label) => `<a href="#" class="xref" data-p="${p}">${label}</a>`;
const sprig = `<svg class="sprig" viewBox="0 0 120 40" aria-hidden="true"><path d="M6 20 H114" /><path d="M60 20 c-6-10-16-14-26-12 c8 2 16 6 26 12 c6-10 16-14 26-12 c-8 2-16 6-26 12 M42 20 c-4 6-12 8-18 7 c6-3 12-6 18-7 M78 20 c4 6 12 8 18 7 c-6-3-12-6-18-7" /><circle cx="60" cy="20" r="2.4" /></svg>`;

const P = (n) => n + 5; // folio → page index

export const CHAPTERS = [
  { num: "I", title: "Projects", p: P(1) },
  { num: "II", title: "Writing", sub: "What Hath God Wrought", p: P(5) },
  { num: "III", title: "Guestbook", p: P(7) },
  { num: "IV", title: "About", p: P(9) },
];

function project(name, tag, refs = "", note = "") {
  return `<section class="entry">
    <h3>${name}${refs}${note ? sn(note) : ""}</h3>
    <p class="tag">${tag}</p>
    ${slot("Blurb: what it is, why you made it")}
    <a href="#" class="more">Read the chapter →</a>
  </section>`;
}

function opening(num, title, sub, initial, extra = "") {
  return `<div class="opening">
    <p class="ch-num">Chapter ${num}</p>
    <h2 class="ch-title">${title}</h2>
    ${sub ? `<p class="ch-sub">${sub}</p>` : ""}
    ${sprig}
    <div class="lede"><span class="initial" aria-hidden="true">${initial}</span>${slot("Chapter opening: a few lines to set the scene")}</div>
    ${extra}
  </div>`;
}

export const PAGES = [
  // 0 front cover
  {
    kind: "cover front",
    html: `<div class="cover-frame">
      <p class="cover-kicker copy-slot">Cover line, optional</p>
      <h1 class="cover-title">benratkey<span>.com</span></h1>
      ${sprig}
      <p class="cover-author">Ben Ratkey</p>
      <p class="cover-edition">New edition · 2026</p>
    </div>
    <p class="cover-hint">open ›</p>`,
  },
  // 1 inside front cover (endpaper)
  {
    kind: "endpaper",
    html: `<div class="bookplate">
      <p class="bp-ex">Ex libris</p>
      ${sprig}
      <p class="bp-line">this copy belongs to</p>
      <p class="bp-name">you, reading</p>
    </div>`,
  },
  // 2 title page
  {
    kind: "title",
    html: `<div class="title-page">
      <h1 class="tp-title">benratkey<span>.com</span></h1>
      ${slot("Subtitle: what this book is", "tp-sub")}
      <p class="tp-rule"></p>
      <p class="tp-author">Ben Ratkey</p>
      <div class="tp-imprint">${sprig}<p>Oregon · MMXXVI</p></div>
    </div>`,
  },
  // 3 copyright / imprint
  {
    kind: "front-imprint",
    html: `<div class="imprint-page">
      <div class="dedication">${slot("Dedication: for whom?")}</div>
      <div class="imprint">
        <p>Copyright © 2026 Ben Ratkey</p>
        <p>Set in Space Grotesk.</p>
        <p>Printed on laid paper, in your browser.</p>
        <p>Earlier editions: the Courier New site (2023); the Ghost blog.
          See ${go(P(11), "Colophon, p. 11")}.</p>
        <p class="imprint-num">10 9 8 7 6 5 4 3 2 1</p>
      </div>
    </div>`,
  },
  // 4 contents (p. v)
  {
    kind: "contents",
    chapter: "Contents",
    folio: "v",
    html: `<h2 class="contents-title">Contents</h2>
      <ol class="toc">
        <li><button data-p="${P(1)}"><span class="toc-num">I</span><span class="toc-name">Projects</span><span class="leader"></span><span class="toc-pg">1</span></button>
          <p class="toc-sub">
            ${go(P(2), "Memex")} · ${go(P(2), "Hard 17")} · ${go(P(2), "Mosswick")} · ${go(P(3), "Monoco")} · ${go(P(3), "Lumiere")} · ${go(P(3), "Flight award tracker")} · ${go(P(4), "Personal AI agent")} · ${go(P(4), "Time Travel")} · ${go(P(4), "Unciv controller support")}
          </p></li>
        <li><button data-p="${P(5)}"><span class="toc-num">II</span><span class="toc-name">Writing <em>What Hath God Wrought</em></span><span class="leader"></span><span class="toc-pg">5</span></button></li>
        <li><button data-p="${P(7)}"><span class="toc-num">III</span><span class="toc-name">Guestbook</span><span class="leader"></span><span class="toc-pg">7</span></button></li>
        <li><button data-p="${P(9)}"><span class="toc-num">IV</span><span class="toc-name">About</span><span class="leader"></span><span class="toc-pg">9</span></button>
          <p class="toc-sub">${go(P(10), "Contact")} · ${go(P(10), "Friends")}</p></li>
        <li class="toc-back"><button data-p="${P(11)}"><span class="toc-num"></span><span class="toc-name">Colophon</span><span class="leader"></span><span class="toc-pg">11</span></button></li>
        <li class="toc-back"><button data-p="${P(12)}"><span class="toc-num"></span><span class="toc-name">Index</span><span class="leader"></span><span class="toc-pg">12</span></button></li>
      </ol>`,
  },
  // 5 note on use (p. vi)
  {
    kind: "prose",
    chapter: "Contents",
    folio: "vi",
    html: `<div class="epigraph">${slot("Epigraph: a line you like, and who said it")}</div>
      <h3 class="small-head">A note on using this book</h3>
      <ul class="howto">
        <li><b>Turn a page:</b> drag a page corner, swipe, or press <kbd>←</kbd> <kbd>→</kbd>.</li>
        <li><b>Jump:</b> tap any entry in the Contents or the ${go(P(12), "Index")}.</li>
        <li><b>Footnotes:</b> tap a mark like this one${fnRef("*", "fn-5-1")} to find it below.</li>
        <li><b>Back to Contents:</b> pull the red ribbon.</li>
      </ul>`,
    notes: [["*", "fn-5-1", "Like this. Tap the ↩ to go back up."]],
  },
  // 6 p.1 Projects opening
  {
    kind: "prose opening",
    chapter: "Projects",
    folio: "1",
    html: opening("I", "Projects", "", "P", `<p class="in-chapter">Nine projects, ${go(P(2), "pp. 2–4")}.${sn(nslot("Margin: which one to start with"))}</p>`),
  },
  // 7 p.2
  {
    kind: "prose",
    chapter: "Projects",
    folio: "2",
    html: [
      project("Memex", "personal media tracker · public", "", "see also ${GO_BOOKS}"),
      project("Hard 17", "blackjack basic-strategy trainer · spaced repetition · public", fnRef("*", "fn-7-1")),
      project("Mosswick", "in-browser / PWA mobile game · public", fnRef("†", "fn-7-2"), "Playable now"),
    ].join(""),
    notes: [
      ["*", "fn-7-1", "H17: the dealer hits soft 17."],
      ["†", "fn-7-2", "At mosswick.benratkey.com."],
    ],
  },
  // 8 p.3
  {
    kind: "prose",
    chapter: "Projects",
    folio: "3",
    html: [
      project("Monoco", "task manager", "", nslot("Margin: an aside")),
      project("Lumiere", "personal CRM · social graph"),
      project("Flight award tracker", "built for a friend", fnRef("*", "fn-8-1")),
    ].join(""),
    notes: [["*", "fn-8-1", slot("Footnote: who it was for")]],
  },
  // 9 p.4
  {
    kind: "prose",
    chapter: "Projects",
    folio: "4",
    html: [
      project("Personal AI agent", "Claude Code on a home server", fnRef("*", "fn-9-1")),
      project("Time Travel", "an immersive history-simulation Claude skill", "", "a Claude skill"),
      project("Unciv controller support", "a console-style controller fork", fnRef("†", "fn-9-2")),
    ].join(""),
    notes: [
      ["*", "fn-9-1", "See also the ${COLO}."],
      ["†", "fn-9-2", "Unciv is an open-source remake of Civilization V."],
    ],
  },
  // 10 p.5 Writing opening
  {
    kind: "prose opening",
    chapter: "Writing",
    folio: "5",
    html: opening("II", "Writing", "What Hath God Wrought", "W", `<p class="in-chapter">Nine posts, newest first, ${go(P(6), "p. 6")}.${sn("A weekly round up began in May 2026.")}</p>`),
  },
  // 11 p.6 posts
  {
    kind: "prose",
    chapter: "Writing",
    folio: "6",
    html: `<ol class="posts">
      ${[
        ["Weekly round up #03: AI and tech", "Jun 24, 2026"],
        ["Weekly round up #02: Games and emulation", "Jun 11, 2026"],
        ["Weekly round up #01: Personal updates from Oregon", "May 27, 2026"],
        ["books I read in 2023", "Jan 17, 2024"],
        ["advice to my past self", "Jul 13, 2023"],
        ["Philadelphia and Vibecamp" + fnRef("*", "fn-11-1"), "Jun 12, 2023"],
        ["an open letter to jesus christ", "Jan 30, 2022"],
        ["worldview interview with deepfates" + fnRef("†", "fn-11-2"), "Dec 15, 2021"],
        ["worldview interview with BEAST" + fnRef("†", "fn-11-2"), "Oct 30, 2021"],
      ]
        .map(([t, d]) => `<li><a href="#" class="post">${t}</a>${sn(`<time>${d}</time>`)}</li>`)
        .join("")}
    </ol>
    ${slot("One line: what the blog is for", "posts-slot")}`,
    notes: [
      ["*", "fn-11-1", "Only on the old site; to be recovered."],
      ["†", "fn-11-2", slot("Footnote: about the interview series")],
    ],
  },
  // 12 p.7 Guestbook opening
  {
    kind: "prose opening",
    chapter: "Guestbook",
    folio: "7",
    html: opening(
      "III",
      "Guestbook",
      "",
      "G",
      `<form class="sign" autocomplete="off">
        <label>Your name<input name="name" maxlength="40" required></label>
        <label>A line<input name="line" maxlength="80"></label>
        <button type="submit">Sign the book</button>
        <p class="sign-ok" aria-live="polite"></p>
      </form>`
    ),
  },
  // 13 p.8 register
  {
    kind: "prose",
    chapter: "Guestbook",
    folio: "8",
    html: `<h3 class="small-head">Register of visitors${fnRef("*", "fn-13-1")}</h3><ol class="register"></ol>`,
    notes: [["*", "fn-13-1", "Signatures stay in this browser for now (sketch)."]],
  },
  // 14 p.9 About opening
  {
    kind: "prose opening",
    chapter: "About",
    folio: "9",
    html: opening(
      "IV",
      "About",
      "",
      "A",
      `<p class="in-chapter">The household${fnRef("*", "fn-14-1")}${sn(nslot("Margin: where you live"))}</p>`
    ),
    notes: [["*", "fn-14-1", "Pepper, a dachshund, and two cats."]],
  },
  // 15 p.10 Contact & Friends
  {
    kind: "prose",
    chapter: "About",
    folio: "10",
    html: `<h3 class="small-head">Contact</h3>
      ${slot("How to reach you")}
      <p class="kv"><span class="k">GitHub</span> chronotrigger21${sn("The 2023 site lives there too.")}</p>
      <h3 class="small-head">Friends &amp; neighbors</h3>
      ${slot("Friends: names and links, one per line")}
      <p class="kv">See also the ${go(P(7), "Guestbook, p. 7")}.</p>`,
  },
  // 16 p.11 Colophon
  {
    kind: "prose",
    chapter: "Colophon",
    folio: "11",
    html: `<h2 class="contents-title">Colophon</h2>
      <p class="kv"><span class="k">Type</span> Space Grotesk</p>
      <p class="kv"><span class="k">Paper</span> laid, CSS</p>
      <p class="kv"><span class="k">Binding</span> CSS 3D transforms</p>
      <p class="kv"><span class="k">Made with</span> Claude Code${fnRef("*", "fn-16-1")}</p>
      <h3 class="small-head">Editions</h3>
      <ol class="editions">
        <li><a href="#">The Courier New edition</a> <span>2023</span></li>
        <li><a href="#">The Ghost edition</a> <span>blog</span></li>
        <li><a href="#">This edition</a> <span>2026</span></li>
      </ol>
      ${slot("How this site was built, in a paragraph")}`,
    notes: [["*", "fn-16-1", "Every past design is kept in the archive."]],
  },
  // 17 p.12 Index
  {
    kind: "prose index-pg",
    chapter: "Index",
    folio: "12",
    html: `<h2 class="contents-title">Index</h2>
      <ul class="index-list">
        ${[
          ["AI", [4, 6]],
          ["blackjack", [2]],
          ["books", [6]],
          ["Claude", [4, 11]],
          ["contact", [10]],
          ["controllers", [4]],
          ["emulation", [6]],
          ["flights", [3]],
          ["friends", [10]],
          ["games", [2, 4, 6]],
          ["guestbook", [7, 8]],
          ["history", [4]],
          ["interviews", [6]],
          ["Oregon", [6]],
          ["Pepper", [9]],
          ["Philadelphia", [6]],
          ["projects", [1, 2, 3, 4]],
          ["tasks", [3]],
          ["Vibecamp", [6]],
          ["writing", [5, 6]],
        ]
          .map(([t, ps]) => `<li>${t}, ${ps.map((n) => go(P(n), n)).join(", ")}</li>`)
          .join("")}
      </ul>`,
  },
  // 18 inside back cover
  { kind: "endpaper", html: `<p class="endmark">${sprig}</p>` },
  // 19 back cover
  {
    kind: "cover back",
    html: `<div class="back-frame">
      ${slot("Back-cover blurb: the book in three lines")}
      <div class="barcode" aria-hidden="true"></div>
      <p class="back-url">benratkey.com</p>
    </div>`,
  },
];

// late-bound cross references inside notes/sidenotes
const fill = (s) => s.replace("${GO_BOOKS}", go(P(6), "books, p. 6")).replace("${COLO}", go(P(11), "Colophon"));
for (const pg of PAGES) {
  pg.html = fill(pg.html);
  if (pg.notes) pg.notes = pg.notes.map(([a, b, c]) => [a, b, fill(c)]);
}

export function renderPage(i) {
  const pg = PAGES[i];
  const side = i % 2 === 0 ? "recto" : "verso";
  const el = document.createElement("div");
  el.className = `page ${side} ${pg.kind}`;
  el.dataset.p = i;
  const isOpening = pg.kind.includes("opening");
  let out = "";
  if (pg.chapter && !isOpening) {
    out += `<header class="rh"><span class="rh-ch">${pg.chapter}</span><span class="rh-site">benratkey.com</span></header>`;
  }
  out += `<div class="body">${pg.html}</div>`;
  if (pg.notes) {
    out += `<ol class="fn">${pg.notes
      .map(([sym, id, text]) => `<li id="${id}"><span class="fn-sym">${sym}</span> ${text} <a href="#" class="fn-back" data-back="${id}" aria-label="Back to text">↩</a></li>`)
      .join("")}</ol>`;
  }
  if (pg.folio) out += `<div class="folio">${pg.folio}</div>`;
  el.innerHTML = out;
  return el;
}

export const pageLabel = (i) => {
  const pg = PAGES[i];
  if (!pg) return "";
  if (i === 0) return "Cover";
  if (i === PAGES.length - 1) return "Back cover";
  if (pg.folio) return pg.folio;
  return { 1: "Endpaper", 2: "Title page", 3: "Imprint", 18: "Endpaper" }[i] || "";
};
