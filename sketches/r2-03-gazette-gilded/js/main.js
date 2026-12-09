// r2-03 Gilded: router and views for the "What Hath God Wrought" blog prototype.
// Routes (hash): #/  #/wire  #/post/advice-to-my-past-self  #/back-issues[/<edition>]  #/edition/<id>  #/morgue

import { POSTS, SERIES, EDITIONS, POST_PAGE, TELEGRAMS, byId, fmtDate, fmtLong, fmtWords, readMins, roman, ymd } from "./data.js";
import { fillInitial, initialHTML, prime as primeGold } from "./gild.js";
import { renderWire, latestSlips, unseenCount } from "./wire.js";
import { startAmbience, ambienceLabel } from "./ambient.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app");

/* ---------------- shared bits ---------------- */
const postHref = (p) => (p.id === POST_PAGE ? `#/post/${p.id}` : "#");
const postAttrs = (p) => (p.id === POST_PAGE ? "" : ` data-nopage="${p.title}"`);
const link = (p, text = p.title) => `<a href="${postHref(p)}"${postAttrs(p)}>${text}</a>`;
const byline = (p) => `<p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time><span class="dot">·</span>${fmtWords(p.words)}<span class="dot">·</span>${readMins(p.words)}</p>`;
const label = (l) => `<span class="label">${l}</span>`;

const NAV = [["#/", "Front page", "front"], ["#/wire", "The Wire", "wire"], ["#/back-issues", "Back issues", "cards"], ["#/morgue", "The morgue", "morgue"]];
const sections = (cur) => `<nav class="sections" aria-label="Sections">${NAV.map(([h, t, k]) =>
  `<a href="${h}"${k === cur ? ' aria-current="page"' : ""}>${t}${k === "wire" ? '<span class="nav-lamp" data-unseen></span>' : ""}</a>`).join("")}</nav>`;

const MORSE = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
function morseSVG() {
  let x = 0; const parts = [];
  for (const ch of "WHAT HATH GOD WROUGHT") {
    if (ch === " ") { x += 10; continue; }
    for (const sym of MORSE[ch]) { const w = sym === "." ? 3 : 10; parts.push(`<rect x="${x}" y="5" width="${w}" height="2.4" rx="1.2"/>`); x += w + 3; }
    x += 6;
  }
  x -= 9;
  return `<svg viewBox="-2 0 ${x + 4} 12" preserveAspectRatio="xMidYMid meet" role="img" aria-label="What hath god wrought, in Morse code">${parts.join("")}</svg>`;
}

function masthead(ed, view) {
  const now = new Date();
  const isBack = !ed.current;
  const count = POSTS.filter((p) => p.date <= ed.printed).length;
  const vol = isBack ? ed.vol : roman(now.getFullYear() - 2021 + 1);
  const day = isBack ? fmtLong(ed.printed) : now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  return `
  <header class="mast">
    <div class="mast-top">
      <span>Vol. ${vol} · No. ${count}</span>
      <span class="mast-weather">${isBack ? "Back issue" : `<i>Weather</i> <b data-weather>${ambienceLabel()}</b>`}</span>
      <span>${day}</span>
    </div>
    <h1 class="masthead"><a href="#/" aria-label="What Hath God Wrought, front page"><span class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></span></a></h1>
    ${isBack ? `<div class="back-stamp" aria-hidden="true">Back issue<small>${ed.name}</small></div>` : ""}
    <div class="morse" aria-hidden="true">${morseSVG()}</div>
    ${isBack ? "" : '<div class="tagline"><div class="copy-slot">Optional: one line under the masthead</div></div>'}
    ${sections(view)}
  </header>`;
}

function miniMast(view) {
  return `
  <header class="mast mini">
    <a class="mini-name" href="#/">What Hath God Wrought</a>
    <div class="morse" aria-hidden="true">${morseSVG()}</div>
    ${sections(view)}
  </header>`;
}

const footer = () => `
  <footer class="sheet-foot">
    <a href="#" data-placeholder="RSS feed">Subscribe: RSS</a>
    <a href="#/back-issues">Back issues</a>
    <a href="#/morgue">The morgue</a>
    <a href="#" data-placeholder="The benratkey.com home page">← benratkey.com</a>
    <span class="foot-end">End of edition</span>
  </footer>`;

const SERIES_ICON = {
  key: '<svg viewBox="0 0 40 24" class="s-icon" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle class="accent" cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>',
  globe: '<svg viewBox="0 0 24 24" class="s-icon" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 9h17M3.5 15h17" stroke="currentColor" stroke-width="1.4"/><circle class="accent" cx="18" cy="6" r="2.4"/></svg>',
};

/* ---------------- the broadsheet (current edition and back issues) ---------------- */
// Size from recency and length: long posts span both columns; newer, longer posts get bigger heads.
function weight(p, ed) {
  const age = (Date.parse(ed.printed) - Date.parse(p.date)) / 3.15e10;
  const rec = age < 1 ? 1 : age < 2.5 ? 0.82 : 0.68;
  return Math.sqrt(p.words / 1000) * rec;
}
const tier = (w) => (w >= 1.25 ? "h-l" : w >= 0.9 ? "h-m" : "h-s");
const excerptPrompt = (p) => (p.words >= 1800 ? "Excerpt: two or three lines" : p.words >= 1100 ? "Excerpt: one or two lines" : "Excerpt: one line");
const halftone = (cls = "") => `<figure class="photo ${cls}"><span class="photo-tag">photo</span></figure>`;

function storyHTML(p, ed, span) {
  const w = weight(p, ed);
  const pull = p.id === POST_PAGE ? `<div class="pull"><span class="q" aria-hidden="true">“</span><span class="copy-slot">Pull quote from the post</span></div>` : "";
  return `
  <article class="story span${span} ${tier(w)}">
    <p class="kicker">${label(p.label)}</p>
    <h3 class="head">${link(p)}</h3>
    ${byline(p)}
    ${span === 2 ? `<div class="story-2">${halftone("photo-sm")}<div class="s2-text"><div class="copy-slot">${excerptPrompt(p)}</div><p class="jump">${link(p, "Read in full →")}</p></div></div>`
      : `<div class="copy-slot">${excerptPrompt(p)}</div>${pull}<p class="jump">${link(p, "Read →")}</p>`}
  </article>`;
}

function seriesHTML(key, members, lead, ed, span) {
  const s = SERIES[key];
  const wide = span === 2;
  const all = POSTS.filter((p) => p.series === key && p.date <= ed.printed).length;
  const leadNote = lead && lead.series === key ? `<p class="s-note">No. ${lead.no} leads this edition ↑</p>` : "";
  return `
  <section class="series span${wide ? 2 : 1}">
    <header class="s-head">${SERIES_ICON[s.icon]}<div><p class="s-title">${s.name}</p><p class="s-sub">${label(s.label)} ${s.kind} · ${all} ${key === "wru" ? "issues" : "conversations"}</p></div></header>
    ${leadNote}
    <div class="s-items">${members.map((p) => `
      <article class="s-item">
        ${p.no ? `<p class="s-no">No. ${p.no}</p>` : ""}
        <h3 class="head">${link(p, p.short || p.title)}</h3>
        ${byline(p)}
        <div class="copy-slot">${excerptPrompt(p)}</div>
      </article>`).join("")}</div>
    ${key === "wru" && ed.current ? '<p class="s-foot">Next issue: <span class="blank">________</span></p>' : ""}
  </section>`;
}

function leadHTML(p) {
  const kick = p.series ? `${label(p.label)} <span>${SERIES[p.series].name} · No. ${p.no}</span>` : label(p.label);
  return `
  <article class="lead">
    <p class="kicker">${kick} <span class="latest">Lead</span></p>
    <h2 class="headline">${link(p)}</h2>
    ${byline(p)}
    <div class="lead-body">
      <div class="lead-text">
        <div class="dropcap">
          ${initialHTML(p.title[0].toUpperCase(), "lead-initial")}
          <div class="copy-slot para">Opening paragraph (its first letter becomes the gilded initial)</div>
        </div>
        <p class="jump">${link(p, "Continue reading →")}</p>
      </div>
      ${halftone("photo-lead")}
    </div>
  </article>`;
}

// Pack blocks into rows of two columns: a wide block takes a row; a narrow one waits for the next narrow
// one to share its row (newspaper "dense" packing). A narrow block left alone is widened.
function blocksFor(posts, lead, ed) {
  const blocks = [], done = new Set();
  for (const p of posts) {
    if (p === lead || done.has(p.series)) continue;
    if (p.series) {
      done.add(p.series);
      const members = posts.filter((q) => q.series === p.series && q !== lead);
      const wide = members.length > 1 && members.reduce((a, q) => a + q.words, 0) >= 4000;
      blocks.push({ span: wide ? 2 : 1, html: (span) => seriesHTML(p.series, members, lead, ed, span) });
    } else blocks.push({ span: p.words >= 1800 ? 2 : 1, html: (span) => storyHTML(p, ed, span) });
  }
  const rows = [];
  let waiting = null;
  for (const b of blocks) {
    if (b.span === 2) { rows.push([b]); continue; }
    if (waiting) { waiting.push(b); waiting = null; }
    else { waiting = [b]; rows.push(waiting); }
  }
  return rows.map((r) => r.length === 2
    ? `<div class="row two">${r[0].html(1)}${r[1].html(1)}</div>`
    : `<div class="row one">${r[0].html(2)}</div>`).join("");
}

function sidebarCurrent() {
  return `
  <aside class="side">
    <section class="wire-latest">
      <a class="wl-head" href="#/wire"><span class="lamp" data-unseen-lamp></span><span>Latest from the Wire</span><span class="wl-count" data-unseen-count></span></a>
      <div class="mini-slips">${latestSlips(3)}</div>
      <a class="wl-more" href="#/wire">All ${TELEGRAMS.length} telegrams on the Wire →</a>
    </section>
    <a class="files-teaser" href="#/back-issues">
      <span class="ft-cards" aria-hidden="true">
        ${EDITIONS.slice(1).concat([{ name: "Morgue" }]).reverse().map((e, i) => `<span class="ft-card" style="--i:${i}"><span class="ft-tab">${e.id ? e.id.replace("-20", "–") : "Morgue"}</span></span>`).join("")}
        <span class="ft-card front" style="--i:3"><span class="ft-tab">2026</span><span class="ft-lines"></span></span>
      </span>
      <span class="ft-label">Back issues<small>Past front pages, on index cards</small></span>
    </a>
    <a class="morgue-link" href="#/morgue">The morgue<small>Every post, by date</small></a>
  </aside>`;
}

function sidebarBack(ed) {
  const i = EDITIONS.indexOf(ed);
  const newer = EDITIONS[i - 1], older = EDITIONS[i + 1];
  return `
  <aside class="side">
    <div class="index-card edition-card">
      <p class="ic-head"><span>${ed.name}</span><span class="ic-call">WHGW · E${EDITIONS.length - i}</span></p>
      <dl class="ic-fields">
        <div><dt>Printed</dt><dd>${fmtDate(ed.printed)}</dd></div>
        <div><dt>Covers</dt><dd>${ed.range}</dd></div>
        <div><dt>Posts</dt><dd>${ed.posts.length}</dd></div>
      </dl>
      <p class="ic-links">
        ${newer ? `<a href="${newer.current ? "#/" : `#/edition/${newer.id}`}">← Newer: ${newer.current ? "today's front page" : newer.name}</a>` : ""}
        ${older ? `<a href="#/edition/${older.id}">Older: ${older.name} →</a>` : ""}
        <a href="#/back-issues/${ed.id}">Back to the card file</a>
      </p>
    </div>
  </aside>`;
}

function front(ed) {
  const posts = ed.posts.map(byId).sort((a, b) => b.date.localeCompare(a.date));
  const lead = posts[0];
  app.innerHTML = `
  <main class="sheet view ${ed.current ? "" : "is-back"}">
    ${masthead(ed, ed.current ? "front" : "cards")}
    ${ed.current ? "" : `<p class="back-banner">You're reading a back issue, the <b>${ed.name}</b>. <a href="#/">Today's front page →</a></p>`}
    <div class="front">
      <div class="lead-area">${leadHTML(lead)}</div>
      ${ed.current ? sidebarCurrent() : sidebarBack(ed)}
      <div class="items">${blocksFor(posts, lead, ed)}</div>
    </div>
    ${footer()}
  </main>`;
  fitMasthead();
}

/* ---------------- the post page ---------------- */
function postPage(id) {
  const p = byId(id);
  if (!p || id !== POST_PAGE) return notHere(p);
  const i = POSTS.indexOf(p);
  const newer = POSTS[i - 1], older = POSTS[i + 1];
  const same = POSTS.filter((q) => q.label === p.label && q !== p);
  app.innerHTML = `
  <main class="post-view view">
    ${miniMast(null)}
    <article class="post">
      <aside class="post-meta">
        <p class="kicker">${label(p.label)}</p>
        <p><time datetime="${p.date}">${fmtLong(p.date)}</time></p>
        <p>${fmtWords(p.words)}<br>${readMins(p.words)}</p>
        ${same.length ? `<p class="meta-more"><span>More ${p.label.toLowerCase()}s</span>${same.map((q) => link(q)).join("")}</p>` : ""}
      </aside>
      <div class="post-main">
        <h1 class="post-title">${p.title}</h1>
        <div class="copy-slot standfirst">Standfirst: one or two lines</div>
        <div class="post-rule"></div>
        <div class="post-body">
          <div class="dropcap">
            ${initialHTML(p.title[0].toUpperCase(), "post-initial")}
            <div class="copy-slot para p-long">First paragraph (its first letter becomes the gilded initial)</div>
          </div>
          <div class="copy-slot para p-mid">Paragraph</div>
          <div class="copy-slot para p-long">Paragraph</div>
          <div class="copy-slot subhead">Optional subhead</div>
          <div class="copy-slot para p-mid">Paragraph</div>
          <blockquote class="pull-big"><span class="q" aria-hidden="true">“</span><div class="copy-slot">Pull quote: one line from the post</div></blockquote>
          <div class="copy-slot para p-long">Paragraph</div>
          <div class="copy-slot para p-short">Closing paragraph</div>
          <div class="copy-slot signoff">Sign-off</div>
          <p class="end-mark" aria-label="End">· — · &nbsp;STOP&nbsp; · — ·</p>
        </div>
        <nav class="prevnext" aria-label="More posts">
          ${older ? `<a href="${postHref(older)}"${postAttrs(older)} class="pn older"><small>← Older · ${older.label}</small><span>${older.title}</span><em>${fmtDate(older.date)}</em></a>` : "<span></span>"}
          ${newer ? `<a href="${postHref(newer)}"${postAttrs(newer)} class="pn newer"><small>Newer · ${newer.label} →</small><span>${newer.title}</span><em>${fmtDate(newer.date)}</em></a>` : ""}
        </nav>
        <p class="post-back"><a href="#/">← Back to the front page</a><a href="#/morgue">Every post, in the morgue</a></p>
      </div>
    </article>
    ${footer()}
  </main>`;
}

function notHere() {
  front(EDITIONS[0]);
  toast("Only <b>advice to my past self</b> has a page in this prototype");
}

/* ---------------- the morgue ---------------- */
function morgue() {
  const years = [...new Set(POSTS.map((p) => ymd(p.date).y))];
  app.innerHTML = `
  <main class="morgue-view view">
    ${miniMast("morgue")}
    <div class="morgue">
      <h1 class="page-h">The morgue</h1>
      <p class="page-sub">Every post, by date · ${POSTS.length} on file</p>
      ${years.map((y) => `
        <section class="m-year">
          <h2>${y}</h2>
          <ol>${POSTS.filter((p) => ymd(p.date).y === y).map((p) => `
            <li><time datetime="${p.date}">${fmtDate(p.date).replace(/, \d+$/, "")}</time>${link(p)}<span class="m-label">${p.label}</span><span class="m-words">${p.words.toLocaleString("en-US")}</span></li>`).join("")}</ol>
        </section>`).join("")}
      <p class="morgue-foot"><a href="#/back-issues">Back issues, as front pages →</a></p>
    </div>
    ${footer()}
  </main>`;
}

/* ---------------- back issues: a card file ---------------- */
const CARDS = [
  ...EDITIONS.map((e) => ({ kind: "edition", id: e.id, tab: e.id.replace("-20", "–"), ed: e })),
  { kind: "morgue", id: "morgue", tab: "Morgue" },
];
let cardIdx = 0;

function cardHTML(c) {
  if (c.kind === "morgue") {
    return `
    <div class="ic-head"><span>The morgue</span><span class="ic-call">WHGW · M</span></div>
    <dl class="ic-fields"><div><dt>Holds</dt><dd>Every post, by date</dd></div><div><dt>Posts</dt><dd>${POSTS.length}</dd></div><div><dt>Years</dt><dd>2021 – 2026</dd></div></dl>
    <ol class="ic-list">${[2026, 2024, 2023, 2022, 2021].map((y) => `<li><span>${y}</span><span>${((n) => `${n} post${n === 1 ? "" : "s"}`)(POSTS.filter((p) => ymd(p.date).y === y).length)}</span></li>`).join("")}</ol>
    <a class="ic-open" href="#/morgue">Open the morgue →</a>`;
  }
  const e = c.ed, posts = e.posts.map(byId);
  return `
    <div class="ic-head"><span>${e.name}</span><span class="ic-call">WHGW · E${EDITIONS.length - EDITIONS.indexOf(e)}</span></div>
    <dl class="ic-fields"><div><dt>Printed</dt><dd>${fmtDate(e.printed)}</dd></div><div><dt>Covers</dt><dd>${e.range}</dd></div><div><dt>Lead</dt><dd>${posts[0].title}</dd></div></dl>
    <ol class="ic-list">${posts.slice(0, 4).map((p) => `<li><span>${p.title}</span><span>${p.label}</span></li>`).join("")}${posts.length > 4 ? `<li class="more"><span>and ${posts.length - 4} more</span></li>` : ""}</ol>
    ${e.current ? '<span class="ic-stamp">Current</span>' : ""}
    <a class="ic-open" href="${e.current ? "#/" : `#/edition/${e.id}`}">${e.current ? "Open today's front page →" : "Open this front page →"}</a>`;
}

function cardFile(id) {
  const i = CARDS.findIndex((c) => c.id === id);
  cardIdx = i >= 0 ? i : 0;
  app.innerHTML = `
  <main class="cards-view view">
    ${miniMast("cards")}
    <div class="cardfile-wrap">
      <h1 class="page-h">Back issues</h1>
      <p class="page-sub">Past front pages, filed by edition · flip through the cards</p>
      <div class="cardfile" id="cardfile" tabindex="0" aria-roledescription="card file" aria-label="Back issues card file. Use the arrow keys to flip.">
        <div class="tabs" role="tablist">${CARDS.map((c, k) => `<button type="button" role="tab" class="tab" data-k="${k}" style="--k:${k}">${c.tab}</button>`).join("")}</div>
        <div class="cf-stack">${CARDS.map((c, k) => `<article class="index-card fc" data-k="${k}">${cardHTML(c)}</article>`).join("")}</div>
        <div class="drawer" aria-hidden="true"><span class="drawer-label">Back issues · WHGW</span><span class="drawer-pull"></span></div>
      </div>
      <div class="flip-ctl">
        <button type="button" class="flip" data-d="-1" aria-label="Previous card">‹</button>
        <span class="flip-count" id="flipCount"></span>
        <button type="button" class="flip" data-d="1" aria-label="Next card">›</button>
      </div>
      <p class="page-sub hint">Swipe the card, tap a tab, or use ← →</p>
    </div>
    ${footer()}
  </main>`;
  layoutCards(true);
  const cf = $("#cardfile");
  // swipe on the stack
  let sx = null, sy = 0;
  const stack = $(".cf-stack", cf);
  stack.addEventListener("pointerdown", (e) => { if (e.target.closest("a")) return; sx = e.clientX; sy = e.clientY; });
  stack.addEventListener("pointerup", (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1);
    else if (Math.abs(dy) > 40 && dy > 0) flip(1); // pull the front card down to flip it forward
  });
  stack.addEventListener("pointercancel", () => (sx = null));
  cf.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); flip(1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); flip(-1); }
  });
}

function layoutCards(initial) {
  const n = CARDS.length;
  $$(".fc").forEach((el) => {
    const k = +el.dataset.k;
    const d = (k - cardIdx + n) % n; // 0 = front
    el.style.setProperty("--d", d);
    el.classList.toggle("is-front", d === 0);
    el.setAttribute("aria-hidden", String(d !== 0));
    el.inert = d !== 0;
  });
  $$(".tab").forEach((t) => {
    const k = +t.dataset.k;
    t.setAttribute("aria-selected", String(k === cardIdx));
    t.style.setProperty("--d", (k - cardIdx + n) % n);
  });
  $("#flipCount").textContent = `${cardIdx + 1} / ${n}`;
  if (!initial) history.replaceState(null, "", `#/back-issues/${CARDS[cardIdx].id}`);
}

function goCard(k) {
  if (k === cardIdx) return;
  const front = $(`.fc[data-k="${cardIdx}"]`);
  if (!reduce) { front.classList.add("tipping"); setTimeout(() => front.classList.remove("tipping"), 520); }
  cardIdx = k;
  layoutCards(false);
}

function flip(dir) {
  const n = CARDS.length;
  const front = $(`.fc[data-k="${cardIdx}"]`);
  if (dir > 0 && !reduce) {
    // the front card tips forward out of the file, then drops in at the back
    front.classList.add("tipping");
    setTimeout(() => front.classList.remove("tipping"), 520);
  }
  cardIdx = (cardIdx + dir + n) % n;
  if (dir < 0 && !reduce) {
    const nf = $(`.fc[data-k="${cardIdx}"]`);
    nf.classList.add("rising");
    setTimeout(() => nf.classList.remove("rising"), 520);
  }
  layoutCards(false);
}

/* ---------------- router ---------------- */
let cleanupView = null;
const scrolls = {};
let navByClick = false;

function route() {
  cleanupView?.(); cleanupView = null;
  const h = location.hash.replace(/^#/, "") || "/";
  let m, view = "front";
  if (h === "/" || h === "") front(EDITIONS[0]);
  else if (h === "/wire") { view = "wire"; cleanupView = renderWire(app); }
  else if ((m = h.match(/^\/post\/([\w-]+)$/))) { view = "post"; postPage(m[1]); }
  else if ((m = h.match(/^\/back-issues(?:\/([\w-]+))?$/))) { view = "cards"; cardFile(m[1]); }
  else if ((m = h.match(/^\/edition\/([\w-]+)$/))) {
    const ed = EDITIONS.find((e) => e.id === m[1]);
    if (!ed || ed.current) { history.replaceState(null, "", "#/"); front(EDITIONS[0]); }
    else { view = "back"; front(ed); }
  }
  else if (h === "/morgue") { view = "morgue"; morgue(); }
  else { history.replaceState(null, "", "#/"); front(EDITIONS[0]); toast("That page isn't in this prototype"); }
  document.body.dataset.view = view;
  $$(".initial[data-letter]").forEach(fillInitial);
  primeGold();
  updateUnseen();
  const titles = { front: "What Hath God Wrought", wire: "The Wire", post: "advice to my past self", cards: "Back issues", back: "Back issue", morgue: "The morgue" };
  document.title = `${titles[view]} · benratkey.com`;
}

function updateUnseen() {
  const n = unseenCount();
  $$("[data-unseen-count]").forEach((el) => (el.textContent = n ? `${n} new` : "all read"));
  $$("[data-unseen-lamp], [data-unseen]").forEach((el) => el.classList.toggle("on", n > 0));
}

history.scrollRestoration = "manual";
document.addEventListener("click", (e) => {
  const a = e.target.closest("a");
  const nop = e.target.closest("[data-nopage]");
  if (nop) { e.preventDefault(); toast(`<b>${nop.dataset.nopage}</b> · only “advice to my past self” has a page in this prototype`); return; }
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`${ph.dataset.placeholder} · outside this prototype`); return; }
  const tab = e.target.closest(".tab");
  if (tab) { goCard(+tab.dataset.k); return; }
  const fl = e.target.closest(".flip");
  if (fl) { flip(+fl.dataset.d); return; }
  if (a && a.getAttribute("href")?.startsWith("#/")) {
    if (a.getAttribute("href") === location.hash || (a.getAttribute("href") === "#/" && !location.hash)) { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" }); return; }
    scrolls[location.hash || "#/"] = scrollY;
    navByClick = true;
  }
});
addEventListener("hashchange", () => {
  route();
  const y = navByClick ? 0 : scrolls[location.hash || "#/"] || 0;
  navByClick = false;
  scrollTo({ top: y, behavior: "instant" });
});
addEventListener("storage", updateUnseen);

/* ---------------- masthead fit ---------------- */
const SCALE = 1.12;
function fitMasthead() {
  const mast = $(".masthead"), line = $(".mh-line");
  if (!mast || !line) return;
  const stack = innerWidth < 640;
  mast.classList.toggle("stack", stack);
  mast.style.fontSize = "100px";
  const avail = mast.clientWidth * (stack ? 1 : 0.94);
  const fs = Math.min(150, (100 * avail) / (line.offsetWidth * SCALE));
  mast.style.fontSize = fs.toFixed(2) + "px";
}
document.fonts.ready.then(fitMasthead);
document.fonts.addEventListener?.("loadingdone", () => { fitMasthead(); primeGold(); });
addEventListener("resize", fitMasthead);

/* ---------------- toast ---------------- */
const toastEl = $("#toast"); let toastT;
export function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2800);
}

startAmbience();
route();
