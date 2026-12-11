// The pop-up workbench (docs/build-plan.md, "Projects and pop-ups"): one concept's pop-up in the
// site's real folder page, at desktop and phone size, with an open-angle slider, play buttons and
// the paper/dev switch. Concepts are folders under sketches/popups/<project>/<nn-name>/ with a
// model.js and a notes.md; sketches/popups/concepts.json lists them (tools/popups.mjs writes it).
// Served with the gallery: http://masamune:8472/popups/workbench/?c=memex/01-...
import './shell.css';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const frames = { desk: $('f-desk'), phone: $('f-phone') };
const SIZE = { desk: [1280, 800], phone: [412, 915] };
let concepts = [], current = null, t = clampT(+(q.get('t') ?? 1)), raf = 0;

function clampT(x) { return Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 1; }
const wbs = () => Object.values(frames).map((f) => f.contentWindow?.wb).filter(Boolean);

function syncUrl() {
  const u = new URLSearchParams();
  if (current) u.set('c', current.id);
  if (t < 1) u.set('t', t.toFixed(3));
  if ($('dev').checked) u.set('dev', '1');
  history.replaceState(null, '', '?' + u.toString().replace(/%2F/g, '/'));
}

function setT(x, { sync = true } = {}) {
  t = clampT(x);
  $('open').value = String(t);
  $('open-out').value = t.toFixed(2);
  for (const wb of wbs()) wb.hold(t);
  readout();
  if (sync) syncUrl();
}
function readout() {
  const st = frames.desk.contentWindow?.wb?.state?.() || frames.phone.contentWindow?.wb?.state?.();
  if (!st) { $('readout').value = ''; return; }
  $('readout').value = st.error ? `⚠ ${st.error}` : `${st.pieces} pieces · cover ${Math.round((st.theta * 180) / Math.PI)}° · cards ${Math.round(st.u * 100)}% up`;
}

/** Play the site's own timings: open 1.75 s, close 1.1 s. */
function play(to) {
  cancelAnimationFrame(raf);
  const from = to === 1 && t >= 1 ? 0 : t, dur = to === 1 ? 1750 : 1100, t0 = performance.now();
  const span = Math.abs(to - from) || 1;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / (dur * span));
    setT(from + (to - from) * k, { sync: k >= 1 });
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

function load(c) {
  current = c;
  $('concept').value = c.id;
  $('notes-link').href = `../${c.id}/notes.md`;
  document.title = `${c.id} · Pop-up workbench`;
  const dev = $('dev').checked ? '1' : '0';
  for (const [k, f] of Object.entries(frames)) {
    f.onload = () => f.contentWindow.wb?.ready.then(() => { f.contentWindow.wb.hold(t); readout(); });
    f.src = `frame.html?model=${encodeURIComponent(`../${c.id}/model.js`)}&project=${encodeURIComponent(c.project)}&dev=${dev}&k=${k}`;
  }
  fetch(`../${c.id}/notes.md`).then((r) => (r.ok ? r.text() : '(no notes.md)')).then((txt) => { $('notes').textContent = txt; });
  syncUrl();
}

function fit() {
  const showDesk = $('show-desk').checked, showPhone = $('show-phone').checked;
  document.querySelector('.wb-frame.desk').hidden = !showDesk;
  document.querySelector('.wb-frame.phone').hidden = !showPhone;
  const W = $('frames').clientWidth - 40; // its padding
  // the phone at the desktop frame's height, both side by side (or each alone)
  const deskH = SIZE.desk[1], phoneK = deskH / SIZE.phone[1];
  const total = (showDesk ? SIZE.desk[0] : 0) + (showPhone ? SIZE.phone[0] * (showDesk ? phoneK : 1) : 0) + (showDesk && showPhone ? 24 : 0);
  const s = Math.min(1, W / total);
  const scale = W < 900 // too narrow for side by side: each frame stacked, at the full width
    ? { desk: Math.min(1, W / SIZE.desk[0]), phone: Math.min(1, W / SIZE.phone[0]) }
    : { desk: s, phone: showDesk ? s * phoneK : Math.min(1, s, (innerHeight - 160) / SIZE.phone[1]) };
  for (const k of ['desk', 'phone']) {
    const box = frames[k].parentElement;
    box.style.width = `${Math.round(SIZE[k][0] * scale[k])}px`;
    box.style.height = `${Math.round(SIZE[k][1] * scale[k])}px`;
    frames[k].style.transform = `scale(${scale[k]})`;
  }
}

$('open').addEventListener('input', (e) => { cancelAnimationFrame(raf); setT(+e.target.value); });
$('play-open').addEventListener('click', () => play(1));
$('play-close').addEventListener('click', () => play(0));
$('dev').addEventListener('change', (e) => { for (const wb of wbs()) wb.dev(e.target.checked); syncUrl(); });
$('show-desk').addEventListener('change', fit);
$('show-phone').addEventListener('change', fit);
$('concept').addEventListener('change', (e) => load(concepts.find((c) => c.id === e.target.value)));
addEventListener('resize', fit);
setInterval(readout, 500);

$('dev').checked = q.get('dev') === '1';
fit();
fetch('../concepts.json')
  .then((r) => r.json())
  .then((list) => {
    concepts = list;
    const byProject = Object.groupBy(list, (c) => c.project);
    $('concept').innerHTML = Object.entries(byProject).map(([p, cs]) => `<optgroup label="${p}">${cs.map((c) => `<option value="${c.id}">${c.id.split('/').slice(1).join('/')}${c.title ? ` · ${c.title}` : ''}</option>`).join('')}</optgroup>`).join('');
    const want = list.find((c) => c.id === q.get('c')) || list[0];
    if (want) load(want);
    setT(t, { sync: false });
  });
