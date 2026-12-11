import { describe, expect, it } from 'vitest';
import { KIT } from '../../site/world/popup/parts.js';
import { hasModel, loadModel, modelIds } from '../../site/world/popup/models.js';
import { projectList } from '../../tools/prerender/world.mjs';

const project = (extra) => ({ projects: { demo: { name: 'Demo', landmark: 'books', added: '2026-01-01', ...extra } } });

describe('pop-up models', () => {
  it('loads the stand-ins through the kit', async () => {
    expect(modelIds()).toEqual(expect.arrayContaining(['stand-ins/memex', 'stand-ins/monoco', 'stand-ins/mosswick']));
    for (const id of ['stand-ins/memex', 'stand-ins/monoco', 'stand-ins/mosswick']) {
      const m = await loadModel(id);
      expect(m.pieces.length).toBeGreaterThan(0);
      expect(m.ground.length).toBeGreaterThan(0);
    }
  });
  it('rejects an unknown model', async () => {
    expect(hasModel('nope')).toBe(false);
    await expect(loadModel('nope')).rejects.toThrow(/no pop-up model/);
  });
  it('gives models a frozen kit', () => {
    expect(Object.isFrozen(KIT)).toBe(true);
    expect(KIT.v).toBe(1);
  });
});

describe('a project file naming a pop-up', () => {
  it('opens the pop-up folder', () => {
    const [p] = projectList(project({ popup: 'stand-ins/memex' }));
    expect(p).toMatchObject({ page: 'popup', popup: 'stand-ins/memex' });
  });
  it('opens the plain folder without one', () => {
    const [p] = projectList(project({}));
    expect(p.page).toBe('folder');
    expect(p.popup).toBeUndefined();
  });
  it('fails the build for a model that does not exist', () => {
    expect(() => projectList(project({ popup: 'nope' }))).toThrow(/no pop-up model/);
    expect(() => projectList(project({ popup: '../x' }))).toThrow(/isn't a model id/);
  });
});
