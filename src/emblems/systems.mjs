import { INK, PAPER, cut, pen, dot, oval, box, turn, less } from './kit.mjs';

export default {
  // an X-ray of a chest: the spine and the ribs
  dicom: less(box(1.5, 1.5, 29, 29, '#23435c', 3) + pen('M16 5V27', '#e3f1f6', 3.2) + pen('M16 9C11 6.5 7 8.5 6 13M16 9C21 6.5 25 8.5 26 13M16 14.5C11 12 7 14 6 18.5M16 14.5C21 12 25 14 26 18.5M16 20C12 17.5 8.5 19.5 7.5 24M16 20C20 17.5 23.5 19.5 24.5 24', '#9fcbdc', 2.5), .94),
  // a telescope on three legs, and a star
  telescope: pen('M17 18L9 30M17 18V30M17 18L25 30', '#8a5a35', 2.8) + turn(-28, box(3, 12.5, 9, 6, '#2c4d7c') + box(10, 11, 11, 9, '#3f6fae') + box(20, 9.5, 9, 12, '#2c4d7c', 1)) + dot(17, 18.5, 2.6, '#f0b935') + cut('M7 1L8.7 5L13 5.5L9.8 8.3L10.7 12.5L7 10.3L3.3 12.5L4.2 8.3L1 5.5L5.3 5Z', '#f0b935'),
  // a mountain of points, coloured by height, and the scanner over it
  'laser-scan': cut('M23 6L30.5 21H15.5Z', '#f6c4bb') + box(17.5, 1, 11, 7.5, INK, 1.5) + dot(23, 4.8, 2, '#e2503d') + [3, 5, 6, 4, 2, 2, 3].map((many, i) => ['#3f79ad', '#4f9a62', '#4f9a62', '#e9b23a', '#e07b39', '#d23b2c'].slice(0, many).map((c, j) => dot(3 + i * 4.35, 29 - j * 4.5, 2, c)).join('')).join(''),
  // the page of the 31st, with a red head
  calendar: box(2, 4, 28, 26, '#d9d2c6', 3) + box(4, 10, 24, 18, PAPER, 1) + cut('M2 12V7Q2 4 5 4H27Q30 4 30 7V12Z', '#d6402f') + pen('M9.5 2V7M22.5 2V7', INK, 2.6) + pen('M8 16.5C10 14.5 14.5 15 14 18C13.8 20 11.5 20.3 11 20.3C12 20.3 15 20.5 14.5 23.5C14 26.5 9.5 26.5 8 24.5M19.5 17.5L22.5 15.5V26', INK, 2.6),
  // the smiling face in two blues
  mac: less(box(1.5, 2, 29, 28, '#3f9be0', 4) + cut('M18.5 2H26.5Q30.5 2 30.5 6V26Q30.5 30 26.5 30H19.5C18.5 27 18 23 18 18.5H13C13 12 15 6 18.5 2Z', '#cfe6f7') + pen('M18 4C15 8 13 13 13 18.5H18C18 22.5 18.5 25.5 19.2 28.5', '#1d3f63', 1.8) + pen('M8.5 9.5V13M24 9.5V13M6.5 20.5C12 26.5 20.5 26.5 26 20.5', '#1d3f63', 2.4), .94),
  // the red swirl
  deb: cut('M15 31C7 28 3 21 3.5 14C4 6 10 1 17 1C25 1 29.5 6.5 29 12.5C28.5 19 24 22.5 18.5 22.3C13.5 22 11 18.5 11.3 15C11.6 11.5 14.5 9 18.5 9.8C15.5 10.3 14 12.5 14.2 15C14.4 17.8 16 19.3 18.8 19C22.5 18.5 25 16 24.8 12C24.5 7.5 22 5 16.5 5C11 5 7.5 8.5 7 14C6.5 21 9 27 15 31Z', '#c8234f'),
  // the red hat
  rpm: oval(16, 21, 15, 6.5, '#d2322a') + cut('M7 20C7 12 9 4.5 13 4.5C15 4.5 16 6 18 6C20 6 21.5 4.5 23.5 5.5C26.5 7 27.5 14 28 20C22 24 12 23.5 7 20Z', '#d2322a') + cut('M7.5 14.5C13 18.5 21 19.5 27.3 17L27.8 20.5C21 23.5 12 22.5 7 18.5Z', '#2d2728'),
  // a program that is only one thing to fetch: the arrow down on a blue disc
  appimage: dot(16, 16, 14.5, '#79b8de') + oval(16.2, 16.3, 11.4, 11.3, '#2f76a8') + pen('M16 8.5V22M10 16.5L16 22.5L22 16.5', PAPER, 3.6),
  // the folded bird
  snap: cut('M1 2L17.5 8V19Z', '#6fb596') + cut('M5.5 30.5L13.5 15.5L17.2 19.2Z', '#4d9477') + cut('M18.5 18V8.5L25 11.5Z', '#e8623a') + cut('M19.5 7.5H28.5L31.5 13Z', '#c9482a'),
  // the green head with two feelers
  android: pen('M8 6L11.5 12M24 6L20.5 12', '#63b56b', 2.6) + cut('M1.5 25C1.5 16 8 10 16 10C24 10 30.5 16 30.5 25Z', '#63b56b') + dot(9.8, 19, 1.9, PAPER) + dot(22.2, 19, 1.9, PAPER),
  // a parcel in the colours of Python
  'python-package': cut('M16 1.5L29.5 8.5L16 15.5L2.5 8.5Z', '#5b97c9') + cut('M2.5 8.5L16 15.5V30.5L2.5 23.5Z', '#3f79ad') + cut('M29.5 8.5L16 15.5V30.5L29.5 23.5Z', '#2c5b87') + cut('M20.5 4L24.5 6L11.5 12.8V19L7.5 17V10.8Z', '#f5c83f'),
  // the purple tile with a bite out of its top
  webassembly: less(cut('M2 2H11.5C11.5 8.5 20.5 8.5 20.5 2H30V30H2Z', '#6a55e0') + pen('M5.5 15L8 25L11 16.5L14 25L16.5 15M19 25L22.8 15L26.5 25M20.5 21.8H25', PAPER, 2.4), .92),
  // a disc with a hole
  disk: dot(16, 16, 14.8, '#8195ab') + cut('M16 16L18.5 1.5C24 2.5 28.5 6 30 11Z', '#d3dfea') + cut('M16 16L13.5 30.5C8 29.5 3.5 26 2 21Z', '#d3dfea') + oval(16, 16, 5.5, 5.4, '#4f6278') + dot(16, 16, 2.05, PAPER),
  // a taped cardboard box
  tar: less(cut('M6.5 3H25.5L31 11H1Z', '#dcae72') + box(1, 11, 30, 18.5, '#c08a4c', 1) + cut('M13.5 3H18.5L19.5 11V18.5H12.5V11Z', '#f3e2b8'), .92),
  // a parcel squeezed from two sides
  gzip: less(cut('M10.5 6C12 1.5 20 1.5 21.5 6V26C20 30.5 12 30.5 10.5 26Z', '#4f9a8a') + pen('M14 11.5H18M14 16H18M14 20.5H18', '#c9e6dd', 2.4) + pen('M10 4V28M22 4V28', INK, 3) + cut('M0 13.5H3V9.5L8.8 16L3 22.5V18.5H0ZM32 13.5H29V9.5L23.2 16L29 22.5V18.5H32Z', '#c8432f'), .94),
  // the black and white tile
  '7zip': less(box(1, 4, 30, 24, '#2a2624', 1) + box(4, 7, 24, 18, PAPER) + pen('M7.5 11H15.5L10.5 21.5M18.5 13.5H24.5L18.5 21.5H25', '#2a2624', 3.2), .94),
  // three books in a belt
  rar: less(box(2, 3, 28, 9, '#8a4a9e', 1.5) + box(1, 11.5, 28, 9, '#3f79ad', 1.5) + box(3, 20, 28, 9, '#4f9a62', 1.5) + pen('M24 7.5H28M23 16H27M25 24.5H29', PAPER, 2.4) + box(11, 1.5, 7, 29, '#7a4a28', .5) + box(9.5, 12, 10, 8, '#f0c24a', 1) + box(12.5, 14.5, 4, 3, '#7a4a28'), .94),
  // two letters, well cut
  font: pen('M4 24.5L10.5 6', INK, 2.4) + pen('M10.5 6L17 24.5', INK, 4) + pen('M6 18.5H14M1.8 25H6.5M14 25H19', INK, 2.2) + pen('M22.5 14.5C24.5 12 29 12.5 29 16.5V25.5M29 18.5C25 18 22.5 19.5 22.5 22.3C22.5 26 27 26.5 29 22.5', '#c4562f', 3),
  // the globe and a pointer
  'web-address': dot(15, 15, 13.7, '#3f8fcb') + pen('M2.7 15H27.3M5.5 8.5C11 10.5 19 10.5 24.5 8.5M5.5 21.5C11 19.5 19 19.5 24.5 21.5M15 2.5C8 8.5 8 21.5 15 27.5C22 21.5 22 8.5 15 2.5', '#cfe6f7', 1.7) + cut('M16 14.5L31 20.5L25 23.5L30 28.5L27.5 31L22.5 26L20 31Z', INK),
  // the arrow that jumps elsewhere, on its small white tile
  shortcut: less(box(2, 2, 28, 28, PAPER, 3) + pen('M8 25C8 16.5 13 12.5 21 12.5', '#2f6fb5', 4.4) + cut('M18 4.5L27.5 12.5L18 20.5Z', '#2f6fb5'), .94),
};
