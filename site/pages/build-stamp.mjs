// The build stamp at the foot of staging pages: environment, commit and build
// time. Production pages don't carry it.

import { html } from '../../tools/prerender/html.mjs';

export function buildStamp(ctx) {
  if (ctx.env === 'production') return '';
  const { sha, builtAt } = ctx.build;
  return html`<p class="build-stamp">${ctx.env} · <span data-sha>${sha.slice(0, 7)}</span> · <time datetime="${builtAt}">${builtAt.slice(0, 16).replace('T', ' ')} UTC</time></p>`;
}
