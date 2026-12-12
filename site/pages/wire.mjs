// /writing/wire/: a plain stand-in for the Wire, so telegrams sent from the admin app can be seen on
// staging before the Gazette exists. Step 5 replaces it with the Gazette's Wire page (r3-02).
// The slip's markup matches the admin app's preview (site/admin/app.js, `slip`).

import { linkParts, pad3, stampLabel } from '../../api/telegram-text.js';
import { html } from '../../tools/prerender/html.mjs';

/** A telegram's text: plain, with bare links made links (line breaks kept by CSS). */
function telegramText(text) {
  return linkParts(text).map((p) => (p.url ? html`<a href="${p.url}" rel="nofollow">${p.url}</a>` : p.text));
}

export function slipHtml(t, projects = {}) {
  const linked = t.projects.map((slug) => html`<a href="/projects/${slug}/">${projects[slug]?.name ?? slug}</a>`);
  return html`<article class="slip" id="t-${t.slug}">
  <div class="slip-top"><span class="slip-brand">Telegram</span><span class="slip-co">Ben Ratkey<br>Wire service</span></div>
  <dl class="slip-fields">
    <div><dt>No.</dt><dd>${pad3(t.no)}</dd></div>
    <div><dt>Charge</dt><dd>${t.charge} wds</dd></div>
    <div class="slip-filed"><dt>Filed</dt><dd><time datetime="${t.sent}">${stampLabel(t.sent)}</time></dd></div>
    ${t.from && html`<div class="slip-from"><dt>From</dt><dd>${t.from}</dd></div>`}
  </dl>
  <p class="slip-msg">${telegramText(t.text)}</p>
  ${Boolean(t.edited || linked.length) && html`<p class="slip-foot">${t.edited && html`<span>Corrected <time datetime="${t.edited}">${stampLabel(t.edited)}</time></span>`}${linked.length ? html`<span>Connected to ${linked.map((a, i) => html`${i ? ', ' : ''}${a}`)}</span>` : ''}</p>`}
</article>`;
}

export function wirePage(ctx) {
  const list = ctx.content.wire ?? [];
  return {
    title: 'The Wire',
    description: 'Short telegrams from Ben Ratkey.',
    body: html`<main class="plain wire-page">
  <header class="plain-head">
    <a class="plain-name" href="/">Ben Ratkey</a>
    <p class="plain-kicker"><a href="/writing/">Writing</a> · The Wire</p>
    ${ctx.env !== 'production' && html`<p class="wire-standin">A plain stand-in until the Gazette (build step 5).</p>`}
  </header>
  <p class="wire-count">${list.length ? `Short telegrams · newest first · ${list.length} on file` : 'Nothing on the wire yet.'}</p>
  <div class="slips">
${list.map((t) => slipHtml(t, ctx.content.projects))}
  </div>
</main>`,
  };
}
