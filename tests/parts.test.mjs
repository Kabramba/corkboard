import test from 'node:test';
import assert from 'node:assert/strict';
import { cut, partsOf } from '../src/parts.mjs';
import { inside } from '../src/unpack.mjs';

const short = (text, lang) => partsOf(text, lang).map((p) => `${'>'.repeat(p.level)}${p.name} ${p.from}-${p.to}`);

test('what can be taken out of a file goes by its name', () => {
  const of = { 'a.pdf': 'pages', 'A.PNG': 'picture', 'x.excalidraw.png': 'drawing', 'x.excalidraw.svg': 'drawing', 'd.excalidraw': 'drawing', 'c.ics': 'events', 'n.md': 'text', 'n.txt': 'text', README: 'text', 'run.py': 'code', 'top.v': 'code', 'conf.yaml': 'code', Makefile: 'code', 'a.docx': '', 'b.zip': '', 'x.heic': '', 'c.csv': '', nothing: '', 'm.msg': '', '.env': 'code', 'refs.bib': 'text' };
  for (const [n, what] of Object.entries(of)) assert.equal(inside(n), what, n);
});
test('Python: classes, methods, what stands above them, and cells', () => {
  assert.deepEqual(short('import os\n\n# reads it\n@cache\ndef read(x):\n    return (\n        x\n    )\n\n\nclass A:\n    def go(self):\n        pass\n\n    async def stop(self):\n        pass\n\nprint(1)', 'python'), ['read 3-8', 'A 11-16', '>go 12-13', '>stop 15-16']);
  assert.deepEqual(short('# %% Load\nx = 1\n# %% Plot\ny = 2', 'python'), ['Load 1-2', 'Plot 3-4']);
});
test('brackets: functions, classes and methods, whatever is in quotes and comments', () => {
  assert.deepEqual(short('#include <a>\n\nstatic int add(int a, int b) {\n  char *s = "}"; // }\n  return a + b;\n}\n\nint later(int a);\n\nstruct V {\n  float x;\n};\nV operator+(V a, V b)\n{\n  if (a) { b(); }\n  return a;\n}', 'cpp'), ['add 3-6', 'V 10-12', 'operator+ 13-17']);
  assert.deepEqual(short('export const go = async (a) => {\n  if (a) {\n    b();\n  }\n};\nexport class Card extends Item {\n  body(it) { return `}${it}`; }\n  /** Sizes. */\n  fit(it) {\n    it.w = 1;\n  }\n}\nfunction last() {}', 'javascript'), ['go 1-5', 'Card 6-12', '>body 7-7', '>fit 8-11', 'last 13-13']);
  assert.deepEqual(short("impl<'a> Foo<'a> for Bar {\n    pub fn new(x: &'a str) -> Self {\n        Self { x }\n    }\n}", 'rust').at(-1), '>new 2-4');
});
test('begin and end: Verilog, MATLAB with and without end, Lua', () => {
  assert.deepEqual(short('// counts\nmodule counter(input clk);\n  always @(posedge clk) begin\n    n <= n + 1;\n  end\nendmodule\nmodule b;\nendmodule', 'verilog'), ['counter 1-6', 'b 7-8']);
  assert.deepEqual(short('function y = f(x)\n  y = x;\nend\nfunction [a, b] = g(x)\n  a = x;\nend', 'matlab'), ['f 1-3', 'g 4-6']);
  assert.deepEqual(short('function y = f(x)\ny = x;\n\nfunction g(x)\ndisp(x)', 'matlab'), ['f 1-2', 'g 4-5']);
  assert.deepEqual(short('local function a()\n  return 1\nend', 'lua'), ['a 1-3']);
});
test('headings go on until the next one that is as high', () => {
  assert.deepEqual(short('# A\nx\n## B\n```\n# no heading\n```\n## C\ny\n# D', 'markdown'), ['A 1-8', '>B 3-6', '>C 7-8', 'D 9-9']);
  assert.deepEqual(short('\\section{One}\na\n\\subsection{Two}\nb\n\\section{Three}', 'latex'), ['One 1-4', '>Two 3-4', 'Three 5-5']);
});
test('others: settings, targets, statements, labels; and none where there are none', () => {
  assert.deepEqual(short('[a]\nx=1\n\n[b]\ny=2', 'ini'), ['a 1-2', 'b 4-5']); assert.deepEqual(short('all: x\n\tgcc x\n\nclean:\n\trm x', 'makefile'), ['all 1-2', 'clean 4-5']);
  assert.deepEqual(short('CREATE TABLE a (\n  x int\n);\nSELECT 1;', 'sql'), ['CREATE TABLE a 1-3', 'SELECT 1 4-4']); assert.deepEqual(short('_start:\n mov a, b\nloop:\n jmp loop', 'x86asm'), ['_start 1-2', 'loop 3-4']);
  assert.deepEqual(partsOf('just words\nand more', ''), []); assert.deepEqual(partsOf('', 'python'), []); assert.deepEqual(partsOf('{"a": 1}', 'json'), []);
});
test('a long and a strange file do not hold anything up', () => {
  const t = performance.now(); partsOf('int f(int a) {\n  return 1;\n}\n'.repeat(20000), 'cpp'); partsOf('a '.repeat(50000) + '\n' + '{'.repeat(50000), 'javascript'); partsOf('x'.repeat(200000), 'java'); assert.ok(performance.now() - t < 3000, `${Math.round(performance.now() - t)} ms`);
});
test('what is cut out has no empty edges, stands at the left, and knows its first line', () => {
  assert.deepEqual(cut('a\n\n    def f():\n        x\n\nb', 2, 5, true), { text: 'def f():\n    x', line: 3 });
  assert.deepEqual(cut('  - one\n  - two', 1, 2, false), { text: '  - one\n  - two', line: 1 }); assert.deepEqual(cut('\t\tx\n\ty', 1, 2, true), { text: '\tx\ny', line: 1 });
});
