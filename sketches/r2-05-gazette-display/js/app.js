// r2-05 Display face: router + views for the "What Hath God Wrought" broadsheet, the Wire, post pages,
// back issues (a stack of editions by year) and the morgue.
import { POSTS, SERIES, LABELS, TELEGRAMS } from "./data.js";
import { computeLook, WEATHER, weatherOfDay, liveHour, presetName, hh, css, hex, mix } from "./ambience.js";

const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app");
const NOW = new Date();
const TODAY_YEAR = NOW.getFullYear();
const store = {
  get: (k, d) => { try { const v = localStorage.getItem("r2-05." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("r2-05." + k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem("r2-05." + k); } catch {} },
};

// ---------- formatting ----------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ymd = (s) => s.slice(0, 10).split("-").map(Number);
const fmtDate = (s) => { const [y, m, d] = ymd(s); return `${MON[m - 1]} ${d}, ${y}`; };
const wireDate = (s) => { const [y, m, d] = ymd(s); return `${MON[m - 1].toUpperCase()} ${d} ${y}`; };
const longDate = (dt) => dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const words = (n) => n.toLocaleString("en-US") + " words";
const mins = (n) => Math.max(1, Math.round(n / 230)) + " min read";
const year = (p) => ymd(p.date)[0];
const roman = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const postBy = (slug) => POSTS.find((p) => p.slug === slug);
const href = (p) => `#/post/${p.slug}`;
const labelTag = (p, link = false) => link
  ? `<a class="label" href="#/morgue/${p.label}" title="Every ${LABELS[p.label]}">${LABELS[p.label]}</a>`
  : `<span class="label">${LABELS[p.label]}</span>`;
const seriesTitle = (p) => (p.series === "roundup" ? p.short : p.title);
const MAXW = Math.max(...POSTS.map((p) => p.words));

// ---------- preferences: masthead face ----------
const FACES = ["archivo", "krona", "dela"];
let face = store.get("face", "archivo");
if (!FACES.includes(face)) face = "archivo";
let bighead = store.get("bighead", true);
function applyPrefs() {
  document.body.dataset.face = face;
  document.body.dataset.bighead = bighead ? "on" : "off";
  $$('input[name="face"]').forEach((r) => (r.checked = r.value === face));
  $("#bighead").checked = bighead;
  requestAnimationFrame(fitMastheads);
}

// ---------- ambience (r1-13's model) ----------
const todayWeather = weatherOfDay(NOW);
let amb = { mode: "live", hour: liveHour(), weather: todayWeather };
const PARCH = hex("#efe6d2");
const DESK_DAY = hex("#26301f"), DESK_NIGHT = hex("#1a2117");
function ambState() {
  const h = amb.mode === "live" ? liveHour() : amb.hour;
  const w = amb.mode === "live" ? todayWeather : amb.weather;
  return { hour: h, ...WEATHER[w] };
}
function applyAmbience() {
  const st = ambState();
  const L = computeLook(st);
  const r = document.documentElement.style;
  r.setProperty("--paper", css(mix(PARCH, L.ui.paper, 0.55))); // a softened shift: subtle, never a new mood
  r.setProperty("--desk", css(mix(DESK_DAY, DESK_NIGHT, 1 - L.day)));
  r.setProperty("--sh-x", (L.ui.shx * 0.8).toFixed(2) + "px");
  r.setProperty("--sh-y", (L.ui.shy * 0.8 + 1).toFixed(2) + "px");
  r.setProperty("--sh-blur", (L.ui.blur * 1.2).toFixed(1) + "px");
  r.setProperty("--sh-a", Math.min(0.42, L.ui.alpha + 0.08).toFixed(3));
  r.setProperty("--night", (1 - L.day).toFixed(3));
  const name = presetName(st);
  $$("[data-weather]").forEach((el) => (el.textContent = name));
  $("#ambOut").textContent = `${hh(st.hour)} · ${name.toLowerCase()}`;
  $("#ambMode").textContent = amb.mode === "live" ? `live: your local time, today's weather (${todayWeather})` : "manual: tap Live to go back";
  $("#liveBtn").disabled = amb.mode === "live";
  if (amb.mode === "live") { $("#hour").value = st.hour.toFixed(2); $("#weatherSel").value = todayWeather; }
}
setInterval(() => amb.mode === "live" && applyAmbience(), 60000);

// ---------- the Wire: which telegrams this visitor has seen ----------
// First visit: only the newest three count as unseen (a new reader isn't owed the whole archive printing out).
function loadSeen() {
  let s = store.get("seen", null);
  if (!Array.isArray(s)) { s = TELEGRAMS.slice(3).map((t) => t.id); store.set("seen", s); }
  return new Set(s);
}
let seen = loadSeen();
const markSeen = (id) => { seen.add(id); store.set("seen", [...seen]); updateBadges(); };
const unseenCount = () => TELEGRAMS.filter((t) => !seen.has(t.id)).length;
function updateBadges() {
  const n = unseenCount();
  const b = $("#navNew"); b.hidden = !n; b.textContent = n;
  $$("[data-wire-count]").forEach((el) => (el.innerHTML = n ? `<b>${n} new</b>` : `${TELEGRAMS.length} on file`));
  $$(".pin-slip").forEach((el) => el.classList.toggle("is-new", !seen.has(el.dataset.id)));
}
const telNo = (t) => String(TELEGRAMS.length - TELEGRAMS.indexOf(t)).padStart(3, "0");

// ---------- layout: length and recency decide size and position ----------
// Spans are out of 12 columns. Long posts span more; short ones a single narrow column.
const spanFor = (w) => (w >= 2500 ? 6 : w >= 1800 ? 5 : w >= 1300 ? 4 : 3);
const leadSpan = (w) => Math.min(8, Math.max(6, 6 + Math.floor(w / 700)));

function buildItems(posts) {
  const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
  const lead = sorted[0];
  const items = [{ type: "lead", post: lead, pref: leadSpan(lead.words), min: 6 }];
  const placed = new Set();
  const seriesItem = (key) => {
    placed.add(key);
    const members = sorted.filter((q) => q.series === key && q !== lead);
    const pref = Math.min(9, members.reduce((s, q) => s + spanFor(q.words), 0));
    return { type: "series", key, members, leadIn: lead.series === key ? lead : null, pref: Math.max(4, pref), min: 4 };
  };
  if (lead.series) items.push(seriesItem(lead.series));   // the lead's own series sits beside it
  for (const p of sorted.slice(1)) {
    if (p.series) { if (!placed.has(p.series)) items.push(seriesItem(p.series)); continue; }
    items.push({ type: "post", post: p, pref: spanFor(p.words), min: 3 });
  }
  return items;
}
// Greedy row packing: an item shrinks to fill a row's remainder if it can; otherwise the row stretches.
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
    cur.push({ it, span: s }); used += s;
    if (used >= 12) close();
  }
  close();
  return rows;
}

// ---------- broadsheet pieces ----------
const MORSE = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
function morseSVG() {
  let x = 0; const parts = [];
  for (const ch of "WHAT HATH GOD WROUGHT") {
    if (ch === " ") { x += 10; continue; }
    for (const sym of MORSE[ch]) { const w = sym === "." ? 3 : 10; parts.push(`<rect x="${x}" y="5" width="${w}" height="3" rx="1.5"/>`); x += w + 3; }
    x += 6;
  }
  return `<svg viewBox="-2 0 ${x - 5} 13" preserveAspectRatio="xMidYMid meet" fill="#7a2e28" role="img" aria-label="What hath god wrought, in Morse code">${parts.join("")}</svg>`;
}
const ICONS = {
  key: `<svg viewBox="0 0 40 24" class="col-icon" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle class="acc" cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>`,
  mic: `<svg viewBox="0 0 40 24" class="col-icon" aria-hidden="true"><rect x="15" y="1" width="10" height="14" rx="5"/><path d="M11 10a9 9 0 0 0 18 0" fill="none" stroke="currentColor" stroke-width="2" style="stroke:var(--paper)"/><rect x="19" y="18" width="2" height="4"/><circle class="acc" cx="33" cy="6" r="3.2"/><circle class="acc" cx="7" cy="6" r="3.2"/></svg>`,
};
const wbar = (p) => `<div class="words-bar" style="--w:${Math.round((p.words / MAXW) * 100)}%" title="${words(p.words)}"></div>`;

function leadHTML(p, span, isToday) {
  const no = p.no ? `<span class="k-extra">No. ${String(p.no).padStart(2, "0")}</span>` : "";
  return `<article class="story story-lead" style="--span:${span}">
    <p class="kicker">${labelTag(p)} ${no}<span class="k-extra">· ${isToday ? "Latest" : "Lead story"}</span></p>
    <h2 class="headline big"><a href="${href(p)}">${esc(p.title)}</a></h2>
    <p class="byline"><time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> ${mins(p.words)}</p>
    <div class="lead-body">
      <figure class="photo"><span class="photo-tag">photo</span></figure>
      <div class="lead-text">
        <div class="copy-slot standfirst">Standfirst: one or two lines</div>
        <div class="copy-slot">Opening paragraph (or leave it to the standfirst)</div>
        <p class="jump"><a href="${href(p)}">Read in full →</a></p>
      </div>
    </div>
  </article>`;
}
function storyHTML(p, span) {
  const size = span >= 5 ? "l" : span === 4 ? "m" : "s";
  const photo = span >= 4 ? `<figure class="photo photo-sm${span === 4 ? " photo-m" : ""}"><span class="photo-tag">photo</span></figure>` : "";
  const ex = span >= 5 ? "Excerpt: two or three lines" : span === 4 ? "Excerpt: one or two lines" : "Excerpt: one line";
  return `<article class="story" style="--span:${span}">
    <p class="kicker">${labelTag(p)}</p>
    <h3 class="h-${size}"><a href="${href(p)}">${esc(p.title)}</a></h3>
    <p class="byline"><time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)}</p>
    ${wbar(p)}${photo}
    <div class="copy-slot">${ex}</div>
  </article>`;
}
function seriesHTML(it, span) {
  const S = SERIES[it.key];
  const total = it.members.length + (it.leadIn ? 1 : 0);
  const stacked = span < 6;
  const note = it.leadIn ? `<p class="series-note">No. ${String(it.leadIn.no).padStart(2, "0")} is the lead story · <a href="${href(it.leadIn)}">${esc(it.leadIn.short)}</a></p>` : "";
  const mem = it.members.map((p) => `<article class="col-item">
      <p class="col-no">${labelTag(p)}${p.no ? ` No. ${String(p.no).padStart(2, "0")}` : ""}</p>
      <h3><a href="${href(p)}">${esc(seriesTitle(p))}</a></h3>
      <p class="byline"><time>${fmtDate(p.date)}</time> · ${words(p.words)}</p>
      ${wbar(p)}
      <div class="copy-slot">Excerpt: one line</div>
    </article>`).join("");
  return `<aside class="series${stacked ? " stacked" : ""}" style="--span:${span};--cols:${Math.min(it.members.length, 2)}">
    <div class="col-head">${ICONS[S.icon]}<div><p class="col-title">${S.name}</p><p class="col-sub">${S.sub} · ${total} ${it.key === "roundup" ? "issues" : "conversations"}</p></div></div>
    ${note}<div class="series-items">${mem}</div>
  </aside>`;
}
function pinnedHTML() {
  const latest = TELEGRAMS.slice(0, 3);
  const rot = ["-2.2deg", "1.6deg", "-1deg"];
  const fix = [
    `<span class="pin" aria-hidden="true"></span>`,
    `<svg class="clip" viewBox="0 0 16 46" aria-hidden="true"><path d="M5 30V8a3.5 3.5 0 0 1 7 0v26a5.5 5.5 0 0 1-11 0V12"/></svg>`,
    `<span class="pin" aria-hidden="true"></span>`,
  ];
  return `<section class="wire-band" aria-label="Latest from the Wire">
    <div class="band-head"><span class="band-title">Latest from the Wire</span><a href="#/wire">All telegrams →</a></div>
    <div class="pinned">${latest.map((t, i) => `
      <a class="pin-slip${seen.has(t.id) ? "" : " is-new"}" data-id="${t.id}" href="#/wire" style="--r:${rot[i]}">
        ${fix[i]}
        <span class="ps-top"><span class="ps-brand">TELEGRAM</span><span class="ps-when">${wireDate(t.at)} · ${t.at.slice(11)}</span></span>
        <span class="copy-slot">Telegram: one thought, under 200 words</span>
        <span class="ps-foot"><span>Charge ${t.charge} wds</span><span class="ps-new">New</span></span>
      </a>`).join("")}
    </div>
  </section>`;
}

function frontHTML(edition) {
  const isToday = edition == null;
  const posts = isToday ? POSTS : POSTS.filter((p) => year(p) <= edition);
  const dt = isToday ? NOW : new Date(edition, 11, 31);
  const vol = (isToday ? TODAY_YEAR : edition) - 2020;
  const rows = packRows(buildItems(posts));
  const banner = isToday ? "" : `<div class="edition-banner">
      <span>Back issue · <b>Final edition of ${edition}</b> · as it stood on ${fmtDate(`${edition}-12-31`)}</span>
      <span class="eb-links"><a href="#/back-issues">← All back issues</a><a href="#/">Today's paper →</a></span>
    </div>`;
  const rightEar = isToday
    ? `<a class="ear ear-btn" href="#/wire"><span class="ear-k">Also on the</span><span class="ear-v">Wire ⌁</span><span class="ear-s" data-wire-count></span></a>`
    : `<div class="ear"><span class="ear-k">Edition</span><span class="ear-v">${edition}</span><span class="ear-s">${posts.length} posts in print</span></div>`;
  let body = "";
  rows.forEach((row, i) => {
    if (i > 0) body += `<div class="${i % 2 ? "rule-double" : "rule-single"}"></div>`;
    body += `<section class="row">${row.map(({ it, span }) =>
      it.type === "lead" ? leadHTML(it.post, span, isToday) : it.type === "series" ? seriesHTML(it, span) : storyHTML(it.post, span)).join("")}</section>`;
    if (i === 0 && isToday) body += pinnedHTML();
  });
  return `<div class="sheet">
    ${banner}
    <div class="ears">
      <div class="ear"><span class="ear-k">Section</span><span class="ear-v">Writing</span><span class="ear-s">benratkey.com</span></div>
      <h1 class="masthead display" aria-label="What Hath God Wrought"><span class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></span></h1>
      ${rightEar}
    </div>
    <div class="morse" aria-hidden="true">${morseSVG()}</div>
    <div class="dateline">
      <span>Vol. ${roman(vol)} · No. ${posts.length}</span>
      <span>${longDate(dt)}</span>
      ${isToday ? `<span class="weather"><i>Weather</i> <b data-weather>—</b></span>` : `<span class="weather"><b>Back issue</b></span>`}
      <span>Price: free</span>
    </div>
    ${isToday ? `<div class="tagline"><div class="copy-slot">Optional: one line under the masthead</div></div>` : ""}
    ${body}
    <footer class="sheet-foot">
      <a href="#/back-issues">Back issues</a>
      <a href="#/morgue">The morgue</a>
      <a href="#/wire">The Wire</a>
      <a href="#" data-placeholder="RSS feed">RSS</a>
      <a href="#" data-placeholder="Back to the benratkey.com home page">← benratkey.com</a>
      <span class="foot-end">End of edition</span>
    </footer>
  </div>`;
}

// ---------- post page ----------
const BODY = {
  // short prompts only; Ben writes every word
  letter: ["p:Opening: who this is to", "p:Paragraph", "p:Paragraph", "s:Subhead (optional)", "p:Paragraph", "q", "p:Paragraph", "p:Paragraph", "p:Closing paragraph", "ps:Sign-off (optional)"],
  roundup: ["p:Opening: the week in a line or two", "s:Item heading", "p:Item", "s:Item heading", "p:Item", "q", "s:Item heading", "p:Item", "s:Item heading", "p:Item", "ps:Until next week (optional)"],
  interview: ["p:Introduction: who they are", "qa:Question", "qa:Answer", "qa:Question", "qa:Answer", "q", "qa:Question", "qa:Answer", "p:Closing note"],
  review: ["p:Opening: the year in reading", "s:Book title", "p:A few lines on it", "s:Book title", "p:A few lines on it", "q", "s:Book title", "p:A few lines on it", "p:Closing paragraph"],
  dispatch: ["p:Opening: where and when", "p:Paragraph", "p:Paragraph", "s:Subhead (optional)", "p:Paragraph", "q", "p:Paragraph", "p:Closing paragraph"],
};
function bodyHTML(p) {
  let qa = 0;
  return BODY[p.label].map((b) => {
    if (b === "q") return `<blockquote class="post-pull">“<span class="copy-slot inline">Pull quote: one line from the post</span>”</blockquote>`;
    const k = b.slice(0, b.indexOf(":")), txt = b.slice(b.indexOf(":") + 1);
    if (k === "s") return `<div class="copy-slot sub">${txt}</div>`;
    if (k === "ps") return `<div class="copy-slot para short">${txt}</div>`;
    if (k === "qa") { const q = qa++ % 2 === 0; return `<div class="qa"><b>${q ? "Q." : "A."}</b><div class="copy-slot para${q ? " short" : ""}">${txt}</div></div>`; }
    return `<div class="copy-slot para">${txt}</div>`;
  }).join("");
}
function postHTML(p) {
  const i = POSTS.indexOf(p);
  const newer = POSTS[i - 1], older = POSTS[i + 1];
  const same = POSTS.filter((q) => q.label === p.label && q !== p);
  const S = p.series && SERIES[p.series];
  const seriesBox = S ? `<div class="rail-box"><span class="rail-k">Series</span><span class="rail-v">${S.name}</span>
      ${POSTS.filter((q) => q.series === p.series).reverse().map((q) => q === p ? `<span>· ${esc(seriesTitle(q))} (this)</span>` : `<a href="${href(q)}">· ${esc(seriesTitle(q))}</a>`).join("")}</div>` : "";
  const sameBox = same.length && !S ? `<div class="rail-box"><span class="rail-k">More ${LABELS[p.label]}s</span>${same.map((q) => `<a href="${href(q)}">${esc(q.title)}</a>`).join("")}</div>` : "";
  const ed = year(p);
  const vol = ed - 2020;
  return `<div class="post-wrap">
    <div class="post-mast"><a class="pm-name display" href="#/">What Hath God Wrought</a><span class="pm-meta">Vol. ${roman(vol)} · ${fmtDate(p.date)}</span></div>
    <p class="crumbs"><a href="#/">← Front page</a><span>/</span><a href="#/morgue/${p.label}">${LABELS[p.label]}s</a></p>
    <article class="post">
      <header class="post-head">
        <p class="kicker">${labelTag(p, true)}${p.no ? ` <span class="k-extra">${S.name} · No. ${String(p.no).padStart(2, "0")}</span>` : ""}</p>
        <h1 class="post-title big">${esc(p.title)}</h1>
        <p class="byline">By Ben Ratkey <span class="dot">·</span> <time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> ${mins(p.words)}</p>
        <div class="copy-slot standfirst">Standfirst: one or two lines</div>
      </header>
      <figure class="photo photo-post"><span class="photo-tag">photo (optional)</span></figure>
      <div class="post-body">${bodyHTML(p)}<p style="margin:0"><span class="end-mark" aria-label="End"></span></p></div>
      <aside class="post-rail">
        <div class="rail-box"><span class="rail-k">Form</span><span class="rail-v">${labelTag(p, true)}</span></div>
        <div class="rail-box"><span class="rail-k">Filed</span><span class="rail-v">${fmtDate(p.date)}</span><span class="rail-k">Length</span><span class="rail-v">${words(p.words)}</span></div>
        ${seriesBox}${sameBox}
        <div class="rail-box"><span class="rail-k">In print</span><a href="#/edition/${ed}">The ${ed} edition →</a></div>
      </aside>
      <footer class="post-foot">
        <nav class="prevnext" aria-label="Older and newer posts">
          ${older ? `<a href="${href(older)}"><span class="pn-k">← Older · ${LABELS[older.label]}</span><span class="pn-t">${esc(older.title)}</span></a>` : `<span class="empty">The first post</span>`}
          ${newer ? `<a href="${href(newer)}"><span class="pn-k">Newer · ${LABELS[newer.label]} →</span><span class="pn-t">${esc(newer.title)}</span></a>` : `<span class="empty" style="text-align:right">The newest post</span>`}
        </nav>
        <div class="back-front"><a href="#/">Back to the front page</a></div>
      </footer>
    </article>
  </div>`;
}

// ---------- morgue ----------
function morgueHTML(filter) {
  const list = filter ? POSTS.filter((p) => p.label === filter) : POSTS;
  const chips = [`<a class="chip" href="#/morgue" aria-current="${!filter}">All<small>${POSTS.length}</small></a>`]
    .concat(Object.entries(LABELS).map(([k, v]) => `<a class="chip" href="#/morgue/${k}" aria-current="${filter === k}">${v}<small>${POSTS.filter((p) => p.label === k).length}</small></a>`)).join("");
  let html = "", y = null;
  for (const p of list) {
    if (year(p) !== y) { y = year(p); html += `<li class="yr">${y}</li>`; }
    const [, m, d] = ymd(p.date);
    html += `<li class="m-row"><time>${MON[m - 1]} ${d}</time><a class="m-title" href="${href(p)}">${esc(p.title)}</a>${labelTag(p, true)}<span class="m-w">${words(p.words)}</span></li>`;
  }
  return `<div class="page morgue">
    <header class="page-head"><p class="kicker">Every post, by date</p><h1 class="page-title display">The Morgue</h1>
      <p class="page-sub">${list.length} ${filter ? LABELS[filter] + (list.length === 1 ? "" : "s") : "posts"} · newest first</p></header>
    <nav class="chips" aria-label="Filter by form">${chips}</nav>
    <ol class="morgue-list">${html}</ol>
    <p class="morgue-foot"><a href="#/back-issues">Back issues</a> · <a href="#/">Today's paper</a></p>
  </div>`;
}

// ---------- back issues: a stack of editions by year ----------
function edCard(y, i, isToday) {
  const posts = POSTS.filter((p) => year(p) <= y);
  const fresh = POSTS.filter((p) => year(p) === y);
  const lead = posts[0];
  const others = posts.slice(1, 3);
  const greek = (n) => `<span class="greek">${"<i></i>".repeat(n)}</span>`;
  const rot = ["0deg", "-.8deg", ".9deg", "-.5deg", "1.1deg", "-1deg"][i % 6];
  const x = ["0px", "-8px", "10px", "-4px", "7px", "-10px"][i % 6];
  return `<a class="ed${isToday ? " ed-top" : ""}" href="${isToday ? "#/" : "#/edition/" + y}" style="--r:${rot};--x:${x};z-index:${20 - i}">
    <div class="ed-mast display">What Hath God Wrought</div>
    <div class="ed-line"><span>Vol. ${roman(y - 2020)} · No. ${posts.length}</span><span>${isToday ? longDate(NOW) : "Dec 31, " + y}</span></div>
    <div class="ed-body">
      <div><span class="ed-lead-k">${LABELS[lead.label]} · lead</span><p class="ed-lead">${esc(lead.title)}</p>${greek(7)}</div>
      ${others.map((p) => `<div class="ed-col"><h4>${esc(p.title)}</h4>${greek(9)}</div>`).join("")}
    </div>
    <div class="ed-edge"><span class="ed-year">${y}</span><span>${isToday ? "Today's paper" : `${fresh.length} new post${fresh.length === 1 ? "" : "s"} · ${posts.length} in print`}</span></div>
  </a>`;
}
function issuesHTML() {
  const years = [...new Set(POSTS.map(year))];
  const first = Math.min(...years);
  let html = "", i = 0; const gaps = [];
  for (let y = TODAY_YEAR; y >= first; y--) {
    if (y === TODAY_YEAR) { html += edCard(y, i++, true); continue; }
    if (!years.includes(y)) { gaps.push(y); continue; }
    html += edCard(y, i++, false);
  }
  return `<div class="page issues">
    <header class="page-head"><p class="kicker">Past front pages</p><h1 class="page-title display">Back issues</h1>
      <p class="page-sub">Each year's final front page, as it stood · newest on top</p></header>
    <div class="stack">${html}</div>
    ${gaps.length ? `<p class="issues-note">No edition in ${gaps.join(", ")}: nothing new went to print.</p>` : ""}
    <p class="issues-note">Looking for one post? <a href="#/morgue">The morgue</a> lists them all.</p>
  </div>`;
}

// ---------- the Wire ----------
let wireGen = 0, fastForward = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SLOT_TEXT = "TELEGRAM: ONE THOUGHT, UNDER 200 WORDS";
function bulletinText(t) {
  const p = postBy(t.post);
  const title = p.title.toUpperCase().replace(/#/g, "").replace(/:\s*/g, " STOP ").replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  return `NEW ON THE FRONT PAGE STOP ${title} STOP ${p.words} WORDS STOP`;
}
function splitLines(text, max) {
  const out = []; let cur = "";
  for (const w of text.split(" ")) { if (cur && (cur + " " + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }
  if (cur) out.push(cur);
  return out;
}
const stopify = (s) => esc(s).replace(/\bSTOP\b/g, '<span class="stop">STOP</span>');
function slipEl(t) {
  const el = document.createElement("article");
  const b = t.kind === "bulletin";
  const p = b && postBy(t.post);
  el.className = "slip" + (b ? " bulletin" : "");
  el.dataset.id = t.id;
  el.innerHTML = `
    <div class="slip-top"><span class="slip-brand">${b ? "SERVICE BULLETIN" : "TELEGRAM"}</span>
      <span class="slip-co">${b ? "Automatic<br>No charge" : "What Hath God Wrought<br>Wire service"}</span></div>
    <div class="fields">
      <div><small>NO.</small>${telNo(t)}</div>
      <div><small>${b ? "ARTICLE" : "CHARGE"}</small>${b ? p.words.toLocaleString("en-US") : t.charge} WDS</div>
      <div><small>FILED</small>${wireDate(t.at)}</div>
      <div><small>TIME</small>${t.at.slice(11)}</div>
    </div>
    <div class="msg"><div class="${b ? "tape-plain" : "tape-slot"}"></div>
      ${b ? `<p class="auto-note">Sent automatically when a long post is published · text generated from its title</p>` : ""}</div>
    <div class="slip-foot"><span>To: Reader</span>${b ? `<a class="read" href="${href(p)}">Read in full →</a>` : ""}</div>
    <div class="stamp">${b ? "Posted" : "Received"}<small>${wireDate(t.at)}</small></div>`;
  return el;
}
function maxChars(box) {
  const w = (box.clientWidth || 560) - 30;
  return Math.max(14, Math.min(34, Math.floor(w / 13)));
}
function fillPrinted(el, t) {
  const box = el.querySelector(".msg > div");
  const text = t.kind === "bulletin" ? bulletinText(t) : SLOT_TEXT;
  box.innerHTML = splitLines(text, maxChars(box)).map((l) => `<span class="strip">${stopify(l)}</span>`).join("");
  el.classList.add("done");
}
async function printSlip(el, t, my) {
  const box = el.querySelector(".msg > div");
  const text = t.kind === "bulletin" ? bulletinText(t) : SLOT_TEXT;
  const lamp = $("#lamp");
  for (const line of splitLines(text, maxChars(box))) {
    const strip = document.createElement("span");
    strip.className = "strip"; box.append(strip);
    if (fastForward) { strip.innerHTML = stopify(line); continue; }
    const txt = document.createTextNode(""), head = document.createElement("span");
    head.className = "head"; strip.append(txt, head);
    for (const ch of line) {
      if (my !== wireGen) return false;
      if (fastForward) break;
      txt.data += ch;
      lamp?.classList.toggle("blink", ch !== " ");
      await sleep(ch === " " ? 70 : 34 + Math.random() * 30);
    }
    strip.innerHTML = stopify(line);
    if (!fastForward) await sleep(200); // the tape is cut and pasted
  }
  return my === wireGen;
}
function wireHTML() {
  return `<div class="wire">
    <div class="wire-head">
      <p class="wire-kicker">What Hath God Wrought</p>
      <h1 class="wire-title display">The Wire</h1>
      <p class="wire-sub">Telegrams · newest first · ${TELEGRAMS.length} on file</p>
      <div class="wire-status"><span class="lamp" id="lamp"></span><span id="wstatus">Line idle</span><button type="button" class="receive-all" id="receiveAll" disabled>Receive all</button></div>
    </div>
    <div class="slips" id="slips"></div>
    <p class="wire-end">End of tape · line opened ${wireDate(TELEGRAMS.at(-1).at)}<br><a href="#/">Back to the front page</a> · <button type="button" class="replay" data-replay>↺ replay arrival</button></p>
  </div>`;
}
async function runWire() {
  const my = ++wireGen;
  fastForward = RM;
  const slips = $("#slips"), status = $("#wstatus"), btn = $("#receiveAll"), lamp = $("#lamp");
  const unseen = TELEGRAMS.filter((t) => !seen.has(t.id));
  // already-seen telegrams: printed straight away, so the archive reads straight through
  for (const t of TELEGRAMS) if (seen.has(t.id)) { const el = slipEl(t); slips.append(el); fillPrinted(el, t); }
  if (!unseen.length) { status.textContent = `Line idle · nothing new`; return; }
  btn.disabled = false; lamp.classList.add("on");
  const queue = [...unseen].reverse(); // oldest unseen first; each new one lands on top
  for (let k = 0; k < queue.length; k++) {
    const t = queue[k];
    if (my !== wireGen) return;
    status.textContent = `Receiving ${k + 1} of ${queue.length}`;
    const el = slipEl(t);
    if (!fastForward) el.classList.add("arriving", "fresh");
    const after = [...slips.children].find((c) => TELEGRAMS.findIndex((x) => x.id === c.dataset.id) > TELEGRAMS.indexOf(t));
    slips.insertBefore(el, after || null);
    if (!fastForward) await sleep(650);
    const ok = await printSlip(el, t, my);
    if (!ok) return;
    el.classList.add("done");
    markSeen(t.id);
    if (!fastForward) await sleep(420);
  }
  if (my !== wireGen) return;
  lamp.classList.remove("on", "blink");
  status.textContent = `Line idle · ${queue.length} received`;
  btn.disabled = true;
}

// ---------- router ----------
function parse() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  return parts;
}
function render() {
  wireGen++; // cancel any printing in progress
  const [a, b] = parse();
  let view = "front", html, title = "What Hath God Wrought";
  if (!a) html = frontHTML(null);
  else if (a === "wire") { view = "wire"; html = wireHTML(); title = "The Wire · " + title; }
  else if (a === "post" && postBy(b)) { view = "post"; const p = postBy(b); html = postHTML(p); title = `${p.title} · ${title}`; }
  else if (a === "back-issues") { view = "issues"; html = issuesHTML(); title = "Back issues · " + title; }
  else if (a === "edition" && /^\d{4}$/.test(b) && POSTS.some((p) => year(p) === +b) && +b < TODAY_YEAR) { view = "edition"; html = frontHTML(+b); title = `${b} edition · ${title}`; }
  else if (a === "morgue" && (!b || LABELS[b])) { view = "morgue"; html = morgueHTML(b); title = "The Morgue · " + title; }
  else { html = frontHTML(null); setTimeout(() => toast("No such page · here's today's paper"), 50); }
  document.body.dataset.view = view;
  document.title = title + " · benratkey.com";
  app.innerHTML = html;
  const navKey = view === "edition" ? "issues" : view === "post" ? "" : view;
  $$(".nav [data-nav]").forEach((n) => (n.dataset.nav === navKey ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current")));
  scrollTo({ top: 0, behavior: "instant" });
  applyAmbience();
  updateBadges();
  fitMastheads();
  if (view === "wire") runWire();
}
addEventListener("hashchange", render);

// ---------- masthead fit ----------
function fitMastheads() {
  for (const mast of $$(".masthead", app)) {
    const line = $(".mh-line", mast);
    const avail = mast.parentElement.clientWidth; // the masthead spans the full ears grid
    if (!avail) continue;
    mast.classList.toggle("stack", avail < 600);
    mast.style.fontSize = "100px";
    const fs = Math.min(150, (100 * avail) / line.offsetWidth);
    mast.style.fontSize = fs.toFixed(2) + "px";
  }
}
document.fonts.ready.then(fitMastheads);
document.fonts.addEventListener("loadingdone", fitMastheads);
addEventListener("resize", fitMastheads);

// ---------- clicks, toast ----------
document.addEventListener("click", (e) => {
  const ph = e.target.closest("[data-placeholder]");
  if (ph) { e.preventDefault(); toast(`<b>${ph.dataset.placeholder}</b> · not in this prototype`); return; }
  if (e.target.closest("[data-replay]")) { replay(); return; }
  if (e.target.closest("#receiveAll")) { fastForward = true; }
});
const toastEl = $("#toast"); let toastT;
function toast(html) {
  toastEl.hidden = true; void toastEl.offsetWidth;
  toastEl.innerHTML = html; toastEl.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (toastEl.hidden = true), 2600);
}
function replay() {
  store.del("seen"); seen = loadSeen(); updateBadges();
  if (document.body.dataset.view === "wire") render();
  else toast("Wire reset · the newest three will print again");
}

// ---------- debug panel ----------
const dbgBtn = $("#dbgToggle"), dbgPanel = $("#dbgPanel");
dbgBtn.addEventListener("click", () => { const open = dbgPanel.hidden; dbgPanel.hidden = !open; dbgBtn.setAttribute("aria-expanded", String(open)); });
$$('input[name="face"]').forEach((r) => r.addEventListener("change", () => { face = r.value; store.set("face", face); applyPrefs(); }));
$("#bighead").addEventListener("change", (e) => { bighead = e.target.checked; store.set("bighead", bighead); applyPrefs(); });
$("#hour").addEventListener("input", (e) => { amb = { mode: "manual", hour: +e.target.value, weather: $("#weatherSel").value }; applyAmbience(); });
$("#weatherSel").addEventListener("change", (e) => { amb = { mode: "manual", hour: +$("#hour").value, weather: e.target.value }; applyAmbience(); });
$("#liveBtn").addEventListener("click", () => { amb = { mode: "live" }; applyAmbience(); });
$("#replayBtn").addEventListener("click", replay);

applyPrefs();
render();
