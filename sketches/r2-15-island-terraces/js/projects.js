// The project list: the single source the Projects island grows from (grow.js), the Projects
// panel lists, and the router resolves `#/projects/<slug>` against.
//
// ORDER MATTERS: the hill town is built up the switchback road in list order. The oldest project
// sits on the lowest terrace by the harbour; a new project is appended and takes the next lot up
// the road, at the top of the town. Start dates are rough and only used for this ordering (see
// notes.md, Shortcuts).
//
// Fields
//   name      real project name (docs/brief.md)
//   slug      route segment: #/projects/<slug>
//   landmark  a PROPS key in geometry.js (r1-01's landmarks); 'workshop' is the generic one
//   label     the short landmark label on the island
//   page      which page format opens: 'manual' | 'sheet' | 'diorama' | 'folder' | 'placeholder'
//   url       the live app, where one exists publicly (opens in a new tab)
//   stack     short factual labels read from the repo in ~/projects (not prose)
export const PROJECTS = [
  { name: 'Flight award tracker', slug: 'flight-awards', landmark: 'airstrip', label: 'Flight awards', page: 'placeholder' },
  { name: 'Personal AI agent', slug: 'ai-agent', landmark: 'serverHut', label: 'AI agent', page: 'placeholder' },
  { name: 'Monoco', slug: 'monoco', landmark: 'monoco', label: 'Monoco', page: 'diorama',
    private: 'monoco.benratkey.com · private, single user',
    stack: ['FastAPI', 'SQLite', 'React', 'Vite', 'MCP server'] },
  { name: 'Lumiere', slug: 'lumiere', landmark: 'lamppost', label: 'Lumiere', page: 'placeholder' },
  { name: 'Hard 17', slug: 'hard-17', landmark: 'cards', label: 'Hard 17', page: 'manual', url: 'https://hard17.benratkey.com' },
  { name: 'Memex', slug: 'memex', landmark: 'books', label: 'Memex', page: 'folder', url: 'https://memex.benratkey.com',
    stack: ['Express 5', 'Prisma', 'PostgreSQL', 'React', 'Vite', 'Tailwind CSS v4', 'TanStack Query', 'PWA', 'MCP server'] },
  { name: 'Time Travel', slug: 'time-travel', landmark: 'clockTower', label: 'Time Travel', page: 'placeholder' },
  { name: 'Mosswick', slug: 'mosswick', landmark: 'mushroom', label: 'Mosswick', page: 'sheet', url: 'https://mosswick.benratkey.com',
    stack: ['Preact', 'Vite', 'TypeScript', 'Node API', 'SQLite', 'PWA'] },
  { name: 'Unciv controller support', slug: 'unciv', landmark: 'castle', label: 'Unciv', page: 'placeholder' },
];

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';

// ---------- debug additions (?debug): kept for this tab only, so a reload keeps them ----------
const KEY = 'r2-15:extra-projects';
function loadExtra() {
  try { const a = JSON.parse(sessionStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
let extra = loadExtra();
const saveExtra = () => { try { sessionStorage.setItem(KEY, JSON.stringify(extra)); } catch (e) { /* private mode */ } };
/** Number of real projects that "remove last" may take away (debug only; kept for a session). */
let removed = (() => { try { return +sessionStorage.getItem(KEY + ':removed') || 0; } catch (e) { return 0; } })();
const saveRemoved = () => { try { sessionStorage.setItem(KEY + ':removed', String(removed)); } catch (e) { /* ignore */ } };

/** The live list: the real projects (minus any removed in the debug panel) plus debug additions. */
export function projectList() {
  return [...PROJECTS.slice(0, PROJECTS.length - removed), ...extra];
}
export const findProject = (slug) => projectList().find((p) => p.slug === slug) || null;

/** Debug: append a project with a generic landmark. Returns it, or null for an empty name. */
export function addProject(name) {
  name = name.trim().slice(0, 40);
  if (!name) return null;
  let slug = slugify(name), n = 2;
  const taken = new Set(projectList().map((p) => p.slug));
  while (taken.has(slug)) slug = `${slugify(name)}-${n++}`;
  const p = { name, slug, landmark: 'workshop', label: name, page: 'placeholder', added: true };
  extra.push(p); saveExtra();
  return p;
}
/** Debug: remove the newest project (debug additions first, then real ones). Keeps at least one. */
export function removeLast() {
  if (extra.length) { const p = extra.pop(); saveExtra(); return p; }
  if (PROJECTS.length - removed > 1) { removed++; saveRemoved(); return PROJECTS[PROJECTS.length - removed]; }
  return null;
}
export function resetProjects() { extra = []; removed = 0; saveExtra(); saveRemoved(); }
/** Debug (r2-15): jump straight to n projects: the real ones plus generic "New 1", "New 2"... */
export function setCount(n) {
  n = Math.max(1, Math.round(n));
  removed = Math.max(0, PROJECTS.length - n);
  extra = [];
  for (let i = 1; PROJECTS.length + extra.length < n; i++) {
    const name = `New ${i}`;
    extra.push({ name, slug: slugify(name), landmark: 'workshop', label: name, page: 'placeholder', added: true });
  }
  saveExtra(); saveRemoved();
}
