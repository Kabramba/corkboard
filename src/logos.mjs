// The drawings in the bottom bar and in the menus behind it. They follow the first four (sticky, mini, title card, paper): flat paper, one plain
// shape, no outlines, nothing that moves. Each is 30 x 24; the soft shadow is in style.css.
const svg = (b) => `<svg viewBox="0 0 30 24" width="30" height="24" aria-hidden="true">${b}</svg>`;
const CHIP = '<rect x="1" y="3.5" width="28" height="17" rx="5.5" fill="#fff"/><rect x="2.7" y="5.200" width="24.600" height="13.600" rx="4" fill="#fbe9c4"/>';
export const LOGOS = {
  chiplet: svg(CHIP + '<rect x="6" y="8.600" width="6.800" height="6.800" rx="1.900" fill="#dc9c45"/>'),
  plain: svg(CHIP),
  link: svg(CHIP + '<circle cx="9.400" cy="12" r="3.500" fill="none" stroke="#5b93dc" stroke-width="1.500"/><path d="M5.900 12H12.900M9.400 8.500C7.300 10.500 7.300 13.500 9.400 15.500 11.500 13.500 11.500 10.500 9.400 8.500" fill="none" stroke="#5b93dc" stroke-width="1.200"/>'),
  task: svg(CHIP + '<rect x="5.600" y="8" width="8" height="8" rx="2.300" fill="#8fca8f"/><path d="M7.600 12.100l1.600 1.700 2.700-3.600" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>'),
  timeline: svg(CHIP + '<path d="M6 12H24" stroke="#dcb878" stroke-width="2" stroke-linecap="round"/><circle cx="10.500" cy="12" r="2.900" fill="#5b93dc"/><circle cx="19.500" cy="12" r="2.900" fill="#5fae72"/>'),
  paper: svg('<path d="M4 1.500 9 .3 15.500 1.600 21 .2 26 1.200 25 9.500 26 17 24.800 23.600 16 22.500 11 23.800 4 22.900 5.200 13Z" fill="#fbfaf4"/>'),
  code: svg('<path d="M4 1H26V23H4Z" fill="#fbfaf4"/><path d="M4 5.400H26V9.800H4ZM4 14.200H26V18.600H4Z" fill="#b9dcb0"/>'),
  // The owner's own drawing, with smooth edges: a dome, a pencil and a half-round.
  diagram: svg('<g transform="translate(1.400 -.9) scale(.2520)" fill="#d6336c" stroke="#d6336c" stroke-width="1.400" stroke-linejoin="round"><path d="M26 66.500C12 60.500 4.300 51.500 4.300 39.500 4.300 24.500 15.500 13.800 29.500 13.800 42.500 13.800 51.500 20 55.300 29.500 56.400 32.300 55.500 34.800 53.300 37.200Z"/><path fill-rule="evenodd" d="M74 20.800 100 14.800C100.400 24.500 99 33 96 41.800 79.500 55.500 61 69.500 47 84.500 44.500 87.300 42 90 39.200 92.500 34 88.800 28 83 23.800 77.700 41 60.500 58.500 41 74 20.800ZM83.700 26.300a6.500 6.500 0 1 0 .01 0Z"/><path d="M75.500 66C81 60 88.500 52.300 95 52.300 99.500 52.300 102.500 57.500 102.500 62.500 102.500 69 97.500 75.200 91 75.500 85.500 75.300 79.500 71.300 75.500 66Z"/></g>'),
  butter: svg('<path d="M4 1H26V23H4Z" fill="#f6dc9c" opacity=".86"/><path d="M26 16V23H19Z" fill="#fdf1cf"/>'),
  photo: svg('<path d="M4.500 .5H25.500V23.500H4.500Z" fill="#fbfaf4"/><path d="M6.700 2.700H23.300V17.500H6.700Z" fill="#8db9cf"/><path d="M6.700 17.500V13.800L12 9.500 16.500 13.500 19 11.600 23.300 15V17.500Z" fill="#4f7d63"/>'),
  pdf: svg('<path d="M6 0H19L25 6V24H6Z" fill="#fbfaf4"/><path d="M19 0V6H25Z" fill="#d8d1c0"/><path d="M6 13H25V19H6Z" fill="#c9493b"/>'),
  // The folder of the folder chiplets.
  file: svg('<g transform="translate(.7 -3.300) scale(.5200)"><path d="M4 14Q4 8 10 8H21L27 15H46Q51 15 51 20V45Q51 50 46 50H9Q4 50 4 45Z" fill="#c99a55"/><path d="M9 21H46Q51 21 51 26V46Q51 51 46 51H9Q4 51 4 46V26Q4 21 9 21Z" fill="#efc98d"/></g>'),
  yarn: svg('<path d="M15 22.400C20 24 25 22.500 28 19.500" fill="none" stroke="#d7352a" stroke-width="1.800" stroke-linecap="round"/><circle cx="14" cy="12" r="11" fill="#d7352a"/><path d="M5.500 8.500C11 4.800 17 5 22.500 8.800M4.300 14C10.500 9.700 17.500 9.800 23.800 14.500M7.500 19C12 15.700 16.500 15.700 20.500 18.500" fill="none" stroke="#f08a7e" stroke-width="1.300" stroke-linecap="round"/>'),
};
