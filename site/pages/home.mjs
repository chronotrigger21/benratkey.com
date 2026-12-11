// "/" for now: a holding page that proves the pipeline (step 1 of
// docs/build-plan.md). Step 2 replaces it with the world.

import { html } from '../../tools/prerender/html.mjs';
import { slot } from './slot.mjs';

export function homePage(ctx) {
  const { site } = ctx.content;
  return {
    title: null,
    body: html`<main class="holding">
  <div class="holding__card">
    <p class="holding__kicker">benratkey.com · under construction</p>
    <h1 class="holding__name">${site.title}</h1>
    ${slot(ctx, 'site.description', { className: 'holding__line' })}
  </div>
  ${buildStamp(ctx)}
</main>`,
  };
}

export function buildStamp(ctx) {
  if (ctx.env === 'production') return '';
  const { sha, builtAt } = ctx.build;
  return html`<p class="build-stamp">${ctx.env} · <span data-sha>${sha.slice(0, 7)}</span> · <time datetime="${builtAt}">${builtAt.slice(0, 16).replace('T', ' ')} UTC</time></p>`;
}
