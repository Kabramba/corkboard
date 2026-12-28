import test from 'node:test';
import assert from 'node:assert/strict';
import { toStudio, toDrawing, enlarge, resizeSheet, spills, mend, heightOf, scaleOf } from '../src/sheet.mjs';

const near = (a, b, eps = 0.02) => assert.ok(Math.abs(a - b) <= eps, `${a} is not near ${b}`);
const sheet = (o = {}) => ({ stock: 'white', x: 120, y: 80, w: 480, rot: 0, rect: [-10, 20, 560, 400], f: [{ id: 'p', k: 'pin', x: 0.5, y: 0.04 }], ...o });
// where a drawing point lies on the board, tilt included
const onBoard = (it, X, Y) => {
  const k = scaleOf(it), w = it.w, h = heightOf(it), a = (it.rot * Math.PI) / 180, dx = (X - it.rect[0]) * k - w / 2, dy = (Y - it.rect[1]) * k - h / 2;
  return [it.x + w / 2 + dx * Math.cos(a) - dy * Math.sin(a), it.y + h / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
};

test('the open drawing lies exactly over its paper, at any zoom and scale', () => {
  for (const s of [0.15, 0.7, 1, 1.37, 4]) for (const w of [120, 560, 1300]) {
    const it = sheet({ w }), V = { x: -311.5, y: 97.25, s }, c = toStudio(V, it);
    for (const [X, Y] of [[-10, 20], [550, 420], [77, 311]]) {
      const [bx, by] = onBoard(it, X, Y);
      near((X + c.scrollX) * c.zoom, V.x + s * bx, 1e-6); near((Y + c.scrollY) * c.zoom, V.y + s * by, 1e-6);
      const back = toDrawing(V, it, V.x + s * bx, V.y + s * by); near(back[0], X, 1e-6); near(back[1], Y, 1e-6);
    }
  }
});
test('enlarging moves neither the drawing nor a pin, tilted or not', () => {
  for (const rot of [0, 1.4, -23]) for (const b of [[-200, 0, 100, 100], [0, 50, 900, 700], [-300, -300, 1200, 900]]) {
    const it = sheet({ rot }), big = { ...it, ...enlarge(it, b) };
    near(scaleOf(big), scaleOf(it), 1e-4);
    for (const P of [[0, 100], [500, 300]]) { const p = onBoard(it, ...P), q = onBoard(big, ...P); near(p[0], q[0]); near(p[1], q[1]); }
    const pin = (s) => onBoard(s, s.rect[0] + s.f[0].x * s.rect[2], s.rect[1] + s.f[0].y * s.rect[3]);
    near(pin(it)[0], pin(big)[0], 0.6); near(pin(it)[1], pin(big)[1], 0.6);
    assert.equal(spills(big, b), false);
    assert.ok(big.rect[0] <= it.rect[0] && big.rect[2] >= it.rect[2]);
  }
});
test('enlarging a sheet that already fits changes nothing', () => {
  const it = sheet(), e = enlarge(it, [50, 50, 100, 100]);
  assert.deepEqual(e.rect, it.rect); near(e.x, it.x); near(e.y, it.y); near(e.w, it.w);
});
test('resizing butter paper keeps the scale and the tape in its corners', () => {
  const it = sheet({ stock: 'butter', f: [{ id: 'a', k: 'tape', x: 0.06, y: 0.02 }, { id: 'b', k: 'pin', x: 0.5, y: 0.5 }] }), n = { ...it, ...resizeSheet(it, 960, 300) };
  near(scaleOf(n), scaleOf(it), 1e-4); near(heightOf(n), 300, 0.1);
  assert.deepEqual([n.f[0].x, n.f[0].y], [0.06, 0.02]);
  near(n.f[1].x * n.w, it.f[1].x * it.w, 1);
  near(onBoard(n, 5, 30)[0], onBoard(it, 5, 30)[0]);
});
test('a stroke past the edge is noticed, a pen width is not', () => {
  assert.equal(spills(sheet(), [-11, 19, 551, 421]), false);
  assert.equal(spills(sheet(), [-40, 30, 10, 60]), true);
  assert.equal(spills(sheet(), null), false);
});
test('damaged sheets are mended, not dropped', () => {
  const it = mend({ type: 'drawing', stock: 'butter', rot: 9, w: 300, rect: [0, null, -4, 'x'], src: '../../etc', still: '0123456789abcdef0123', odd: 1 });
  assert.deepEqual(it, { type: 'drawing', stock: 'butter', rot: 0, w: 300, rect: [0, 0, 560, 400], src: null, still: '0123456789abcdef0123', odd: 1 });
});
