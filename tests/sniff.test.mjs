import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { isExcalidrawJson, isExcalidrawSvg, isExcalidrawPng, isExcalidrawClipboard, mermaidText, looksBinary } from '../src/sniff.mjs';

const TYPE = 'application/vnd.excalidraw+json';
const text = (s) => new TextEncoder().encode(s);

/* ---------- samples ---------- */
// One rectangle, exported by Excalidraw 0.18.1 itself with "embed scene" on. The library opened both again.
const REAL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAADwAAAAsCAYAAAA5KtvpAAABe0lEQVR4AexY0a2DMAy0OgcSayAxCGvAWAyCxBpI7PFe/RHJH0l9pik11FVPpDS93PkSKvnx92OvB/3YKwzfPfBIOBK+WQViSx8NdN'
  + '93smBdV7Iix2/VCyU8DAO1bfsSfd+TBcxpRY4/6WIuxDxkmJNAyL45B9UIGU5Gtm0jj0j6kKvJMEJ49hw+15Y1w7ClWlecqyYst4wcezSL6FMNezT2hia6vOGmaUz+L2/Y5PY5OQw/i3Dr9+UTjjOs'
  + '7E81YeS/TVnj419bUlYNf1ztyQuE4ZMLXnU55PipCVvOR1X1B8gQraphuS5CKOd7HJsMezTAmpCtzPMYtzDMRlCEYbRSHuchzxg1YUmSesCla65vLO9x7/goJE8aJx148QlrAIzjCHHyw+MVuHd8FD'
  + 'leKarrOvmxOFYT5l9O05TtRy/LQgjmeaaakGumPjnzs1YNkOESCW93BFz9mpBrlrSV7r9luETq+X4Y9pxODW2RcI0qeuaIhD2nU0PbPwAAAP//8ccRoAAAAAZJREFUAwCR+6uHNCACPwAAArF0RVh0'
  + 'YXBwbGljYXRpb24vdm5kLmV4Y2FsaWRyYXcranNvbgB7InZlcnNpb24iOiIxIiwiZW5jb2RpbmciOiJic3RyaW5nIiwiY29tcHJlc3NlZCI6dHJ1ZSwiZW5jb2RlZCI6InicdVJdT8IwXHUwMDE0fe'
  + 'dXLOXVhHVcdTAwMWIweFx1MDAxNI1BjcavaGJ8qOtlNCvt0pavXHUwMDEw/rtthytgXFyTJvfcc++5Pbu7Tlx1MDAxNCGzrVx1MDAwMY0jXHUwMDA0m4JwRlx1MDAxNVmjXHUwMDBih69AaSaFTSU+'
  + '1nKpXG7PnDFcdTAwMGXjXq+hXHUwMDAxh1x1MDAwNVxio23i08ZRtPO3zTDqyOuPm4m+vddp9fRcbm/D7ejumTz6Uk/6VVdQXHUwMDE4XCJKXHUwMDBlIbWxeNxG25NozaiZWyRcdTAwMGLQXHUwMD'
  + 'FjWDk3btysxZqOx4XaKFnBRHKpnGxcdTAwMTeDO0H0m1x1MDAxNFWp5FLQlmNcdTAwMTRcdTAwMTG6Jsq+MvCsXHUwMDA3/MVsfXdrjTVcdTAwMGWdabxcdTAwMWZGTM7w/6qsaDlcdTAwMTegnZO4'
  + 'RWVNXG5m3ONxXHUwMDFjXuEmrKfUm/5cdTAwMTVmUmRcdTAwMDFT57pYct7CTFBwXlwiXHUwMDEyn6hcdHpQO2FrXHUwMDAw1yHBaTpI+jhcdTAwMGaiZ1x1MDAwYnGMPUjhV1x1MDAwM8f9ZJiP0i'
  + 'xcdTAwMGbq+squiPFNZ4RrXGJWu1x1MDAxMa7D+pyMsawpaYrwcJRnXHUwMDE5xiOMXHUwMDA3oS1nojqv4bKogo5H9/b2XHUwMDA2IVLXL8a2tOlmQ9GKwfry7+/uzvyHLGnvK926u/l2+87+XHUw'
  + 'MDA3SVx1MDAxZtNfIn0hMzZUAAAAAElFTkSuQmCC',
  'base64');
const REAL_SVG =
  '<svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 44" width="60" height="44"><!-- svg-source:excalidraw --><metadata><!-- payload-'
  + 'type:application/vnd.excalidraw+json --><!-- payload-version:2 --><!-- payload-start -->eyJ2ZXJzaW9uIjoiMSIsImVuY29kaW5nIjoiYnN0cmluZyIsImNvbXByZXNzZW'
  + 'QiOnRydWUsImVuY29kZWQiOiJ4nHVT207DMFxmfecrqvCKxNJ17PLIRWhcXFx1MDAwNVx1MDAwM4GEeFxijbdFzZIqyW5M+3ecdDRbXHUwMDExrVTJx8c+9pG7OUpcdTAwMTLi1iWQQUJglTMpuGFL'
  + 'cuLxXHUwMDA1XHUwMDE4K7TCVFx1MDAxYWKr5yZcdTAwMGbMsZAwOD2taCBhXHUwMDA2yllMfGCcJJvwxYzgnrx8v76wN3e2XTy9wGt33b99Zo+hNJB+1Vxy5I6piYSYWiHeqqP1QbRcdTAwMTTcTV'
  + 'x1MDAxMclcIjRcdTAwMDUxmTo/blZjVcf9QuuMLuBCS2287DFcdTAwMDX/RtEvllx1MDAxN1x1MDAxM6PnitdcdTAwMWNnmLIlM7hl5KFcdTAwMDdy5NahO1qDxpGGxttuxLSB/1eFopOpXHUwMDAy'
  + '652kNapLllx1MDAwYueXp624hZ+wXHUwMDFj8mD6Z5zJsFx1MDAxOVxmvetqLmVcclx1MDAwYsXBe0lY60BN8Z3aXHUwMDAx21x1MDAwMvhcdTAwMGUpbbfP0lx1MDAwZe1F0cZB7GNcdTAwMGZahd'
  + 'OgrU7a7fXbWS+q20s8XHUwMDExXHUwMDE3mo6ZtFx1MDAxMK32I1xc7Z1P3GReclaV0G6/l2WU9ik9i02lUEVzcKnzXCKqXHUwMDA0dIvf0JSwslx1MDAxYzlsienqPtFCwUfi2yPpbsdcbnNQXCLW'
  + '2YPuNYcrxb5kc1x0slx1MDAxMLA8/3sxx+PwXHUwMDEwJG2DvP9j/Iqb7dH2XHUwMDA3XHUwMDFj3OVTIn0=<!-- payload-end --></metadata><defs><style class="style-fonts">\n '
  + '     </style></defs><rect x="0" y="0" width="60" height="44" fill="#ffffff"></rect><g stroke-linecap="round" transform="translate(10 10) rotate(0 20 1'
  + '2)"><path d="M0 0 C11.89 0.23, 23.91 -0.7, 40 0 M0 0 C8.44 -0.06, 16.38 -0.02, 40 0 M40 0 C39.1 6.78, 40.79 13.64, 40 24 M40 0 C40.16 7.79, 40.24 16.3'
  + '7, 40 24 M40 24 C26.22 24.76, 11.2 23.88, 0 24 M40 24 C30.18 24.48, 20.09 24.24, 0 24 M0 24 C0.05 17.92, 0.21 12.97, 0 0 M0 24 C-0.39 16.96, -0.12 10.'
  + '41, 0 0" stroke="#1e1e1e" stroke-width="2" fill="none"></path></g></svg>';

// PNGs made by hand, for the shapes a real export does not have.
const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
function chunk(name, data = Buffer.alloc(0)) {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), Buffer.from(data)]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(body.length - 4); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IHDR = chunk('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0])), IDAT = chunk('IDAT', deflateSync(Buffer.alloc(5))), IEND = chunk('IEND');
const png = (...extra) => Buffer.concat([SIG, IHDR, IDAT, ...extra, IEND]);
const scene = (type = 'excalidraw') => JSON.stringify({ type, version: 2, source: 'https://excalidraw.com', elements: [{ id: 'a', type: 'rectangle' }], appState: {}, files: {} });

const GARBAGE = [undefined, null, 0, NaN, true, {}, [], () => {}, Symbol('x'), '', ' ', '{', '[]', 'null', '"excalidraw"', '\0\0\0', '\uFEFF', '\uD800', '```', '```mermaid', '---', '---\n---', '%%{', '%%', ';', '<', '<!--', '<?', '<svg',
  new Uint8Array(0), new Uint8Array(7), new Uint8Array(64).fill(255), new ArrayBuffer(8), SIG, Buffer.concat([SIG, Buffer.alloc(40, 255)])];

/* ---------- Excalidraw ---------- */
test('real Excalidraw exports are recognised', () => {
  assert.equal(isExcalidrawPng(REAL_PNG), true);
  assert.equal(isExcalidrawPng(new Uint8Array(REAL_PNG)), true);
  assert.equal(isExcalidrawSvg(REAL_SVG), true);
  assert.equal(isExcalidrawSvg(`\uFEFF<?xml version="1.0" standalone="no"?>\r\n<!-- hi -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x.dtd">\n${REAL_SVG}`), true);
});
test('PNG: only a text chunk with the right name counts', () => {
  assert.equal(isExcalidrawPng(png(chunk('tEXt', `${TYPE}\0{}`))), true);
  assert.equal(isExcalidrawPng(png(chunk('tEXt', 'Software\0Paint'), chunk('tEXt', `${TYPE}\0{}`))), true, 'other text chunks may come first');
  assert.equal(isExcalidrawPng(png()), false, 'a plain picture');
  assert.equal(isExcalidrawPng(png(chunk('tEXt', `Comment\0${TYPE}`))), false, 'the words inside another text');
  assert.equal(isExcalidrawPng(png(chunk('tEXt', `${TYPE}s\0{}`))), false, 'a longer name');
  assert.equal(isExcalidrawPng(png(chunk('tEXt', TYPE))), false, 'a name with nothing after it');
  assert.equal(isExcalidrawPng(png(chunk('zTXt', `${TYPE}\0{}`))), false);
  assert.equal(isExcalidrawPng(Buffer.concat([png(), chunk('tEXt', `${TYPE}\0{}`)])), false, 'after the end of the picture');
});
test('PNG: cut off at any byte it is a "no", not a crash', () => {
  const whole = png(chunk('tEXt', `${TYPE}\0{}`)), end = whole.length - IEND.length;
  for (let n = 0; n < whole.length; n++) assert.equal(isExcalidrawPng(whole.subarray(0, n)), n >= end, `${n} bytes`);
});
test('PNG: works on a window into a bigger buffer, and stays quick on a big picture', () => {
  const p = png(chunk('tEXt', `${TYPE}\0{}`)), big = Buffer.concat([Buffer.alloc(13, 1), p, Buffer.alloc(9, 1)]);
  assert.equal(isExcalidrawPng(new Uint8Array(big.buffer, big.byteOffset + 13, p.length)), true);
  const huge = Buffer.concat([SIG, IHDR, chunk('IDAT', Buffer.alloc(1e6)), ...Array(30).fill(chunk('IDAT', Buffer.alloc(1000))), chunk('tEXt', `${TYPE}\0{}`), IEND]), t = performance.now();
  assert.equal(isExcalidrawPng(huge), true);
  assert.ok(performance.now() - t < 50);
});
test('SVG: a plain picture, and writing about the format, are not drawings', () => {
  assert.equal(isExcalidrawSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>'), false);
  assert.equal(isExcalidrawSvg(REAL_SVG.replace(/<metadata>.*<\/metadata>/, '<metadata></metadata>')), false, 'exported without the drawing inside');
  assert.equal(isExcalidrawSvg(`Look for <!-- payload-type:${TYPE} --> and <!-- payload-start --> in the <svg> file.`), false);
  assert.equal(isExcalidrawSvg(`<!doctype html><html><body>${REAL_SVG}</body></html>`), false, 'a web page with one in it');
});
test('JSON files and the clipboard are told apart', () => {
  assert.equal(isExcalidrawJson(scene()), true);
  assert.equal(isExcalidrawJson('\uFEFF' + JSON.stringify(JSON.parse(scene()), null, 2)), true);
  assert.equal(isExcalidrawClipboard(scene('excalidraw/clipboard')), true);
  assert.equal(isExcalidrawJson(scene('excalidraw/clipboard')), false);
  assert.equal(isExcalidrawClipboard(scene()), false);
  for (const no of [scene('excalidrawlib'), '{"type":"excalidraw"}', '{"type":"excalidraw","elements":{}}', '["excalidraw"]', '{"a":{"type":"excalidraw","elements":[]}}', scene().slice(0, -1), `see: ${scene()}`]) {
    assert.equal(isExcalidrawJson(no), false, no.slice(0, 50));
  }
});

/* ---------- Mermaid ---------- */
/* samples-begin */
const DIAGRAMS = {
  flow: 'graph TD;\n    A-->B;\n    A-->C;\n    B-->D;\n    C-->D;',
  'flow, one line': 'graph LR; A-->B; B-->C',
  'flow with shapes': 'flowchart LR\n  A[Hard edge] -->|Link text| B(Round edge)\n  B --> C{Decision}\n  C -->|One| D[Result one]',
  'flow with open links': 'flowchart TB\n  A --- B\n  B -.-> C\n  C ==> D\n  D -- text --> E',
  'flow, subgraph first': 'flowchart TB\n    subgraph one\n    a1-->a2\n    end',
  'flow, lone node first': 'graph TD\n  Start\n  Start --> Stop',
  'flow without a direction': 'graph\n  A[Start] --> B[Stop]',
  'flow with settings': '---\ntitle: Node\n---\n%%{init: {"theme": "dark"}}%%\n%% a comment\nflowchart LR\n    id1[Text] --> id2',
  'flow in another language': 'flowchart LR\n  Größe[Größe wählen] --> 完成[完成]',
  sequence: 'sequenceDiagram\n    participant Alice\n    Alice->>John: Hello John, how are you?\n    John-->>Alice: Great!',
  'sequence, message first': 'sequenceDiagram\n  Alice->>+John: Hello\n  Note right of John: thinks\n  John-->>-Alice: Hi',
  class: 'classDiagram\n    Animal <|-- Duck\n    Animal : +int age\n    class Duck{\n      +swim()\n    }',
  state: 'stateDiagram-v2\n    [*] --> Still\n    Still --> Moving\n    Moving --> [*]',
  er: 'erDiagram\n    CUSTOMER ||--o{ ORDER : places\n    ORDER ||--|{ LINE-ITEM : contains',
  'er, entity first': 'erDiagram\n  CAR {\n    string id\n  }\n  CAR ||--o{ DRIVER : allows',
  gantt: 'gantt\n    title A Gantt Diagram\n    dateFormat YYYY-MM-DD\n    section Section\n        A task          :a1, 2014-01-01, 30d\n        Another task    :after a1, 20d',
  pie: 'pie title Pets adopted by volunteers\n    "Dogs" : 386\n    "Cats" : 85.5',
  'pie, title below': 'pie showData\n  title Elements\n  "Calcium" : 42.96\n  "Iron" : 5',
  journey: 'journey\n    title My working day\n    section Go to work\n      Make tea: 5: Me\n      Do work: 1: Me, Cat',
  timeline: 'timeline\n    title History of Social Media\n    2002 : LinkedIn\n    2004 : Facebook : Google',
  mindmap: 'mindmap\n  root((mindmap))\n    Origins\n      Long history\n    Tools\n      Pen and paper',
  quadrant: 'quadrantChart\n    title Reach\n    x-axis Low Reach --> High Reach\n    quadrant-1 We should expand\n    Campaign A: [0.3, 0.6]',
  requirement: 'requirementDiagram\n\n    requirement test_req {\n    id: 1\n    text: the test text.\n    risk: high\n    verifymethod: test\n    }',
  git: 'gitGraph\n   commit\n   branch develop\n   checkout develop\n   commit\n   checkout main\n   merge develop',
  'git with a colon': 'gitGraph LR:\n   commit id: "Alpha"\n   commit',
  c4: 'C4Context\n  title System Context\n  Person(customerA, "Customer A", "A customer")\n  System(SystemAA, "Banking")\n  Rel(customerA, SystemAA, "Uses")',
  xychart: 'xychart-beta\n    title "Sales"\n    x-axis [jan, feb, mar]\n    y-axis "Revenue" 0 --> 100\n    bar [50, 60, 75]',
  sankey: 'sankey-beta\n\nAgricultural waste,Bio-conversion,124.729\nBio-conversion,Liquid,0.597',
  block: 'block-beta\ncolumns 3\na["A"] b c\nd e f',
  packet: 'packet-beta\n0-15: "Source Port"\n16-31: "Destination Port"',
  architecture: 'architecture-beta\n    group api(cloud)[API]\n    service db(database)[Database] in api\n    service disk1(disk)[Storage] in api\n    db:L -- R:disk1',
  kanban: 'kanban\n  Todo\n    [Create Documentation]\n    docs[Create Blog about the new diagram]\n  id2[In progress]\n    id6[Create renderer]',
  treemap: 'treemap-beta\n"Section 1"\n    "Leaf 1.1": 12\n    "Leaf 1.2": 20',
  radar: 'radar-beta\n  axis m["Math"], s["Science"], e["English"]\n  curve a["Alice"]{85, 90, 80}',
};
/* samples-end */
test('bare Mermaid of every common kind is recognised and comes back whole', () => {
  for (const [name, src] of Object.entries(DIAGRAMS)) {
    assert.equal(mermaidText(src), src, name);
    assert.equal(mermaidText(`\n\n${src.replaceAll('\n', '\r\n')}\r\n  `), src, `${name}, from Windows`);
  }
});
test('a ```mermaid block gives what is inside it', () => {
  assert.equal(mermaidText('```mermaid\ngraph TD\n  A-->B\n```'), 'graph TD\n  A-->B');
  assert.equal(mermaidText('\n\n  ``` Mermaid  \r\n\r\ngraph TD\r\n  A-->B\r\n\r\n  ```\r\n\r\n'), 'graph TD\n  A-->B');
  assert.equal(mermaidText('~~~~mermaid\nsomethingNew-beta\n  whatever ``` ~~~\n~~~~~'), 'somethingNew-beta\n  whatever ``` ~~~', 'the block says what it is, so new kinds pass');
  assert.equal(mermaidText('```mermaid\nmindmap\n  root\n    a'), 'mindmap\n  root\n    a', 'the last line was not copied');
});
test('a block with other writing around it stays a note, and so do other blocks', () => {
  for (const no of ['Here it is:\n```mermaid\ngraph TD\nA-->B\n```', '```mermaid\ngraph TD\nA-->B\n```\nWhat do you think?', '```mermaid\ngraph TD\nA-->B\n```\n\n```mermaid\npie\n"a": 1\n```',
    '```js\ngraph TD\nA-->B\n```', '```mermaid\n```', '```mermaid\n\n  \n```', '```mermaidish\ngraph TD\nA-->B\n```', '```\ngraph TD\nA-->B\n```']) assert.equal(mermaidText(no), null, no);
});
test('ordinary notes are never taken for Mermaid', () => {
  for (const no of [
    'graph paper is nice', 'pie recipe', 'graph', 'pie', 'timeline', 'mindmap', 'flowchart TD', 'sequenceDiagram',
    'graph paper is nice\nbuy more --> soon', 'Graph TD is how it starts', 'graph\npaper\npens', 'graph\n---\nnotes', 'graph\nold --- new', 'graph LR\nis a direction\n---\nremember',
    'pie recipe\n"flour": 200', 'pie\nflour: 200\nbutter: 100', 'pie\n- apples\n- sugar', 'pie title ideas\nsomething funny',
    'timeline\n- Monday: start\n- Friday: finish', 'timeline\n2002: school\n2010: work', 'timeline\ntitle of the talk\nwho comes', 'timeline for the project\n2002 : x',
    'mindmap\n- ideas\n  - food', 'mindmap\nideas\nfood', 'mindmap ideas\n  one\n    two', 'mindmap\n  1. one\n    two',
    'journey to the west\nsection one', 'journey\nDay 1: 5 km\nDay 2: 7 km', 'journey\ntitle ideas\nsomething',
    'gantt\nask Bob: tomorrow', 'gantt chart due 2026-01-01', 'gantt\ntitle to be decided', 'kanban\n- todo\n- doing', 'kanban\n  todo\n    buy milk', 'kanban\n  todo\n    [x] milk',
    'block\nparty on Friday', 'block 3\ncolumns 3', 'packet\nof crisps', 'architecture\ngroup meeting at 5', 'sankey\none, two, three', 'treemap\nlook this up',
    'classDiagram\nneeds more work', 'erDiagram\nask about this', 'sequenceDiagram\nis a kind of diagram', 'stateDiagram\nlook at this later', 'gitGraph\nmakes pretty pictures', 'C4Context\nis hard to read',
    'Shopping\ngraph TD\nA-->B', '# graph TD\nA-->B', 'A --> B', '---\ntitle: my note\n---\ngraph paper', '---\ntitle: my note', '%% just a remark', 'https://mermaid.js.org/', '{"type":"excalidraw","elements":[]}',
  ]) assert.equal(mermaidText(no), null, no);
});

/* ---------- binary or text ---------- */
test('looksBinary: text of any language is text', () => {
  for (const s of ['', 'hello', 'tab\tnew line\r\n\f', 'नमस्ते दुनिया', '你好，世界', '🙂🙃', '\uFEFFwith a mark', '\x1b[31mred\x1b[0m', 'x'.repeat(20000)]) assert.equal(looksBinary(text(s)), false, s.slice(0, 20));
  for (let i = 0; i < 4; i++) assert.equal(looksBinary(text('x'.repeat(i) + '🙂'.repeat(4000))), false, 'a letter cut in half at 8 KB');
  assert.equal(looksBinary(Buffer.from('Caf\xe9 cr\xe8me, d\xe9j\xe0 vu, na\xefve but still mostly plain letters', 'latin1')), false, 'old Western text');
});
test('looksBinary: files that are not text', () => {
  const noise = Uint8Array.from({ length: 4000 }, (_, i) => ((i * 7919 + 13) ^ (i >> 3)) & 255);
  for (const [name, b] of Object.entries({ png: REAL_PNG, zip: Buffer.from('PK\x03\x04\x14\0\0\0', 'latin1'), gzip: Buffer.from([0x1f, 0x8b, 8, 1, 200, 201, 3, 4]), pdf: text('%PDF-1.7\n1 0 obj'), noise, 'one zero': text('abc\0def'), utf16: Buffer.from('hello', 'utf16le') })) {
    assert.equal(looksBinary(b), true, name);
  }
});

/* ---------- garbage ---------- */
const ALL = { isExcalidrawJson, isExcalidrawSvg, isExcalidrawPng, isExcalidrawClipboard, looksBinary, mermaidText };
test('nothing throws, whatever comes in', () => {
  for (const [name, fn] of Object.entries(ALL)) for (const g of GARBAGE) {
    const r = fn(g);
    assert.ok(name === 'looksBinary' ? typeof r === 'boolean' : !r, `${name}(${String(g).slice(0, 20)})`);
  }
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const seeds = [REAL_SVG, scene(), scene('excalidraw/clipboard'), ...Object.values(DIAGRAMS), '```mermaid\ngraph TD\nA-->B\n```'];
  for (let i = 0; i < 4000; i++) { // real things with pieces cut out, repeated and scrambled
    const s = seeds[rnd(seeds.length)], a = rnd(s.length), b = rnd(s.length), t = s.slice(0, a) + String.fromCharCode(rnd(300)) + s.slice(b);
    const p = Buffer.from(REAL_PNG); for (let k = 0; k < 4; k++) p[8 + rnd(p.length - 8)] = rnd(256);
    for (const fn of Object.values(ALL)) { fn(t); fn(p); fn(text(t)); }
  }
});
test('awkward input does not make it slow', () => {
  const n = 90_000, long = [' ', '-', '=', '->', '-.', '~', '%%{', '%%\n', '\n', '\n ', 'a:', 'a-', '[', '"', ';', '<!--', '|', '()', '{', '`', '\t', '1,', 'A--'];
  for (const s of long) for (const head of ['', 'graph TD\n', 'graph\n', 'sequenceDiagram\n', 'classDiagram\n', 'erDiagram\n', 'gantt\ntitle\n', 'pie\n', 'pie ', 'timeline\ntitle\n', 'mindmap\n  a\n', 'kanban\n  a\n', 'sankey\n', 'block\n', '```mermaid', '```mermaid\n', '---\n']) {
    const t = performance.now(), input = head + s.repeat(n / s.length);
    mermaidText(input); isExcalidrawSvg(`${input}<!-- payload-type:${TYPE} --><!-- payload-start -->`);
    assert.ok(performance.now() - t < 1000, `${JSON.stringify(head + s)} took ${Math.round(performance.now() - t)} ms`);
  }
  const t = performance.now();
  for (const fn of [isExcalidrawJson, isExcalidrawSvg, isExcalidrawClipboard, mermaidText]) fn('graph TD\n' + 'A-->B\n'.repeat(5e6));
  assert.ok(performance.now() - t < 1500, '30 MB of text');
});
