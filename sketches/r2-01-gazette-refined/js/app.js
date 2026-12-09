// r2-01 Refined: the r1-26 Gazette with its rough edges fixed.
// Routes (hash): #/ front page · #/wire · #/post/<slug> · #/morgue · #/issue/<year>

import { POSTS, SERIES, TELEGRAMS } from "./data.js";
import { computeLook, WEATHER, weatherOfDay, liveHour, timeName, weatherName, hh, hex, mix, css } from "./ambience.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $("#view");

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

// ---------- the Wire's memory (localStorage) ----------
const SEEN_KEY = "r2-01:wire-seen";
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

// Compose a front page from posts (newest first). Recency sets the order, length sets the span,
// and only real series are grouped into column boxes.
function compose(posts) {
  const [lead, ...rest] = posts;
  const members = (id) => rest.filter((p) => p.series === id);
  const side = [];
  const done = new Set();
  if (lead.series && members(lead.series).length) {
    side.push({ type: "series", id: lead.series, members: members(lead.series), lead });
    done.add(lead.series);
  }
  side.push({ type: "inside" });
  const items = [];
  for (const p of rest) {
    if (p.series) {
      if (done.has(p.series)) continue;
      done.add(p.series);
      items.push({ type: "series", id: p.series, members: members(p.series) });
    } else items.push({ type: "story", post: p });
  }
  const span = (it) => (it.type === "series" ? Math.min(2, it.members.length) : it.post.words >= 2000 ? 2 : 1);
  const rows = [];
  const q = [...items];
  while (q.length) {
    const row = []; let free = 3;
    while (free > 0 && q.length) {
      const i = q.findIndex((it, k) => k < 2 && span(it) <= free); // look one item ahead at most
      if (i < 0) break;
      const it = q.splice(i, 1)[0];
      row.push({ ...it, span: span(it) });
      free -= span(it);
    }
    if (free > 0) row[row.length - 1].span += free; // the last item stretches to close the row
    rows.push(row);
  }
  return { lead, side, rows };
}

// ---------- shared pieces ----------
const slot = (text, cls = "") => `<div class="copy-slot ${cls}">${text}</div>`;
const photo = (cls = "") => `<figure class="photo ${cls}"><span class="photo-tag">photo</span></figure>`;
const byline = (p) => `<p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> ${mins(p.words)}</p>`;
const pull = () => `<blockquote class="pull"><span class="pull-mark" aria-hidden="true">“</span>${slot("Pull quote: one line from the post")}</blockquote>`;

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
function weatherEar() {
  return `<div class="ear ear-weather" aria-live="off">
    <span class="ear-k">Weather</span>
    <span class="ear-glyph" data-amb-glyph></span>
    <span class="ear-v" data-amb-weather>—</span>
    <span class="ear-s" data-amb-time>—</span>
  </div>`;
}
function wireEar() {
  const t = TELEGRAMS[0], n = unseenCount(), fresh = !seenSet().has(t.id);
  const d = new Date(t.at);
  return `<a class="ear ear-wire" href="#/wire">
    <span class="ear-k">Latest from the Wire <span class="spark" aria-hidden="true">⌁</span>${fresh ? ' <span class="new">New</span>' : ""}</span>
    ${slot("Telegram: one thought, under 200 words", "ear-slot")}
    <span class="ear-s"><span>${MON[d.getMonth()]} ${d.getDate()} · ${hh(d.getHours() + d.getMinutes() / 60)}</span><span class="ear-go">${n ? `${n} new · ` : ""}The Wire →</span></span>
  </a>`;
}
function backEar(ed) {
  return `<a class="ear ear-wire ear-back" href="#/">
    <span class="ear-k">Back issue</span>
    <span class="ear-v">The ${ed.year} edition</span>
    <span class="ear-s"><span>As printed ${fmtDate(ed.date)}</span><span class="ear-go">Today's paper →</span></span>
  </a>`;
}

function masthead(ed) {
  return `
  <div class="nameplate">
    ${weatherEar()}
    <h1 class="masthead" aria-label="What Hath God Wrought"><a href="#/" class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></a></h1>
    ${ed.back ? backEar(ed) : wireEar()}
  </div>
  ${morse()}
  <div class="dateline">
    <span>${vol(ed.year)} · No. ${ed.posts.length}</span>
    <span>${longDate(ed.back ? ed.date : todayISO())}</span>
    <span class="weather"><i>Weather</i> <b data-amb-weather>—</b></span>
    <span>Price: free</span>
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
    <p class="kicker">${label(p)} <span class="latest">Latest</span></p>
    <h2 class="headline"><a href="${href(p)}">${p.title}</a></h2>
    ${byline(p)}
    <div class="lead-body ${p.photo ? "" : "text-only"}">${body}</div>
  </article>`;
}

function storyHTML(p, span) {
  const wide = span >= 2;
  const inner = wide && p.photo
    ? `<div class="story-wide">${photo("photo-sm")}<div class="story-text">${slot("Excerpt: two or three lines")}${p.pull ? pull() : ""}<p class="more"><a href="${href(p)}">Read the ${p.label.toLowerCase()} →</a></p></div></div>`
    : `${p.photo ? photo("photo-sm") : ""}${slot(wide ? "Excerpt: two or three lines" : "Excerpt: one or two lines")}${p.pull ? pull() : ""}<p class="more"><a href="${href(p)}">Read the ${p.label.toLowerCase()} →</a></p>`;
  return `<article class="story ${wide ? "wide" : ""}">
    <p class="kicker">${label(p)}</p>
    <h3 class="${wide ? "h-big" : "h-mid"}"><a href="${href(p)}">${p.title}</a></h3>
    ${byline(p)}
    ${inner}
  </article>`;
}

function seriesHTML(it, span = 1) {
  const s = SERIES[it.id];
  const total = it.members.length + (it.lead ? 1 : 0);
  const cols = Math.max(1, Math.min(span, it.members.length));
  const item = (p) => `<article class="col-item">
      <p class="col-no">${p.series === "roundup" ? `No. ${p.no}` : p.label}</p>
      <h3><a href="${href(p)}">${p.short || p.title}</a></h3>
      <p class="byline"><time datetime="${p.date}">${fmtDate(p.date)}</time> · ${words(p.words)}</p>
      ${slot("Excerpt: one line")}
    </article>`;
  return `<section class="column-box" aria-label="${s.name}">
    <div class="col-head">${ICONS[s.icon]}<div><p class="col-title">${s.name}</p><p class="col-sub">${s.kind} · ${total} ${s.unit}${total > 1 ? "s" : ""}</p></div></div>
    ${it.lead ? `<p class="col-leading"><span>No. ${it.lead.no || ""}</span> leads the paper today <span aria-hidden="true">←</span></p>` : ""}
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
      ${backs.length ? row(`#/issue/${backs[backs.length - 1]}`, "Back issues", `${backs[0]}–${String(backs[backs.length - 1]).slice(2)}`) : ""}
    </ul>
  </nav>`;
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
  const { lead, side, rows } = compose(ed.posts);
  const sideHTML = side.map((b) => (b.type === "series" ? seriesHTML(b, 1) : insideHTML(ed))).join("");
  const rowHTML = rows.map((row, ri) => {
    // Zigzag: on alternate rows a wide item sits on the right, so the page doesn't lean left.
    const flip = ri % 2 === 1 && row.length > 1 && row[0].span > 1;
    let col = 1;
    const placed = row.map((it) => ({ it, start: 0 }));
    const order = flip ? [...placed].reverse() : placed;
    for (const p of order) { p.start = col; col += p.it.span; }
    const cells = placed.map(({ it, start }) => {
      const html = it.type === "series" ? seriesHTML(it, it.span) : storyHTML(it.post, it.span);
      return `<div class="cell ${start > 1 ? "ruled" : ""} ${start + it.span > 3 ? "end" : ""}" style="--c:${start} / span ${it.span}">${html}</div>`;
    }).join("");
    return `<div class="${ri === 0 ? "rule-double" : "rule-single"}"></div><section class="row">${cells}</section>`;
  }).join("");

  view.innerHTML = `
  ${ed.back ? `<div class="back-banner"><span>Back issue<span class="bb-long"> · the front page as it stood on</span><span class="bb-short"> ·</span> ${fmtDate(ed.date)}</span><a href="#/">Today's paper →</a></div>` : ""}
  <div class="sheet front ${ed.back ? "is-back" : ""}">
    ${masthead(ed)}
    <section class="row row-lead">
      <div class="cell" style="--c:1 / span 2">${leadHTML(lead)}</div>
      <div class="cell ruled end side" style="--c:3 / span 1">${sideHTML}</div>
    </section>
    ${rowHTML}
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
  else if (v === "post" && arg) { name = "post"; renderPost(decodeURIComponent(arg)); }
  else if (v === "issue" && arg && +arg >= FIRST && +arg < LAST && POSTS.some((p) => parse(p.date).y === +arg)) { name = "issue"; renderFront(+arg); }
  else { if (v) history.replaceState(null, "", "#/"); renderFront(); }
  document.body.dataset.view = name;
  $$(".toggle a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.v === name));
  applyAmbienceText();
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

// ---------- masthead fit ----------
const SCALE = 1.16;
function fitMasthead() {
  const mast = $(".masthead"); if (!mast) return;
  const line = $(".mh-line", mast);
  const stack = innerWidth < 700;
  mast.classList.toggle("stack", stack);
  mast.style.fontSize = "100px";
  const avail = mast.clientWidth, natural = line.offsetWidth;
  if (!avail || !natural) return;
  const fs = Math.min(stack ? 96 : 118, (100 * avail) / (natural * SCALE));
  mast.style.fontSize = fs.toFixed(2) + "px";
}
document.fonts.ready.then(fitMasthead);
addEventListener("resize", fitMasthead);

// ---------- ambience (r1-13's model, applied subtly to the paper) ----------
const todayWeather = weatherOfDay();
let amb = { mode: "live", hour: 12, weather: todayWeather };
const state = () => amb.mode === "live" ? { hour: liveHour(), ...WEATHER[todayWeather] } : { hour: amb.hour, ...WEATHER[amb.weather] };
const PAPER = hex("#efe6d2"), DESK_DAY = hex("#2a3522"), DESK_NIGHT = hex("#1b2318"), FORM = hex("#efe1b9");
const WORD = { clear: "Fair", overcast: "Overcast", rain: "Rain", fog: "Fog" };
function glyph(st) {
  const w = weatherName(st), night = st.hour < 5.5 || st.hour >= 20;
  if (w === "rain") return `<svg viewBox="0 0 24 16"><path d="M6 9a4 4 0 0 1 1-7.8A5 5 0 0 1 17 3a3.5 3.5 0 0 1 0 6z"/><path d="M8 12l-1 3M12 12l-1 3M16 12l-1 3" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>`;
  if (w === "fog") return `<svg viewBox="0 0 24 16"><path d="M3 4h18M5 8h14M3 12h18" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`;
  if (w === "overcast") return `<svg viewBox="0 0 24 16"><path d="M6 13a4.5 4.5 0 0 1 1-8.8A5.5 5.5 0 0 1 17.5 6 3.6 3.6 0 0 1 18 13z"/></svg>`;
  if (night) return `<svg viewBox="0 0 24 16"><path d="M14 1.5a6.5 6.5 0 1 0 6 9.4A5.2 5.2 0 0 1 14 1.5z"/></svg>`;
  return `<svg viewBox="0 0 24 16"><circle cx="12" cy="8" r="3.6"/><path d="M12 0.8v2.2M12 13v2.2M4.8 8H2.6M21.4 8h-2.2M6.9 2.9l1.5 1.5M15.6 11.6l1.5 1.5M6.9 13.1l1.5-1.5M15.6 4.4l1.5-1.5" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>`;
}
function applyAmbience() {
  const st = state(), L = computeLook(st), night = 1 - L.day;
  // Subtle: the paper takes about half of r1-13's UI paper shift, and the desk darkens a little at night.
  const paper = mix(PAPER, L.ui.paper, 0.5);
  const r = document.documentElement.style;
  r.setProperty("--paper", css(paper));
  r.setProperty("--paper-2", css(mix(paper, [0.86, 0.8, 0.68], 0.35)));
  r.setProperty("--form", css(mix(FORM, mix(FORM, L.ui.paper, 0.6), 0.5)));
  r.setProperty("--desk", css(mix(DESK_DAY, DESK_NIGHT, night)));
  r.setProperty("--glow", `rgba(232,150,60,${(0.11 * L.lamp).toFixed(3)})`);
  r.setProperty("--sheen", `rgba(255,248,230,${(0.28 * L.day * (1 - L.oc * 0.6)).toFixed(3)})`);
  applyAmbienceText(st);
  $("#ambClock").textContent = hh(st.hour);
  $("#ambOut").textContent = hh(st.hour);
  $("#ambState").textContent = amb.mode === "live" ? `live · today: ${todayWeather}` : "manual";
  if (amb.mode === "live") { $("#ambHour").value = st.hour.toFixed(2); $("#ambWeather").value = todayWeather; }
}
function applyAmbienceText(st = state()) {
  const w = WORD[weatherName(st)];
  const lift = weatherName(st) === "fog" && st.hour > 9 && st.hour < 16 ? ", lifting" : "";
  $$("[data-amb-weather]").forEach((el) => (el.textContent = w + lift));
  $$("[data-amb-time]").forEach((el) => (el.textContent = `${timeName(st.hour)} · ${hh(st.hour)}`));
  $$("[data-amb-glyph]").forEach((el) => (el.innerHTML = glyph(st)));
}
$("#ambPill").addEventListener("click", () => {
  const p = $("#ambPanel"); p.hidden = !p.hidden;
  $("#ambPill").setAttribute("aria-expanded", String(!p.hidden));
});
$("#ambHour").addEventListener("input", (e) => { amb = { mode: "manual", hour: +e.target.value, weather: $("#ambWeather").value }; applyAmbience(); });
$("#ambWeather").addEventListener("change", (e) => { amb = { mode: "manual", hour: +$("#ambHour").value, weather: e.target.value }; applyAmbience(); });
$("#ambLive").addEventListener("click", () => { amb = { mode: "live", hour: 12, weather: todayWeather }; applyAmbience(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#ambPanel").hidden = true; $("#ambPill").setAttribute("aria-expanded", "false"); } });
setInterval(() => { if (amb.mode === "live") applyAmbience(); }, 60000);

function todayISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

applyAmbience();
route();
