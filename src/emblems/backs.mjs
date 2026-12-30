// What the icons lie on, one for each of the ten types in filetypes.mjs. All of them were chosen by the owner one by one: simple, few colours, and the
// figure large over them. 56 x 58; the tag covers the lower left from y 43.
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

export const BACKS = {
  // the page with a folded corner
  source: page('M10 2.500H35.500L48.500 15.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER) + part('M35.500 2.500V13.500Q35.500 15.500 37.500 15.500H48.500Z', '#efe6d3'),
  // the same page, with no fold
  text: page('M10 2.500H46.500Q48.500 2.500 48.500 4.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER),
  // a print with a wide white border
  image: page('M5.500 2.500H50.500V55.500H5.500Z', '#ffffff') + part('M10 7H46V46H10Z', '#e6f1f4'),
  // a loose pile of pages
  page: `<g${LIFT}>` + part(wavy([[17, 2.5], [47.5, 5], [44, 53.5], [13.5, 51]], .5), '#e6dcc8', '', LINE) + part(wavy([[13.5, 3.8], [45, 2.8], [45.5, 54], [14, 55]], .5), '#f3ebda', '', LINE) + part(wavy([[10.5, 4.5], [42.5, 4.5], [42.5, 55.5], [10.5, 55.5]], .5), PAPER, '', LINE) + '</g>',
  // chosen on an artboard, with its four handles
  creative: page('M12.500 4.500H43.500V53H12.500Z', '#efe5fb').replace(EDGE, LINE) + [[12.5, 4.5], [43.5, 4.5], [12.5, 53], [43.5, 53]].map(([x, y]) => part(`M${x - 2.6} ${y - 2.6}h5.2v5.2h-5.2Z`, '#8f6fd0', '', LINE, 1)).join(''),
  // a grey block
  block: `<path d="M9 3H47V55H9Z" fill="#b7b6b2"${LIFT}/>`,
  // a flat drum in three parts
  data: page('M8 7.500C8 1.500 48 1.500 48 7.500V50.500C48 56.500 8 56.500 8 50.500Z', '#dde2d9') + part('M8 7.500C8 13.500 48 13.500 48 7.500M8 22C8 28 48 28 48 22M8 36.500C8 42.500 48 42.500 48 36.500', 'none'),
  // plain white
  diagram: page('M8 2.500H48V55.500H8Z', '#ffffff'),
  // machine code
  binary: `<path d="M8 2.500H48V55.500H8Z" fill="#ffffff"${LIFT}/><path d="${code(11, 5.7, 34, 48)}" fill="#c3c3c0"/>` + part('M8 2.500H48V55.500H8Z', 'none', '', '#8e8d89', 1),
  // not quite there
  unknown: page('M10 2.500H46Q48 2.500 48 4.500V53.500Q48 55.500 46 55.500H10Q8 55.500 8 53.500V4.500Q8 2.500 10 2.500Z', '#f6ead6', ' stroke-dasharray="4 3"'),
};
/** Where the figure lies on each: its middle, and how large it is. On a pile of pages and on an artboard it is wider than what it lies on. */
const PLACES = { source: [27, 26.5, 38], image: [28, 26.5, 36], page: [27.5, 25.5, 43], creative: [28, 27.5, 41], block: [28, 25, 40], data: [28, 26.5, 38] };
export const placeOf = (type) => PLACES[type] || [28, 24.5, 39];
export { LIFT, LINE };
