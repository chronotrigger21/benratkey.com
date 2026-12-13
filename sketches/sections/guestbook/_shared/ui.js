// Small helpers the concepts share.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A copy slot: Ben's words go here. The prompt shows in a dashed box. */
export const slot = (prompt, cls = '') => `<div class="copy-slot ${cls}">${esc(prompt)}</div>`;
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
