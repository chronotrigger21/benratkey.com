// Each island's card (its panel), from content/world.yaml through the build (virtual:world-data).
// Kickers, titles and item names are labels; the blurb is a copy slot ({ v } written, { p } the
// prompt, or null). `path` is the island's own URL, `node` feeds the dev-mode inspector.
import data from 'virtual:world-data';

export const CONTENT = data.islands;
export const ORDER = data.order;
