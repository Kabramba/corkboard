// A stand-in for the board: the real style sheet, some papers, a camera, a bar. It uses the editor the way the board will.
import '../src/style.css';
import photo from '../art/demo/photo.jpg?url';

const $ = (s) => document.querySelector(s), items = $('#items'), world = $('#world'), host = $('#drafting');
const paper = (x, y, w, cls, html, rot = 0) => { const d = document.createElement('div'); d.className = `item ${cls}`; d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;--w:${w}px;--fs:20px;--c:#fdf08a;transform:rotate(${rot}deg)`; d.innerHTML = `<div class="paper"><div class="content md f-hand">${html}</div></div>`; items.append(d); return d; };
paper(300, 190, 560, 'photo', `<img src="${photo}" style="width:100%">`);
for (let i = 0; i < 20; i++) paper((i % 5) * 420 - 500, Math.floor(i / 5) * 330 - 420, 220, 'sticky', `<h2>Note ${i}</h2><p>Ask about the <b>roof pitch</b> before Friday</p><button>x</button><textarea>a</textarea>`, (i % 7) - 3);
const sheetEl = document.createElement('div'); sheetEl.id = 'sheet'; items.append(sheetEl);
const names = ['select', 'box', 'diamond', 'circle', 'arrow', 'line', 'pencil', 'text', 'eraser', 'done'];
$('#dock').innerHTML = names.map((n) => `<button data-tool="${n}">${n}</button>`).join('');

const T = window.T = {
  V: { x: 0, y: 0, s: 1 }, it: { x: 330, y: 220, w: 520, rect: [0, 0, 520, 372] }, st: null, seen: [], events: [], studio: null,
  k: () => T.it.w / T.it.rect[2],
  view() { const z = T.V.s * T.k(); return { scrollX: T.V.x / z + T.it.x / T.k() - T.it.rect[0], scrollY: T.V.y / z + T.it.y / T.k() - T.it.rect[1], zoom: z }; },
  board() {
    world.style.transform = `translate(${T.V.x}px,${T.V.y}px) scale(${T.V.s})`; $('#zoom').textContent = Math.round(T.V.s * 100) + '%';
    const [, , W, H] = T.it.rect; sheetEl.style.cssText = `left:${T.it.x}px;top:${T.it.y}px;width:${T.it.w}px;height:${H * T.it.w / W}px`;
  },
  setView(v) { Object.assign(T.V, v); T.board(); T.st?.setView(T.view()); },
  screen: (X, Y) => { const v = T.view(); return [Math.round((X + v.scrollX) * v.zoom), Math.round((Y + v.scrollY) * v.zoom)]; }, // drawing -> window
  async open(scene, o = {}) {
    const t0 = performance.now(), m = T.studio ||= await import('../src/studio.js'), t1 = performance.now();
    if (o.it) T.it = o.it; T.board(); T.events = [];
    const on = Object.fromEntries(['changed', 'tool', 'style', 'idle'].map((n) => [n, (v) => T.events.push([n, v])]));
    T.st = await m.open(host, { scene, files: {}, view: T.view(), rect: T.it.rect, stock: 'butter', tool: 'select', ...o, on });
    const t2 = performance.now(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { load: Math.round(t1 - t0), open: Math.round(t2 - t1), painted: Math.round(performance.now() - t0) };
  },
  close() { T.st?.close(); T.st = null; },
  excalidraw: () => import('@excalidraw/excalidraw'), // its own reader, to check our exports with
  marks: [[60, 60], [430, 70], [250, 190], [70, 300], [440, 310]],
  scene(n, marks = true) {
    const e = marks ? T.marks.map((m, i) => el({ type: 'rectangle', id: 'm' + i, x: m[0], y: m[1], width: 16, height: 16, strokeColor: '#ff0000', backgroundColor: '#ff0000', fillStyle: 'solid', roughness: 0, strokeWidth: 1 })) : [];
    let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) e.push(el({ type: ['rectangle', 'ellipse', 'arrow'][i % 3], id: 'n' + i, x: r() * 440, y: r() * 320, width: 30 + r() * 50, height: 20 + r() * 30, strokeColor: '#1971c2', backgroundColor: i % 3 ? 'transparent' : '#a5d8ff', fillStyle: 'hachure' }));
    return { type: 'excalidraw', version: 2, source: 'test', elements: e, appState: { viewBackgroundColor: '#fffce8' }, files: {} };
  },
  el,
  // a glide of the board with the drawing on top; how long each frame took
  glide: (zoom, ms = 1200) => new Promise((done) => {
    const d = []; let t0 = 0, last = 0, js = 0; T.setView({ x: 0, y: 0, s: 1 });
    const step = (t) => {
      if (!t0) t0 = last = t; else { d.push(t - last); last = t; }
      const p = (t - t0) / ms, a = performance.now(); T.setView({ x: -p * 300, y: -p * 60, s: zoom ? 1 + p * 1.2 : 1 }); js = Math.max(js, performance.now() - a);
      if (p < 1) return requestAnimationFrame(step);
      d.sort((x, y) => x - y); done({ n: d.length, median: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), max: +d.at(-1).toFixed(1), script: +js.toFixed(1) });
    };
    setTimeout(() => requestAnimationFrame(step), 500);
  }),
  styles() {
    const out = {};
    [document.documentElement, document.body, ...document.querySelectorAll('#viewport, #viewport *, #dock, #dock *, #zoom, #modal, #itembar')].forEach((e, i) => {
      const c = getComputedStyle(e), o = {}; for (const p of c) o[p] = c.getPropertyValue(p); out[`${i} ${e.tagName}#${e.id}.${e.className?.baseVal ?? e.className}`] = o;
    });
    return out;
  },
};
function el(o) { // a complete element, as Excalidraw writes it
  return { angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 11, version: 3, versionNonce: 5, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false,
    ...(o.type === 'arrow' || o.type === 'line' ? { points: [[0, 0], [o.width, o.height]], lastCommittedPoint: null, startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: o.type === 'arrow' ? 'arrow' : null } : {}),
    ...(o.type === 'text' ? { fontSize: 20, fontFamily: 5, textAlign: 'left', verticalAlign: 'top', containerId: null, originalText: o.text, autoResize: true, lineHeight: 1.25 } : {}), ...o };
}

// the board's side of the bargain
const bar = $('#dock');
bar.addEventListener('mousedown', (e) => e.preventDefault()); // never takes the keyboard
bar.addEventListener('click', (e) => { const t = e.target.closest('button')?.dataset.tool; if (t === 'done') T.seen.push('done'); else if (t) T.st?.setTool(t); });
host.addEventListener('wheel', (e) => { // no capture: the drawing lets it through
  e.preventDefault(); T.seen.push('wheel');
  if (e.ctrlKey) { const s = Math.min(4, Math.max(.15, T.V.s * Math.exp(-e.deltaY * .01))), f = s / T.V.s; T.setView({ x: e.clientX - (e.clientX - T.V.x) * f, y: e.clientY - (e.clientY - T.V.y) * f, s }); } else T.setView({ x: T.V.x - e.deltaX, y: T.V.y - e.deltaY });
}, { passive: false });
host.addEventListener('pointerdown', (e) => { // only presses the drawing did not want arrive here
  T.seen.push('press'); let x = e.clientX, y = e.clientY;
  const move = (ev) => { T.setView({ x: T.V.x + ev.clientX - x, y: T.V.y + ev.clientY - y }); x = ev.clientX; y = ev.clientY; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
addEventListener('keydown', (e) => { T.seen.push('key ' + e.key); if (e.key === 'Escape' && T.st && !T.st.escape()) T.seen.push('done'); });
for (const t of ['keyup', 'paste', 'copy', 'cut', 'drop', 'dblclick', 'contextmenu']) addEventListener(t, (e) => { T.seen.push(t); });
T.blocked = []; addEventListener('securitypolicyviolation', (e) => T.blocked.push(`${e.violatedDirective} ${e.blockedURI}`));
T.board(); await document.fonts.ready; window.ready = true;
