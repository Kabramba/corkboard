import test from 'node:test';
import assert from 'node:assert/strict';
import { HUES, hueOf, shade, shades } from '../src/hues.mjs';

test('six colours, and sticky notes, minis and chiplets each have all of them', () => {
  assert.deepEqual(Object.keys(HUES), ['yellow', 'pink', 'blue', 'green', 'orange', 'purple']);
  const all = ['sticky', 'mini', 'chiplet'].flatMap(shades); assert.equal(new Set(all).size, 18); for (const c of all) assert.match(c, /^#[0-9a-f]{6}$/);
});
test('a colour keeps its name in another shade, and one of its own stays as it is', () => {
  assert.equal(shade('#ffb3c7', 'mini'), HUES.pink.mini); assert.equal(hueOf(HUES.blue.chiplet), 'blue');
  assert.equal(shade('#123456', 'mini'), '#123456'); assert.equal(shade(undefined, 'mini'), undefined); assert.equal(hueOf('#123456'), '');
});
test('dark writing is easy to read on every one of them', () => {
  const lum = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  for (const c of ['sticky', 'mini', 'chiplet'].flatMap(shades)) assert.ok((lum(c) + .05) / (lum('#2b2622') + .05) > 7, c);
});
