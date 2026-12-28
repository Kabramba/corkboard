// Pure geometry for looks (16:10 camera windows on the cork), kept free of the DOM so it can be unit-tested.
// A view is { x, y, s }: board point p shows on screen at p * s + (x, y). W and H are the screen's size.
import { clamp } from './geo.mjs';

export const RATIO = 0.625; // height / width of every look
export const MIN_W = 80, MAX_W = 40000;

export const lookRect = (l) => ({ x: l.x, y: l.y, w: l.w, h: l.w * RATIO });

/** The looks that can be shown, in order. Broken entries are passed over; they stay in the list they came from. */
export function usable(looks) {
  const seen = new Set(), num = (n, max) => Number.isFinite(n) && Math.abs(n) <= max;
  return (Array.isArray(looks) ? looks : []).filter((l) => {
    if (!l || !/^(string|number)$/.test(typeof l.id) || l.id === '' || seen.has(String(l.id))) return false;
    return num(l.x, 1e7) && num(l.y, 1e7) && num(l.w, 1e6) && l.w >= 1 && !!seen.add(String(l.id));
  });
}
/** The same list with one look moved to place `to` among the usable ones. Broken entries keep their places. */
export function reorder(looks, id, to) {
  const good = usable(looks), from = good.findIndex((l) => String(l.id) === id);
  if (from < 0) return looks;
  const order = [...good], [l] = order.splice(from, 1), mine = new Set(good);
  order.splice(clamp(to, 0, order.length), 0, l);
  return looks.map((o) => (mine.has(o) ? order.shift() : o));
}

/** The view that shows a rectangle centred and as large as possible, `pad` px clear of the screen's edges. */
export function fitView(r, W, H, { pad = 0, min = 0, max = Infinity } = {}) {
  const s = clamp(Math.min((W - 2 * pad) / r.w, (H - 2 * pad) / r.h), min, max);
  return { x: W / 2 - (r.x + r.w / 2) * s, y: H / 2 - (r.y + r.h / 2) * s, s };
}
/** The largest look inside the current view, `pad` px clear of the screen's edges. */
export function fromView(V, W, H, pad = 0) {
  const w = clamp(Math.min(W - 2 * pad, (H - 2 * pad) / RATIO) / V.s, MIN_W, MAX_W);
  return { x: (W / 2 - V.x) / V.s - w / 2, y: (H / 2 - V.y) / V.s - (w * RATIO) / 2, w };
}
/** Is all of a rectangle on screen? */
export const inView = (r, V, W, H) => r.x * V.s + V.x >= 0 && r.y * V.s + V.y >= 0
  && (r.x + r.w) * V.s + V.x <= W && (r.y + r.h) * V.s + V.y <= H;

/** Pulls a corner ('nw' 'ne' 'sw' 'se') by (dx, dy) on the board. The opposite corner stays, and so does 16:10. */
export function resizeLocked(l, corner, dx, dy) {
  const west = corner[1] === 'w', north = corner[0] === 'n';
  const grow = ((west ? -dx : dx) + (north ? -dy : dy) * RATIO) / (1 + RATIO * RATIO); // the pull along the diagonal
  const w = clamp(l.w + grow, MIN_W, MAX_W);
  return { x: west ? l.x + l.w - w : l.x, y: north ? l.y + (l.w - w) * RATIO : l.y, w };
}

/* ---------- gliding ---------- */
// While gliding, a view is its middle on the board (cx, cy) and how much board it spans (w).
const toCam = (v, W, H) => ({ cx: (W / 2 - v.x) / v.s, cy: (H / 2 - v.y) / v.s, w: W / v.s });
const toView = (c, W, H) => { const s = W / c.w; return { x: W / 2 - c.cx * s, y: H / 2 - c.cy * s, s }; };
export const smooth = (t) => t * t * (3 - 2 * t);

const RHO = 1.2; // how far a glide zooms out on its way: higher is further
/** The path from view a to view b: out a little, across, and in again (van Wijk & Nuij, "Smooth and
 *  efficient zooming and panning"). `at(t)` takes the share of the time that has passed, 0 to 1. */
export function glide(a, b, W, H) {
  const A = toCam(a, W, H), B = toCam(b, W, H), dx = B.cx - A.cx, dy = B.cy - A.cy, d = Math.hypot(dx, dy);
  const zoom = Math.log(B.w / A.w), near = Math.min(A.w, B.w);
  if ((d / near) * W < 0.5 && Math.abs(zoom) * W < 0.5) return { ms: 0, at: () => ({ ...b }) }; // already there
  let len, cam;
  if (d < near * 1e-4) { // straight in or out
    len = Math.abs(zoom) / RHO;
    cam = (p) => ({ w: A.w * Math.exp(zoom * p), k: p });
  } else {
    const r2 = RHO * RHO, bend = (w, sign) => -Math.asinh((B.w ** 2 - A.w ** 2 + sign * (r2 * d) ** 2) / (2 * w * r2 * d));
    const r0 = bend(A.w, 1), r1 = bend(B.w, -1), c0 = Math.cosh(r0), s0 = Math.sinh(r0);
    len = (r1 - r0) / RHO;
    cam = (p) => { const r = r0 + (r1 - r0) * p; return { w: (A.w * c0) / Math.cosh(r), k: (A.w * (c0 * Math.tanh(r) - s0)) / (r2 * d) }; };
  }
  return {
    ms: clamp(450 + 350 * len, 600, 1600),
    at(t) {
      if (t <= 0) return { ...a };
      if (t >= 1) return { ...b };
      const { w, k } = cam(smooth(t));
      return toView({ cx: A.cx + dx * k, cy: A.cy + dy * k, w }, W, H);
    },
  };
}
/** Part way (k from 0 to 1) between two views: hands one glide over to the next without a jolt. */
export function blend(a, b, k, W, H) {
  const A = toCam(a, W, H), B = toCam(b, W, H);
  return toView({ cx: A.cx + (B.cx - A.cx) * k, cy: A.cy + (B.cy - A.cy) * k, w: A.w * (B.w / A.w) ** k }, W, H);
}
