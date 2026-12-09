// r2-04 views: each returns an HTML string for #view. Prose is always a copy slot.
import { POSTS, BY_SLUG, SERIES, SEE_ALSO, TELEGRAMS } from "./data.js";

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parse = (d) => { const [y, m, dd] = d.split("-").map(Number); return { y, m, d: dd }; };
export const fmtDate = (d) => { const p = parse(d); return `${MON[p.m - 1]} ${p.d}, ${p.y}`; };
const longDate = (d) => { const p = parse(d); const wd = new Date(p.y, p.m - 1, p.d).getDay(); return `${DOW[wd]}, ${MONTHS[p.m - 1]} ${p.d}, ${p.y}`; };
const words = (n) => n.toLocaleString("en-US") + " words";
const roman = (n) => { const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]; let r = ""; for (const [v, s] of m) while (n >= v) { r += s; n -= v; } return r; };
const vol = (y) => roman(y - 2020);
const href = (p) => `#/post/${p.slug}`;
export const todayISO = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; };
export const telTime = (t) => {
  const [d, hm] = t.at.split("T"); const [H, M] = hm.split(":").map(Number);
  const p = parse(d);
  return { date: `${MON[p.m - 1]} ${p.d}`, year: p.y, time: `${((H + 11) % 12) + 1}:${String(M).padStart(2, "0")} ${H < 12 ? "am" : "pm"}` };
};

// ---------- little drawings ----------
export const ICONS = {
  morning: `<svg class="ear-icon" viewBox="0 0 30 22" aria-hidden="true"><path d="M3 18h24"/><path d="M8 18a7 7 0 0 1 14 0"/><path d="M15 4v3M6.5 8.5l2 2M23.5 8.5l-2 2M2.5 13.5h2.5M25 13.5h2.5"/></svg>`,
  midday: `<svg class="ear-icon" viewBox="0 0 30 22" aria-hidden="true"><circle cx="15" cy="11" r="4.6"/><path d="M15 1.5v2.6M15 17.9v2.6M5.5 11h2.6M21.9 11h2.6M8.3 4.3l1.8 1.8M19.9 15.9l1.8 1.8M21.7 4.3l-1.8 1.8M10.1 15.9l-1.8 1.8"/></svg>`,
  evening: `<svg class="ear-icon" viewBox="0 0 30 22" aria-hidden="true"><path d="M9 20.5h11"/><path d="M14.5 20.5v-6l-5-5"/><path d="M9.5 9.5l6-5.5 4.5 5-7 3.5z" class="fill"/><path d="M17 12.5l2.2 3.3M19.7 11.4l3.4 2.2M14.4 13.3l.2 3.9" stroke-dasharray="1.5 1.8"/></svg>`,
  late: `<svg class="ear-icon" viewBox="0 0 30 22" aria-hidden="true"><path d="M17.5 3a8 8 0 1 0 6.8 12.3A7 7 0 0 1 17.5 3z" class="fill"/><path d="M6 4.5l.7 1.6 1.6.7-1.6.7L6 9.1l-.7-1.6-1.6-.7 1.6-.7zM9.5 13l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z" class="fill"/></svg>`,
  back: `<svg class="ear-icon" viewBox="0 0 30 22" aria-hidden="true"><path d="M5 4h16l4 4v11H5z"/><path d="M21 4v4h4M9 9h8M9 12.5h12M9 16h12"/></svg>`,
};
const STAR = `<svg viewBox="0 0 10 10"><path d="M5 .4l1.4 3 3.2.3-2.4 2.2.7 3.2L5 7.5 2.1 9.1l.7-3.2L.4 3.7l3.2-.3z"/></svg>`;
export const stars = (n) => STAR.repeat(n);
const STARS = { morning: 1, midday: 2, evening: 3, late: 4 };
export const starsFor = (id) => STARS[id] || 0;
const KEY = `<svg viewBox="0 0 40 24" class="key" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>`;
const PAPER = `<svg viewBox="0 0 22 16" aria-hidden="true"><path d="M2 2h14l4 3v9H2z"/><path d="M5 6h8M5 9h11M5 12h11"/></svg>`;

const MORSE = { A: ".-", D: "-..", G: "--.", H: "....", O: "---", R: ".-.", T: "-", U: "..-", W: ".--" };
function morseSvg() {
  let x = 0; const parts = [];
  for (const ch of "WHAT HATH GOD WROUGHT") {
    if (ch === " ") { x += 10; continue; }
    for (const s of MORSE[ch]) { const w = s === "." ? 3 : 10; parts.push(`<rect x="${x}" y="5" width="${w}" height="3" rx="1.5"/>`); x += w + 3; }
    x += 6;
  }
  x -= 9;
  return `<svg viewBox="-2 0 ${x + 4} 13" preserveAspectRatio="xMidYMid meet" role="img" aria-label="What hath God wrought, in Morse code">${parts.join("")}</svg>`;
}

// ---------- cross-references ----------
const xref = (p, label) => `<a class="xref" href="${href(p)}">${label || p.title}</a>`;
// On the broadsheet: one light cross-reference, to a post outside the story's own series
// that had already been printed by this edition.
function lightSee(p, asOf, exclude = new Set()) {
  const rel = (SEE_ALSO[p.slug] || []).map((s) => BY_SLUG[s])
    .filter((q) => (!p.series || q.series !== p.series) && (!asOf || q.date <= asOf) && !exclude.has(q.slug));
  if (!rel.length) return "";
  return `<p class="see"><span class="see-k">See also</span>${xref(rel[0])}</p>`;
}

// ---------- the front page (today's edition, or a back issue) ----------
const spanOf = (p) => (p.words >= 2000 ? 2 : 1);

export function frontPage({ asOf = null, seen = {}, edition }) {
  const posts = asOf ? POSTS.filter((p) => p.date <= asOf) : POSTS;
  const tgs = asOf ? TELEGRAMS.filter((t) => t.at.slice(0, 10) <= asOf) : TELEGRAMS;
  const lead = posts[0];
  const used = new Set([lead.slug]);
  const isBack = !!asOf;
  const edNo = lead.edition;
  const ymd = asOf || todayISO();
  const issueNo = isBack ? edNo : POSTS.length;

  // right rail: the lead's own series, then the bulletin
  const rail = [];
  if (lead.series) {
    const others = posts.filter((p) => p.series === lead.series && p !== lead);
    if (others.length) { rail.push(railSeries(lead, others, isBack)); others.forEach((p) => used.add(p.slug)); }
  }
  // the bulletin sits in the rail, or boxed across the foot of the lead when the rail already holds a series
  let underLead = "";
  if (tgs.length) {
    const wide = rail.length > 0;
    const b = bulletin(tgs.slice(0, 3), tgs.length, seen, isBack, wide);
    if (wide) underLead = b; else rail.push(b);
  }
  if (!rail.length) rail.push(insideBox(posts));

  // the rest, by recency; real series become one column box
  const rest = posts.filter((p) => !used.has(p.slug));
  const blocks = [], doneSeries = new Set();
  for (const p of rest) {
    if (p.series) {
      if (doneSeries.has(p.series)) continue;
      doneSeries.add(p.series);
      const members = rest.filter((q) => q.series === p.series);
      blocks.push({ kind: "series", series: p.series, members, span: Math.min(3, members.reduce((s, q) => s + spanOf(q), 0)) });
    } else blocks.push({ kind: "story", post: p, span: spanOf(p) });
  }
  const fillers = [{ kind: "issues", span: 1 }, { kind: "morgue", span: 1 }];
  const rows = []; let row = [], free = 3;
  const close = () => {
    while (free > 0 && fillers.length && row.length) { row.push(fillers.shift()); free--; }
    if (free > 0 && row.length) row[row.length - 1].span += free;
    if (row.length) rows.push(row);
    row = []; free = 3;
  };
  for (const b of blocks) {
    if (b.span > free) close();
    row.push(b); free -= b.span;
    if (free === 0) close();
  }
  close();

  const renderBlock = (b) => {
    if (b.kind === "story") return story(b.post, b.span, asOf);
    if (b.kind === "series") return seriesBlock(b, asOf);
    if (b.kind === "issues") return issuesTeaser(b.span, asOf);
    return morgueTeaser(b.span);
  };
  const rowsHtml = rows.map((r, i) => `${i === 0 ? `<div class="rule-double"></div>` : `<div class="rule-single"></div>`}
    <section class="row">${r.map(renderBlock).join("")}</section>`).join("");
  const leftovers = fillers.length ? `<section class="strip-row">${fillers.map((f) => (f.kind === "issues" ? issuesTeaser(1, asOf) : morgueTeaser(1))).join("")}</section>` : "";

  const leftEar = isBack
    ? `<div class="ear ear-l ear-ed">${ICONS.back}<span class="ear-v">Back issue</span><span class="ear-s">No. ${edNo} · ${fmtDate(asOf)}</span></div>`
    : `<div class="ear ear-l ear-ed"><span data-amb="icon">${ICONS[edition.id]}</span><span class="ear-v" data-amb="edition">${edition.name}</span><span class="stars" data-amb="stars">${stars(starsFor(edition.id))}</span><span class="ear-s" data-amb="time">—</span></div>`;
  const rightEar = isBack
    ? `<a class="ear ear-r ear-btn" href="#/"><span class="ear-k">Return to</span><span class="ear-v">Today’s edition</span><span class="ear-s">and the Wire ⌁</span></a>`
    : `<div class="ear ear-r"><span class="ear-k">Weather</span><span class="ear-v" data-amb="weather">—</span><span class="ear-s">Price: free</span></div>`;

  const prevEd = isBack ? POSTS.find((p) => p.edition === edNo - 1) : null;
  const nextEd = isBack ? POSTS.find((p) => p.edition === edNo + 1) : null;
  const backBar = isBack ? `<div class="backissue-bar">
      <span>From the files · edition No. ${edNo} of ${POSTS.length}</span><span class="sp"></span>
      ${prevEd ? `<a href="#/edition/${prevEd.date}">‹ No. ${prevEd.edition}</a>` : `<span class="dim">‹ first</span>`}
      ${nextEd ? `<a href="#/edition/${nextEd.date}">No. ${nextEd.edition} ›</a>` : `<span class="dim">latest ›</span>`}
      <a href="#/issues/${asOf.slice(0, 7)}">Calendar</a>
    </div>` : "";

  return `<main class="sheet view-in">
    <div class="ears">
      ${leftEar}
      <h1 class="masthead" aria-label="What Hath God Wrought"><a href="#/"><span class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></span></a></h1>
      ${rightEar}
    </div>
    <div class="morse" aria-hidden="true">${morseSvg()}</div>
    <div class="dateline">
      <span>Vol. ${vol(+ymd.slice(0, 4))} · No. ${issueNo}</span>
      <span>${longDate(ymd)}</span>
      ${isBack ? `<span class="ed">Back issue</span>` : `<span class="ed" data-amb="edition">${edition.name}</span>`}
      <span>benratkey.com</span>
    </div>
    ${backBar}
    ${isBack ? "" : `<div class="tagline"><div class="copy-slot">Optional: one line under the masthead</div></div>`}

    <section class="row row-lead">
      ${leadStory(lead, asOf, isBack, underLead)}
      <div class="rail">${rail.join("")}</div>
    </section>
    ${rowsHtml}
    ${leftovers}

    <footer class="sheet-foot">
      <a href="#/wire">The Wire</a>
      <a href="#/issues">Back issues</a>
      <a href="#/morgue">The morgue</a>
      <a href="#" data-placeholder="The RSS feed">RSS</a>
      <a href="#" data-placeholder="The benratkey.com home page">← benratkey.com</a>
      <span class="foot-end">${isBack ? `End of No. ${edNo}` : `End of the <span data-amb="edition-lc">${edition.name.toLowerCase()}</span>`}</span>
    </footer>
  </main>`;
}

function leadStory(p, asOf, isBack, extra = "") {
  const kick = p.series ? `${SERIES[p.series].name} · No. 0${p.no} · ${isBack ? "Lead" : "Latest"}` : isBack ? "Lead story" : "Latest";
  return `<article class="lead">
    <p class="kicker">${kick}</p>
    <h2 class="headline"><a href="${href(p)}">${p.title}</a></h2>
    <p class="byline"><time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)}</p>
    <div class="lead-body">
      <figure class="photo"><span class="photo-tag">photo</span></figure>
      <div class="lead-text">
        <div class="copy-slot standfirst">Standfirst: one or two lines on what this post covers</div>
        <div class="copy-slot">Opening paragraph (or leave it to the standfirst)</div>
        <p class="jump"><a href="${href(p)}">Continued on p. 2 →</a></p>
        ${lightSee(p, asOf)}
      </div>
    </div>
    ${extra}
  </article>`;
}

function story(p, span, asOf) {
  const pull = p.slug === "advice-to-my-past-self" ? `<div class="pull">“<span class="copy-slot inline">Pull quote from the post</span>”</div>` : "";
  if (span >= 2) {
    return `<article class="story s${span}">
      <h3 class="h-big"><a href="${href(p)}">${p.title}</a></h3>
      <p class="byline"><time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)}</p>
      <div class="story-2">
        <figure class="photo photo-sm"><span class="photo-tag">photo</span></figure>
        <div><div class="copy-slot">Excerpt: two or three lines</div>${lightSee(p, asOf)}${pull}</div>
      </div>
    </article>`;
  }
  const photo = p.words >= 1400 ? `<figure class="photo photo-sm"><span class="photo-tag">photo</span></figure>` : "";
  return `<article class="story">
    <h3 class="h-mid"><a href="${href(p)}">${p.title}</a></h3>
    <p class="byline"><time>${fmtDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)}</p>
    ${photo}
    <div class="copy-slot">Excerpt: one or two lines</div>
    ${lightSee(p, asOf)}
    ${pull}
  </article>`;
}

function railSeries(lead, others, isBack) {
  const s = SERIES[lead.series];
  const total = POSTS.filter((p) => p.series === lead.series).length;
  return `<aside class="column-box">
    <div class="col-head">${KEY}<div><p class="col-title">${s.name}</p><p class="col-sub">${s.sub} · ${total} ${lead.series === "roundup" ? "issues" : "interviews"}</p></div></div>
    ${others.map((p) => `<article class="col-item">
      <p class="col-no">No. 0${p.no}</p>
      <h3><a href="${href(p)}">${p.short || p.title}</a></h3>
      <p class="byline"><time>${fmtDate(p.date)}</time> · ${words(p.words)}</p>
      <div class="copy-slot">Excerpt: one line</div>
    </article>`).join("")}
    <p class="col-foot">No. 0${lead.no} ${isBack ? "leads this issue" : "leads today"} ←</p>
  </aside>`;
}

function seriesBlock(b, asOf) {
  const s = SERIES[b.series];
  const total = POSTS.filter((p) => p.series === b.series).length;
  const inEd = new Set(b.members.map((m) => m.slug));
  return `<section class="series s${b.span}">
    <p class="series-head">${KEY}<span>${s.name}</span><span class="series-n">${b.members.length} of ${total} · ${s.sub.toLowerCase()}</span></p>
    <div class="series-cols">
      ${b.members.map((p) => `<article class="story">
        <h3 class="h-mid"><a href="${href(p)}">${p.title}</a></h3>
        <p class="byline"><time>${fmtDate(p.date)}</time> · ${words(p.words)}</p>
        <div class="copy-slot">Excerpt: one or two lines</div>
        ${lightSee(p, asOf, inEd)}
      </article>`).join("")}
    </div>
  </section>`;
}

function bulletin(list, total, seen, isBack, wide = false) {
  const unseen = isBack ? 0 : TELEGRAMS.filter((t) => !seen[t.id]).length;
  return `<aside class="bulletin ${wide ? "wide" : ""}" aria-label="Bulletin: latest from the Wire">
    <div class="bul-head"><span class="bul-lamp ${unseen ? "on" : ""}"></span><b>Bulletin</b><span>From the Wire</span></div>
    <ol>${list.map((t) => { const tt = telTime(t); return `<li class="bul-item">
      <p class="bul-meta"><time>${tt.date} · ${tt.time}</time><span class="chg">${t.words} wds</span>${!isBack && !seen[t.id] ? `<span class="bul-new">New</span>` : ""}</p>
      <div class="copy-slot">Telegram: one thought, under 200 words</div>
    </li>`; }).join("")}</ol>
    <a class="bul-more" href="#/wire"><b>Read the Wire →</b><span>${total} telegrams${unseen ? ` · ${unseen} unseen` : ""}</span></a>
  </aside>`;
}

function insideBox(posts) {
  return `<aside class="teaser inside">
    <p class="teaser-h">In this edition <small>${posts.length} ${posts.length === 1 ? "story" : "stories"}</small></p>
    <ol>${posts.map((p, i) => `<li><a href="${href(p)}">${p.title}</a><span>${i === 0 ? "Lead" : fmtDate(p.date).replace(/ \d+,/, "")}</span></li>`).join("")}</ol>
  </aside>`;
}

function issuesTeaser(span, asOf) {
  const eds = POSTS.filter((p) => !asOf || p.date < asOf).slice(asOf ? 0 : 1, asOf ? 5 : 6);
  return `<aside class="teaser ${span > 1 ? "s" + span : ""}">
    <p class="teaser-h">Back issues <small>${POSTS.length} editions</small></p>
    ${eds.length ? `<div class="leaves">${eds.map((p) => { const d = parse(p.date); return `<a class="leaf" href="#/edition/${p.date}" title="No. ${p.edition}: ${p.title}"><b>${MON[d.m - 1]}</b><span>${d.d}</span><small>${d.y}</small></a>`; }).join("")}</div>` : `<div class="ed-empty">The first edition</div>`}
    <a class="teaser-more" href="#/issues">The calendar of editions →</a>
  </aside>`;
}

function morgueTeaser(span) {
  return `<aside class="teaser ${span > 1 ? "s" + span : ""}">
    <p class="teaser-h">The morgue <small>${POSTS.length} posts since 2021</small></p>
    <div class="drawer" aria-hidden="true">${"<i></i>".repeat(12)}</div>
    <a class="teaser-more" href="#/morgue">Every post, by date →</a>
  </aside>`;
}

// ---------- the post page ----------
export function postPage(slug, edition) {
  const p = BY_SLUG[slug];
  if (!p) return notFound();
  const i = POSTS.indexOf(p);
  const newer = POSTS[i - 1], older = POSTS[i + 1];
  const nPara = Math.max(4, Math.min(8, Math.round(p.words / 160)));
  const paras = [];
  for (let k = 0; k < nPara; k++) {
    const prompt = k === 0 ? "Opening paragraph" : k === nPara - 1 ? "Closing paragraph" : "Paragraph";
    paras.push(`<div class="copy-slot para ${k % 3 === 2 ? "short" : ""}">${prompt}</div>`);
    if (k === 1) paras.push(`<div class="pullq">“<div class="copy-slot">Pull quote: one line from the post</div></div>`);
    if (k === 3 && p.words >= 1400) paras.push(`<figure class="photo"><span class="photo-tag">photo</span></figure><div class="copy-slot caption">Caption</div>`);
  }
  const rel = (SEE_ALSO[slug] || []).map((s) => BY_SLUG[s]).sort((a, b) => (a.date < b.date ? 1 : -1));
  const s = p.series && SERIES[p.series];
  const members = p.series ? POSTS.filter((q) => q.series === p.series).slice().reverse() : [];

  return `<main class="sheet view-in">
    <div class="runhead">
      <a class="rh-name" href="#/">What Hath God Wrought</a>
      <span class="ed" data-amb="edition">${edition.name}</span>
      <span>Page 2</span>
    </div>
    <article>
      <header class="post-head">
        ${s ? `<p class="kicker">${s.name} · No. 0${p.no} of ${members.length}</p>` : ""}
        <h1 class="post-title">${p.title}</h1>
        <p class="byline"><time>${longDate(p.date)}</time> <span class="dot">·</span> ${words(p.words)} <span class="dot">·</span> about ${Math.max(1, Math.round(p.words / 230))} min</p>
      </header>
      <div class="post-grid">
        <div class="post-body">
          <div class="copy-slot standfirst">Standfirst: one or two lines that set up the post</div>
          <div class="cols">${paras.join("")}</div>
          <p class="endmark" aria-hidden="true">■ ■ ■</p>
        </div>
        <aside class="post-aside">
          <div class="xbox">
            <h3>See also</h3>
            <ul>${rel.map((q) => `<li>${xref(q)}<small>${fmtDate(q.date)} · ${words(q.words)}</small></li>`).join("")}</ul>
          </div>
          ${s ? `<div class="xbox"><h3>${s.name}</h3><div class="series-nav">${members.map((q) => (q === p ? `<span aria-current="page">${q.no}</span>` : `<a href="${href(q)}" title="${q.title}">${q.no}</a>`)).join("")}</div></div>` : ""}
          <div class="xbox">
            <h3>First printed</h3>
            <p>Edition No. ${p.edition}, ${fmtDate(p.date)}</p>
            <p style="margin-top:6px"><a class="xref" href="#/edition/${p.date}">That day’s front page</a></p>
          </div>
        </aside>
      </div>
      <nav class="prevnext" aria-label="Older and newer posts">
        ${older ? `<a href="${href(older)}"><small>‹ Older</small><b>${older.title}</b></a>` : `<span></span>`}
        ${newer ? `<a href="${href(newer)}"><small>Newer ›</small><b>${newer.title}</b></a>` : `<a href="#/"><small>Newer ›</small><b>Today’s front page</b></a>`}
      </nav>
    </article>
  </main>`;
}

// ---------- back issues: a calendar of editions ----------
export function issuesPage(ym) {
  const years = [];
  for (let y = 2021; y <= new Date().getFullYear(); y++) years.push(y);
  const latest = POSTS[0].date.slice(0, 7);
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) ym = latest;
  let [Y, M] = ym.split("-").map(Number);
  const inYear = (y) => POSTS.filter((p) => +p.date.slice(0, 4) === y);
  if (!inYear(Y).length) { const y = years.slice().reverse().find((y) => inYear(y).length && y <= Y) || 2021; Y = y; M = +inYear(y)[0].date.slice(5, 7); }
  const inMonth = (y, m) => POSTS.filter((p) => p.date.startsWith(`${y}-${String(m).padStart(2, "0")}`));
  const firstMonthOf = (y) => { const l = inYear(y); return l.length ? l[0].date.slice(0, 7) : null; };

  const yearTabs = years.map((y) => {
    const f = firstMonthOf(y);
    return f ? `<a href="#/issues/${f}" aria-current="${y === Y}">${y}</a>` : `<span title="No editions">${y}</span>`;
  }).join("");
  const monthChips = MON.map((m, i) => {
    const n = inMonth(Y, i + 1).length;
    return n ? `<a href="#/issues/${Y}-${String(i + 1).padStart(2, "0")}" aria-current="${i + 1 === M}">${m}<i>${n}</i></a>` : `<span>${m}</span>`;
  }).join("");

  // month grid
  const first = new Date(Y, M - 1, 1).getDay();
  const days = new Date(Y, M, 0).getDate();
  const eds = inMonth(Y, M);
  const byDay = Object.fromEntries(eds.map((p) => [+p.date.slice(8, 10), p]));
  const today = todayISO();
  let cells = ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="dow">${d}</span>`).join("");
  for (let i = 0; i < first; i++) cells += `<span class="pad"></span>`;
  for (let d = 1; d <= days; d++) {
    const iso = `${Y}-${String(M).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const p = byDay[d];
    if (p) cells += `<a class="ed-day" href="#/edition/${p.date}" aria-label="Edition No. ${p.edition}, ${fmtDate(p.date)}">${d}<small>No. ${p.edition}</small>${PAPER}</a>`;
    else if (iso === today) cells += `<a class="day today" href="#/" aria-label="Today’s edition">${d}</a>`;
    else cells += `<span class="day">${d}</span>`;
  }
  const tail = (7 - ((first + days) % 7)) % 7;
  for (let i = 0; i < tail; i++) cells += `<span class="pad"></span>`;

  // neighbouring months that have editions
  const allMonths = [...new Set(POSTS.map((p) => p.date.slice(0, 7)))].sort();
  const cur = `${Y}-${String(M).padStart(2, "0")}`;
  const idx = allMonths.indexOf(cur);
  const prevM = allMonths[idx - 1], nextM = allMonths[idx + 1];
  const mLabel = (s) => { const [y, m] = s.split("-").map(Number); return `${MON[m - 1]} ${y}`; };

  return `<main class="sheet view-in">
    <div class="runhead"><a class="rh-name" href="#/">What Hath God Wrought</a><span class="ed" data-amb="edition"></span><span>Back issues</span></div>
    <h1 class="page-title">Back issues</h1>
    <p class="page-sub">${POSTS.length} editions since 2021 · one for each day a post went to press · <a class="today-link" href="#/">Today’s edition →</a></p>
    <div class="years" role="tablist" aria-label="Year">${yearTabs}</div>
    <div class="months" aria-label="Month">${monthChips}</div>
    <div class="cal-wrap">
      <div>
        <h2 class="cal-title"><span>${MONTHS[M - 1]} ${Y}</span><span>
          ${prevM ? `<a href="#/issues/${prevM}">‹ ${mLabel(prevM)}</a>` : `<a class="dim">‹</a>`}
          ${nextM ? `<a href="#/issues/${nextM}">${mLabel(nextM)} ›</a>` : `<a class="dim">›</a>`}
        </span></h2>
        <div class="cal">${cells}</div>
      </div>
      <div class="ed-list">
        ${eds.length ? eds.slice().reverse().map((p) => {
          const n = POSTS.filter((q) => q.date <= p.date).length;
          return `<a class="ed-card" href="#/edition/${p.date}">
            <span class="ed-no"><span><small>No.</small>${p.edition}</span></span>
            <span class="ed-date">${longDate(p.date)}</span>
            <span class="bi-lead">${p.title}</span>
            <span class="ed-count">Lead story · ${n} ${n === 1 ? "story" : "stories"} on the page</span>
          </a>`;
        }).join("") : `<div class="ed-empty">No editions this month</div>`}
      </div>
    </div>
  </main>`;
}

// ---------- the morgue ----------
export function morguePage() {
  const years = [...new Set(POSTS.map((p) => p.date.slice(0, 4)))];
  return `<main class="sheet view-in">
    <div class="runhead"><a class="rh-name" href="#/">What Hath God Wrought</a><span class="ed" data-amb="edition"></span><span>The morgue</span></div>
    <h1 class="page-title">The morgue</h1>
    <p class="page-sub">Every post, by date · ${POSTS.length} filed</p>
    <div class="morgue-list">
      ${years.map((y) => `<section class="morgue-year"><h2>${y}</h2><ul>
        ${POSTS.filter((p) => p.date.startsWith(y)).map((p) => { const d = parse(p.date); return `<li><time>${MON[d.m - 1]} ${d.d}</time><a href="${href(p)}">${p.title}</a><span class="w">${words(p.words)}</span></li>`; }).join("")}
      </ul></section>`).join("")}
    </div>
  </main>`;
}

// ---------- the Wire (shell; wire.js prints the slips) ----------
export function wirePage() {
  return `<main class="wire view-in">
    <div class="wire-head">
      <p class="wire-title">The Wire</p>
      <p class="wire-sub">What Hath God Wrought · wire service · newest first</p>
      <div class="wire-status" aria-live="polite">
        <span class="lamp" id="lamp"></span>
        <span id="status">Line idle</span>
        <button type="button" class="receive-all" id="receiveAll" hidden>Receive all</button>
      </div>
    </div>
    <div class="slips" id="slips"></div>
    <p class="wire-end">End of transmission · <a href="#/">back to the front page</a></p>
    <button type="button" class="replay" id="replay" title="Forget which telegrams you have seen and print them all again">↺ replay arrival</button>
  </main>`;
}

export function notFound() {
  return `<main class="sheet view-in"><div class="runhead"><a class="rh-name" href="#/">What Hath God Wrought</a><span></span><span>Page not found</span></div>
    <h1 class="page-title">Stop the presses</h1><p class="page-sub">No such page · <a class="today-link" href="#/">Today’s edition →</a></p></main>`;
}
