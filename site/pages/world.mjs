// The world's pages: /, /projects/, /projects/<slug>/ (and its tabs), and the other islands.
//
// Each one carries two things:
//   - the world's shell (.world-shell): the canvas, the cards, the switch and the console from
//     sketches/r3-03-mainland-lobes/index.html. site/world/ fills it in and takes over.
//   - the plain page (#plain): the same place as readable, papercraft-styled HTML, for search
//     engines, link previews, and anyone without JavaScript or WebGL 2. site/boot.js decides which
//     one shows before first paint.

import { html } from '../../tools/prerender/html.mjs';
import { TABS, clientSlot, projectList } from '../../tools/prerender/world.mjs';
import { slot, slotText } from './slot.mjs';
import { buildStamp } from './build-stamp.mjs';
import { connectedTo } from './gazette.mjs';

const tabHref = (p, t) => `/projects/${p.slug}/${t.path ? `${t.path}/` : ''}`;

// ---------- the shell ----------

function shell(ctx) {
  const { site } = ctx.content;
  const n = Object.keys(ctx.content.world.islands).length;
  return html`<div class="world-shell">
<div id="stage" role="application" aria-label="A sea of papercraft islands. Use the chart to visit each one.">
  <canvas id="gl"></canvas>
  <div id="labels"></div>
</div>
<div class="vignette" aria-hidden="true"></div>
<div class="grain" aria-hidden="true"></div>
<div class="scan" aria-hidden="true"></div>

<header class="slip chrome">
  <p class="prompt dv-only" aria-hidden="true">~/benratkey.com <b>$</b> whoami</p>
  <p class="slip-name">${site.title}</p>
  ${slot(ctx, 'world.intro', { className: 'slip-intro' })}
  <p class="how"><span class="pv-only">Drag to drift · tap an island<span class="kb"><br><kbd>\`</kbd> or the switch: look under</span></span><span class="dv-only">Drag · tap a node<span class="kb"> · <kbd>\`</kbd> to surface · <kbd>~</kbd> console</span></span></p>
  <p class="almanac" title="Today's light and weather"></p>
</header>

<nav class="chart chrome" aria-label="Islands">
  <p class="chart-title"><span class="pv-only">Chart of the islands</span><span class="dv-only">index · ${n} nodes</span></p>
  <ul></ul>
</nav>

<button class="compass chrome" aria-label="Back to the whole chart" title="Back to the whole chart">
  <svg viewBox="-30 -30 60 60" aria-hidden="true">
    <circle r="26" class="c-sh" cx="1.5" cy="2.5"/>
    <circle r="26" class="c-card"/>
    <circle r="19" class="c-ring"/>
    <path class="c-n" d="M0 -22 L5 0 L0 -3 Z"/><path class="c-n2" d="M0 -22 L-5 0 L0 -3 Z"/>
    <path class="c-s" d="M0 22 L5 0 L0 3 Z"/><path class="c-s2" d="M0 22 L-5 0 L0 3 Z"/>
    <path class="c-e" d="M22 0 L0 4 L3 0 Z M-22 0 L0 -4 L-3 0 Z"/>
    <text y="-9.5" x="9" class="c-t">N</text>
  </svg>
</button>

<div class="plate" id="plate">
  <i class="screw s1"></i><i class="screw s2"></i><i class="screw s3"></i><i class="screw s4"></i>
  <span class="eng top">Surface</span>
  <button class="toggle" id="toggle" role="switch" aria-checked="false" aria-label="Dev mode: show the wireframe world underneath" title="Dev mode ( \` )">
    <span class="collar"><span class="nut"></span><span class="hole"></span></span>
    <span class="bat-shadow"></span>
    <span class="bat"><span class="cap"></span></span>
  </button>
  <span class="eng bot">Under</span>
  <span class="led-row"><i class="led"></i><span>Dev</span><button class="snd" id="snd" aria-label="Switch sound" aria-pressed="true" title="Switch sound"><i></i><i></i><i></i></button></span>
</div>

<button class="con-tab chrome" id="con-tab" type="button" aria-controls="con" aria-expanded="false" title="Console ( ~ )"><span class="ct-glyph" aria-hidden="true">&gt;_</span> console</button>

<aside id="panel" aria-hidden="true" aria-labelledby="panel-title" role="dialog">
  <div class="leaf head">
    <p class="kicker"></p>
    <h2 id="panel-title"></h2>
    <p class="sub"></p>
    <button class="close" aria-label="Back to the sea">×</button>
  </div>
  <div class="leaf body">
    <p class="hint"></p>
    <ul class="items"></ul>
    <div class="leaf foot">
      <div class="slot"></div>
      <div class="row">
        <a href="#" class="btn visit"></a>
        <button class="btn ghost back">← Back to the sea</button>
      </div>
      <p class="status" aria-live="polite"></p>
    </div>
  </div>
  <div class="term">
    <div class="t-bar">
      <span class="t-dots"><i></i><i></i><i></i></span>
      <span class="t-path"></span>
      <button class="close t-x" aria-label="Back to the map">esc</button>
    </div>
    <div class="t-body"></div>
  </div>
</aside>

<div id="pages"></div>

<section class="con" id="con" aria-label="Developer console" hidden>
  <div class="cx-bar">
    <span class="cx-title"><i class="cx-led"></i>console <span class="cx-host">benratkey.com · under</span></span>
    <span class="cx-keys"><kbd>tab</kbd> completes · <kbd>esc</kbd> closes</span>
    <button class="cx-x" type="button" aria-label="Close the console">×</button>
  </div>
  <div class="cx-log" role="log" aria-live="polite"></div>
  <div class="cx-chips" aria-label="Suggestions"></div>
  <form class="cx-line" autocomplete="off">
    <label class="cx-prompt" for="cx-in"><span class="cx-host2">~/benratkey.com</span><span class="cx-tilde">~</span><span class="cx-cwd"></span> <b>$</b></label>
    <div class="cx-field">
      <input id="cx-in" name="cmd" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" enterkeyhint="go" aria-label="Command">
      <div class="cx-mirror" aria-hidden="true"></div>
    </div>
    <button class="cx-run" type="submit">run</button>
  </form>
  <div class="cx-lip" aria-hidden="true"><span></span></div>
</section>
</div>`;
}

// ---------- the plain page ----------

function chart(ctx, here) {
  const { islands } = ctx.content.world;
  return html`<nav class="plain-chart" aria-label="Islands">
  <p class="plain-chart__title"><a href="/">Chart of the islands</a></p>
  <ul>${Object.entries(islands).map(
    ([id, c]) => html`<li><a href="${c.page ?? `/${id}/`}"${here === id ? html` aria-current="page"` : ''}>${c.title}</a></li>`,
  )}</ul>
</nav>`;
}

function plainPage(ctx, here, main) {
  const { site } = ctx.content;
  return html`<div id="plain" class="plain">
<header class="plain-head">
  <a class="plain-name" href="/">${site.title}</a>
  ${slot(ctx, 'world.intro', { className: 'plain-intro' })}
</header>
${chart(ctx, here)}
<main class="plain-main">
${main}
</main>
<footer class="plain-foot"><p>Plain view · the papercraft world needs JavaScript and WebGL 2</p>${buildStamp(ctx)}</footer>
</div>`;
}

function itemList(items) {
  if (!items?.length) return '';
  return html`<ul class="plain-items">${items.map(
    (it) => html`<li>${it.href ? html`<a href="${it.href}" rel="noopener">${it.name}</a>` : html`<span>${it.name}</span>`}${it.meta && html` <em>${it.meta}</em>`}</li>`,
  )}</ul>`;
}

function islandCard(ctx, id) {
  const c = ctx.content.world.islands[id];
  return html`<section class="plain-card">
  <p class="plain-kicker">${c.kicker}</p>
  <h1>${c.title}</h1>
  ${c.sub && html`<p class="plain-sub">${c.sub}</p>`}
  ${slot(ctx, `world.islands.${id}.blurb`)}
  ${id === 'projects' ? projectIndex(ctx) : id === 'guestbook' ? guestbookMount(ctx) : itemList(c.items)}
</section>`;
}

/** Where site/world/guestbook/plain.js opens the book and the signer (site/entries/world.js). */
function guestbookMount(ctx) {
  const copy = JSON.stringify(Object.fromEntries(['invite', 'tray', 'write', 'signed'].map((k) => [k, clientSlot(ctx.content, ctx.env, `guestbook.${k}`)])));
  return html`<div class="plain-guestbook" data-guestbook data-copy="${copy}">
  <noscript><p>The guestbook needs JavaScript to read and sign.</p></noscript>
</div>`;
}

function projectIndex(ctx) {
  const list = projectList(ctx.content).sort((a, b) => a.name.localeCompare(b.name));
  return html`<ul class="plain-projects">${list.map(
    (p) => html`<li><a href="/projects/${p.slug}/">${p.name}</a>${slot(ctx, `projects.${p.slug}.summary`, { className: 'plain-summary' })}</li>`,
  )}</ul>`;
}

// ---------- the pages ----------

export function overviewPage(ctx) {
  const { islands } = ctx.content.world;
  return {
    title: null,
    body: html`${shell(ctx)}
${plainPage(
  ctx,
  null,
  html`<section class="plain-card plain-card--wide">
  <h1 class="plain-visually-hidden">${ctx.content.site.title}</h1>
  <ul class="plain-islands">${Object.entries(islands).map(
    ([id, c]) => html`<li><a href="${c.page ?? `/${id}/`}">${c.title}</a> <em>${c.kicker}</em>${slot(ctx, `world.islands.${id}.blurb`, { className: 'plain-summary' })}</li>`,
  )}</ul>
</section>`,
)}`,
  };
}

export function islandPage(id) {
  return (ctx) => {
    const c = ctx.content.world.islands[id];
    return {
      title: c.title,
      body: html`${shell(ctx)}
${plainPage(ctx, id, islandCard(ctx, id))}`,
    };
  };
}

/** The Notes tab's "In the Gazette": posts and telegrams that name the project ("Connected to"). */
function connectedList(list) {
  if (!list.length) return '';
  return html`<section class="plain-connected" aria-label="In the Gazette">
  <h3>In the Gazette</h3>
  <ul>${list.map((c) => html`<li><a href="${c.href}">${c.title}</a> <em>${c.kind} · ${c.date}</em></li>`)}</ul>
</section>`;
}

export function projectPage(slug, tab) {
  return (ctx) => {
    const p = projectList(ctx.content).find((q) => q.slug === slug);
    const id = (k) => `projects.${slug}.${k}`;
    const link = p.url
      ? html`<p><a class="plain-open" href="${p.url}" rel="noopener">Open ${p.name} <small>${p.url.replace('https://', '')} ↗</small></a></p>`
      : p.private && html`<p class="plain-private">${p.private}</p>`;
    const sheets = {
      story: html`${slot(ctx, id('story'))}${slot(ctx, id('audience'))}${link}`,
      shots: html`${slot(ctx, id('shots'))}`,
      built: html`${p.stack && html`<ul class="plain-stack" aria-label="Stack">${p.stack.map((s) => html`<li>${s}</li>`)}</ul>`}${slot(ctx, id('built'))}`,
      notes: html`${slot(ctx, id('notes'))}${connectedList(connectedTo(ctx, slug))}`,
    };
    return {
      title: tab.path ? `${p.name}: ${tab.label}` : p.name,
      description: slotText(ctx, id('summary')) || undefined,
      body: html`${shell(ctx)}
${plainPage(
  ctx,
  'projects',
  html`<article class="plain-card plain-folder">
  <p class="plain-kicker"><a href="/projects/">Projects</a> · file</p>
  <h1>${p.name}</h1>
  ${slot(ctx, id('summary'), { className: 'plain-summary' })}
  <nav class="plain-tabs" aria-label="${p.name}">${TABS.map(
    (t) => html`<a href="${tabHref(p, t)}"${t.id === tab.id ? html` aria-current="page"` : ''}>${t.label}</a>`,
  )}</nav>
  <section class="plain-sheet" aria-label="${tab.label}">
    ${sheets[tab.id]}
  </section>
</article>`,
)}`,
    };
  };
}
