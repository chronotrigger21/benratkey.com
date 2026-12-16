// The admin app (/admin/), phone first. One login; three tabs:
//   Copy       every copy slot, page by page, empty ones first: a text box, a preview of how it
//              will read, and Save, which commits that one value (docs/build-plan.md).
//   Telegram   writes a telegram with its live charge (200 words at most) and a preview of the slip;
//              sending, editing and deleting are each one commit (docs/build-plan.md).
//   Guestbook  the entries waiting (approve or delete) and those on the island (remove); see
//              site/admin/guestbook.js. The tab shows how many are waiting.
// Talks only to /api/admin/*. Builds every element with the DOM (no innerHTML), so nothing typed
// here is ever parsed as HTML.

import {
  charge as countWords, linkParts, MAX_CHARS, MAX_FROM, MAX_WORDS, normalizeText, numberTelegrams, pad3, stampLabel,
} from '../../api/telegram-text.js';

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

// The projects a telegram can be connected to (baked into the page at build time).
const PROJECTS = JSON.parse(root.dataset.projects || '[]');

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
let dirty = 0; // unsaved edits on the open tab (Copy slots, or telegrams being edited)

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
    type: 'button', 'data-tab': t.id, onclick: () => show(t.id),
  }, t.label, t.id === 'guestbook' ? h('span.adm-badge', { hidden: true }) : null)));
  const setCount = (n) => {
    const b = nav.querySelector('.adm-badge');
    b.hidden = !n;
    b.textContent = String(n);
    b.setAttribute('aria-label', `${n} waiting`);
  };
  main.replaceChildren(nav, panel);
  let current = null;
  const show = (id, focus = null) => {
    if (id === current) return;
    if (dirty && !confirm('You have unsaved changes on this tab. Leave anyway?')) return;
    dirty = 0;
    current = id;
    for (const b of nav.children) b.setAttribute('aria-current', b.dataset.tab === id ? 'page' : 'false');
    history.replaceState(null, '', `#${id}${focus ? `/${focus}` : ''}`);
    if (id === 'copy') copyTab(panel);
    else if (id === 'telegram') telegramTab(panel);
    else {
      panel.replaceChildren(h('p.adm-note', { text: 'Loading the guestbook…' }));
      import('./guestbook.js')
        .then((m) => m.guestbookTab(panel, { h, api, showError, setCount, focus, onLogin: () => showLogin('Your session ended. Log in again.') }))
        .catch((err) => panel.replaceChildren(h('p.adm-error', { text: `The Guestbook tab didn’t load (${err.message}).` })));
    }
  };
  // #guestbook/<id> (the push for a new entry links there) opens the tab at that entry
  const [tab, focus] = location.hash.slice(1).split('/');
  show(TABS.some((t) => t.id === tab) ? tab : 'copy', tab === 'guestbook' && /^\d+$/.test(focus || '') ? Number(focus) : null);
  // the number waiting, on the tab, whichever tab is open
  if (tab !== 'guestbook') api('guestbook').then((d) => setCount(d.pending.length)).catch(() => {});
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

// ---------- the Telegram tab ----------

const store = {
  get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const DRAFT = 'br-admin-telegram-draft';
const PLACE = 'br-admin-telegram-from';
const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'UTC'; } };

/** Now, as a stamp in this device's time ("2026-12-11T14:32:07-08:00"), for the preview. */
function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${off < 0 ? '-' : '+'}${p(Math.floor(Math.abs(off) / 60))}:${p(Math.abs(off) % 60)}`;
}

const projectName = (slug) => PROJECTS.find((p) => p.slug === slug)?.name ?? slug;

/** A telegram slip, in the form of the Wire's (site/pages/gazette.mjs, telegramHTML). */
function slip(t) {
  const field = (cls, label, value) => h(`div${cls}`, {}, h('dt', { text: label }), h('dd', {}, value));
  const msg = h('p.slip-msg', {}, linkParts(t.text).map((part) => (part.url ? h('a', { href: part.url, rel: 'nofollow', target: '_blank', text: part.url }) : part.text)));
  const foot = [];
  if (t.edited) foot.push(h('span', {}, 'Corrected ', h('time', { datetime: t.edited, text: stampLabel(t.edited) })));
  if (t.projects?.length) foot.push(h('span', { text: `Connected to ${t.projects.map(projectName).join(', ')}` }));
  return h('article.slip', {},
    h('div.slip-top', {}, h('span.slip-brand', { text: 'Telegram' }), h('span.slip-co', {}, 'Ben Ratkey', h('br'), 'Wire service')),
    h('dl.slip-fields', {},
      field('', 'No.', pad3(t.no)),
      field('', 'Charge', `${t.charge} wds`),
      field('.slip-filed', 'Filed', h('time', { datetime: t.sent, text: stampLabel(t.sent) })),
      t.from ? field('.slip-from', 'From', t.from) : null),
    msg,
    foot.length ? h('p.slip-foot', {}, foot) : null);
}

/**
 * The telegram form: the text, the charge, an optional place line and projects.
 * opts: { id, text, from, projects, submit, onChange(value), onSubmit(value), onCancel? }
 */
function telegramForm(opts) {
  const box = h('textarea', { id: `${opts.id}-text`, rows: 6, spellcheck: 'true', 'aria-describedby': `${opts.id}-charge` });
  box.value = opts.text ?? '';
  const from = h('input', { type: 'text', id: `${opts.id}-from`, maxlength: MAX_FROM, autocomplete: 'off', placeholder: 'A place, if you like' });
  from.value = opts.from ?? '';
  const chosen = new Set(opts.projects ?? []);
  const chips = PROJECTS.map((p) => {
    const b = h('button.adm-pchip', { type: 'button', 'aria-pressed': String(chosen.has(p.slug)), text: p.name });
    b.addEventListener('click', () => {
      if (chosen.has(p.slug)) chosen.delete(p.slug); else chosen.add(p.slug);
      b.setAttribute('aria-pressed', String(chosen.has(p.slug)));
      refresh();
    });
    return b;
  });
  const meter = h('div.adm-charge', { id: `${opts.id}-charge`, 'aria-live': 'polite' });
  const bar = h('span.adm-charge-fill');
  const submit = h('button.adm-btn', { type: 'submit', text: opts.submit });
  const status = h('p.adm-status', { role: 'status' });
  let busy = false;

  const value = () => ({ text: box.value, from: from.value, projects: PROJECTS.map((p) => p.slug).filter((s) => chosen.has(s)) });
  const refresh = () => {
    const v = value();
    const n = countWords(v.text);
    const chars = normalizeText(v.text).length;
    const over = n > MAX_WORDS || chars > MAX_CHARS;
    meter.dataset.over = String(over);
    meter.replaceChildren(
      h('span.adm-charge-bar', {}, bar),
      h('span.adm-charge-text', {}, h('strong', { text: `Charge ${n} wds` }),
        n > MAX_WORDS ? ` · ${n - MAX_WORDS} over the ${MAX_WORDS}-word limit`
          : chars > MAX_CHARS ? ` · ${chars} characters, over the ${MAX_CHARS} limit`
            : ` · ${MAX_WORDS - n} left`));
    bar.style.width = `${Math.min(100, (n / MAX_WORDS) * 100)}%`;
    const ready = opts.onChange?.(v) !== false;
    submit.disabled = busy || n === 0 || over || !ready;
  };
  box.addEventListener('input', refresh);
  from.addEventListener('input', refresh);

  const form = h('form.adm-tform', {
    onsubmit: async (e) => {
      e.preventDefault();
      if (submit.disabled) return;
      busy = true;
      refresh();
      status.className = 'adm-status';
      try { await opts.onSubmit(value(), status); } finally { busy = false; if (form.isConnected) refresh(); }
    },
  },
  h('label.adm-tlabel', { for: box.id, text: 'Telegram' }),
  box,
  meter,
  h('label.adm-tlabel', { for: from.id, text: 'From (optional)' }),
  from,
  PROJECTS.length ? h('fieldset.adm-projects', {}, h('legend', { text: 'Connected to (optional)' }), chips) : null,
  h('div.adm-tactions', {},
    opts.onCancel ? h('button.adm-link', { type: 'button', text: 'Cancel', onclick: opts.onCancel }) : null,
    submit),
  status);
  refresh();
  const reset = () => {
    box.value = '';
    chosen.clear();
    for (const b of chips) b.setAttribute('aria-pressed', 'false');
    refresh();
  };
  return { form, box, refresh, reset, value };
}

/** Shows an API error in a status line; a 409 offers Reload. */
function showError(status, err, reload) {
  status.className = 'adm-status is-error';
  status.textContent = err.login ? 'Your session ended. Reload and log in again.' : err.message;
  if (err.status === 409) {
    status.append(' ', h('button.adm-link', {
      type: 'button', text: 'Reload',
      onclick: () => { if (!dirty || confirm('Reloading drops unsaved edits on this tab. Reload?')) reload(); },
    }));
  }
}

async function telegramTab(panel) {
  panel.replaceChildren(h('p.adm-note', { text: 'Loading the Wire…' }));
  let data;
  try {
    data = await api('wire');
  } catch (err) {
    if (err.login) return showLogin('Your session ended. Log in again.');
    panel.replaceChildren(h('p.adm-error', { text: err.message }));
    return;
  }
  dirty = 0;
  const reload = () => { dirty = 0; telegramTab(panel); };
  let telegrams = data.telegrams;
  let shown = 30;
  const github = me.source.startsWith('github:');

  // ---- a new telegram ----
  const draft = store.get(DRAFT, {});
  const preview = h('div.adm-tpreview');
  const compose = telegramForm({
    id: 'tg-new',
    text: draft.text ?? '',
    from: draft.from ?? store.get(PLACE, ''),
    projects: draft.projects ?? [],
    submit: 'Send',
    onChange: (v) => {
      store.set(DRAFT, v.text || v.projects.length ? { text: v.text, from: v.from, projects: v.projects } : null);
      const text = normalizeText(v.text);
      preview.replaceChildren(text
        ? slip({ no: telegrams.length + 1, charge: countWords(text), sent: nowStamp(), from: v.from.replace(/\s+/g, ' ').trim(), text, projects: v.projects })
        : h('p.adm-note', { text: 'The slip appears here as you write.' }));
    },
    onSubmit: async (v, status) => {
      status.textContent = 'Sending…';
      try {
        const r = await api('wire', { method: 'POST', body: { ...v, timeZone: timeZone() } });
        telegrams = numberTelegrams([...telegrams, r.telegram]);
        const sent = telegrams.find((t) => t.path === r.telegram.path);
        store.set(DRAFT, null);
        store.set(PLACE, v.from.trim() || null);
        compose.reset();
        renderList();
        status.textContent = `Sent · No. ${pad3(sent.no)}${r.commit ? ` · commit ${r.commit.slice(0, 7)}` : ''}${github && me.env === 'staging' ? '. Staging shows it in about 3 minutes.' : ''}`;
      } catch (err) {
        showError(status, err, reload);
        if (err.login) status.textContent = 'Your session ended. Your draft is saved on this device: reload, log in, and send it.';
      }
    },
  });

  // ---- the telegrams on file ----
  const list = h('div.adm-tlist');
  const count = h('p.adm-summary');
  const renderList = () => {
    count.textContent = `${telegrams.length} telegram${telegrams.length === 1 ? '' : 's'} on the wire`;
    list.replaceChildren(...telegrams.slice(0, shown).map(item));
    if (telegrams.length > shown) {
      list.append(h('button.adm-link.adm-more', { type: 'button', text: `Show older (${telegrams.length - shown} more)`, onclick: () => { shown += 30; renderList(); } }));
    }
    if (!telegrams.length) list.append(h('p.adm-note', { text: 'Nothing on the wire yet.' }));
  };

  function item(t) {
    const status = h('p.adm-status', { role: 'status' });
    const wrap = h('div.adm-titem', { 'data-path': t.path });
    const view = () => {
      wrap.replaceChildren(slip(t), h('div.adm-tactions', {},
        h('span.adm-path', { text: t.path.replace(/^content\//, '') }),
        h('button.adm-link', { type: 'button', text: 'Edit', onclick: edit }),
        h('button.adm-link.adm-danger', { type: 'button', text: 'Delete', onclick: remove })), status);
    };
    const edit = () => {
      let wasDirty = false;
      const same = (v) => normalizeText(v.text) === t.text && v.from.replace(/\s+/g, ' ').trim() === t.from && v.projects.join() === t.projects.join();
      const done = () => { if (wasDirty) dirty--; view(); };
      const f = telegramForm({
        id: `tg-${t.slug}`,
        text: t.text, from: t.from, projects: t.projects,
        submit: 'Save',
        onChange: (v) => {
          const isDirty = !same(v);
          if (isDirty !== wasDirty) { dirty += isDirty ? 1 : -1; wasDirty = isDirty; }
          return isDirty;
        },
        onCancel: () => { if (!wasDirty || confirm('Drop your changes to this telegram?')) done(); },
        onSubmit: async (v, st) => {
          st.textContent = 'Saving…';
          try {
            const r = await api('wire', { method: 'PUT', body: { path: t.path, sha: t.sha, ...v, timeZone: timeZone() } });
            telegrams = numberTelegrams(telegrams.map((x) => (x.path === t.path ? r.telegram : x)));
            if (wasDirty) { dirty--; wasDirty = false; }
            renderList();
            const again = list.querySelector(`[data-path="${CSS.escape(t.path)}"] .adm-status`);
            if (again) again.textContent = r.unchanged ? 'No changes to save.' : r.commit ? `Saved · commit ${r.commit.slice(0, 7)}` : 'Saved.';
          } catch (err) { showError(st, err, reload); }
        },
      });
      wrap.replaceChildren(h('p.adm-tediting', { text: `Editing No. ${pad3(t.no)} · ${stampLabel(t.sent)}` }), f.form);
      f.box.focus();
    };
    const remove = async () => {
      if (!confirm(`Delete No. ${pad3(t.no)} (${stampLabel(t.sent)})? Telegrams sent after it move down one number.`)) return;
      status.className = 'adm-status';
      status.textContent = 'Deleting…';
      try {
        const r = await api('wire', { method: 'DELETE', body: { path: t.path, sha: t.sha } });
        telegrams = numberTelegrams(telegrams.filter((x) => x.path !== t.path));
        renderList();
        count.textContent += r.commit ? ` · deleted (commit ${r.commit.slice(0, 7)})` : ' · deleted';
      } catch (err) { showError(status, err, reload); }
    };
    view();
    return wrap;
  }

  const broken = data.broken.length ? h('section.adm-card.adm-broken', {},
    h('h2', { text: 'Broken telegram files' }),
    h('p.adm-note', { text: 'These won’t build. Fix them in git, or delete them here.' }),
    data.broken.map((b) => {
      const status = h('p.adm-status', { role: 'status' });
      return h('div.adm-bitem', {},
        h('p', {}, h('strong', { text: b.path.replace(/^content\//, '') }), ' ', b.broken),
        h('button.adm-link.adm-danger', {
          type: 'button', text: 'Delete',
          onclick: async () => {
            if (!confirm(`Delete ${b.path}?`)) return;
            try { await api('wire', { method: 'DELETE', body: { path: b.path, sha: b.sha } }); reload(); } catch (err) { showError(status, err, reload); }
          },
        }), status);
    })) : null;

  panel.replaceChildren(...[
    h('section.adm-card.adm-compose', {}, h('h1', { text: 'New telegram' }),
      h('p.adm-hint', { text: github
        ? `Sending commits one file to ${me.source.slice(7)}.${me.env === 'staging' ? ' Staging shows it in about 3 minutes, at /writing/wire/.' : ''}`
        : 'Sending writes a file in content/wire/ on this machine (dev).' }),
      compose.form,
      h('p.adm-label', { text: 'How it will read' }),
      preview),
    broken,
    h('div.adm-bar', {}, count, h('button.adm-link', { type: 'button', text: 'Reload', onclick: reload })),
    list,
  ].filter(Boolean));
  compose.refresh();
  renderList();
}

addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
start();
