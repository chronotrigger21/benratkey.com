// The project list: the single source the Projects island grows from (grow.js), the Projects
// panel lists, and the router resolves `#/projects/<slug>` against.
//
// r3-03: order no longer shows on the map. Each project takes an EMPTY plot picked by a hash of its
// name and the island's seed (grow.js), so the oldest isn't in the middle and the newest isn't on
// the coast. The list order only decides which plots are still free when a project arrives.
//
// Fields
//   name      real project name (docs/brief.md)
//   slug      route segment: #/projects/<slug>
//   landmark  a PROPS key in geometry.js (r1-01's landmarks); 'workshop' is the generic one
//   label     the short landmark label on the island
//   page      which page format opens (pages/index.js FORMATS): 'folder' for all of them
//   url       the live app, where one exists publicly (opens in a new tab)
//   private   a factual line for an app that isn't public
//   stack     short factual labels read from the repo in ~/projects (not prose)
export const PROJECTS = [
  { name: 'Flight award tracker', slug: 'flight-awards', landmark: 'airstrip', label: 'Flight awards', page: 'folder' },
  { name: 'Personal AI agent', slug: 'ai-agent', landmark: 'serverHut', label: 'AI agent', page: 'folder' },
  { name: 'Monoco', slug: 'monoco', landmark: 'monoco', label: 'Monoco', page: 'folder',
    private: 'monoco.benratkey.com · private, single user',
    stack: ['FastAPI', 'SQLite', 'React', 'Vite', 'MCP server'] },
  { name: 'Lumiere', slug: 'lumiere', landmark: 'lamppost', label: 'Lumiere', page: 'folder' },
  { name: 'Hard 17', slug: 'hard-17', landmark: 'cards', label: 'Hard 17', page: 'folder', url: 'https://hard17.benratkey.com' },
  { name: 'Memex', slug: 'memex', landmark: 'books', label: 'Memex', page: 'folder', url: 'https://memex.benratkey.com',
    stack: ['Express 5', 'Prisma', 'PostgreSQL', 'React', 'Vite', 'Tailwind CSS v4', 'TanStack Query', 'PWA', 'MCP server'] },
  { name: 'Time Travel', slug: 'time-travel', landmark: 'clockTower', label: 'Time Travel', page: 'folder' },
  { name: 'Mosswick', slug: 'mosswick', landmark: 'mushroom', label: 'Mosswick', page: 'folder', url: 'https://mosswick.benratkey.com',
    stack: ['Preact', 'Vite', 'TypeScript', 'Node API', 'SQLite', 'PWA'] },
  { name: 'Unciv controller support', slug: 'unciv', landmark: 'castle', label: 'Unciv', page: 'folder' },
];

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';

// ---------- debug additions (?debug): kept for this tab only, so a reload keeps them ----------
const KEY = 'r3-03:extra-projects';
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
  const p = { name, slug, landmark: 'workshop', label: name, page: 'folder', added: true };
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

/** Debug: add generic "Project N" workshops (or remove the newest) until there are n. */
export function fillTo(n) {
  n = Math.max(1, Math.min(80, Math.round(n)));
  while (projectList().length > n) removeLast();
  if (projectList().length < n && removed) { removed = 0; saveRemoved(); while (projectList().length > n) removeLast(); }
  let k = projectList().length + 1;
  while (projectList().length < n) { addProject(`Project ${k}`); k++; }
}

// ---------- r3-03: the island's seed (?seed=, or New seed in ?debug; kept for the tab) ----------
export const DEFAULT_SEED = 7;
const SEED_KEY = 'r3-03:seed';
export function currentSeed() {
  const q = new URLSearchParams(location.search).get('seed');
  if (q != null && /^\d+$/.test(q)) return +q;
  try { const s = sessionStorage.getItem(SEED_KEY); if (s && /^\d+$/.test(s)) return +s; } catch (e) { /* ignore */ }
  return DEFAULT_SEED;
}
/** Set the seed: remembered for the tab and written into the URL (?seed=), keeping the route. */
export function setSeed(n) {
  try { sessionStorage.setItem(SEED_KEY, String(n)); } catch (e) { /* ignore */ }
  const u = new URL(location.href);
  if (n === DEFAULT_SEED) u.searchParams.delete('seed'); else u.searchParams.set('seed', String(n));
  history.replaceState(history.state, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams : '') + u.hash);
}
// ?n=18 (test hook, for the growth screenshots): start this tab with exactly 18 projects
{
  const q = new URLSearchParams(location.search).get('n');
  if (q && /^\d+$/.test(q)) fillTo(+q);
}
