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
/** Screen point -> drawing point, for the same view. */
export const toDrawing = (V, it, px, py) => { const c = toStudio(V, it); return [px / c.zoom - c.scrollX, py / c.zoom - c.scrollY]; };

/** Pins and tape stay at the same spot on the board when the sheet around them changes. */
const refasten = (f, from, to) => f.map((p) => ({ ...p,
  x: r3((from.x + p.x * from.w - to.x) / to.w), y: r3((from.y + p.y * from.h - to.y) / to.h) }));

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
    f: refasten(it.f, { x: X * k, y: Y * k, w: W * k, h: H * k }, { x: rect[0] * k, y: rect[1] * k, w, h }) };
}
/** Gives the sheet a new size on the board from its top left corner. The scale of the drawing stays (tracings must not shift). */
export function resizeSheet(it, w, h) {
  const k = scaleOf(it), rect = [it.rect[0], it.rect[1], w / k, h / k], from = { x: 0, y: 0, w: it.w, h: heightOf(it) };
  const top = (p) => Math.abs(p.y) < 0.2 && it.stock === 'butter'; // drafting tape keeps to its corner
  return { w: r3(w), rect: rect.map(r3), ar: r3(h / w), f: it.f.map((p) => (top(p) ? p : { ...p, x: r3((p.x * from.w) / w), y: r3((p.y * from.h) / h) })) };
}
/** True when something is drawn past the edge (by more than a pen's width). */
export const spills = (it, b) => !!b && (b[0] < it.rect[0] - 2 || b[1] < it.rect[1] - 2 || b[2] > it.rect[0] + it.rect[2] + 2 || b[3] > it.rect[1] + it.rect[3] + 2);

/** A sheet as read from a board file: numbers checked, never thrown away. */
export function mend(it) {
  const r = it.rect;
  if (!Array.isArray(r) || r.length !== 4 || !r.every(Number.isFinite) || !(r[2] > 0 && r[3] > 0)) it.rect = [0, 0, 560, 400];
  for (const k of ['src', 'still']) if (it[k] != null && !/^[0-9a-f]{20}$/.test(it[k])) it[k] = null;
  if (it.stock === 'butter') it.rot = 0;
  return it;
}
