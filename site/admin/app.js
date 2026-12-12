// The admin app (/admin/), phone first. One login; three tabs:
//   Copy       every copy slot, page by page, empty ones first: a text box, a preview of how it
//              will read, and Save, which commits that one value (docs/build-plan.md).
//   Telegram   later in step 4.
//   Guestbook  with the Guestbook (step 6).
// Talks only to /api/admin/*. Builds every element with the DOM (no innerHTML), so nothing typed
// here is ever parsed as HTML.

const root = document.getElementById('admin');
const main = document.getElementById('adm-main');
const head = root.querySelector('.adm-head');

/** h('p.cls', {attrs}, ...children) */
function h(tag, attrs = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name);
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api/admin/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  let data = {};
  try { data = await res.json(); } catch { /* not JSON: an nginx error page */ }
  if (!res.ok) {
    const err = new Error(data.error || (res.status === 502 || res.status === 504 ? 'The API isn’t answering.' : `Error ${res.status}.`));
    err.status = res.status;
    err.login = data.login === true; // the API's "log in first" (a 403, never a 401: see api/app.js)
    throw err;
  }
  return data;
}

// ---------- the login ----------

function showLogin(message = '') {
  head.querySelector('.adm-who')?.remove();
  const error = h('p.adm-error', { role: 'alert', text: message });
  const input = h('input', { type: 'password', name: 'password', id: 'adm-pw', autocomplete: 'current-password', required: true, minlength: 8 });
  const button = h('button.adm-btn', { type: 'submit', text: 'Log in' });
  const form = h('form.adm-login', {
    onsubmit: async (e) => {
      e.preventDefault();
      button.disabled = true;
      error.textContent = '';
      try {
        await api('login', { method: 'POST', body: { password: input.value } });
        input.value = '';
        start();
      } catch (err) {
        error.textContent = err.message;
        button.disabled = false;
        input.select();
      }
    },
  },
  h('label', { for: 'adm-pw', text: 'Password' }), input, button, error);
  main.replaceChildren(h('section.adm-card', {}, h('h1', { text: 'Log in' }), form));
  input.focus();
}

// ---------- the tabs ----------

const TABS = [
  { id: 'copy', label: 'Copy' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'guestbook', label: 'Guestbook' },
];
let me = null;
let dirty = 0; // slots with unsaved edits

async function start() {
  try {
    me = await api('me');
  } catch (err) {
    if (err.login) return showLogin();
    main.replaceChildren(h('p.adm-error', { text: err.message }));
    return;
  }
  head.querySelector('.adm-who')?.remove();
  head.append(h('div.adm-who', {},
    h('span.adm-env', { 'data-env': me.env, text: me.env }),
    h('button.adm-link', {
      type: 'button', text: 'Log out',
      onclick: async () => {
        if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return;
        await api('logout', { method: 'POST' }).catch(() => {});
        dirty = 0;
        showLogin();
      },
    })));
  const panel = h('div.adm-panel');
  const nav = h('nav.adm-tabs', { 'aria-label': 'Admin sections' }, TABS.map((t) => h('button.adm-tab', {
    type: 'button', 'data-tab': t.id, text: t.label, onclick: () => show(t.id),
  })));
  main.replaceChildren(nav, panel);
  const show = (id) => {
    for (const b of nav.children) b.setAttribute('aria-current', b.dataset.tab === id ? 'page' : 'false');
    history.replaceState(null, '', `#${id}`);
    if (id === 'copy') copyTab(panel);
    else panel.replaceChildren(h('section.adm-card', {}, h('p.adm-note', { text: id === 'telegram' ? 'The Telegram tab comes later in step 4.' : 'The Guestbook tab comes with the Guestbook (step 6).' })));
  };
  show(TABS.some((t) => `#${t.id}` === location.hash) ? location.hash.slice(1) : 'copy');
}

// ---------- the Copy tab ----------

async function copyTab(panel) {
  panel.replaceChildren(h('p.adm-note', { text: 'Loading the copy…' }));
  let data;
  try {
    data = await api('copy');
  } catch (err) {
    if (err.login) return showLogin('Your session ended. Log in again.');
    panel.replaceChildren(h('p.adm-error', { text: err.message }));
    return;
  }
  dirty = 0;
  const all = data.files.flatMap((f) => f.slots);
  const empty = all.filter((s) => !s.value);
  const onlyEmpty = h('input', { type: 'checkbox', id: 'adm-only-empty' });
  const list = h('div.adm-files');
  const summary = h('p.adm-summary', {},
    `${all.length} slots · ${empty.length} empty (${empty.filter((s) => s.required).length} required)`);
  onlyEmpty.addEventListener('change', () => list.classList.toggle('only-empty', onlyEmpty.checked));
  panel.replaceChildren(
    h('div.adm-bar', {}, summary, h('label.adm-check', {}, onlyEmpty, ' Empty only')),
    h('p.adm-hint', { text: me.source.startsWith('github:')
      ? `Saving commits one file to ${me.source.slice(7)}.${me.env === 'staging' ? ' Staging shows it in about 3 minutes.' : ''}`
      : 'Saving writes the file in content/ on this machine (dev).' }),
    list,
  );
  // site-wide copy first, then the world's, then the projects (A–Z)
  const rank = (f) => (f.file === 'content/site.yaml' ? 0 : f.file === 'content/world.yaml' ? 1 : 2);
  for (const file of [...data.files].sort((a, b) => rank(a) - rank(b) || a.file.localeCompare(b.file))) list.append(fileCard(file, () => copyTab(panel)));
}

function fileCard(file, reload) {
  const slots = [...file.slots].sort((a, b) => Boolean(a.value) - Boolean(b.value));
  const card = h('section.adm-file', {}, h('h2', {}, file.title, h('span.adm-path', { text: file.file.replace(/^content\//, '') })));
  if (slots.every((s) => s.value)) card.classList.add('full');
  for (const s of slots) card.append(slotRow(file, s, reload));
  return card;
}

function slotRow(file, slot, reload) {
  let saved = slot.value;
  let wasDirty = false;
  const oneLine = /^one (line|sentence)/i.test(slot.prompt);
  const box = h('textarea', { id: `s-${slot.id}`, rows: oneLine ? 2 : 5, maxlength: me.maxValue, spellcheck: 'true' });
  box.value = slot.value;
  const count = h('span.adm-count');
  const preview = h('div.adm-preview', { 'aria-label': 'Preview' });
  const status = h('p.adm-status', { role: 'status' });
  const save = h('button.adm-btn', { type: 'button', text: 'Save', disabled: true });
  const row = h('div.adm-slot', { 'data-empty': slot.value ? 'false' : 'true' },
    h('div.adm-slot-head', {},
      h('label', { for: box.id, text: slot.prompt }),
      h('span.adm-chip', { 'data-required': String(slot.required), text: slot.required ? 'required' : 'optional' })),
    h('p.adm-id', { text: slot.id }),
    box,
    h('div.adm-slot-foot', {}, count, save),
    h('p.adm-label', { text: 'How it will read' }),
    preview,
    status);

  const refresh = () => {
    const v = box.value.replace(/\s+$/, '');
    const isDirty = v !== saved;
    if (isDirty !== wasDirty) { dirty += isDirty ? 1 : -1; wasDirty = isDirty; }
    save.disabled = !isDirty;
    count.textContent = `${v.length} characters`;
    // as the site renders a slot: the words as plain text (line breaks kept), or the dashed prompt
    preview.replaceChildren(v ? h('p.slot-text', { text: v }) : h('div.copy-slot', { text: slot.prompt }));
  };
  box.addEventListener('input', refresh);
  save.addEventListener('click', async () => {
    save.disabled = true;
    status.className = 'adm-status';
    status.textContent = 'Saving…';
    try {
      const r = await api('copy', { method: 'PUT', body: { file: file.file, key: slot.key, value: box.value, sha: file.sha } });
      file.sha = r.sha; // later saves to the same file build on this one
      saved = r.slots.find((s) => s.id === slot.id)?.value ?? box.value;
      box.value = saved;
      row.dataset.empty = saved ? 'false' : 'true';
      status.textContent = r.commit ? `Saved · commit ${r.commit.slice(0, 7)}` : 'Saved.';
      refresh();
    } catch (err) {
      status.className = 'adm-status is-error';
      if (err.login) { status.textContent = 'Your session ended. Copy your words somewhere, then reload and log in.'; return; }
      status.textContent = err.message;
      if (err.status === 409) {
        status.append(' ', h('button.adm-link', {
          type: 'button', text: 'Reload',
          onclick: () => { if (!dirty || confirm('Reloading drops every unsaved change on this page. Reload?')) reload(); },
        }));
      }
      save.disabled = false;
    }
  });
  refresh();
  return row;
}

addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
start();
