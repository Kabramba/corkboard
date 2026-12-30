import { INK, PAPER, cut, pen, dot, oval, ring, box, turn, less } from './kit.mjs';

export default {
  // the orange F, folded from one strip
  fusion: cut('M4 6H14.5V30.5H4Z', '#e8742a') + cut('M4 1.5H29.5L25.5 10.5H14.5Z', '#f7a04b') + cut('M14.5 14.5H26L22 23H14.5Z', '#f7a04b') + cut('M14.5 10.5L4 1.5V12Z', '#c4541a') + cut('M14.5 23L4 14.5V25Z', '#c4541a'),
  // the red block with SW
  solidworks: cut('M1.5 7L6.5 1.5H30.5L25.5 7Z', '#ea7467') + cut('M25.5 7L30.5 1.5V25L25.5 30.5Z', '#96231b') + box(1.5, 7, 24, 23.5, '#cf372b') + pen('M11 13.5C9.5 11 4.8 11.5 4.8 14.7C4.8 18.5 11.2 17.5 11.2 21.5C11.2 25 6 25 4.8 22.5M13.8 12.5L15.8 23.5L18.3 15L20.8 23.5L22.8 12.5', PAPER, 2.5),
  // the golden I, folded
  inventor: cut('M10.5 6H21.5V26H10.5Z', '#eab02c') + cut('M4.5 1.5H27.5V10H4.5Z', '#f8d25c') + cut('M4.5 22H27.5V30.5H4.5Z', '#f8d25c') + cut('M10.5 10H21.5V16Z', '#b97c14') + cut('M21.5 22H10.5V16Z', '#b97c14'),
  // an angle bracket with two holes
  'nx-part': cut('M3 8L7.4 10.5V19.5L17.8 25.5V30.5L3 22Z', '#1f8f8c') + cut('M3 8L14.3 1.5L18.6 4L7.4 10.5Z', '#8fdcd2') + cut('M7.4 10.5L18.6 4V13L7.4 19.5Z', '#17706f') + cut('M7.4 19.5L18.6 13L29 19L17.8 25.5Z', '#8fdcd2') + cut('M17.8 25.5L29 19V24L17.8 30.5Z', '#17706f') + oval(18, 19.4, 4.6, 2.6, '#0f4a4c') + pen('M13.2 11.2L12.8 12.6', '#8fdcd2', 4.4),
  // a tube swept along a C
  catia: pen('M22.5 7.5C17 4 6.5 6 6.5 16C6.5 26 17 28 22.5 24.5', '#1f5c99', 9.5) + pen('M20.5 9.5C15 7.5 9.5 10 9.5 16C9.5 22 15 24.5 20.5 22.5', '#4b90cf', 3) + turn(28, oval(24, 8, 2.8, 5.4, '#b5daf5'), 24, 8) + turn(-28, oval(24, 24, 2.8, 5.4, '#b5daf5'), 24, 24),
  // the red F with a white line, and the blue gear in its corner
  freecad: [0, 45, 90, 135].map((a) => turn(a, box(18.7, 10.5, 4.6, 20, '#3f86cf', .8), 21, 20.5)).join('') + dot(21, 20.5, 7.8, '#3f86cf') + dot(21, 20.5, 3.6, '#1f5795') + cut('M3 1.5H28V9.5H12.5V13.5H21.5V20.5H12.5V30.5H3Z', '#d93a35') + cut('M3 1.5L12.5 9.5V30.5H3Z', '#b02a2c'),
  // the red A, folded
  autocad: cut('M11.5 1.5H20.5L10.5 30.5H1Z', '#a3201f') + cut('M11.5 1.5H20.5L31 30.5H21.5Z', '#dd3f35') + cut('M9 18H26.5L28.5 24.5H7Z', '#f0776a'),
  // the S of three steps in blue
  sketchup: cut('M16 1L29 8.5V14.5L16 7Z', '#2f86cc') + cut('M16 1V7L10.8 10L16 13V19L3 11.5V8.5Z', '#7dbdec') + cut('M16 13L29 20.5V23.5L16 31V25L21.2 22L16 19Z', '#1b5f9e') + cut('M16 31L3 23.5V17.5L16 25Z', '#2f86cc'),
  // the blue tile with Ki, its dot orange
  kicad: box(2, 2, 28, 28, '#2f51b5', 5) + pen('M8 8V24M17 8L8.5 16.5L17.5 24', PAPER, 3.6) + pen('M23.5 15.5V24', PAPER, 3.6) + pen('M23.5 9V9.2', '#f58a3c', 6),
  // a transistor
  schematic: dot(18, 16, 12.5, '#ef9a4d') + pen('M2 16H12M22.5 2V9L12.5 14M12.5 18L22.5 23.5V30', INK, 2.6) + pen('M12 9V23', INK, 4) + cut('M22.8 24L19.5 17.6L15.6 24.2Z', INK),
  // the green board with a chip and golden tracks
  'circuit-board': box(1.5, 3, 29, 26, '#2f8a57', 2.5) + pen('M12 11H6.5M12 16H9L6.5 19M17 8V6.5H25.5M21.5 13H26M21.5 17L25.5 21M16 21V25H21', '#f0c04a', 2) + box(11, 8.5, 11, 12, INK, 1) + [[6.2, 10.5], [6.2, 19.5], [26, 6.8], [26.5, 13], [26, 21.5], [21.5, 25]].map(([x, y]) => dot(x, y, 2, '#f0c04a')).join(''),
  // one layer of copper: pads, holes and wide tracks
  gerber: box(1.5, 1.5, 29, 29, '#7d2b26', 2) + pen('M10 10L22 22M10 10H24M22 22V11', '#e59a58', 3.6) + dot(10, 10, 6, '#e59a58') + dot(22, 22, 6, '#e59a58') + dot(24.5, 9, 4, '#e59a58') + dot(9, 23.5, 4, '#e59a58') + dot(10, 10, 2.09, '#3d1614') + dot(22, 22, 2.09, '#3d1614') + dot(24.5, 9, 1.6, '#3d1614') + dot(9, 23.5, 1.6, '#3d1614'),
  // layers of a chip on top of each other
  'chip-layout': box(1.5, 3.5, 29, 10, '#5fb36b') + box(1.5, 18.5, 29, 10, '#edb93f') + box(12.5, 1.5, 6.5, 29, '#d9483f') + box(12.5, 3.5, 6.5, 10, '#8f2f2a') + box(12.5, 18.5, 6.5, 10, '#8f2f2a') + box(21.5, 1.5, 7.5, 29, '#4478c8') + box(3, 1.5, 7, 12, '#4478c8') + box(3, 18.5, 7, 12, '#4478c8') + [[4.7, 6.7], [23.4, 6.7], [4.7, 21.7], [23.4, 21.7]].map(([x, y]) => dot(x + 1.9, y + 1.9, 2, PAPER)).join(''),
  // the grid of an FPGA with one way through it
  vivado: box(1.5, 1.5, 29, 29, '#94c42b', 3) + [5, 13, 21].flatMap((x) => [5, 13, 21].map((y) => box(x, y, 6, 6, '#4c6f14'))).join('') + pen('M8 24V16H16V8H27', PAPER, 2.8),
  // blocks and a signal that comes back
  simulink: pen('M12 9H20M28 9H29.5V24H26M12 24H7V19', INK, 2.8) + box(1.5, 3, 11, 11.5, '#2f7fc4', 1) + cut('M17.5 1L30.5 9L17.5 17Z', '#ee8a2c') + box(10.5, 18.5, 12, 11.5, '#2f7fc4', 1) + cut('M7 14L3 19.8H11Z', INK) + cut('M22 24.2L27 20.3V28.2Z', INK),
  // the yellow triangle with a wave
  labview: cut('M4 1.5L30.5 16L4 30.5Z', '#f4c430') + cut('M4 1.5L12 5.9V26.1L4 30.5Z', '#2f6fb5') + pen('M7 16C9 9 12 9 14 16C16 23 19 23 22 16', INK, 3),
  // a solid of triangles
  stl: cut('M16 1.5L29 9L22.5 21H9.5L3 9Z', '#f2a65a') + cut('M16 1.5L3 9L9.5 21Z', '#f7c48a') + cut('M16 1.5L29 9L22.5 21Z', '#e08a3a') + cut('M3 9V23.5L9.5 21Z', '#e08a3a') + cut('M29 9V23.5L22.5 21Z', '#b8611f') + cut('M9.5 21H22.5L16 30.5Z', '#d0752a') + cut('M3 23.5L9.5 21L16 30.5Z', '#b8611f') + cut('M29 23.5L22.5 21L16 30.5Z', '#964a14'),
  // the teapot that every 3D program can draw
  mesh: ring(5.5, 16.5, 4, '#2b8f8a', 2.6) + cut('M22 15L27 9.5H31L25 25H20Z', '#2b8f8a') + cut('M9 10H23C27 16 27 23 22 27H10C5 23 5 16 9 10Z', '#3fb0a8') + cut('M9 10C11 5.5 21 5.5 23 10Z', '#2b8f8a') + dot(16, 5.3, 2.2, '#2b8f8a') + pen('M7 18H25M16 10V27M11.5 10C9.5 16 9.5 22 12 27M20.5 10C22.5 16 22.5 22 20 27', '#d9f3ee', 1.3),
  // an arrow into a chip
  firmware: pen('M3 17H29M3 22H29M3 27H29', '#9a8f80', 2.4) + box(6, 12.5, 20, 18, '#3b4a5a', 2) + cut('M12.5 1.5H19.5V13H25L16 23.5L7 13H12.5Z', '#f08a35'),
  // bits in a solid block
  elf: less(box(2, 2, 28, 28, '#46566b', 3) + pen('M22 6.5V13.5M10 18.5V25.5', '#f3c64f', 3.2) + pen('M10 6.5C13.3 6.5 13.3 13.5 10 13.5C6.7 13.5 6.7 6.5 10 6.5ZM22 18.5C25.3 18.5 25.3 25.5 22 25.5C18.7 25.5 18.7 18.5 22 18.5Z', '#f3c64f', 2.8)),
};
