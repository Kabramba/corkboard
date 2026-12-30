import '@fontsource-variable/inter';
import '@fontsource/lora/400.css';
import '@fontsource/lora/400-italic.css';
import '@fontsource/lora/700.css';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import 'highlight.js/styles/github.css';
import './style.css';
import './chips.css';
import 'katex/dist/katex.min.css';
import { marked } from 'marked';
import markedKatex from 'marked-katex-extension';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/common';
import { get, set } from 'idb-keyval';
import { clamp, rectQuad, polyArea, overlap, yarnGeo, zoomStep } from './geo.mjs';
import { initDesk, settings, showState } from './desk.js';
import { normalize, hasContent, withoutYarn, withoutDead } from './model.mjs';
import { initLooks } from './looks-ui.js';
import { initDrawing } from './drawing.js';
import { LOGOS } from './logos.mjs';
import { initChips } from './chips.js';
import { initCards } from './cards.js';
import { initTimeline } from './timeline.js';
import { initBoardCard } from './boardcard.js';
import { initGoogle } from './google.js';
import { BACKS, tile } from './backs.js';
import { MORE } from './langs.mjs';
import { mode, setMode, onMode, freeze, isFrozen, esc } from './mode.js';
import { openMenu, closeMenu } from './menu.js';

const $ = (s) => document.querySelector(s);
const vp = $('#viewport'), world = $('#world'), itemsEl = $('#items'), yarnEl = $('#yarn');
const dock = $('#dock'), bar = $('#itembar'), modal = $('#modal'), fileIn = $('#file'), zoomBtn = $('#zoom');

const PINS = ['#d7352a', '#f2b01e', '#2f7de1', '#1f9d57', '#f4f1ea', '#2a2a2e'];
const TAPES = ['rgba(246,217,139,.82)', 'rgba(242,167,184,.8)', 'rgba(160,214,198,.8)', 'rgba(178,194,240,.8)', 'rgba(232,226,208,.85)'];
const YARNS = ['#d7352a', '#2f6fd1', '#1f9d57', '#f2b01e', '#f4f1ea', '#2a2a2e'];
const STICKY = ['#fdf08a', '#ffb3c7', '#a9e2f5', '#b9eeb0', '#ffc98a', '#d9c2ff'];
const CARD = ['#c9493b', '#7a1f3d', '#d1249b', '#3f3aa8', '#17b3a8', '#e0a526', '#2e8b57', '#1d1b1a'];
const STICKS_TO = ['pdf', 'code', 'scrap'];
const holds = (i) => STICKS_TO.includes(i.type) || !!hooks(i)?.sticksTo; // stickies cling to these
const isSticky = (i) => i.type === 'sticky' || i.type === 'mini';
const hasPin = (i) => i.f.some((f) => f.k === 'pin');
const FONTS = { sans: 'Sans', hand: 'Hand', serif: 'Serif', plain: 'Plain', mono: 'Mono' };
const TEXT = ['sticky', 'mini', 'card', 'scrap', 'code'];
const DEF = {
  sticky: { w: 220, font: 'hand', fs: 20, c: STICKY[0] },
  mini: { w: 112, font: 'hand', fs: 14, c: STICKY[1] },
  card: { w: 360, font: 'serif', fs: 19, c: CARD[0] },
  scrap: { w: 340, font: 'sans', fs: 15 },
  code: { w: 500, font: 'mono', fs: 12.5 },
  photo: { w: 300 },
  pdf: { w: 380 },
};

/* Newer kinds of paper live in their own files and register here. Everything is optional:
     format        highest version of the paper this app understands
     body(it)      HTML for the face of the paper          bar(it)       HTML for its own buttons
     act(it, b)    one of those buttons was pressed         open(it, e)   double-click
     height(it)    height when it is stored, not measured   drawn(el, it) after it has been put on the board
     sticksTo      stickies cling to it                     cls(it)       extra class names
     belongs(it)   true: travels with the paper it covers most, and that paper cannot be turned beneath it
     resize(e, it, el)  its own way of resizing             left(it)      it is no longer selected
     least(it)     how narrow it may be made
     mend(it)      repair one read from a file              copied(it)    tidy up a fresh copy                     tilt          how crooked a new one lands, in degrees
     def           what a new one starts with                fixed         it cannot be removed or copied
     menu(it, e, target)  entries for the right-click menu        tap(it, node) a click that was not a drag
     press(e, it, el, target)  true: it has used this press        tied(it, y, end)  a new yarn has been tied to it, at y[end]  */
const TYPES = {};
const newer = (it) => !DEF[it.type] && !((it.format ?? 1) <= TYPES[it.type]?.format); // from a newer Corkboard
const broken = new Set(); // papers that could not be drawn: kept as they are, and nothing is asked of them
const strange = (it) => broken.has(it.id) || newer(it);
const hooks = (it) => (strange(it) ? undefined : TYPES[it.type]); // a newer paper is left alone, whatever it calls itself

let S = { items: [], yarns: [] };
let V = { x: 0, y: 0, s: 1 };
let assets = {}, assetsDirty = false;
let sel = null, selYarn = null, editing = null, endEdit = null, tool = null, tempYarn = null, zTop = 1;
const hist = [];
const els = new Map();
const uid = () => Math.random().toString(36).slice(2, 10);
const byId = (id) => S.items.find((i) => i.id === id);
const toWorld = (cx, cy) => [(cx - V.x) / V.s, (cy - V.y) / V.s];

/* ---------- persistence + undo ---------- */
const vault = window.vault;
let vaultUrl = '', vaultDir = '', saveT, loaded = false; // nothing is written before the board has been read
const assetSrc = (id) => assets[id] || (vaultUrl ? `${vaultUrl}/assets/${id}.jpg` : '');
function save() {
  clearTimeout(saveT);
  if (!loaded) return;
  if (vault) vault.save(vaultDir, JSON.stringify({ S, V }));
  else { set('board', { S, V }); if (assetsDirty) { set('assets', assets); assetsDirty = false; } }
}
function flush() { endEdit?.(); save(); }
/** Resolves to true only once this exact board is on disk. */
async function saveNow() {
  endEdit?.();
  clearTimeout(saveT);
  if (!vault) { save(); return true; }
  const r = await vault.saveNow(vaultDir, JSON.stringify({ S, V })).catch(() => null);
  return !!r?.ok;
}
const leavers = []; // features with work of their own to put away before the board is left
const coming = new Set(); // files on their way to the board
function arriving(p) { coming.add(p); const off = () => coming.delete(p); p.then(off, off); return p; }
async function leaveBoard(say) {
  endEdit?.(); // first: a frozen page would swallow what is still being typed
  freeze(true);
  for (let i = 0; coming.size && modal.hidden && i < 40; i++) await new Promise((r) => setTimeout(r, 50)); // what was just dropped or pasted still has to land
  let how = 'saved';
  for (const fn of leavers) { const h = await fn(() => say('draft')).catch(() => 'failed'); if (h !== 'saved') how = h; }
  const ok = await saveNow();
  say(ok ? how : 'failed');
}
addEventListener('beforeunload', () => {
  endEdit?.();
  if (vault && loaded) vault.saveSync(vaultDir, JSON.stringify({ S, V }));
});
function toast(msg) {
  $('#toast')?.remove();
  const t = document.createElement('div'); t.id = 'toast'; t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 7000);
}
const committers = []; // told before what is on the board becomes a step of undo
let held = 0; // several changes that are one step of undo
function batch(fn) { held++; try { return fn(); } finally { if (!--held) { commit(); drawYarn(); } } }
function quietly(fn) { held++; try { return fn(); } finally { held--; } } // whoever calls this commits later on
function commit() {
  if (held) return;
  S.yarns = withoutDead(S);
  for (const fn of committers) fn();
  const j = JSON.stringify(S);
  if (j !== hist.at(-1)) { hist.push(j); undone.length = 0; if (hist.length > 40) hist.shift(); }
  clearTimeout(saveT); saveT = setTimeout(save, 300);
}
const undone = []; // for redo: a whole drawing session is one step, and one stray Ctrl+Z must not cost it
function travel() { S = JSON.parse(hist.at(-1)); sel = selYarn = null; renderAll(); save(); }
function undo() { if (hist.length > 1) { undone.push(hist.pop()); travel(); } }
function redo() { if (undone.length) { hist.push(undone.pop()); travel(); } }
/** Changes papers in a way that is not something the owner did (a picture made again): also in every undo step, never as one. */
function amend(fits, patch) {
  for (const it of S.items) if (fits(it)) patch(it);
  for (const list of [hist, undone]) list.forEach((j, n) => {
    const was = JSON.parse(j), hit = was.items.filter(fits);
    if (hit.length) { hit.forEach(patch); list[n] = JSON.stringify(was); }
  });
  saveSoon();
}
/** Forgets what could be undone: the board as it is now is where undo starts. */
function rebase() { undone.length = 0; hist.splice(0, hist.length, JSON.stringify(S)); saveSoon(); }
const resets = []; // told when undo has replaced everything on the board

/* ---------- view ---------- */
let TILE = 512; // how wide one tile of the background is at 100%
const MIN = 0.15, MAX = 4; // how far zooming by hand may go
// While it moves, the board is one flat layer the graphics card can slide about; at rest it is redrawn sharp.
let restT = 0;
function moving() {
  if (restT) clearTimeout(restT); else world.style.willChange = 'transform';
  restT = setTimeout(() => { restT = 0; world.style.willChange = ''; for (const fn of resters) fn(); }, 160);
}
const resters = []; // told when the view has come to rest
const viewers = []; // told in the same call, so an open drawing never trails the board
/** The only way to move the view. */
function setView(v, { free = false } = {}) {
  V = { x: v.x, y: v.y, s: free ? v.s : clamp(v.s, MIN, MAX) };
  moving(); applyView();
}
function applyView() {
  world.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.s})`;
  vp.style.backgroundPosition = `${V.x}px ${V.y}px`;
  vp.style.backgroundSize = `${TILE * V.s}px`;
  zoomBtn.textContent = Math.round(V.s * 100) + '%';
  for (const fn of viewers) fn(V);
  positionBar();
}
function zoomAt(cx, cy, f) {
  const s = clamp(V.s * f, MIN, MAX); f = s / V.s;
  setView({ x: cx - (cx - V.x) * f, y: cy - (cy - V.y) * f, s });
}
// A mouse wheel arrives in big notches, so the view glides to where the wheel points instead of
// jumping there. Touchpads already send many small steps and are applied as they come.
const glide = { z: 0, x: 0, y: 0, cx: 0, cy: 0, raf: 0, t: 0 };
const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 400); };
function glideTick(now) {
  const k = 1 - Math.exp(-Math.min(now - glide.t, 50) / 65); glide.t = now; // time-based: same feel at any frame rate
  const done = Math.abs(glide.z) < 0.002 && Math.abs(glide.x) + Math.abs(glide.y) < 0.5;
  const z = done ? glide.z : glide.z * k, x = done ? glide.x : glide.x * k, y = done ? glide.y : glide.y * k;
  glide.z -= z; glide.x -= x; glide.y -= y;
  V.x += x; V.y += y;
  zoomAt(glide.cx, glide.cy, Math.exp(z));
  glide.raf = done ? 0 : requestAnimationFrame(glideTick);
  if (done) saveSoon();
}
function onWheel(e) {
  e.preventDefault();
  if (mode() === 'showing' || isFrozen()) return;
  const zoom = e.ctrlKey || e.metaKey || settings.wheelZoom, side = e.shiftKey && !e.deltaX;
  const px = e.deltaMode ? 40 : 1, dx = (side ? e.deltaY : e.deltaX) * px, dy = (side ? 0 : e.deltaY) * px;
  if (e.deltaMode || Math.abs(e.deltaY) >= 50 || Math.abs(e.deltaX) >= 50) {
    if (zoom) {
      glide.cx = e.clientX; glide.cy = e.clientY;
      glide.z = clamp(glide.z + zoomStep(e.deltaY, !!e.deltaMode), Math.log(MIN / V.s), Math.log(MAX / V.s));
    } else { glide.x -= dx; glide.y -= dy; }
    if (!glide.raf) { glide.t = performance.now(); glide.raf = requestAnimationFrame(glideTick); }
  } else if (zoom) zoomAt(e.clientX, e.clientY, Math.exp(zoomStep(e.deltaY)));
  else setView({ x: V.x - dx, y: V.y - dy, s: V.s });
  saveSoon();
}
vp.addEventListener('wheel', onWheel, { passive: false });
zoomBtn.onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 1 / V.s);

function setBack(url, { size, colour }) { TILE = size; vp.style.backgroundImage = `url(${url})`; vp.style.backgroundColor = colour; applyView(); }
if (!vault) tile('cork').then((url) => setBack(url, BACKS.cork)); // otherwise the board card says what it is

/* ---------- markdown ---------- */
for (const [name, lang] of MORE) hljs.registerLanguage(name, lang);
marked.use({ gfm: true, breaks: true });
marked.use(markedKatex({ throwOnError: false, nonStandard: true, output: 'html', strict: 'ignore' }));
function md(t) {
  let h = marked.parse(t.replace(/==([^=\n]+)==/g, '<mark>$1</mark>').replace(/\[\[([^\]\n]+)\]\]/g, '<a class="wikilink">$1</a>'));
  h = h.replace(/<blockquote>\s*<p>\[!(\w+)\][+-]?[ \t]*([^\n<]*)/g, (m, k, title) =>
    `<blockquote class="callout callout-${k.toLowerCase()}"><p><span class="callout-title">${title || k}</span>`);
  h = h.replace(/<li>(\s*(?:<p>)?<input )/g, '<li class="task">$1');
  return DOMPurify.sanitize(h, { FORBID_TAGS: ['style'] });
}
// The app's own page is a file, so an address without a beginning (//server/picture.png) would be looked for on another computer, and Windows
// would introduce itself there with the owner's name and password. Pictures in notes come from the web or are part of the note.
DOMPurify.addHook('uponSanitizeAttribute', (el, a) => {
  if (a.attrName === 'style') { if (/url|image|src|\\|@/i.test(a.attrValue)) a.keepAttr = false; return; } // the formulas need styles, and none of these
  if (/^(src|poster|background|(xlink:)?href)$/.test(a.attrName) && el.nodeName !== 'A' && !/^(https?:|data:|#)/i.test(a.attrValue.trim())) a.keepAttr = false;
  if (a.attrName === 'srcset') a.keepAttr = false;
});
/** A colour from a board's file, or nothing: it could also be the address of a picture. */
const colour = (c) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '');
function codeHtml(it) {
  const t = it.text;
  if (it.lang && hljs.getLanguage(it.lang)) return hljs.highlight(t, { language: it.lang }).value;
  return t.length < 20000 ? hljs.highlightAuto(t).value : esc(t);
}

/* ---------- paper edges ---------- */
function rnd(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function clip(it) {
  const A = { scrap: [5, 5, 6, 5], pdf: [0, 0, 0, 7], code: [3.5, 0, 3.5, 0], sticky: 'w', mini: 'w' }[it.type];
  if (!A) return '';
  const r = rnd(it.seed), N = A === 'w' ? 16 : 30, pts = [];
  const off = (side, i) => (A === 'w'
    ? (side === 1 || side === 2 ? 1.6 + 1.6 * Math.sin((i / N) * 9 + it.seed) : 0)
    : r() * A[side]).toFixed(1);
  for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) {
    const p = ((i / N) * 100).toFixed(1), q = (100 - (i / N) * 100).toFixed(1), o = off(s, i);
    pts.push([`${p}% ${o}px`, `calc(100% - ${o}px) ${p}%`, `${q}% calc(100% - ${o}px)`, `${o}px ${q}%`][s]);
  }
  return `polygon(${pts.join(',')})`;
}

/* ---------- rendering ---------- */
function place(el, it, sway = 0) {
  el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; el.style.width = it.w + 'px';
  el.style.zIndex = it.z; el.style.transform = `rotate(${it.rot + sway}deg)`;
}
/** Draws one paper. One that cannot be drawn never keeps the rest of the board from opening. */
function renderItem(it) {
  broken.delete(it.id);
  try { return drawItem(it); } catch (e) { console.error('a paper can’t be shown:', e); broken.add(it.id); return drawDamaged(it); }
}
function sheet(it) {
  let el = els.get(it.id);
  if (!el) { el = document.createElement('div'); el.dataset.id = it.id; itemsEl.append(el); els.set(it.id, el); }
  return el;
}
/** Stands in for a paper that cannot be drawn. Takes nothing from it but its place, which normalize has seen to. */
function drawDamaged(it) {
  const el = sheet(it); el.className = 'item strange' + (sel === it.id ? ' selected' : ''); place(el, it); el.pins = null;
  el.innerHTML = '<div class="paper"><div class="content md f-sans"><p class="newer">This paper is damaged and can’t be shown</p></div></div>';
  return el;
}
function drawItem(it) {
  const el = sheet(it);
  const odd = strange(it), T = hooks(it);
  el.className = `item ${odd ? 'strange' : it.type}${T?.cls ? ' ' + T.cls(it) : ''}` + (sel === it.id ? ' selected' : '');
  place(el, it);
  el.style.setProperty('--w', it.w + 'px'); el.style.setProperty('--fs', (it.fs || 15) + 'px');
  if (colour(it.c)) el.style.setProperty('--c', it.c);
  let inner;
  if (T) inner = T.body(it);
  else if (it.asset) inner = `<img draggable="false" src="${esc(assetSrc(it.asset))}" style="aspect-ratio:${1 / (+it.ar || 1)}">`;
  else if (odd) inner = '';
  else if (it.type === 'code') inner = it.text ? `<pre><code class="hljs">${codeHtml(it)}</code></pre>` : '<span class="empty">Double-click to paste code</span>';
  else inner = it.text.trim() ? md(it.text) : '<span class="empty">Double-click to write</span>';
  el.innerHTML = `<div class="paper" style="clip-path:${clip(it)}"><div class="content md f-${esc(it.font || 'sans')}">${inner}${odd ? '<p class="newer">Made by a newer Corkboard</p>' : ''}</div></div>`
    + it.f.map((f) => f.k === 'pin'
      ? `<div class="pin" data-f="${esc(f.id)}" style="left:${f.x * 100}%;top:${f.y * 100}%;--c:${PINS[f.c] || PINS[0]}"></div>`
      : `<div class="tape" data-f="${esc(f.id)}" style="left:${f.x * 100}%;top:${f.y * 100}%;--c:${TAPES[f.c] || TAPES[0]};--r:${+f.r || 0}deg;--l:${+f.l || 88}px"><i class="tend" data-end="-1"></i><i class="tend" data-end="1"></i></div>`).join('')
    + '<div class="handle resize" title="Resize"></div><div class="handle rotate" title="Rotate"></div>';
  if (it.type !== 'code') el.querySelectorAll('pre code').forEach((c) => hljs.highlightElement(c));
  T?.drawn?.(el, it); el.pins = null;
  return el;
}
function refresh(it) { renderItem(it); drawYarn(); positionBar(); }
function renderAll() {
  closeMenu();
  itemsEl.replaceChildren(); els.clear();
  S.items.forEach(renderItem);
  zTop = Math.max(1, ...S.items.map((i) => i.z || 1));
  drawYarn(); buildBar();
  for (const fn of resets) fn();
}

/* ---------- yarn ---------- */
function pinPos(ref) {
  const el = els.get(ref?.[0]); if (!el) return null;
  el.pins ||= new Map([...el.querySelectorAll('[data-f]')].reverse().map((p) => [p.dataset.f, p])); // forgotten whenever the paper is drawn again
  const p = el.pins.get(ref[1]); if (!p) return null;
  const r = p.getBoundingClientRect();
  return toWorld(r.left + r.width / 2, r.top + r.height / 2);
}
const yarnD = (a, b, sl) => yarnGeo(a, b, sl).d;
const threads = new Map(); // yarn → { g, was }: when one paper moves, only its own threads are drawn again
const pulled = document.createElementNS('http://www.w3.org/2000/svg', 'g'); // the thread that is being tied
function drawYarn() {
  const at = []; // all looking comes before all drawing, or the browser would have to lay out the board for every thread
  for (const y of S.yarns) { const a = pinPos(y.a), b = pinPos(y.b); if (a && b) at.push([y, yarnGeo(a, b, Number.isFinite(y.sl) ? y.sl : undefined)]); } // the others have nothing to be tied to right now, and are still part of the board
  const gone = new Set(threads.keys());
  at.forEach(([y, { d, mid }], i) => {
    const on = selYarn === y.id, c = colour(y.c) || YARNS[0], now = `${d} ${c} ${on && V.s}`; gone.delete(y);
    let t = threads.get(y); if (!t) threads.set(y, t = { g: document.createElementNS('http://www.w3.org/2000/svg', 'g') });
    if (yarnEl.children[i] !== t.g) yarnEl.insertBefore(t.g, yarnEl.children[i] || null);
    if (t.was === now) return;
    t.was = now; if (typeof y.id !== 'string') y.id = uid(); t.g.dataset.y = y.id; t.g.setAttribute('class', on ? 'sel' : ''); t.g.style.setProperty('--c', c);
    t.g.innerHTML = `<path class="yh" d="${d}"/><path class="ys" d="${d}"/><path class="yt" d="${d}"/>${on ? `<circle class="yk" cx="${mid[0]}" cy="${mid[1]}" r="${7 / V.s}" stroke-width="${2 / V.s}"/>` : ''}`;
  });
  for (const y of gone) { threads.get(y).g.remove(); threads.delete(y); }
  if (tempYarn?.[0]) { const d = yarnD(...tempYarn); pulled.style.setProperty('--c', YARNS[0]); pulled.innerHTML = `<path class="ys" d="${d}"/><path class="yt" d="${d}"/>`; yarnEl.append(pulled); } else pulled.remove();
}

/* ---------- selection + item bar ---------- */
function select(id) {
  const was = sel !== id && byId(sel);
  els.get(sel)?.classList.remove('selected');
  sel = id; selYarn = null;
  els.get(id)?.classList.add('selected');
  if (was) hooks(was)?.left?.(was);
  buildBar(); drawYarn();
  const now = byId(id); if (now) for (const fn of selectors) fn(now);
}
const selectors = []; // told which paper was chosen
function buildBar() {
  const it = byId(sel), y = S.yarns.find((y) => y.id === selYarn);
  if ((!it && !y) || editing || mode() !== 'board') { bar.hidden = true; return; }
  let h = '';
  const sw = (list, act) => list.map((c) => `<button class="swatch" data-act="${act}" data-v="${c}" style="--c:${c}" title="Colour"></button>`).join('');
  if (y) h += sw(YARNS, 'ycol');
  else {
    h += hooks(it)?.bar?.(it) || '';
    if (TEXT.includes(it.type)) {
      h += Object.entries(FONTS).map(([k, n]) => `<button data-act="font" data-v="${k}" class="f-${k}${it.font === k ? ' on' : ''}">${n}</button>`).join('');
      h += '<i class="sep"></i><button data-act="fs" data-v="0.88" title="Smaller text">A−</button><button data-act="fs" data-v="1.14" title="Bigger text">A+</button><i class="sep"></i>';
    }
    if (isSticky(it)) h += sw(STICKY, 'col') + '<i class="sep"></i>';
    if (it.type === 'card') h += sw(CARD, 'col') + '<i class="sep"></i>';
    h += '<button data-act="pin">+ Pin</button><button data-act="tape">+ Tape</button>' + (hooks(it)?.fixed ? '' : '<button data-act="dup">Copy</button>');
  }
  bar.innerHTML = h + (it && hooks(it)?.fixed ? '' : '<i class="sep"></i><button data-act="del">Remove</button>');
  bar.hidden = false; positionBar();
}
function positionBar() {
  if (bar.hidden) return;
  const el = sel ? els.get(sel) : yarnEl.querySelector('g.sel');
  if (!el) return;
  const r = el.getBoundingClientRect(), half = bar.offsetWidth / 2 + 8;
  bar.style.left = clamp(r.left + r.width / 2, half, innerWidth - half) + 'px';
  bar.style.top = clamp(r.top - 54, 8, innerHeight - 140) + 'px';
}
function takeOff(id) { els.get(id)?.remove(); els.delete(id); S.items = S.items.filter((i) => i.id !== id); S.yarns = withoutYarn(S.yarns, id); }
function removeSel() {
  if (selYarn) S.yarns = S.yarns.filter((y) => y.id !== selYarn);
  else if (sel && !hooks(byId(sel))?.fixed) takeOff(sel);
  else return sel && toast('Every board has its card, so this one stays.');
  sel = selYarn = null; commit(); buildBar(); drawYarn();
}
function duplicate() {
  const it = byId(sel); if (!it || hooks(it)?.fixed) return;
  const c = JSON.parse(JSON.stringify(it));
  Object.assign(c, { id: uid(), x: it.x + 28, y: it.y + 28, z: ++zTop, seed: (Math.random() * 1e9) | 0, rot: !DEF[it.type] ? it.rot : +(Math.random() * 6 - 3).toFixed(1) });
  c.f.forEach((f) => (f.id = uid())); hooks(c)?.copied?.(c);
  S.items.push(c); renderItem(c).classList.add('landing'); select(c.id); commit();
}
bar.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const { act, v } = b.dataset, it = byId(sel);
  if (act === 'del') return removeSel();
  if (act === 'dup') return duplicate();
  if (it && hooks(it)?.act?.(it, b)) return;
  if (act === 'ycol') { S.yarns.find((y) => y.id === selYarn).c = v; drawYarn(); return commit(); }
  if (act === 'font') it.font = v;
  if (act === 'fs') it.fs = clamp(+(it.fs * v).toFixed(1), 7, 90);
  if (act === 'col') it.c = v;
  const h = els.get(it.id).offsetHeight;
  if (act === 'pin') it.f.push({ id: uid(), k: 'pin', x: 0.15 + Math.random() * 0.7, y: Math.min(0.3, 14 / h), c: (Math.random() * PINS.length) | 0 });
  if (act === 'tape') it.f.push({ id: uid(), k: 'tape', x: 0.5, y: 2 / h, c: (Math.random() * TAPES.length) | 0, r: +(Math.random() * 12 - 6).toFixed(1) });
  refresh(it); if (act === 'tape') tapeSettle(it);
  buildBar(); commit();
});

/* ---------- adding things ---------- */
function addItem(type, props = {}, pos) {
  const c = pos || toWorld(innerWidth / 2 + (Math.random() - 0.5) * 160, innerHeight / 2 + (Math.random() - 0.5) * 120 - 120);
  const tilt = TYPES[type]?.tilt ?? (type === 'code' || type === 'pdf' ? 2 : 6);
  const it = {
    id: uid(), type, text: '', rot: +(Math.random() * tilt - tilt / 2).toFixed(1), seed: (Math.random() * 1e9) | 0, z: ++zTop,
    ...DEF[type], ...TYPES[type]?.def, ...props, f: props.f || (type === 'sticky' || type === 'mini') ? props.f || [] : [{ id: uid(), k: 'pin', x: 0.5, y: 0.05, c: (Math.random() * PINS.length) | 0 }],
  };
  it.x = c[0] - it.w / 2; it.y = c[1] - 30;
  S.items.push(it);
  const el = renderItem(it);
  if (it.f[0] && !props.f) it.f[0].y = Math.min(0.25, 14 / el.offsetHeight);
  renderItem(it); el.classList.add('landing');
  select(it.id); commit();
  return it;
}
function loadImage(src) {
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
}
/** Like putAsset, but resolves once the picture is on disk (or null if it could not be written). */
async function putAssetNow(canvas) {
  const id = uid(), data = canvas.toDataURL('image/jpeg', 0.82);
  if (!vault) { assets[id] = data; assetsDirty = true; } else if ((await vault.asset(vaultDir, id, data)) !== true) return null;
  return { asset: id, ar: canvas.height / canvas.width };
}
function putAsset(canvas) {
  const id = uid(); assets[id] = canvas.toDataURL('image/jpeg', 0.88); assetsDirty = true;
  // Once the picture is safely on disk the in-memory copy can go; later renders read the file.
  vault?.asset(vaultDir, id, assets[id]).then((ok) => { if (ok === true) delete assets[id]; });
  return { asset: id, ar: canvas.height / canvas.width };
}
async function addPhoto(file, pos, from) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImage(url), k = Math.min(1, 1800 / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    addItem('photo', { ...putAsset(c), w: im.width >= im.height ? 320 : 250, ...from }, pos);
  } finally { URL.revokeObjectURL(url); }
}
const handleFiles = (files, pos) => arriving(landFiles(files, pos));
async function landFiles(files, pos) {
  let i = 0;
  for (const f of files) {
    const p = pos && [pos[0] + i * 36, pos[1] + i * 36]; i++;
    const link = await chips?.link(f), from = link ? { from: link.to } : {}; // from: where a chiplet of it would lead
    if (link?.dir) { chips.add(link, p); continue; }
    if (await cards?.takeFile(f, p)) continue;
    if (await drawing?.takeFile(f, p, from)) continue; // a drawing made in Excalidraw, even when it is saved as a picture
    if (f.type.startsWith('image/')) await addPhoto(f, p, from);
    else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) await pdfPicker(f, p, link);
    else if (link && !/\.(md|markdown|txt)$/i.test(f.name)) chips.add(link, p);
    else {
      const t = (await f.text()).replace(/\s+$/, '');
      if (t.includes('\0')) { toast(`Corkboard can’t show what is in ${f.name}, and has nothing to find it by. Save it to a folder first and drop it from there.`); continue; }
      const ext = (f.name.match(/\.(\w+)$/) || [])[1]?.toLowerCase();
      if (!ext || ['md', 'markdown', 'txt'].includes(ext)) addItem('scrap', { text: t, font: ext === 'txt' ? 'plain' : 'sans', ...from }, p);
      else addItem('code', { text: t, lang: ext }, p);
    }
  }
}

/* ---------- PDF: tear pages out ---------- */
async function pdfPicker(file, pos, link) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() }), doc = await task.promise;
  const picked = new Set();
  modal.innerHTML = `<div class="sheet"><header>Tear pages out of ${esc(file.name)}<small>${doc.numPages} pages · click the ones you want on the board</small></header>
    <div class="pages"></div><footer>${link ? '<button data-chip>Just a chiplet</button>' : ''}<button data-x>Cancel</button><button class="go" disabled>Tear out</button></footer></div>`;
  modal.hidden = false;
  const grid = modal.querySelector('.pages'), go = modal.querySelector('.go');
  const draw = async (n, width) => {
    const page = await doc.getPage(n), vw = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: width / vw.width });
    const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport, canvas }).promise;
    return canvas;
  };
  grid.onclick = (e) => {
    const pg = e.target.closest('.pg'); if (!pg) return;
    const n = +pg.dataset.n; picked.has(n) ? picked.delete(n) : picked.add(n);
    pg.classList.toggle('on'); go.disabled = !picked.size;
    go.textContent = picked.size ? `Tear out ${picked.size} page${picked.size > 1 ? 's' : ''}` : 'Tear out';
  };
  const close = () => { modal.hidden = true; modal.innerHTML = ''; task.destroy(); }; // also shuts the PDF worker down
  modal.querySelector('[data-x]').onclick = close;
  if (link) modal.querySelector('[data-chip]').onclick = () => { close(); chips.add(link, pos); };
  go.onclick = async () => {
    go.disabled = true; go.textContent = 'Tearing…';
    let i = 0;
    for (const n of [...picked].sort((a, b) => a - b)) {
      const base = pos || toWorld(innerWidth / 2, innerHeight / 2 - 200);
      addItem('pdf', { ...putAsset(await draw(n, 1100)), ...(link ? { from: link.to } : {}) }, [base[0] + i * 60, base[1] + i * 30]); i++;
    }
    close();
  };
  for (let n = 1; n <= doc.numPages && !modal.hidden; n++) {
    const pg = document.createElement('div'); pg.className = 'pg'; pg.dataset.n = n;
    grid.append(pg);
    const c = await draw(n, 300);
    pg.style.aspectRatio = c.width / c.height; pg.append(c);
    pg.insertAdjacentHTML('beforeend', `<span>${n}</span>`);
  }
}

/* ---------- dock ---------- */
const BAR = [
  ['sticky', 'Sticky'], ['mini', 'Mini'], ['card', 'Title card'], ['scrap', 'Paper'], 0,
  ['photo', 'Photo'], ['pdf', 'PDF pages'], ['file', 'From file'], 0, ['yarn', 'Yarn'],
];
const barPicks = {}; // buttons on the board's own bar that belong to a feature
// What a right-click on a button offers: () => entries. A click gives the plain one, a right-click has its special kinds, the plain one first.
const barMenus = { scrap: () => [{ label: 'Paper', icon: LOGOS.paper, act: () => edit(addItem('scrap')) }, { label: 'Code reel', icon: LOGOS.code, act: () => edit(addItem('code')) }] };
let barPick = null;
/** The bottom bar shows whichever list of buttons it is given; null brings the board's own back. */
function setBar(list, onPick) {
  barPick = list ? onPick : null;
  dock.innerHTML = (list || BAR).map((b) => (b
    ? `<button data-add="${b[0]}"${b[3] ? ` class="${b[3]}"` : ''}${list ? '' : barMenus[b[0]] ? ` data-more title="${b[1]}. Right-click for more"` : ` title="${b[1]}"`}>${b[2] || LOGOS[b[0]] || `<i class="sw sw-${b[0]}"></i>`}${b[1]}</button>` : '<i class="sep"></i>')).join('');
}
setBar(null);
dock.addEventListener('pointerover', (e) => { if (e.target.closest('[data-add=diagram]')) drawing?.warm(); });
// A click on the bar must not take the typing cursor out of an open drawing.
dock.addEventListener('mousedown', (e) => { if (mode() === 'drawing') e.preventDefault(); });
function setTool(t) {
  tool = t; document.body.classList.toggle('yarning', t === 'yarn');
  dock.querySelector('[data-add=yarn]')?.classList.toggle('on', t === 'yarn');
  if (t) select(null);
}
dock.addEventListener('click', (e) => {
  const k = e.target.closest('button')?.dataset.add; if (!k) return;
  if (barPick) return barPick(k);
  if (k === 'yarn') return setTool(tool ? null : 'yarn');
  setTool(null);
  if (barPicks[k]) return barPicks[k]();
  if (k === 'photo' || k === 'pdf' || k === 'file') {
    fileIn.accept = { photo: 'image/*', pdf: '.pdf,application/pdf', file: '' }[k]; fileIn.value = ''; fileIn.click();
  } else edit(addItem(k));
});
dock.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const b = e.target.closest('button'), more = !barPick && barMenus[b?.dataset.add]; if (!more || isFrozen()) return;
  setTool(null);
  if (e.button === 2) b.blur(); // the keys go to the board afterwards, not to this button
  const r = b.getBoundingClientRect(); openMenu(r.left + r.width / 2, r.top - 12, more(), { up: true });
});
fileIn.onchange = () => handleFiles([...fileIn.files]);

/* ---------- editing ---------- */
function edit(it) {
  if (!TEXT.includes(it.type)) return;
  const el = els.get(it.id), c = el.querySelector('.content'), ta = document.createElement('textarea');
  ta.value = it.text; ta.spellcheck = false;
  ta.placeholder = it.type === 'code' ? 'Paste code…' : 'Write… (Markdown works)';
  c.replaceChildren(ta); editing = it.id; bar.hidden = true;
  const fit = () => { ta.style.height = '0'; ta.style.height = Math.max(ta.scrollHeight, 28) + 'px'; drawYarn(); };
  fit(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  let typeT = 0; // what is being typed is on disk within a moment, without a step of undo for every pause
  const keep = () => { typeT = 0; if (editing === it.id && it.text !== ta.value) { it.text = ta.value; save(); } };
  ta.oninput = () => { fit(); typeT ||= setTimeout(keep, 1200); };
  ta.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') ta.blur();
    if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); }
  };
  // Called when the text loses the cursor, and directly when something is about to save: a window in the background sends no blur.
  ta.onblur = endEdit = () => {
    if (editing !== it.id) return;
    clearTimeout(typeT); endEdit = ta.onblur = editing = null; it.text = ta.value; refresh(it); buildBar(); commit();
  };
}
/** While a paper is written on, `node` holds its fields. `read` gets the paper once they lose the cursor, on Enter and on Escape. */
function fill(it, node, html, read) {
  endEdit?.();
  node.innerHTML = html; node.classList.add('filling'); editing = it.id; bar.hidden = true;
  const id = it.id, done = endEdit = (left) => { // left: with Escape
    if (editing !== id || endEdit !== done) return;
    endEdit = editing = null;
    const now = byId(id); // undo may have replaced it, or taken it away
    if (now) { read(now, node, left === true); if (byId(id)) refresh(now); }
    buildBar(); commit(); drawYarn();
  };
  node.onfocusout = () => setTimeout(() => { if (!node.contains(document.activeElement)) done(); });
  node.onkeydown = (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Escape') done(true);
    else if (e.key === 'Enter' && !(e.target.matches('textarea') && !e.ctrlKey)) { e.preventDefault(); done(); }
  };
  const first = node.querySelector('[autofocus]') || node.querySelector('input,textarea'); first.focus(); first.select?.();
  drawYarn();
}
/** One line of writing on a paper, in place. */
const fillLine = (it, node, { value = '', max = 200, hint = '' }, done) => fill(it, node,
  `<input class="line" maxlength="${max}" value="${esc(value)}" placeholder="${esc(hint)}" spellcheck="false">`, (now, n, left) => done(now, node.firstElementChild.value.trim(), left));
vp.addEventListener('dblclick', (e) => {
  const el = e.target.closest('.item');
  if (mode() !== 'board' || !el || e.target.closest('.pin,.tape,.handle,textarea,.filling')) return;
  const it = byId(el.dataset.id);
  if (hooks(it)?.open) hooks(it).open(it, e); else edit(it);
});
vp.addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a) return;
  e.preventDefault();
  if (/^https?:/.test(a.getAttribute('href') || '')) window.open(a.href, '_blank', 'noopener');
});

/* ---------- pointer interactions ---------- */
function drag(e, onMove, onEnd) {
  const up = (ev) => {
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    onEnd?.(ev);
  };
  addEventListener('pointermove', onMove); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
/** Height of a paper on the board: stored for sheets that keep it, measured for the rest. */
const itemH = (it) => hooks(it)?.height?.(it) ?? els.get(it.id).offsetHeight;
function center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

/* Pinless stickies cling to the page, PDF or code reel directly beneath them. */
function contains(it, px, py) {
  const hw = it.w / 2, hh = itemH(it) / 2, a = (-it.rot * Math.PI) / 180;
  const dx = px - it.x - hw, dy = py - it.y - hh;
  return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= hw && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= hh;
}
function quad(it) { // the paper's four corners on the board
  const hw = it.w / 2, hh = itemH(it) / 2;
  return rectQuad(it.x + hw, it.y + hh, hw, hh, it.rot);
}
/* Tape joins its paper to whatever paper it reaches onto. */
function tapeLinks() {
  const links = [];
  for (const a of S.items) {
    const tapes = a.f.filter((f) => f.k === 'tape');
    if (!tapes.length || belongs(a)) continue; // drafting tape is for looks: such a sheet belongs to what it covers
    const W = a.w, H = itemH(a), cx = a.x + W / 2, cy = a.y + H / 2;
    const ar = (a.rot * Math.PI) / 180, co = Math.cos(ar), si = Math.sin(ar), qa = quad(a);
    for (const f of tapes) {
      const r = ((f.r || 0) * Math.PI) / 180, l = f.l || 88, ux = Math.cos(r), uy = Math.sin(r), hit = new Set();
      for (const t of [-0.46, -0.23, 0, 0.23, 0.46]) for (const n of [-8, 8]) {
        const lx = (f.x - 0.5) * W + t * l * ux - n * uy, ly = (f.y - 0.5) * H + t * l * uy + n * ux;
        const px = cx + lx * co - ly * si, py = cy + lx * si + ly * co;
        if (contains(a, px, py)) continue; // this bit of tape is on its own paper
        let below = null, beside = null;
        for (const b of S.items) {
          if (b === a || !contains(b, px, py)) continue;
          if (b.z < a.z) { if (!below || b.z > below.z) below = b; }
          else if (!overlap(qa, quad(b)) && (!beside || b.z > beside.z)) beside = b;
        }
        if (beside || below) hit.add(beside || below);
      }
      for (const b of hit) links.push([a, b]);
    }
  }
  return links;
}
const belongs = (it) => !!hooks(it)?.belongs?.(it);
/* A see-through sheet belongs to the paper that shows most beneath it, tried at a grid of points. */
function sheetHome(b) {
  const N = 14, h = itemH(b), votes = new Map(), under = S.items.filter((p) => p.z < b.z && !belongs(p)).sort((p, q) => q.z - p.z);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const p = under.find((p) => contains(p, b.x + ((i + 0.5) / N) * b.w, b.y + ((j + 0.5) / N) * h));
    if (p) votes.set(p, (votes.get(p) || 0) + 1);
  }
  const [home, n] = [...votes].sort((p, q) => q[1] - p[1])[0] || [];
  return n >= N * N * 0.04 ? home : null; // barely touching a corner does not count
}
/* A pinless, untaped sticky clings to the page it overlaps most (at least a fifth of the sticky). */
function stickyHome(s) {
  const qs = quad(s), need = polyArea(qs) * 0.2, px = s.x + s.w / 2, py = s.y + itemH(s) / 2;
  let best = null, bestA = 0;
  for (const p of S.items) {
    if (!holds(p) || p.z > s.z) continue;
    const a = overlap(qs, quad(p));
    if (a < need || a < bestA || (a === bestA && best && best.z > p.z)) continue;
    const blocked = S.items.some((o) => o.z > p.z && o.z < s.z && !holds(o)
      && !(isSticky(o) && !hasPin(o)) && contains(o, px, py));
    if (!blocked) { best = p; bestA = a; }
  }
  return best;
}
function stickyHomes(links) {
  const taped = new Set(links.flat()), homes = new Map();
  for (const s of S.items) if (isSticky(s) && !hasPin(s) && !taped.has(s)) { const h = stickyHome(s); if (h) homes.set(s, h); }
  for (const b of S.items) if (belongs(b)) { const h = sheetHome(b); if (h) homes.set(b, h); }
  return homes;
}
function group(it) { // everything that travels with this paper
  const links = tapeLinks(), homes = stickyHomes(links), set = new Set([it]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [a, b] of links) if (set.has(a) !== set.has(b)) { set.add(a); set.add(b); grew = true; }
    for (const [s, h] of homes) if (set.has(h) && !set.has(s)) { set.add(s); grew = true; }
  }
  set.delete(it);
  return [...set];
}
function raise(items) { // bring to the front, keeping their order among themselves
  for (const i of [...items].sort((a, b) => a.z - b.z)) { i.z = ++zTop; els.get(i.id).style.zIndex = i.z; }
}
function tapeSettle(it) { // tape reaching onto a neighbouring paper has to lie on top of it
  const links = tapeLinks();
  if (!links.some(([a, b]) => a === it && b.z > it.z)) return;
  raise([it, ...[...stickyHomes(links)].filter(([, h]) => h === it).map(([s]) => s)]);
}
function carryStart(it, el) {
  const cx = it.x + it.w / 2, cy = it.y + el.offsetHeight / 2, mates = group(it);
  const list = mates.map((s) => {
    const sEl = els.get(s.id), hh = sEl.offsetHeight / 2;
    return { s, el: sEl, hh, ox: s.x + s.w / 2 - cx, oy: s.y + hh - cy, r0: s.rot, pr0: it.rot };
  });
  raise([it, ...mates]);
  return list;
}
function carryMove(list, it, el, sway = 0) {
  const cx = it.x + it.w / 2, cy = it.y + el.offsetHeight / 2;
  for (const c of list) {
    const put = (deg) => {
      const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
      return [cx + c.ox * co - c.oy * si - c.s.w / 2, cy + c.ox * si + c.oy * co - c.hh];
    };
    const d = it.rot - c.pr0;
    [c.s.x, c.s.y] = put(d); c.s.rot = +(c.r0 + d).toFixed(1);
    const [vx, vy] = put(d + sway);
    c.el.style.left = vx + 'px'; c.el.style.top = vy + 'px'; c.el.style.transform = `rotate(${c.s.rot + sway}deg)`;
  }
}

let settle = null; // ends the swing of the paper that was dropped last
function dragItem(e, it, el, carried) {
  let moved = false, active = true, over = false, vx = 0, sway = 0, sv = 0, px = e.clientX, py = e.clientY;
  const sx = px, sy = py;
  const stop = () => { over = true; settle = null; if (el.isConnected) { place(el, it); carryMove(carried, it, el); } };
  const tick = () => {
    if (over) return;
    const target = active ? clamp(vx * 0.9, -9, 9) : 0;
    sv = (sv + (target - sway) * 0.14) * 0.8; sway += sv; vx *= 0.8;
    const done = !active && Math.abs(sway) < 0.05 && Math.abs(sv) < 0.05;
    place(el, it, done ? 0 : sway); carryMove(carried, it, el, done ? 0 : sway); drawYarn(); positionBar();
    if (!done) requestAnimationFrame(tick); else if (settle === stop) settle = null;
  };
  drag(e, (ev) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
    if (!moved) { moved = true; el.classList.add('lifted'); carried.forEach((c) => c.el.classList.add('lifted')); requestAnimationFrame(tick); }
    const dx = ev.clientX - px, dy = ev.clientY - py; px = ev.clientX; py = ev.clientY;
    it.x += dx / V.s; it.y += dy / V.s; vx += dx * 0.22;
  }, () => {
    active = false; el.classList.remove('lifted'); carried.forEach((c) => c.el.classList.remove('lifted'));
    carryMove(carried, it, el, 0);
    if (moved) { settle = stop; commit(); setTimeout(drawYarn, 260); } else hooks(it)?.tap?.(it, e.target);
  });
}
function resizeItem(e, it, el) {
  const a = (it.rot * Math.PI) / 180, w0 = it.w, sx = e.clientX, sy = e.clientY, fs0 = it.fs, least = hooks(it)?.least?.(it) ?? 70;
  drag(e, (ev) => {
    const d = ((ev.clientX - sx) * Math.cos(a) + (ev.clientY - sy) * Math.sin(a)) / V.s;
    it.w = clamp(w0 + d, least, 2400);
    if (it.type === 'mini' || it.type === 'sticky') it.fs = +(fs0 * (it.w / w0)).toFixed(1);
    place(el, it); el.style.setProperty('--w', it.w + 'px'); el.style.setProperty('--fs', it.fs + 'px');
    drawYarn(); positionBar();
  }, commit);
}
function rotateItem(e, it, el, carried) {
  const [cx, cy] = center(el), ang = (ev) => (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI;
  const a0 = ang(e), r0 = it.rot;
  drag(e, (ev) => { it.rot = +(r0 + ang(ev) - a0).toFixed(1); if (Math.abs(it.rot) < 1.2) it.rot = 0; place(el, it); carryMove(carried, it, el); drawYarn(); positionBar(); }, commit);
}
function toLocal(it, el, cx, cy) { // pointer → px from the paper's centre, in the paper's own frame
  const [mx, my] = center(el), a = (-it.rot * Math.PI) / 180, wx = (cx - mx) / V.s, wy = (cy - my) / V.s;
  return [wx * Math.cos(a) - wy * Math.sin(a), wx * Math.sin(a) + wy * Math.cos(a)];
}
function dragFastener(e, it, el, fEl) {
  const f = it.f.find((f) => f.id === fEl.dataset.f), sx = e.clientX, sy = e.clientY;
  const end = +(e.target.closest?.('.tend')?.dataset.end || 0); // pulling a tape end stretches and turns it
  const W = el.offsetWidth, H = el.offsetHeight, l0 = f.l || 88, r0 = ((f.r || 0) * Math.PI) / 180;
  const fixed = [(f.x - 0.5) * W - (end * l0 / 2) * Math.cos(r0), (f.y - 0.5) * H - (end * l0 / 2) * Math.sin(r0)];
  let moved = false;
  drag(e, (ev) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
    moved = true;
    const [lx, ly] = toLocal(it, el, ev.clientX, ev.clientY);
    if (end) {
      const dx = (lx - fixed[0]) * end, dy = (ly - fixed[1]) * end, len = clamp(Math.hypot(dx, dy), 36, 800), ang = Math.atan2(dy, dx);
      f.l = Math.round(len); f.r = +((ang * 180) / Math.PI).toFixed(1);
      f.x = (fixed[0] + (end * len / 2) * Math.cos(ang)) / W + 0.5; f.y = (fixed[1] + (end * len / 2) * Math.sin(ang)) / H + 0.5;
      fEl.style.setProperty('--l', f.l + 'px'); fEl.style.setProperty('--r', f.r + 'deg');
    } else {
      const m = f.k === 'tape' ? 0.12 : 0.04;
      f.x = clamp(lx / W + 0.5, -m, 1 + m); f.y = clamp(ly / H + 0.5, -m, 1 + m);
    }
    fEl.style.left = f.x * 100 + '%'; fEl.style.top = f.y * 100 + '%'; drawYarn();
  }, () => {
    if (!moved) { f.c = (f.c + 1) % (f.k === 'pin' ? PINS : TAPES).length; refresh(it); }
    else if (f.k === 'tape') tapeSettle(it);
    commit();
  });
}
function dragYarn(e, y) { // pull the thread down to slacken it, up to pull it taut
  const a = pinPos(y.a), b = pinPos(y.b); if (!a || !b) return;
  const g = yarnGeo(a, b, y.sl), sy = e.clientY;
  let moved = false;
  drag(e, (ev) => {
    if (!moved && Math.abs(ev.clientY - sy) < 4) return;
    moved = true;
    y.sl = +(clamp(g.sag + ((ev.clientY - sy) / V.s) * 2, 0, g.max) / g.max).toFixed(3);
    drawYarn(); positionBar();
  }, () => { if (moved) commit(); });
}
const aPin = (it) => it.f.find((f) => f.k === 'pin') || (it.f.push({ id: uid(), k: 'pin', x: 0.5, y: Math.min(0.25, 14 / itemH(it)), c: 0 }), renderItem(it), it.f.at(-1));
/** Ties two papers together, pin to pin. */
function tie(a, b, end = [b.id, aPin(b).id], c = YARNS[0]) { const y = { id: uid(), a: [a.id, aPin(a).id], b: end, c }; S.yarns.push(y); commit(); drawYarn(); return y; }
/** Everything that was tied to one paper is tied to another instead. */
function moveYarn(from, to) { const pin = aPin(to).id; for (const y of S.yarns) for (const k of ['a', 'b']) if (y[k]?.[0] === from.id) y[k] = [to.id, pin]; }
function startYarn(e, it, fEl) {
  const a = [it.id, fEl.dataset.f];
  drag(e, (ev) => { tempYarn = [pinPos(a), toWorld(ev.clientX, ev.clientY)]; drawYarn(); }, (ev) => {
    tempYarn = null;
    const p = topmost(ev.clientX, ev.clientY)?.closest('.pin'), tid = p?.closest('.item').dataset.id;
    if (p && !(tid === a[0] && p.dataset.f === a[1])) {
      const y = { id: uid(), a, b: [tid, p.dataset.f], c: YARNS[0] };
      S.yarns.push(y);
      for (const end of ['a', 'b']) { const it = byId(y[end][0]); if (it) hooks(it)?.tied?.(it, y, end); }
      commit(); // whatever that changed belongs to the same step
    }
    drawYarn();
  });
}

/** What was really meant by a press: threads end on top of their pins, and would otherwise catch what is meant for the pin. */
const topmost = (x, y) => document.elementsFromPoint(x, y).find((n) => !n.closest('#yarn'));
function meant(e) {
  const pin = e.target.closest?.('[data-y]') && topmost(e.clientX, e.clientY)?.closest('.pin');
  return pin || e.target;
}
const grabs = []; // features that take a press on the board before the papers do
function pan(e) {
  vp.classList.add('panning');
  let px = e.clientX, py = e.clientY;
  drag(e, (ev) => { setView({ x: V.x + ev.clientX - px, y: V.y + ev.clientY - py, s: V.s }, { free: true }); px = ev.clientX; py = ev.clientY; },
    () => { vp.classList.remove('panning'); save(); });
}
vp.addEventListener('pointerdown', (e) => {
  if (isFrozen() || mode() === 'showing') return;
  if (mode() === 'board' && e.button === 0 && grabs.some((fn) => fn(e))) return;
  if (mode() !== 'board') { if (e.button !== 2) { e.preventDefault(); pan(e); } return; } // the cork still slides, papers are left alone
  if (e.target.closest('textarea,.filling') || e.button === 2) return;
  // Handles that show through butter paper can be used through it.
  const direct = meant(e), over = direct.closest('.item'), through = over && over.dataset.id !== sel && belongs(byId(over.dataset.id))
    && document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.matches('.item.selected > .handle'));
  const target = through || direct, itEl = target.closest('.item'), yEl = target.closest('[data-y]');
  let fEl = target.closest('.pin,.tape');
  const cls = target.className;
  endEdit?.(); settle?.(); // a photo that still swings would pull back the tracing that is picked up now
  if (fEl && !fEl.isConnected) fEl = null;
  const it = itEl && byId(itEl.dataset.id);
  if (e.button === 1 || (!it && !yEl)) {
    e.preventDefault(); select(null); pan(e);
    return;
  }
  if (yEl) {
    select(null); selYarn = yEl.dataset.y; drawYarn(); buildBar();
    dragYarn(e, S.yarns.find((y) => y.id === selYarn));
    return;
  }
  if (tool === 'yarn') { if (fEl?.matches('.pin')) startYarn(e, it, fEl); return; }
  if (fEl && it.f.some((f) => f.id === fEl.dataset.f)) return dragFastener(e, it, itEl, fEl);
  if (hooks(it)?.press?.(e, it, itEl, target)) return;
  const carried = carryStart(it, itEl);
  select(it.id);
  if (/\bresize\b/.test(cls)) return hooks(it)?.resize?.(e, it, itEl) || resizeItem(e, it, itEl);
  if (/\brotate\b/.test(cls) && belongs(it)) return;
  if (/\brotate\b/.test(cls) && carried.some((c) => belongs(c.s))) return toast('There’s a tracing on this paper. Move the butter paper off first, then turn it.');
  if (/\brotate\b/.test(cls)) return rotateItem(e, it, itEl, carried);
  dragItem(e, it, itEl, carried);
});
const menus = []; // features with something to offer on papers that are not theirs
async function offer(it, e, target, x = e.clientX, y = e.clientY) {
  const list = [...((await hooks(it)?.menu?.(it, e, target)) || []), ...menus.flatMap((fn) => fn(it, target) || [])];
  if (list.length && byId(it.id) === it && mode() === 'board') { select(it.id); openMenu(x, y, list); }
}
vp.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (mode() !== 'board' || isFrozen()) return;
  if (e.target.closest('.filling')) return;
  const target = meant(e), fEl = target.closest('.pin,.tape'), it = byId(target.closest('.item')?.dataset.id); if (!it) return;
  endEdit?.();
  if (!fEl || !it.f.some((f) => f.id === fEl.dataset.f)) {
    return offer(it, e, target);
  }
  it.f = it.f.filter((f) => f.id !== fEl.dataset.f);
  S.yarns = withoutYarn(S.yarns, it.id, fEl.dataset.f);
  refresh(it); commit();
});

/* ---------- keyboard, paste, drop ---------- */
const takers = []; // features that get a key before the board does; true means it was used
/** True when the plain board should react: nothing is being typed, shown over it, drawn or presented. */
const listening = (e) => mode() === 'board' && modal.hidden && !editing && !isFrozen() && !e.target.matches?.('textarea,input');
addEventListener('keydown', (e) => {
  if (isFrozen()) return;
  if (!modal.hidden) { if (e.key === 'Escape' && !e.target.matches?.('input')) modal.querySelector('[data-x]')?.click(); return; }
  if (!editing && takers.some((fn) => fn(e))) return;
  if (!listening(e)) return;
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape') { setTool(null); select(null); }
  else if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && sel) { // the menu of the chosen paper, without a mouse
    e.preventDefault(); const r = els.get(sel).getBoundingClientRect(); offer(byId(sel), e, e.target, r.left + 24, r.top + 24);
  }
  else if (e.key === 'Delete' || e.key === 'Backspace') removeSel();
  else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicate(); }
  else if (mod && e.key === '0') zoomBtn.click();
});
let midAt = 0;
for (const ev of ['mousedown', 'mouseup', 'auxclick']) {
  addEventListener(ev, (e) => { if (e.button === 1) { midAt = Date.now(); e.preventDefault(); } }, true);
}
addEventListener('paste', (e) => {
  if (Date.now() - midAt < 600) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener('paste', (e) => {
  if (!listening(e)) return;
  const files = [...e.clipboardData.files];
  if (files.length) { e.preventDefault(); return handleFiles(files); }
  const t = e.clipboardData.getData('text/plain').trim();
  if (drawing?.takesText(t)) { e.preventDefault(); return drawing.takeText(t).then((ok) => { if (!ok) note(t); }); }
  if (t) note(t);
});
const note = (t) => addItem(t.length > 240 || t.split('\n').length > 6 ? 'scrap' : 'sticky', { text: t });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => {
  e.preventDefault();
  if (mode() !== 'board' || !modal.hidden || isFrozen()) return;
  const pos = toWorld(e.clientX, e.clientY), files = [...e.dataTransfer.files];
  if (files.length) return handleFiles(files, pos);
  const t = e.dataTransfer.getData('text/plain').trim();
  if (t) addItem(t.length > 240 ? 'scrap' : 'sticky', { text: t }, pos);
});
addEventListener('resize', positionBar);

/* ---------- what features may use ---------- */
// Undo replaces S, so features remember ids, never papers. See docs/superpowers/plans/2026-12-28-v2-build.md.
const board = {
  S: () => S, V: () => V, size: () => [innerWidth, innerHeight], els, byId, itemH, uid,
  setView, commit, saveNow, putAsset: putAssetNow, onView: (fn) => { viewers.push(fn); },
  modal, esc, onRest: (fn) => { resters.push(fn); }, renderItem, refresh, renderAll, select, addItem, buildBar, raise, amend, rebase, drag, strange,
  onCommit: (fn) => { committers.push(fn); }, onSelect: (fn) => { selectors.push(fn); }, onMenu: (fn) => { menus.push(fn); }, batch, quietly, tie, moveYarn, edit, fill, fillLine, drawYarn, takeOff, pinPos, PINS, YARNS, openMenu,
  addMenu(id, entries) { barMenus[id] = entries; setBar(null); }, // a right-click on a button of the bar
  types: TYPES, // see the list of hooks where TYPES is made
  addButtons(after, buttons) { // [[id, label, iconHtml, onPick]] for the board's own bar
    BAR.splice(BAR.findIndex((b) => b && b[0] === after) + 1, 0, ...buttons.map(([id, label, icon]) => [id, label, icon]));
    for (const b of buttons) barPicks[b[0]] = b[3];
    setBar(null);
  },
  mode, setMode, onMode, onReset: (fn) => { resets.push(fn); }, onLeave: (fn) => { leavers.push(fn); }, onKey: (fn) => { takers.push(fn); }, onGrab: (fn) => { grabs.push(fn); },
  setBar, toast, undo, arriving, onWheel, pan, toWorld, assetSrc,
  setFullscreen: async (on) => { // tells whether the window was fullscreen before
    if (vault) return window.desk.call('fullscreen', on);
    const was = !!document.fullscreenElement;
    if (on !== was) await (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {});
    return was;
  },
  onFullscreen: (fn) => { if (window.desk) window.desk.onFullscreen(fn); else addEventListener('fullscreenchange', () => fn(!!document.fullscreenElement)); },
  dir: () => vaultDir, url: () => vaultUrl, vault, setBack,
  /** Renames the folder of this board while it stays open. */
  async retitle(name) {
    if (!(await saveNow())) return null;
    const r = await window.desk.call('retitle', vaultDir, name); if (!r?.dir) return null;
    const was = vaultUrl; vaultDir = r.dir; vaultUrl = r.url;
    if (was !== r.url) for (const im of itemsEl.querySelectorAll('img')) if (im.src.startsWith(was + '/')) im.src = r.url + im.src.slice(was.length); // a picture that is fetched again has to find its file
    return r;
  },
  rename: (state) => showState(state),
};
onMode((now, before) => {
  glide.z = glide.x = glide.y = 0;
  cancelAnimationFrame(glide.raf); glide.raf = 0;
  if (now === 'showing') save(); // what was still waiting to be saved, before the view starts travelling
  if (now === 'showing' || before === 'showing') window.desk?.call('awake', now === 'showing');
  if (now !== 'board') { setTool(null); select(null); } else buildBar();
});

/* ---------- diagrams, butter paper and looks ---------- */
let looks = null, drawing = null, chips = null, cards = null, boardCard = null, google = null;
function initFeatures() {
  looks = initLooks(board); board.onKey((e) => looks.onKey(e));
  if (vault) {
    boardCard = initBoardCard(board);
    drawing = initDrawing(board); chips = initChips(board); cards = initCards(board); const line = initTimeline(board); google = initGoogle(board, cards, line);
    const start = (stock) => { const it = drawing.add(stock); saveNow(); drawing.open(it); };
    board.addButtons('scrap', [['diagram', 'Diagram', LOGOS.diagram, () => start('white')]]);
    board.addMenu('diagram', () => [{ label: 'Diagram', icon: LOGOS.diagram, act: () => start('white') }, { label: 'Butter paper', icon: LOGOS.butter, act: () => drawing.roll() }]);
    board.addButtons('card', [['chiplet', 'Chiplet', LOGOS.chiplet, () => chips.make()]]);
    board.addMenu('chiplet', () => [{ label: 'Plain chiplet', icon: LOGOS.plain, act: () => chips.make() }, { label: 'To-do', icon: LOGOS.task, act: () => cards.make('task') }, { label: 'Timeline', icon: LOGOS.timeline, act: () => line.add() }]);
  }
}

/* ---------- boot ---------- */
function welcome() {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  if (!boardCard) addItem('card', { text: '# My Corkboard\nPin anything. Move everything.' }, toWorld(cx, cy - 300));
  addItem('sticky', { text: 'Double-click me to write.\n\nStick me on a page and I travel with it.' }, toWorld(cx - 330, cy - 120));
  addItem('scrap', { text: '## Things to try\n- [x] Paste a screenshot (Ctrl+V)\n- [ ] Drop a PDF and tear out a page\n- [ ] Drop any other file\n- [ ] Right-click **Title card** for events and dates\n- [ ] Right-click **Chiplet** for to-dos and timelines\n- [ ] Pick **Yarn**, then drag from pin to pin\n\n> [!tip] Pins\n> Click a pin to change its colour, drag to move it, right-click to pull it out.\n\nNotes understand ==Markdown==, like [[Obsidian]].' }, toWorld(cx + 20, cy - 110));
  addItem('code', { lang: 'js', w: 380, text: 'function pin(thing, board) {\n  board.push({ ...thing, tilt: Math.random() * 6 - 3 });\n  return board;\n}' }, toWorld(cx + 420, cy - 60));
  addItem('mini', { text: 'tiny!' }, toWorld(cx - 380, cy + 170));
  select(null);
}
(async () => {
  let b, a, called;
  if (vault) {
    const r = await vault.load(); vaultUrl = r.url; vaultDir = r.dir; called = r.called;
    if (r.note) toast(r.note);
    if (r.json) b = JSON.parse(r.json);
  } else [b, a] = await Promise.all([get('board'), get('assets')]).catch(() => []); // plain browser, no desktop shell
  // Papers are measured in these before any of them is on the page.
  const faces = ['17px Excalifont', '700 82px Lora', '700 17.5px "Courier Prime"', '700 16px "JetBrains Mono"'].map((f) => document.fonts.load(f).catch(() => {}));
  await Promise.all([document.fonts.ready, ...faces, initDesk({ flush, toast, rename: (name) => boardCard?.rename(name), calendars: () => google?.setUp() })]);
  if (settings.lowMemory) document.body.classList.add('plain'); // desk.js adds it too when there is no graphics card
  assets = a || {};
  initFeatures();
  const v = b?.V;
  if ([v?.x, v?.y, v?.s].every(Number.isFinite) && v.s > 0) V = { ...v };
  const old = hasContent(b?.S);
  if (b?.S) S = normalize(b.S);
  for (const it of S.items) try { hooks(it)?.mend?.(it); } catch (e) { console.warn('left as it was:', e); }
  const given = boardCard?.ensure(S, vaultDir, called); // before there is anything to undo
  loaded = true; applyView(); renderAll();
  if (old) { hist.push(JSON.stringify(S)); if (given) toast('This board has a card with its name now, above everything else. Right-click it for the board’s settings.'); } else welcome();
  await drawing?.start();
  chips?.start(); google?.start();
  window.desk?.onLeave?.(leaveBoard); window.desk?.onStay?.(() => freeze(false)); window.desk?.ready?.();
  // The first movement would otherwise pay for unpacking every picture at once.
  setTimeout(() => { for (const im of itemsEl.querySelectorAll('img')) im.decode().catch(() => {}); moving(); }, 900);
  window.__ready = true;
})();
