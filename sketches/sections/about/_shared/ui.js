// Small helpers the About concepts share.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A copy slot: Ben's words go here. The prompt shows in a dashed box. */
export const slot = (prompt, cls = '') => `<div class="copy-slot ${cls}">${esc(prompt)}</div>`;
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
