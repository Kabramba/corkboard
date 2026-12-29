import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, dayAt } from '../src/line.mjs';
import { addDays } from '../src/days.mjs';

const T = '2026-12-29', at = (n, more = {}) => ({ id: 'p' + n, day: addDays(T, n), wide: 80, ...more });
const lay = (points, o = {}) => layout({ points, w: 900, today: T, ...o });
/** Every name on the paper, none over another or over a pin. */
function clear(l) {
  const box = l.points.filter((p) => p.wide > 0).map((p) => [p.above, p.row, p.tx - p.wide / 2, p.tx + p.wide / 2, p.id]);
  for (const b of box) assert.ok(b[2] >= 0 && b[3] <= l.w, `${b[4]} is on the paper`);
  for (const a of box) for (const b of box) if (a !== b && a[0] === b[0] && a[1] === b[1]) assert.ok(a[3] <= b[2] || b[3] <= a[2], `${a[4]} and ${b[4]} apart`);
  for (const p of l.points) if (p.box) for (const b of box) if (b[0] === p.up && b[1] === 0) assert.ok(b[3] <= p.x - 8 || b[2] >= p.x + 8, `${b[4]} clear of the pin of ${p.id}`);
  l.points.forEach((p, i) => i && assert.ok(p.x > l.points[i - 1].x, 'in order'));
}
test('points stand in the order of their days, from the first to the last', () => {
  const l = lay([at(35), at(-17), at(11)]); assert.deepEqual(l.points.map((p) => p.id), ['p-17', 'p11', 'p35']); assert.equal(l.points[0].x, l.x0); assert.equal(l.points[2].x, l.x1); assert.ok(l.now > l.x0 && l.now < l.x1); clear(l);
});
test('one point alone sits in the middle, unless today is near', () => { const l = lay([at(200)]); assert.equal(l.points[0].x, 450); assert.equal(l.now, null); const m = lay([at(5)]); assert.equal(m.now, m.x0); assert.equal(m.points[0].x, m.x1); assert.equal(lay([at(0)]).points[0].x, 450); });
test('nothing on it yet', () => { const l = lay([]); assert.deepEqual(l.points, []); assert.equal(l.h, 140); assert.equal(dayAt(l, l.x0), T); assert.ok(dayAt(l, l.x1) > T); });
test('names stand away from the threads', () => { const l = lay([at(1, { up: true }), at(20, { up: false })]); assert.deepEqual(l.points.map((p) => p.above), [false, true]); });
test('same day: side by side', () => { const l = lay([at(0), at(10), at(10, { id: 'b' }), at(20)]); const [, a, b] = l.points; assert.ok(b.x - a.x >= 35); assert.ok(Math.abs((a.x + b.x) / 2 - 450) < 1); clear(l); });
test('crowded names go into rows, then get shorter', () => {
  const l = lay([0, 2, 4, 60].map((n) => at(n, { wide: 120 }))); clear(l); assert.ok(l.points.some((p) => p.row > 0)); assert.ok(l.h > 140); assert.ok(l.points.every((p) => p.wide === 120));
  const many = lay(Array.from({ length: 30 }, (_, i) => at(3, { id: 'm' + i, wide: 150, box: i % 2 === 0, up: i % 3 === 0 }))); clear(many); assert.ok(many.points.every((p) => p.x >= many.x0 && p.x <= many.x1)); assert.ok(many.h <= 300);
});
test('ten years on one line, and two hundred points', () => { const l = lay([at(-3650), at(-3649), at(0), at(1), at(1), at(2)].map((p, i) => ({ ...p, id: 'y' + i }))); clear(l); const t = Date.now(); clear(lay(Array.from({ length: 200 }, (_, i) => at(i * 3 % 71, { id: 'q' + i })), { w: 2000 })); assert.ok(Date.now() - t < 500); });
test('a wide name at the edge stays on the paper', () => clear(lay([at(0, { wide: 260 }), at(30, { wide: 260 })])));
test('a pin of the timeline itself covers no name', () => { const l = lay([at(0, { wide: 130 }), at(30)], { keep: [{ x: 22, above: true }] }), [p] = l.points; assert.equal(p.above, true); assert.ok(p.tx - 65 >= 31); assert.equal(p.row, 0); clear(l); });
test('from today', () => { const l = lay([at(-30), at(-2), at(0), at(9)], { show: 'today' }); assert.equal(l.before, 2); assert.deepEqual(l.points.map((p) => p.id), ['p0', 'p9']); const none = lay([at(-30)], { show: 'today' }); assert.equal(none.before, 1); assert.deepEqual(none.points, []); });
test('a place on the line is a day, and back', () => { const l = lay([at(0), at(13), at(40)]); for (const p of l.points) assert.equal(dayAt(l, p.x), p.day); assert.equal(dayAt(l, l.x1 + (l.x1 - l.x0) / 40), addDays(T, 41)); });
test('something that is still going on is not over', () => { const l = lay([at(-2, { last: addDays(T, 1) }), at(-5, { last: addDays(T, -3) }), at(4)], { show: 'today' }); assert.equal(l.before, 1); assert.deepEqual(l.points.map((p) => p.id), ['p-2', 'p4']); });
