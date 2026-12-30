// The file types: one table, ten types, an icon for each of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import hljs from 'highlight.js/lib/common';
import { TYPES, ENDINGS, NAMES, RUNS, STARTS } from '../src/filetypes.mjs';
import { kindOf, extOf, FAMILIES } from '../src/kinds.mjs';
import { chipIcon } from '../src/chip-icons.mjs';
import EMBLEMS from '../src/emblems/index.mjs';
import { BACKS } from '../src/emblems/backs.mjs';
import { MORE } from '../src/langs.mjs';
import { table } from '../scripts/filetypes.mjs';

const ALL = [...ENDINGS, ...NAMES];
test('ten types, and every entry is one of them', () => {
  assert.deepEqual(Object.keys(TYPES), ['source', 'text', 'image', 'page', 'creative', 'block', 'data', 'diagram', 'binary', 'unknown']); assert.deepEqual(Object.keys(BACKS), Object.keys(TYPES));
  for (const e of ALL) {
    assert.ok(e.type in TYPES && e.type !== 'unknown', `${e.name}: ${e.type}`); assert.ok(e.family in FAMILIES, `${e.name}: ${e.family}`);
    assert.ok(e.says && e.name === e.name.toLowerCase(), e.name); assert.match(e.tag, /^[A-Z0-9+#]{1,4}$/, e.name);
  }
});
test('nothing is in the table twice', () => {
  for (const list of [ENDINGS, NAMES]) { const seen = new Set(); for (const e of list) { assert.ok(!seen.has(e.name), e.name); seen.add(e.name); } }
  for (const e of STARTS) assert.ok(!ENDINGS.some((x) => x.name === e), e);
  for (const e of RUNS) assert.ok(ENDINGS.some((x) => x.name === e), e);
});
test('every entry has an icon that is drawn, close relatives share one, and none is left over', () => {
  const used = new Map([['unknown', []], ['program', []]]);
  for (const e of ALL) { assert.ok(Object.hasOwn(EMBLEMS, e.icon), `${e.name}: nobody drew ${e.icon}`); if (ENDINGS.includes(e)) used.set(e.icon, [...(used.get(e.icon) || []), e.name]); else if (!used.has(e.icon)) used.set(e.icon, []); }
  for (const [icon, names] of used) assert.ok(names.length <= 6, `${icon} stands for ${names.join(' ')}`);
  for (const icon of Object.keys(EMBLEMS)) assert.ok(used.has(icon), `${icon} is used by nobody`);
  assert.equal(new Set(Object.values(EMBLEMS)).size, Object.keys(EMBLEMS).length, 'two icons are the same');
});
test('icons are plain shapes, and small', () => {
  for (const [name, s] of Object.entries(EMBLEMS)) {
    assert.equal(s.replace(/<(?:path|circle) [^<>]*\/>|<g transform="[^"<>]*">|<\/g>/g, ''), '', name); assert.ok(!/NaN|undefined|url\(|href|\bid=|\bon\w+=|style=/.test(s), name); assert.ok(s.length < 9000, `${name}: ${s.length}`);
    assert.equal(s.split('<g ').length, s.split('</g>').length, name);
  }
  assert.ok(Object.values(EMBLEMS).join('').length < 400e3);
  const dir = new URL('../src/emblems/', import.meta.url), size = fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(new URL(f, dir)).size, 0); assert.ok(size < 200e3, `${size} bytes`);
});
test('an icon has no id, whatever the file is called', () => {
  for (const n of ['a.py', 'a.blend', 'a.qqq', 'README', 'a.<b>', 'x."><script>']) { const s = chipIcon(kindOf(n)); assert.match(s, /^<svg .*<\/svg>$/s); assert.ok(!/ id=|<script|<b>/.test(s), n); }
});
test('files nobody knows', () => {
  for (const n of ['what.qqqqqq', 'thing', '', 'a.', '.hidden']) { const k = kindOf(n); assert.equal(k.type, 'unknown', n); assert.equal(k.icon, 'unknown', n); assert.equal(k.known, false, n); }
  assert.notEqual(chipIcon(kindOf('a.constructor')), ''); assert.equal(kindOf('a.constructor').type, 'unknown');
});
test('double endings and whole names', () => {
  assert.equal(kindOf('raw.tar.gz').icon, 'tar'); assert.equal(kindOf('raw.gz').icon, 'gzip'); assert.equal(extOf('plan.excalidraw.png'), 'excalidraw.png'); assert.equal(kindOf('plan.excalidraw.png').type, 'diagram'); assert.equal(kindOf('plan.png').type, 'image');
  assert.equal(kindOf('head.nii.gz').icon, 'dicom'); assert.equal(kindOf('/a/Dockerfile').icon, 'docker'); assert.equal(kindOf('C:\\x\\.gitignore').type, 'block');
});
test('where the owner put them', () => {
  const is = (type, names) => { for (const n of names.split(' ')) assert.equal(kindOf(n).type, type, n); };
  is('source', 'a.py a.v a.tex a.html Makefile'); is('text', 'a.md a.txt a.eml README'); is('image', 'a.png a.svg'); is('page', 'a.pdf a.docx a.pptx a.epub'); is('creative', 'a.ai a.mp3 a.mp4 a.kicad_pcb a.drawio a.sldprt');
  is('block', 'a.zip a.ttf a.step a.ini a.yaml a.toml .env .gitignore'); is('data', 'a.csv a.sqlite a.xyz a.json'); is('diagram', 'a.excalidraw'); is('binary', 'a.exe a.so a.o a.elf a.deb a.iso');
  for (const n of ['a.yaml', 'a.ini', 'a.toml', '.env']) assert.ok(kindOf(n).lang, n); // settings are blocks, and can still become a reel
});
test('programs are never taken for something harmless', () => { for (const e of [...STARTS, 'exe', 'msi', 'com', 'scr', 'dll', 'jar', 'deb', 'appimage', 'desktop', 'lnk']) { const k = kindOf('a.' + e); assert.equal(k.family, 'program', e); assert.ok(k.known, e); } });
test('code is coloured in a language that is there', () => {
  for (const [name, lang] of MORE) hljs.registerLanguage(name, lang);
  for (const e of ALL) if (e.lang && e.lang !== 'spice') assert.ok(hljs.getLanguage(e.lang), `${e.name}: ${e.lang}`); // nobody has written one for SPICE: its colours are guessed
});
test('docs/FILETYPES.md is up to date', () => { assert.equal(fs.readFileSync(new URL('../docs/FILETYPES.md', import.meta.url), 'utf8'), table(), 'run: node scripts/filetypes.mjs'); });
test('the desktop side is packed with what it reads', () => { assert.ok(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).build.files.some((f) => f === 'src/*.mjs' || f === 'src/filetypes.mjs')); });
