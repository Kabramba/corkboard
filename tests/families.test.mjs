import test from 'node:test';
import assert from 'node:assert/strict';
import { rows, typed, flowing } from '../src/code.mjs';
import { INKS, inkOf, inked } from '../src/inks.mjs';
import { EMOJI, SYMBOLS, firstEmoji, iconOf } from '../src/symbols.mjs';
import { toBoard, toStudio } from '../src/sheet.mjs';

const type = (text, a, b, e, o) => { const t = typed(text, a, b, e, o); return t && [text.slice(0, t.from) + t.put + text.slice(t.to), t.a, t.b]; };

test('code: a colour that runs over lines is closed and begun again', () => {
  assert.deepEqual(rows('a<span class="x">b\nc</span>\n'), ['a<span class="x">b</span>', '<span class="x">c</span>', '']);
  assert.equal(rows('').length, 1);
});
test('code: Enter keeps the indent, and goes deeper after an opening', () => {
  assert.deepEqual(type('  a', 3, 3, { key: 'Enter' }), ['  a\n  ', 6, 6]);
  assert.deepEqual(type('def f():', 8, 8, { key: 'Enter' }, { four: true }), ['def f():\n    ', 13, 13]);
  assert.equal(type('{}', 1, 1, { key: 'Enter' })[0], '{\n  \n}');
});
test('code: Tab and Shift+Tab move the lines, Ctrl+/ turns them into notes and back', () => {
  const top = '  x\n', two = top + '  a\n  b', on = type(two, 4, two.length, { key: 'Tab' })[0]; assert.equal(on, top + '    a\n    b');
  assert.equal(type(on, 4, on.length, { key: 'Tab', shiftKey: true })[0], two);
  const off = type(two, 4, two.length, { key: '/', ctrlKey: true })[0]; assert.equal(off, top + '  // a\n  // b'); assert.equal(type(off, 4, off.length, { key: '/', ctrlKey: true })[0], two);
  assert.equal(typed('a', 1, 1, { key: 'b' }), null);
});
test('code: words that steer have a colour of their own', () => {
  assert.equal(flowing('<span class="hljs-keyword">return</span> <span class="hljs-keyword">class</span>'), '<span class="hljs-keyword flow">return</span> <span class="hljs-keyword">class</span>');
});
test('butter paper: everything becomes black, red or blue, without pictures and fills', () => {
  for (const c of Object.values(INKS)) assert.equal(inkOf(c), c);
  assert.equal(inkOf('#f00'), INKS.Red); assert.equal(inkOf('#4dabf7'), INKS.Blue); assert.equal(inkOf('#868e96'), INKS.Black); assert.equal(inkOf('what'), INKS.Black); assert.equal(inkOf(undefined), INKS.Black);
  assert.deepEqual(inked([{ type: 'image' }, { type: 'line', strokeColor: '#c00', backgroundColor: '#0f0' }]), [{ type: 'line', strokeColor: INKS.Red, backgroundColor: 'transparent' }]);
});
test('butter paper: the board and the drawing stay on top of each other, both ways', () => {
  const it = { x: 320, y: -40, w: 300, rect: [12, 7, 600, 400] }, V = { x: 55, y: 210, s: 1.37 }, back = toBoard(toStudio(V, it), it);
  for (const k of ['x', 'y', 's']) assert.ok(Math.abs(back[k] - V[k]) < 1e-9);
});
test('icons: a symbol, an emoji or an SVG, and nothing else', () => {
  assert.ok(iconOf('symbol:flask').symbol); assert.equal(iconOf('symbol:nope'), null); assert.equal(iconOf('emoji:👩‍🔬 and more').emoji, '👩‍🔬'); assert.equal(iconOf('emoji:<b>'), null);
  assert.ok(iconOf('data:image/svg+xml;base64,PHN2Zz4=').picture);
  for (const bad of ['data:image/svg+xml;base64,"onerror=', 'data:text/html;base64,AAAA', 'https://a.b/c.svg', 7, null, 'data:image/svg+xml;base64,' + 'A'.repeat(300000)]) assert.equal(iconOf(bad), null);
  assert.equal(firstEmoji('a 7 b'), ''); assert.equal(firstEmoji('🇮🇳'), '🇮🇳');
});
test('icons: every symbol has its own name and every emoji is one', () => {
  const names = Object.keys(SYMBOLS).map((k) => k.split(' ')[0]); assert.equal(new Set(names).size, names.length);
  for (const [e] of EMOJI) assert.equal(firstEmoji(e), e);
});
