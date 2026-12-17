// The Guestbook on the plain page (/guestbook/ without WebGL, or ?nogl): the same book and the same
// signer, laid flat in the page. There is no island to stand on, so the signer skips "place": the
// island picks the spot, as it does for everyone (Ben, 2026-12-16). Each entry's printed map still
// shows where its knick-knack stands.
//
//   mountPlain(el)   el carries the copy (data-copy, the build's slots: invite, tray, write, signed)
import { prepare, data, spotFor } from './index.js';
import { createLedger } from './ledger.js';
import { createSigner } from './signer.js';
import { signing } from './data.js';
import './gb.css';
import './lobby-room.css'; // the thick book's cloth and gilt (c10-book)
import './plain.css';

export async function mountPlain(el) {
  let copy = {};
  try { copy = JSON.parse(el.dataset.copy || '{}'); } catch { copy = {}; }
  el.replaceChildren(Object.assign(document.createElement('p'), { className: 'gb-plain-note', textContent: 'Opening the book…' }));
  await prepare({ hooks: false, copy });
  const S = data();
  const { entries } = S;
  const info = S.layout.info(S.state);
  const placed = new Map(S.placed.map((p) => [p.entry.no, p]));
  const dots = S.placed.map((p) => p.at);
  const sign = signing();

  const ghostOf = (m) => {
    const s = spotFor(m.piece, m.id || 1e9, m.want);
    return { ...m, no: entries.length + 1, kind: s?.kind || 'land', at: s?.at || null };
  };
  let pending = S.mine ? ghostOf(S.mine) : null;

  const book = createLedger({
    entries, layout: 'flow', tabs: true, title: 'Visitors', cls: 'c10-book gb-plain-book', invite: copy.invite,
    whereOf: (no) => placed.get(no)?.kind || (pending && no === pending.no ? pending.kind : 'land'),
    spotOf: (no) => {
      const p = placed.get(no);
      if (p) return { at: p.at, kind: p.kind };
      return pending && no === pending.no && pending.at ? { at: pending.at, kind: pending.kind } : null;
    },
    map: () => ({ polys: info.polys, innFoot: info.innFoot, dots }),
    onSign: () => openSigner(),
  });
  if (S.offline) book.el.classList.add('gl-offline');
  if (pending) book.setPending(pending);

  const status = Object.assign(document.createElement('p'), { className: 'gb-plain-note' });
  status.setAttribute('role', 'status');
  if (S.yours != null) status.textContent = 'Your knick-knack is on the island.';
  el.replaceChildren(status, book.el);
  book.open({ no: S.yours ?? undefined });

  let signer = null;
  function openSigner() {
    if (signer) return;
    book.unslip?.();
    sign.opened();
    signer = createSigner({
      no: entries.length + 1,
      prompts: copy,
      place: false,
      onCancel: close,
      onDone: async (e) => {
        const s = spotFor(e.piece); // the island picks the spot; it's kept for them at approval if still free
        await sign.submit({ ...e, want: s ? { kind: s.kind, at: s.at } : null }); // throws with a message the signer shows
        pending = ghostOf(JSON.parse(localStorage.getItem('gb-mine') || '{}'));
        book.setPending(pending);
        close();
        book.open({ no: pending.no });
        book.showEntry?.(pending.no);
        status.textContent = copy.signed?.v || '';
      },
    });
    signer.el.classList.add('gb-plain-signer');
    document.body.append(signer.el);
    document.body.classList.add('gb-plain-signing');
  }
  function close() {
    signer?.el.remove();
    signer = null;
    document.body.classList.remove('gb-plain-signing');
    book.el.querySelector('.gl-sign')?.focus();
  }
}
