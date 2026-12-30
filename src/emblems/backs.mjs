// Ten backgrounds, one for each type in filetypes.mjs. What a file is can be seen from what its icon lies on: only what is text lies on a sheet of
// paper. Each has its shapes, and the place of the icon on it: middle x, middle y, size. 56 x 58; the tag covers the lower left from y 41.
const LINE = '#6a5746';
const LIFT = ' style="filter:drop-shadow(.5px 1.4px 1.1px rgba(58,32,8,.3))"';
const edge = (d, fill, w = 1.3) => `<path d="${d}" fill="${fill}" stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round"/>`;
const thin = (d, c, w = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const lifted = (s) => `<g${LIFT}>${s}</g>`;

export const BACKS = {
  // a sheet with a folded corner
  source: [lifted(edge('M10 2.500H38.500L49 13V53Q49 55 47 55H10Q8 55 8 53V4.500Q8 2.500 10 2.500Z', '#fffdf6')) + edge('M38.500 2.500V11Q38.500 13 40.500 13H49Z', '#e9e0cd'), 27, 24, 28],
  // a page torn off a ruled pad
  text: [lifted(edge('M8 4.500L10.700 2.500L13.400 4.500L16.200 2.500L18.900 4.500L21.600 2.500L24.400 4.500L27.100 2.500L29.800 4.500L32.600 2.500L35.300 4.500L38 2.500L40.800 4.500L43.500 2.500L46.200 4.500L49 2.500V53Q49 55 47 55H10Q8 55 8 53Z', '#fff7d3')) + thin('M9 14.500H48M9 22H48M9 29.500H48M9 37H48M9 44.500H48', '#bcd5e6') + thin('M14 5V54', '#eda9a4'), 29, 23.5, 27],
  // a printed photo with a white border
  image: [lifted(edge('M5 3.500H51V54.500H5Z', '#ffffff')) + '<path d="M9 7.500H47V40H9Z" fill="#d6ebf5"/>', 28, 23.7, 29],
  // a pile of pages
  page: [lifted(edge('M14 2.500L51 5.500L47.500 54L10 51Z', '#e6dcc8') + edge('M10 3.500L48.500 2.500L49.500 53L11.500 54.500Z', '#f3ebda') + edge('M6.500 4H45.500V55H6.500Z', '#fffdf6')), 26, 23.5, 29],
  // something chosen on an artboard, with its four handles
  creative: [lifted(edge('M7 6H49V51H7Z', '#efe5fb')) + ['5 4', '46 4', '5 48', '46 48'].map((p) => { const [x, y] = p.split(' '); return edge(`M${x} ${y}h5v5h-5Z`, '#8f6fd0', 1); }).join(''), 28, 25, 29],
  // a building brick
  block: [lifted(edge('M10 10V5.500Q10 3.500 12 3.500H21Q23 3.500 23 5.500V10ZM33 10V5.500Q33 3.500 35 3.500H44Q46 3.500 46 5.500V10Z', '#f2ab78') + edge('M7 9.500H49Q51 9.500 51 11.500V52.500Q51 54.500 49 54.500H7Q5 54.500 5 52.500V11.500Q5 9.500 7 9.500Z', '#fbd2ae')), 28, 27, 27],
  // the drum that stands for a database everywhere
  data: [lifted(edge('M6 9V48.500C6 57 50 57 50 48.500V9Z', '#d3ecd2')) + edge('M6 9C6 .5 50 .5 50 9C50 17.500 6 17.500 6 9Z', '#9dcf9f'), 28, 28.5, 25],
  // squared paper
  diagram: [lifted(edge('M6 3.500H50V54.500H6Z', '#f5fbff')) + thin('M13.300 4V54M20.600 4V54M28 4V54M35.300 4V54M42.600 4V54M6.500 10.800H49.500M6.500 18.100H49.500M6.500 25.400H49.500M6.500 32.700H49.500M6.500 40H49.500M6.500 47.300H49.500', '#bfdcf0', .9), 28, 23.5, 29],
  // a chip with its legs
  binary: [thin('M4 12H52M4 20.500H52M4 29H52M4 37.500H52M4 46H52', LINE, 4) + thin('M4 12H52M4 20.500H52M4 29H52M4 37.500H52M4 46H52', '#d9d4ca', 2) + lifted(edge('M11 3.500H45Q47.500 3.500 47.500 6V52Q47.500 54.500 45 54.500H11Q8.500 54.500 8.500 52V6Q8.500 3.500 11 3.500Z', '#56616b')) + '<path d="M13.500 7.500H42.500Q43.500 7.500 43.500 8.500V39Q43.500 40 42.500 40H13.500Q12.500 40 12.500 39V8.500Q12.500 7.500 13.500 7.500Z" fill="#eceae3"/>', 28, 23.7, 26.5],
  // a scrap torn off some parcel
  unknown: [lifted(edge('M7 7L14 4.500L20 6.500L28 3L35 5.500L43 3.500L49.500 8L48 17L50.500 25L48 34L50 43L46.500 52L38 51L30 54.500L22 52L14 54.500L6.500 50L8.500 41L5.500 32L8 23L5.500 14Z', '#dcbd8f')), 28, 24, 29],
};
export { LIFT, LINE };
