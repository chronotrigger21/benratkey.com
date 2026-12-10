// r3-02 Gazette: the combined blog. Forked from r2-01 (typefaces, the Front page / Wire / Morgue pill, the Wire,
// the Morgue, the post page, back issues), with r2-05's masthead layout, its pinned Wire slips and its
// variable-width columns. No ambience: one fixed daytime palette.
// Routes (hash): #/ front page · #/wire · #/post/<slug> · #/morgue · #/issue/<year>
// Query: ?debug shows the masthead face toggle · ?mast=r2-01|r2-05 picks the masthead face (kept for the tab).

import { POSTS, SERIES, TELEGRAMS } from "./data.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $("#view");
const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");

// ---------- dates and small formatters ----------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parse = (d) => { const [y, m, dd] = d.slice(0, 10).split("-").map(Number); return { y, m, d: dd }; };
const fmtDate = (s) => { const p = parse(s); return `${MON[p.m - 1]} ${p.d}, ${p.y}`; };
const longDate = (s) => {
  const p = parse(s);
  return new Date(p.y, p.m - 1, p.d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
};
const words = (n) => n.toLocaleString("en-US") + " words";
const mins = (n) => Math.max(1, Math.round(n / 230)) + " min";
const roman = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
const vol = (year) => `Vol. ${roman(year - 2021 + 1)}`;
const href = (p) => `#/post/${p.slug}`;
const label = (p) => (p.series === "roundup" ? `Round-up · No. ${p.no}` : p.label);
const pad3 = (n) => String(n).padStart(3, "0");
const hh = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const MAXW = Math.max(...POSTS.map((p) => p.words));

// ---------- the masthead face (debug toggle; kept for the tab) ----------
const MASTS = ["r2-01", "r2-05"];
const DEFAULT_MAST = "r2-01";
const MAST_KEY = "r3-02:mast";
const ss = {
  get: () => { try { return sessionStorage.getItem(MAST_KEY); } catch { return null; } },
  set: (v) => { try { sessionStorage.setItem(MAST_KEY, v); } catch {} },
};
let mast = (() => {
  const q = params.get("mast");
  if (MASTS.includes(q)) { ss.set(q); return q; }
  const s = ss.get();
  return MASTS.includes(s) ? s : DEFAULT_MAST;
})();
function applyMast() {
  document.body.dataset.mast = mast;
  $$('input[name="mast"]').forEach((r) => (r.checked = r.value === mast));
  fitMasthead();
  if (mast === "r2-05") document.fonts.load('expanded 800 100px "Archivo"').then(fitMasthead, () => {});
}
function setMast(v) {
  mast = v; ss.set(v);
  if (params.has("mast")) { // keep a shared ?mast= link honest
    params.set("mast", v);
    history.replaceState(history.state, "", `${location.pathname}?${params.toString().replace(/=(&|$)/g, "$1")}${location.hash}`);
  }
  applyMast();
}

// ---------- the Wire's memory (localStorage) ----------
const SEEN_KEY = "r3-02:wire-seen";
function seenSet() {
  let raw = null;
  try { raw = localStorage.getItem(SEEN_KEY); } catch {}
  if (raw == null) {
    // First visit: the newest three count as new; the rest are already on file.
    const s = new Set(TELEGRAMS.slice(3).map((t) => t.id));
    saveSeen(s);
    return s;
  }
  try { return new Set(JSON.parse(raw)); } catch { return new Set(); }
}
function saveSeen(s) { try { localStorage.setItem(SEEN_KEY, JSON.stringify([...s])); } catch {} }
const unseenCount = () => { const s = seenSet(); return TELEGRAMS.filter((t) => !s.has(t.id)).length; };

// ---------- editions ----------
const YEARS = [...new Set(POSTS.map((p) => parse(p.date).y))].sort();
const FIRST = YEARS[0], LAST = YEARS[YEARS.length - 1];
function edition(year) {
  const posts = POSTS.filter((p) => parse(p.date).y <= year);
  return { year, posts, date: posts[0].date, back: year !== LAST };
}

// ---------- layout (from r2-05): width from length, position from date ----------
// Spans are out of 12 columns. Long posts span more; short ones a single narrow column.
const spanFor = (w) => (w >= 2500 ? 6 : w >= 1800 ? 5 : w >= 1300 ? 4 : 3);
const leadSpan = (w) => Math.min(8, Math.max(6, 6 + Math.floor(w / 700)));

function buildItems(posts) {
  const [lead, ...rest] = posts; // newest first
  const items = [{ type: "lead", post: lead, pref: leadSpan(lead.words), min: 6 }];
  const placed = new Set();
  const seriesItem = (id) => {
    placed.add(id);
    const members = rest.filter((q) => q.series === id);
    const pref = Math.min(9, members.reduce((s, q) => s + spanFor(q.words), 0));
    return { type: "series", id, members, lead: lead.series === id ? lead : null, pref: Math.max(4, pref), min: 4 };
  };
  if (lead.series && rest.some((q) => q.series === lead.series)) items.push(seriesItem(lead.series)); // beside the lead
  for (const p of rest) {
    if (p.series) { if (!placed.has(p.series)) items.push(seriesItem(p.series)); continue; }
    items.push({ type: "story", post: p, pref: spanFor(p.words), min: 3 });
  }
  return items;
}
// Greedy row packing: an item shrinks to fill a row's remainder if it can; otherwise the row closes and stretches.
function packRows(items) {
  const rows = []; let cur = [], used = 0;
  const close = () => {
    if (!cur.length) return;
    const total = cur.reduce((s, c) => s + c.span, 0);
    if (total < 12) {
      const raw = cur.map((c) => (c.span * 12) / total);
      cur.forEach((c, i) => (c.span = Math.floor(raw[i])));
      let left = 12 - cur.reduce((s, c) => s + c.span, 0);
      const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
      for (const [, i] of order) { if (!left) break; cur[i].span++; left--; }
    }
    rows.push(cur); cur = []; used = 0;
  };
  for (const it of items) {
    let s = it.pref;
    if (used + s > 12) {
      if (used && used + it.min <= 12) s = 12 - used;
      else close();
    }
    cur.push({ ...it, span: s }); used += s;
    if (used >= 12) close();
  }
  close();
  // Phone: short stories (span 3–4) pair up two across; a short story without a partner takes the full width.
  for (const row of rows) {
    let wait = null;
    for (const it of row) {
      const short = it.type === "story" && it.span <= 4;
      if (!short) { wait = null; continue; }
      if (wait) { wait.ph = "half"; it.ph = "half right"; wait = null; } else wait = it;
    }
  }
  return rows;
}

// ---------- shared pieces ----------
const slot = (text, cls = "") => `<div class="copy-slot ${cls}">${text}</div>`;
const photo = (cls = "") => `<figure class="photo ${cls}"><span class="photo-tag">photo</span></figure>`;
const byline = (p) => `<p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> ${mins(p.words)}</p>`;
const pull = () => `<blockquote class="pull"><span class="pull-mark" aria-hidden="true">“</span>${slot("Pull quote: one line from the post")}</blockquote>`;
const wbar = (p) => `<div class="words-bar" style="--w:${Math.round((p.words / MAXW) * 100)}%" title="${words(p.words)}: length sets the width"></div>`;

const ICONS = {
  key: `<svg viewBox="0 0 40 24" class="ico" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle class="hot" cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>`,
  mic: `<svg viewBox="0 0 40 24" class="ico" aria-hidden="true"><rect x="9" y="2" width="8" height="13" rx="4"/><rect x="23" y="2" width="8" height="13" rx="4"/><rect x="4" y="19" width="32" height="3" rx="1"/><circle class="hot" cx="20" cy="9" r="2.6"/><rect x="12" y="15" width="2" height="4"/><rect x="26" y="15" width="2" height="4"/></svg>`,
};

function morse(text = "WHAT HATH GOD WROUGHT") {
  const M = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
  let x = 0; const parts = [];
  for (const ch of text) {
    if (ch === " ") { x += 10; continue; }
    for (const sym of M[ch]) {
      const w = sym === "." ? 3 : 10;
      parts.push(`<rect x="${x}" y="5" width="${w}" height="3" rx="1.5"/>`);
      x += w + 3;
    }
    x += 6;
  }
  x -= 9;
  return `<div class="morse" aria-hidden="true"><svg viewBox="-2 0 ${x + 4} 13" preserveAspectRatio="xMidYMid meet">${parts.join("")}</svg></div>`;
}

// ---------- front page / back issue ----------
// The masthead layout is r2-05's: two ears on top, the masthead across the full width below them.
function masthead(ed) {
  const n = unseenCount();
  const right = ed.back
    ? `<a class="ear ear-btn" href="#/"><span class="ear-k">Back issue</span><span class="ear-v">The ${ed.year} edition</span><span class="ear-s">Today's paper →</span></a>`
    : `<a class="ear ear-btn" href="#/wire"><span class="ear-k">Also on the</span><span class="ear-v">Wire <span class="spark" aria-hidden="true">⌁</span></span><span class="ear-s">${n ? `<b>${n} new</b>` : `${TELEGRAMS.length} on file`}</span></a>`;
  return `
  <div class="ears">
    <div class="ear ear-section"><span class="ear-k">Section</span><span class="ear-v">Writing</span><span class="ear-s">benratkey.com</span></div>
    <h1 class="masthead" aria-label="What Hath God Wrought"><a href="#/" class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></a></h1>
    ${right}
  </div>
  ${morse()}
  <div class="dateline">
    <span>${vol(ed.year)} · No. ${ed.posts.length}</span>
    <span>${longDate(ed.back ? ed.date : todayISO())}</span>
    <span>${ed.back ? "Back issue" : "Price: free"}</span>
  </div>
  ${ed.back ? "" : `<div class="tagline">${slot("Optional: one line under the masthead")}</div>`}`;
}

function leadHTML(p) {
  const body = p.photo
    ? `${photo("photo-lead")}
       <div class="lead-text">
         ${slot("Standfirst: one or two lines on what this post covers", "standfirst")}
         ${slot("Opening paragraph")}
         <p class="jump"><a href="${href(p)}">Continued on p. 2 →</a></p>
       </div>`
    : `<div class="lead-text">${slot("Standfirst: one or two lines on what this post covers", "standfirst")}${p.pull ? pull() : ""}</div>
       <div class="lead-text">${slot("Opening paragraph")}<p class="jump"><a href="${href(p)}">Continued on p. 2 →</a></p></div>`;
  return `<article class="lead">
    <p class="kicker">${label(p)} <span class="latest">${p === POSTS[0] ? "Latest" : "Lead story"}</span></p>
    <h2 class="headline"><a href="${href(p)}">${p.title}</a></h2>
    ${byline(p)}
    <div class="lead-body ${p.photo ? "" : "text-only"}">${body}</div>
  </article>`;
}

function storyHTML(p, span) {
  const more = `<p class="more"><a href="${href(p)}">Read the ${p.label.toLowerCase()} →</a></p>`;
  const ex = span >= 5 ? "Excerpt: two or three lines" : span === 4 ? "Excerpt: one or two lines" : "Excerpt: one line";
  let inner;
  if (span >= 7 && p.photo) inner = `<div class="story-wide">${photo("photo-sm")}<div class="story-text">${slot(ex)}${p.pull ? pull() : ""}${more}</div></div>`;
  else inner = `${span >= 4 && p.photo ? photo(`photo-sm ${span === 4 ? "photo-m" : ""}`) : ""}${slot(ex)}${p.pull ? pull() : ""}${more}`;
  return `<article class="story">
    <p class="kicker">${label(p)}</p>
    <h3 class="${span >= 5 ? "h-big" : "h-mid"}"><a href="${href(p)}">${p.title}</a></h3>
    ${byline(p)}
    ${wbar(p)}
    ${inner}
  </article>`;
}

function seriesHTML(it, span) {
  const s = SERIES[it.id];
  const total = it.members.length + (it.lead ? 1 : 0);
  const cols = span >= 6 ? Math.min(2, it.members.length) : 1;
  const item = (p) => `<article class="col-item">
      <p class="col-no">${p.series === "roundup" ? `No. ${p.no}` : p.label}</p>
      <h3><a href="${href(p)}">${p.short || p.title}</a></h3>
      <p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${words(p.words)}</p>
      ${wbar(p)}
      ${slot("Excerpt: one line")}
    </article>`;
  return `<section class="column-box" aria-label="${s.name}">
    <div class="col-head">${ICONS[s.icon]}<div><p class="col-title">${s.name}</p><p class="col-sub">${s.kind} · ${total} ${s.unit}${total > 1 ? "s" : ""}</p></div></div>
    ${it.lead ? `<p class="col-leading"><span>No. ${it.lead.no || ""}</span> leads the paper today <span class="arrow" aria-hidden="true">←</span></p>` : ""}
    <div class="col-items" style="--cols:${cols}">${it.members.map(item).join("")}</div>
  </section>`;
}

function insideHTML(ed) {
  const n = unseenCount();
  const backs = YEARS.filter((y) => y < ed.year);
  const row = (h, name, val) => `<li><a href="${h}"><span>${name}</span><i></i><b>${val}</b></a></li>`;
  return `<nav class="inside" aria-label="Inside">
    <p class="inside-k">Inside</p>
    <ul>
      ${ed.back ? row("#/", "Today's paper", LAST) : row("#/wire", `The Wire${n ? ` <em class="new">${n} new</em>` : ""}`, TELEGRAMS.length)}
      ${row("#/morgue", "The Morgue", POSTS.length)}
      ${backs.length ? row(`#/issue/${backs[backs.length - 1]}`, "Back issues", backs.length > 1 ? `${backs[0]}–${String(backs[backs.length - 1]).slice(2)}` : `${backs[0]}`) : ""}
    </ul>
  </nav>`;
}

// The three newest telegrams, pinned and clipped to the page (from r2-05).
function pinnedHTML() {
  const seen = seenSet();
  const rot = ["-2deg", "1.5deg", "-.9deg"];
  const fix = [
    `<span class="pin" aria-hidden="true"></span>`,
    `<svg class="clip" viewBox="0 0 16 46" aria-hidden="true"><path d="M5 30V8a3.5 3.5 0 0 1 7 0v26a5.5 5.5 0 0 1-11 0V12"/></svg>`,
    `<span class="pin" aria-hidden="true"></span>`,
  ];
  return `<section class="wire-band" aria-label="Latest from the Wire">
    <div class="band-head"><span class="band-title">Latest from the Wire</span><a href="#/wire">All ${TELEGRAMS.length} telegrams →</a></div>
    <div class="pinned">${TELEGRAMS.slice(0, 3).map((t, i) => {
      const d = new Date(t.at);
      return `<a class="pin-slip${seen.has(t.id) ? "" : " is-new"}" href="#/wire" style="--r:${rot[i]}">
        ${fix[i]}
        <span class="ps-top"><span class="ps-brand">TELEGRAM</span><span class="ps-when">No. ${pad3(TELEGRAMS.length - i)} · ${MON[d.getMonth()]} ${d.getDate()} · ${t.at.slice(11)}</span></span>
        <span class="copy-slot">Telegram: one thought, under 200 words</span>
        <span class="ps-foot"><span>Charge ${t.words} wds</span><span class="ps-new">New</span></span>
      </a>`;
    }).join("")}
    </div>
  </section>`;
}

function yearStrip(current) {
  const cells = [];
  for (let y = FIRST; y <= LAST; y++) {
    const n = POSTS.filter((p) => parse(p.date).y === y).length;
    const cur = y === current;
    if (!n) { cells.push(`<li class="none"><span><b>${y}</b><small>no issue</small></span></li>`); continue; }
    const h = y === LAST ? "#/" : `#/issue/${y}`;
    cells.push(`<li><a href="${h}" ${cur ? 'aria-current="page"' : ""}><b>${y}</b><small>${y === LAST ? "today" : `${n} post${n > 1 ? "s" : ""}`}</small></a></li>`);
  }
  return `<div class="issues"><p class="issues-k">Back issues</p><ol class="years">${cells.join("")}</ol></div>`;
}

function footer(current) {
  return `<footer class="sheet-foot">
    ${yearStrip(current)}
    <div class="foot-links">
      <a href="#" data-placeholder="The RSS feed">RSS</a>
      <a href="#/morgue">The Morgue</a>
      <a href="#/wire">The Wire</a>
      <a href="#" data-placeholder="The benratkey.com home page">← benratkey.com</a>
      <span class="foot-end">End of edition</span>
    </div>
  </footer>`;
}

function renderFront(year = LAST) {
  const ed = edition(year);
  const rows = packRows(buildItems(ed.posts));
  const body = rows.map((row, ri) => {
    const cells = row.map((it) => {
      let html;
      if (it.type === "lead") html = leadHTML(it.post);
      else if (it.type === "series") html = seriesHTML(it, it.span) + (ri === 0 ? insideHTML(ed) : "");
      else html = storyHTML(it.post, it.span);
      return `<div class="cell cell-${it.type}${it.ph ? " ph-" + it.ph.split(" ").join(" ph-") : ""}" style="--span:${it.span}">${html}</div>`;
    }).join("");
    const rule = ri === 0 ? "" : `<div class="${ri === 1 ? "rule-double" : "rule-single"}"></div>`;
    // Today's pinned slips live inside the lead row: below it on desktop, straight after the lead on the phone.
    return `${rule}<div class="row ${ri === 0 ? "row-lead" : ""}">${cells}${ri === 0 && !ed.back ? pinnedHTML() : ""}</div>`;
  }).join("");

  view.innerHTML = `
  ${ed.back ? `<div class="back-banner"><span>Back issue<span class="bb-long"> · the front page as it stood on</span><span class="bb-short"> ·</span> ${fmtDate(ed.date)}</span><a href="#/">Today's paper →</a></div>` : ""}
  <div class="sheet front ${ed.back ? "is-back" : ""}">
    ${masthead(ed)}
    ${body}
    ${footer(year)}
  </div>`;
  document.title = ed.back ? `The ${year} edition · What Hath God Wrought` : "What Hath God Wrought · benratkey.com";
  fitMasthead();
}

// ---------- compact nameplate (post, morgue) ----------
function smallPlate(sub) {
  return `<div class="plate-sm">
    <a href="#/" class="plate-name">What Hath God Wrought</a>
    ${morse()}
    <p class="plate-sub">${sub}</p>
  </div>`;
}

// ---------- post page ----------
function renderPost(slug) {
  const i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) { location.replace("#/"); return; }
  const p = POSTS[i], newer = POSTS[i - 1], older = POSTS[i + 1];
  const s = p.series ? SERIES[p.series] : null;
  const nav = (q, dir) => q
    ? `<a class="pn ${dir}" href="${href(q)}"><small>${dir === "older" ? "← Older" : "Newer →"}</small><b>${q.title}</b><span>${fmtDate(q.date)} · ${label(q)}</span></a>`
    : `<span class="pn ${dir} empty"><small>${dir === "older" ? "← Older" : "Newer →"}</small><b>${dir === "older" ? "The first post" : "The newest post"}</b></span>`;
  view.innerHTML = `
  <div class="sheet post">
    ${smallPlate(`${vol(parse(p.date).y)} · ${longDate(p.date)}`)}
    <article class="article">
      <header class="art-head">
        <p class="kicker">${label(p)}${s ? ` <span class="series-tag">${s.name}</span>` : ""}</p>
        <h1 class="art-title">${p.title}</h1>
        <p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> ${mins(p.words)} read</p>
        ${slot("Standfirst: one or two lines", "standfirst")}
      </header>
      <div class="art-grid">
        <aside class="rail">
          <dl>
            <dt>Form</dt><dd>${p.label}</dd>
            <dt>Filed</dt><dd>${fmtDate(p.date)}</dd>
            <dt>Length</dt><dd>${words(p.words)}</dd>
            ${s ? `<dt>Series</dt><dd>${s.name}</dd>` : ""}
          </dl>
          <a class="rail-back" href="#/">← Front page</a>
        </aside>
        <div class="art-body">
          ${p.photo ? photo("photo-art") : ""}
          ${slot("Opening paragraph", "para")}
          ${slot("Paragraph", "para")}
          ${slot("Paragraph", "para")}
          ${pull()}
          ${slot("Paragraph", "para")}
          ${slot("Paragraph", "para")}
          ${slot("Closing paragraph", "para")}
          <p class="endmark" aria-hidden="true">■</p>
        </div>
      </div>
    </article>
    <nav class="prevnext" aria-label="More posts">${nav(older, "older")}${nav(newer, "newer")}</nav>
    <p class="post-foot"><a href="#/">← Front page</a><a href="#/morgue">Every post: the Morgue</a><a href="#" data-placeholder="The RSS feed">RSS</a></p>
  </div>`;
  document.title = `${p.title} · What Hath God Wrought`;
}

// ---------- morgue ----------
function renderMorgue() {
  const byYear = {};
  for (const p of POSTS) (byYear[parse(p.date).y] ||= []).push(p);
  const years = Object.keys(byYear).sort((a, b) => b - a);
  view.innerHTML = `
  <div class="sheet morgue">
    ${smallPlate("The Morgue · every post, by date")}
    <h1 class="morgue-title">The Morgue</h1>
    <p class="morgue-sub">${POSTS.length} posts since ${fmtDate(POSTS[POSTS.length - 1].date)} · newest first</p>
    ${years.map((y) => `
      <section class="m-year">
        <h2><span>${y}</span>${+y === LAST ? `<a href="#/">Front page →</a>` : `<a href="#/issue/${y}">${y} edition →</a>`}</h2>
        <ol>${byYear[y].map((p) => `<li><a href="${href(p)}">
          <time datetime="${p.date}">${MON[parse(p.date).m - 1]} ${parse(p.date).d}</time>
          <span class="m-title">${p.title}</span>
          <span class="m-label">${p.label}</span>
          <span class="m-words">${p.words.toLocaleString("en-US")}</span></a></li>`).join("")}</ol>
      </section>`).join("")}
    ${footer(0)}
  </div>`;
  document.title = "The Morgue · What Hath God Wrought";
}

// ---------- the Wire ----------
let wireGen = 0, fastForward = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wireStamp = (d) => `${MON[d.getMonth()].toUpperCase()} ${d.getDate()} ${d.getFullYear()}`;

function maxChars(el) {
  const w = el.clientWidth || 600;
  return Math.max(14, Math.min(40, Math.floor((w - 40) / 11.5)));
}
// The text a telegram prints: the copy-slot prompt, then blank tape whose length follows the charge.
function tapeLines(t, max) {
  const wrap = (l) => {
    const out = []; let cur = "";
    for (const w of l.split(" ")) {
      if (cur && (cur + " " + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
    }
    if (cur) out.push(cur);
    return out;
  };
  const lines = wrap("TELEGRAM: ONE THOUGHT, UNDER 200 WORDS");
  // Blank tape: spaced dots are about half as wide as capitals, so a full line holds about max dots.
  let remaining = Math.max(3, Math.round(t.words * 0.5));
  const per = Math.max(6, max - 4);
  while (remaining > 0) {
    const n = Math.min(remaining, per);
    lines.push(Array(n).fill("·").join(" "));
    remaining -= n;
  }
  lines[lines.length - 1] += " STOP";
  return lines;
}
const stopify = (s) => s.replace(/\bSTOP\b/g, '<span class="stop">STOP</span>');

function telegramHTML(t, i, fresh) {
  const d = new Date(t.at);
  const no = TELEGRAMS.length - i;
  return `<article class="slip ${fresh ? "fresh" : "filed"}" id="tg-${t.id}" data-id="${t.id}">
    <div class="slip-top">
      <span class="slip-brand">TELEGRAM</span>
      <span class="slip-co">What Hath God Wrought<br>Wire service</span>
    </div>
    <div class="fields">
      <div><small>NO.</small>${pad3(no)}</div>
      <div><small>CHARGE</small>${t.words} WDS</div>
      <div><small>FILED</small>${wireStamp(d)} · ${hh(d.getHours() + d.getMinutes() / 60)}</div>
      <div><small>FROM</small>B. RATKEY</div>
    </div>
    <div class="msg copy-slot" aria-label="Copy slot: Telegram, one thought, under 200 words"></div>
    <div class="stamp">${fresh ? `Received<small>${wireStamp(new Date())}</small>` : "On file"}</div>
  </article>`;
}

function renderWire() {
  const seen = seenSet();
  const fresh = TELEGRAMS.filter((t) => !seen.has(t.id));
  view.innerHTML = `
  <div class="wire">
    <div class="wire-head">
      <a class="wire-title" href="#/">What Hath God Wrought</a>
      <h1 class="wire-name">The Wire</h1>
      <p class="wire-sub">Short telegrams · newest first</p>
      <div class="wire-status">
        <span class="lamp" id="lamp"></span>
        <span id="status">${fresh.length ? `${fresh.length} new since your last visit` : "Line idle · nothing new"}</span>
        <button type="button" class="receive-all" id="receiveAll" ${fresh.length ? "" : "disabled"}>Receive all</button>
      </div>
    </div>
    <div class="slips" id="slips">${TELEGRAMS.map((t, i) => telegramHTML(t, i, !seen.has(t.id))).join("")}</div>
    <p class="wire-end">END OF TRANSMISSION · <a href="#/">back to the front page</a></p>
    <p class="wire-reset"><button type="button" id="replay" title="For review: forget which telegrams you've seen">↺ replay arrival</button></p>
  </div>`;
  document.title = "The Wire · What Hath God Wrought";
  $("#receiveAll").addEventListener("click", () => { fastForward = true; });
  $("#replay").addEventListener("click", () => {
    try { localStorage.removeItem(SEEN_KEY); } catch {}
    scrollTo({ top: 0, behavior: "instant" });
    renderWire();
  });
  // print the already-seen ones instantly, then receive the new ones slowly, top to bottom
  for (const el of $$(".slip.filed")) {
    const t = TELEGRAMS.find((x) => x.id === el.dataset.id);
    const msg = $(".msg", el);
    for (const line of tapeLines(t, maxChars(msg))) msg.insertAdjacentHTML("beforeend", `<span class="strip ${line.startsWith("·") ? "blank" : ""}">${stopify(line)}</span>`);
  }
  receive(fresh);
}

async function receive(list) {
  const my = ++wireGen;
  fastForward = reduced;
  const lamp = $("#lamp"), status = $("#status"), btn = $("#receiveAll");
  if (!list.length) return;
  lamp.classList.add("on");
  const seen = seenSet();
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    const slip = $(`#tg-${t.id}`), msg = $(".msg", slip);
    status.textContent = `Receiving ${i + 1} of ${list.length}`;
    if (!fastForward) await sleep(i ? 420 : 650);
    if (my !== wireGen) return;
    for (const line of tapeLines(t, maxChars(msg))) {
      const strip = document.createElement("span");
      strip.className = line.startsWith("·") ? "strip blank" : "strip";
      msg.append(strip);
      if (fastForward) { strip.innerHTML = stopify(line); continue; }
      const txt = document.createTextNode(""), head = document.createElement("span");
      head.className = "head";
      strip.append(txt, head);
      const blank = line.startsWith("·");
      for (const ch of line) {
        if (my !== wireGen) return;
        if (fastForward) break;
        txt.data += ch;
        lamp.classList.toggle("blink", ch !== " ");
        await sleep(ch === " " ? (blank ? 10 : 50) : blank ? 14 : 30 + Math.random() * 26);
      }
      strip.innerHTML = stopify(line);
      if (!fastForward) await sleep(180); // the tape is cut and pasted
    }
    if (my !== wireGen) return;
    slip.classList.add("done");
    seen.add(t.id);
    saveSeen(seen);
  }
  lamp.classList.remove("on", "blink");
  status.textContent = `Line idle · ${list.length} received`;
  btn.disabled = true;
}

// ---------- router ----------
function route() {
  wireGen++;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [v, arg] = parts;
  let name = "front";
  if (v === "wire") { name = "wire"; renderWire(); }
  else if (v === "morgue") { name = "morgue"; renderMorgue(); }
  else if (v === "post" && arg && POSTS.some((p) => p.slug === decodeURIComponent(arg))) { name = "post"; renderPost(decodeURIComponent(arg)); }
  else if (v === "issue" && arg && +arg >= FIRST && +arg < LAST && POSTS.some((p) => parse(p.date).y === +arg)) { name = "issue"; renderFront(+arg); }
  else {
    if (v) { history.replaceState(null, "", "#/"); setTimeout(() => toast("No such page · here's today's paper"), 60); }
    renderFront();
  }
  document.body.dataset.view = name;
  $$(".toggle a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.v === name));
  scrollTo({ top: 0, behavior: "instant" });
  view.focus({ preventScroll: true });
}
addEventListener("hashchange", route);

document.addEventListener("click", (e) => {
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`${ph.dataset.placeholder} · outside this prototype`); }
});

// ---------- toast ----------
const toastEl = $("#toast"); let toastT;
function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}

// ---------- masthead fit: fill the full width under the ears ----------
function fitMasthead() {
  for (const m of $$(".masthead")) {
    const line = $(".mh-line", m);
    const avail = m.clientWidth;
    if (!avail) continue;
    const stack = avail < 640;
    m.classList.toggle("stack", stack);
    m.style.fontSize = "100px";
    const natural = line.offsetWidth;
    if (!natural) continue;
    const scale = mast === "r2-01" ? 1.16 : 1; // r2-01's face is drawn wide with scaleX
    const fs = Math.min(stack ? 104 : 140, (100 * avail) / (natural * scale));
    m.style.fontSize = fs.toFixed(2) + "px";
  }
}
document.fonts.ready.then(fitMasthead);
document.fonts.addEventListener("loadingdone", fitMasthead);
addEventListener("resize", fitMasthead);

// ---------- debug (?debug): masthead face, Wire replay ----------
function replay() {
  try { localStorage.removeItem(SEEN_KEY); } catch {}
  const v = document.body.dataset.view;
  if (v === "wire" || v === "front") route();
  toast("Wire reset · the newest three are new again");
}
if (DEBUG) {
  const dbg = $("#dbg"), btn = $("#dbgToggle"), panel = $("#dbgPanel");
  dbg.hidden = false;
  btn.addEventListener("click", () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute("aria-expanded", String(open)); });
  $$('input[name="mast"]').forEach((r) => r.addEventListener("change", () => setMast(r.value)));
  $("#replayBtn").addEventListener("click", replay);
  addEventListener("keydown", (e) => { if (e.key === "Escape") { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
}

applyMast();
route();
