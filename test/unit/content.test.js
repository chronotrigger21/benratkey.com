import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyRequiredSlots, loadContent, parseContent, parseSlotComment } from '../../tools/prerender/content.mjs';

describe('parseSlotComment', () => {
  it('reads required and optional slots', () => {
    expect(parseSlotComment(' required · One line: who you are')).toEqual({ required: true, prompt: 'One line: who you are' });
    expect(parseSlotComment('optional ·  A note ')).toEqual({ required: false, prompt: 'A note' });
  });
  it('ignores ordinary comments', () => {
    expect(parseSlotComment(' just a note')).toBeNull();
    expect(parseSlotComment(undefined)).toBeNull();
  });
});

describe('parseContent', () => {
  const src = `
title: Ben Ratkey          # a plain comment, not a slot
description: ""            # required · One sentence
tagline:                   # optional · One line
about:
  intro: "Filled in"       # required · Two lines on X
  bio: |                   # optional · A paragraph
    Line one.
    Line two.
`;
  const { data, slots } = parseContent(src, 'site');

  it('returns the data as plain JS', () => {
    expect(data.title).toBe('Ben Ratkey');
    expect(data.about.intro).toBe('Filled in');
  });

  it('finds slots by dotted id, empty or filled, at any depth', () => {
    expect([...slots.keys()]).toEqual(['site.description', 'site.tagline', 'site.about.intro', 'site.about.bio']);
    expect(slots.get('site.description')).toMatchObject({ required: true, value: '', prompt: 'One sentence' });
    expect(slots.get('site.tagline')).toMatchObject({ required: false, value: '' });
    expect(slots.get('site.about.intro').value).toBe('Filled in');
    expect(slots.get('site.about.bio').value).toBe('Line one.\nLine two.\n');
  });

  it('does not treat a plain field as a slot', () => {
    expect(slots.has('site.title')).toBe(false);
  });

  it('treats whitespace as empty', () => {
    const { slots: s } = parseContent('x: "   "  # required · Something\n', 'p');
    expect(s.get('p.x').value).toBe('');
  });

  it('reports YAML errors with the file name', () => {
    expect(() => parseContent('a: [1, 2\n', 'broken')).toThrow(/broken/);
  });
});

describe('loadContent', () => {
  let dir;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('nests files by folder and collects every slot', () => {
    dir = mkdtempSync(join(tmpdir(), 'content-'));
    const content = join(dir, 'content');
    mkdirSync(join(content, 'pages'), { recursive: true });
    writeFileSync(join(content, 'site.yaml'), 'title: T\ndescription: ""  # required · Desc\n');
    writeFileSync(join(content, 'pages', 'about.yaml'), 'lede: "Hi"  # required · Lede\nps: ""  # optional · PS\n');
    const c = loadContent(content);
    expect(c.site.title).toBe('T');
    expect(c.pages.about.lede).toBe('Hi');
    expect(c.slots.get('pages.about.lede').file).toBe('content/pages/about.yaml');
    expect(emptyRequiredSlots(c).map((s) => s.id)).toEqual(['site.description']);
  });
});
