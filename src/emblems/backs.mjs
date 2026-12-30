// What the icons lie on: a plain page with one thin line around it, and a variation of it for each of the ten types in filetypes.mjs. Each differs in
// its outline and in one breath of colour, so that it can be told apart behind the large figure, and in nothing else. 56 x 58; the tag covers the
// lower left from y 43.
const LINE = '#6a5746', EDGE = '#9a856c';
const LIFT = ' style="filter:drop-shadow(.5px 1.4px 1.1px rgba(58,32,8,.3))"';
const page = (d, c, more = '') => `<path d="${d}" fill="${c}" stroke="${EDGE}" stroke-width="1.2" stroke-linejoin="round"${more}${LIFT}/>`;
const part = (d, c) => `<path d="${d}" fill="${c}" stroke="${EDGE}" stroke-width="1.2" stroke-linejoin="round"/>`;
const thin = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const LEGS = [9, 18, 27, 36, 45].map((y) => `M5 ${y}H51V${y + 4.5}H5Z`).join('');

export const BACKS = {
  // the page with a folded corner
  source: page('M10 2.500H35.500L48.500 15.500V54Q48.500 55.500 47 55.500H9.500Q8 55.500 8 54V4.500Q8 2.500 10 2.500Z', '#fffdf6') + part('M35.500 2.500V13.500Q35.500 15.500 37.500 15.500H48.500Z', '#efe6d3'),
  // torn off a pad
  text: page('M8 7L11.300 2.500L14.700 7L18 2.500L21.300 7L24.700 2.500L28 7L31.300 2.500L34.700 7L38 2.500L41.300 7L44.700 2.500L48 7V54Q48 55.500 46.500 55.500H9.500Q8 55.500 8 54Z', '#fff6cf'),
  // a print with a wide white border
  image: page('M5.500 2.500H50.500V55.500H5.500Z', '#ffffff') + part('M10 7H46V46H10Z', '#e6f1f4'),
  // two more pages behind it
  page: page('M15 2H51.500V49H15Z', '#efe7d8') + page('M11 5H47.500V52H11Z', '#f7f1e4') + page('M7 8H43.500V55.500H7Z', '#fffdf6'),
  // round corners
  creative: page('M23 2.500H33Q49 2.500 49 18.500V39.500Q49 55.500 33 55.500H23Q7 55.500 7 39.500V18.500Q7 2.500 23 2.500Z', '#f3ebfb'),
  // two studs on top
  block: page('M7 8H11.500V2.500H23.500V8H32.500V2.500H44.500V8H49V54Q49 55.500 47.500 55.500H8.500Q7 55.500 7 54Z', '#fde6d2'),
  // the curve of a drum
  data: page('M7 9.500C7 .5 49 .5 49 9.500V48.500C49 57.500 7 57.500 7 48.500Z', '#e6f3e2') + part('M7 9.500C7 .5 49 .5 49 9.500C49 18.500 7 18.500 7 9.500Z', '#d2e8cd'),
  // squared
  diagram: page('M7 2.500H49V55.500H7Z', '#f3f9fd') + thin('M14 3V55M21 3V55M28 3V55M35 3V55M42 3V55M7.500 9.500H48.500M7.500 17H48.500M7.500 24.500H48.500M7.500 32H48.500M7.500 39.500H48.500M7.500 47H48.500', '#c3dbea', .9),
  // short legs on both sides, like a chip
  binary: page(LEGS, '#cfd3d4') + page('M11 2.500H45Q47 2.500 47 4.500V53.500Q47 55.500 45 55.500H11Q9 55.500 9 53.500V4.500Q9 2.500 11 2.500Z', '#eceeed'),
  // not quite there
  unknown: page('M10 2.500H46Q48 2.500 48 4.500V53.500Q48 55.500 46 55.500H10Q8 55.500 8 53.500V4.500Q8 2.500 10 2.500Z', '#f6ead6', ' stroke-dasharray="4 3"'),
};
/** Where the figure lies on each: its middle, and how large it is. */
const PLACES = { source: [27, 26.5, 38], text: [28, 26.5, 38], image: [28, 26.5, 36], page: [25.5, 28, 37], block: [28, 27, 38], data: [28, 27.5, 37], creative: [28, 25, 38] };
export const placeOf = (type) => PLACES[type] || [28, 24, 39];
export { LIFT, LINE };
