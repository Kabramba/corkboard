import { INK, PAPER, cut, pen, dot, oval, box, turn } from './kit.mjs';

const cog = (x, y, r, teeth, c) => Array.from({ length: teeth }, (_, i) => turn(i * 360 / teeth, box(x - r * .22, y - r, r * .44, r, c), x, y)).join('') + dot(x, y, r * .76, c);

export default {
  // the dark terminal window with its prompt
  shell: box(1, 3, 30, 26, '#2f3338', 3) + cut('M1 9.500V6Q1 3 4 3H28Q31 3 31 6V9.500Z', '#6a727a') + dot(5.3, 6.3, 1.3, '#e8705a') + dot(9.5, 6.3, 1.3, '#f0c04a') + dot(13.7, 6.3, 1.3, '#6fbf73') + pen('M6.500 14L12.500 19L6.500 24', PAPER, 3) + pen('M16 24H25', '#6fbf73', 3),
  // a light window of Windows with two cogs at work
  batch: box(1, 3, 30, 26, '#cfdfec', 1.5) + box(1, 3, 30, 6.5, '#3b86c8', 1.5) + pen('M25 4.800L27.600 7.400M27.600 4.800L25 7.400', PAPER, 1.4) + cog(11, 18.5, 7.8, 8, '#56636f') + dot(11, 18.5, 2.05, '#cfdfec') + cog(24, 22, 5.4, 7, '#7b8fa1') + dot(24, 22, 1.6, '#cfdfec'),
  // the slanted blue tile with its prompt
  powershell: cut('M9 4H29.500Q31.500 4 31 6L26 26Q25.500 28 23.500 28H2.500Q.5 28 1 26L6 6Q6.500 4 9 4Z', '#2f6db0') + pen('M11 9.500L17.500 15.500L8 22.500', PAPER, 3.2) + pen('M16.500 22.500H22.500', PAPER, 3.2),
  // the triangle of three parts
  cmake: cut('M15.500 1.500L1 29L16.500 16.500Z', '#2f6fb8') + cut('M16.500 1.500L31 30.500L19.500 25.500Z', '#d2402f') + cut('M1 30.500L12 21.500L27.500 30.500Z', '#4fa04a') + cut('M16.500 18L18 24.300L13.300 21Z', '#c9ccd0'),
  // two links of a chain
  linker: turn(-45, pen('M4.500 10.500H13.500Q19 10.500 19 16Q19 21.500 13.500 21.500H4.500Q-1 21.500 -1 16Q-1 10.500 4.500 10.500Z', '#7d8c9a', 3.6) + pen('M18.500 10.500H27.500Q33 10.500 33 16Q33 21.500 27.500 21.500H18.500Q13 21.500 13 16Q13 10.500 18.500 10.500Z', '#3f6f9f', 3.6) + pen('M10 21.500H13.500Q19 21.500 19 16', '#7d8c9a', 3.6)),
  // a mesh of finite elements, from cold to hot
  simulation: [['6 3L17 2L11 15', '#5fb08a'], ['17 2L21 17L11 15', '#f0c945'], ['17 2L28 4L21 17', '#e88a35'], ['28 4L30.500 16L21 17', '#d2402f'], ['6 3L11 15L1.500 16', '#4a94c4'], ['1.500 16L11 15L6 29', '#3566ad'], ['11 15L17 30L6 29', '#4a94c4'], ['11 15L21 17L17 30', '#5fb08a'], ['21 17L27 28L17 30', '#f0c945'], ['21 17L30.500 16L27 28', '#e88a35']].map(([d, c]) => cut(`M${d}Z`, c)).join('') + pen('M6 3L11 15L17 2L21 17L28 4M1.500 16L11 15L21 17L30.500 16M6 29L11 15L17 30L21 17L27 28', PAPER, 1.3),
  // the nozzle of a 3D printer and the layers it lays down
  gcode: box(10.5, 1, 15, 8, '#6b747d', 1) + cut('M12 9H24V12.500L20 18H16L12 12.500Z', '#d9a63c') + pen('M3 29.500H29M3 25.200H29M3 20.900H18', '#e0673a', 3),
  // a chip and the parts that hang on it
  devicetree: pen('M8 10V26.500H20M8 15.500H20', '#c08a3e', 2.6) + pen('M1.800 4.500H15.500M1.800 9H15.500', '#c08a3e', 2) + box(3.5, 1, 10, 11.5, '#2f7a5b', 1) + box(18, 10.5, 12.5, 8.5, '#5aa583', 1.5) + box(18, 22, 12.5, 8.5, '#5aa583', 1.5),
  // what came in and what went out
  diff: pen('M16 3V19M7 11H25', '#3f9a55', 5) + pen('M7 28H25', '#d2402f', 5),
  // the lettering of TeX, with its E let down
  latex: pen('M2 7H11.500M6.700 7V22M18.500 12.500H12.500V26.500H18.500M12.500 19.500H17.500M20.500 7L30 22M30 7L20.500 22', '#1f7a78', 2.9),
  // the orange shield with a 5
  html: cut('M2.500 1.500H29.500L27 26.500L16 30.500L5 26.500Z', '#dd5a2b') + cut('M16 1.500H29.500L27 26.500L16 30.500Z', '#ee7a42') + pen('M22 8H10.500L11.300 15H21.300L20.500 22.500L16 24.200L11.700 22.500L11.500 20.500', PAPER, 3),
  // the membrane with its peak
  matlab: cut('M1 19.500L11 15L15.500 18.500L8.500 24Z', '#4fa3d8') + cut('M11 15C15 13 17 6 20.500 1.500C19.500 10 18 15 15.500 18.500Z', '#2c6da8') + cut('M20.500 1.500C19 13 14.500 20 8.500 24C11 24 12.500 27.500 14 30.500C19 28 21 20 20.500 1.500Z', '#b23a22') + cut('M20.500 1.500C24.500 6 27 19 31 25.500C26.500 22.500 23 23.500 20 26.500C18 28.500 16 30.500 14 30.500C18.500 24 20 13 20.500 1.500Z', '#ee8a35'),
  // the planet of two crescents with its three moons
  jupyter: cut('M3 14C5 7 10 3.500 16 3.500C22 3.500 27 7 29 14C25.500 11 21 9.800 16 9.800C11 9.800 6.500 11 3 14Z', '#ee7d30') + cut('M3 18.500C5 25.500 10 29 16 29C22 29 27 25.500 29 18.500C25.500 21.500 21 22.700 16 22.700C11 22.700 6.500 21.500 3 18.500Z', '#ee7d30') + dot(27, 3.8, 1.8, '#75706c') + dot(4.5, 5.8, 1.3, '#75706c') + dot(5.5, 28, 2.09, '#75706c'),
  // a source and a resistor in one circuit
  spice: pen('M9 8V3H24V7M9 23V29H24V25', '#3f6596', 2.6) + pen('M24 7L28.500 9L19.500 12.500L28.500 16L19.500 19.500L28.500 23L24 25', '#c4402f', 2.6) + dot(9.1, 16.7, 7.6, '#3f6596') + pen('M4.800 17C6 12 8.500 12.500 9.200 16.500C10 20.500 12.500 21 13.600 16.500', PAPER, 2.3),
  // a yellow block with a cylinder cut out of it, green where it was cut
  openscad: cut('M16 1.500L30 8.500L16 16L2 8.500Z', '#f9df6e') + cut('M2 8.500L16 16V31L2 23.500Z', '#edc12f') + cut('M30 8.500L16 16V31L30 23.500Z', '#cf9a26') + oval(16, 8.6, 7.6, 4, '#86b84a') + cut('M9.500 10.500C12 7.500 20 7.500 22.500 10.500C20 13.500 12 13.500 9.500 10.500Z', '#4f7a2c'),
  // an actor tied to a class
  plantuml: dot(5.9, 6.3, 4.5, '#a3214a') + pen('M6.200 10.500V20M1.800 14.500H16M6.200 20L2 29M6.200 20L11 29', '#a3214a', 2.6) + box(16, 3, 14, 24, '#f7dc6a', 1) + pen('M16 3H30V27H16ZM17 10.500H29', '#a3214a', 2.4) + pen('M20 16H26M20 21H25', '#a3214a', 2),
  // the pink tile with the tail of a mermaid
  mermaid: box(1.5, 1.5, 29, 29, '#ea4577', 5) + cut('M5.500 8C11 7.500 14.500 10.500 16 14.500C17.500 10.500 21 7.500 26.500 8C27 14 23 16.500 20.500 18.500C19.300 19.700 19.200 21 19.200 24.500H12.800C12.800 21 12.700 19.700 11.500 18.500C9 16.500 5 14 5.500 8Z', PAPER),
  // round nodes with arrows between them
  graphviz: pen('M8 7.500L20 11M8 7.500L9.500 19M25 13L15.500 21', INK, 2.2) + cut('M17 7.500L21.500 11.700L15.500 13.300ZM6 16.500L12.800 15.800L10 21.500ZM19.500 21.500L14 23L15.500 16.800Z', INK) + dot(8.8, 7.8, 6.1, '#4b97c9') + dot(24.8, 12.6, 5.8, '#8cc3e4') + dot(10.7, 25.4, 5.6, '#8cc3e4'),
  // a cog and the hammer that builds
  make: cog(19, 18.5, 12, 9, '#9aa1a8') + turn(-45, box(14, 9, 4.6, 24, '#b9783c', 1.5) + cut('M8 3H21L25 6.500V9.500H8Z', INK)),
  // the whale with its load
  docker: cut('M.8 17H25C24.500 14.500 25 12.500 26.500 11C28 12 28.600 13.300 28.700 14.500C30 14.300 31 14.600 31.500 15.200C30.600 17.300 29 18 27 18C24.500 25.500 19 29 12 29C4.500 29 .8 24.500 .8 17Z', '#2f8fd6') + cut('M3 11.800H7.500V16H3ZM8.700 11.800H13.200V16H8.700ZM14.400 11.800H18.900V16H14.400ZM20.100 11.800H24.300V16H20.100ZM8.700 6.500H13.200V10.700H8.700ZM14.400 6.500H18.900V10.700H14.400ZM14 1.200H18.500V5.400H14Z', '#2f8fd6') + dot(8, 21.5, 1.4, PAPER),
  // the orange square on its corner, with a branch
  git: turn(45, box(5.3, 5.3, 21.4, 21.4, '#e5532f', 2.2)) + pen('M11.500 6.500L15.500 10.500V22.500M15.500 10.500L21.500 16.500', PAPER, 2.2) + dot(15.5, 10.5, 2.09, PAPER) + dot(15.5, 22.5, 2.09, PAPER) + dot(21.5, 16.5, 2.09, PAPER),
};
