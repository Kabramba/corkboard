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

export const BACKS = {
  // a plain page
  source: page('M10 2.500H46.500Q48.500 2.500 48.500 4.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER),
  // the same page with a folded corner
  text: page('M10 2.500H35.500L48.500 15.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', PAPER) + part('M35.500 2.500V13.500Q35.500 15.500 37.500 15.500H48.500Z', '#efe6d3'),
  // a print with a wide white border
  image: page('M5.500 2.500H50.500V55.500H5.500Z', '#ffffff') + part('M10 7H46V46H10Z', '#e6f1f4'),
  // a loose pile of pages
  page: `<g${LIFT}>` + part(wavy([[11, 1.5], [52.5, 4], [49.5, 49], [8, 47]], .5), '#e6dcc8', '', LINE) + part(wavy([[7, 3.2], [49.5, 1.8], [50.5, 49.5], [8, 50.5]], .5), '#f3ebda', '', LINE) + part(wavy([[4.5, 4], [47, 4], [47, 51], [4.5, 51]], .5), PAPER, '', LINE) + '</g>',
  // chosen on an artboard, with its four handles
  creative: page('M5.500 4.500H50.500V49.500H5.500Z', '#efe5fb').replace(EDGE, LINE) + [[5.5, 4.5], [50.5, 4.5], [5.5, 49.5], [50.5, 49.5]].map(([x, y]) => part(`M${x - 2.8} ${y - 2.8}h5.600v5.600h-5.600Z`, '#8f6fd0', '', LINE, 1)).join(''),
  // a grey block
  block: `<path d="M5 3H51V50H5Z" fill="#b7b6b2"${LIFT}/>`,
  // a white box with a thick black border
  data: page('M6 4H50V49.500H6Z', '#ffffff').replace(EDGE, '#1f1c1a').replace('stroke-width="1.2"', 'stroke-width="2.8"'),
  // plain white
  diagram: page('M5 3H51V50H5Z', '#ffffff'),
  // machine code
  binary: `<path d="M5 3H51V50H5Z" fill="#ffffff"${LIFT}/><path d="${code(7.5, 5.7, 41, 43)}" fill="#c3c3c0"/>` + part('M5 3H51V50H5Z', 'none', '', '#8e8d89', 1),
  // not quite there
  unknown: page('M7 3H49Q51 3 51 5V48Q51 50 49 50H7Q5 50 5 48V5Q5 3 7 3Z', '#f6ead6', ' stroke-dasharray="4 3"'),
};
/** Where the figure lies on each: its middle, and how large it is. On the seven that are nearly square it covers about nine tenths of their width. */
const PLACES = { source: [28.2, 24.5, 39], text: [27, 26.5, 38], image: [28, 26.5, 36], page: [26.5, 25.5, 46], creative: [28, 25.8, 46], data: [28, 25.5, 44], unknown: [28, 26, 40] };
export const placeOf = (type) => PLACES[type] || [28, 25, 46];
export { LIFT, LINE };
