import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, hasContent, withoutYarn, membersOf, withoutDead } from '../src/model.mjs';

const copy = (v) => JSON.parse(JSON.stringify(v));
const old = () => ({
  items: [
    { id: 'a1', type: 'sticky', x: -20.5, y: 4, w: 220, rot: 1.2, z: 3, seed: 9, font: 'hand', fs: 20, c: '#fdf08a', text: 'hi', f: [] },
    { id: 'b2', type: 'photo', x: 0, y: 0, w: 320, rot: 0, z: 4, seed: 1, text: '', asset: 'q1', ar: 0.7, f: [{ id: 'p', k: 'pin', x: 0.5, y: 0.04, c: 2 }] },
  ],
  yarns: [{ id: 'y', a: ['b2', 'p'], b: ['a1', 'gone'], c: '#d7352a' }],
});

test('a board from 1.2.0 comes out exactly as it went in', () => assert.deepEqual(normalize(old()), old()));
test('unknown papers, unknown keys and looks survive', () => {
  const S = { ...old(), looks: [{ id: 'l', x: 1, y: 2, w: 3, name: 'one' }], later: { deep: [1, { a: null }] } };
  S.items.push({ id: 'c3', type: 'hologram', format: 7, x: 1, y: 2, w: 90, rot: 0, z: 5, f: [], text: 'x', beam: { on: true, list: [3] } });
  assert.deepEqual(normalize(copy(S)), S);
});
test('yarn with a missing end is kept, not cut', () => assert.equal(normalize(old()).yarns.length, 1));
test('papers without the basics are repaired instead of breaking the board', () => {
  const S = normalize({ items: [{ type: 'card', x: 'far', w: -4 }, null, 7, { id: 'z', type: 'scrap', f: [null, { k: 'pin' }], text: null }, { id: 'z', type: 'scrap' }] });
  assert.equal(S.items.length, 3);
  assert.equal(new Set(S.items.map((i) => i.id)).size, 3);
  for (const i of S.items) {
    assert.ok([i.x, i.y, i.w, i.rot, i.z].every(Number.isFinite) && i.w > 0);
    assert.equal(typeof i.text, 'string');
    assert.ok(i.f.every((f) => f.id));
  }
  assert.deepEqual(S.yarns, []);
});
test('repairing twice changes nothing more', () => {
  const once = normalize({ items: [{ type: 'card' }, { id: 'q', f: 'no' }], yarns: 4 });
  assert.deepEqual(normalize(copy(once)), once);
});
test('garbage becomes an empty board', () => { for (const bad of [null, undefined, 5, 'x', []]) assert.deepEqual(normalize(bad), { items: [], yarns: [] }); });
test('a board with looks but no papers still counts as a board', () => {
  assert.equal(hasContent({ items: [], yarns: [], looks: [{ id: 'l' }] }), true);
  assert.equal(hasContent({ items: [], yarns: [], looks: [] }), false);
  assert.equal(hasContent({ items: [], yarns: [] }), false);
  assert.equal(hasContent(old()), true);
  assert.equal(hasContent(null), false);
});
test('yarn leaves with its paper or its pin, and nothing else does', () => {
  const y = [{ id: 1, a: ['a', 'p'], b: ['b', 'q'] }, { id: 2, a: ['a', 'r'], b: ['c', 's'] }, { id: 3, a: ['c', 's'], b: ['b', 'q'] }, { id: 4 }];
  assert.deepEqual(withoutYarn(y, 'a').map((v) => v.id), [3, 4]);
  assert.deepEqual(withoutYarn(y, 'a', 'p').map((v) => v.id), [2, 3, 4]);
  assert.deepEqual(withoutYarn(y, 'zz').map((v) => v.id), [1, 2, 3, 4]);
});

/* ---------- who is on a timeline ---------- */
const y = (id, a, b) => ({ id, a, b });
test('a card is on a timeline when its own thread ends at its point', () => {
  const yarns = [y('1', ['card', 'p'], ['line', 'card']), y('2', ['line', 'todo'], ['todo', 'q']), y('3', ['photo', 'p'], ['line', 'card']), y('4', ['photo', 'p'], ['line', 'own'])];
  assert.deepEqual(membersOf(yarns, 'line'), ['card', 'todo']); // either way round, and never the photo
  assert.deepEqual(membersOf(yarns, 'other'), []);
});
test('a card tied twice is on the timeline once', () => {
  assert.deepEqual(membersOf([y('1', ['c', 'p'], ['l', 'c']), y('2', ['l', 'c'], ['c', 'q'])], 'l'), ['c']);
});
test('broken yarn does not trip it up', () => {
  assert.deepEqual(membersOf([{ id: 'x' }, { id: 'z', a: null, b: ['l', 'c'] }, y('1', ['c', 'p'], ['l', 'c'])], 'l'), ['c']);
});
const line = { id: 'l', type: 'timeline', f: [{ id: 'own', k: 'pin' }] };
test('threads to a point go when its card is no longer tied to the timeline', () => {
  const cut = { items: [line, { id: 'c', type: 'event', f: [] }], yarns: [y('n', ['note', 'p'], ['l', 'c']), y('o', ['note', 'p'], ['l', 'own'])] };
  assert.deepEqual(withoutDead(cut).map((q) => q.id), ['o']);
});
test('nothing is dropped while the card is there, nor from papers this version does not know', () => {
  const S = { items: [line, { id: 'c', type: 'event', f: [] }], yarns: [y('m', ['c', 'p'], ['l', 'c']), y('n', ['note', 'p'], ['l', 'c'])] };
  assert.equal(withoutDead(S), S.yarns); // the very same list: nothing to save
  const newer = { items: [{ ...line, format: 2 }], yarns: [y('n', ['note', 'p'], ['l', 'c'])] };
  assert.equal(withoutDead(newer), newer.yarns);
});
test('threads that are no threads are left out', () => { assert.deepEqual(normalize({ items: [], yarns: [null, 3, 'x', { id: 'a', a: ['x', 'p'], b: ['y', 'p'] }] }).yarns.map((y) => y.id), ['a']); });
