// The Gazette, "What Hath God Wrought" (r3-02, ported for build step 5): the front page and back
// issues, each post, the Morgue and the Wire, all prerendered from content/. A separate reading
// site with no WebGL; site/gazette/app.js only fits the masthead, runs the Wire's arrival and marks
// what's new.
//
// Every element carries microformats (h-feed, h-entry, h-card) so following from Mastodon or Bluesky
// (Bridgy Fed) can be switched on after launch.

import { linkParts, pad3, stampLabel } from '../../api/telegram-text.js';
import { buildItems, edition, morseSvg, packRows, postYears, volume } from '../../tools/prerender/gazette.mjs';
import { html, raw, render } from '../../tools/prerender/html.mjs';
import { slot, slotText } from './slot.mjs';
import { buildStamp } from './build-stamp.mjs';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayParts = (day) => day.split('-').map(Number);
export const fmtDate = (day) => { const [y, m, d] = dayParts(day); return `${MON[m - 1]} ${d}, ${y}`; };
export const longDate = (day) => {
  const [y, m, d] = dayParts(day);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};
const nWords = (n) => `${n.toLocaleString('en-US')} words`;
const mins = (n) => `${Math.max(1, Math.round(n / 230))} min`;
const pad2 = (n) => String(n).padStart(2, '0');

/** The posts a build shows: drafts on staging and in dev only. */
export const visiblePosts = (ctx) => (ctx.content.posts ?? []).filter((p) => ctx.env !== 'production' || !p.draft);

const series = (ctx, id) => ctx.content.gazette.series[id];
const seriesLabel = (ctx, p) => (p.series ? `${series(ctx, p.series).name} · No. ${pad2(p.no)}` : null);
// The masthead's rule fills its width; a title's rule is drawn at a fixed size (13 px tall: a dot
// is 3 px), so every rule's dots and dashes match, whatever the label's length.
const morse = (text, cls = 'morse') => html`<div class="${cls}" title="${text.toUpperCase()}, in Morse">${raw(morseSvg(text, cls === 'morse' ? {} : { height: cls.includes('morse-big') ? 17 : 13 }))}</div>`;
const draftTag = (p) => p.draft && html` <span class="draft-tag">Draft</span>`;

// ---------- the top bar and the footer ----------

const VIEWS = [
  { id: 'front', href: '/writing/', long: 'Front page', short: 'Front' },
  { id: 'wire', href: '/writing/wire/', long: 'Wire', short: 'Wire' },
  { id: 'morgue', href: '/writing/morgue/', long: 'Morgue', short: 'Morgue' },
];

/** The sticky bar: back to the world, and the Front page / Wire / Morgue pill. */
export function topbar(view) {
  return html`<header class="topbar">
  <a class="back" href="/" data-back-to-world>← benratkey.com</a>
  <span class="crumb">Writing</span>
  <nav class="pill" aria-label="What Hath God Wrought">
    ${VIEWS.map((v) => html`<a href="${v.href}"${v.id === view ? html` aria-current="page"` : ''}>${v.long === v.short ? v.long : html`<span class="long">${v.long}</span><span class="short">${v.short}</span>`}</a>`)}
    <span class="pill-knob" aria-hidden="true"></span>
  </nav>
</header>`;
}

function signup(ctx) {
  const user = ctx.content.gazette.signup?.buttondown?.trim();
  const action = user ? `https://buttondown.com/api/emails/embed-subscribe/${encodeURIComponent(user)}` : null;
  return html`<section class="signup" aria-label="Email">
  <div class="signup-text">
    ${slot(ctx, 'gazette.signup.heading', { tag: 'h2', className: 'signup-h' })}
    ${slot(ctx, 'gazette.signup.line', { className: 'signup-line' })}
  </div>
  <form class="signup-form" method="post"${action ? html` action="${action}"` : ''}>
    <label class="vh" for="signup-email">Email address</label>
    <input id="signup-email" type="email" name="email" required autocomplete="email" placeholder="you@example.com">
    <input type="hidden" name="embed" value="1">
    <button type="submit"${action ? '' : ' disabled'}>Subscribe</button>
  </form>
  ${!action && ctx.env !== 'production' && html`<p class="signup-todo">Staging: no Buttondown username in content/gazette.yaml yet, so the form can’t send.</p>`}
</section>`;
}

function yearStrip(ctx, current) {
  const posts = visiblePosts(ctx);
  const years = postYears(posts);
  if (!years.length) return '';
  const last = years.at(-1);
  const cells = [];
  for (let y = years[0]; y <= last; y++) {
    const n = posts.filter((p) => p.date.year === y).length;
    if (!n) {
      cells.push(html`<li class="none"><span><b>${y}</b><small>no issue</small></span></li>`);
      continue;
    }
    const href = y === last ? '/writing/' : `/writing/issue/${y}/`;
    cells.push(html`<li><a href="${href}"${y === current ? html` aria-current="page"` : ''}><b>${y}</b><small>${y === last ? 'today' : `${n} post${n > 1 ? 's' : ''}`}</small></a></li>`);
  }
  return html`<div class="issues"><p class="issues-k">Back issues</p><ol class="years">${cells}</ol></div>`;
}

function footer(ctx, current = 0) {
  return html`<footer class="sheet-foot">
  ${signup(ctx)}
  ${yearStrip(ctx, current)}
  <div class="foot-links">
    <a href="/writing/feed.xml">Feed</a>
    <a href="/writing/morgue/">The Morgue</a>
    <a href="/writing/wire/">The Wire</a>
    <a href="/" data-back-to-world>← benratkey.com</a>
    <span class="foot-end">End of edition</span>
  </div>
  ${buildStamp(ctx)}
</footer>`;
}

// ---------- the nameplate ----------

/**
 * The top of the front page: two ears, the masthead across the full width, the Morse rule, the
 * dateline and the tagline. The world's hand-off from the Writing island draws exactly this
 * (worldData passes it along), so the join doesn't show.
 */
export function nameplate(ctx, ed) {
  const wire = ctx.content.wire ?? [];
  const right = ed.back
    ? html`<a class="ear ear-btn" href="/writing/"><span class="ear-k">Back issue</span><span class="ear-v">The ${ed.year} edition</span><span class="ear-s">Today’s paper →</span></a>`
    : html`<a class="ear ear-btn" href="/writing/wire/"><span class="ear-k">Also on the</span><span class="ear-v">Wire <span class="spark" aria-hidden="true">⌁</span></span><span class="ear-s" data-wire-ear data-wire-all="${wire.map((t) => t.slug).join(' ')}">${wire.length} on file</span></a>`;
  return html`<div class="ears">
    <div class="ear ear-section"><span class="ear-k">Section</span><span class="ear-v">Writing</span><span class="ear-s">benratkey.com</span></div>
    <h1 class="masthead" aria-label="${ctx.content.gazette.title}"><a href="/writing/" class="mh-line"><span class="mh-a">What Hath</span> <span class="mh-b">God Wrought</span></a></h1>
    ${right}
  </div>
  ${morse('What hath God wrought')}
  <div class="dateline">
    <span>${ed.volume} · No. ${ed.no}</span>
    <span>${ed.date ? longDate(ed.date) : ''}</span>
    <span>${ed.back ? 'Back issue' : 'Price: free'}</span>
  </div>
  ${!ed.back && html`<div class="tagline">${slot(ctx, 'gazette.tagline', { className: 'tagline-text' })}</div>`}`;
}

/** The hand-off's copy of the front page's top, for the world (site/world/handoff.js). */
export function handoffHead(ctx) {
  const posts = visiblePosts(ctx);
  const years = postYears(posts);
  const ed = edition(posts, years.at(-1) ?? new Date().getFullYear(), ctx.content.wire ?? []);
  return { topbar: render(topbar('front')), nameplate: render(nameplate(ctx, ed)) };
}

function smallPlate(ctx, sub) {
  return html`<div class="plate-sm">
  <a href="/writing/" class="plate-name">${ctx.content.gazette.title}</a>
  ${morse('What hath God wrought')}
  <p class="plate-sub">${sub}</p>
</div>`;
}

// ---------- the front page's pieces ----------

const byline = (p) => html`<p class="byline"><time class="dt-published" datetime="${p.date.stamp}">${fmtDate(p.date.day)}</time> <span class="dot">·</span> ${nWords(p.words)} <span class="dot">·</span> ${mins(p.words)}</p>`;
const pullQuote = (p) => p.pull && html`<blockquote class="pull"><span class="pull-mark" aria-hidden="true">“</span><p>${p.pull}</p></blockquote>`;
const photo = (p, cls, sizes) => p.image && html`<figure class="photo ${cls}">${raw(p.image.tag({ sizes }))}</figure>`;
const entryLink = (p) => html`<a class="u-url p-name" href="${p.path}">${p.title}</a>`;

function leadHTML(ctx, p, latest) {
  const text = html`<div class="lead-text">
      <p class="standfirst p-summary">${p.leadExcerpt}</p>
      ${pullQuote(p)}
      <p class="jump"><a href="${p.path}">Continued on p. 2 →</a></p>
    </div>`;
  return html`<article class="lead h-entry">
  <p class="kicker">${p.form}${p.series && html` <span class="series-tag">${seriesLabel(ctx, p)}</span>`} <span class="latest">${latest ? 'Latest' : 'Lead story'}</span>${draftTag(p)}</p>
  <h2 class="headline">${entryLink(p)}</h2>
  ${morse(p.form, 'morse morse-rule')}
  ${byline(p)}
  <div class="lead-body${p.image ? '' : ' text-only'}">${photo(p, 'photo-lead halftone', '(max-width: 760px) 100vw, 560px')}${text}</div>
</article>`;
}

function storyHTML(p, span) {
  const showPhoto = span >= 4 && p.image;
  return html`<article class="story h-entry">
  <p class="kicker">${p.form}${draftTag(p)}</p>
  <h3 class="${span >= 5 ? 'h-big' : 'h-mid'}">${entryLink(p)}</h3>
  ${morse(p.form, 'morse morse-rule')}
  ${byline(p)}
  ${showPhoto && photo(p, 'photo-sm halftone', '(max-width: 760px) 100vw, 420px')}
  <p class="excerpt p-summary">${span >= 5 ? p.leadExcerpt : p.excerpt}</p>
  ${pullQuote(p)}
  <p class="more"><a href="${p.path}">Read the ${p.form.toLowerCase()} →</a></p>
</article>`;
}

const ICONS = {
  key: '<svg viewBox="0 0 40 24" class="ico" aria-hidden="true"><rect x="2" y="18" width="36" height="4" rx="1"/><rect x="8" y="10" width="24" height="3" rx="1.5"/><circle class="hot" cx="30" cy="8" r="4"/><rect x="11" y="13" width="3" height="5"/></svg>',
  mic: '<svg viewBox="0 0 40 24" class="ico" aria-hidden="true"><rect x="9" y="2" width="8" height="13" rx="4"/><rect x="23" y="2" width="8" height="13" rx="4"/><rect x="4" y="19" width="32" height="3" rx="1"/><circle class="hot" cx="20" cy="9" r="2.6"/><rect x="12" y="15" width="2" height="4"/><rect x="26" y="15" width="2" height="4"/></svg>',
};

function seriesHTML(ctx, it, span) {
  const s = series(ctx, it.id);
  const total = it.members.length + (it.lead ? 1 : 0);
  const two = span >= 6 && it.members.length > 1;
  const item = (p) => html`<article class="col-item h-entry">
      <p class="col-no">No. ${pad2(p.no)}${draftTag(p)}</p>
      <h3>${entryLink(p)}</h3>
      <p class="byline"><time class="dt-published" datetime="${p.date.stamp}">${fmtDate(p.date.day)}</time> · ${nWords(p.words)}</p>
      ${morse(p.form, 'morse morse-rule')}
      <p class="excerpt p-summary">${p.excerpt}</p>
    </article>`;
  return html`<section class="column-box" aria-label="${s.name}">
  <div class="col-head">${raw(ICONS[s.icon] ?? '')}<div><p class="col-title">${s.name}</p><p class="col-sub">${s.kind} · ${total} ${s.unit}${total > 1 ? 's' : ''}</p></div></div>
  ${it.lead && html`<p class="col-leading"><span>No. ${pad2(it.lead.no)}</span> leads the paper <span class="arrow" aria-hidden="true">←</span></p>`}
  <div class="col-items${two ? ' cols-2' : ''}">${it.members.map(item)}</div>
</section>`;
}

function insideHTML(ctx, ed) {
  const posts = visiblePosts(ctx);
  const backs = postYears(posts).filter((y) => y < ed.year);
  const wire = ctx.content.wire ?? [];
  const row = (href, name, val) => html`<li><a href="${href}"><span>${name}</span><i></i><b>${val}</b></a></li>`;
  return html`<nav class="inside" aria-label="Inside">
  <p class="inside-k">Inside</p>
  <ul>
    ${ed.back ? row('/writing/', 'Today’s paper', postYears(posts).at(-1)) : row('/writing/wire/', 'The Wire', wire.length)}
    ${row('/writing/morgue/', 'The Morgue', posts.length)}
    ${backs.length > 0 && row(`/writing/issue/${backs.at(-1)}/`, 'Back issues', backs.length > 1 ? `${backs[0]}–${String(backs.at(-1)).slice(2)}` : `${backs[0]}`)}
  </ul>
</nav>`;
}

/** A telegram's text as plain words (no links: on the front page the whole slip is the link). */
const plainLines = (text) => text.split('\n').map((l, i) => html`${i ? html`<br>` : ''}${l}`);

function pinnedHTML(ctx) {
  const wire = (ctx.content.wire ?? []).slice(0, 3);
  if (!wire.length) return '';
  const fix = [
    html`<span class="pin" aria-hidden="true"></span>`,
    html`<svg class="clip" viewBox="0 0 16 46" aria-hidden="true"><path d="M5 30V8a3.5 3.5 0 0 1 7 0v26a5.5 5.5 0 0 1-11 0V12"/></svg>`,
    html`<span class="pin" aria-hidden="true"></span>`,
  ];
  return html`<section class="wire-band" aria-label="Latest from the Wire">
  <div class="band-head"><span class="band-title">Latest from the Wire</span><a href="/writing/wire/">All ${(ctx.content.wire ?? []).length} on file →</a></div>
  <div class="pinned">${wire.map((t, i) => html`<a class="pin-slip pin-${i + 1}" href="/writing/wire/#t-${t.slug}" data-telegram="${t.slug}">
      ${fix[i]}
      <span class="ps-top"><span class="ps-brand">Telegram</span><span class="ps-when">No. ${pad3(t.no)} · ${stampLabel(t.sent)}</span></span>
      <span class="ps-text">${plainLines(t.text)}</span>
      <span class="ps-foot"><span>Charge ${t.charge} wds</span><span class="ps-new">New</span></span>
    </a>`)}</div>
</section>`;
}

const spanClass = (it) => `cell cell-${it.type} span-${it.span}${it.ph ? ` ${it.ph.split(' ').map((c) => `ph-${c}`).join(' ')}` : ''}`;

function frontBody(ctx, ed) {
  const rows = packRows(buildItems(ed.posts));
  const latest = visiblePosts(ctx)[0];
  return rows.map((row, ri) => {
    const cells = row.map((it) => {
      let inner;
      if (it.type === 'lead') inner = leadHTML(ctx, it.post, it.post === latest);
      else if (it.type === 'series') inner = html`${seriesHTML(ctx, it, it.span)}${ri === 0 ? insideHTML(ctx, ed) : ''}`;
      else inner = storyHTML(it.post, it.span);
      return html`<div class="${spanClass(it)}">${inner}</div>`;
    });
    const rule = ri === 0 ? '' : html`<div class="${ri === 1 ? 'rule-double' : 'rule-single'}"></div>`;
    // Today's pinned slips sit in the lead row: below it on desktop, straight after the lead on a phone.
    return html`${rule}<div class="row${ri === 0 ? ' row-lead' : ''}">${cells}${ri === 0 && !ed.back ? pinnedHTML(ctx) : ''}</div>`;
  });
}

// ---------- the pages ----------

function frontLike(ctx, year) {
  const posts = visiblePosts(ctx);
  const ed = edition(posts, year, ctx.content.wire ?? []);
  return html`${topbar(ed.back ? 'issue' : 'front')}
${ed.back && html`<div class="back-banner"><span>Back issue<span class="bb-long"> · the front page as it stood on</span><span class="bb-short"> ·</span> ${fmtDate(ed.date)}</span><a href="/writing/">Today’s paper →</a></div>`}
<main class="sheet front h-feed${ed.back ? ' is-back' : ''}" id="main">
  <p class="vh p-name">${ctx.content.gazette.title}${ed.back ? ` · the ${year} edition` : ''}</p>
  <a class="vh p-author h-card" href="/">Ben Ratkey</a>
  ${nameplate(ctx, ed)}
  ${frontBody(ctx, ed)}
  ${footer(ctx, year)}
</main>`;
}

export function frontPage(ctx) {
  const years = postYears(visiblePosts(ctx));
  return {
    title: ctx.content.gazette.title,
    docTitle: `${ctx.content.gazette.title} · ${ctx.content.site.title}`,
    description: slotText(ctx, 'gazette.description') || undefined,
    bodyClass: 'gz gz-front',
    body: frontLike(ctx, years.at(-1) ?? new Date().getFullYear()),
  };
}

export function issuePage(year) {
  return (ctx) => ({
    title: `The ${year} edition`,
    docTitle: `The ${year} edition · ${ctx.content.gazette.title}`,
    description: slotText(ctx, 'gazette.description') || undefined,
    bodyClass: 'gz gz-issue',
    body: frontLike(ctx, year),
  });
}

export function postPage(slug) {
  return (ctx) => {
    const posts = visiblePosts(ctx);
    const i = posts.findIndex((p) => p.slug === slug);
    const p = posts[i];
    const newer = posts[i - 1];
    const older = posts[i + 1];
    const years = postYears(posts);
    const s = p.series ? series(ctx, p.series) : null;
    const connected = p.projects.map((id) => html`<a href="/projects/${id}/">${ctx.content.projects[id].name}</a>`);
    const nav = (q, dir) => (q
      ? html`<a class="pn ${dir}" href="${q.path}"><small>${dir === 'older' ? '← Older' : 'Newer →'}</small><b>${q.title}</b><span>${fmtDate(q.date.day)} · ${q.form}</span></a>`
      : html`<span class="pn ${dir} empty"><small>${dir === 'older' ? '← Older' : 'Newer →'}</small><b>${dir === 'older' ? 'The first post' : 'The newest post'}</b></span>`);
    const url = new URL(p.path, ctx.content.site.url).href;
    return {
      title: p.title,
      docTitle: `${p.title} · ${ctx.content.gazette.title}`,
      description: p.excerpt,
      ogType: 'article',
      ogImage: p.image ? new URL(p.image.variants.find((v) => v.width >= 1200)?.file ?? p.image.variants.at(-1).file, ctx.content.site.url).href : null,
      bodyClass: 'gz gz-post',
      body: html`${topbar('post')}
<main class="sheet post" id="main">
  ${smallPlate(ctx, `${volume(p.date.year, years[0])} · ${longDate(p.date.day)}`)}
  <article class="article h-entry">
    <header class="art-head">
      <p class="kicker"><span class="p-category">${p.form}</span>${s && html` <span class="series-tag">${seriesLabel(ctx, p)}</span>`}${draftTag(p)}</p>
      <h1 class="art-title p-name">${p.title}</h1>
      ${morse(p.form, 'morse morse-rule morse-big')}
      <p class="byline"><a class="u-url" href="${url}"><time class="dt-published" datetime="${p.date.stamp}">${fmtDate(p.date.day)}</time></a> <span class="dot">·</span> ${nWords(p.words)} <span class="dot">·</span> ${mins(p.words)} read</p>
      ${p.standfirst && html`<p class="standfirst p-summary">${p.standfirst}</p>`}
    </header>
    <div class="art-grid">
      <aside class="rail">
        <dl>
          <dt>Form</dt><dd>${p.form}</dd>
          <dt>Filed</dt><dd>${fmtDate(p.date.day)}</dd>
          <dt>Length</dt><dd>${nWords(p.words)}</dd>
          ${s && html`<dt>Series</dt><dd>${s.name}</dd>`}
          <dt>By</dt><dd><a class="p-author h-card" href="/">Ben Ratkey</a></dd>
          ${connected.length > 0 && html`<dt>Connected to</dt><dd>${connected.map((a, k) => html`${k ? ', ' : ''}${a}`)}</dd>`}
        </dl>
        <a class="rail-back" href="/writing/">← Front page</a>
      </aside>
      <div class="art-body">
        ${p.image && html`<figure class="fig fig-lead">${raw(p.image.tag({ eager: true }))}${p.image.caption && html`<figcaption>${raw(p.image.caption)}</figcaption>`}</figure>`}
        <div class="e-content prose">${raw(p.html)}</div>
        <p class="endmark" aria-hidden="true">■</p>
      </div>
    </div>
  </article>
  <nav class="prevnext" aria-label="More posts">${nav(older, 'older')}${nav(newer, 'newer')}</nav>
  ${footer(ctx, 0)}
</main>`,
    };
  };
}
export function morguePage(ctx) {
  const posts = visiblePosts(ctx);
  const byYear = new Map();
  for (const p of posts) byYear.set(p.date.year, [...(byYear.get(p.date.year) ?? []), p]);
  const last = postYears(posts).at(-1);
  return {
    title: 'The Morgue',
    docTitle: `The Morgue · ${ctx.content.gazette.title}`,
    description: slotText(ctx, 'gazette.description') || undefined,
    bodyClass: 'gz gz-morgue',
    body: html`${topbar('morgue')}
<main class="sheet morgue h-feed" id="main">
  ${smallPlate(ctx, 'The Morgue · every post, by date')}
  <h1 class="morgue-title p-name">The Morgue</h1>
  <p class="morgue-sub">${posts.length} posts since ${posts.length ? fmtDate(posts.at(-1).date.day) : '—'} · newest first</p>
  ${[...byYear].map(([y, list]) => html`<section class="m-year">
    <h2><span>${y}</span>${y === last ? html`<a href="/writing/">Front page →</a>` : html`<a href="/writing/issue/${y}/">${y} edition →</a>`}</h2>
    <ol>${list.map((p) => html`<li class="h-entry"><a class="u-url" href="${p.path}">
      <time class="dt-published" datetime="${p.date.stamp}">${fmtDate(p.date.day).replace(/, \d{4}$/, '')}</time>
      <span class="m-title p-name">${p.title}${draftTag(p)}</span>
      <span class="m-label">${p.form}</span>
      <span class="m-words">${p.words.toLocaleString('en-US')}</span></a></li>`)}</ol>
  </section>`)}
  ${footer(ctx, 0)}
</main>`,
  };
}

// ---------- the Wire ----------

/** A telegram's text: paragraphs of tape, bare links made links, line breaks kept. */
function tape(text) {
  const paras = text.split(/\n\n+/);
  return paras.map((para, pi) => {
    const lines = para.split('\n').map((line, li) => html`${li ? html`<br>` : ''}${linkParts(line).map((part) => (part.url ? html`<a href="${part.url}" rel="nofollow">${part.url}</a>` : part.text))}`);
    return html`<p class="tape"><span class="tape-text">${lines}</span>${pi === paras.length - 1 ? html`<span class="stop" aria-hidden="true">STOP</span>` : ''}</p>`;
  });
}

export function telegramHTML(ctx, t) {
  const projects = ctx.content.projects ?? {};
  const linked = t.projects.map((slug) => html`<a href="/projects/${slug}/">${projects[slug]?.name ?? slug}</a>`);
  return html`<article class="slip h-entry" id="t-${t.slug}" data-telegram="${t.slug}">
  <div class="slip-top"><span class="slip-brand">Telegram</span><span class="slip-co">${ctx.content.gazette.title}<br>Wire service</span></div>
  <dl class="fields">
    <div><dt>No.</dt><dd><a class="u-url" href="/writing/wire/#t-${t.slug}">${pad3(t.no)}</a></dd></div>
    <div><dt>Charge</dt><dd>${t.charge} wds</dd></div>
    <div><dt>Filed</dt><dd><time class="dt-published" datetime="${t.sent}">${stampLabel(t.sent)}</time></dd></div>
    <div><dt>From</dt><dd>${t.from || html`<span class="p-author h-card">B. Ratkey</span>`}</dd></div>
  </dl>
  <div class="msg e-content">${tape(t.text)}</div>
  ${Boolean(t.edited || linked.length) && html`<p class="slip-foot">${t.edited && html`<span>Corrected <time class="dt-updated" datetime="${t.edited}">${stampLabel(t.edited)}</time></span>`}${linked.length ? html`<span>Connected to ${linked.map((a, i) => html`${i ? ', ' : ''}${a}`)}</span>` : ''}</p>`}
  <div class="stamp" aria-hidden="true"><span class="stamp-filed">On file</span><span class="stamp-new">Received</span></div>
</article>`;
}

export function wirePage(ctx) {
  const list = ctx.content.wire ?? [];
  return {
    title: 'The Wire',
    docTitle: `The Wire · ${ctx.content.gazette.title}`,
    description: slotText(ctx, 'gazette.wire.description') || undefined,
    bodyClass: 'gz gz-wire',
    body: html`${topbar('wire')}
<main class="wire h-feed" id="main">
  <div class="wire-head">
    <a class="wire-title" href="/writing/">${ctx.content.gazette.title}</a>
    <h1 class="wire-name p-name">The Wire</h1>
    <p class="wire-sub">Telegrams · newest first · ${list.length} on file</p>
    ${slot(ctx, 'gazette.wire.description', { className: 'wire-desc' })}
    <div class="wire-status" hidden>
      <span class="lamp"></span>
      <span class="wire-status-text" aria-live="polite">Line idle</span>
      <button type="button" class="receive-all" disabled>Receive all</button>
    </div>
  </div>
  <div class="slips">
${list.map((t) => telegramHTML(ctx, t))}
  </div>
  ${!list.length && html`<p class="wire-empty">Nothing on the wire yet.</p>`}
  <p class="wire-end">END OF TRANSMISSION · <a href="/writing/">the front page</a> · <a href="/writing/wire/feed.xml">feed</a></p>
  ${buildStamp(ctx)}
</main>`,
  };
}

// ---------- "Connected to": what the Gazette filed about a project ----------
// A post or telegram can name projects (`projects: [mosswick]`); the project's Notes tab lists them,
// newest first, in the plain page (site/pages/world.mjs) and the world's folders (worldData). Nothing
// is linked by force: a project nobody names lists nothing.
const SNIPPET = 8;
export function connectedTo(ctx, slug) {
  const posts = visiblePosts(ctx)
    .filter((p) => p.projects.includes(slug))
    .map((p) => ({ kind: p.form, title: p.title, href: p.path, day: p.date.day, ms: p.date.ms }));
  const telegrams = (ctx.content.wire ?? [])
    .filter((t) => t.projects.includes(slug))
    .map((t) => {
      const w = t.text.split(/\s+/).filter(Boolean);
      const words = w.slice(0, SNIPPET).join(' ') + (w.length > SNIPPET ? ' …' : '');
      return { kind: 'Telegram', title: `No. ${pad3(t.no)}: ${words}`, href: `/writing/wire/#t-${t.slug}`, day: t.sent.slice(0, 10), ms: Date.parse(t.sent) };
    });
  return [...posts, ...telegrams].sort((a, b) => b.ms - a.ms).map(({ ms, day, ...c }) => ({ ...c, date: fmtDate(day) }));
}
