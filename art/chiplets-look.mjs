// Mock-up on a throwaway board in the real app: node art/chiplets-look.mjs <out.png>
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { app, sleep } from '../scripts/drive.mjs';
const rq = createRequire(import.meta.url), rough = rq('roughjs/bundled/rough.cjs.js'), G = (rough.default || rough).generator();
const INK = '#3a3028'; let sd = 5;
const one = (d, sw = 1.9, stroke = INK) => G.toPaths(G.path(d, { seed: ++sd, roughness: .55, bowing: .8, disableMultiStroke: true, stroke, strokeWidth: sw, preserveVertices: false })).map((p) => `<path d="${p.d}" stroke="${stroke}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const RR = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, f = (d, c, x = '') => `<path d="${d}" fill="${c}" ${x}/>`, sh = 'filter="url(#s)"';
const T = (x, y, s, z = 19, x2 = '') => `<text x="${x}" y="${y}" font-size="${z}" ${x2}>${s}</text>`, soft = 'fill="#85786a"', mid = 'text-anchor="middle"';
const defs = '<defs><filter id="s" x="-20%" y="-20%" width="150%" height="160%"><feDropShadow dx="0.6" dy="1.6" stdDeviation="1.3" flood-color="#3a2008" flood-opacity=".34"/></filter></defs>';
const svg = (w, h, b) => `<svg class="hd" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs}${b}</svg>`;
// The owner's mix. A = cut paper (folders), B = sticker (tasks), AB = cut paper with a thin line (files), BC = sticker with a pencil line, colour a touch off (timeline).
const BROWN = '#6a5746';
const mark = (st, d, c, sw) => (st === 'A' ? f(d, c, sh) : st === 'AB' ? f(d, c, sh) + `<path d="${d}" fill="none" stroke="${BROWN}" stroke-width="${sw || 1.35}" stroke-linejoin="round"/>`
  : st === 'B' ? f(d, c) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw || 2.1}" stroke-linejoin="round" stroke-linecap="round"/>` : `<g transform="translate(1.5 1.4)">${f(d, c)}</g>` + one(d, sw || 2));
const line = (d, c = INK, sw = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const icons = {
  file: (c, tag) => { const w = tag.length > 3 ? 43 : 37; return mark('AB', 'M20 11H42L54 23V60Q54 63 51 63H23Q20 63 20 60Z', '#fffdf6') + f('M42 11V20Q42 23 45 23H54Z', '#e9e0cd') + line('M42 11V20Q42 23 45 23H54', BROWN, 1.35) + mark('AB', RR(12, 33, w, 20, 6), c) + `<text x="${12 + w / 2}" y="47.7" font-size="13" ${mid} fill="#fff">${tag}</text>`; },
  folder: (code) => mark('A', 'M12 24Q12 18 18 18H29L35 25H54Q59 25 59 30V55Q59 60 54 60H17Q12 60 12 55Z', '#c99a55') + f(RR(12, 31, 47, 30, 5), '#efc98d', sh) + (code ? line('M30 39L24 45.500L30 52M41 39L47 45.500L41 52', '#7a4d12', 2.6) : ''),
};
const chip = (w, ic, name, sub) => svg(w, 74, icons[ic[0]](...ic.slice(1)) + T(72, 36, name) + T(72, 57, sub, 14.5, soft));
const STATE = { 'to do': '#fffdf6', doing: '#ffdf8c', done: '#a9d8a6' };
const task = (w, name, state, by) => svg(w, 74, mark('B', RR(18, 22, 30, 30, 9), state === 'done' ? STATE.done : '#fffdf6') + (state === 'done' ? line('M25 38L31 44L42 30', '#2b6b3c', 3.2) : '')
  + T(64, 33, name) + mark('B', RR(64, 43, 56, 21, 10.5), STATE[state], 1.4) + T(92, 58, state, 14, mid) + T(130, 58, by, 14.5, soft));
const tl = (w) => { const y = 38, L = 40, R = w - 40, X = (k) => L + k * (R - L), now = .4, dots = [[.05, 'First night run', '12 Dec', '#a9d8a6'], [.34, 'Drift found', '28 Dec', '#a9d8a6'], [.6, 'Repeat the night run', '9 Jan', '#ffdf8c'], [.76, 'Abstract due', '10 Jan', '#f0a093'], [.97, 'Talk', '2 Feb', '#fffdf6']];
  return svg(w, 108, `<g transform="translate(1.5 1.6)">${f(RR(L - 10, y - 5.5, R - L + 20, 11, 5.5), '#efe3cc') + f(RR(L - 10, y - 5.5, X(now) - L + 10, 11, 5.5), '#f2c063')}</g>` + one(RR(L - 10, y - 5.5, R - L + 20, 11, 5.5), 1.9)
    + dots.map(([k, a, d, c]) => mark('BC', C(X(k), y, 12), c) + T(X(k), 76, a, 17, mid) + T(X(k), 95, d, 14, mid + ' ' + soft)).join('') + one(`M${X(now)} 14V${y + 15}`, 2.6, '#2f6fd1') + T(X(now) + 8, 20, 'today', 14.5, 'fill="#2f6fd1"')); };
const items = [], H = {}; let z = 1; const pin = (id, c, x, y) => ({ id, k: 'pin', x, y, c });
const add = (id, x, y, w, html, rot, fs = []) => { items.push({ id, type: 'card', x, y, w, rot, z: z++, seed: z * 77, f: fs, fs: 17, font: 'hand', c: '#c9493b', text: '.' }); H[id] = html; };
const note = (id, x, y, text, rot, c) => items.push({ id, type: 'sticky', x, y, w: 178, rot, z: z++, seed: z * 9, f: [pin('p', c, .5, .06)], fs: 18, font: 'hand', c: '#fdf08a', text });
note('n1', 96, 92, '**Files**\nbetween A and B', -3, 1); note('n2', 96, 372, '**Folders**\nA', 2, 2); note('n3', 1000, 372, '**To-dos**\nB', -2, 3); note('n4', 96, 640, '**Timeline**\nbetween B and C', -2, 0);
[['DOC', '#4c82cf', 'Thesis draft', 'Word document', 340, 96, 262, -1], ['PPT', '#dd6c40', 'February talk', 'PowerPoint', 660, 90, 262, 1], ['XLS', '#3f9461', 'night_run', 'Excel table', 982, 100, 240, -.8], ['M', '#c98524', 'fit_drift.m', 'MATLAB code', 372, 206, 236, 1.2],
  ['STEP', '#6b63b5', 'Logger case', '3D part', 668, 200, 236, -1.2], ['ZIP', '#8a7a68', 'raw-data-2026', 'Archive', 966, 212, 262, .8], ['PDF', '#c9493b', 'Sensor sheet', 'PDF', 1270, 150, 236, -1.4]].forEach(([t, c, n, s, x, y, w, r]) => add('f-' + t, x, y, w, chip(w, ['file', c, t], n, s), r, t === 'M' ? [pin('p', 3, .96, .2)] : t === 'DOC' ? [pin('p', 2, .96, .2)] : []));
add('d-1', 350, 376, 306, chip(306, ['folder', 1], 'logger-firmware', 'CMake, opens in VS Code'), .8, [pin('p', 2, .96, .2)]); add('d-2', 372, 482, 290, chip(290, ['folder'], 'Papers to read', 'Opens in the file manager'), -1);
add('t-1', 1244, 356, 270, task(270, 'Email Priya', 'to do', 'by Friday'), 1); add('t-2', 1226, 456, 292, task(292, 'Repeat the night run', 'doing', 'by 9 January'), -1.2, [pin('p', 0, .055, .9)]); add('t-3', 1250, 556, 262, task(262, 'Warm up the sensor', 'done', '28 December'), .7);
add('l-1', 340, 676, 1130, tl(1130), -.2, [pin('p', 0, .594, .1)]);
const a = await app({ items, yarns: [{ id: 'y1', a: ['f-M', 'p'], b: ['f-DOC', 'p'], c: '#1f9d57', sl: .3 }, { id: 'y2', a: ['t-2', 'p'], b: ['l-1', 'p'], c: '#d7352a', sl: .2 }], looks: [] }, { x: 0, y: 0, s: 1 }, { dpr: 1.5, w: 1600, h: 960 }); await sleep(900);
await a.js(`document.querySelector('#hint')?.remove(); document.querySelector('#chip').textContent = 'Chiplets'; const css = document.createElement('style'); css.textContent = ${JSON.stringify(`
  .hd { display: block; font-family: var(--hand); } .hd text:not([fill]) { fill: #2b2622; }
  .card .paper { border: 0; border-radius: 18px; background: #fbf7ec; box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgba(120, 85, 45, .2); } .card .content { padding: 0; min-height: 0; text-align: left; }
  .card[data-id^=f-] .paper { background: #fdf7e8; border: 2.5px solid #fff; border-radius: 19px; box-shadow: none; } .card[data-id^=f-] .content { margin: -2.5px; }
  .card[data-id^=t-] .paper, .card[data-id^=l-] .paper { background: #fff6e3; border: 5px solid #fff; box-shadow: none; border-radius: 21px; } .card[data-id^=t-] .content, .card[data-id^=l-] .content { margin: -5px; } .card[data-id^=l-] .paper { background: #fef8ea; border-width: 4px; } .card[data-id^=l-] .content { margin: -4px; }
  .sticky .paper { min-height: 0; } .sticky .content { text-align: center; } .item.selected::before { display: none; }`)}; document.head.append(css); const H = ${JSON.stringify(H)}; for (const id in H) document.querySelector('[data-id="' + id + '"] .content').innerHTML = H[id];`);
await a.wheel(800, 500, 1, false); await sleep(200); await a.wheel(800, 500, -1, false); await sleep(600); await a.shot(process.argv[2]); console.log(a.logs.slice(0, 2)); await a.stop(); fs.rmSync(a.home, { recursive: true, force: true });
