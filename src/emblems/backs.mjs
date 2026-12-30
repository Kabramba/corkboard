// What the icons lie on, one for each of the ten types in filetypes.mjs. All of them were chosen by the owner one by one: simple, few colours, and the
// figure large over them. 56 x 58; the tag covers the lower left from y 44.
const LINE = '#6a5746', EDGE = '#9a856c', PAPER = '#fffdf6';
const LIFT = ' style="filter:drop-shadow(.5px 1.4px 1.1px rgba(58,32,8,.3))"';
const part = (d, c, more = '', line = EDGE, w = 1.2) => `<path d="${d}" fill="${c}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"${more}/>`;
const page = (d, c, more = '') => part(d, c, more + LIFT);
/** A sheet whose sides are a little wavy: its corners, one after the other. */
function wavy(corners, by) {
  let d = `M${corners[0]}`;
  corners.forEach(([x, y], i) => {
    const [a, b] = corners[(i + 1) % corners.length], len = Math.hypot(a - x, b - y), k = len > 40 ? 4 : 3, nx = -(b - y) / len * by, ny = (a - x) / len * by;
    for (let j = 0; j < k; j++) { const s = j % 2 ? -1 : 1, m = (j + .5) / k, e = (j + 1) / k; d += `Q${[x + (a - x) * m + nx * s, y + (b - y) * m + ny * s, x + (a - x) * e, y + (b - y) * e].map((v) => +v.toFixed(1)).join(' ')}`; }
  });
  return d + 'Z';
}
/** Lines of short and long pieces, grey and white in turn, like machine code. */
function code(x, y, w, h) {
  const long = [7, 3, 4, 2.5, 10, 3, 3, 2.5, 5, 3, 12, 2.5, 4, 3, 6, 2.5, 3, 3, 8, 3, 5, 2.5], out = []; let n = 0;
  for (let top = y; top < y + h - 2; top += 4.7) for (let at = 0, on = true; at < w - 1; on = !on) { const l = Math.min(long[n++ % long.length], w - at); if (on) out.push(`M${x + at} ${+top.toFixed(1)}h${l}v2.900h-${l}Z`); at += l; }
  return out.join('');
}

const SOFT = 'M14 3H42Q51 3 51 12V41Q51 50 42 50H14Q5 50 5 41V12Q5 3 14 3Z', SOFTLY = '#d8cdbd';

export const BACKS = {
  // a plain page
  source: page('M10 2.500H46.500Q48.500 2.500 48.500 4.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER),
  // the same page with a folded corner
  text: page('M10 2.500H35.500L48.500 15.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER) + part('M35.500 2.500V13.500Q35.500 15.500 37.500 15.500H48.500Z', '#efe6d3'),
  // a print with a wide white border
  image: page('M5.500 2.500H50.500V55.500H5.500Z', '#ffffff') + part('M10 7H46V46H10Z', '#e6f1f4'),
  // a loose pile of pages
  page: `<g${LIFT}>` + part(wavy([[11, 1.5], [52.5, 4], [49.5, 49], [8, 47]], .5), '#e6dcc8', '', LINE) + part(wavy([[7, 3.2], [49.5, 1.8], [50.5, 49.5], [8, 50.5]], .5), '#f3ebda', '', LINE) + part(wavy([[4.5, 4], [47, 4], [47, 51], [4.5, 51]], .5), PAPER, '', LINE) + '</g>',
  // nothing: the icon itself, larger, cut out and laid down
  creative: '',
  // the other five are soft squares with round corners
  block: `<path d="${SOFT}" fill="#d3d1cc"${LIFT}/>`,
  // white, with a faint dark line of shadow under it
  data: `<path d="${SOFT}" fill="#3a332c" opacity=".38" transform="translate(0 1.700)"/><path d="${SOFT}" fill="#ffffff"/>`,
  diagram: page(SOFT, '#ffffff').replace(EDGE, SOFTLY),
  // machine code, with corners hardly round: it is the least soft of them
  binary: page('M8 3H48Q51 3 51 6V47Q51 50 48 50H8Q5 50 5 47V6Q5 3 8 3Z', '#ffffff').replace(EDGE, SOFTLY) + `<path d="${code(8, 6.4, 40, 42)}" fill="#dddcd8"/>`,
  // not quite there
  unknown: page(SOFT, '#f8efdf', ' stroke-dasharray="3.4 3"').replace(EDGE, '#bfae96'),
};
/** Where the figure lies on each: its middle, and how large it is. */
const PLACES = { source: [28.2, 24.5, 39], text: [27, 26.5, 38], image: [28, 26.5, 36], page: [26.5, 25.5, 46], creative: [28.5, 24.8, 51], diagram: [28, 26, 38], unknown: [28, 26, 37] };
export const placeOf = (type) => PLACES[type] || [28, 25.5, 42];
export { LIFT, LINE };
