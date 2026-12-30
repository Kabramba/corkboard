// What every emblem is made of: a few flat shapes of cut paper in shared colours. How to draw one is in docs/DESIGN.md, under "File icons".
// An emblem lives in x 14..45, y 7..33, around 29.5, 20. Right of 36 it starts below y 14: the sheet's folded corner is there.
export const INK = '#5b4a3c', PAPER = '#fffdf6', CREAM = '#f1e4c8', SAND = '#dcc08f', BROWN = '#9a6b42', GREY = '#8f8a84', MIST = '#d5d1ca',
  RED = '#cf4f3f', PINK = '#e58aa5', BLUSH = '#f8cfd6', ORANGE = '#e2853b', PEACH = '#fad0a5', YELLOW = '#f0bf45', LEMON = '#fae7a3',
  GREEN = '#5c9b5d', MINT = '#c3e2bb', TEAL = '#38918c', AQUA = '#b5dfda', BLUE = '#437fc0', SKY = '#bbdaf3', NAVY = '#36527a', PURPLE = '#8265b8', LILAC = '#d8cbf0';

/** A flat shape. */
export const cut = (d, c) => `<path d="${d}" fill="${c}"/>`;
/** A line, for details only. */
export const line = (d, c = INK, w = 1.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const dot = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const ring = (x, y, r, c = INK, w = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
export const oval = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
export const box = (x, y, w, h, c, r = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
/** Shapes turned by some degrees around a point, by itself the middle. */
export const turn = (deg, shapes, x = 29.5, y = 20) => `<g transform="rotate(${deg} ${x} ${y})">${shapes}</g>`;
