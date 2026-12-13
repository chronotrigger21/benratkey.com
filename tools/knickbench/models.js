// The knick-knack models, by round, for the bench's two pages (the turntables and the island view).
// A round is a folder: sketches/sections/guestbook/knick-knacks/<round>/<id>.js.
const files = import.meta.glob('../../sketches/sections/guestbook/knick-knacks/*/*.js', { eager: true });

export const rounds = {};
for (const [path, mod] of Object.entries(files)) (rounds[path.split('/').at(-2)] ||= []).push(mod.default);

export const GROUPS = ['Travellers and the inn', 'Garden and growing', 'Little buildings', 'Creatures', 'Curios from a mantelpiece', 'Digital and nods to the site', 'Seasonal and secret'];

/** ?r=<round> if it exists, else the newest round. */
export const pickRound = (q) => (q.get('r') && rounds[q.get('r')] ? q.get('r') : Object.keys(rounds).sort().at(-1));

/** A round's models in the brainstorm's order: by group, then each model's `order`. */
export const modelsOf = (round) => (rounds[round] || []).slice().sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));

/** The inn designs (sketches/sections/guestbook/inns/<nn-name>.js), same format, front +x. */
const innFiles = import.meta.glob('../../sketches/sections/guestbook/inns/*.js', { eager: true });
export const inns = Object.entries(innFiles).sort(([a], [b]) => a.localeCompare(b)).map(([, mod]) => mod.default);
