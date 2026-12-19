// The About pets, by round: sketches/sections/about/pets/<round>/<id>.js (format: tools/pets.mjs).
const files = import.meta.glob('../../sketches/sections/about/pets/*/*.js', { eager: true });

export const rounds = {};
for (const [path, mod] of Object.entries(files)) (rounds[path.split('/').at(-2)] ||= []).push(mod.default);

const ORDER = ['pepper', 'big-boy', 'bramble'];
/** ?r=<round> if it exists, else the newest round. */
export const pickRound = (q) => (q.get('r') && rounds[q.get('r')] ? q.get('r') : Object.keys(rounds).sort().at(-1));
export const modelsOf = (round) => (rounds[round] || []).slice().sort((a, b) => (ORDER.indexOf(a.id) + 99) % 99 - (ORDER.indexOf(b.id) + 99) % 99 || a.name.localeCompare(b.name));
