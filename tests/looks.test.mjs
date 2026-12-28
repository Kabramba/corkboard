import test from 'node:test';
import assert from 'node:assert/strict';
import { RATIO, MIN_W, MAX_W, lookRect, usable, reorder, fitView, fromView, inView, resizeLocked, glide, blend } from '../src/looks.mjs';

const near = (a, b, eps = 1e-6, note = '') => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b} ${note}`);
const SCREENS = [[1648, 1030], [1920, 1080], [1280, 1024], [3440, 1440], [720, 480], [900, 1600]];
// the furthest any screen corner moves between two views, in px
const off = (a, b, W, H) => Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) =>
  Math.hypot(((x - a.x) / a.s) * b.s + b.x - x, ((y - a.y) / a.s) * b.s + b.y - y)));
const same = (a, b, W, H, eps, note) => assert.ok(off(a, b, W, H) <= eps, `${JSON.stringify(a)} vs ${JSON.stringify(b)}: ${off(a, b, W, H)} px ${note || ''}`);
let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((b - a) * seed) / 2147483647; };
const rndView = (W, H) => { const s = Math.exp(rnd(Math.log(0.02), Math.log(20))); return { x: W / 2 - rnd(-9000, 9000) * s, y: H / 2 - rnd(-9000, 9000) * s, s }; };

test('a look is 16:10', () => {
  const r = lookRect({ x: 5, y: -8, w: 320 });
  assert.deepEqual(r, { x: 5, y: -8, w: 320, h: 200 });
});
test('fitView centres the look and fills the screen one way', () => {
  for (const [W, H] of SCREENS) for (const l of [{ x: 0, y: 0, w: 80 }, { x: -4000, y: 912.5, w: 40000 }, { x: 33, y: -71, w: 777 }]) {
    const r = lookRect(l), v = fitView(r, W, H), x0 = r.x * v.s + v.x, y0 = r.y * v.s + v.y, w = r.w * v.s, h = r.h * v.s;
    near(x0 + w / 2, W / 2, 1e-6); near(y0 + h / 2, H / 2, 1e-6);
    near(Math.min(W - w, H - h), 0, 1e-6, 'one side touches');
    assert.ok(w <= W + 1e-6 && h <= H + 1e-6, 'nothing is cut off');
  }
});
test('fitView keeps to the limits it is given, still centred', () => {
  const v = fitView({ x: 100, y: 100, w: 80, h: 50 }, 1600, 1000, { pad: 40, min: 0.15, max: 4 });
  assert.equal(v.s, 4); near(140 * v.s + v.x, 800); near(125 * v.s + v.y, 500);
});
test('fitView and fromView undo each other', () => {
  for (const [W, H] of SCREENS) for (const V of [{ x: 0, y: 0, s: 1 }, { x: -812.4, y: 93.1, s: 0.15 }, { x: 4410, y: -2999, s: 4 }]) {
    same(fitView(lookRect(fromView(V, W, H)), W, H), V, W, H, 0.5);
  }
  const l = { x: -120, y: 44, w: 903 }, back = fromView(fitView(lookRect(l), 1920, 1080), 1920, 1080);
  for (const k of ['x', 'y', 'w']) near(back[k], l[k], 1e-6);
});
test('a new look sits inside the current view with a margin', () => {
  for (const [W, H] of SCREENS) {
    const V = { x: 210, y: -95, s: 0.8 }, r = lookRect(fromView(V, W, H, 40));
    assert.ok(inView(r, V, W, H));
    const gap = [r.x * V.s + V.x, r.y * V.s + V.y, W - (r.x + r.w) * V.s - V.x, H - (r.y + r.h) * V.s - V.y];
    near(Math.min(...gap), 40, 1e-6);
  }
});
test('resizing holds 16:10 and the opposite corner', () => {
  const l = { x: 100, y: 200, w: 480 }, R = l.x + l.w, B = l.y + l.w * RATIO;
  for (const c of ['nw', 'ne', 'sw', 'se']) for (const [dx, dy] of [[60, 10], [-90, 35], [0, -44], [9999, 9999], [-9999, 9999], [1e7, -1e7]]) {
    const n = resizeLocked(l, c, dx, dy);
    assert.ok(n.w >= MIN_W && n.w <= MAX_W);
    near(c[1] === 'w' ? n.x + n.w : n.x, c[1] === 'w' ? R : l.x, 1e-6);
    near(c[0] === 'n' ? n.y + n.w * RATIO : n.y, c[0] === 'n' ? B : l.y, 1e-6);
  }
  assert.deepEqual(resizeLocked(l, 'se', 0, 0), l);
  near(resizeLocked(l, 'se', 160, 100).w, 640); near(resizeLocked(l, 'nw', 160, 100).w, 320); // along the diagonal: the corner follows the pointer
});
test('broken looks are passed over, never dropped', () => {
  const a = { id: 'a', name: 'A', x: 0, y: 0, w: 300 }, b = { id: 'b', x: 5, y: 5, w: 200 }, c = { id: 3, x: 1, y: 1, w: 100 };
  const bad = [null, 7, 'x', {}, { id: 'n', x: NaN, y: 0, w: 5 }, { id: 'w', x: 0, y: 0, w: 0 }, { id: 'm', x: 0, y: 0, w: -40 },
    { id: 's', x: '1', y: 0, w: 100 }, { x: 0, y: 0, w: 100 }, { id: 'a', x: 9, y: 9, w: 90 }, { id: 'h', x: 0, y: 0, w: 1e300 }];
  const all = [bad[0], a, ...bad.slice(1, 6), b, ...bad.slice(6), c], copy = structuredClone(all);
  assert.deepEqual(usable(all), [a, b, c]);
  assert.deepEqual(all, copy);
  for (const v of [undefined, null, {}, 'looks', 4]) assert.deepEqual(usable(v), []);
  const moved = reorder(all, '3', 0);
  assert.deepEqual(usable(moved), [c, a, b]);
  assert.equal(moved.length, all.length);
  for (const x of bad) assert.equal(moved.indexOf(x), all.indexOf(x)); // where they were
});
test('reorder moves one look and clamps', () => {
  const L = ['a', 'b', 'c', 'd'].map((id) => ({ id, x: 0, y: 0, w: 100 })), ids = (l) => l.map((o) => o.id).join('');
  assert.equal(ids(reorder(L, 'a', 2)), 'bcad'); assert.equal(ids(reorder(L, 'd', 0)), 'dabc');
  assert.equal(ids(reorder(L, 'b', 99)), 'acdb'); assert.equal(ids(reorder(L, 'b', -3)), 'bacd');
  assert.equal(ids(reorder(L, 'zz', 1)), 'abcd'); assert.equal(ids(L), 'abcd');
});

test('a glide starts and ends exactly on the two views, without a jump at either end', () => {
  for (const [W, H] of SCREENS) for (let i = 0; i < 60; i++) {
    const a = rndView(W, H), b = rndView(W, H), g = glide(a, b, W, H);
    assert.deepEqual(g.at(0), a); assert.deepEqual(g.at(1), b); assert.deepEqual(g.at(-1), a); assert.deepEqual(g.at(2), b);
    same(g.at(1e-5), a, W, H, 0.5, 'start'); same(b, g.at(1 - 1e-5), W, H, 0.5, 'end');
  }
});
test('glide times stay within 0.6 to 1.6 s and grow with distance', () => {
  const [W, H] = [1648, 1030], a = { x: 0, y: 0, s: 1 };
  let last = 0;
  for (const d of [2, 50, 400, 1600, 4000, 9000, 60000]) {
    const { ms } = glide(a, { x: -d, y: 0, s: 1 }, W, H);
    assert.ok(ms >= 600 && ms <= 1600 && ms >= last, `${d}: ${ms}`); last = ms;
  }
  assert.ok(glide(a, { x: -1600, y: 0, s: 1 }, W, H).ms > 700); assert.equal(last, 1600);
});
test('the zoom never wobbles: out at most once, in at most once, never closer than either end', () => {
  for (const [W, H] of SCREENS) for (let i = 0; i < 80; i++) {
    const a = rndView(W, H), b = rndView(W, H), g = glide(a, b, W, H);
    let turned = false, prev = a.s;
    for (let t = 0; t <= 1; t += 0.004) {
      const { s } = g.at(t);
      assert.ok(Number.isFinite(s) && s > 0 && s <= Math.max(a.s, b.s) * (1 + 1e-9));
      if (s > prev * (1 + 1e-9)) turned = true;                    // now going in…
      else if (s < prev * (1 - 1e-9)) assert.ok(!turned, 'went out again'); // …so never out again
      prev = s;
    }
  }
});
test('straight zooms go one way only and keep their middle', () => {
  const W = 1920, H = 1080, a = fitView({ x: 0, y: 0, w: 1600, h: 1000 }, W, H), b = fitView({ x: 700, y: 437.5, w: 200, h: 125 }, W, H);
  for (const [p, q] of [[a, b], [b, a]]) {
    const g = glide(p, q, W, H); let prev = p.s;
    for (let t = 0.02; t <= 1; t += 0.02) { const v = g.at(t); assert.ok(q.s > p.s ? v.s >= prev : v.s <= prev); prev = v.s; near((W / 2 - v.x) / v.s, 800, 1e-6); }
  }
});
test('almost straight zooms and far, deep glides stay finite and continuous', () => {
  const W = 1648, H = 1030;
  for (const e of [1e-9, 1e-5, 1e-4, 1.01e-4, 1e-3, 1e-2, 1]) for (const z of [0.01, 1, 100]) {
    const a = { x: 0, y: 0, s: 1 }, b = { x: W / 2 - (W / 2 + e * W) * z, y: H / 2 - (H / 2) * z, s: z }, g = glide(a, b, W, H);
    if (!g.ms) continue;
    let p = a;
    for (let t = 0.001; t <= 1; t += 0.001) { const v = g.at(t); same(p, v, W, H, W * 0.05, `e ${e} z ${z} t ${t}`); p = v; }
  }
});
test('a glide to the same place is over at once', () => {
  const v = { x: -310.2, y: 88.7, s: 1.37 }, g = glide(v, { ...v }, 1648, 1030);
  assert.equal(g.ms, 0); assert.deepEqual(g.at(0), v); assert.deepEqual(g.at(1), v);
  assert.equal(glide(v, { ...v, x: v.x + 0.3 }, 1648, 1030).ms, 0);
  assert.ok(glide(v, { ...v, x: v.x + 3 }, 1648, 1030).ms >= 600);
});
test('blend starts on one view and ends on the other', () => {
  const W = 1648, H = 1030, a = { x: 10, y: 20, s: 0.5 }, b = { x: -900, y: 44, s: 3 };
  same(blend(a, b, 0, W, H), a, W, H, 1e-6); same(blend(a, b, 1, W, H), b, W, H, 1e-6);
  const m = blend(a, b, 0.5, W, H); near(m.s, Math.sqrt(1.5), 1e-9);
});
