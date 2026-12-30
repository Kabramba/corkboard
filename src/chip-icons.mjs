// The icons on file and folder chiplets: a page that is a little different for each of the ten types, the well-known icon of the file large over it, and a
// tag with the ending. Backgrounds are in src/emblems/backs.mjs, and there is an icon for every name in filetypes.mjs. 56 x 58. Nothing in here has an id, because a
// board shows many of the same.
import { FAMILIES } from './kinds.mjs';
import EMBLEMS from './emblems/index.mjs';
import { less } from './emblems/kit.mjs';
import { BACKS, placeOf, LIFT, LINE } from './emblems/backs.mjs';
const p = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const TILES = new Set(['chip-layout', 'kicad', 'vivado']); // drawn to stand alone: on a background they need some air around them
const done = new Map(); // a board has many of the same
const once = (key, make) => { if (!done.has(key)) done.set(key, make()); return done.get(key); };
const svg = (b) => `<svg class="ci" viewBox="0 0 56 58" width="56" height="58" aria-hidden="true">${b}</svg>`;
const safe = (t) => String(t).replace(/[&<>"]/g, '');

/** An icon on the background of its type, with a tag. */
export function sheetOf(emblem, type, tag, c) {
  const [x, y, size] = placeOf(type), w = 8.5 + 6.2 * Math.max(tag.length, 1.5);
  return svg(`${BACKS[type] ?? BACKS.unknown}<g transform="translate(${+(x - size / 2).toFixed(2)} ${+(y - size / 2).toFixed(2)}) scale(${+(size / 32).toFixed(3)})"${type === 'creative' ? LIFT : ''}>${emblem}</g>`
    + (tag ? `<g${LIFT}><rect x="1.500" y="44" width="${w}" height="13" rx="4.800" fill="${c}" stroke="${LINE}" stroke-width="1.100"/></g><text x="${1.5 + w / 2}" y="53.900" text-anchor="middle" fill="#fff" style="font-size:9.6px">${safe(tag)}</text>` : ''));
}
/** The icon of what kindOf() says about a file. */
export function chipIcon({ icon, type = 'unknown', tag = '', c = FAMILIES.plain.c }) {
  const i = Object.hasOwn(EMBLEMS, icon) ? icon : 'unknown';
  return once(`${i} ${type} ${tag} ${c}`, () => sheetOf(TILES.has(i) && type !== 'creative' ? less(EMBLEMS[i]) : EMBLEMS[i], type, tag, c));
}
/** A folder; `< >` on it when it opens as a project. */
export const folderIcon = (project) => once('folder ' + !!project, () => svg(`<path d="M4 14Q4 8 10 8H21L27 15H46Q51 15 51 20V45Q51 50 46 50H9Q4 50 4 45Z" fill="#c99a55"/><path d="M9 21H46Q51 21 51 26V46Q51 51 46 51H9Q4 51 4 46V26Q4 21 9 21Z" fill="#efc98d"${LIFT}/>`
  + (project ? p('M22 29L16 35.500L22 42M33 29L39 35.500L33 42', '#7a4d12', 2.6) : '')));
