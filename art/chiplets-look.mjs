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
// one mark, drawn three ways: A = cut paper, B = sticker, C = ink line with the colour printed a little off
const mark = (st, d, c, sw) => (st === 'A' ? f(d, c, sh) : st === 'B' ? f(d, c) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw || 2.1}" stroke-linejoin="round" stroke-linecap="round"/>` : `<g transform="translate(2.6 2.2)">${f(d, c)}</g>` + one(d, sw || 1.8));
const line = (st, d, c = INK, sw = 2) => (st === 'C' ? one(d, sw, c) : `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
const icons = {
  doc: (st, c, tag) => mark(st, 'M20 12H42L54 24V60Q54 63 51 63H23Q20 63 20 60Z', '#fffdf6') + (st === 'A' ? f('M42 12V21Q42 24 45 24H54Z', '#e4dccb') : line(st, 'M42 12V24H54')) + mark(st, RR(13, 33, 35, 19, 6), c) + `<text x="30.5" y="47.3" font-size="13" ${mid} fill="#fff">${tag}</text>`,
  folder: (st) => mark(st, 'M12 24Q12 18 18 18H29L35 25H54Q59 25 59 30V55Q59 60 54 60H17Q12 60 12 55Z', st === 'A' ? '#c99a55' : '#e6b872') + (st === 'A' ? f(RR(12, 31, 47, 30, 5), '#efc98d', sh) : '') + line(st, 'M30 39L24 45.5L30 52M41 39L47 45.5L41 52', '#7a4d12', 2.6),
  box: (st) => mark(st, RR(18, 22, 30, 30, 9), '#fffdf6'), done: (st) => mark(st, RR(18, 22, 30, 30, 9), '#a9d8a6') + line(st, 'M25 38L31 44L42 30', '#2b6b3c', 3.2),
};
const chip = (st, w, ic, name, sub) => svg(w, 74, icons[ic[0]](st, ...ic.slice(1)) + T(72, 36, name) + T(72, 57, sub, 14.5, soft));
const task = (st, w) => svg(w, 74, icons.box(st) + T(64, 33, 'Repeat the night run') + mark(st, RR(64, 43, 56, 21, 10.5), '#ffdf8c', 1.4) + T(92, 58, 'doing', 14, mid) + T(130, 58, 'by 9 January', 14.5, soft));
const tl = (st, w) => { const y = 34, L = 28, R = w - 28, X = (k) => L + k * (R - L), dots = [[.05, 'First run', '12 Dec', '#a9d8a6'], [.38, 'Drift found', '28 Dec', '#a9d8a6'], [.7, 'Repeat', '9 Jan', '#ffdf8c'], [.94, 'Talk', '2 Feb', '#fffdf6']];
  return svg(w, 98, (st === 'A' ? f(RR(L - 8, y - 5, R - L + 16, 10, 5), '#d9cdb8') + f(RR(L - 8, y - 5, X(.45) - L + 8, 10, 5), '#e8b45a') : st === 'B' ? f(RR(L - 8, y - 5, R - L + 16, 10, 5), '#efe5d2') + f(RR(L - 8, y - 5, X(.45) - L + 8, 10, 5), '#f2c063') + `<path d="${RR(L - 8, y - 5, R - L + 16, 10, 5)}" fill="none" stroke="${INK}" stroke-width="1.9"/>` : `<g transform="translate(0 3)">${f(RR(L - 6, y - 4, X(.45) - L + 6, 8, 4), '#f2c063')}</g>` + one(`M${L - 6} ${y}H${R + 8}`, 2.2))
    + dots.map(([k, a, d, c]) => mark(st, C(X(k), y, 11), c) + T(X(k), 69, a, 16, mid) + T(X(k), 87, d, 13.5, mid + ' ' + soft)).join('') + line(st, `M${X(.45)} 12V${y + 13}`, '#2f6fd1', 2.6) + T(X(.45) + 7, 17, 'today', 13.5, 'fill="#2f6fd1"')); };
const items = [], H = {}; let z = 1; const names = { A: ['Cut paper', 'layers, no lines'], B: ['Sticker', 'smooth ink, white edge'], C: ['Print', 'pencil line, colour slightly off'] };
[['A', 62], ['B', 575], ['C', 1088]].forEach(([st, x]) => {
  const add = (id, y, w, html, dx = 0, rot = 0, fs = []) => { items.push({ id: st + id, type: 'card', x: x + dx, y, w, rot, z: z++, seed: z * 77, f: fs, fs: 17, font: 'hand', c: '#c9493b', text: '.' }); H[st + id] = html; };
  items.push({ id: 'h' + st, type: 'sticky', x: x + 110, y: 46, w: 214, rot: st === 'B' ? 1 : -1.5, z: z++, seed: z * 9, f: [{ id: 'p', k: 'pin', x: .5, y: .06, c: 1 }], fs: 20, font: 'hand', c: '#fdf08a', text: `# ${st}\n**${names[st][0]}**\n${names[st][1]}` });
  const p = (c) => [{ id: 'p', k: 'pin', x: .965, y: .2, c }];
  add('1', 296, 262, chip(st, 262, ['doc', '#4c82cf', 'DOC'], 'Thesis draft', 'Word document'), 0, -1, p(2)); add('2', 388, 220, chip(st, 220, ['doc', '#c98524', 'M'], 'fit_drift.m', 'MATLAB code'), 222, 1.4, p(3));
  add('3', 480, 300, chip(st, 300, ['folder'], 'logger-firmware', 'CMake, opens in VS Code'), 4, .8); add('4', 578, 292, task(st, 292), 146, -1.2); add('5', 694, 446, tl(st, 446), 0, .3);
});
const a = await app({ items, yarns: ['A', 'B', 'C'].map((s, i) => ({ id: 'y' + s, a: [s + '1', 'p'], b: [s + '2', 'p'], c: ['#2f6fd1', '#1f9d57', '#d7352a'][i], sl: .5 })), looks: [] }, { x: 0, y: 0, s: 1 }, { dpr: 1.5, w: 1600, h: 960 }); await sleep(900);
await a.js(`document.querySelector('#hint')?.remove(); document.querySelector('#chip').textContent = 'Chiplet looks'; const css = document.createElement('style'); css.textContent = ${JSON.stringify(`
  .hd { display: block; font-family: var(--hand); } .hd text:not([fill]) { fill: #2b2622; }
  .card .paper { border: 0; border-radius: 18px; background: #fbf7ec; box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgba(120, 85, 45, .2); } .card .content { padding: 0; min-height: 0; text-align: left; }
  .card[data-id^=B] .paper { background: #fff6e3; border: 5px solid #fff; box-shadow: none; border-radius: 21px; } .card[data-id^=B] .content { margin: -5px; border-radius: 17px; }
  .card[data-id^=C] .paper { background: #fdfaf1; border-radius: 13px; box-shadow: inset 0 -1.5px 0 rgba(120, 85, 45, .14); }
  .sticky .content h1 { border: 0; font-size: 34px; margin: 0 0 2px; line-height: 1; } .sticky .content { text-align: center; } .item.selected::before { display: none; }`)}; document.head.append(css); const H = ${JSON.stringify(H)}; for (const id in H) document.querySelector('[data-id="' + id + '"] .content').innerHTML = H[id];`);
await a.wheel(800, 500, 1, false); await sleep(200); await a.wheel(800, 500, -1, false); await sleep(600); await a.shot(process.argv[2]); console.log(a.logs.slice(0, 2)); await a.stop(); fs.rmSync(a.home, { recursive: true, force: true });
