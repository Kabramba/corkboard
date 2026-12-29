// The icons on file and folder chiplets: layered paper with a thin line, one small drawing per kind, no logos of other programs. 56 x 58.
import { FAMILIES } from './kinds.mjs';
const LINE = '#6a5746', PAGE = 'M13 3H35L47 15V52Q47 55 44 55H16Q13 55 13 52Z';
const st = (c, w = 2) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const p = (d, c, w) => `<path d="${d}" ${st(c, w)}/>`, fl = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
// Each drawing sits in the upper part of the page, about 18..42 across and 8..29 down, and is drawn in the colour of its kind.
const DRAWN = {
  document: (c) => p('M19 12H29M19 17.500H40M19 23H40M19 28H33', c), slides: (c) => fl('M19 11H31V20H19Z', c, .3) + p('M19 11H31V20H19ZM19 25H40M19 29H34', c, 1.8),
  table: (c) => fl('M19 12H40V17H19Z', c, .35) + p('M19 12H33M19 17H40M19 22.500H40M19 28H40M19 12V28M26 12V28M33 17V28M40 17V28', c, 1.6), pdf: (c) => p('M20 28C26 22 28 14 26.5 11C25 9 23.5 12 26 17C28.5 22 34 26 39 25.500C41 24.5 36 22 30 23.500C26 24.5 22 26 20 28Z', c, 1.7),
  text: (c) => p('M20 14H33M26.5 14V28M23.5 28H29.5', c, 2.4), tex: (c) => p('M39 17H22L30 22.500L22 28H40', c, 2.2), picture: (c) => fl('M18 29L25 19L30 25L34 21L41 29Z', c, .45) + p('M18 29L25 19L30 25L34 21L41 29Z', c, 1.7) + `<circle cx="22.5" cy="13" r="2.6" fill="${c}"/>`,
  video: (c) => p('M18 14H41V29H18ZM22 14V29M37 14V29', c, 1.7) + fl('M27 18L33.5 21.500L27 25Z', c), sound: (c) => p('M25 27V13L38 18.500V25', c, 2) + `<ellipse cx="22.3" cy="27" rx="3.2" ry="2.5" fill="${c}"/><ellipse cx="35.3" cy="25.5" rx="3.2" ry="2.5" fill="${c}"/>`,
  archive: (c) => p('M29 5V8M32 8V11M29 11V14M32 14V17M29 17V20', c, 2.6) + fl('M27 21.500H34V29H27Z', c, .5) + p('M27 21.500H34V29H27Z', c, 1.6), '3d': (c) => fl('M30 10L39 15V25L30 30L21 25V15Z', c, .25) + p('M30 10L39 15V25L30 30L21 25V15ZM21 15L30 20L39 15M30 20V30', c, 1.7),
  circuit: (c) => fl('M24 15H36V26H24Z', c, .35) + p('M24 15H36V26H24ZM27.5 15V11M32.5 15V11M27.5 26V30M32.5 26V30M24 18.500H20M24 22.500H20M36 18.500H40M36 22.500H40', c, 1.6), matlab: (c) => fl('M18 28L25 22L31 11L36 21L41 28Z', c, .35) + p('M18 25L25 22L31 11L36 21L41 28', c, 2),
  code: (c) => p('M25 14L19 20.500L25 27M35 14L41 20.500L35 27M32 12L28 29', c, 2.1), notebook: (c) => p('M20 10V30M17.5 13H22.500M17.5 18H22.500M17.5 23H22.500M17.5 28H22.500M27 18L31 21.500L27 25M33 27H40', c, 1.9),
  data: (c) => fl('M20 13V26C20 30 40 30 40 26V13Z', c, .25) + p('M20 13.500C20 9.5 40 9.5 40 13.500C40 17.5 20 17.5 20 13.500V26C20 30 40 30 40 26V13.500M20 19.800C20 23.8 40 23.8 40 19.8', c, 1.7), web: (c) => p('M30 10.500A9.5 9.5 0 1 0 30.01 10.500ZM20.5 20H39.500M30 10.500C24 16 24 24 30 29.500C36 24 36 16 30 10.5', c, 1.6),
  drawing: (c) => fl('M18.5 13H28V21H18.500Z', c, .3) + p('M18.5 13H28V21H18.500ZM36 23A4 4 0 1 0 36.01 23M28 17H33C36 17 36 19 36 21.5', c, 1.7), book: (c) => p('M30 14C27 11 22 11 18.5 12V27C22 26 27 26 30 29C33 26 38 26 41.5 27V16M30 14V29M30 14C32 12 34 11.5 35 11.5', c, 1.8), mail: (c) => fl('M18.5 14H41.500V28H18.500Z', c, .2) + p('M18.5 14H41.500V28H18.500ZM18.5 14.500L30 23L41.5 14.5', c, 1.8),
  calendar: (c) => fl('M19 13H41V18H19Z', c, .6) + p('M19 13H41V29H19ZM24.5 10V14M35.5 10V14M24 23H28M32 23H36', c, 1.8), font: (c) => p('M19 28L26 12L33 28M21.5 23H30.500M41 21V28M41 24.500A3.2 3.2 0 1 0 41 24.6', c, 1.9), firmware: (c) => fl('M22 12H38V29H22Z', c, .22) + p('M22 12H38V29H22ZM26 17L29 19.500L26 22M31 23H34.5', c, 1.7),
  program: (c) => p('M30 14.500A6 6 0 1 0 30.01 14.500M30 11V14M30 27V30M20.5 20.500H23.500M36.5 20.500H39.500M23.3 13.800L25.4 15.900M34.6 25.100L36.7 27.200M36.7 13.800L34.6 15.900M25.4 25.100L23.3 27.2', c, 1.9), disk: (c) => fl('M30 11A9 9 0 1 0 30.01 11Z', c, .2) + p('M30 11A9 9 0 1 0 30.01 11ZM30 17.500A2.5 2.5 0 1 0 30.01 17.5', c, 1.7), plain: () => '',
};
const shade = '<filter id="cs" x="-20%" y="-20%" width="150%" height="160%"><feDropShadow dx=".6" dy="1.5" stdDeviation="1.2" flood-color="#3a2008" flood-opacity=".32"/></filter>';
const done = new Map(); // a board has many of the same
const once = (key, make) => { if (!done.has(key)) done.set(key, make()); return done.get(key); };
const svg = (b) => `<svg class="ci" viewBox="0 0 56 58" width="56" height="58" aria-hidden="true">${shade}${b}</svg>`;
const safe = (t) => String(t).replace(/[&<>"]/g, '');

export function chipIcon({ family, tag = '', c }) {
  const f = DRAWN[family] ? family : 'plain', col = c || FAMILIES[f].c;
  return once(`${f} ${tag} ${col}`, () => {
    const w = 14 + 7.6 * Math.max(tag.length, 1.6);
    return svg(`<path d="${PAGE}" fill="#fffdf6" filter="url(#cs)"/>${DRAWN[f](col)}<path d="M35 3V12Q35 15 38 15H47Z" fill="#e9e0cd"/><path d="${PAGE}M35 3V12Q35 15 38 15H47" ${st(LINE, 1.35)}/>`
      + (tag ? `<g filter="url(#cs)"><rect x="5" y="33" width="${w}" height="17" rx="5.5" fill="${col}" stroke="${LINE}" stroke-width="1.2"/></g><text x="${5 + w / 2}" y="45.6" text-anchor="middle" fill="#fff">${safe(tag)}</text>` : ''));
  });
}
/** A folder; `< >` on it when it opens as a project. */
export const folderIcon = (project) => once('folder ' + !!project, () => svg(`<path d="M4 14Q4 8 10 8H21L27 15H46Q51 15 51 20V45Q51 50 46 50H9Q4 50 4 45Z" fill="#c99a55"/><path d="M9 21H46Q51 21 51 26V46Q51 51 46 51H9Q4 51 4 46V26Q4 21 9 21Z" fill="#efc98d" filter="url(#cs)"/>`
  + (project ? p('M22 29L16 35.500L22 42M33 29L39 35.500L33 42', '#7a4d12', 2.6) : '')));
