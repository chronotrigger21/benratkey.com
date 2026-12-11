import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { growMainland } from '../../site/world/grow.js';
import { loadContent } from '../../tools/prerender/content.mjs';
import { routes } from '../../tools/prerender/routes.mjs';
import { TABS, clientSlot, growFor, projectList, worldData } from '../../tools/prerender/world.mjs';

const content = loadContent(join(import.meta.dirname, '../../content'));
const real = projectList(content);
const more = (n) => [
  ...real,
  ...Array.from({ length: n - real.length }, (_, i) => ({ name: `Project ${real.length + i + 1}`, slug: `p${real.length + i + 1}`, landmark: 'workshop', label: 'x' })),
];

describe('the project list', () => {
  it('has the 10 launch projects, in the order they were added', () => {
    expect(real).toHaveLength(10);
    const added = real.map((p) => p.added);
    expect(added).toEqual([...added].sort());
    expect(new Set(real.map((p) => p.slug)).size).toBe(10);
  });
});

describe('the mainland', () => {
  it('grows the same island for the same seed and list', () => {
    expect(growFor(real, 7)).toEqual(growFor(real, 7));
  });
  it('grows a different island on another seed', () => {
    expect(growFor(real, 7).coast).not.toEqual(growFor(real, 42).coast);
  });
  it('gives every project a plot and keeps at least 3 empty', () => {
    for (const n of [10, 18, 30]) {
      const ml = growMainland(more(n), { seed: 7 });
      expect(ml.plots.filter((p) => p.slug)).toHaveLength(n);
      expect(ml.capacity - n).toBeGreaterThanOrEqual(3);
    }
  });
  it('never moves a built plot when a project is added', () => {
    const before = growMainland(more(17), { seed: 42 });
    const after = growMainland(more(18), { seed: 42 });
    for (const p of before.plots.filter((q) => q.slug)) {
      const q = after.plots.find((r) => r.slug === p.slug);
      expect(q.center).toEqual(p.center);
    }
  });
});

describe('world data', () => {
  it('is plain JSON with the build seed and every project', () => {
    const data = worldData(content, 'staging');
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
    expect(data.seed).toBe(content.world.mainland.seed);
    expect(data.projects.map((p) => p.slug)).toEqual(real.map((p) => p.slug));
    expect(data.mainland.count).toBe(real.length);
  });
  it('sends prompts for empty slots off production, and nothing in production', () => {
    const id = 'projects.memex.story';
    const empty = { ...content, slots: new Map(content.slots).set(id, { ...content.slots.get(id), value: '' }) };
    expect(clientSlot(empty, 'staging', id)).toEqual({ p: content.slots.get(id).prompt });
    expect(clientSlot(empty, 'production', id)).toBeNull();
    const filled = { ...content, slots: new Map(content.slots).set(id, { ...content.slots.get(id), value: 'Words.' }) };
    expect(clientSlot(filled, 'production', id)).toEqual({ v: 'Words.' });
  });
});

describe('world routes', () => {
  it('prerenders every island, every project, and every tab', () => {
    const paths = routes(content).map((r) => r.path);
    for (const id of Object.keys(content.world.islands)) expect(paths).toContain(`/${id}/`);
    for (const p of real) for (const t of TABS) expect(paths).toContain(`/projects/${p.slug}/${t.path ? `${t.path}/` : ''}`);
  });
});
