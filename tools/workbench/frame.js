// One frame of the pop-up workbench: the site's real pop-up folder page (site/world/pages/popup.js),
// opened on a concept's model, with nothing of the world behind it. The workbench shell (shell.js)
// drives it through window.wb. Query: ?model=<url of model.js>&project=<slug>&dev=1
import '../../site/styles/tokens.css';
import '../../site/styles/base.css';
import '../../site/world/styles/style.css';
import '../../site/world/styles/pages.css';
import './frame.css';
import { DATA } from '../../site/world/projects.js';
import { create } from '../../site/world/pages/popup.js';
import { loadModelFrom } from '../../site/world/popup/models.js';

const q = new URLSearchParams(location.search);
const host = document.getElementById('pages');
let dev = q.get('dev') === '1', error = null;

const world = {
  isDev: () => dev,
  reduced: () => false,
  go() {}, up() {}, setCovered() {},
  toast: (m) => console.warn(m),
};
const page = create({
  host, world,
  model: async () => {
    try { return await loadModelFrom(new URL(q.get('model'), location.href).href); }
    catch (e) { error = String(e.message || e); throw e; }
  },
});
const slug = q.get('project') || '';
const project = DATA.projects.find((p) => p.slug === slug) || { slug, name: slug || 'Project', page: 'popup', copy: {} };

function setDev(on) {
  dev = on;
  host.classList.toggle('dv', on);
  document.body.classList.toggle('dev', on);
  page.setDev(on);
}
setDev(dev);

window.wb = {
  ready: page.open(project, { instant: true, tab: q.get('tab') || '' }).then(() => true),
  hold: (t) => window.__popHold(t),
  release: () => window.__popRelease(),
  dev: setDev,
  state: () => ({ ...(window.__popup?.state() || {}), error }),
};
