// The icons on file and folder chiplets: the background says which of the ten types a file is, the icon on it says what exactly, the tag says how it
// ends. Backgrounds are in src/emblems/backs.mjs, and there is an icon for every name in filetypes.mjs. 56 x 58. Nothing in here has an id, because a
// board shows many of the same.
import { FAMILIES } from './kinds.mjs';
import EMBLEMS from './emblems/index.mjs';
import { BACKS, LIFT, LINE } from './emblems/backs.mjs';
const p = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const done = new Map(); // a board has many of the same
const once = (key, make) => { if (!done.has(key)) done.set(key, make()); return done.get(key); };
const svg = (b) => `<svg class="ci" viewBox="0 0 56 58" width="56" height="58" aria-hidden="true">${b}</svg>`;
const safe = (t) => String(t).replace(/[&<>"]/g, '');

/** An icon on the background of its type, with a tag. Without a tag it moves to the middle. */
export function sheetOf(emblem, type, tag, c) {
  const [back, x, y, size] = BACKS[type] || BACKS.unknown, w = 9 + 6.6 * Math.max(tag.length, 1.5), k = size / 32;
  return svg(`${back}<g transform="translate(${+(x - size / 2).toFixed(2)} ${+(y - size / 2 + (tag ? 0 : 4.5)).toFixed(2)}) scale(${+k.toFixed(3)})">${emblem}</g>`
    + (tag ? `<g${LIFT}><rect x="1.500" y="41" width="${w}" height="14.500" rx="5" fill="${c}" stroke="${LINE}" stroke-width="1.100"/></g><text x="${1.5 + w / 2}" y="51.800" text-anchor="middle" fill="#fff" style="font-size:10.2px">${safe(tag)}</text>` : ''));
}
/** The icon of what kindOf() says about a file. */
export function chipIcon({ icon, type = 'unknown', tag = '', c = FAMILIES.plain.c }) {
  const i = Object.hasOwn(EMBLEMS, icon) ? icon : 'unknown';
  return once(`${i} ${type} ${tag} ${c}`, () => sheetOf(EMBLEMS[i], type, tag, c));
}
/** A folder; `< >` on it when it opens as a project. */
export const folderIcon = (project) => once('folder ' + !!project, () => svg(`<path d="M4 14Q4 8 10 8H21L27 15H46Q51 15 51 20V45Q51 50 46 50H9Q4 50 4 45Z" fill="#c99a55"/><path d="M9 21H46Q51 21 51 26V46Q51 51 46 51H9Q4 51 4 46V26Q4 21 9 21Z" fill="#efc98d"${LIFT}/>`
  + (project ? p('M22 29L16 35.500L22 42M33 29L39 35.500L33 42', '#7a4d12', 2.6) : '')));
