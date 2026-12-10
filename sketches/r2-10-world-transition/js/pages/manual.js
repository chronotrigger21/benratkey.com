// Hard 17: the manual. r1-16's staple-bound instruction booklet, copied into pages/hard-17/
// (r1-16 itself is untouched) and shown in an iframe over the world.
//
// Why an iframe: r1-16's CSS is global and reuses class names the world uses too (.leaf, .chart,
// .sub, .hint, .toast, .ln), so isolating it was cheaper and safer than prefixing 500 lines.
// The booklet talks back with postMessage {type:'r2-06', action:'close'|'route', path}; the host
// sends {action:'reset'} to put it back on the cover before it opens again.
//
// The iframe is made on first open and kept (hidden) afterwards, so a second open is instant.
// It's created with its src before it joins the document, so it never adds a history entry.
import { fly, fade } from './index.js';

const SRC = new URL('../../pages/hard-17/index.html', import.meta.url).href;

export function create({ host, world }) {
  const el = document.createElement('div');
  el.className = 'mn';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Hard 17: instruction booklet');
  el.hidden = true;
  host.appendChild(el);
  let frame = null, loaded = null, busy = Promise.resolve(), lastOrigin = [innerWidth / 2, innerHeight / 2];

  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'r2-06' || !frame || e.source !== frame.contentWindow) return;
    if (e.data.action === 'close') world.up();
    // "← Projects" is the parent: leave the same way × does, so history stays in step
    else if (e.data.action === 'route' && e.data.path) (e.data.path === '/projects' ? world.up() : world.go(e.data.path));
  });

  function ensureFrame() {
    if (frame) return loaded;
    frame = document.createElement('iframe');
    frame.className = 'mn-frame';
    frame.title = 'Hard 17 instruction booklet';
    frame.src = SRC;
    loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
    el.appendChild(frame);
    return loaded;
  }

  async function open(p, { origin, instant }) {
    await busy;
    lastOrigin = origin || lastOrigin;
    el.hidden = false;
    el.classList.add('loading');
    await ensureFrame();
    frame.contentWindow.postMessage({ type: 'r2-06', action: 'reset' }, location.origin);
    el.classList.remove('loading');
    if (instant) { /* deep link: just be there */ }
    else if (world.reduced()) await fade(el, true, 260);
    else { fade(el, true, 260); await fly(el, origin, { dur: 640, rot: -5 }); }
    frame.focus(); // arrow keys page the booklet straight away
  }

  async function close({ instant }) {
    if (!instant) {
      if (world.reduced()) await fade(el, false, 200);
      else { fade(el, false, 460); await fly(el, lastOrigin, { reverse: true, dur: 460, rot: -5 }); }
    }
    el.hidden = true;
    el.getAnimations().forEach((a) => a.cancel());
  }

  return {
    covers: true,
    open: (p, o) => (busy = open(p, o)),
    close: (o) => (busy = busy.then(() => close(o))),
  };
}
