// r2-02 Dense: router, views (front page, back issues, the morgue, post page, the Wire) and the ambience layer.
import { POSTS, TELEGRAMS, SERIES, EDITIONS, CURRENT } from "./data.js";
import { computeLook, WEATHER, weatherOfDay, liveHour, weatherName, timeName, hh, hex, mix, mul, css } from "./ambience.js";

const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $("#view");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parse = (d) => { const [y, m, dd] = d.slice(0, 10).split("-").map(Number); return { y, m, d: dd }; };
const fmtDate = (s) => { const p = parse(s); return `${MON[p.m - 1]} ${p.d}, ${p.y}`; };
const fmtShort = (s) => { const p = parse(s); return `${MON[p.m - 1]} ${p.d}`; };
const fmtWords = (n) => n.toLocaleString("en-US");
const mins = (n) => Math.max(1, Math.round(n / 230));
const roman = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
const postHref = (p) => `#/post/${p.slug}`;
const edHref = (e) => (e === CURRENT ? "#/" : `#/edition/${e.key}`);
const edOf = (p) => EDITIONS.find((e) => p.date.slice(0, 4) === e.key);
const now = new Date();
const longToday = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const longDate = (s) => { const p = parse(s); return new Date(p.y, p.m - 1, p.d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); };

// ---------- seen telegrams (localStorage) ----------
const SEEN_KEY = "r2-02:wire-seen";
const getSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]")); } catch { return new Set(); } };
const addSeen = (id) => { const s = getSeen(); s.add(id); localStorage.setItem(SEEN_KEY, JSON.stringify([...s])); updateNavNew(); };
function updateNavNew() {
  const seen = getSeen();
  const n = TELEGRAMS.filter((t) => !seen.has(t.id)).length;
  const el = $("#navNew");
  el.hidden = !n; el.textContent = n; el.title = `${n} new telegram${n === 1 ? "" : "s"}`;
}

// ---------- shared pieces ----------
const MORSE = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
const morseSVG = (() => {
  let x = 0; const parts = [];
  for (const ch of "WHAT HATH GOD WROUGHT") {
    if (ch === " ") { x += 10; continue; }
    for (const sym of MORSE[ch]) { const w = sym === "." ? 3 : 10; parts.push(`<rect x="${x}" y="4" width="${w}" height="3" rx="1.5"/>`); x += w + 3; }
    x += 6;
  }
  x -= 9;
  return `<svg viewBox="0 0 ${x} 11" preserveAspectRatio="xMinYMid meet" fill="currentColor" role="img" aria-label="What hath God wrought, in Morse code">${parts.join("")}</svg>`;
})();

function mastHTML(ed, { small = false } = {}) {
  const cur = ed === CURRENT;
  return `<header class="mast${small ? " small" : ""}">
    <a class="mast-title" href="#/" aria-label="What Hath God Wrought: today's front page"><span class="mt">What Hath God Wrought</span></a>
    <div class="mast-morse" aria-hidden="true">${morseSVG}</div>
    <div class="mast-date">
      <span>Vol. ${roman(ed.vol)} · No. ${ed.posts.length}</span>
      <span>${cur ? longToday : longDate(ed.date)}</span>
      <span>${cur ? `<i>Weather:</i> <b class="js-weather">—</b>` : `<b>Back issue</b>`}</span>
      <span>Price: free</span>
    </div>
  </header>`;
}

function tapeHTML(ed) {
  const end = ed === CURRENT ? "9999" : ed.date + "T23:59";
  const list = TELEGRAMS.filter((t) => t.at <= end).slice(0, 3);
  const seen = getSeen();
  const body = list.length
    ? list.map((t) => `<a class="tg" href="#/wire" role="listitem">
        <span class="tg-when">${seen.has(t.id) ? "" : `<i class="new-dot" title="New"></i>`}${fmtShort(t.at).toUpperCase()} · ${t.at.slice(11)}</span>
        <span class="copy-slot tg-slot">Telegram, first words</span><span class="stop">STOP</span></a>`).join("")
    : `<span class="tg tape-none">No telegrams on file for this edition <span class="stop">STOP</span></span>`;
  return `<div class="tape-row">
    <a class="tape-label" href="#/wire"><span>Latest from</span><b>the Wire ⌁</b></a>
    <div class="tape" role="list" aria-label="Latest telegrams">${body}</div>
    <a class="tape-more" href="#/wire">All ${TELEGRAMS.length} →</a>
  </div>`;
}

const bylineHTML = (p, short = false) => `<p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> <span class="dot">·</span> ${fmtWords(p.words)} words${short ? "" : ` <span class="dot">·</span> ${mins(p.words)} min`}</p>`;
const KEY_ICON = `<svg viewBox="0 0 40 24" class="key" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>`;

// ---------- the front page layout engine ----------
// Columns by width; the lead takes 3; long posts (2,000+ words) take 2; others 1. Series sit in boxes.
const LONG = 2000;
function colCount() {
  const w = Math.min(innerWidth, 1500);
  return w >= 1320 ? 6 : w >= 1080 ? 5 : w >= 840 ? 4 : w >= 620 ? 3 : 2;
}
function buildItems(ed) {
  const posts = ed.posts, lead = posts[0];
  const items = [{ type: "lead", post: lead }];
  const done = new Set();
  const box = (key) => {
    done.add(key);
    const members = posts.filter((p) => p.series === key && p !== lead);
    return members.length ? { type: "box", key, members, total: posts.filter((p) => p.series === key).length } : null;
  };
  if (lead.series) { const b = box(lead.series); if (b) items.push(b); }
  for (const p of posts.slice(1)) {
    if (p.series) { if (!done.has(p.series)) { const b = box(p.series); if (b) items.push(b); } }
    else items.push({ type: "story", post: p });
  }
  return items;
}
function spanOf(it, cols) {
  if (it.type === "lead") return cols >= 4 ? 3 : cols === 3 ? 2 : cols;
  if (it.type === "story") return it.post.words >= LONG ? Math.min(2, cols) : 1;
  if (it.type === "box") return it.members.length > 1 && it.members.some((m) => m.words >= LONG) ? Math.min(2, cols) : 1;
  return 1;
}
function pack(items, cols) {
  // Rows of `cols` columns, filled first-fit (looking 3 items ahead). A series box may shrink to one column
  // to finish a row. In a row with a tall item (the lead, or a one-column box of several), a one-column story
  // takes the next short story stacked under it. Leftover columns hold the "Inside" index, then widen boxes
  // and long stories.
  const rows = []; let row = [], used = 0, indexPlaced = false;
  const queue = items.map((it) => ({ it, span: spanOf(it, cols) }));
  const short = (x) => x.it.type === "story" && x.span === 1;
  const isTall = (x) => x.it.type === "lead" || (x.it.type === "box" && x.span === 1 && x.it.members.length > 1);
  const stackInto = (x) => {
    if (x.stack || !short(x)) return;
    const j = queue.slice(0, 3).findIndex(short);
    if (j >= 0) x.stack = [queue.splice(j, 1)[0].it.post];
  };
  const close = () => {
    if (row.some(isTall)) row.forEach(stackInto);
    let left = cols - used;
    if (left > 0 && !indexPlaced) { row.push({ it: { type: "index" }, span: 1 }); left--; indexPlaced = true; }
    const pri = (x) => (x.it.type === "box" ? 0 : x.it.type === "story" && x.span > 1 ? 1 : x.it.type === "index" ? 3 : 2);
    const order = row.filter((x) => x.it.type !== "lead").sort((a, b) => pri(a) - pri(b));
    if (!order.length) order.push(row[0]);
    for (let i = 0; left > 0; i++, left--) order[i % order.length].span++;
    rows.push(row); row = []; used = 0;
  };
  while (queue.length) {
    const look = queue.slice(0, 3);
    let k = look.findIndex((x) => x.span <= cols - used);
    if (k < 0 && cols - used >= 1) { k = look.findIndex((x) => x.it.type === "box"); if (k >= 0) queue[k].span = 1; }
    if (k < 0) { close(); continue; }
    const [x] = queue.splice(k, 1);
    row.push(x); used += x.span;
    if (row.some(isTall)) row.forEach(stackInto);
    if (used === cols) close();
  }
  if (row.length) close();
  return rows;
}
function tierOf(p, ed) {
  const age = (Date.parse(ed.date) - Date.parse(p.date)) / (365 * 864e5);
  if (p.words >= LONG) return "a";
  return age < 2.5 ? "b" : "c";
}
function cellHTML(x, ed) {
  const { it, span } = x, s = `style="--span:${span}"`;
  if (it.type === "lead") {
    const p = it.post, ser = p.series ? SERIES[p.series] : null;
    return `<article class="cell lead" ${s}>
      <p class="kicker">${ser ? `${ser.name}${p.no ? ` · No. ${p.no}` : ""}` : "Lead story"}${ed === CURRENT ? `<span class="latest">Latest</span>` : ""}</p>
      <h2 class="hl hl-lead"><a href="${postHref(p)}">${p.title}</a></h2>
      ${bylineHTML(p)}
      <div class="lead-body">
        <figure class="photo"><span class="photo-tag">photo</span></figure>
        <div class="lead-text">
          <div class="copy-slot standfirst">Standfirst: one or two lines</div>
          <div class="copy-slot">Opening paragraph, or leave it to the standfirst</div>
          <p class="jump"><a href="${postHref(p)}">Read in full →</a></p>
        </div>
      </div>
    </article>`;
  }
  if (it.type === "story") {
    const wide = span >= 2;
    const one = (p) => `<article class="story t-${tierOf(p, ed)}${wide ? " wide" : ""}">
      <h3 class="hl"><a href="${postHref(p)}">${p.title}</a></h3>
      ${bylineHTML(p, !wide)}
      <div class="story-body">
        ${p.words >= LONG ? `<figure class="photo"><span class="photo-tag">photo</span></figure>` : ""}
        <div class="copy-slot">Excerpt: ${wide ? "two or three lines" : "one line"}</div>
      </div>
    </article>`;
    return `<div class="cell stories" ${s}>${[it.post, ...(x.stack || [])].map(one).join("")}</div>`;
  }
  if (it.type === "box") {
    const ser = SERIES[it.key], inner = span >= 2 && it.members.length > 1 ? 2 : 1;
    const head = it.key === "roundup"
      ? `<div class="box-head">${KEY_ICON}<div><p class="box-title">${ser.name}</p><p class="box-sub">A recurring column · ${it.total} ${ser.unit}</p></div></div>`
      : `<div class="box-head"><p class="box-title">${ser.name}</p><p class="box-sub">${it.total} ${ser.unit}</p></div>`;
    return `<section class="cell box box-${it.key}" ${s} aria-label="${ser.name}">
      ${head}
      <div class="box-items" style="--inner:${inner}">
        ${it.members.map((p) => `<article class="box-item">
          ${p.no ? `<p class="box-no">No. ${p.no}</p>` : ""}
          <h3 class="hl"><a href="${postHref(p)}">${p.short || p.title}</a></h3>
          ${bylineHTML(p, true)}
          <div class="copy-slot">Excerpt: one line</div>
        </article>`).join("")}
      </div>
      ${it.key === "roundup" && ed === CURRENT ? `<p class="box-foot">Next issue: ______</p>` : ""}
    </section>`;
  }
  // index
  const seen = getSeen(), fresh = TELEGRAMS.filter((t) => !seen.has(t.id)).length;
  const li = (href, label, note, attr = "") => `<li><a href="${href}" ${attr}>${label}</a><span>${note}</span></li>`;
  return `<aside class="cell index" ${s} aria-label="Inside">
    <p class="idx-head">Inside</p>
    <ul>
      ${ed !== CURRENT ? li("#/", "Today's paper", "Front page") : ""}
      ${li("#/wire", "The Wire", `${TELEGRAMS.length} telegrams${fresh ? ` · ${fresh} new` : ""}`)}
      ${li("#/back-issues", "Back issues", `${EDITIONS.length} editions`)}
      ${li("#/morgue", "The morgue", `${POSTS.length} posts by date`)}
      ${li("#", "RSS", "Feed", 'data-placeholder="RSS feed"')}
    </ul>
  </aside>`;
}
function gridHTML(ed) {
  const cols = colCount();
  const rows = pack(buildItems(ed), cols);
  return rows.map((r, i) => `<div class="grow${i === 0 ? " first" : ""}" style="--cols:${cols}">${r.map((x) => cellHTML(x, ed)).join("")}</div>`).join("");
}

// ---------- views ----------
const views = {};

views.front = {
  title: () => "What Hath God Wrought",
  render(params) {
    const ed = params.edition || CURRENT;
    const banner = ed === CURRENT ? "" : `<div class="bi-banner"><span>Back issue · the front page as it stood on ${fmtDate(ed.date)}</span>
      <nav><a href="#/back-issues/${ed.key}">All back issues</a><a href="#/">Today's paper →</a></nav></div>`;
    view.innerHTML = `<div class="page">
      ${banner}
      ${mastHTML(ed)}
      ${tapeHTML(ed)}
      <div class="grid-rows" data-ed="${ed.key}">${gridHTML(ed)}</div>
      <footer class="sheet-foot">
        <a href="#/wire">The Wire</a><a href="#/back-issues">Back issues</a><a href="#/morgue">The morgue</a>
        <a href="#" data-placeholder="RSS feed">RSS</a><a href="#" data-placeholder="The benratkey.com home page">← benratkey.com</a>
        <span class="foot-end">End of edition</span>
      </footer>
    </div>`;
    this.cols = colCount();
  },
  resize() {
    if (colCount() === this.cols) return;
    this.cols = colCount();
    const g = $(".grid-rows", view); if (!g) return;
    g.innerHTML = gridHTML(EDITIONS.find((e) => e.key === g.dataset.ed));
  },
};

views.post = {
  title: (p) => `${p.post.title} · What Hath God Wrought`,
  render({ post: p }) {
    const i = POSTS.indexOf(p), older = POSTS[i + 1], newer = POSTS[i - 1];
    const ed = edOf(p);
    const slot = (prompt, lines, cls = "") => `<div class="copy-slot ${cls}" style="min-height:${(lines * 1.55).toFixed(2)}em">${prompt}</div>`;
    const sameEd = POSTS.filter((q) => q.date.slice(0, 4) === p.date.slice(0, 4));
    const seen = getSeen();
    view.innerHTML = `<div class="page">
      ${mastHTML(CURRENT, { small: true })}
      <div class="post-wrap">
        <article class="post">
          <p class="kicker">${p.series ? `${SERIES[p.series].name}${p.no ? ` · No. ${p.no}` : ""} · ` : ""}Filed ${fmtDate(p.date)}</p>
          <h1 class="hl hl-post">${p.title}</h1>
          ${bylineHTML(p)}
          ${slot("Standfirst: one or two lines", 2, "standfirst")}
          <div class="post-body">
            ${slot("Opening paragraph", 7, "first")}
            ${slot("Paragraph", 6)}
            ${slot("Paragraph", 8)}
            ${slot("Paragraph", 5)}
          </div>
          <div class="pull"><span class="pull-mark" aria-hidden="true">“</span>${slot("Pull quote: one line from the post", 1)}</div>
          <div class="post-body">
            ${slot("Paragraph", 6)}
            ${slot("Paragraph", 7)}
            ${slot("Paragraph", 5)}
            ${slot("Closing paragraph", 4)}
          </div>
          <nav class="post-nav" aria-label="More posts">
            ${older ? `<a class="prev" href="${postHref(older)}"><small>← Older</small><b>${older.title}</b></a>` : "<span></span>"}
            ${newer ? `<a class="next" href="${postHref(newer)}"><small>Newer →</small><b>${newer.title}</b></a>` : `<a class="next" href="#/"><small>Newest →</small><b>Back to the front page</b></a>`}
          </nav>
        </article>
        <aside class="post-side">
          <section>
            <p class="side-h">Filed in</p>
            <p class="filed">Vol. ${roman(ed.vol)}, the ${ed.key} edition. <a href="${edHref(ed)}">See that front page →</a></p>
          </section>
          <section>
            <p class="side-h">Also from ${p.date.slice(0, 4)}</p>
            <ul class="side-list">${sameEd.map((q) => `<li class="${q === p ? "here" : ""}"><a href="${postHref(q)}">${q.title}</a><time>${fmtDate(q.date)}${q === p ? " · you are here" : ""}</time></li>`).join("")}</ul>
          </section>
          <section>
            <p class="side-h">Latest from the Wire</p>
            <div class="side-tape">${TELEGRAMS.slice(0, 3).map((t) => `<div class="tape"><a class="tg" href="#/wire"><span class="tg-when">${seen.has(t.id) ? "" : `<i class="new-dot"></i>`}${fmtShort(t.at).toUpperCase()}</span><span class="copy-slot tg-slot">Telegram</span><span class="stop">STOP</span></a></div>`).join("")}</div>
          </section>
          <section>
            <p class="side-h">Elsewhere</p>
            <ul class="side-list"><li><a href="#/">Today's front page</a></li><li><a href="#/morgue">The morgue: every post</a></li><li><a href="#/back-issues">Back issues</a></li></ul>
          </section>
        </aside>
      </div>
    </div>`;
  },
};

views.morgue = {
  title: () => "The morgue · What Hath God Wrought",
  render() {
    const years = EDITIONS.map((e) => e.key);
    view.innerHTML = `<div class="page">
      ${mastHTML(CURRENT, { small: true })}
      <section class="morgue">
        <header class="room-head"><h1>The morgue</h1><p>Every post, by date · ${POSTS.length} on file</p></header>
        ${years.map((y) => {
          const e = EDITIONS.find((x) => x.key === y);
          return `<h2 class="m-year"><span>${y}</span><a href="${edHref(e)}">${e === CURRENT ? "Today's front page" : `The ${y} front page`} →</a></h2>
          <ol class="m-list">${POSTS.filter((p) => p.date.startsWith(y)).map((p) => `<li>
            <time datetime="${p.date}">${fmtShort(p.date)}</time>
            <a href="${postHref(p)}">${p.title}</a>
            <span class="m-series">${p.series ? SERIES[p.series].name : ""}</span>
            <span class="m-words">${fmtWords(p.words)} words</span></li>`).join("")}</ol>`;
        }).join("")}
        <p class="m-foot"><a href="#/wire">Telegrams are filed on the Wire →</a><a href="#/back-issues">Back issues →</a><a href="#/">Front page →</a></p>
      </section>
    </div>`;
  },
};

views.backIssues = {
  title: () => "Back issues · What Hath God Wrought",
  render(params) {
    this.shown = null;
    view.innerHTML = `<div class="page">
      ${mastHTML(CURRENT, { small: true })}
      <header class="room-head"><h1>Back issues</h1><p>${EDITIONS.length} front pages · newest on top · pick one</p></header>
      <div class="room">
        <div class="stack" role="list" aria-label="Folded back issues">
          ${EDITIONS.map((e) => `<a class="fold" role="listitem" href="#/back-issues/${e.key}" data-key="${e.key}">
            <span class="fold-mast">What Hath God Wrought</span>
            <span class="fold-date"><span>Vol. ${roman(e.vol)} · ${fmtDate(e.date)}</span><span>${e === CURRENT ? `<span class="fold-today">Today</span>` : `No. ${e.posts.length}`}</span></span>
            <span class="fold-lead">${e.lead.title}</span>
            <span class="fold-cols" aria-hidden="true"><i></i><i></i><i></i></span>
          </a>`).join("")}
        </div>
        <div class="preview" id="preview" aria-live="polite"></div>
      </div>
    </div>`;
    this.update(params);
  },
  update({ key }) {
    const e = EDITIONS.find((x) => x.key === key) || CURRENT;
    $$(".fold", view).forEach((f) => { const on = f.dataset.key === e.key; f.classList.toggle("out", on); on ? f.setAttribute("aria-current", "true") : f.removeAttribute("aria-current"); });
    const rest = e.posts.slice(1);
    // Phone: the chosen paper unfolds in place, inside the stack. Desktop: beside it.
    const pv = $("#preview"), sel = $(`.fold[data-key="${e.key}"]`, view);
    if (matchMedia("(max-width: 900px)").matches) sel.after(pv); else $(".room", view).append(pv);
    this.key = e.key;
    pv.innerHTML = `
      ${mastHTML(e, { small: true }).replace('class="js-weather">—', 'class="js-weather">' + (lastWeather || "—"))}
      <div class="pv-lead"><p class="kicker">Lead story</p><h2 class="hl"><a href="${postHref(e.lead)}">${e.lead.title}</a></h2>${bylineHTML(e.lead)}</div>
      ${rest.length ? `<p class="side-h">Also on this front page</p><ul class="pv-list">${rest.map((p) => `<li><a href="${postHref(p)}">${p.title}</a><time>${fmtDate(p.date)}</time></li>`).join("")}</ul>` : ""}
      <a class="unfold" href="${edHref(e)}">${e === CURRENT ? "Open today's paper →" : "Unfold this edition →"}</a>`;
    if (this.shown !== e.key) { pv.classList.remove("unfolding"); void pv.offsetWidth; pv.classList.add("unfolding"); this.shown = e.key; }
    applyWeatherText();
    fitMasts();
  },
};

// ---------- the Wire ----------
let wireGen = 0;
function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
// Ghost words stand in for the text: one bar per word, sized by a seeded length, with STOPs between sentences.
function tokensFor(t) {
  const r = seeded(t.id), out = []; let sinceStop = 0, nextStop = 6 + Math.floor(r() * 9);
  for (let i = 0; i < t.words; i++) {
    out.push({ w: 2 + Math.floor(r() * r() * 9) });
    if (++sinceStop >= nextStop && i < t.words - 1) { out.push({ stop: true }); sinceStop = 0; nextStop = 5 + Math.floor(r() * 10); }
  }
  out.push({ stop: true });
  return out;
}
function linesFor(tokens, maxCh) {
  const lines = []; let cur = [], len = 0;
  for (const tk of tokens) {
    const l = (tk.stop ? 4 : tk.w) + 1;
    if (cur.length && len + l > maxCh) { lines.push(cur); cur = []; len = 0; }
    cur.push(tk); len += l;
  }
  if (cur.length) lines.push(cur);
  return lines;
}
const tokenEl = (tk) => {
  if (tk.stop) { const b = document.createElement("b"); b.className = "stop"; b.textContent = "STOP"; return b; }
  const i = document.createElement("i"); i.className = "g"; i.style.width = (tk.w * 0.62).toFixed(2) + "em"; return i;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

views.wire = {
  title: () => "The Wire · What Hath God Wrought",
  render() {
    const my = ++wireGen;
    const seen = getSeen();
    const stampDate = `${MON[now.getMonth()].toUpperCase()} ${now.getDate()} ${now.getFullYear()}`;
    view.innerHTML = `<div class="wire">
      <header class="wire-head">
        <a class="wire-title" href="#/wire">The Wire</a>
        <p class="wire-sub">What Hath God Wrought · telegrams · newest first</p>
        <div class="wire-status"><span class="lamp" id="lamp"></span><span id="status">Line idle</span><button type="button" class="receive-all" id="receiveAll">Receive all</button></div>
      </header>
      <div class="slips">
        ${TELEGRAMS.map((t) => { const p = parse(t.at); return `<article class="slip" id="${t.id}" data-id="${t.id}">
          ${seen.has(t.id) ? "" : `<span class="new-tag">New</span>`}
          <div class="slip-top"><span class="slip-brand">TELEGRAM</span><span class="slip-co">What Hath God Wrought<br>Wire service</span></div>
          <div class="fields">
            <div><small>NO.</small>${String(t.no).padStart(3, "0")}</div>
            <div><small>CHARGE</small>${t.words} WDS</div>
            <div><small>FILED</small>${MON[p.m - 1].toUpperCase()} ${p.d} ${p.y}</div>
            <div><small>TIME</small>${t.at.slice(11)}</div>
          </div>
          <div class="msg copy-slot">Telegram: one thought, under 200 words<div class="tape-lines"></div></div>
          <div class="slip-foot"><span>To: Reader</span><span>Via benratkey.com</span></div>
          <div class="stamp">Received<small>${stampDate}</small></div>
        </article>`; }).join("")}
      </div>
      <footer class="wire-foot"><span>End of file</span><a href="#/">Back to the front page</a><button type="button" class="replay" id="replay" title="Forget which telegrams you've seen and replay their arrival">↺ replay arrival</button></footer>
    </div>`;

    const lamp = $("#lamp"), status = $("#status"), btnAll = $("#receiveAll");
    const pending = [], queue = [];
    let fast = RM, running = false, printing = null;
    const drop = (slip) => { const i = pending.indexOf(slip); if (i >= 0) pending.splice(i, 1); };
    const maxCh = () => Math.max(18, Math.floor(($(".tape-lines", view)?.clientWidth || 500) / 10.4) - 2);

    const fill = (slip) => {
      const t = TELEGRAMS.find((x) => x.id === slip.dataset.id), box = $(".tape-lines", slip);
      box.innerHTML = "";
      for (const line of linesFor(tokensFor(t), maxCh())) { const s = document.createElement("span"); s.className = "strip"; line.forEach((tk) => s.append(tokenEl(tk))); box.append(s); }
      slip.classList.add("done");
    };
    const setStatus = () => {
      const left = pending.length;
      if (running) return;
      status.textContent = left ? `${left} new · waiting below` : `Line idle · ${TELEGRAMS.length} on file`;
      btnAll.disabled = !left;
    };

    async function print(slip) {
      const t = TELEGRAMS.find((x) => x.id === slip.dataset.id), box = $(".tape-lines", slip);
      const lines = linesFor(tokensFor(t), maxCh());
      const total = lines.reduce((a, l) => a + l.length, 0);
      const per = Math.max(10, Math.min(70, 2200 / total)); // long telegrams print faster: about 2 s each
      box.innerHTML = "";
      for (const line of lines) {
        const s = document.createElement("span"); s.className = "strip";
        const head = document.createElement("span"); head.className = "head";
        s.append(head); box.append(s);
        for (const tk of line) {
          if (my !== wireGen) return false;
          if (fast) break;
          s.insertBefore(tokenEl(tk), head);
          lamp.classList.toggle("blink", !tk.stop);
          await sleep(per * (tk.stop ? 2.5 : 1));
        }
        if (fast) { s.replaceChildren(...line.map(tokenEl)); continue; }
        head.remove();
        await sleep(110); // cut the tape and paste it down
      }
      return true;
    }
    async function run() {
      if (running) return;
      running = true; lamp.classList.add("on");
      while (queue.length) {
        if (my !== wireGen) return;
        queue.sort((a, b) => TELEGRAMS.findIndex((t) => t.id === a.dataset.id) - TELEGRAMS.findIndex((t) => t.id === b.dataset.id));
        const slip = queue.shift();
        status.textContent = `Receiving no. ${slip.id.slice(1)}`;
        printing = slip;
        const ok = await print(slip);
        printing = null;
        if (!ok) return;
        slip.classList.add("done", "fresh");
        addSeen(slip.dataset.id);
        drop(slip);
      }
      running = false; lamp.classList.remove("on", "blink");
      setStatus();
    }

    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        io.unobserve(en.target);
        queue.push(en.target);
      }
      if (queue.length) run();
    }, { threshold: 0.35 });
    this.io?.disconnect(); this.io = io;

    $$(".slip", view).forEach((slip) => {
      if (seen.has(slip.dataset.id)) fill(slip);
      else if (RM) { fill(slip); addSeen(slip.dataset.id); }
      else { pending.push(slip); io.observe(slip); }
    });
    setStatus();

    btnAll.addEventListener("click", () => {
      fast = true;
      io.disconnect();
      // The telegram being printed finishes instantly via `fast`; everything else is filled now.
      for (const slip of [...pending]) {
        if (slip === printing) continue;
        fill(slip); slip.classList.add("fresh"); addSeen(slip.dataset.id); drop(slip);
      }
      queue.length = 0;
      setStatus();
    });
    $("#replay").addEventListener("click", () => {
      localStorage.removeItem(SEEN_KEY); updateNavNew();
      scrollTo({ top: 0, behavior: "instant" });
      this.render();
    });
  },
  leave() { wireGen++; this.io?.disconnect(); },
};

// ---------- router ----------
let current = null;
function parseRoute() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const [a, b] = h.split("/");
  if (!a) return { name: "front", params: {} };
  if (a === "wire") return { name: "wire", params: {} };
  if (a === "morgue") return { name: "morgue", params: {} };
  if (a === "back-issues") return { name: "backIssues", params: { key: b || CURRENT.key } };
  if (a === "edition") {
    const ed = EDITIONS.find((e) => e.key === b);
    if (!ed || ed === CURRENT) return { redirect: "#/" };
    return { name: "front", params: { edition: ed }, sub: b };
  }
  if (a === "post") {
    const post = POSTS.find((p) => p.slug === b);
    if (post) return { name: "post", params: { post }, sub: b };
  }
  return { redirect: "#/", toast: "No such page in this edition" };
}
function route() {
  const r = parseRoute();
  if (r.redirect) { history.replaceState(null, "", r.redirect); if (r.toast) toast(r.toast); return route(); }
  const v = views[r.name];
  const navKey = r.name === "backIssues" || (r.name === "front" && r.params.edition) ? "back-issues" : r.name === "front" ? "front" : r.name;
  $$(".nav a").forEach((a) => (a.dataset.nav === navKey ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (current && current.name === r.name && v.update && r.name === "backIssues") { v.update(r.params); current = r; return; }
  if (current) views[current.name].leave?.();
  current = r;
  document.body.dataset.view = r.name === "front" ? (r.params.edition ? "edition" : "front") : r.name;
  document.title = v.title(r.params);
  v.render(r.params);
  view.classList.remove("view-in"); void view.offsetWidth; view.classList.add("view-in");
  scrollTo({ top: 0, behavior: "instant" });
  fitMasts();
  applyWeatherText();
  updateNavNew();
}
addEventListener("hashchange", route);
addEventListener("resize", () => {
  if (current?.name === "front") views.front.resize();
  if (current?.name === "backIssues") views.backIssues.update({ key: views.backIssues.key });
  fitMasts();
});

// Masthead: scaleX(1.18) doesn't take layout room, so reserve it; shrink to fit on narrow screens.
function fitMasts() {
  $$(".mast", view).forEach((m) => {
    const t = $(".mt", m), a = $(".mast-title", m);
    t.style.fontSize = "";
    const base = parseFloat(getComputedStyle(t).fontSize);
    const oneCol = getComputedStyle(m).gridTemplateColumns.split(" ").length === 1;
    const avail = oneCol ? m.clientWidth : m.clientWidth - $(".mast-date", m).offsetWidth - 28;
    const nat = t.offsetWidth;
    const fs = Math.min(base, (base * avail) / (nat * 1.18));
    t.style.fontSize = fs.toFixed(2) + "px";
    a.style.width = (t.offsetWidth * 1.18).toFixed(1) + "px";
    $(".mast-morse", m).style.width = a.style.width;
  });
}
document.fonts.ready.then(fitMasts);

// ---------- clicks: placeholders ----------
document.addEventListener("click", (e) => {
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`<b>${ph.dataset.placeholder}</b> · not part of this prototype`); }
});
const toastEl = $("#toast"); let toastT;
function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}

// ---------- ambience (r1-13's model, applied subtly to the paper) ----------
const todayWeather = weatherOfDay();
const amb = { mode: "live", hour: 12, weather: todayWeather };
let lastWeather = "";
const B = { paper: hex("#efe6d2"), ox: hex("#7a2e28"), desk: hex("#26301f"), form: hex("#efe1b9"), tape: hex("#faf5e6") };
const ambState = () => amb.mode === "live" ? { hour: liveHour(), ...WEATHER[todayWeather] } : { hour: amb.hour, ...WEATHER[amb.weather] };
function applyAmbience() {
  const st = ambState(), L = computeLook(st), n = 1 - L.day, tint = L.tint;
  const paper = mix(B.paper, L.ui.paper, 0.8);
  const r = document.documentElement.style;
  r.setProperty("--paper", css(paper));
  r.setProperty("--paper-2", css(mul(paper, 0.955)));
  r.setProperty("--form", css(mix(B.form, mul(B.form, tint), 0.5)));
  r.setProperty("--tape", css(mix(B.tape, mul(B.tape, tint), 0.4)));
  r.setProperty("--desk", css(mix(B.desk, hex("#141a14"), n * 0.6)));
  r.setProperty("--oxblood", css(mix(B.ox, hex("#8c3426"), n * 0.45 + L.warm * 0.2)));
  r.setProperty("--glow-a", (n * 0.2 + L.warm * 0.06).toFixed(3));
  r.setProperty("--shx", (L.ui.shx * 0.6).toFixed(2) + "px");
  r.setProperty("--shy", (L.ui.shy * 0.6).toFixed(2) + "px");
  r.setProperty("--sha", Math.min(0.32, L.ui.alpha + 0.05).toFixed(3));
  const w = weatherName(st);
  lastWeather = `${w[0].toUpperCase() + w.slice(1)}, ${timeName(st.hour).toLowerCase()}`;
  applyWeatherText();
  $("#ambName").textContent = lastWeather;
  $("#ambTime").textContent = hh(st.hour) + (amb.mode === "live" ? " · live" : "");
  $("#ambHour").value = st.hour.toFixed(2);
  $("#ambWeather").value = w;
  $("#ambLive").classList.toggle("on", amb.mode === "live");
}
function applyWeatherText() { $$(".js-weather").forEach((el) => (el.textContent = lastWeather || "—")); }
setInterval(() => { if (amb.mode === "live") applyAmbience(); }, 30000);
$("#ambPill").addEventListener("click", () => {
  const p = $("#ambPanel"); p.hidden = !p.hidden; $("#ambPill").setAttribute("aria-expanded", String(!p.hidden));
});
$("#ambHour").addEventListener("input", (e) => { amb.mode = "manual"; amb.hour = +e.target.value; applyAmbience(); });
$("#ambWeather").addEventListener("change", (e) => { amb.mode = "manual"; amb.hour = ambState().hour; amb.weather = e.target.value; applyAmbience(); });
$("#ambLive").addEventListener("click", () => { amb.mode = "live"; applyAmbience(); });
// ?hour=22&weather=rain pins the ambience (for screenshots and review).
const qs = new URLSearchParams(location.search);
if (qs.has("hour")) { amb.mode = "manual"; amb.hour = +qs.get("hour"); amb.weather = qs.get("weather") || todayWeather; }

applyAmbience();
route();
