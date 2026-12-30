// The icons on file and folder chiplets: a sheet of paper with a folded corner, an emblem of cut paper on it, and a tag with the ending. 56 x 58.
// The emblems are in src/emblems/, one for every icon named in filetypes.mjs, and all of our own: no logos of other programs. Nothing in here has an id,
// because a board shows many of the same.
import { FAMILIES } from './kinds.mjs';
import EMBLEMS from './emblems/index.mjs';
const LINE = '#6a5746', PAGE = 'M13 2.500H37L48.500 14V53Q48.500 55.500 46 55.500H13Q10.500 55.500 10.500 53V5Q10.500 2.500 13 2.500Z', FOLD = 'M37 2.500V11.500Q37 14 39.500 14H48.500';
const LIFT = ' style="filter:drop-shadow(.6px 1.5px 1.2px rgba(58,32,8,.32))"';
const st = (c, w = 2) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const p = (d, c, w) => `<path d="${d}" ${st(c, w)}/>`;
const done = new Map(); // a board has many of the same
const once = (key, make) => { if (!done.has(key)) done.set(key, make()); return done.get(key); };
const svg = (b) => `<svg class="ci" viewBox="0 0 56 58" width="56" height="58" aria-hidden="true">${b}</svg>`;
const safe = (t) => String(t).replace(/[&<>"]/g, '');

/** An emblem on its sheet, with a tag. Without a tag it moves to the middle. */
export function sheetOf(emblem, tag, c) {
  const w = 14 + 7.6 * Math.max(tag.length, 1.6);
  return svg(`<path d="${PAGE}" fill="#fffdf6"${LIFT}/>${tag ? emblem : `<g transform="translate(0 9)">${emblem}</g>`}<path d="${FOLD}L37 2.500Z" fill="#e9e0cd"/><path d="${PAGE}${FOLD}" ${st(LINE, 1.35)}/>`
    + (tag ? `<g${LIFT}><rect x="3" y="36" width="${w}" height="16.500" rx="5.500" fill="${c}" stroke="${LINE}" stroke-width="1.2"/></g><text x="${3 + w / 2}" y="48.300" text-anchor="middle" fill="#fff">${safe(tag)}</text>` : ''));
}
/** The icon of what kindOf() says about a file. */
export function chipIcon({ icon, tag = '', c = FAMILIES.plain.c }) {
  const i = Object.hasOwn(EMBLEMS, icon) ? icon : 'unknown';
  return once(`${i} ${tag} ${c}`, () => sheetOf(EMBLEMS[i], tag, c));
}
/** A folder; `< >` on it when it opens as a project. */
export const folderIcon = (project) => once('folder ' + !!project, () => svg(`<path d="M4 14Q4 8 10 8H21L27 15H46Q51 15 51 20V45Q51 50 46 50H9Q4 50 4 45Z" fill="#c99a55"/><path d="M9 21H46Q51 21 51 26V46Q51 51 46 51H9Q4 51 4 46V26Q4 21 9 21Z" fill="#efc98d"${LIFT}/>`
  + (project ? p('M22 29L16 35.500L22 42M33 29L39 35.500L33 42', '#7a4d12', 2.6) : '')));
