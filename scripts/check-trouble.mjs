// Things going wrong, each found once by a reviewer: xvfb-run -a -s '-screen 0 2900x1900x24' node scripts/check-trouble.mjs  (it can open a question box)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { app, sleep } from './drive.mjs';

const res = [], check = (name, ok, extra = '') => { res.push(!!ok); console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra ? '  ' + extra : ''}`); };
const env = { WAYLAND_DISPLAY: '', XDG_SESSION_TYPE: 'x11' }, args = process.platform === 'linux' ? ['--ozone-platform=x11'] : [];
const go = (S, o = {}) => app(S, { x: 0, y: 0, s: 1 }, { env, args, ...o });
const LOOK = { items: [], yarns: [], looks: [{ id: 'l', x: 0, y: 0, w: 800, name: 'one' }] };
const shape = (o) => ({ angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, seed: 7, version: 2, versionNonce: 9, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false, roundness: null, ...o });
const file = (elements, files = {}) => JSON.stringify({ type: 'excalidraw', version: 2, source: 'x', appState: {}, files, elements });
const drop = (a, name, body, x = 500, y = 420) => a.js(`const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(body)}], ${JSON.stringify(name)})); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, clientX: ${x}, clientY: ${y} }));`);
const alive = (a) => a.child.exitCode === null && a.child.signalCode === null;
const opened = (a) => a.until('document.querySelector(".drawing-now")', 9000), closed = (a) => a.until('!document.querySelector("#studio")', 9000);
const box = async (a, r, i = 0) => { await a.key('r'); await a.dragTo([r.x + 40 + i * 30, r.y + 40 + i * 12], [r.x + 110 + i * 30, r.y + 90 + i * 12], 4); };
const MID = { x: 544, y: 315, w: 560, h: 400, cx: 824, cy: 515 }; // where an empty diagram lies in the full window
const where = async (a) => (await a.el('.item.open')) || MID;
const sheet = (o) => ({ id: 'd1', type: 'drawing', format: 1, stock: 'white', x: 300, y: 200, w: 560, rot: 0, z: 1, seed: 1, text: 'x', f: [], rect: [0, 0, 560, 400], ar: 0.714, src: null, still: null, ...o });
const end = async (a) => { await a.stop(); fs.chmodSync(a.vault, 0o755); try { fs.chmodSync(path.join(a.vault, 'drawings'), 0o755); } catch { /* none */ } fs.rmSync(a.home, { recursive: true, force: true, maxRetries: 5 }); };
const part = async (name, fn, skip) => { const only = process.argv[2]; if (only && !name.includes(only)) return; if (skip) return console.log(`${name}: not on Windows, where a folder cannot be made read-only like this`); console.log(name); try { await fn(); } catch (e) { check('ran to the end', false, e.stack); } };
if (process.getuid?.() === 0) console.log('(as root, folders cannot be made read-only: those checks will fail)');

await part('when saving fails', async () => {
  const a = await go(LOOK); await a.press('[data-add=diagram]'); await opened(a); let r = await where(a); await box(a, r); await sleep(1400);
  fs.chmodSync(a.vault, 0o555); await a.press('[data-add=done]'); await sleep(1200);
  check('a sheet that cannot be saved stays open and says so', !!(await a.el('#studio')) && /Couldn.t save/.test(await a.js('return document.querySelector("#toast")?.textContent')));
  fs.chmodSync(path.join(a.vault, 'drawings'), 0o555); fs.chmodSync(a.vault, 0o755);
  for (let i = 1; i < 6; i++) await box(a, r, i); await sleep(1300);
  a.quit(); await sleep(4200); check('quitting with a newer drawing that is not on disk asks first', alive(a));
  await a.stop('SIGKILL'); fs.chmodSync(path.join(a.vault, 'drawings'), 0o755); await end(a);
  const b = await go(LOOK); await b.press('[data-add=diagram]'); await opened(b); r = await where(b); await box(b, r); fs.chmodSync(b.vault, 0o555); await b.press('[data-add=done]'); await sleep(900); fs.chmodSync(b.vault, 0o755);
  await b.press('[data-add=done]'); check('and once saving works again, Done works again', await closed(b)); await sleep(300); check('with the drawing whole', !!b.saved().S.items[0].src && !b.drafts().length); await end(b);
}, process.platform === 'win32');
await part('boards from elsewhere', async () => {
  const later = sheet({ format: 2, src: { deep: 1 }, still: 'later', rect: 'circle', still2: [1] });
  let a = await go({ ...LOOK, items: [later] }); await sleep(400); await a.wheel(800, 700, 60, false); await sleep(1500);
  check('a drawing in a newer format is left exactly as it was', JSON.stringify(a.saved().S.items[0]) === JSON.stringify(later) && /newer Corkboard/.test(await a.js('return document.querySelector(".item").textContent'))); await end(a);
  const bad = '"><img src=x onerror="window.__pwned=1">';
  a = await go({ items: [sheet({ still: bad, sharp: bad, src: bad, stock: bad, recovered: bad }), sheet({ id: 'd2', rect: undefined, x: 900 })], yarns: [{ id: bad, a: ['d1', bad], b: ['d2', 'x'], c: bad }] }); await sleep(900);
  check('a hostile or broken sheet opens as a blank one, and runs nothing', (await a.js('return document.querySelectorAll(".item.drawing").length')) === 2 && !(await a.js('return window.__pwned')));
  await drop(a, 'evil.excalidraw', file([shape({ id: 'q', type: 'rectangle', x: 0, y: 0, width: 200, height: 150, strokeColor: '#f00;"></i><img src=x onerror="window.__pwned=2">', backgroundColor: '#ffc9c9' })])); await sleep(2500);
  const r = await a.js('const e = [...document.querySelectorAll(".drawing")].at(-1).getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]');
  await a.click(...r, 2); await opened(a); await a.click(824, 515); await sleep(500); check('nor does a colour in an imported drawing', !(await a.js('return window.__pwned')) && !!(await a.el('.room .App-menu__left'))); await end(a);
  a = await go({ items: [sheet({ id: 'My Sheet!' })], yarns: [] }); await sleep(300); await a.click(560, 420, 2); await opened(a); await box(a, await where(a)); await sleep(1300);
  check('a sheet with an unusual id gets its draft too', a.drafts().length === 1); await a.stop('SIGKILL');
  const h = a.home; a = await go(null, { home: h }); await sleep(900); check('and it comes back after a crash', !!a.saved().S.items[0].src && a.saved().S.items[0].recovered === true && !a.drafts().length); await end(a);
});
await part('quick exits', async () => {
  const S = { items: Array.from({ length: 40 }, (_, i) => ({ id: 'n' + i, type: 'sticky', x: (i % 8) * 180, y: Math.floor(i / 8) * 180, w: 150, rot: 0, z: i, seed: i, font: 'hand', fs: 15, c: '#fdf08a', text: 'n' + i, f: [] })), yarns: [] };
  let a = await go(S), n = 0; const home = a.home; await a.stop();
  for (let i = 0; i < 14; i++) { const p = app(null, null, { env, args, home, soon: 1 }); a = await p; await sleep(i * 9); a.quit(); for (let k = 0; k < 50 && alive(a); k++) await sleep(100); if (alive(a)) { n++; await a.stop('SIGKILL'); } if (a.saved().S.items.length !== 40) n += 100; }
  check('quitting while a board is loading quits, and never empties it', n === 0, n ? String(n) : ''); await end(a);
  a = await go(LOOK); await drop(a, 'one.excalidraw', file([shape({ id: 'z', type: 'ellipse', x: 0, y: 0, width: 200, height: 150 })])); await sleep(30); a.quit(); for (let k = 0; k < 60 && alive(a); k++) await sleep(100);
  check('quitting right after dropping a drawing keeps it', a.saved().S.items.length === 1); await end(a);
});
await part('undo', async () => {
  const a = await go(LOOK), F = file([shape({ id: 'z', type: 'ellipse', x: 0, y: 0, width: 200, height: 150 })]), G = file([shape({ id: 'z', type: 'diamond', x: 0, y: 0, width: 220, height: 170 })]);
  await drop(a, 'a.excalidraw', F, 400, 300); await sleep(200); await drop(a, 'b.excalidraw', G, 1000, 300); await sleep(3500); await a.key('z', { mods: 2 }); await sleep(2500);
  check('a sheet brought back by undo has its picture', (await a.js('return document.querySelectorAll(".drawing").length')) === 1 && await a.js('return !!document.querySelector(".drawing .still")'));
  await a.key('z', { mods: 10, code: 'KeyZ' }); await sleep(1500); check('Ctrl+Shift+Z brings back what undo took', (await a.js('return document.querySelectorAll(".drawing .still").length')) === 2);
  await a.press('[data-add=diagram]'); await opened(a); let r = await where(a); await box(a, r); await a.press('[data-add=done]'); await closed(a); await sleep(700); const src = a.saved().S.items.at(-1).src;
  await a.key('z', { mods: 2 }); await sleep(500); const gone = a.saved().S.items.at(-1).src; await a.key('y', { mods: 2 }); await sleep(500); check('a drawing session undone by mistake comes back whole', gone === null && a.saved().S.items.at(-1).src === src && !!src);
  await a.press('[data-add=butter]'); await a.dragTo([200, 500], [600, 800]); await opened(a); r = await where(a); await box(a, r); await a.press('[data-add=done]'); await closed(a); await sleep(400);
  await a.click(r.cx, r.cy, 2); await opened(a); r = await where(a); await a.press('[data-add=line]'); await a.dragTo([r.x + 300, r.y + 200], [r.x + r.w + 90, r.y + 240]); await a.until('!document.querySelector("#enlarge").hidden'); await a.press('#enlarge'); await sleep(200);
  check('after Enlarge the old picture stays hidden', await a.js('const s = document.querySelector(".item.open .still"); return !s || getComputedStyle(s).visibility === "hidden"')); await a.press('[data-add=done]'); await closed(a);
  check('no errors in the page', !a.logs.length, a.logs.slice(0, 2).join(' | ')); await end(a);
});
await part('pictures', async () => {
  let hits = 0; const site = http.createServer((q, r) => { hits++; r.end(); }).listen(0, '127.0.0.1'); await new Promise((r) => site.once('listening', r));
  const image = (id) => shape({ id: 'im', type: 'image', x: 0, y: 0, width: 300, height: 200, fileId: id, status: 'saved', scale: [1, 1], crop: null });
  const a = await go(LOOK), read = (n) => JSON.parse(fs.readFileSync(path.join(a.vault, 'drawings', n + '.excalidraw'), 'utf8'));
  await drop(a, 'web.excalidraw', file([image('w1')], { w1: { id: 'w1', mimeType: 'image/png', created: 1, dataURL: `http://127.0.0.1:${site.address().port}/pic.png` } }), 420, 300); await sleep(3000);
  check('a picture given as a web address is never fetched', hits === 0 && a.saved().S.items.length === 1, `${hits} fetched`); await a.key('z', { mods: 2 }); await sleep(500);
  await a.press('[data-add=diagram]'); await opened(a); await sleep(300);
  await a.js(`const c = new OffscreenCanvas(2400, 1500), g = c.getContext('2d'); for (let i = 0; i < 4000; i++) { g.fillStyle = 'hsl(' + (i * 37) % 360 + ' 80% 60%)'; g.fillRect((i * 97) % 2400, (i * 61) % 1500, 60, 40); }
    const d = new DataTransfer(); d.items.add(new File([await c.convertToBlob({ type: 'image/png' })], 'shot.png', { type: 'image/png' }));
    const at = document.querySelector('.room .excalidraw'); at.focus(); at.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));`);
  await a.press('[data-add=done]'); await closed(a); await sleep(900);
  const it = a.saved().S.items.at(-1), d = it?.src ? read(it.src) : { elements: [], files: {} }, im = d.elements.find((e) => e.type === 'image' && !e.isDeleted), kept = im && d.files[im.fileId]?.stored;
  check('a picture pasted just before Done is kept', kept && fs.statSync(path.join(a.vault, 'drawings', 'files', kept)).size > 10000, kept || 'none');
  await drop(a, 'own.excalidraw', JSON.stringify(d), 1100, 400); await sleep(2500); const own = a.saved().S.items.at(-1), o = own?.src && own.id !== it.id ? read(own.src) : { files: {} };
  check('a drawing dropped from a board\'s own folder keeps its pictures', Object.values(o.files).some((f) => f.stored === kept), JSON.stringify(o.files).slice(0, 120));
  await end(a); site.close();
});
await part('writing', async () => {
  let a = await go({ items: [{ id: 'n', type: 'sticky', x: 700, y: 300, w: 220, rot: 0, z: 1, seed: 5, font: 'hand', fs: 20, c: '#fdf08a', text: 'old', f: [] }], yarns: [], looks: LOOK.looks });
  const r = await a.el('[data-id=n]'); await a.click(r.cx, r.cy, 2); await a.until('document.querySelector("textarea")'); for (const c of ' and new') await a.key(c); await sleep(2200);
  const h = a.home; await a.stop('SIGKILL'); a = await go(null, { home: h }); const it = () => a.saved().S.items.find((i) => i.id === 'n').text;
  check('a note that is still being written survives a crash', it() === 'old and new', it());
  await a.click(r.cx, r.cy, 2); await a.until('document.querySelector("textarea")'); for (const c of '!!') await a.key(c); await sleep(1600); for (const c of '??') await a.key(c); await a.click(300, 800); await sleep(500);
  check('and finishing it is one step to undo', it() === 'old and new!!??' && (await a.key('z', { mods: 2 }), await sleep(600), it() === 'old and new'), it()); await end(a);
});
await part('from strangers', async () => {
  const seen = [], site = http.createServer((q, r) => { seen.push(q.url); r.end('<h1>elsewhere</h1>'); }).listen(0, '127.0.0.1'); await new Promise((r) => site.once('listening', r)); const U = `http://127.0.0.1:${site.address().port}`;
  let a = await go({ items: [{ id: 'n', type: 'scrap', x: 300, y: 200, w: 400, rot: 0, z: 1, seed: 5, font: 'sans', fs: 15, f: [], text: `# Quiz\n\n<form action="${U}/form"><button style="width:260px;height:80px">Show answers</button></form>` }], yarns: [], looks: LOOK.looks });
  const b = await a.el('.item form button'); if (b) await a.click(b.cx, b.cy); await a.js(`location.href = '${U}/script'; return 1`).catch(() => {}); await sleep(1500);
  check('a button in someone else’s note cannot take the window to a web page', !seen.length && (await a.js('return window.__ready === true && location.protocol')) === 'file:', seen.join(' '));
  await drop(a, 'odd.excalidraw', file([shape({ id: 'o1', x: 0, y: 0, width: 300, height: 200, backgroundColor: '#ffc9c9', groupIds: 'team' }), shape({ id: 'o2', type: 'image', x: 0, y: 260, width: 90, height: 90, fileId: 'web', status: 'saved', scale: [1, 1] })]).replace('"files":{}', `"files":{"web":{"id":"web","mimeType":"image/png","dataURL":"${U}/pixel.png","created":1}}`)); await a.until('document.querySelector(".drawing .still")', 8000);
  let r = await a.el('.item.drawing'); await a.click(r.cx, r.cy, 2); await opened(a); await sleep(500); const m = await a.js('return [innerWidth / 2, innerHeight / 2]'); await a.key('v'); await a.click(m[0], m[1] - 60); await a.dragTo([m[0], m[1] - 60], [m[0] + 30, m[1] - 40], 4); await sleep(300);
  check('a shape with odd groups can be picked up', await a.js('return !!document.querySelector(".room .excalidraw")')); await a.press('[data-add=done]'); await closed(a); await sleep(500);
  check('and a picture from the web is not fetched', !seen.length, seen.join(' ')); site.close(); await end(a);
});
await part('the editor crashes', async () => {
  const a = await go(LOOK); await a.press('[data-add=diagram]'); await opened(a); let r = await where(a); for (let i = 0; i < 3; i++) await box(a, r, i); await a.press('[data-add=done]'); await closed(a); await sleep(600);
  const count = () => { const it = a.saved().S.items[0]; return it.src ? JSON.parse(fs.readFileSync(path.join(a.vault, 'drawings', it.src + '.excalidraw'), 'utf8')).elements.length : 0; };
  const crash = () => a.js(`const p = CanvasRenderingContext2D.prototype, real = p.save; p.save = function () { if (this.canvas.closest?.('.room,#studio')) throw new Error('as if it crashed'); return real.apply(this, arguments); }; setTimeout(() => { p.save = real; }, 500);`);
  for (const [n, more] of [[3, 0], [5, 2]]) {
    r = await a.el('.item.drawing'); await a.click(r.cx, r.cy, 2); await opened(a); await sleep(400); r = await where(a); for (let i = 0; i < more; i++) await box(a, r, i + 3); if (more) await sleep(1500);
    await crash(); await a.wheel(800, 500, 60, false); const gone = await closed(a); await sleep(1500);
    check(more ? 'and what was drawn since is still there' : 'a crash of the drawing tools puts the sheet away as it was', gone && count() === n && !a.drafts().length && /stopped working/.test(await a.js('return document.querySelector("#toast")?.textContent || ""')), `${count()} of ${n} shapes`);
  }
  r = await a.el('.item.drawing'); await a.click(r.cx, r.cy, 2); check('and it opens again without a restart', await opened(a)); await a.press('[data-add=done]'); await closed(a); await end(a);
});
await part('butter paper on the move', async () => {
  const a = await go({ items: [{ id: 'ph', type: 'photo', x: 860, y: 150, w: 520, rot: 0, z: 2, seed: 1, text: '', asset: 'photo', ar: 0.667, f: [] }], yarns: [], looks: LOOK.looks });
  const it = (id) => a.saved().S.items.find((i) => (id ? i.id === id : i.type === 'drawing')), ph = await a.el('[data-id=ph]'); await a.press('[data-add=butter]'); await a.dragTo([ph.x + 120, ph.y + 60], [ph.x + 380, ph.y + 240], 12); await opened(a);
  await a.press('[data-add=box]'); await a.dragTo([ph.x + 160, ph.y + 100], [ph.x + 260, ph.y + 180], 8); await a.press('[data-add=done]'); await closed(a); await sleep(600);
  const n = () => JSON.parse(fs.readFileSync(path.join(a.vault, 'drawings', it().src + '.excalidraw'), 'utf8')).elements.length;
  const p = await a.el('[data-id=ph]'); await a.dragTo([p.x + 40, p.cy], [p.x - 200, p.cy + 30], 6); const b = await a.el('.on-butter'); // the photo still swings
  await a.dragTo([b.cx, b.cy], [b.cx + 40, b.cy + 260], 10); await sleep(2500); const g = await a.el('.on-butter');
  check('a tracing picked up while its photo still swings stays where it is put', Math.abs(g.cy - b.cy - 260) < 12 && Math.abs(g.cx - b.cx - 40) < 12, `${Math.round(g.cx - b.cx)}, ${Math.round(g.cy - b.cy)}`);
  await a.click(g.cx, g.cy, 2); await opened(a); await sleep(400); await a.press('[data-add=circle]'); await a.dragTo([g.cx + 20, g.cy + 10], [g.cx + 80, g.cy + 60], 8); await sleep(1500);
  await a.js(`const p = CanvasRenderingContext2D.prototype, real = p.save; p.save = function () { if (this.canvas.closest?.('#studio')) throw new Error('as if it crashed'); return real.apply(this, arguments); }; setTimeout(() => { p.save = real; }, 500);`); await a.press('[data-add=box]'); await a.dragTo([g.cx - 80, g.cy - 50], [g.cx - 20, g.cy - 10], 8);
  const gone = await closed(a); await sleep(1500); check('and a crash while tracing keeps the tracing', gone && n() >= 2 && !a.drafts().length && /stopped working/.test(await a.js('return document.querySelector("#toast")?.textContent || ""')), `${n()} shapes`); await end(a);
});
await part('the room', async () => {
  let a = await go(LOOK); await a.press('[data-add=diagram]'); await sleep(90); await a.key('Enter', { mods: 2 }); a.press('[data-add=done]').catch(() => {}); await sleep(1500);
  if (await a.el('#studio')) { await a.press('[data-add=done]'); } check('Done while it is still growing does no harm', await closed(a) && await a.until('!document.querySelector("#studio, .flight, .item.away") && !document.body.classList.contains("room")', 3000));
  await a.press('[data-add=diagram]'); await opened(a); await sleep(300); await a.key('r'); await a.dragTo([600, 400], [700, 460]); for (let i = 0; i < 10; i++) await a.wheel(800, 500, 200, false); await a.key('r'); await a.dragTo([900, 500], [1200, 700]); await sleep(1400);
  await a.stop('SIGKILL'); const h = a.home; a = await go(null, { home: h }); await sleep(3000); const it = a.saved().S.items.at(-1);
  check('after a crash the sheet shows what was drawn far away too', it.recovered && it.rect[3] > 1500 && it.w <= 900 && !!it.still, JSON.stringify(it.rect));
  const lib = JSON.stringify({ type: 'excalidrawlib', version: 2, source: 'x', libraryItems: [{ id: 'a', status: 'published', created: 1, name: 'Valve<img src=x onerror="window.__pwned=3">', elements: [shape({ id: 'z', type: 'ellipse', x: 0, y: 0, width: 80, height: 60 })] }, { id: 'b', status: 'published', created: 1, elements: [shape({ id: 'y', type: 'iframe', link: 'https://example.com', x: 0, y: 0, width: 80, height: 60 })] }, { bad: 1 }] });
  await drop(a, 'plumbing.excalidrawlib', lib); await sleep(1500); check('an icon pack can be dropped on the board', /2 icons/.test(await a.js('return document.querySelector("#toast")?.textContent')));
  await drop(a, 'broken.excalidrawlib', '{"type":"other"}'); await sleep(500); check('something else is refused', /not an icon pack/.test(await a.js('return document.querySelector("#toast")?.textContent'))); await a.stop();
  a = await go(null, { home: h }); const r = await a.el('.item.drawing'); await a.click(r.cx, r.cy, 2); await opened(a); await sleep(300); await a.press('[data-icons]'); await a.until('document.querySelector(".room-icon canvas")', 6000);
  check('and it is there after a restart, first in the list', /^plumbing/.test(await a.js('return document.querySelector(".room-packs header").textContent')) && !(await a.js('return window.__pwned'))); await a.press('.room-icon'); await sleep(200);
  a.quit(); for (let k = 0; k < 60 && alive(a); k++) await sleep(100); const last = a.saved().S.items.at(-1);
  check('quitting from the room saves it', !alive(a) && !a.drafts().length && JSON.parse(fs.readFileSync(path.join(a.vault, 'drawings', last.src + '.excalidraw'), 'utf8')).elements.length === 3); await end(a);
});
await part('a board that cannot be opened', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-v2-')), locked = path.join(home, 'locked'), ok = path.join(home, 'board'), cfg = path.join(home, 'ud', 'config.json');
  fs.mkdirSync(locked); fs.mkdirSync(path.dirname(cfg)); fs.chmodSync(locked, 0o555);
  fs.writeFileSync(cfg, JSON.stringify({ win: { width: 1648, height: 1030 }, migrated: true, boards: [locked, ok], current: locked, settings: { root: path.join(home, 'boards') } }));
  const a = await go(LOOK, { home, env: { ...env, CORK_VAULT: '' } }); await sleep(500);
  check('the app starts on another board', await a.js('return window.__ready === true') && JSON.parse(fs.readFileSync(cfg, 'utf8')).current === ok);
  fs.chmodSync(locked, 0o755); await end(a);
}, process.platform === 'win32');
const bad = res.filter((x) => !x).length; console.log(`\n${res.length - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
