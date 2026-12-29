// Mock-up on a throwaway board in the real app: node art/chiplets-look.mjs <out.png>
import fs from 'node:fs';
import { app, sleep } from '../scripts/drive.mjs';
import { chip, task, tl, tlPins, PAPER } from './mock.mjs';
const items = [], H = {}; let z = 1; const pin = (id, c, x, y) => ({ id, k: 'pin', x, y, c });
const add = (id, x, y, w, html, rot, fs = []) => { items.push({ id, type: 'card', x, y, w, rot, z: z++, seed: z * 77, f: fs, fs: 17, font: 'hand', c: '#c9493b', text: '.' }); H[id] = html; };
const note = (id, x, y, text, rot, c) => items.push({ id, type: 'sticky', x, y, w: 178, rot, z: z++, seed: z * 9, f: [pin('p', c, .5, .06)], fs: 18, font: 'hand', c: '#fdf08a', text });
note('n1', 96, 92, '**Files**\nbetween A and B', -3, 1); note('n2', 96, 372, '**Folders**\nA', 2, 2); note('n3', 1000, 372, '**To-dos**\nB', -2, 3); note('n4', 96, 640, '**Timeline**\nbetween B and C', -2, 0);
[['DOC', '#4c82cf', 'Thesis draft', 'Word document', 340, 96, 262, -1], ['PPT', '#dd6c40', 'February talk', 'PowerPoint', 660, 90, 262, 1], ['XLS', '#3f9461', 'night_run', 'Excel table', 982, 100, 240, -.8], ['M', '#c98524', 'fit_drift.m', 'MATLAB code', 372, 206, 236, 1.2],
  ['STEP', '#6b63b5', 'Logger case', '3D part', 668, 200, 236, -1.2], ['ZIP', '#8a7a68', 'raw-data-2026', 'Archive', 966, 212, 262, .8], ['PDF', '#c9493b', 'Sensor sheet', 'PDF', 1270, 150, 236, -1.4]].forEach(([t, c, n, s, x, y, w, r]) => add('f-' + t, x, y, w, chip(w, ['file', c, t], n, s), r, t === 'M' ? [pin('p', 3, .96, .2)] : t === 'DOC' ? [pin('p', 2, .96, .2)] : []));
add('d-1', 350, 376, 306, chip(306, ['folder', 1], 'logger-firmware', 'CMake, opens in VS Code'), .8, [pin('p', 2, .96, .2)]); add('d-2', 372, 482, 290, chip(290, ['folder'], 'Papers to read', 'Opens in the file manager'), -1);
add('t-1', 1244, 356, 270, task(270, 'Email Priya', 'to do', 'by Friday'), 1); add('t-2', 1226, 456, 292, task(292, 'Repeat the night run', 'doing', 'by 9 January'), -1.2); add('t-3', 1250, 556, 262, task(262, 'Warm up the sensor', 'done', '28 December'), .7);
add('l-1', 340, 668, 1130, tl(1130), -.2, tlPins(1130));
const a = await app({ items, yarns: [{ id: 'y1', a: ['f-M', 'p'], b: ['f-DOC', 'p'], c: '#1f9d57', sl: .3 }], looks: [] }, { x: 0, y: 0, s: 1 }, { dpr: 1.5, w: 1600, h: 960 }); await sleep(900);
await a.js(`document.querySelector('#hint')?.remove(); document.querySelector('#chip').textContent = 'Chiplets'; const css = document.createElement('style'); css.textContent = ${JSON.stringify(`${PAPER}
  .sticky .paper { min-height: 0; } .sticky .content { text-align: center; } .item.selected::before { display: none; }`)}; document.head.append(css); const H = ${JSON.stringify(H)}; for (const id in H) document.querySelector('[data-id="' + id + '"] .content').innerHTML = H[id];`);
await a.wheel(800, 500, 1, false); await sleep(200); await a.wheel(800, 500, -1, false); await a.click(60, 900); await sleep(600); await a.shot(process.argv[2]); console.log(a.logs.slice(0, 2)); await a.stop(); fs.rmSync(a.home, { recursive: true, force: true });
