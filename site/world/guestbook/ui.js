// Small helpers the Guestbook shares.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A copy slot from the build ({ v } Ben's words, { p } the prompt as a dashed box, null nothing:
 *  production), or a bare prompt string. */
export function slot(s, cls = '') {
  if (s == null) return '';
  if (typeof s === 'string') s = { p: s };
  if (s.v != null) return `<p class="slot-text ${cls}">${esc(s.v)}</p>`;
  return `<div class="copy-slot ${cls}">${esc(s.p)}</div>`;
}
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
