// A tiny HTML template tag. Interpolated values are escaped unless they come
// from another html`` call or raw(). Arrays are joined; null, undefined and
// false render as nothing.

const RAW = Symbol('raw');

export function raw(s) {
  return { [RAW]: String(s) };
}

export function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function piece(v) {
  if (v == null || v === false) return '';
  if (Array.isArray(v)) return v.map(piece).join('');
  if (typeof v === 'object' && RAW in v) return v[RAW];
  return esc(v);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    out += piece(v) + strings[i + 1];
  });
  return raw(out);
}

export function render(h) {
  return piece(h);
}
