// Renders a copy slot from content/. Filled: Ben's words. Empty: a dashed box
// with the prompt in dev and on staging, nothing in production (an empty
// required slot has already stopped the production build).

import { html, raw } from '../../tools/prerender/html.mjs';

export function slot(ctx, id, { tag = 'p', className = '' } = {}) {
  const s = ctx.content.slots.get(id);
  if (!s) throw new Error(`No copy slot "${id}" in content/`);
  if (!/^[a-z][a-z0-9]*$/.test(tag)) throw new Error(`Bad tag "${tag}"`);
  if (s.value) return html`<${raw(tag)} class="${className}">${s.value}</${raw(tag)}>`;
  if (ctx.env === 'production') return '';
  return html`<div class="copy-slot ${className}" data-slot="${id}" data-required="${s.required}">${s.prompt}</div>`;
}

// A slot's text for attributes (meta description and the like): '' when empty.
export function slotText(ctx, id) {
  return ctx.content.slots.get(id)?.value ?? '';
}
