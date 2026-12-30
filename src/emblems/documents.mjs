import { INK, PAPER, cut, pen, dot, oval, ring, box, turn, less } from './kit.mjs';

export default {
  // the unicorn's head, looking left, with its mane
  org: cut('M9 13L13.500 9.500L4.500 .8Z', '#e0a93a') + cut('M18.500 4.500L20 8.500C27 10.500 29.500 18 29.500 30.500H12.500C12.500 26.500 15 24.500 15.500 21C12.500 21.500 10.500 23 8.500 25C6 26.500 2 24 2.500 20.500C5 17 7.500 12.500 12 9.800C14.500 8.500 17 8.500 18.500 4.500Z', '#6fa593') + cut('M17.500 8.500C24 6 31.500 13 31 30.500H23.500C25 25.500 24.500 23.500 21.500 21.500C24 20 23.500 17.500 20.500 16C22 13.500 20.500 10.500 17.500 8.500Z', '#a34e33') + dot(13, 14.5, 1.5),
  // rST over the line of signs that makes a heading
  'restructured-text': box(1, 6.5, 30, 21, '#3b6fa3', 3) + pen('M5 12.500V19M5 14.700C5.700 12.800 7 12.300 8.700 12.600M17 11.500C15 9.500 11.500 10 11.500 12.500C11.500 15.300 17.200 14.300 17.200 17C17.200 19.600 13 19.800 11.300 17.800M20.800 10.800H27.500M24.200 10.800V19', PAPER, 2.4) + pen('M5 23.700H8.500M12 23.700H15.500M19 23.700H22.500M26 23.700H27.500', '#a9c8ee', 2),
  // a screen with two lines of text under the film
  subtitles: box(1, 6.5, 30, 22, '#3d4a5c', 3) + cut('M12.500 8.500L20.500 12.700L12.500 17Z', '#8fb4d6') + pen('M6 20.300H26M10.500 25H21.500', PAPER, 2.7),
  // a book with a ribbon in it, and a quotation mark on its cover
  references: box(3, 3, 23.5, 27.5, '#8c3b4a', 2) + cut('M7.500 3H24.500Q26.500 3 26.500 5V24H7.500Z', '#b04e5c') + box(7, 24, 19.5, 3.6, PAPER) + cut('M18.500 23.500H23.500V31.300L21 29L18.500 31.300Z', '#f0b93c') + dot(13, 15.5, 2.5, PAPER) + dot(20.5, 15.5, 2.5, PAPER) + pen('M11.600 15C11.600 12 12.500 10.500 14.500 9.500M19.100 15C19.100 12 20 10.500 22 9.500', PAPER, 2),
  // the envelope
  mail: box(1, 7, 30, 21, '#5d9ee0', 2) + cut('M1.500 27.500L12.500 17H19.500L30.500 27.500Z', '#3d7fcb') + cut('M1.500 7H30.500L18 19Q16 20.500 14 19Z', '#a9cdf2'),
  // the scales
  licence: pen('M16 4V27', '#8a6410', 3) + pen('M10.500 28.500H21.500', '#8a6410', 3) + pen('M5.500 8.500H26.500', '#8a6410', 2.8) + pen('M6.500 9L2.500 18.500M6.500 9L10.500 18.500M25.500 9L21.500 18.500M25.500 9L29.500 18.500', '#8a6410', 1.5) + cut('M1 18H12C12 24.500 1 24.500 1 18ZM20 18H31C31 24.500 20 24.500 20 18Z', '#d9a437'),

  // a balloon on the squares that stand for nothing
  png: box(.5, .5, 31, 31, '#ffffff') + cut([0, 1, 2, 3].map((r) => [0, 1].map((c) => { const x = .5 + (c * 2 + r % 2) * 7.75, y = .5 + r * 7.75; return `M${x} ${y}H${x + 7.75}V${y + 7.75}H${x}Z`; }).join('')).join(''), '#ccd2d6') + pen('M16.500 22C14 25.500 19.500 27 17 31', INK, 1.7) + cut('M16.500 20L13 24.500H20Z', '#b52f2a') + oval(16.5, 11.7, 8.7, 10.2, '#df4c40') + pen('M12 10.500C12.300 8 13.500 6.500 15 5.800', '#f7b3a5', 2),
  // it plays, and begins again
  gif: pen('M27.200 11.500C22 .5 3.500 3 3.500 16C3.500 29.500 23.500 32 28 20', '#7d5bbe', 3.6) + cut('M30.500 3.500V14.500L20 12.500Z', '#7d5bbe') + cut('M12 9.500L23 16L12 22.500Z', '#ef8a3a'),
  // a picture in which the globe of the web is the sun
  webp: dot(19, 11, 10, '#3f8fd0') + pen('M19 1.500V20.500M9.500 11H28.500M19 1.500C12.500 6 12.500 16 19 20.500M19 1.500C25.500 6 25.500 16 19 20.500', PAPER, 1.4) + cut('M.5 31V23C6 15.500 11.500 17 17 24L20 31Z', '#3aa592') + cut('M8 31C13 21.500 23 16 31.500 20V31Z', '#23766c'),
  // a heart of large pixels
  bitmap: cut('M1 3H13V8.500H19V3H31V19.500H25V25H19V30.500H13V25H7V19.500H1Z', '#e0554a') + box(1, 3, 6, 5.5, '#ef8a7d') + box(7, 8.5, 6, 5.5, '#fbd0c5') + box(19, 3, 6, 5.5, '#ef8a7d') + cut('M25 8.500H31V19.500H25V25H19V30.500H13V25H19V19.500H25Z', '#b0352f'),
  // the same print in every ink, one over the other
  tiff: box(1, 1, 21, 21, '#48acd0', 1) + box(4, 4, 21, 21, '#d6558f', 1) + box(7, 7, 21, 21, '#f3c83c', 1) + box(10, 10, 21, 21, INK, 1) + box(12.5, 12.5, 16, 16, PAPER) + cut('M12.500 28.500V24.500L18 17.500L22 22L24.500 19.500L28.500 24V28.500Z', INK),
  // the camera
  'raw-photo': cut('M10 8L12 3.500H20L22 8Z', '#3c434d') + box(1, 7, 30, 21, '#56606d', 3) + box(1, 12, 30, 11, '#3c434d') + dot(16, 17.5, 8.6, PAPER) + dot(16, 17.5, 6.6, '#2f5f8c') + dot(16, 17.5, 3.2, '#8cc0e6') + dot(26.5, 9.8, 1.3, '#e0554a'),
  // one sun, over deep dark and full light
  exr: box(.5, .5, 15.5, 31, '#2e3556') + box(16, .5, 15.5, 31, '#fbe9ae') + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => turn(a, pen('M16 3.500V6', a > 180 ? '#fbdc6a' : '#ec8a2e', 2.8))).join('') + cut('M16 9C6.800 9 6.800 23 16 23Z', '#fbdc6a') + cut('M16 9C25.200 9 25.200 23 16 23Z', '#ec8a2e'),
  // a curve with its handles
  eps: pen('M4.500 21L10.500 4.500M27.500 11L21.500 27.500', '#3f79ad', 2) + pen('M4.500 21C11 1 21 31 27.500 11', INK, 3.4) + dot(10.5, 4.2, 3, '#3f79ad') + dot(21.5, 27.8, 3, '#3f79ad') + box(1.2, 17.7, 6.6, 6.6, '#d23b2c') + box(24.2, 7.7, 6.6, 6.6, '#d23b2c'),

  // the two gulls
  opendocument: cut('M1.500 16.500C6 10.500 11.500 11.500 15 17C18.500 9.500 24.500 8.500 30 12.500C23.500 13 18.500 17.500 15.800 26.500C13 19 8 16 1.500 16.500Z', '#2673b8') + cut('M10 5.500C13 2 16.500 3 18.500 6C21 1.500 25 1.500 28.500 4C24 4.500 21 7 19.300 11.500C17.500 7.500 14.500 5.500 10 5.500Z', '#6fb1e2'),
  // letters, each in its own style
  'rich-text': pen('M3 22L9 6L15 22M5.200 17H12.800', INK, 3.8) + pen('M16.500 22L25.500 8L27.500 22M19.700 17.500H26.800', '#d23b2c', 2.4) + pen('M17 27.500H28.500', '#3f79ad', 2.8),
  // the orange tile with a pen that writes
  'apple-pages': box(1.5, 2.5, 28, 27, '#f0922f', 5.5) + turn(42, box(12.5, 2, 6.5, 14.5, PAPER, 1.5) + cut('M12.500 18H19L15.800 26.500Z', PAPER), 16, 15) + pen('M13.500 25H24.500', PAPER, 2.2),
  // the blue tile with a lectern
  keynote: box(1.5, 2.5, 28, 27, '#3a86d6', 5.5) + pen('M15.500 10L18 7', PAPER, 1.8) + dot(18.6, 6.4, 1.7, PAPER) + cut('M9.500 9.500H21.500L25.500 16H5.500Z', PAPER) + box(5.5, 16, 20, 2.6, '#a9cdf2') + box(12, 18.6, 7, 6.4, PAPER) + box(9, 24, 13, 3, PAPER),
  // the green square on its corner, with an e of one line
  epub: cut('M15.500 1L30.500 16L15.500 31L.5 16Z', '#7fae2e') + turn(-45, pen('M10.500 16H21V10.500H10V21.500H21', PAPER, 3), 15.5, 16),
  // the reader, with someone reading under a tree
  kindle: box(4, 1, 23, 30, '#3a3a3f', 3) + box(7, 4.5, 17, 21, '#a8d0e4') + cut('M7 25.500V23C13 20.500 19 21 24 22.500V25.500Z', INK) + pen('M19.500 22.500C20 18 19 15.500 18.500 12', INK, 2) + dot(14.6, 11, 2.8) + dot(18.3, 8.9, 3.4) + dot(21, 11.6, 2.6) + dot(12.7, 17, 1.6) + pen('M12.500 19.500L12 22L15 21.500', INK, 2),

  // a Y and the colon between a name and its value
  yaml: less(box(1.5, 1.5, 29, 29, '#c9463c', 4) + pen('M6.500 8.500L12.500 16V24M18.500 8.500L12.500 16', PAPER, 3.5) + dot(24, 14.5, 2, PAPER) + dot(24, 22.5, 2, PAPER)),
  // the T between square brackets
  toml: pen('M9.500 4H4V28H9.500M22.500 4H28V28H22.500', INK, 3.4) + pen('M10.500 10H21.500M16 10V22.500', '#a8482a', 3.8),
  // the cog
  settings: [0, 45, 90, 135].map((a) => turn(a, cut('M12.500 5L13.500 1.500H18.500L19.500 5V27L18.500 30.500H13.500L12.500 27Z', '#5c6b7a'))).join('') + dot(16, 16, 11.3, '#5c6b7a') + dot(16, 16, 5.3, PAPER),
  // the yellow tile of dotenv, with the key to what is secret
  environment: less(box(1.5, 1.5, 29, 29, '#ecd046', 4) + ring(20.8, 11.2, 4.9, INK, 3.2) + pen('M17.200 14.800L7.500 24.500M10.500 21.500L13.500 24.500M14 18L16.500 20.500', INK, 3)),
};
