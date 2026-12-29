// Shared by the mock-ups in this folder: chiplets, the timeline and the event card, drawn as paper.
import { createRequire } from 'node:module';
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
// The timeline is made of events (round) and to-dos (square, ticked when done). Each has a real pin in its own colour: on the circle, or beside the box.
// Threads always run between two pins. The small calendar mark: this one is in Google Calendar.
export const G_MARK = 'M-6 -5H6V6H-6ZM-6 -1.5H6M-3 -7V-4M3 -7V-4';
const X = (w, d) => 80 + d * (w - 168) / 52, DOTS = [[0, 'First night run', '12 Dec', 'e', '#a9d8a6', 1], [16, 'Warm up the sensor', '28 Dec', 'd'], [28, 'Repeat the night run', '9 Jan', 'e', '#a9d8a6', 1], [33, 'Book the lab', '14 Jan', 'w'], [37, 'Group meeting', '18 Jan', 'e', '#9cc3ee', 1], [52, 'Talk', '2 Feb', 'e', '#f0a093']];
const PIN = { '#a9d8a6': 3, '#9cc3ee': 2, '#f0a093': 0 }; // the board's own pin colours: 0 red, 1 yellow, 2 blue, 3 green, 4 white
export const tlPins = (w) => DOTS.map(([d, , , k, c]) => ({ id: 'p' + d, k: 'pin', x: (X(w, d) + (k === 'e' ? 0 : 25)) / w, y: .5, c: k === 'e' ? PIN[c] : { t: 4, w: 1, d: 3 }[k] })).concat({ id: 'own', k: 'pin', x: .013, y: .15, c: 5 });
export const tl = (w) => { const y = 70, L = 34, R = w - 34, now = 17;
  const box = (x, c) => mark('BC', RR(x - 12.5, y - 12.5, 25, 25, 7), c);
  return svg(w, 140, `<g transform="translate(1.5 1.6)">${f(RR(L, y - 5.5, R - L, 11, 5.5), '#efe3cc') + f(RR(L, y - 5.5, X(w, now) - L, 11, 5.5), '#f2c063')}</g>` + one(RR(L, y - 5.5, R - L, 11, 5.5), 1.9)
    + DOTS.map(([d, a, day, k, c, g]) => { const x = X(w, d), up = k !== 'e', n = up ? 26 : 109, s = up ? 45 : 128, gx = x - (g ? 9 : 0);
      return (k === 'e' ? mark('BC', C(x, y, 15.5), c) : k === 'd' ? box(x, '#a9d8a6') + line(`M${x - 5} ${y}L${x - 1} ${y + 4.5}L${x + 6.5} ${y - 5.5}`, '#2b6b3c', 3) : box(x, k === 'w' ? '#ffdf8c' : '#fffdf6'))
        + T(x, n, a, 17, mid) + T(gx, s, day, 14, mid + ' ' + soft) + (g ? `<path transform="translate(${gx + 36} ${s - 4.5})" d="${G_MARK}" fill="none" stroke="#4a7fc4" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''); }).join('')
    + one(`M${X(w, now) + 22} ${y - 21}V${y + 27}`, 2.6, '#2f6fd1') + T(X(w, now) + 30, y + 29, 'today', 14.5, 'fill="#2f6fd1"')); };
export const ic = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, row = (i, t) => `<p>${ic(i)}<span>${t}</span></p>`, btn = (d) => `<div class="fold">${ic(d)}</div>`;
export const PAPER = `
  .hd { display: block; font-family: var(--hand); } .hd text:not([fill]) { fill: #2b2622; }
  .card .paper { border: 0; border-radius: 18px; background: #fbf7ec; box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgba(120, 85, 45, .2); } .card .content { padding: 0; min-height: 0; text-align: left; }
  .card[data-id^=f-] .paper { background: #fdf7e8; border: 2.5px solid #fff; border-radius: 19px; box-shadow: none; } .card[data-id^=f-] .content { margin: -2.5px; }
  .card[data-id^=t-] .paper, .card[data-id^=l-] .paper { background: #fff6e3; border: 5px solid #fff; box-shadow: none; border-radius: 21px; } .card[data-id^=t-] .content, .card[data-id^=l-] .content { margin: -5px; } .card[data-id^=l-] .paper { background: #fef8ea; border-width: 4px; } .card[data-id^=l-] .content { margin: -4px; }`;
export const EVENT = `
  .ev { display: flex; gap: 22px; padding: 40px 26px 24px 24px; } .day { flex: none; width: 92px; text-align: center; padding-top: 2px; } .day b, .day i { display: block; font: 600 15px var(--serif); color: #2e8b57; } .day strong { display: block; font: 700 62px/1.02 var(--serif); }
  .content h2 { font: 700 25px/1.2 var(--serif); margin: 0 0 11px; border: 0; } .ev p { display: flex; gap: 9px; align-items: center; margin: 0 0 6px; font: 400 16px/1.35 var(--serif); } .ev p svg { flex: none; width: 19px; height: 19px; fill: none; stroke: #2e8b57; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .nt { font: 19px/1.3 var(--hand); color: #6d5a48; margin-top: 11px; }
  .fold { position: absolute; z-index: 2; right: 10px; top: 10px; width: 26px; height: 26px; border-radius: 50%; background: #e3f0e4; display: grid; place-items: center; } .fold svg { width: 20px; height: 20px; fill: none; stroke: #2e8b57; stroke-width: 2.4; stroke-linecap: round; }
  .sm { display: flex; align-items: center; gap: 16px; padding: 22px 44px 18px 20px; } .sm .day { width: 46px; padding: 0; } .sm .day strong { font-size: 36px; } .sm h2 { font-size: 21px; margin: 0; white-space: nowrap; }`;
export { INK, one, RR, C, f, T, soft, mid, svg, mark, line, icons, chip, task };
