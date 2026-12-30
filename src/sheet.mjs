// Where a sheet of drawing paper lies on the board, and where that is in drawing coordinates.
// A sheet stores rect = [X, Y, W, H] (its area in the drawing) and its width w on the board; the rest follows.
export const PAD = 24;
const r3 = (n) => +n.toFixed(3);
export const scaleOf = (it) => it.w / it.rect[2];
export const heightOf = (it) => (it.w * it.rect[3]) / it.rect[2];

/** The view an open drawing needs so that its sheet lies exactly over the paper. The sheet is straight while open. */
export function toStudio(V, it) {
  const k = scaleOf(it), zoom = V.s * k;
  return { scrollX: (V.x + V.s * it.x) / zoom - it.rect[0], scrollY: (V.y + V.s * it.y) / zoom - it.rect[1], zoom };
}
/** The other way round: where the board has to be when it is the drawing that moves. */
export function toBoard(c, it) {
  const s = c.zoom / scaleOf(it);
  return { s, x: (c.scrollX + it.rect[0]) * c.zoom - s * it.x, y: (c.scrollY + it.rect[1]) * c.zoom - s * it.y };
}
/** Screen point -> drawing point, for the same view. */
export const toDrawing = (V, it, px, py) => { const c = toStudio(V, it); return [px / c.zoom - c.scrollX, py / c.zoom - c.scrollY]; };

/** When a sheet changes size, pins stay at the same spot on the board. Drafting tape keeps to its corner instead. */
const refasten = (f, from, to, butter) => f.map((p) => {
  const tape = butter && p.k === 'tape', right = tape && p.x > 0.5, low = tape && p.y > 0.5;
  const x = right ? to.w - (1 - p.x) * from.w : p.x * from.w + (tape ? 0 : from.x - to.x);
  const y = low ? to.h - (1 - p.y) * from.h : p.y * from.h + (tape ? 0 : from.y - to.y);
  return { ...p, x: r3(x / to.w), y: r3(y / to.h) };
});

/** Grows the sheet until everything drawn fits, without moving the drawing, the scale or a pin. Never shrinks. */
export function enlarge(it, [X0, Y0, X1, Y1], pad = PAD) {
  const [X, Y, W, H] = it.rect, k = scaleOf(it);
  const nx = Math.min(X, Math.floor(X0 - pad)), ny = Math.min(Y, Math.floor(Y0 - pad));
  const fx = X0 < X ? nx : X, fy = Y0 < Y ? ny : Y;
  const ex = X1 > X + W ? Math.ceil(X1 + pad) : X + W, ey = Y1 > Y + H ? Math.ceil(Y1 + pad) : Y + H;
  const rect = [fx, fy, ex - fx, ey - fy];
  // A turned sheet turns about its middle, so the middle is moved along the tilt to keep the drawing still.
  const w = rect[2] * k, h = rect[3] * k, a = ((it.rot || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
  const dx = ((rect[0] + rect[2] / 2) - (X + W / 2)) * k, dy = ((rect[1] + rect[3] / 2) - (Y + H / 2)) * k;
  const cx = it.x + it.w / 2 + dx * co - dy * si, cy = it.y + heightOf(it) / 2 + dx * si + dy * co;
  return { x: r3(cx - w / 2), y: r3(cy - h / 2), w: r3(w), rect, ar: r3(rect[3] / rect[2]),
    f: refasten(it.f, { x: X * k, y: Y * k, w: W * k, h: H * k }, { x: rect[0] * k, y: rect[1] * k, w, h }, it.stock === 'butter') };
}
/**
 * What a diagram's sheet becomes after drawing in the full window: everything drawn plus a margin, or just `area` when the owner chose one.
 * A sheet that never held anything is cut to size; later it grows as needed and is only cut again when most of it stands empty.
 * Its middle stays where it hangs, pins keep their place on it, and it never outgrows `most` on the board unless it already had.
 */
export function fitSheet(it, b, { fresh = false, area = null, most = 900, pad = 32, least = [200, 140] } = {}) {
  if (!b && !area) return {};
  const [X, Y, W, H] = it.rect, [x0, y0, x1, y1] = area || b;
  let l = Math.floor(x0 - pad), t = Math.floor(y0 - pad), r = Math.ceil(x1 + pad), d = Math.ceil(y1 + pad);
  if (!area && !fresh && (r - l) * (d - t) > 0.4 * W * H) {
    if (!spills(it, b)) return {};
    l = Math.min(l, X); t = Math.min(t, Y); r = Math.max(r, X + W); d = Math.max(d, Y + H);
  }
  const wide = Math.max(0, least[0] - (r - l)) / 2, high = Math.max(0, least[1] - (d - t)) / 2;
  const rect = [l - wide, t - high, r - l + 2 * wide, d - t + 2 * high], h0 = heightOf(it);
  const k = Math.min(scaleOf(it), Math.max(most, it.w) / rect[2], Math.max(most, h0) / rect[3]), w = rect[2] * k, h = rect[3] * k;
  return { rect, x: r3(it.x + (it.w - w) / 2), y: r3(it.y + (h0 - h) / 2), w: r3(w), ar: r3(rect[3] / rect[2]) };
}
/** Gives the sheet a new size on the board from its top left corner. The scale of the drawing stays (tracings must not shift). */
export function resizeSheet(it, w, h) {
  const k = scaleOf(it), rect = [it.rect[0], it.rect[1], r3(w / k), r3(h / k)];
  return { w: r3(w), rect, ar: r3(h / w), f: refasten(it.f, { x: 0, y: 0, w: it.w, h: heightOf(it) }, { x: 0, y: 0, w, h }, it.stock === 'butter') };
}
/** True when something is drawn past the edge (by more than a pen's width). */
export const spills = (it, b) => !!b && (b[0] < it.rect[0] - 2 || b[1] < it.rect[1] - 2 || b[2] > it.rect[0] + it.rect[2] + 2 || b[3] > it.rect[1] + it.rect[3] + 2);

/** A sheet as read from a board file: numbers checked, never thrown away. */
export function mend(it) {
  const r = it.rect;
  if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isFinite) || !(r[2] > 0 && r[3] > 0)) it.rect = [0, 0, 560, 400];
  if (it.shown && !(Array.isArray(it.shown) && it.shown.length === 4 && it.shown.every(Number.isFinite) && it.shown[2] > 0 && it.shown[3] > 0)) delete it.shown;
  for (const k of ['src', 'still', 'sharp']) if (it[k] != null && !/^[0-9a-f]{20}$/.test(it[k])) it[k] = null;
  if (it.over && !(Array.isArray(it.over) && it.over.length === 4 && it.over.every(Number.isFinite))) delete it.over;
  if (it.stock === 'butter') it.rot = 0;
  return it;
}
/** Where a picture made for the area `shown` lies on the sheet now, in percent: [left, top, width, height]. */
export const placed = (it) => {
  const [X, Y, W, H] = it.rect, [x, y, w, h] = it.shown || it.rect;
  return [((x - X) / W) * 100, ((y - Y) / H) * 100, (w / W) * 100, (h / H) * 100].map(r3);
};

/** The dried-out edge of a sheet of butter paper, as a clip-path: hardly uneven, with a tiny flake missing here and there. Every sheet has its own,
 *  and it stays the same while the sheet is made bigger, because each side is walked from the top left. */
export function flaky(seed, w, h) {
  const side = (n, long) => {
    let s = (Math.abs(+seed || 0) + n * 7919) % 2147483646 + 1; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, k = Math.max(1, long / 2500), pts = [];
    for (let at = 3 + r() * 5; at < long - 3; at += (3 + r() * 8) * k) {
      if (r() > .16) { pts.push([at, r() * 1.1]); continue; }
      const wide = 3 + r() * 6, deep = 1.5 + r() * 1.7; // a flake that has come off: steep on one side, ragged on the other
      if (at + wide > long - 3) break;
      pts.push([at, .3], [at + .8, deep], [at + wide * .6, deep * (.5 + r() * .5)], [at + wide, .2]); at += wide;
    }
    return pts.map(([a, d]) => [a.toFixed(1), d.toFixed(1)]);
  };
  const [top, right, bottom, left] = [side(1, w), side(2, h), side(3, w), side(4, h)];
  return `polygon(${['0.6px 0.5px', ...top.map(([a, d]) => `${a}px ${d}px`), 'calc(100% - 0.7px) 0.4px', ...right.map(([a, d]) => `calc(100% - ${d}px) ${a}px`), 'calc(100% - 0.4px) calc(100% - 0.8px)',
    ...bottom.reverse().map(([a, d]) => `${a}px calc(100% - ${d}px)`), '0.8px calc(100% - 0.5px)', ...left.reverse().map(([a, d]) => `${d}px ${a}px`)].join()})`;
}
