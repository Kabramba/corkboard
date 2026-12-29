// Frame times on a full board: 60 papers and 20 drawings. node scripts/check-smooth.mjs [--visible] [--low-memory] [--no-drawings] [--reopen] [--cards]
// Hidden windows are held to 60 frames a second; --visible opens a real window for about half a minute, at the screen's own rate.
import fs from 'node:fs';
import path from 'node:path';
import { app, sleep, sixty, FRAMES } from './drive.mjs';

const has = (f) => process.argv.includes('--' + f), visible = has('visible');
const T = 'Drawing: open this board in Corkboard 2 to see it.', S = sixty();
S.looks = [{ id: 'a', name: 'All', x: -100, y: -100, w: 5000 }, { id: 'b', name: 'One', x: 480, y: 500, w: 700 }, { id: 'c', name: 'Far', x: 3300, y: 2300, w: 900 }];
if (has('cards')) { // 300 chiplets, and 5 timelines with 40 cards each, all tied
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), pin = (c) => ({ id: 'p', k: 'pin', x: .9, y: .2, c }), base = { format: 1, rot: 0, seed: 5, text: '' };
  for (let i = 0; i < 300; i++) S.items.push({ ...base, id: 'f' + i, type: i % 7 ? 'file' : 'folder', x: 5000 + (i % 15) * 290, y: Math.floor(i / 15) * 95, w: 270, z: i, text: ['Thesis.docx', 'fit.m', 'run.xlsx', 'board.kicad_pcb', 'main.cpp', 'sheet.pdf', 'talk.pptx'][i % 7], to: '~/x/' + i, font: 'plain', note: 'a note', f: [pin(i % 4)] });
  for (let t = 0; t < 5; t++) {
    const y = 2300 + t * 900, id = 'line' + t; S.items.push({ ...base, id, type: 'timeline', x: 0, y, w: 1600, z: 400 + t, show: 'all', f: [{ ...pin(5), x: .02 }] });
    for (let i = 0; i < 40; i++) { const c = `c${t}-${i}`; S.items.push({ ...base, id: c, type: i % 2 ? 'task' : 'event', x: (i % 20) * 250, y: y + (i < 20 ? -200 : 300), w: 230, z: 500 + i, text: 'Something ' + i, day: day(i * 3), state: 'doing', small: true, c: '#2f7de1', f: [pin(2)] }); S.yarns.push({ id: 'y' + c, a: [c, 'p'], b: [id, c], c: '#2f6fd1' }); }
  }
}
const scene = (n) => { // a busy drawing of n shapes
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return { type: 'excalidraw', version: 2, source: 'corkboard', appState: {}, files: {}, elements: Array.from({ length: n }, (_, i) => ({ id: 'e' + i, type: ['rectangle', 'ellipse', 'diamond'][i % 3], x: r() * 480, y: r() * 330, width: 30 + r() * 60, height: 20 + r() * 40, angle: 0, strokeColor: '#1971c2', backgroundColor: i % 3 ? 'transparent' : '#a5d8ff', fillStyle: 'hachure', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1 + i * 77, version: 1, versionNonce: 1, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false })) };
};
const opts = { shot: !visible, env: visible ? { CORK_TEST: '' } : {} };
let a = await app(S, { x: 20, y: 20, s: 0.4 }, opts);
if (has('low-memory')) { const f = path.join(a.home, 'ud', 'config.json'), c = JSON.parse(fs.readFileSync(f)); c.settings = { ...c.settings, lowMemory: true }; await a.stop(); fs.writeFileSync(f, JSON.stringify(c)); a = await app(null, null, { ...opts, home: a.home }); }
if (!has('no-drawings')) {
  await a.js(`for (let i = 0; i < 20; i++) { const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(JSON.stringify(scene(40)))}.replace('"version":2', '"version":2,"n":' + i)], 'd' + i + '.excalidraw')); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, clientX: 150 + (i % 7) * 200, clientY: 120 + Math.floor(i / 7) * 220 })); await new Promise((r) => setTimeout(r, 60)); }`);
  for (let i = 0; i < 60 && (await a.js('return document.querySelectorAll(".drawing .still").length')) < 20; i++) await sleep(500);
  console.log(await a.js('return document.querySelectorAll(".drawing .still").length'), 'drawings with their pictures');
}
if (has('reopen')) { const home = a.home; await sleep(800); await a.stop(); a = await app(null, null, { ...opts, home }); await sleep(2500); }
await a.js(FRAMES); await sleep(1500);
const rate = await a.js('const f = await __frames(600); return f.med'), [w, h] = await a.js('return [innerWidth, innerHeight]');
console.log(`screen: ${Math.round(1000 / rate)} frames a second, window ${w} x ${h} at ${await a.js('return devicePixelRatio')}x`);
const run = async (name, ms, go) => {
  const f = a.js(`const d = []; let last = 0; return new Promise((done) => { const t0 = performance.now(); const s = (n) => { if (last) d.push(n - last); last = n; if (n - t0 < ${ms}) requestAnimationFrame(s); else { const missed = d.reduce((t, x) => t + Math.max(0, Math.round(x / ${rate}) - 1), 0); d.sort((p, q) => p - q); done({ missed: (100 * missed / (d.length + missed)).toFixed(1), p95: d[Math.floor(d.length * .95)].toFixed(1), worst: d.at(-1).toFixed(1) }); } }; requestAnimationFrame(s); })`);
  await go(); const r = await f; console.log(`${name.padEnd(34)} ${r.missed}% of frames missed, slowest 5% ${r.p95} ms, worst ${r.worst} ms`); await sleep(500);
};
const cx = w / 2, cy = h / 2;
for (let i = 0; i < 2; i++) await run('zooming with the wheel', 1500, async () => { for (let k = 0; k < 9; k++) { await a.wheel(cx, cy, i ? 120 : -120, true); await sleep(55); } });
await run('scrolling like a touchpad', 1200, async () => { for (let k = 0; k < 80; k++) { await a.wheel(cx, cy, k < 40 ? 16 : -16, false); await sleep(8); } });
if (has('cards')) for (const [what, sel] of [['dragging a tied to-do', '[data-id=c0-1] .tname'], ['dragging a timeline', '[data-id=line0] svg'], ['dragging a point', '[data-id=line0] .point']]) { const q = await a.el(sel); await run(what, 1000, () => a.dragTo([q.cx, sel.includes('svg') ? q.y + 3 : q.cy], [q.cx + 160, q.cy + 60], 60)); }
const p = await a.el('.item.photo'); await run('dragging a photo', 1000, () => a.dragTo([Math.max(30, p.cx), Math.max(30, p.cy)], [Math.max(30, p.cx) + 300, Math.max(30, p.cy) + 150], 60));
if (await a.js('return !!document.querySelector("#present")')) { await a.key('F5'); await sleep(1800); for (const k of [1, 2]) await run(`presenting, glide ${k}`, 1700, () => a.key('ArrowRight')); await a.key('Escape'); }
await a.stop(); fs.rmSync(a.home, { recursive: true, force: true, maxRetries: 5 });
