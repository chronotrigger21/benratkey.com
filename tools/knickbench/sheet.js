// The bench's contact sheet: each piece at n facings in a row, still, to catch faces that pop or
// flicker as it turns (a check for Claude more than a page for Ben).
//   sheet.html?r=r1&ids=picnic,mushroom&n=12&cell=150&dev=1&night=1&o.<option>=<value>
//   sheet.html?kind=inns (the inn designs)
import { local, defaults } from '../../site/world/knicks/kit.js';
import { draw } from './turntable.js';
import { inns, modelsOf, pickRound } from './models.js';

const q = new URLSearchParams(location.search);
const ids = q.get('ids')?.split(',');
const n = +q.get('n') || 12, cell = +q.get('cell') || 150, dev = q.get('dev') === '1', night = q.get('night') === '1';
document.body.classList.toggle('dev', dev);
const dpr = devicePixelRatio || 1;
for (const model of (q.get('kind') === 'inns' ? inns : modelsOf(pickRound(q))).filter((m) => !ids || ids.includes(m.id))) {
  const choices = { ...defaults(model) };
  for (const [k, v] of q) if (k.startsWith('o.') && (k.slice(2) in choices)) choices[k.slice(2)] = v;
  const piece = local(model, choices);
  const row = document.createElement('div'); row.className = 'row'; row.dataset.id = model.id;
  const h2 = document.createElement('h2'); h2.textContent = `${model.name} · ${JSON.stringify(choices)}`;
  const c = document.createElement('canvas'); c.width = n * cell * dpr; c.height = cell * dpr; c.style.width = `${n * cell}px`; c.style.height = `${cell}px`;
  row.append(h2, c); document.body.append(row);
  const ctx = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.translate(i * cell * dpr, 0); ctx.scale(dpr, dpr);
    draw(ctx, piece, cell, cell, { facing: (i / n) * Math.PI * 2, dev, night, where: model.where?.[0] || 'land' });
    ctx.restore();
  }
}
window.__sheetDone = true;
