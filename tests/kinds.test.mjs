import test from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, extOf, isProject, FAMILIES, title } from '../src/kinds.mjs';
import { chipIcon } from '../src/chip-icons.mjs';

const is = (name, family, tag) => { const k = kindOf(name); assert.equal(k.family, family, name); if (tag !== undefined) assert.equal(k.tag, tag, name); };
test('files of a research project', () => {
  is('Thesis.DOCX', 'document', 'DOC'); is('talk.pptx', 'slides', 'PPT'); is('night run.xlsx', 'table', 'XLS'); is('fit_drift.m', 'matlab', 'M'); is('data.csv', 'table', 'CSV');
  is('case.step', '3d', 'STEP'); is('board.kicad_pcb', 'circuit', 'PCB'); is('raw.tar.gz', 'archive', 'TAR'); is('notes.ipynb', 'notebook', 'IPY'); is('sheet.pdf', 'pdf', 'PDF'); is('main.cpp', 'code', 'C++');
});
test('names without an ending, and odd ones', () => {
  is('Makefile', 'code', 'MAKE'); is('CMakeLists.txt', 'code', 'CMAK'); is('README', 'plain', ''); is('.gitignore', 'plain', ''); is('what.xyzzyx', 'plain', 'XYZZ'); is('', 'plain', ''); is('a.', 'plain', '');
  assert.equal(extOf('raw.tar.gz'), 'tar.gz'); assert.equal(extOf('A.B.DOCX'), 'docx'); assert.equal(extOf('.bashrc'), '');
});
test('an ending that only pretends', () => {
  assert.equal(kindOf('invoice.pdf.exe').family, 'program'); assert.equal(kindOf('photo.jpg.desktop').family, 'program'); assert.equal(kindOf('x.lnk').family, 'program');
  assert.ok(kindOf('setup.sh').runs); assert.ok(kindOf('macro.vbs').runs); assert.ok(!kindOf('main.cpp').runs);
});
test('only real code can become a code reel', () => {
  for (const n of ['a.py', 'fit.m', 'main.rs', 'CMakeLists.txt', 'x.json', 'run.sh', 'top.v']) assert.ok(kindOf(n).lang, n);
  for (const n of ['a.docx', 'a.mat', 'a.zip', 'a.exe', 'a.step', 'a.pdf', 'README', 'a.slx', 'a.png']) assert.equal(kindOf(n).lang, undefined, n);
});
test('a project is known by what lies in the folder', () => {
  assert.equal(isProject(['src', 'CMakeLists.txt']), 'CMake'); assert.equal(isProject(['package.json', 'node_modules']), 'Node'); assert.equal(isProject(['Drift.prj', 'a.m']), 'MATLAB'); assert.equal(isProject(['platformio.ini']), 'PlatformIO');
  assert.equal(isProject(['.git', 'README']), 'Git'); assert.equal(isProject(['a.pdf', 'b.pdf']), null); assert.equal(isProject([]), null);
});
test('every kind has a colour, a word and its own drawing', () => {
  const seen = new Map();
  for (const [name, f] of Object.entries(FAMILIES)) {
    assert.match(f.c, /^#[0-9a-f]{6}$/, name); assert.ok(f.word, name);
    const svg = chipIcon({ family: name, tag: 'X', c: '#111111' }); assert.match(svg, /^<svg .*<\/svg>$/s);
    assert.ok(!seen.has(svg), `${name} looks like ${seen.get(svg)}`); seen.set(svg, name);
  }
});
test('the name on a chiplet', () => { assert.equal(title('Thesis draft.docx'), 'Thesis draft.docx'); assert.equal(title('/a/b/c.m'), 'c.m'); assert.equal(title('C:\\x\\y.m'), 'y.m'); });
