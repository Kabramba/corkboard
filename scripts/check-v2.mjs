// Diagrams and butter paper, used the way a person would: node scripts/check-v2.mjs [folder for screenshots]
import fs from 'node:fs';
import path from 'node:path';
import { app, sleep } from './drive.mjs';

const SHOTS = process.argv[2], res = [];
const check = (name, ok, extra = '') => { res.push(!!ok); console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra ? '  ' + extra : ''}`); };
const S = { items: [
  { id: 'ph', type: 'photo', x: 860, y: 150, w: 520, rot: 0, z: 2, seed: 1, text: '', asset: 'photo', ar: 0.667, f: [{ id: 'p2', k: 'pin', x: 0.5, y: 0.03, c: 2 }] },
  { id: 'n', type: 'sticky', x: 90, y: 90, w: 200, rot: 2, z: 3, seed: 5, font: 'hand', fs: 21, c: '#fdf08a', text: 'Ask about the **roof** before Friday', f: [{ id: 'p3', k: 'pin', x: 0.5, y: 0.06, c: 3 }] },
], yarns: [{ id: 'y1', a: ['n', 'p3'], b: ['ph', 'p2'], c: '#d7352a', sl: 0.5 }] };
let a = await app(S, { x: 0, y: 0, s: 1 });
const shot = (n) => SHOTS && a.shot(path.join(SHOTS, n + '.png'));
const mode = () => a.js('return document.body.dataset.mode || "board"');
const drawing = (n = 0) => a.papers().filter((i) => i.type === 'drawing')[n];
const scene = (it) => JSON.parse(fs.readFileSync(path.join(a.vault, 'drawings', it.src + '.excalidraw'), 'utf8'));
const MID = { x: 544, y: 315, w: 560, h: 400, cx: 824, cy: 515 }; // where an empty sheet lies in the room
let r;
const opened = () => a.until('document.querySelector(".drawing-now")', 8000);
const closed = () => a.until('!document.querySelector("#studio") && (document.body.dataset.mode || "board") === "board"', 8000);
try {
  await sleep(500); await shot('1-board');
  console.log('a diagram');
  check('nothing of Excalidraw is loaded before it is needed', !(await a.js('return performance.getEntriesByType("resource").some((r) => /studio/i.test(r.name))')));
  const t0 = Date.now(); await a.press('[data-add=diagram]');
  check('Diagram lands a sheet and opens it', await opened(), `${Date.now() - t0} ms`);
  await sleep(300); await shot('2-open');
  const sheet = MID, dir = path.join(a.vault, 'drawings');
  check('it fills the window, with Excalidraw’s own tools', (await a.js('const r = document.querySelector(".room").getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && !!document.querySelector(".App-toolbar") && getComputedStyle(document.querySelector("#dock")).display === "none"')));
  await a.key('r'); await a.dragTo([sheet.x + 60, sheet.y + 60], [sheet.x + 220, sheet.y + 160]);
  await a.key('p'); await a.dragTo([sheet.x + 280, sheet.y + 80], [sheet.x + 420, sheet.y + 200], 20);
  await a.key('o'); await a.dragTo([sheet.x + 300, sheet.y + 240], [sheet.x + 420, sheet.y + 330]);
  await sleep(1500); await shot('3-drawn');
  check('a draft is on disk soon after drawing', a.drafts().length === 1);
  const D = JSON.parse(fs.readFileSync(path.join(dir, a.drafts()[0]), 'utf8'));
  check('with everything drawn so far', D.scene.elements.length === 3, D.scene.elements.map((e) => e.type).join());
  const g = D.scene.elements[0]; check('where the pointer put it', Math.abs(g.x - 60) < 2 && Math.abs(g.y - 60) < 2 && Math.abs(g.width - 160) < 3, `${g.x.toFixed(1)}, ${g.y.toFixed(1)}`);
  await a.key('v'); await a.key('Delete'); await a.key('z', { mods: 2 });
  check('Delete and Ctrl+Z stay inside the drawing', (await a.js('return document.querySelectorAll(".item:not(.board)").length')) === 3 && (await mode()) === 'drawing');
  const at = () => a.js('const s = document.querySelector(".room-paper").style; return [parseFloat(s.getPropertyValue("--x")), parseFloat(s.getPropertyValue("--y"))]'), zoomed = () => a.js('return document.querySelector(".reset-zoom-button").textContent.trim()');
  const p0 = await at(); for (let i = 0; i < 20; i++) await a.wheel(sheet.cx, sheet.cy, 120, false); await sleep(300);
  check('the paper is endless: it scrolls far past the old sheet', (await at())[1] < p0[1] - 2000, `${p0[1]} -> ${(await at())[1]}`);
  for (let i = 0; i < 20; i++) await a.wheel(sheet.cx, sheet.cy, -120, false);
  await a.wheel(sheet.cx, sheet.cy, 240, true); await sleep(200); check('and zooms', (await zoomed()) !== '100%', await zoomed()); await a.key('0', { mods: 2, code: 'Digit0' }); await sleep(200);
  await a.press('[data-add=done]'); check('Done brings the board back', await closed());
  await sleep(500); await shot('4-done');
  let it = drawing();
  check('the drawing, its picture and the 1.2.0 picture are stored', it?.src && it.still && it.asset && ['excalidraw', 'webp'].every((x, i) => fs.existsSync(path.join(dir, [it.src, it.still][i] + '.' + x))) && fs.existsSync(path.join(a.vault, 'assets', it.asset + '.jpg')));
  check('and the draft is gone', a.drafts().length === 0);
  check('the sheet is cut to what was drawn', it.rect[0] > 20 && it.rect[2] < 440 && it.w === it.rect[2], JSON.stringify(it.rect));
  check('the picture shows', await a.js('const i = document.querySelector(".drawing .still"); return i && i.complete && i.naturalWidth > 1000'));

  console.log('undo');
  await a.key('z', { mods: 2 }); await sleep(500); check('one undo takes back the whole session', drawing() && drawing().src === null);
  await a.key('z', { mods: 2 }); await sleep(500); check('one more takes back the sheet', !drawing());

  console.log('growing, icons and escape');
  await a.press('[data-add=diagram]'); await opened(); await sleep(400);
  await a.key('r'); await a.dragTo([600, 400], [700, 460]); for (let i = 0; i < 8; i++) await a.wheel(800, 500, 200, false); await sleep(200);
  await a.key('r'); await a.dragTo([1200, 500], [1400, 700]); await a.press('[data-icons]'); await a.until('document.querySelectorAll(".room-icon canvas").length > 8', 6000); await sleep(300); await shot('5-icons');
  check('the icon packs are there', (await a.js('return document.querySelectorAll(".room-packs section").length')) === 4);
  await a.press('.room-icons > input'); for (const c of 'mcu') await a.key(c); await sleep(500); check('and can be searched', (await a.js('return [...document.querySelectorAll(".room-icon")].map((e) => e.title).join()')) === 'Chip');
  await a.press('.room-icon'); await sleep(300); await a.press('.room-icons footer button'); await sleep(300); await a.press('.room-icons > input'); for (let i = 0; i < 3; i++) await a.key('Backspace'); await sleep(400);
  check('one click puts an icon in, another keeps it as your own', (await a.js('return document.querySelector(".room-packs header").textContent')) === 'Yours1');
  await a.press('.room-side .sidebar__close, .room-side [data-testid=sidebar-close]'); await sleep(200);
  await a.key('v'); await a.click(150, 900); await a.key('t'); await a.click(300, 850); await sleep(200); for (const c of 'hello') await a.key(c); await sleep(200);
  await a.key('Escape'); check('Esc ends typing first', (await mode()) === 'drawing');
  let n = 0; while (!(await a.js('return !!document.querySelector(".nudge")')) && n < 6) { await a.key('Escape'); n++; await sleep(150); } await shot('6-nudge');
  check('then lets go, then asks once more', n > 0 && n < 5 && (await mode()) === 'drawing', `${n} more`);
  await a.key('Escape'); check('and with nothing left to drop it means Done', await closed());
  it = drawing(); let els = scene(it).elements;
  check('text typed just before is kept', els.some((e) => e.type === 'text' && e.text === 'hello')); check('and the icon', els.length > 8, `${els.length} shapes`);
  const all = (r, list) => list.every((e) => e.x >= r[0] && e.y >= r[1] && e.x + e.width <= r[0] + r[2] && e.y + e.height <= r[1] + r[3]);
  check('the sheet shows everything, and stays a sheet', all(it.rect, els) && it.rect[3] > 1500 && it.w <= 900 && it.w * it.ar <= 901 && !it.over, `${it.rect} at ${it.w}`);
  await sleep(300); await shot('7-again');
  r = await a.el('.item.drawing'); await a.click(r.cx, r.cy + 60, 2); check('double-click opens it again', await opened()); await sleep(400); await shot('8-reopened');
  await a.press('[data-add=done]'); await closed(); await sleep(400); check('and leaving without a change writes nothing', drawing().src === it.src && a.drafts().length === 0);
  await a.click(r.cx, r.cy + 60, 2); await opened(); await sleep(300); await a.key('a', { mods: 2 }); await sleep(100); await a.key('Escape'); await sleep(100);
  await a.key('0', { mods: 2, code: 'Digit0' }); await a.key('1', { mods: 8, code: 'Digit1', vk: 49, text: '!' }); await sleep(500); const box = await a.js('return [innerWidth / 2, innerHeight / 2]'); await a.key('v'); await a.dragTo([box[0] - 700, 80 + 20], [box[0] + 700, 300], 10); await sleep(200);
  await a.press('.main-menu-trigger'); await sleep(300); await a.js('[...document.querySelectorAll(".room .dropdown-menu-item")].find((e) => /only what/.test(e.textContent)).click()'); await sleep(200); await a.press('[data-add=done]'); await closed(); await sleep(600);
  const part = drawing(); check('a sheet can show just the part that was picked', part.crop === true && part.rect[3] < it.rect[3] / 2 && part.over && scene(part).elements.length === els.length, `${it.rect} -> ${part.rect}`); await shot('8b-part');
  r = await a.el('.item.drawing'); await a.click(r.cx, r.cy); await a.press('[data-act=enlarge]'); await sleep(1800); check('Show all brings the rest back', !drawing().crop && !drawing().over && all(drawing().rect, els) && !drawing().stale);

  console.log('butter paper');
  await a.js('document.querySelector("#zoom").click()'); await sleep(300);
  r = await a.el('.item.drawing'); await a.dragTo([r.cx, r.cy + 90], [r.cx - 330, r.cy + 90 + 300]); await a.click(1500, 760); await sleep(700); // out of the photo's way
  let ph = await a.el('[data-id=ph]'); const start = ph;
  await a.behind('diagram', 'Butter paper'); await a.dragTo([ph.x - 30, ph.y - 25], [ph.x + ph.w + 30, ph.y + ph.h + 25], 16);
  check('dragging rolls out a sheet and opens it', await opened()); await sleep(500); r = await a.el('.item.open'); ph = await a.el('[data-id=ph]'); const k = ph.w / start.w;
  check('as big as it was dragged', Math.abs(r.w - (start.w + 60) * k) < 4 && Math.abs(r.h - (start.h + 50) * k) < 4, `${r.w} x ${r.h}, ${k.toFixed(2)} times`);
  check('the whole editor, with the board showing through', await a.js('const e = document.querySelector(".room.over"); return !!e && getComputedStyle(document.querySelector("#viewport")).visibility === "visible"'));
  check('three pens and no pictures', await a.js('return !document.querySelector(".room [data-testid=toolbar-image]") && !document.querySelector(".room .color-picker__top-picks")'));
  await a.key('p'); await sleep(150); check('Black, Red and Blue', (await a.js('return [...new Set([...document.querySelectorAll(".room-pens button")].map((b) => b.dataset.pen))].filter((n) => n !== "None").join()')) === 'Black,Red,Blue');
  await a.press('[data-pen=Red]'); const on = (u, v) => [ph.x + ph.w * u, ph.y + ph.h * v]; await a.dragTo(on(.25, .25), on(.75, .7), 24); await sleep(300); await shot('9-tracing');
  await a.key('r'); const w0 = await a.el('[data-id=ph]'); await a.dragTo([r.x + r.w + 40, r.cy], [r.x + r.w + 90, r.cy + 20], 6); await sleep(200); const w1 = await a.el('[data-id=ph]');
  check('a press beside the sheet moves everything along', Math.abs(w1.x - w0.x - 50) < 2 && Math.abs(w1.y - w0.y - 20) < 2, `${w1.x - w0.x}, ${w1.y - w0.y}`);
  await a.press('[data-add=done]'); await closed(); await sleep(900); await shot('10-traced');
  { const t = drawing(1), e = scene(t).elements, o = a.papers().find((i) => i.id === 'ph'), z = t.w / t.rect[2], x = t.x + (e[0].x - t.rect[0]) * z, back = await a.el('[data-id=ph]'); check('one red line, exactly where it was drawn', e.length === 1 && e[0].strokeColor === '#e03131' && Math.abs(x - o.x - o.w * .25) < 4, `${x} and ${o.x + o.w * .25}`); check('and the board is back where it was', Math.abs(back.x - start.x) < 1 && Math.abs(back.w - start.w) < 1); }
  const b0 = await a.el('.on-butter'); ph = await a.el('[data-id=ph]');
  await a.click(b0.cx, b0.cy); await sleep(200); check('butter paper has no way to turn it', (await a.js('return getComputedStyle(document.querySelector(".on-butter .rotate")).display')) === 'none');
  await a.press('[data-act=lift]'); await sleep(300); await shot('11-lifted'); check('Lift shows what is underneath', await a.js('return !!document.querySelector(".on-butter.peek")'));
  await a.click(ph.x + 60, ph.y + 60); await sleep(250); check('and it falls back when something else is picked', !(await a.js('return !!document.querySelector(".peek")')));
  const grip = await a.el('[data-id=ph] .rotate'); await a.dragTo([grip.cx, grip.cy], [grip.cx + 60, grip.cy + 90]); await sleep(300);
  check('a photo under butter paper cannot be turned', a.papers().find((i) => i.id === 'ph').rot === 0 && /tracing/.test(await a.js('return document.querySelector("#toast")?.textContent || ""')));
  const pr = await a.el('[data-id=ph]'), p1 = [pr.x + 6, pr.cy];
  const free = await a.js(`const e = document.elementFromPoint(${p1[0]}, ${p1[1]}).closest('.item'); return e?.dataset.id`);
  if (free !== 'ph') { await a.click(b0.cx, b0.cy); await a.press('[data-act=lift]'); await sleep(250); }
  await a.dragTo([pr.cx, pr.cy], [pr.cx - 160, pr.cy + 60]); await sleep(2500);
  const b1 = await a.el('.on-butter'), ph1 = await a.el('[data-id=ph]');
  check('moving the photo takes the tracing along', Math.abs((b1.x - b0.x) - (ph1.x - pr.x)) < 1 && Math.abs((b1.y - b0.y) - (ph1.y - pr.y)) < 1 && ph1.x < pr.x - 100, `${(b1.x - b0.x).toFixed(1)} and ${(ph1.x - pr.x).toFixed(1)}`);
  await a.dragTo([b1.cx, b1.cy], [b1.cx + 50, b1.cy + 200]); await sleep(2500);
  const b2 = await a.el('.on-butter'), ph2 = await a.el('[data-id=ph]');
  check('moving the butter paper leaves the photo', b2.y > b1.y + 150 && Math.abs(ph2.x - ph1.x) < 1);
  await a.click(b2.cx, b2.cy); const h = await a.el('.on-butter .resize'), s0 = drawing(1); await a.dragTo([h.cx, h.cy], [h.cx + 100, h.cy - 120]); await sleep(1800);
  const s1 = drawing(1); check('a new size keeps the scale of the tracing', Math.abs(s1.w / s1.rect[2] - s0.w / s0.rect[2]) < 1e-3 && s1.w > s0.w + 80 && s1.rect[3] < s0.rect[3] - 80 && !s1.stale, `${s0.w} -> ${s1.w}`);
  await a.click(1500, 760); await sleep(300); await shot('12-resized');
  await a.behind('diagram', 'Butter paper'); await a.click(500, 420); check('a click rolls out a standard sheet', await opened()); await sleep(500); r = await a.el('.item.open');

  console.log('leaving in the middle');
  await a.key('o'); await a.dragTo([r.x + 50, r.y + 50], [r.x + 200, r.y + 150]); await sleep(150);
  a.quit();
  for (let i = 0; i < 60 && a.child.exitCode === null; i++) await sleep(100);
  check('quitting ends the app', a.child.exitCode !== null);
  const last = a.papers().at(-1); check('and the open drawing is saved in full', last.src && scene(last).elements.length === 1 && a.drafts().length === 0, last.stale ? 'picture to be made next time' : '');
  const errs = a.logs, home = a.home; await a.stop();
  a = await app(null, null, { home }); await sleep(2500);
  check('everything is there after a restart', (await a.js('return document.querySelectorAll(".drawing .still").length')) === 3 && !(await a.js('return document.querySelector("#toast")')));
  await shot('13-restarted');
  console.log('from elsewhere');
  const sheets = () => a.papers().filter((i) => i.type === 'drawing').length, base = (o) => ({ angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, seed: 7, version: 2, versionNonce: 9, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false, roundness: null, ...o });
  const file = JSON.stringify({ type: 'excalidraw', version: 2, source: 'x', appState: {}, files: {}, elements: [
    base({ id: 'A', type: 'frame', name: 'Plan', x: 0, y: 0, width: 400, height: 300 }), base({ id: 'B', type: 'frame', name: 'Roof', x: 500, y: 0, width: 400, height: 300 }),
    base({ id: 'a1', type: 'rectangle', x: 40, y: 40, width: 200, height: 120, frameId: 'A' }), base({ id: 'b1', type: 'ellipse', x: 560, y: 60, width: 200, height: 150, frameId: 'B' })] });
  const drop = (name, type, body) => a.js(`const d = new DataTransfer(); d.items.add(new File([${body}], ${JSON.stringify(name)}, { type: ${JSON.stringify(type)} })); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, clientX: 500, clientY: 420 }));`);
  const paste = (t) => a.js(`const d = new DataTransfer(); d.setData('text/plain', ${JSON.stringify(t)}); dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true }));`);
  let n1 = sheets(); await drop('plans.excalidraw', '', JSON.stringify(file));
  check('a file with frames asks which sheets to tear out', await a.until('document.querySelectorAll("#modal .pg canvas").length === 3', 8000)); await shot('14-tear-out');
  await a.press('#modal .pg:nth-child(1)'); await a.press('#modal .pg:nth-child(2)'); await a.press('#modal .go'); await sleep(3000);
  check('and puts each on the board as its own sheet', sheets() === n1 + 2 && (await a.js('return document.querySelectorAll(".drawing").length === document.querySelectorAll(".drawing .still").length'))); await shot('15-torn');
  n1 = sheets(); await paste('```mermaid\nflowchart TD\n  A[Idea] --> B{Good?}\n  B -->|yes| C[Build]\n  B -->|no| A\n```'); await sleep(3500);
  check('a pasted Mermaid block becomes a diagram', sheets() === n1 + 1); await shot('16-mermaid');
  n1 = sheets(); await paste('graph paper is nice'); await sleep(600); check('ordinary words stay a note', sheets() === n1 && a.papers().at(-1).type === 'sticky');
  await paste(JSON.stringify({ type: 'excalidraw/clipboard', elements: [base({ id: 'q', type: 'diamond', x: 5, y: 5, width: 90, height: 90 })], files: {} })); await sleep(2000); check('shapes copied in Excalidraw become a sheet', sheets() === n1 + 1);
  await drop('broken.excalidraw', '', '"nope"'); await sleep(500); check('a broken file is explained', /could not be read/.test(await a.js('return document.querySelector("#toast")?.textContent || ""')) && sheets() === n1 + 1);
  await a.js(`const c = document.createElement('canvas'); c.width = 64; c.height = 48; const b = await new Promise((r) => c.toBlob(r, 'image/png')); const d = new DataTransfer(); d.items.add(new File([b], 'shot.png', { type: 'image/png' })); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, clientX: 700, clientY: 300 }));`);
  await sleep(900); check('an ordinary picture is still a photo', a.papers().at(-1).type === 'photo');
  await a.js('document.querySelector("#toast")?.remove()');

  console.log('trouble');
  const lost = drawing(), more = a.logs; await a.stop(); fs.rmSync(path.join(a.vault, 'drawings', lost.src + '.excalidraw'));
  a = await app(null, null, { home }); await sleep(800); r = await a.el(`[data-id="${lost.id}"]`);
  await a.js(`document.querySelector('[data-id="${lost.id}"] .content').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`); await sleep(1500);
  check('a missing file is explained, and its picture stays', /missing/.test(await a.js('return document.querySelector("#toast")?.textContent || ""')) && (await a.js(`return !!document.querySelector('[data-id="${lost.id}"] .still')`)) && (await mode()) === 'board');
  const real = [...errs, ...more, ...a.logs].filter((l) => !/^not a drawing after all/.test(l)); check('no errors in the page', !real.length, real.slice(0, 3).join(' | '));
} catch (e) { check('run completed', false, e.stack); await shot('error'); }
await a.stop(); fs.rmSync(a.home, { recursive: true, force: true, maxRetries: 5 });
const bad = res.filter((x) => !x).length; console.log(`\n${res.length - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
