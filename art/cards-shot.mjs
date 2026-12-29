// The picture of cards and chiplets in the README, taken in the real app on a throwaway board: node art/cards-shot.mjs <out.png> [felt]
import fs from 'node:fs'; import path from 'node:path';
import { app, sleep } from '../scripts/drive.mjs';
const day = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let z = 1; const pin = (c, x = .5, y = .06) => ({ id: 'p', k: 'pin', x, y, c }), it = (o) => ({ format: 1, rot: 0, z: z++, seed: z * 91, f: [], text: '', ...o });
const [R, Y, B, G, W, K] = [0, 1, 2, 3, 4, 5], C = { [R]: '#d7352a', [Y]: '#f2b01e', [B]: '#2f7de1', [G]: '#1f9d57' }, T = { [R]: '#d7352a', [Y]: '#f2b01e', [B]: '#2f6fd1', [G]: '#1f9d57', [W]: '#f4f1ea' };
const items = [
  it({ id: 'main', type: 'board', x: 60, y: 60, w: 700, text: 'Weather Station', named: 'board', back: process.argv[3] || 'cork', pic: 'photo', f: [pin(R, .03, .11), { ...pin(R, .97, .11), id: 'q' }] }),
  it({ id: 'run', type: 'event', x: 820, y: 60, w: 450, rot: -.8, text: 'Repeat the night run', day: day(11), from: '20:00', to: '06:00', place: 'Lab 3, the bench by the window', people: 'Priya, Tom', remind: 60, note: 'Switch the logger on 40 minutes early!', c: C[G], f: [pin(G, .6, .95)] }),
  it({ id: 'due', type: 'date', x: 1340, y: 70, w: 200, rot: 1.4, text: 'Abstract due', day: day(24), c: C[R], f: [pin(R, .5, .95)] }),
  it({ id: 'meet', type: 'event', x: 330, y: 312, w: 330, rot: .8, small: true, big: 440, text: 'Group meeting', day: day(5), c: C[B], f: [pin(B, .5, .9)] }),
  it({ id: 'tl', type: 'timeline', x: 80, y: 470, w: 1480, show: 'all', f: [{ ...pin(K, .015, .17), id: 'own' }] }),
  it({ id: 'warm', type: 'task', x: 130, y: 690, w: 300, rot: -1, text: 'Warm up the sensor', state: 'done', day: day(-6), f: [pin(G, .93, .2)] }), it({ id: 'lab', type: 'task', x: 640, y: 680, w: 260, rot: 1, text: 'Book the lab', state: 'doing', day: day(8), f: [pin(Y, .93, .2)] }), it({ id: 'fig', type: 'task', x: 1010, y: 690, w: 300, rot: -.6, text: 'Redraw figure 3', state: 'todo', day: day(18), note: 'x', f: [pin(W, .93, .2)] }),
  it({ id: 'doc', type: 'file', x: 90, y: 850, w: 300, rot: .6, text: 'Thesis draft.docx', to: '~/a.docx', font: 'plain', note: 'chapter 4 is new', f: [pin(B, .94, .2)] }), it({ id: 'mat', type: 'file', x: 470, y: 846, w: 250, rot: -.8, text: 'fit_drift.m', to: '~/a.m', font: 'mono', note: 'linear drift', f: [pin(R, .05, .16)] }),
  it({ id: 'fw', type: 'folder', x: 800, y: 850, w: 290, rot: .5, text: 'logger-firmware', to: '~/l', project: true, font: 'plain', note: 'the one that works', f: [pin(G, .94, .2)] }), it({ id: 'pcb', type: 'file', x: 1170, y: 846, w: 290, rot: -.5, text: 'logger.kicad_pcb', to: '~/a.kicad_pcb', font: 'plain', f: [pin(Y, .05, .16)] })];
const on = (id, c, sl = .15) => ({ id: 'y' + id, a: [id, 'p'], b: ['tl', id], c: T[c], sl });
const yarns = [on('run', G), on('due', R), on('meet', B), on('warm', G), on('lab', Y), on('fig', W), { id: 'm', a: ['mat', 'p'], b: ['doc', 'p'], c: T[B], sl: .5 }, { id: 'n', a: ['pcb', 'p'], b: ['fw', 'p'], c: T[Y], sl: .5 }];
const a = await app({ items, yarns, looks: [] }, { x: 0, y: 0, s: 1 }, { w: 1640, h: 1080, dpr: 2 });
await a.js('document.querySelector("#toast")?.remove(); document.querySelector("#chip").textContent = "Weather Station"; for (const e of document.querySelectorAll(".gone")) e.classList.remove("gone")'); await a.click(1610, 700); await sleep(900); await a.shot(process.argv[2]); console.log(a.logs); await a.stop(); fs.rmSync(a.home, { recursive: true, force: true });
