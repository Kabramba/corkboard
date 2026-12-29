import test from 'node:test';
import assert from 'node:assert/strict';
import { changes, onBoard, patch } from '../src/follow.mjs';

const NOW = '2027-01-10', ev = (o) => ({ uid: 'u1', text: 'Night run', day: '2027-01-20', from: '20:00', to: '21:00', last: '2027-01-20', ...o }), cal = (events, o) => ({ id: 'c1', name: 'Uni', fresh: true, events, ...o });
const card = (o) => ({ id: 'abcd1234', type: 'event', text: 'Night run', day: '2027-01-20', from: '20:00', to: '21:00', c: '#fff', note: 'mine', gcal: { uid: 'u1', cal: 'c1', name: 'Uni' }, ...o });
const after = (it, cals) => { const [c] = changes([it], cals, NOW), n = structuredClone(it); if (c) patch(n, c); return c ? n : null; };

test('nothing changes when nothing has changed', () => { assert.deepEqual(changes([card(), { id: 's', type: 'sticky', text: 'x' }], [cal([ev()])], NOW), []); });
test('Google’s version of what, when, where and with whom counts; the rest is the owner’s', () => {
  const n = after(card({ place: 'old', end: '2027-01-21', small: true }), [cal([ev({ text: 'Night run 2', day: '2027-01-22', from: undefined, to: undefined, people: 'Priya', repeat: 'week', note: 'from Google', last: '2027-01-22' })])]);
  assert.deepEqual(n, { id: 'abcd1234', type: 'event', text: 'Night run 2', day: '2027-01-22', c: '#fff', note: 'mine', small: true, people: 'Priya', repeat: 'week', gcal: { uid: 'u1', cal: 'c1', name: 'Uni' } });
});
test('gone from the calendar: marked, never removed, and back again when it is', () => {
  const gone = after(card(), [cal([])]); assert.equal(gone.gcal.gone, true); assert.equal(gone.text, 'Night run'); assert.equal(after(gone, [cal([])]), null); assert.equal('gone' in after(gone, [cal([ev()])]).gcal, false);
});
test('a calendar that could not be read, or is not on this computer, says nothing about what is gone', () => { assert.equal(after(card(), [cal([], { fresh: false })]), null); assert.equal(after(card(), []), null); assert.equal(after(card(), [cal([], { id: 'other' })]), null); });
test('what is over is not marked when the calendar no longer lists it', () => { assert.equal(after(card({ day: '2027-01-05' }), [cal([])]), null); assert.equal(after(card({ day: '2027-01-08', end: '2027-01-12' }), [cal([])]).gcal.gone, true); });
test('an event that moved to another calendar of mine goes along', () => { assert.deepEqual(after(card(), [cal([]), cal([ev()], { id: 'c9', name: 'Work' })]).gcal, { uid: 'u1', cal: 'c9', name: 'Work' }); assert.equal(after(card(), [cal([], { fresh: false }), cal([ev()], { id: 'c9', name: 'Work' })]), null); });
test('on someone else’s board the same event is followed, but its calendar and guests are left as they are', () => { const n = after(card({ people: 'Priya, me' }), [cal([ev({ text: 'New', people: 'Priya, Tom' })], { id: 'theirs', name: 'Private' })]); assert.deepEqual([n.text, n.people, n.gcal], ['New', 'Priya, me', { uid: 'u1', cal: 'c1', name: 'Uni' }]); });
test('a series that was called off is marked, also when its last known day has passed', () => { assert.equal(after(card({ day: '2027-01-04', repeat: 'week' }), [cal([])]).gcal.gone, true); });
test('“this and following” goes on under a new name', () => {
  const g = (u) => ({ uid: u, cal: 'c1', name: 'Uni' }), old = ev({ uid: 'abc@google.com', day: '2027-01-04', last: '2027-01-04', repeat: 'other' }), next = ev({ uid: 'abc_R20270118T090000@google.com', day: '2027-01-18', last: '2027-01-18', repeat: 'week' });
  const n = after(card({ day: '2027-01-04', repeat: 'week', gcal: g('abc@google.com') }), [cal([old, next])]); assert.deepEqual([n.day, n.gcal], ['2027-01-18', g('abc_R20270118T090000@google.com')]);
  assert.equal(changes([card({ day: '2027-01-04', repeat: 'other', gcal: g('abc@google.com') }), card({ id: 'z', day: '2027-01-18', repeat: 'week', gcal: g(next.uid) })], [cal([old, next])], NOW).length, 0); // that one has a card already
});
test('the same event in two calendars stays with its own', () => { assert.equal(after(card(), [cal([ev({ text: 'other' })], { id: 'c0' }), cal([ev()])]), null); });
test('what was sent from the board is known when it comes back', () => {
  const task = { id: 'abcd1234', type: 'task', text: 'Book', state: 'doing', day: '2027-01-20', note: 'n' }, n = after(task, [cal([ev({ tags: ['abcd1234'], text: 'Book the lab', from: undefined, to: undefined })])]); assert.deepEqual(n, { ...task, text: 'Book the lab', gcal: { uid: 'u1', cal: 'c1', name: 'Uni' } });
  const own = card({ gcal: undefined, people: 'Priya, Tom', link: 'https://x.org', remind: 60 }); delete own.gcal; const m = after(own, [cal([ev({ tags: ['abcd1234'], place: 'Lab' })])]); assert.deepEqual([m.people, m.link, m.remind, m.place], ['Priya, Tom', 'https://x.org', 60, 'Lab']); // Google has the names in the notes only
});
test('one that was let go is left alone, and so is a second event with the same tag', () => {
  assert.equal(after(card({ gcal: null }), [cal([ev({ tags: ['abcd1234'] })])]), null);
  assert.equal(after(card(), [cal([ev(), ev({ uid: 'u2', tags: ['abcd1234'], text: 'copy' })])]), null);
  assert.deepEqual(changes([card({ id: 'zzzz1111' }), { id: 'abcd1234', type: 'event', text: 'x', day: NOW }], [cal([ev({ tags: ['abcd1234'] })])], NOW), []); // its event stands on the board already
});
test('dates and notes are not taken for cards', () => { assert.deepEqual(changes([{ id: 'abcd1234', type: 'date', text: 'x', day: NOW }, { id: 'abcd1234', type: 'sticky', text: 'x' }], [cal([ev({ tags: ['abcd1234'] })])], NOW), []); });
test('undo keeps what Google said, but only for a card that was following then', () => { const [c] = changes([card()], [cal([ev({ text: 'New' })])], NOW), was = card({ gcal: null, text: 'mine' }); patch(was, c); assert.equal(was.text, 'mine'); const old = card({ text: 'Old' }); patch(old, c); assert.equal(old.text, 'New'); });
test('which card an event has on this board', () => { const e = ev({ tags: ['zzzz1111'] }); assert.equal(onBoard([card()], e).id, 'abcd1234'); assert.equal(onBoard([{ id: 'zzzz1111', type: 'task' }], e).id, 'zzzz1111'); assert.equal(onBoard([], e), undefined); assert.equal(onBoard([{ id: 'zzzz1111', type: 'task', gcal: null }], e), undefined); });
