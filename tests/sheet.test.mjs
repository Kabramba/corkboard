import test from 'node:test';
import assert from 'node:assert/strict';
import { toStudio, toDrawing, enlarge, resizeSheet, spills, mend, placed, heightOf, scaleOf, fitSheet, flaky } from '../src/sheet.mjs';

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
  const it = sheet({ stock: 'butter', f: [{ id: 'a', k: 'tape', x: 0.03, y: 0.04 }, { id: 'r', k: 'tape', x: 0.97, y: 0.04 }, { id: 'b', k: 'pin', x: 0.5, y: 0.5 }] }), n = { ...it, ...resizeSheet(it, 960, 300) };
  near(scaleOf(n), scaleOf(it), 1e-4); near(heightOf(n), 300, 0.1);
  for (const s of [n, { ...it, ...enlarge(it, [-300, -200, 900, 800]) }]) { // both strips stay the same distance from their corner
    near(s.f[0].x * s.w, 0.03 * it.w, 1); near((1 - s.f[1].x) * s.w, 0.03 * it.w, 1); near(s.f[1].y * heightOf(s), 0.04 * heightOf(it), 1);
  }
  near(n.f[2].x * n.w, it.f[2].x * it.w, 1);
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
test('an older picture keeps its place on a sheet that changed size', () => {
  assert.deepEqual(placed(sheet()), [0, 0, 100, 100]);
  assert.deepEqual(placed(sheet({ rect: [-10, 20, 1120, 800], shown: [-10, 20, 560, 400] })), [0, 0, 50, 50]);
  assert.deepEqual(placed(sheet({ rect: [-110, 20, 1000, 400], shown: [-10, 20, 500, 400] })), [10, 0, 50, 100]);
});

const plain = (o) => ({ x: 100, y: 200, w: 560, rot: 0, stock: 'white', rect: [0, 0, 560, 400], f: [{ id: 'p', k: 'pin', x: 0.5, y: 0.05 }], ...o });
test('a sheet that never held anything is cut to what was drawn, around its own middle', () => {
  const it = plain(), n = fitSheet(it, [100, 100, 300, 250], { fresh: true });
  assert.deepEqual(n.rect, [68, 68, 264, 214]); assert.equal(n.w, 264);
  assert.equal(n.x + n.w / 2, 380); assert.equal(n.y + (n.w * n.rect[3]) / n.rect[2] / 2, 400); assert.equal(n.f, undefined);
});
test('a dot still gets a sheet worth looking at', () => assert.deepEqual(fitSheet(plain(), [10, 10, 12, 12], { fresh: true }).rect.slice(2), [200, 140]));
test('drawing inside the sheet changes nothing', () => assert.deepEqual(fitSheet(plain(), [20, 20, 520, 380]), {}));
test('drawing past the edge grows it, and nothing is left out', () => {
  const n = fitSheet(plain(), [-300, 20, 900, 380]); assert.deepEqual(n.rect, [-332, -12, 1264, 424]);
  assert.equal(n.w, 900); // it stays a sheet: the drawing gets smaller instead
});
test('a sheet the owner made big may stay big', () => assert.equal(fitSheet(plain({ w: 1400 }), [0, 0, 2000, 900]).w, 1400));
test('a tall one is held back by its height', () => { const n = fitSheet(plain(), [0, 0, 500, 5000]); assert.ok((n.w * n.rect[3]) / n.rect[2] <= 900.01); });
test('mostly empty, it is cut to size again', () => assert.deepEqual(fitSheet(plain({ rect: [0, 0, 4000, 3000] }), [100, 100, 600, 400]).rect, [68, 68, 564, 364]));
test('a chosen part wins over everything', () => assert.deepEqual(fitSheet(plain(), [0, 0, 5000, 5000], { area: [100, 100, 500, 400], pad: 0 }).rect, [100, 100, 400, 300]));
test('an empty drawing leaves the sheet alone', () => assert.deepEqual(fitSheet(plain(), null, { fresh: true }), {}));

const xs = (c) => c.slice(8, -1).split(',').filter((p) => /^[\d.]+px [\d.]+px$/.test(p)).map((p) => p.split(' ').map(parseFloat));
test('the edge of butter paper is only just uneven', () => {
  const top = xs(flaky(12345, 600, 400)).filter(([x, y]) => y < 5 && x > 4); assert.ok(top.length > 40);
  assert.ok(Math.max(...top.map((p) => p[1])) <= 3.3); assert.ok(top.filter((p) => p[1] > 1.4).length < top.length / 3);
});
test('every sheet has its own edge, the same each time, and kept while it grows', () => {
  assert.equal(flaky(5, 600, 400), flaky(5, 600, 400)); assert.notEqual(flaky(5, 600, 400), flaky(6, 600, 400));
  const small = xs(flaky(5, 600, 400)).filter(([x, y]) => y < 5 && x > 4 && x < 560), big = xs(flaky(5, 900, 400)).filter(([x, y]) => y < 5 && x > 4 && x < 560); assert.deepEqual(small, big);
});
test('a sheet of an absurd size or without a seed does no harm', () => { for (const a of [[undefined, 90, 90], ['x', 5, 5], [-3, 1e7, 1e7]]) { const c = flaky(...a); assert.ok(c.startsWith('polygon(') && c.length < 80000 && !/NaN|undefined/.test(c)); } });
