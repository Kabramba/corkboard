// What the icons are made of. An icon is the familiar one of its program or language, cut out of paper by hand: the right shape and the right
// colours, but no line quite straight and no corner quite where a ruler would put it. `wonk` does that, so that all of them come from one hand.
// Each is drawn in a square of 32 x 32. Where it goes on its background is up to backs.mjs. Paths use capital letters only: M L H V C Q Z.
export const INK = '#4a3d33', PAPER = '#fffdf6';

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 2001) / 1000 - 1; };
const n = (v) => String(+v.toFixed(1));
/** The same path, as a hand with scissors would cut it. The same point always moves the same way, so shapes that touch still touch. */
export function wonk(d, by = .6) {
  const at = (x, y) => [x + by * hash(`${x},${y}`), y + by * hash(`${y};${x}`)], out = []; let x = 0, y = 0, sx = 0, sy = 0;
  const to = (a, b) => { // a straight cut bows a little
    const [p, q] = at(x, y), [r, s] = at(a, b), len = Math.hypot(a - x, b - y), bow = Math.min(.06 * len, 1) * hash(`${x} ${y} ${a} ${b}`);
    out.push(len < 2 ? `L${n(r)} ${n(s)}` : `Q${n((p + r) / 2 - (b - y) / len * bow)} ${n((q + s) / 2 + (a - x) / len * bow)} ${n(r)} ${n(s)}`); x = a; y = b;
  };
  for (const [, c, rest] of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
    if (c === 'Z') { if (x !== sx || y !== sy) to(sx, sy); out.push('Z'); }
    else if (c === 'H') for (const a of v) to(a, y); else if (c === 'V') for (const b of v) to(x, b);
    else if (c === 'L') for (let i = 0; i < v.length; i += 2) to(v[i], v[i + 1]);
    else if (c === 'M') { [x, y] = v; sx = x; sy = y; out.push('M' + at(x, y).map(n).join(' ')); for (let i = 2; i < v.length; i += 2) to(v[i], v[i + 1]); }
    else { const k = c === 'C' ? 6 : 4; for (let i = 0; i < v.length; i += k) { const s = v.slice(i, i + k), p = []; for (let j = 0; j < k; j += 2) p.push(...at(s[j], s[j + 1])); out.push(c + p.map(n).join(' ')); x = s[k - 2]; y = s[k - 1]; } }
  }
  return out.join('');
}
const round = (x, y, rx, ry = rx) => { const k = .5523; return `M${x} ${y - ry}C${x + k * rx} ${y - ry} ${x + rx} ${y - k * ry} ${x + rx} ${y}C${x + rx} ${y + k * ry} ${x + k * rx} ${y + ry} ${x} ${y + ry}C${x - k * rx} ${y + ry} ${x - rx} ${y + k * ry} ${x - rx} ${y}C${x - rx} ${y - k * ry} ${x - k * rx} ${y - ry} ${x} ${y - ry}Z`; };
const sq = (x, y, w, h, r) => (r ? `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`);

/** A flat shape cut out of paper. */
export const cut = (d, c) => `<path d="${wonk(d)}" fill="${c}"/>`;
/** A stroke of a thick pen: letters, thin parts. */
export const pen = (d, c = INK, w = 2.4) => `<path d="${wonk(d)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const dot = (x, y, r, c = INK) => (r < 2.1 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>` : cut(round(x, y, r), c));
export const oval = (x, y, rx, ry, c) => cut(round(x, y, rx, ry), c);
export const ring = (x, y, r, c = INK, w = 2.4) => pen(round(x, y, r), c, w);
export const box = (x, y, w, h, c, r = 0) => cut(sq(x, y, w, h, r), c);
/** Shapes turned by some degrees around a point, by itself the middle. */
export const turn = (deg, shapes, x = 16, y = 16) => `<g transform="rotate(${deg} ${x} ${y})">${shapes}</g>`;
/** The same, a little smaller around the middle: for what fills its whole square, so that it does not touch the edges of its background. */
export const less = (shapes, by = .86) => `<g transform="translate(${+(16 - 16 * by).toFixed(2)} ${+(16 - 16 * by).toFixed(2)}) scale(${by})">${shapes}</g>`;
