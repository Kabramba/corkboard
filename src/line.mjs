// Where everything on a timeline goes: days to places along the line, names into rows above and below it. No page in here.
import { num, fromNum } from './days.mjs';

const GAP = 36, R = 15.5, ROW = 40, SIDE = 80, EDGE = 14, ROWS = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** How wide a timeline wants to be for this many points. */
export const roomFor = (n) => SIDE * 2 + Math.max(0, n - 1) * 31;

/** Moves points apart to at least `gap` while each group stays centred on where it belongs. */
function spread(ideal, gap, x0, x1) {
  const groups = []; // [sum, count] of ideal places, each with the gaps before it taken off
  ideal.forEach((x, i) => {
    groups.push([x - i * gap, 1]);
    for (let g; (g = groups.at(-2)) && g[0] / g[1] > groups.at(-1)[0] / groups.at(-1)[1];) { const [s, n] = groups.pop(); g[0] += s; g[1] += n; }
  });
  const out = [], most = Math.max(x0, x1 - (ideal.length - 1) * gap);
  for (const [s, n] of groups) for (let i = 0; i < n; i++) out.push(clamp(s / n, x0, most) + out.length * gap);
  return out;
}

/**
 * points: { id, day, last (when it takes several days), wide (px of its name), up (its card is above the line), box (a to-do, its pin is beside the box) }
 * keep: [{ x, above }] places where the paper has pins of its own.
 * Answers with x for every point and, for its name: tx (middle), above, row (0 is nearest) and wide (0: no room for it).
 */
export function layout({ points, w, today, show = 'all', keep = [] }) {
  const t = num(today), all = points.map((p) => ({ ...p, n: num(p.day) })).sort((a, b) => a.n - b.n);
  const on = show === 'today' ? all.filter((p) => p.n >= t || (p.last && num(p.last) >= t)) : all, before = all.length - on.length;
  let lo = on[0]?.n ?? t, hi = on.at(-1)?.n ?? t + 30;
  const reach = Math.max(10, (hi - lo) * .6); // today is on it unless that would squeeze everything else
  if (t < lo && lo - t <= reach) lo = t;
  if (t > hi && t - hi <= reach) hi = t;
  if (lo === hi) { lo -= 7; hi += 7; }
  const x0 = SIDE + (before ? 40 : 0), x1 = w - SIDE, place = (n) => x0 + ((n - lo) / (hi - lo)) * (x1 - x0);
  const gap = Math.min(GAP, (x1 - x0) / Math.max(1, on.length - 1)), r = clamp(gap / 2 - 2.2, 5, R), now = t >= lo && t <= hi ? place(t) : null;
  spread(on.map((p) => place(p.n)), gap, x0, x1).forEach((x, i) => { on[i].x = x; });
  const used = [true, false].map((above) => {
    const mine = on.filter((p) => !p.up === above), want = mine.map((p) => p.wide);
    const pins = on.filter((p) => p.box && !!p.up === above).map((p) => [p.x - r, p.x + r]);
    if (!above && now !== null) pins.push([now - 3, now + 44]); // the word "today"
    const own = keep.filter((k) => k.above === above).map((k) => [k.x - 9, k.x + 9]);
    for (const most of [Infinity, 170, 130, 100, 76, 54, 0]) {
      const rows = Array.from({ length: ROWS }, (_, i) => (i ? [...own] : [...own, ...pins]));
      const fits = mine.every((p, i) => {
        p.above = above; p.row = 0; p.wide = Math.min(want[i], most, w - 2 * EDGE); p.tx = clamp(p.x, EDGE + p.wide / 2, w - EDGE - p.wide / 2);
        if (!most) return true;
        const half = p.wide / 2, mid = p.tx, far = Math.min(40, half * .6), free = (row, x) => x >= EDGE + half && x <= w - EDGE - half && row.every(([c, d]) => x + half + 7 <= c || x - half - 7 >= d);
        for (const [n, row] of rows.entries()) { // where it belongs, or a little beside that
          const x = [mid, ...row.flatMap(([c, d]) => [d + half + 7, c - half - 7]).filter((v) => Math.abs(v - mid) <= far).sort((u, v) => Math.abs(u - mid) - Math.abs(v - mid))].find((v) => free(row, v));
          if (x !== undefined) { p.tx = x; p.row = n; row.push([x - half, x + half]); return true; }
        }
        return false;
      });
      if (fits) break;
    }
    return Math.max(1, ...mine.map((p) => p.row + 1));
  });
  const y = 30 + used[0] * ROW;
  return { w, h: y + 30 + used[1] * ROW, y, x0, x1, lo, hi, r, now, before, points: on };
}
/** The day at a place along the line, also past its ends. */
export const dayAt = (l, x) => fromNum(Math.round(l.lo + ((x - l.x0) / (l.x1 - l.x0)) * (l.hi - l.lo)));
