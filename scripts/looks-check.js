// The page half of scripts/looks-check.cjs: a small stand-in for the `board` object of src/main.js, wired the same way.
import '@fontsource-variable/inter';
import '@fontsource/lora/400.css';
import '@fontsource/lora/700.css';
import '../src/style.css';
import corkUrl from '../src/cork.svg?url';
import photoUrl from '../art/demo/photo.jpg?url';
import { initLooks } from '../src/looks-ui.js';

const { ipcRenderer } = window.require('electron');
const $ = (s) => document.querySelector(s), vp = $('#viewport'), world = $('#world'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const T = window.T = { commits: 0, selects: [], toasts: [], full: [], touched: 0, deleted: 0, views: [], reads: 0 }; // what the check looks at
const item = (id, type, x, y, w, h, rot, html, c = '') => ({ id, type, x, y, w, h, rot, html, c });
const START = {
  extra: { from: 'a newer version' }, yarns: [],
  items: [
    item('a', 'card', 170, 230, 380, 165, -1.5, '<h1>Lakeside cabin</h1><p>ideas for the spring build</p>', '#c9493b'),
    item('b', 'photo', 690, 255, 520, 346, 0, `<img draggable="false" src="${photoUrl}">`),
    item('c', 'sticky', 1325, 245, 215, 210, 3, '<p>Ask about the<br><b>roof pitch</b> before<br>Friday</p>', '#fdf08a'),
    item('d', 'scrap', 1290, 545, 295, 135, -1.5, '<h3>To settle</h3><p>where the door goes<br>size of the deck<br><mark>stove or heat pump</mark></p>'),
    item('e', 'scrap', 140, 530, 480, 325, 0, '<h2>Floor plan</h2><p>porch, living, bed, kitchen</p>'),
  ],
};
window.LOOKS = [{ id: 'l1', name: 'The idea', x: 145, y: 197, w: 440 }, { id: 'l2', name: 'Floor plan', x: 114, y: 527, w: 522 }, { id: 'l3', name: 'Where it sits', x: 636, y: 236, w: 640 }];

let S = structuredClone(START), V = { x: 0, y: 0, s: 0.8 }, mode = 'board', saveT = 0;
const hist = [], modes = [], views = [], resets = [], leaves = [], fulls = [];
ipcRenderer.on('fullscreen', (e, on) => { T.full.push('is ' + on); fulls.forEach((f) => f(on)); });
function renderAll() {
  $('#items').replaceChildren(...S.items.map((i) => {
    const el = Object.assign(document.createElement('div'), { className: 'item ' + i.type }); el.dataset.id = i.id;
    el.style.cssText = `left:${i.x}px;top:${i.y}px;width:${i.w}px;transform:rotate(${i.rot}deg);--w:${i.w}px;--fs:19px;--c:${i.c}`;
    el.innerHTML = `<div class="paper"><div class="content md f-${{ card: 'serif', sticky: 'hand' }[i.type] || 'sans'}" style="min-height:${i.h}px">${i.html}</div></div><div class="pin" style="left:50%;top:14px;--c:#2f7de1"></div>`;
    return el;
  }));
  resets.forEach((f) => f());
}
const board = {
  S: () => S, V: () => V, size: () => [innerWidth, innerHeight], uid: () => Math.random().toString(36).slice(2, 10),
  setView(v, { free = false } = {}) {
    V = { x: v.x, y: v.y, s: free ? v.s : clamp(v.s, 0.15, 4) };
    world.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`;
    vp.style.backgroundPosition = `${V.x}px ${V.y}px`; vp.style.backgroundSize = `${512 * V.s}px`;
    $('#zoom').textContent = Math.round(V.s * 100) + '%';
    T.views.push([document.timeline.currentTime, V.x, V.y, V.s]); // the frame's own time
    views.forEach((f) => f());
  },
  commit() { T.commits++; const j = JSON.stringify(S); if (j !== hist.at(-1)) hist.push(j); clearTimeout(saveT); saveT = setTimeout(save, 300); },
  select: (id) => T.selects.push(id), toast: (m) => T.toasts.push(m),
  mode: () => mode, setMode(m) { const was = mode; if (m === was) return; mode = m; modes.forEach((f) => f(m, was)); }, onMode: (f) => modes.push(f),
  onView: (f) => views.push(f), onReset: (f) => resets.push(f), onLeave: (f) => leaves.push(f),
  setFullscreen: (on) => { T.full.push('ask ' + on); return ipcRenderer.invoke('fullscreen', on); },
  onFullscreen: (f) => fulls.push(f),
  undo() { if (hist.length < 2) return; hist.pop(); S = JSON.parse(hist.at(-1)); renderAll(); },
};
const save = () => ipcRenderer.send('save', JSON.stringify({ S, V }));

/* the board's own listeners, asking the mode first */
const hands = () => mode === 'board' || mode === 'presenting-setup';
vp.addEventListener('wheel', (e) => {
  e.preventDefault(); if (!hands()) { T.touched++; return; }
  if (!e.ctrlKey) return board.setView({ x: V.x - e.deltaX, y: V.y - e.deltaY, s: V.s });
  const s = clamp(V.s * Math.exp(-e.deltaY / 200), 0.15, 4), f = s / V.s;
  board.setView({ x: e.clientX - (e.clientX - V.x) * f, y: e.clientY - (e.clientY - V.y) * f, s });
}, { passive: false });
vp.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.item')) { T.touched++; return; }
  if (!hands()) { T.touched++; return; }
  e.preventDefault(); // so no mouse event follows, and the focus stays where it is
  let px = e.clientX, py = e.clientY;
  const move = (ev) => { board.setView({ x: V.x + ev.clientX - px, y: V.y + ev.clientY - py, s: V.s }); px = ev.clientX; py = ev.clientY; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
addEventListener('keydown', (e) => {
  if (looks.onKey(e) || mode !== 'board' || e.target.matches?.('textarea,input')) return;
  if (e.key === 'Delete') T.deleted++;
  if (e.ctrlKey && e.key === 'z') board.undo();
});

$('#dock').innerHTML = '<button><i class="sw sw-sticky"></i>Sticky</button><button><i class="sw sw-card"></i>Title card</button>';
const chip = () => document.body.insertAdjacentHTML('beforeend', '<button id="chip" title="Switch board">Corkboard</button>');
const im = new Image();
im.onload = () => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(im, 0, 0, 1024, 1024);
  c.toBlob((b) => { vp.style.backgroundImage = `url(${URL.createObjectURL(b)})`; });
};
im.src = corkUrl;
if (location.hash !== '#late') chip();
const looks = initLooks(board);
$('#zoom').onclick = () => board.setView({ x: 0, y: 0, s: 1 });

// Counts anything that makes the browser measure the page, to catch it happening during a glide.
for (const [o, k] of [[HTMLElement.prototype, 'offsetWidth'], [HTMLElement.prototype, 'offsetHeight'], [HTMLElement.prototype, 'offsetLeft'], [Element.prototype, 'clientWidth'],
  [Element.prototype, 'scrollTop'], [window, 'innerWidth'], [window, 'innerHeight']]) {
  const d = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { ...d, get() { T.reads++; return d.get.call(this); } });
}
for (const [o, k] of [[Element.prototype, 'getBoundingClientRect'], [window, 'getComputedStyle']]) { const f = o[k]; o[k] = function (...a) { T.reads++; return f.apply(this, a); }; }

window.fake = {
  board, chip, hist, looks: () => S.looks, S: () => S, V: () => ({ ...V }), mode: () => mode,
  start(L, view = { x: 0, y: 0, s: 0.8 }) { // a clean board with these looks
    clearTimeout(saveT); S = structuredClone(START); if (L !== undefined) S.looks = structuredClone(L);
    hist.length = 0; hist.push(JSON.stringify(S)); board.setMode('board'); board.setView(view); renderAll();
    Object.assign(T, { commits: 0, selects: [], toasts: [], full: [], touched: 0, deleted: 0, views: [], reads: 0 });
  },
  leaveAll: async () => Promise.all(leaves.map((f) => f())), save,
};
document.fonts.ready.then(() => { window.fake.start(window.LOOKS); window.__ready = true; });
