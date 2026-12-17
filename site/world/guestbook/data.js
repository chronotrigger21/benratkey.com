// The Guestbook's talk with the API (api/guestbook.js), shared by the world and the plain page.

/** localStorage: this browser's pending entry ({ token, id, piece, choices, facing, name, ... }). */
export const MINE = 'gb-mine';

/** JSON from the API, with a timeout. Throws an Error with the API's own message. */
export async function api(path, { method = 'GET', body, timeout = 8000 } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeout),
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('The guestbook can’t be reached right now. Try again in a moment.');
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || 'That didn’t work. Try again in a moment.');
  return j;
}

/** An ISO time as the book prints it: "13 December 2026". */
export const dateOf = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/**
 * Sign: fetch a ticket when the signer opens (opened()), then send (submit()). The API wants a few
 * seconds between the two; if the visitor was quicker, wait out the rest rather than refuse them.
 */
export function signing({ demo = false } = {}) {
  let ticket = null, at = 0;
  return {
    opened() {
      if (demo) return;
      at = Date.now();
      ticket = api('/api/guestbook/ticket').then((r) => r.ticket).catch(() => null);
    },
    async submit(e) {
      if (demo) return { id: 0, token: null };
      const tk = await (ticket || api('/api/guestbook/ticket').then((r) => r.ticket));
      if (!tk) throw new Error('The guestbook can’t be reached right now. Try again in a moment.');
      const wait = 8200 - (Date.now() - (at || Date.now()));
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const r = await api('/api/guestbook', { method: 'POST', body: { ticket: tk, hp: e.hp || '', name: e.name, site: e.site, place: e.place, message: e.message, piece: e.piece, choices: e.choices, facing: e.facing, want: e.want || null } });
      localStorage.setItem(MINE, JSON.stringify({ token: r.token, id: r.id, want: e.want || null, piece: e.piece, choices: e.choices, facing: e.facing, name: e.name, site: e.site, place: e.place, message: e.message, date: e.date }));
      ticket = null;
      return r;
    },
  };
}
