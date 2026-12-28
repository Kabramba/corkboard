import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { openDrawings } = createRequire(import.meta.url)('../electron/drawings.js');
const MODULE = fileURLToPath(new URL('../electron/drawings.js', import.meta.url));
const fsp = fs.promises, WIN = process.platform === 'win32', ROOT = process.getuid?.() === 0;

const made = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-draw-')); made.push(d); return d; };
test.after(() => { for (const d of made) try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* still locked on Windows */ } });

const sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 20);
const scene = (n = 1, pad = 0) => JSON.stringify({ type: 'excalidraw', version: 2, elements: Array.from({ length: n }, (_, i) => ({ id: 'e' + i })), appState: {}, files: {}, ...(pad && { pad: 'x'.repeat(pad) }) });
const ls = (...p) => { try { return fs.readdirSync(path.join(...p)).sort(); } catch { return []; } };
const at = (dir, f) => path.join(dir, 'drawings', f);
const temps = (dir) => [...ls(dir, 'drawings'), ...ls(dir, 'drawings', 'files')].filter((f) => f.endsWith('.tmp'));
const onDisk = (dir, id) => JSON.parse(fs.readFileSync(at(dir, `draft-${id}.json`), 'utf8'));
const fails = (code) => Object.assign(new Error(`${code}: made up for the test`), { code });
const until = async (ok) => { for (let i = 0; i < 400 && !ok(); i++) await new Promise((r) => setTimeout(r, 5)); assert.ok(ok(), 'waited too long'); };

// fs.promises with some calls replaced. `handle` changes what an opened temp file does.
const fake = ({ handle, ...over }) => ({ ...fsp, ...(handle && { open: async (f, flags) => {
  const h = await fsp.open(f, flags);
  return String(f).endsWith('.tmp') ? { writeFile: (d) => h.writeFile(d), sync: () => h.sync(), close: () => h.close(), ...handle(h) } : h;
} }), ...over });

/* ---------- the basics ---------- */
test('a board without drawings gets no drawings folder', async () => {
  const dir = tmp(), d = openDrawings(dir);
  assert.equal(await d.read('excalidraw', 'a'.repeat(20)), null);
  assert.equal(await d.readFile('a'.repeat(20) + '.png'), null);
  assert.deepEqual(await d.drafts(), []);
  await d.dropDraft('p1');
  assert.deepEqual(ls(dir), []);
});
test('put and read: every kind, named after its content', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(3), webp = Buffer.from('RIFF....WEBP'), svg = '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"><text>नमस्ते</text></svg>';
  assert.equal(await d.put('excalidraw', Buffer.from(s)), sha(s));
  assert.equal(await d.put('webp', new Uint8Array(webp)), sha(webp));
  assert.equal(await d.put('svg', svg), sha(svg));
  assert.deepEqual(ls(dir, 'drawings'), [`${sha(s)}.excalidraw`, `${sha(svg)}.svg`, `${sha(webp)}.webp`].sort());
  const back = await d.read('excalidraw', sha(s));
  assert.ok(Buffer.isBuffer(back));
  assert.equal(back.toString(), s);
  assert.deepEqual(await d.read('webp', sha(webp)), webp);
  assert.equal((await d.read('svg', sha(svg))).toString(), svg);
  assert.equal(await d.read('webp', sha(s)), null, 'the right name with the wrong kind');
  assert.deepEqual(ls(dir), ['drawings'], 'and no files folder until there is a picture');
});
test('text, typed arrays, windows into buffers and array buffers all work', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(2), b = Buffer.concat([Buffer.from('before'), Buffer.from(s), Buffer.from('after')]);
  const window = new Uint8Array(b.buffer, b.byteOffset + 6, s.length);
  for (const form of [s, Buffer.from(s), window, new DataView(b.buffer, b.byteOffset + 6, s.length), new Uint8Array(window).buffer]) assert.equal(await d.put('excalidraw', form), sha(s));
  assert.equal(ls(dir, 'drawings').length, 1);
});
test('changing the bytes after put does not change what is saved', async () => {
  const d = openDrawings(tmp()), b = Buffer.from('a still picture'), name = sha(b), p = d.put('webp', b);
  b.fill(0);
  assert.equal(await p, name);
  assert.equal((await d.read('webp', name)).toString(), 'a still picture');
});
test('things that are not drawings are refused and leave nothing behind', async () => {
  const dir = tmp(), d = openDrawings(dir);
  for (const bad of ['nope', '[]', 'null', '{"type":"excalidraw"}', '{"type":"excalidraw","elements":{}}', '{"type":"excalidrawlib","elements":[]}', scene().slice(0, -1)]) await assert.rejects(d.put('excalidraw', bad), /not an Excalidraw drawing/, bad);
  for (const bad of ['just text', '{"svg":1}', '<svgish>', '&lt;svg>', Buffer.from([0x3c, 0x73, 0x76, 0x67, 0x3e, 0xff, 0xfe])]) await assert.rejects(d.put('svg', bad), /not an SVG/, String(bad));
  for (const none of ['', Buffer.alloc(0), null, undefined, 7, {}, []]) await assert.rejects(d.put('webp', none), /nothing in it/);
  for (const kind of ['png', '', '../webp', 'constructor', null]) { await assert.rejects(d.put(kind, 'x'), /not a kind of drawing file/); await assert.rejects(d.read(kind, 'a'.repeat(20)), /not a kind of drawing file/); }
  assert.deepEqual(ls(dir), []);
});
test('over 50 MB is refused, with the size in the message', async () => {
  const dir = tmp(), d = openDrawings(dir), big = Buffer.alloc(50 * 1024 * 1024 + 1, 32);
  await assert.rejects(d.put('webp', big), /It is 51 MB, and the limit is 50 MB/);
  await assert.rejects(d.putFile('image/png', big), /limit is 50 MB/);
  assert.deepEqual(ls(dir), []);
  assert.equal(await d.put('webp', big.subarray(1)), sha(big.subarray(1)), 'exactly 50 MB is fine');
});
test('pictures: known types only, stored once', async () => {
  const dir = tmp(), d = openDrawings(dir), b = Buffer.from('picture');
  const types = { 'image/png': 'png', 'image/jpeg': 'jpg', 'IMAGE/JPG': 'jpg', 'image/jfif': 'jpg', 'image/svg+xml; charset=utf-8': 'svg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'image/bmp': 'bmp', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico' };
  for (const [mime, ext] of Object.entries(types)) {
    assert.equal(await d.putFile(mime, b), `${sha(b)}.${ext}`);
    assert.deepEqual(await d.readFile(`${sha(b)}.${ext}`), b);
  }
  assert.equal(ls(dir, 'drawings', 'files').length, new Set(Object.values(types)).size);
  for (const no of ['text/html', 'image/tiff', 'image/png/../../x', 'png', '', null, undefined, 'constructor', '__proto__']) await assert.rejects(d.putFile(no, b), /does not know this kind of picture/, String(no));
});

/* ---------- names that try to get out ---------- */
test('no name reaches outside the folder', async () => {
  const dir = tmp(), d = openDrawings(dir), ok = sha('x');
  await d.put('webp', 'x'); await d.putFile('image/png', 'x');
  fs.writeFileSync(path.join(dir, 'board.json'), 'secret'); fs.writeFileSync(at(dir, 'board.json'), 'secret');
  for (const bad of ['../board.json', '..\\board.json', '../board', 'board', `../drawings/${ok}`, `./${ok}`, `${ok}/`, `${ok}\0`, `${ok}\n`, ` ${ok}`, ok.toUpperCase(), ok.slice(1), ok + '0', '/etc/passwd', 'C:\\x', 'file://x', '', '.', '..', null, undefined, 5, {}, [ok], { toString: () => ok }]) {
    assert.equal(await d.read('webp', bad), null, String(bad));
    assert.equal(await d.readFile(typeof bad === 'string' ? bad + '.png' : bad), null, String(bad));
  }
  for (const bad of [`${ok}.exe`, `${ok}.png.exe`, `${ok}.png/..`, `${ok}.PNG`, ok, `../${ok}.webp`, `files/${ok}.png`, [`${ok}.png`]]) assert.equal(await d.readFile(bad), null, String(bad));
  for (const bad of ['', '..', '../x', 'a/b', 'a\\b', 'a.b', 'a b', 'A', 'x\0', 'x\n', 'é', 'x'.repeat(65), null, undefined, 5, {}, ['a']]) {
    await assert.rejects(d.draft(bad, { seq: 1 }), /name Corkboard cannot use/, String(bad));
    await assert.rejects(d.dropDraft(bad), /name Corkboard cannot use/, String(bad));
  }
  assert.deepEqual(ls(dir), ['board.json', 'drawings']);
  assert.deepEqual(ls(dir, 'drawings'), [`${ok}.webp`, 'board.json', 'files'].sort());
});

/* ---------- damage ---------- */
test('a good file is never written again', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(4), name = await d.put('excalidraw', s), f = at(dir, `${name}.excalidraw`);
  fs.utimesSync(f, 1000, 1000);
  const before = fs.statSync(f, { bigint: true });
  await d.put('excalidraw', s);
  await openDrawings(dir, {}).put('excalidraw', s);
  const after = fs.statSync(f, { bigint: true });
  assert.equal(after.mtimeNs, before.mtimeNs); assert.equal(after.ino, before.ino);
});
test('damage is reported with the bytes, and the same save repairs it', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(5), name = await d.put('excalidraw', s), pic = await d.putFile('image/png', 'pixels');
  for (const broken of [s.slice(0, 20), '', '\0'.repeat(s.length), s + ' ']) {
    fs.writeFileSync(at(dir, `${name}.excalidraw`), broken);
    assert.deepEqual(await d.read('excalidraw', name), { damaged: true, bytes: Buffer.from(broken) });
    assert.equal(await d.put('excalidraw', s), name);
    assert.equal((await d.read('excalidraw', name)).toString(), s);
  }
  fs.writeFileSync(at(dir, `files/${pic}`), 'pixelz');
  assert.deepEqual(await d.readFile(pic), { damaged: true, bytes: Buffer.from('pixelz') });
  assert.equal(await d.putFile('image/png', 'pixels'), pic);
  assert.equal((await d.readFile(pic)).toString(), 'pixels');
  assert.deepEqual(temps(dir), []);
});
test('a drawing somebody changed in another program is kept beside the repaired one', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(2), other = scene(9), name = await d.put('excalidraw', s);
  fs.writeFileSync(at(dir, `${name}.excalidraw`), other);
  await d.put('excalidraw', s);
  const all = ls(dir, 'drawings'), kept = all.find((f) => f.startsWith(`${name}.changed-`));
  assert.equal(all.length, 2);
  assert.equal(fs.readFileSync(at(dir, kept), 'utf8'), other);
  assert.equal(fs.readFileSync(at(dir, `${name}.excalidraw`), 'utf8'), s);
});
test('a file far too big, or a folder with that name, counts as damaged and is not loaded', async () => {
  const dir = tmp(), d = openDrawings(dir), a = 'a'.repeat(20), b = 'b'.repeat(20);
  await d.put('webp', 'x');
  fs.writeFileSync(at(dir, `${a}.webp`), ''); fs.truncateSync(at(dir, `${a}.webp`), 51 * 1024 * 1024);
  fs.mkdirSync(at(dir, `${b}.webp`));
  assert.deepEqual(await d.read('webp', a), { damaged: true, bytes: null });
  assert.deepEqual(await d.read('webp', b), { damaged: true, bytes: null });
});

/* ---------- at the same time ---------- */
test('identical saves at the same moment share one write', async () => {
  const dir = tmp(); let opens = 0;
  const d = openDrawings(dir, { fs: fake({ handle: () => (opens++, {}) }) }), s = scene(6, 1e5);
  const names = await Promise.all(Array.from({ length: 40 }, () => d.put('excalidraw', s)));
  assert.deepEqual([...new Set(names)], [sha(s)]);
  assert.equal(opens, 1);
  assert.deepEqual(ls(dir, 'drawings'), [`${sha(s)}.excalidraw`]);
});
test('identical saves from separate stores are safe too', async () => {
  const dir = tmp(), s = scene(6, 1e5);
  await Promise.all(Array.from({ length: 12 }, () => openDrawings(dir, {}).put('excalidraw', s)));
  assert.deepEqual(ls(dir, 'drawings'), [`${sha(s)}.excalidraw`]);
  assert.equal((await openDrawings(dir).read('excalidraw', sha(s))).toString(), s);
});
test('a failed save does not spoil the next one', async () => {
  const dir = tmp(); let full = true;
  const d = openDrawings(dir, { fs: fake({ handle: (h) => ({ writeFile: async (b) => { if (full) throw fails('ENOSPC'); return h.writeFile(b); } }) }) });
  const two = await Promise.allSettled([d.put('webp', 'x'), d.put('webp', 'x')]);
  assert.deepEqual(two.map((r) => r.status), ['rejected', 'rejected']);
  full = false;
  assert.equal(await d.put('webp', 'x'), sha('x'));
});
test('many different saves, pictures and drafts together', async () => {
  const dir = tmp(), d = openDrawings(dir), jobs = [];
  for (let i = 0; i < 60; i++) jobs.push(d.put('excalidraw', scene(i)), d.putFile('image/png', `p${i % 20}`), d.draft('p' + (i % 5), { session: 1, seq: i, scene: scene(i) }));
  await Promise.all(jobs);
  for (const f of ls(dir, 'drawings').filter((f) => f.endsWith('.excalidraw'))) assert.equal(sha(fs.readFileSync(at(dir, f))), f.slice(0, 20));
  assert.equal(ls(dir, 'drawings').filter((f) => f.endsWith('.excalidraw')).length, 60);
  assert.equal(ls(dir, 'drawings', 'files').length, 20);
  assert.deepEqual((await d.drafts()).map((x) => x.seq), [55, 56, 57, 58, 59]);
  assert.deepEqual(temps(dir), []);
});

/* ---------- drafts ---------- */
test('drafts: one file per paper, replaced, returned and dropped', async () => {
  const dir = tmp(), d = openDrawings(dir), full = { paper: 'p1', base: null, next: null, session: 1, seq: 1, rect: [0, 0, 9, 9], x: 1, y: 2, w: 3, f: [], scene: { elements: [] } };
  assert.equal(await d.draft('p1', full), true);
  assert.equal(await d.draft('p1', { ...full, seq: 2 }), true);
  await d.draft('p2', { ...full, paper: 'wrong' });
  assert.deepEqual(ls(dir, 'drawings'), ['draft-p1.json', 'draft-p2.json']);
  assert.deepEqual(await openDrawings(dir, {}).drafts(), [{ ...full, seq: 2 }, { ...full, paper: 'p2' }], 'after a restart, and paper is always the id of the file');
  await d.dropDraft('p1'); await d.dropDraft('p1');
  assert.deepEqual((await d.drafts()).map((x) => x.paper), ['p2']);
});
test('drafts are copied when they are handed over', async () => {
  const d = openDrawings(tmp()), o = { session: 1, seq: 1, scene: { a: 1 } }, p = d.draft('p', o);
  o.scene.a = 2; await p;
  assert.equal((await d.drafts())[0].scene.a, 1);
});
// A store whose temp-file writes wait until they are let through.
function gated(dir) {
  const waiting = [], seen = [];
  const d = openDrawings(dir, { fs: fake({ handle: (h) => ({ writeFile: async (b) => { seen.push(JSON.parse(b).seq); await new Promise((r) => waiting.push(r)); return h.writeFile(b); } }) }) });
  return { d, seen, waiting, next: async () => { await until(() => waiting.length); waiting.shift()(); } };
}
test('while one draft is being written only the newest of the rest waits', async () => {
  const dir = tmp(), { d, seen, next } = gated(dir), done = [];
  const all = [1, 2, 3, 4, 5].map((seq) => d.draft('p', { session: 1, seq }).then((r) => { done.push(seq); return r; }));
  await next(); await all[0];
  assert.deepEqual(done, [1]);
  assert.equal(onDisk(dir, 'p').seq, 1);
  await next();
  assert.deepEqual(await Promise.all(all), [true, true, true, true, true]);
  assert.deepEqual(seen, [1, 5], '2, 3 and 4 were never written');
  assert.equal(onDisk(dir, 'p').seq, 5);
});
test('papers do not wait for each other', async () => {
  const dir = tmp(), { d, waiting, next } = gated(dir), a = d.draft('a', { seq: 1 }), b = d.draft('b', { seq: 2 });
  await until(() => waiting.length === 2);
  await next(); await next(); await Promise.all([a, b]);
});
test('a drop always wins over the drafts before it', async () => {
  const dir = tmp(), { d, next, seen } = gated(dir);
  const a = d.draft('p', { session: 1, seq: 1 }), b = d.draft('p', { session: 1, seq: 2 }), gone = d.dropDraft('p');
  await next();
  assert.deepEqual([await a, await b, await gone], [true, false, undefined]);
  assert.deepEqual(seen, [1]);
  assert.deepEqual(ls(dir, 'drawings'), []);
});
test('nothing late brings a dropped draft back', async () => {
  for (const [name, live, late] of [['same session', 5, 5], ['older session', 5, 4], ['same text session', 'kq3', 'kq3'], ['text session before it', 'b', 'a']]) {
    const dir = tmp(), d = openDrawings(dir);
    if (late !== live && typeof live === 'string') await d.draft('p', { session: late, seq: 1 });
    await d.draft('p', { session: live, seq: 10 });
    const [, x, y] = await Promise.all([d.dropDraft('p'), d.draft('p', { session: late, seq: 9 }), d.draft('p', { session: late, seq: 11 })]);
    assert.deepEqual([x, y], [false, false], name);
    assert.equal(await d.draft('p', { session: late, seq: 99 }), false, name);
    assert.deepEqual(ls(dir, 'drawings'), [], name);
    assert.equal(await d.draft('p', { session: typeof live === 'number' ? 6 : 'c', seq: 1 }), true, 'a new session starts again');
    assert.equal(onDisk(dir, 'p').seq, 1);
  }
});
test('that also holds when the only draft before the drop had failed', async () => {
  const dir = tmp(); let full = true;
  const d = openDrawings(dir, { fs: fake({ handle: (h) => ({ writeFile: async (b) => { if (full) throw fails('ENOSPC'); return h.writeFile(b); } }) }) });
  await assert.rejects(d.draft('p', { session: 3, seq: 1 }), /disk is full/);
  await d.dropDraft('p'); full = false;
  assert.equal(await d.draft('p', { session: 3, seq: 2 }), false);
  assert.deepEqual(ls(dir, 'drawings'), []);
});
test('an older session or seq never replaces a newer draft', async () => {
  const dir = tmp(), d = openDrawings(dir);
  await d.draft('p', { session: 2, seq: 5 });
  assert.equal(await d.draft('p', { session: 2, seq: 4 }), false);
  assert.equal(await d.draft('p', { session: 1, seq: 50 }), false);
  assert.deepEqual([onDisk(dir, 'p').session, onDisk(dir, 'p').seq], [2, 5]);
  assert.equal(await d.draft('p', { session: 3, seq: 1 }), true);
  assert.equal(await d.draft('p', { session: 2, seq: 6 }), false, 'the session before it is over');
  assert.equal(onDisk(dir, 'p').session, 3);
  const e = openDrawings(tmp()); // text sessions: the one seen last is the newest
  assert.deepEqual([await e.draft('p', { session: 'a', seq: 9 }), await e.draft('p', { session: 'b', seq: 1 }), await e.draft('p', { session: 'a', seq: 10 })], [true, true, false]);
});
test('drafts without a session or seq are simply saved in order', async () => {
  const dir = tmp(), d = openDrawings(dir);
  await d.draft('p', { v: 1 }); await d.draft('p', { v: 2 }); await d.dropDraft('p');
  assert.equal(await d.draft('p', { v: 3 }), true);
  assert.equal(onDisk(dir, 'p').v, 3);
});
test('a failed draft may be tried again with the same seq, and the last good one stays', async () => {
  const dir = tmp(); let full = false;
  const d = openDrawings(dir, { fs: fake({ handle: (h) => ({ writeFile: async (b) => { if (full) { await h.writeFile(b.slice(0, 5)); throw fails('ENOSPC'); } return h.writeFile(b); } }) }) });
  await d.draft('p', { session: 1, seq: 1 }); full = true;
  await assert.rejects(d.draft('p', { session: 1, seq: 3 }), { message: 'Your latest changes to the drawing could not be saved. The disk is full.', code: 'ENOSPC' });
  assert.equal(onDisk(dir, 'p').seq, 1);
  assert.deepEqual(temps(dir), []);
  full = false;
  assert.equal(await d.draft('p', { session: 1, seq: 2 }), true, 'the failed one does not count as newer');
  assert.equal(await d.draft('p', { session: 1, seq: 3 }), true);
  assert.equal(await d.draft('p', { session: 1, seq: 2 }), false);
  assert.equal(onDisk(dir, 'p').seq, 3);
});
test('drafts that cannot be read are put aside, the rest come back', async () => {
  const dir = tmp(), d = openDrawings(dir);
  await d.draft('good', { seq: 1 });
  const bad = { b1: '{"paper":"b1","sce', b2: '', b3: 'null', b4: '[1]', b5: '\0\0\0' };
  for (const [id, s] of Object.entries(bad)) fs.writeFileSync(at(dir, `draft-${id}.json`), s);
  for (const f of ['draft-x (1).json', 'draft-X.json', 'draft-.json', 'notes.txt', 'draft-y.sync-conflict-1.json']) fs.writeFileSync(at(dir, f), '{"seq":9}');
  fs.mkdirSync(at(dir, 'draft-dir.json'));
  assert.deepEqual(await d.drafts(), [{ seq: 1, paper: 'good' }]);
  assert.deepEqual(await d.drafts(), [{ seq: 1, paper: 'good' }]);
  const all = ls(dir, 'drawings');
  for (const [id, s] of Object.entries(bad)) {
    const kept = all.filter((f) => f.startsWith(`draft-${id}.`));
    assert.equal(kept.length, 1); assert.match(kept[0], /^draft-b\d\.damaged-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d-[0-9a-f]{6}\.json$/);
    assert.equal(fs.readFileSync(at(dir, kept[0]), 'utf8'), s, 'with everything that was in it');
  }
  for (const f of ['draft-x (1).json', 'draft-X.json', 'draft-.json', 'notes.txt', 'draft-y.sync-conflict-1.json', 'draft-dir.json']) assert.ok(all.includes(f), `${f} is left alone`);
});
test('a draft that is only locked is skipped and left where it is', async () => {
  const dir = tmp(); await openDrawings(dir).draft('a', { v: 1 }); await openDrawings(dir).draft('b', { v: 2 });
  const d = openDrawings(dir, { fs: fake({ readFile: async (f, o) => { if (String(f).includes('draft-a')) throw fails('EIO'); return fsp.readFile(f, o); } }) });
  assert.deepEqual((await d.drafts()).map((x) => x.paper), ['b']);
  assert.deepEqual(ls(dir, 'drawings'), ['draft-a.json', 'draft-b.json']);
});
test('drafts() waits for the writes that were asked for before it', async () => {
  const d = openDrawings(tmp()); d.draft('p', { seq: 1 }); d.draft('p', { seq: 2 }); d.draft('q', { seq: 3 }); d.dropDraft('q');
  assert.deepEqual(await d.drafts(), [{ seq: 2, paper: 'p' }]);
});
test('things that are not a draft are refused', async () => {
  const dir = tmp(), d = openDrawings(dir), loop = {}; loop.loop = loop;
  for (const bad of [null, undefined, 'text', 5, []]) await assert.rejects(d.draft('p', bad), /nothing in them/);
  await assert.rejects(d.draft('p', loop), /could not be saved/);
  assert.deepEqual(ls(dir), []);
});
test('one board folder has one store, however its path is written', () => {
  const dir = tmp();
  assert.equal(openDrawings(dir), openDrawings(path.join(dir, 'x', '..') + path.sep));
  assert.notEqual(openDrawings(dir), openDrawings(tmp()));
});

/* ---------- when the disk says no ---------- */
test('full disk at every step: a clear message, no half file, no temp file', async () => {
  for (const [step, handle] of Object.entries({
    'the write': (h) => ({ writeFile: async (b) => { await h.writeFile(b.slice(0, b.length >> 1)); throw fails('ENOSPC'); } }),
    'the flush': () => ({ sync: async () => { throw fails('ENOSPC'); } }),
    'the close': (h) => ({ close: async () => { await h.close(); throw fails('ENOSPC'); } }),
  })) {
    const dir = tmp(), d = openDrawings(dir, { fs: fake({ handle }) });
    await assert.rejects(d.put('excalidraw', scene()), { message: 'The drawing could not be saved. The disk is full.', code: 'ENOSPC' }, step);
    await assert.rejects(d.putFile('image/png', 'x'), { message: 'A picture in the drawing could not be saved. The disk is full.' }, step);
    await assert.rejects(d.draft('p', { a: 1 }), /The disk is full\.$/, step);
    assert.deepEqual([...ls(dir, 'drawings'), ...ls(dir, 'drawings', 'files')], ['files'], step);
  }
  const dir = tmp(), d = openDrawings(dir, { fs: fake({ mkdir: async () => { throw fails('ENOSPC'); } }) });
  await assert.rejects(d.put('webp', 'x'), /The disk is full/);
});
test('a full disk never touches the good or the damaged file that is there', async () => {
  const dir = tmp(), name = await openDrawings(dir).put('excalidraw', scene(3)), f = at(dir, `${name}.excalidraw`);
  fs.writeFileSync(f, scene(8));
  const d = openDrawings(dir, { fs: fake({ handle: () => ({ writeFile: async () => { throw fails('ENOSPC'); } }) }) });
  await assert.rejects(d.put('excalidraw', scene(3)), /disk is full/);
  assert.equal(fs.readFileSync(f, 'utf8'), scene(8));
  assert.deepEqual(ls(dir, 'drawings'), [`${name}.excalidraw`]);
});
test('a real write limit set by the system behaves the same', { skip: WIN }, async () => {
  const dir = tmp(), code = `const { openDrawings } = require(${JSON.stringify(MODULE)}); const d = openDrawings(${JSON.stringify(dir)});
    (async () => { await d.draft('p', { session: 1, seq: 1 }); await d.put('webp', 'small'); const out = [];
    for (const fn of [() => d.put('webp', Buffer.alloc(3e6, 1)), () => d.draft('p', { session: 1, seq: 2, pad: 'x'.repeat(3e6) })]) await fn().then(() => out.push('saved'), (e) => out.push(e.code + ' ' + e.message));
    require('fs').writeSync(1, JSON.stringify(out)); })()`;
  const p = spawn('sh', ['-c', 'ulimit -f 1000; exec "$0" -e "$1"', process.execPath, code], { stdio: ['ignore', 'pipe', 'inherit'] });
  let out = ''; p.stdout.on('data', (b) => { out += b; }); await new Promise((r) => p.on('close', r));
  assert.deepEqual(JSON.parse(out), ['EFBIG The drawing could not be saved. The disk does not accept a file this big.', 'EFBIG Your latest changes to the drawing could not be saved. The disk does not accept a file this big.']);
  assert.deepEqual(ls(dir, 'drawings'), [`${sha('small')}.webp`, 'draft-p.json'].sort());
  assert.equal(onDisk(dir, 'p').seq, 1);
});
test('a read-only board folder', { skip: WIN || ROOT }, async (t) => {
  const dir = tmp(), d = openDrawings(dir), name = await d.put('excalidraw', scene()); await d.draft('p', { session: 1, seq: 1 });
  fs.writeFileSync(at(dir, 'draft-bad.json'), 'broken');
  const bare = tmp();
  for (const f of [path.join(dir, 'drawings'), dir, bare]) fs.chmodSync(f, 0o555);
  t.after(() => { for (const f of [dir, path.join(dir, 'drawings'), bare]) fs.chmodSync(f, 0o755); });
  const no = /Corkboard is not allowed to change this folder/;
  await assert.rejects(d.put('excalidraw', scene(2)), no);
  await assert.rejects(d.putFile('image/png', 'x'), no);
  await assert.rejects(d.draft('p', { session: 1, seq: 2 }), no);
  await assert.rejects(d.dropDraft('p'), no);
  await assert.rejects(openDrawings(bare).put('webp', 'x'), no);
  assert.equal(await d.put('excalidraw', scene()), name, 'what is already there needs no writing');
  assert.equal((await d.read('excalidraw', name)).toString(), scene());
  assert.deepEqual((await d.drafts()).map((x) => [x.paper, x.seq]), [['p', 1]], 'drafts still come back');
  assert.ok(ls(dir, 'drawings').includes('draft-bad.json'));
});
test('a board folder that is gone is not made again', async () => {
  const dir = tmp(), d = openDrawings(dir); await d.put('webp', 'x');
  fs.renameSync(dir, dir + '-moved'); made.push(dir + '-moved');
  for (const save of [() => d.put('webp', 'y'), () => d.putFile('image/png', 'y'), () => d.draft('p', { a: 1 })]) await assert.rejects(save, /The board folder is gone\. It may have been moved, renamed or unplugged\./);
  assert.equal(await d.read('webp', sha('x')), null);
  assert.deepEqual(await d.drafts(), []);
  await d.dropDraft('p');
  assert.equal(fs.existsSync(dir), false);
});
test('something else called "drawings" is in the way', async () => {
  const dir = tmp(), d = openDrawings(dir); fs.writeFileSync(path.join(dir, 'drawings'), 'my own list');
  await assert.rejects(d.put('webp', 'x'), /could not be saved/);
  assert.equal(await d.read('webp', sha('x')), null);
  assert.deepEqual(await d.drafts(), []);
  assert.equal(fs.readFileSync(path.join(dir, 'drawings'), 'utf8'), 'my own list');
});
test('drives that cannot flush a folder still work; a real disk error does not pass as saved', { skip: WIN }, async () => {
  const folders = (code) => fake({ open: async (f, flags) => { if (flags === 'r') throw fails(code); return fsp.open(f, flags); } });
  for (const code of ['EINVAL', 'EPERM', 'ENOTSUP']) assert.equal(await openDrawings(tmp(), { fs: folders(code) }).put('webp', 'x'), sha('x'), code);
  await assert.rejects(openDrawings(tmp(), { fs: folders('EIO') }).put('webp', 'x'), /The disk reported an error/);
});

/* ---------- Windows ---------- */
test('Windows: a file that is locked for a moment is tried again, without blocking', async () => {
  for (const code of ['EPERM', 'EBUSY', 'EACCES']) {
    const dir = tmp(), left = { rename: 4, rm: 3, readFile: 3 }, tries = (name) => async (...a) => { if (left[name]-- > 0) throw fails(code); return fsp[name](...a); };
    const d = openDrawings(dir, { platform: 'win32', fs: fake({ rename: tries('rename'), rm: tries('rm'), readFile: tries('readFile') }) });
    let ticks = 0; const tick = setInterval(() => ticks++, 5);
    const name = await d.put('webp', 'x');
    assert.ok(ticks >= 5, 'other work went on meanwhile');
    clearInterval(tick);
    assert.equal((await d.read('webp', name)).toString(), 'x');
    await d.draft('p', { a: 1 }); await d.dropDraft('p');
    assert.deepEqual(ls(dir, 'drawings'), [`${name}.webp`]);
    assert.ok(Object.values(left).every((n) => n < 0), code);
  }
});
test('Windows: a file that stays locked gives up after about a second and cleans up', async () => {
  const dir = tmp(), t = Date.now(), d = openDrawings(dir, { platform: 'win32', fs: fake({ rename: async () => { throw fails('EPERM'); } }) });
  await assert.rejects(d.put('webp', 'x'), { code: 'EPERM', message: /another program may be holding the file/ });
  assert.ok(Date.now() - t > 500 && Date.now() - t < 4000);
  assert.deepEqual(ls(dir, 'drawings'), []);
});
test('Windows: other errors, and every error elsewhere, are not tried again', async () => {
  for (const [platform, code] of [['win32', 'ENOSPC'], ['linux', 'EPERM']]) {
    let n = 0; const d = openDrawings(tmp(), { platform, fs: fake({ rename: async () => { n++; throw fails(code); } }) });
    await assert.rejects(d.put('webp', 'x')); assert.equal(n, 1);
  }
});

/* ---------- temp files ---------- */
test('only our own temp files older than a day are cleared, once', async () => {
  const dir = tmp(); fs.mkdirSync(at(dir, 'files'), { recursive: true });
  const h = 'a'.repeat(20), r = '0123456789ab', old = new Date(Date.now() - 25 * 3600e3), young = new Date(Date.now() - 23 * 3600e3);
  const ours = [`${h}.excalidraw.${r}.tmp`, `draft-p1.json.${r}.tmp`, `files/${h}.png.${r}.tmp`, `${h}.changed-2026-01-01-00-00-00-abcdef.excalidraw.${r}.tmp`];
  const others = ['notes.tmp', `x.${r}.tmp`, `board.json.${r}.tmp`, `${h}.excalidraw`, 'draft-p1.json', `${h}.excalidraw.tmp`, `files/${h}.png`];
  for (const f of [...ours, ...others]) { fs.writeFileSync(at(dir, f), '{}'); fs.utimesSync(at(dir, f), old, old); }
  const recent = `${h}.webp.${r}.tmp`; fs.writeFileSync(at(dir, recent), 'x'); fs.utimesSync(at(dir, recent), young, young);
  const d = openDrawings(dir); await d.drafts();
  for (const f of ours) assert.equal(fs.existsSync(at(dir, f)), false, f);
  for (const f of [...others, recent]) assert.equal(fs.existsSync(at(dir, f)), true, f);
  fs.writeFileSync(at(dir, ours[0]), 'x'); fs.utimesSync(at(dir, ours[0]), old, old);
  await d.drafts(); await d.put('webp', 'y');
  assert.equal(fs.existsSync(at(dir, ours[0])), true, 'not looked for a second time');
  await openDrawings(dir, {}).put('webp', 'z');
  assert.equal(fs.existsSync(at(dir, ours[0])), false, 'a first save clears them as well');
});

/* ---------- big ones ---------- */
test('30 MB drawings, pictures and drafts', async () => {
  const dir = tmp(), d = openDrawings(dir), s = scene(10, 30e6), t = Date.now();
  const [name, pic, ok] = await Promise.all([d.put('excalidraw', s), d.putFile('image/png', Buffer.alloc(30e6, 7)), d.draft('p', { session: 1, seq: 1, scene: s })]);
  assert.equal((await d.read('excalidraw', name)).length, s.length);
  assert.equal((await d.readFile(pic)).length, 30e6);
  assert.equal(ok, true);
  assert.equal((await d.drafts())[0].scene, s);
  assert.ok(Date.now() - t < 20000);
});

/* ---------- pulled plug ---------- */
// The program is killed at a random moment while it saves without pause. Afterwards every file must be what its name
// says, every draft must open, and everything the program was told is saved must really be there.
const WORKER = `
const { openDrawings } = require(process.argv[1]), fs = require('fs'), d = openDrawings(process.argv[2]), run = Number(process.argv[3]);
const say = (o) => fs.writeSync(1, JSON.stringify(o) + '\\n'), size = () => Math.floor(Math.random() ** 3 * 1.5e6);
let n = 0;
const scene = () => JSON.stringify({ type: 'excalidraw', elements: [], run, n: n++, pad: 'x'.repeat(size()) });
const forever = async (fn) => { for (;;) await fn(); };
say({ go: 1 });
forever(async () => say({ put: await d.put('excalidraw', scene()) + '.excalidraw' }));
forever(async () => say({ put: await d.put('excalidraw', scene()) + '.excalidraw' }));
forever(async () => say({ put: 'files/' + await d.putFile('image/png', Buffer.alloc(size() + 1, n++)) }));
for (const id of ['a', 'b']) { let seq = 0; forever(async () => { const mine = ++seq; d.draft(id, { session: run, seq: mine - 0.5, pad: 'z'.repeat(size()) }).catch(() => {}); if (await d.draft(id, { session: run, seq: mine, pad: 'y'.repeat(size()) })) say({ draft: id, run, seq: mine }); }); }
`;
test('killed at random moments, nothing is half written and nothing confirmed is lost', { timeout: 120000 }, async () => {
  let kills = 0, half = 0, confirmed = 0;
  const lane = async (rounds) => {
    const dir = tmp(), last = {}, puts = new Set();
    for (let run = 1; run <= rounds; run++) {
      const p = spawn(process.execPath, ['-e', WORKER, MODULE, dir, String(run)], { stdio: ['ignore', 'pipe', 'inherit'] });
      let out = '', armed = false; const died = new Promise((r) => p.on('close', (code, signal) => r(signal ?? code)));
      p.stdout.on('data', (b) => { out += b; if (!armed) { armed = true; setTimeout(() => p.kill('SIGKILL'), Math.random() * (WIN ? 300 : 60)); } });
      const how = await died; assert.ok(WIN || how === 'SIGKILL', `it was killed, not finished: ${how}`); kills++;
      for (const l of out.split('\n').slice(0, -1).map((x) => JSON.parse(x))) { if (l.put) puts.add(l.put); if (l.draft) last[l.draft] = l; }
      half += temps(dir).length;
      for (const f of [...ls(dir, 'drawings'), ...ls(dir, 'drawings', 'files').map((x) => 'files/' + x)]) {
        if (/^(files\/)?[0-9a-f]{20}\.\w+$/.test(f)) assert.equal(sha(fs.readFileSync(at(dir, f))), path.basename(f).slice(0, 20), f);
        else assert.match(f, /^files$|^draft-[ab]\.json$|\.[0-9a-f]{12}\.tmp$/);
      }
      for (const f of puts) assert.ok(fs.existsSync(at(dir, f)), `${f} was confirmed`);
      const back = Object.fromEntries((await openDrawings(dir, {}).drafts()).map((x) => [x.paper, x]));
      for (const [id, l] of Object.entries(last)) assert.ok(back[id].session > l.run || (back[id].session === l.run && back[id].seq >= l.seq), `draft ${id} is at least as new as the confirmed one`);
      assert.ok(!ls(dir, 'drawings').some((f) => f.includes('damaged')));
      for (const f of temps(dir)) fs.rmSync(fs.existsSync(at(dir, f)) ? at(dir, f) : at(dir, 'files/' + f));
    }
    confirmed += puts.size;
  };
  await Promise.all(Array.from({ length: 6 }, () => lane(12)));
  assert.equal(kills, 72);
  assert.ok(confirmed > 5, `only ${confirmed} saves were confirmed`);
  assert.ok(half > 5, `only ${half} kills left a half-written temp file`);
  if (process.env.CORK_NUMBERS) console.log({ kills, half, confirmed });
});
