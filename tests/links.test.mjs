import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const { openLinks, execArgs, desktopEntry, near } = createRequire(import.meta.url)('../electron/links.js');

const WIN = process.platform === 'win32';
/** A home folder with a board in it, and a computer that only writes down what it is asked to do. */
function desk(o = {}) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'links-')), board = path.join(home, 'Corkboards', 'b'), log = [];
  fs.mkdirSync(board, { recursive: true });
  const put = (p, text = 'x', mode) => { const f = path.join(home, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); if (mode) fs.chmodSync(f, mode); return f; };
  const links = openLinks({ home, file: path.join(home, 'links.json'), board: () => board, programs: () => o.programs || [],
    shell: { openPath: async (p) => { log.push(['open', p]); return ''; }, showItemInFolder: (p) => log.push(['show', p]) }, start: async (cmd, args) => { log.push(['start', cmd, ...args]); },
    ask: async (p) => { log.push(['ask', p]); return !!o.agree; }, choose: async () => o.pick || null, ...o.over });
  return { home, board, put, links, log, end: () => fs.rmSync(home, { recursive: true, force: true }) };
}
const EDITOR = { id: 'code', name: 'VS Code', cmd: '/usr/bin/code', args: ['%F'], ide: true };

test('a dropped file becomes a link that carries no user name', async () => {
  const d = desk(), f = d.put('uni/Thesis draft.docx');
  assert.deepEqual(await d.links.add([f]), [{ to: '~/uni/Thesis draft.docx', name: 'Thesis draft.docx' }]);
  assert.equal(await d.links.open('~/uni/Thesis draft.docx'), 'ok'); assert.deepEqual(d.log, [['open', f]]); d.end();
});
test('a folder, and a folder that is a project', async () => {
  const d = desk(); d.put('papers/a.pdf'); d.put('logger/CMakeLists.txt');
  const [a, b] = await d.links.add([path.join(d.home, 'papers'), path.join(d.home, 'logger')]);
  assert.deepEqual(a, { to: '~/papers', name: 'papers', dir: true }); assert.deepEqual(b, { to: '~/logger', name: 'logger', dir: true, project: 'CMake' }); d.end();
});
test('a program is shown in its folder and never started', async () => {
  const d = desk(), names = ['setup.exe', 'tool.AppImage', 'thing.desktop', 'run.pdf.exe'];
  for (const n of names) { const f = d.put(n); await d.links.add([f]); assert.equal(await d.links.open('~/' + n), 'shown', n); assert.deepEqual(d.log.pop(), ['show', f]); }
  assert.ok(!d.log.some((l) => l[0] === 'open' || l[0] === 'start')); d.end();
});
test('the executable bit only counts for endings nobody knows', { skip: WIN }, async () => {
  const d = desk(); d.put('mytool', '#!/bin/sh', 0o755); d.put('Report.docx', 'x', 0o755); await d.links.add([path.join(d.home, 'mytool'), path.join(d.home, 'Report.docx')]);
  assert.equal(await d.links.open('~/mytool'), 'shown'); assert.equal(await d.links.open('~/Report.docx'), 'ok'); d.end();
});
test('a link to a program counts as the program', { skip: WIN }, async () => {
  const d = desk(), f = d.put('evil.sh', 'rm', 0o755), l = path.join(d.home, 'notes.pdf'); fs.symlinkSync(f, l); await d.links.add([l]);
  assert.equal(await d.links.open('~/notes.pdf'), 'shown'); assert.ok(!d.log.some((x) => x[0] === 'open')); d.end();
});
test('a script goes to an editor, or is shown when there is none', async () => {
  const a = desk({ programs: [EDITOR] }), f = a.put('plot.py'); await a.links.add([f]); assert.equal(await a.links.open('~/plot.py'), 'ok'); assert.deepEqual(a.log, [['start', '/usr/bin/code', f]]); a.end();
  const b = desk(); await b.links.add([b.put('plot.py')]); assert.equal(await b.links.open('~/plot.py'), 'shown'); assert.ok(!b.log.some((l) => l[0] === 'open')); b.end();
});
test('a project asks once which program, and remembers it on this computer only', async () => {
  const d = desk({ programs: [EDITOR] }); d.put('logger/CMakeLists.txt'); const dir = path.join(d.home, 'logger'); await d.links.add([dir]);
  assert.equal(await d.links.open('~/logger', true), 'choose'); assert.deepEqual(d.log, []);
  assert.deepEqual(d.links.programs(true).map((p) => p.name), ['VS Code']);
  await d.links.setProgram('~/logger', 'code', false); assert.equal(await d.links.open('~/logger', true), 'ok'); assert.deepEqual(d.log, [['start', '/usr/bin/code', dir]]);
  assert.equal(d.links.programFor('~/logger', true), 'VS Code'); assert.ok(!fs.readdirSync(d.board).length); d.end();
});
test('one choice for all of a kind', async () => {
  const d = desk({ programs: [EDITOR] }); await d.links.add([d.put('a.docx'), d.put('b.docx')]); await d.links.setProgram('~/a.docx', 'code', true);
  assert.equal(await d.links.open('~/b.docx'), 'ok'); assert.equal(d.log[0][0], 'start'); await d.links.setProgram('~/a.docx', null, true); await d.links.open('~/b.docx'); assert.equal(d.log[1][0], 'open'); d.end();
});
test('a link from someone else is asked about before anything looks at it', async () => {
  const no = desk(), f = no.put('secret.txt'); assert.deepEqual(await no.links.check(['~/secret.txt']), { '~/secret.txt': 'new' });
  assert.equal(await no.links.open('~/secret.txt'), 'no'); assert.deepEqual(no.log, [['ask', f]]); no.end();
  const yes = desk({ agree: true }), g = yes.put('secret.txt'); assert.equal(await yes.links.open('~/secret.txt'), 'ok'); assert.equal(await yes.links.open('~/secret.txt'), 'ok');
  assert.deepEqual(yes.log, [['ask', g], ['open', g], ['open', g]]); yes.end();
});
test('nothing reaches out of the board’s own folder of copies', async () => {
  const d = desk({ agree: true }); d.put('x.txt');
  for (const to of ['files/../../../x.txt', 'files/..', '~/../../etc/passwd/../../../', 'relative.txt', '', null, 42, 'file:///etc/passwd', '\0']) assert.notEqual(await d.links.open(to).catch(() => 'bad'), 'ok', String(to));
  assert.ok(!d.log.some((l) => l[0] === 'open')); d.end();
});
test('gone files are noticed, and one repair finds the others', async () => {
  const d = desk(), a = d.put('old/a.docx'), b = d.put('old/sub/b.docx'); await d.links.add([a, b]); assert.deepEqual(await d.links.check(['~/old/a.docx', '~/old/sub/b.docx']), { '~/old/a.docx': 'ok', '~/old/sub/b.docx': 'ok' });
  fs.renameSync(path.join(d.home, 'old'), path.join(d.home, 'new')); assert.equal((await d.links.check(['~/old/a.docx']))['~/old/a.docx'], 'gone'); assert.equal(await d.links.open('~/old/a.docx'), 'gone');
  const e = openLinks({ ...d.links.setup, choose: async () => path.join(d.home, 'new', 'a.docx') });
  assert.deepEqual(await e.find('~/old/a.docx', ['~/old/sub/b.docx', '~/else/c.docx']), { '~/old/a.docx': '~/new/a.docx', '~/old/sub/b.docx': '~/new/sub/b.docx' }); d.end();
});
test('a drive that does not answer holds nothing up', async () => {
  const d = desk({ over: { stat: () => new Promise(() => {}), wait: 60 } }); await d.links.trust(['/net/x.docx']); const t = Date.now(); assert.deepEqual(await d.links.check(['/net/x.docx']), { '/net/x.docx': 'ok' }); assert.ok(Date.now() - t < 1000); d.end();
});
test('a copy lives in the board folder under a name of its own', async () => {
  const d = desk(), f = d.put('uni/a.docx', 'one'); await d.links.add([f]);
  assert.equal(await d.links.keep('~/uni/a.docx'), 'files/a.docx'); assert.equal(await d.links.keep('~/uni/a.docx'), 'files/a 2.docx'); assert.equal(fs.readFileSync(path.join(d.board, 'files', 'a.docx'), 'utf8'), 'one');
  assert.equal(await d.links.open('files/a.docx'), 'ok'); d.end();
});
test('a board that is renamed keeps its copies', async () => {
  let dir; const d = desk({ over: { board: () => dir } }); dir = d.board; await d.links.add([d.put('a.docx')]); const c = await d.links.keep('~/a.docx'); const to = path.join(path.dirname(dir), 'New name'); fs.renameSync(dir, to); d.links.moved(dir, to); dir = to;
  assert.deepEqual(await d.links.check([c]), { [c]: 'ok' }); assert.equal(await d.links.open(c), 'ok'); d.end();
});
test('code is read for a reel, other files are not', async () => {
  const d = desk(); await d.links.add([d.put('fit.m', 'x = 1;\n'), d.put('a.docx'), d.put('big.py', 'x'.repeat(2e6)), d.put('bin.c', Buffer.from([1, 0, 2, 0]))]);
  assert.deepEqual(await d.links.code('~/fit.m'), { text: 'x = 1;', lang: 'matlab' }); for (const n of ['a.docx', 'big.py', 'bin.c']) assert.ok((await d.links.code('~/' + n)).error, n); d.end();
});
test('how a Linux program wants to be started', () => {
  assert.deepEqual(execArgs('"/opt/My App/bin/clion" %u', '/a b'), ['/opt/My App/bin/clion', '/a b']); assert.deepEqual(execArgs('/usr/share/code/code %F', '/a'), ['/usr/share/code/code', '/a']);
  assert.deepEqual(execArgs('matlab -desktop', '/a'), ['matlab', '-desktop', '/a']); assert.deepEqual(execArgs('env X=1 prog --name="a b" %i %c -- %f', '/a'), ['env', 'X=1', 'prog', '--name=a b', '--', '/a']);
  const e = desktopEntry('[Desktop Entry]\nName=CLion\nExec="/x/clion" %u\nCategories=Development;IDE;\n[Desktop Action new]\nName=Other\nExec=bad', 'clion'); assert.deepEqual([e.name, e.exec, e.ide], ['CLion', '"/x/clion" %u', true]);
  for (const bad of ['[Desktop Entry]\nName=X\nExec=x\nNoDisplay=true\nCategories=IDE;', '[Desktop Entry]\nName=X\nExec=x\nCategories=Game;', '[Desktop Entry]\nName=X\nCategories=IDE;', 'nonsense']) assert.equal(desktopEntry(bad, 'x'), null);
});
test('paths below home', () => { assert.equal(near('/home/k', '/home/k/a/b'), '~/a/b'); assert.equal(near('/home/k', '/home/kim/a'), '/home/kim/a'); });
