// The drawing editor. With room.js the only file that knows Excalidraw and React; it never reads or writes files.
// This one lies over a sheet on the board, for butter paper: Excalidraw draws, picks and edits, the board owns the view, the bar and
// the Esc key. Diagrams open to the full window instead (room.js), and use the first part of this file.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import {
  Excalidraw, CaptureUpdateAction, convertToExcalidrawElements, exportToBlob, exportToCanvas, exportToSvg,
  getCommonBounds, hashElementsVersion, isInvisiblySmallElement, newElementWith,
} from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import './studio.css';

window.EXCALIDRAW_ASSET_PATH ||= new URL('./excalidraw/', document.baseURI).href; // its fonts, see scripts/studio-check.vite.mjs

const TOOLS = { select: 'selection', box: 'rectangle', diamond: 'diamond', circle: 'ellipse', arrow: 'arrow', line: 'line', pencil: 'freedraw', text: 'text', eraser: 'eraser' };
const NAMES = Object.fromEntries(Object.entries(TOOLS).map(([name, type]) => [type, name]));
export const HAND = 5; // Excalifont
const MIME = 'application/vnd.excalidraw+json';
const PAPER = '#ffffff'; // background written into new files, so they look normal in Excalidraw itself
const REST = 120; // ms without movement before a stretched picture is redrawn
const SLOW = 4, SLIDE = 96; // a drawing that takes more than 4 ms to redraw slides along while the board moves, and is redrawn every 96 px
export const INK = { white: '#1e1e1e', graph: '#1e1e1e', kraft: '#1e1e1e', butter: '#2b2622' };
export const DEFAULTS = {
  currentItemFontFamily: HAND, currentItemRoundness: 'sharp', currentItemArrowType: 'sharp', currentItemRoughness: 1,
  currentItemStrokeWidth: 2, currentItemStrokeStyle: 'solid', currentItemFillStyle: 'hachure', currentItemOpacity: 100,
};
// Parts of Excalidraw's own window. They are hidden and shut again at once.
const SHUT = {
  openDialog: null, openMenu: null, openPopup: null, openSidebar: null, contextMenu: null, toast: null, errorMessage: null,
  showHyperlinkPopup: false, zenModeEnabled: false, gridModeEnabled: false, viewModeEnabled: false, objectsSnapModeEnabled: false,
};
const frames = { enabled: true, clip: true, outline: true, name: true };

/* ---------- scenes ---------- */
const KNOWN = new Set(['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'draw', 'freedraw', 'text', 'image', 'frame', 'magicframe', 'embeddable', 'iframe']);
export const alive = (scene) => (scene?.elements || []).filter((e) => e && !e.isDeleted);
// An embedded web page would load itself. As an "embeddable" that is never approved it is a plain labelled box.
const tame = (e) => {
  if (e.type === 'iframe') e = { ...e, type: 'embeddable' };
  return Array.isArray(e.groupIds) ? e : { ...e, groupIds: [] }; // anything else brings the whole editor down at the first click
};
export const readable = (elements) => elements.filter((e) => KNOWN.has(e.type)).map(tame);
export const box = (elements) => (elements.length ? getCommonBounds(elements).map((n) => +n.toFixed(2)) : null);
const inside = ([X, Y, W, H], x, y) => x >= X && x <= X + W && y >= Y && y <= Y + H;
function usedFiles(elements, files = {}) {
  const out = {};
  for (const e of elements) if (e.fileId && files[e.fileId]?.dataURL) out[e.fileId] = files[e.fileId];
  return out;
}
export const withData = (files = {}) => Object.fromEntries(Object.entries(files).filter(([, f]) => /^data:/i.test(f?.dataURL))); // never one from the web: fetching it would tell its owner who opened the drawing
/** What was copied from another drawing, without its pictures from the web. Any other text as it is. */
export function tidy(text) {
  if (!/^\s*\{[^]*"excalidraw/.test(text)) return text;
  try { const d = JSON.parse(text); return JSON.stringify({ ...d, ...(Array.isArray(d.elements) ? { elements: readable(d.elements) } : {}), files: withData(d.files) }); } catch { return text; }
}
/** Excalidraw takes everything it drew off the page when it crashes. Says so once. */
export function watch(mount, fell) {
  const o = new MutationObserver(() => { if (!mount.querySelector('.excalidraw')) { o.disconnect(); fell(); } });
  o.observe(mount, { childList: true }); return () => o.disconnect();
}
/** Thrown when Excalidraw itself has crashed. It then reports an empty drawing, which must never be saved. */
export const fallen = () => Object.assign(new Error('The drawing tools have stopped.'), { fallen: true });
const makeScene = (elements, from) => ({
  ...from, type: 'excalidraw', version: from?.version || 2, source: from?.source || 'https://github.com/Kabramba/corkboard', elements,
  appState: { ...(from?.appState || { gridSize: 20 }), viewBackgroundColor: from?.appState?.viewBackgroundColor || PAPER }, files: {},
});

/* ---------- pictures ---------- */
// Excalidraw frames an export by its content. An invisible speck up and to the left of everything, and as much negative
// padding, move the origin to the corner of the rectangle we want.
function framed(elements, [X, Y]) {
  const [x, y] = elements.length ? getCommonBounds(elements) : [X, Y], t = Math.max(0, X - x, Y - y) + 40; // and past the names over its frames
 
  const speck = { type: 'rectangle', id: 'speck', x: X - t, y: Y - t, width: 1, height: 1, opacity: 0, strokeColor: 'transparent', backgroundColor: 'transparent', roughness: 0 };
  return {
    elements: [...elements, speck], exportPadding: -t,
    appState: { exportBackground: false, viewBackgroundColor: 'transparent', exportWithDarkMode: false, frameRendering: frames },
  };
}
export const still = (elements, files, rect, px) => {
  const scale = px / Math.max(rect[2], rect[3]);
  return exportToCanvas({ ...framed(elements, rect), files, getDimensions: () => ({ width: Math.round(rect[2] * scale), height: Math.round(rect[3] * scale), scale }) });
};
export async function svg(elements, files, rect) {
  const s = await exportToSvg({ ...framed(elements, rect), files });
  s.setAttribute('viewBox', `0 0 ${rect[2]} ${rect[3]}`); s.setAttribute('width', rect[2]); s.setAttribute('height', rect[3]);
  return new XMLSerializer().serializeToString(s);
}
// px is the longer side of the canvas in pixels.
export const render = ({ scene, files, rect, px }) => still(readable(alive(scene)), { ...withData(scene?.files), ...files }, rect, px);
export const renderSvg = ({ scene, files, rect }) => svg(readable(alive(scene)), { ...withData(scene?.files), ...files }, rect);

// The hand font has to be there before anything is measured, or words are cut off.
let fontsReady;
export const loadFonts = () => (fontsReady ||= exportToCanvas({ elements: [{ type: 'text', id: 'a', x: 0, y: 0, width: 9, height: 25, text: 'a', fontSize: 20, fontFamily: HAND, lineHeight: 1.25 }], files: null })
  .then(() => document.fonts.load('20px Excalifont', 'a')));

/* ---------- keys ---------- */
const PLAIN = new Set([...'123456780vrdoalpxteq', 'Enter', 'Delete', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const WITH_CTRL = new Set([...'acdgvxz<>', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
// Who gets a key pressed in the drawing: 'draw' (Excalidraw), 'board', 'both' or 'none'. What is not listed would open
// some part of Excalidraw's own window, or pick a tool the bar does not have.
function owner(e, typing) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return 'both';
  if (k === 'Escape' || /^F\d+$/.test(k)) return 'board';
  if (ctrl && !e.altKey && /^(Digit0|Numpad0|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) return 'board';
  if (typing) return ctrl && k === 'p' ? 'none' : 'draw';
  if (ctrl && e.altKey) return k === 'c' || k === 'v' ? 'draw' : 'none'; // copy and paste a style
  if (ctrl) return WITH_CTRL.has(k) || /^Bracket/.test(e.code) ? 'draw' : 'none';
  if (e.altKey) return !e.shiftKey && (/^Key[HV]$/.test(e.code) || k.startsWith('Arrow')) ? 'draw' : 'none';
  if (e.shiftKey && k.length === 1) return k === 'h' || k === 'v' ? 'draw' : 'none'; // flip
  return PLAIN.has(k) ? 'draw' : 'none';
}

/** Remembers a drawing as it came from disk, so that shapes nobody touched are written back exactly as they were. */
export function keeper(api, scene) {
  const all = alive(scene), original = new Map(all.map((e) => [e.id, e]));
  const strange = []; // elements this Excalidraw cannot read: kept aside, put back where they were
  all.forEach((e, i) => { if (!KNOWN.has(e.type)) strange.push([e, all[i - 1]?.id]); });
  const webPages = new Set(all.filter((e) => e.type === 'iframe').map((e) => e.id));
  const blank = (e) => e.type === 'text' && !(e.originalText || e.text);
  const solid = () => api.getSceneElements().filter((e) => !blank(e) && !isInvisiblySmallElement(e));
  const content = (list) => JSON.stringify(list.map(({ version, versionNonce, updated, index, ...e }) => e));
  const first = new Map(); // id -> version and nonce when it was opened
  for (const e of api.getSceneElements()) if (original.has(e.id)) first.set(e.id, [e.version, e.versionNonce]);
  const key0 = hashElementsVersion(api.getSceneElementsIncludingDeleted()), content0 = content(solid());
  function saved(now) { // the drawing as it goes to disk
    const out = now.map((e) => {
      const was = first.get(e.id);
      if (was && was[0] === e.version && was[1] === e.versionNonce) return original.get(e.id); // untouched: exactly as it was in the file
      const c = { ...e }; if (webPages.has(e.id)) c.type = 'iframe'; if (c.points) c.lastCommittedPoint = null;
      return c;
    });
    for (const [e, after] of strange) { const i = out.findIndex((x) => x.id === after); out.splice(i < 0 ? (after ? out.length : 0) : i + 1, 0, e); }
    return out;
  }
  return {
    solid, key0,
    pack() {
      const now = solid(), elements = saved(now), to = makeScene(elements, scene), used = new Set(elements.map((e) => e.fileId).filter(Boolean));
      for (const [id, f] of Object.entries(scene?.files || {})) if (used.has(id) && !f?.dataURL) to.files[id] = f; // notes the store keeps there
      const changed = hashElementsVersion(api.getSceneElementsIncludingDeleted()) !== key0 && content(now) !== content0;
      return { scene: to, files: usedFiles(elements, api.getFiles()), bounds: box(now), changed, empty: !elements.length };
    },
  };
}

/* ---------- the open drawing ---------- */
// view = { scrollX, scrollY, zoom }: a point Q of the drawing is at (Q + scroll) * zoom, measured from the host's corner.
// rect = [X, Y, W, H]: the sheet, in the drawing's own coordinates.
export async function open(host, { scene = null, files = {}, view, rect, stock = 'white', tool = 'select', style = {}, on = {} }) {
  const el = document.createElement('div'), mount = document.createElement('div');
  el.className = 'cork-studio'; el.append(mount);
  await loadFonts();
  host.append(el);

  const current = { stroke: style.stroke || INK[stock] || INK.white, fill: style.fill || 'transparent', width: style.width || DEFAULTS.currentItemStrokeWidth };

  let api, app = null, kept = null, open = true, own = false, held = false;
  let want = view, drawn = view, stretched = false, restT = 0, idleT = 0, busy = false, cost = 0;
  let toolNow = tool, styleNow = '', keyNow, bounds = null, pasted = '';
  const root = createRoot(mount), off = [], page = document.documentElement, dir = page.getAttribute('dir');
  const S = () => api.getAppState();
  const area = () => mount.querySelector('.excalidraw');
  const editor = () => mount.querySelector('textarea.excalidraw-wysiwyg');
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); off.push(() => target.removeEventListener(type, fn, opts)); };
  const later = (fn) => queueMicrotask(() => { if (open) fn(); }); // not from inside React's own update
  const emit = (name, ...a) => later(() => studio.on[name]?.(...a));
  const act = (name, value = null) => flushSync(() => app.actionManager.executeAction(app.actionManager.actions[name], 'api', value));

  /* the view */
  // Zooming redraws every shape. With more than a few that takes longer than a frame, so the picture is stretched
  // while it moves and drawn sharp again once it rests.
  const heavy = () => api.getSceneElements().length > 25;
  function draw() {
    const t = performance.now(), slide = want.zoom === drawn.zoom;
    clearTimeout(restT); restT = 0; stretched = false; drawn = want;
    flushSync(() => api.updateScene({ appState: { scrollX: want.scrollX, scrollY: want.scrollY, zoom: { value: want.zoom } } }));
    if (slide) cost = cost * .7 + (performance.now() - t) * .3;
    mount.style.transform = ''; mask();
  }
  const settle = () => { if (stretched) draw(); };
  function setView(v) {
    want = v; wake();
    const z = v.zoom / drawn.zoom, dx = (v.scrollX - drawn.scrollX) * v.zoom, dy = (v.scrollY - drawn.scrollY) * v.zoom;
    if (z !== 1 ? !stretched && !heavy() : cost < SLOW || Math.max(Math.abs(dx), Math.abs(dy)) > SLIDE) return draw();
    stretched = true;
    mount.style.transform = `translate(${dx}px,${dy}px) scale(${z})`;
    clearTimeout(restT); restT = setTimeout(settle, REST);
  }
  function mask() { // fade what sticks out of the sheet
    const [x, y, w, h] = rect, out = !!bounds && (bounds[0] < x || bounds[1] < y || bounds[2] > x + w || bounds[3] > y + h);
    el.classList.toggle('spill', out);
    if (!out) return;
    const z = drawn.zoom, set = (k, n) => el.style.setProperty(k, `${n}px`);
    set('--rx', (x + drawn.scrollX) * z); set('--ry', (y + drawn.scrollY) * z); set('--rw', w * z); set('--rh', h * z);
  }

  /* where a press lands */
  const toScene = (cx, cy) => { const r = el.getBoundingClientRect(); return [(cx - r.left) / want.zoom - want.scrollX, (cy - r.top) / want.zoom - want.scrollY]; };
  const selected = () => { const ids = S().selectedElementIds; return api.getSceneElements().filter((e) => ids[e.id]); };
  const turn = (x, y, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
  function onHandle(x, y) { // the squares around the selection, and the one above it that turns it
    const all = selected(), one = all.length === 1 ? all[0] : null, z = want.zoom;
    if (!all.length) return false;
    const [x0, y0, x1, y1] = one ? getCommonBounds([{ ...one, angle: 0 }]) : getCommonBounds(all), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const [px, py] = turn(x, y, mx, my, -(one?.angle || 0)), m = (one?.points ? 17 : 11) / z;
    if (one?.points && one.type !== 'freedraw') {
      if (one.points.some(([dx, dy]) => Math.hypot(one.x + dx - px, one.y + dy - py) < 12 / z)) return true;
      if (one.points.length < 3) return false;
    }
    return (px > x0 - m && px < x1 + m && py > y0 - m && py < y1 + m) || (Math.abs(px - mx) < 8 / z && py < y0 && py > y0 - m - 18 / z);
  }
  // Does the drawing want a press here? Strokes start on the sheet; off it, only something that is already there can be picked up.
  function hits(cx, cy) {
    if (held) return false; // Space is down: the board is being dragged
    const ta = editor()?.getBoundingClientRect();
    if (ta && cx >= ta.left && cx <= ta.right && cy >= ta.top && cy <= ta.bottom) return true;
    const [x, y] = toScene(cx, cy), s = S(), t = s.activeTool.type;
    if (inside(rect, x, y)) return true;
    if (s.multiElement || s.editingLinearElement || s.croppingElementId) return true; // a line that is still being drawn may run past the edge
    if (t === 'selection') return onHandle(x, y) || !!app.getElementAtPosition(x, y);
    if (t === 'eraser') return !!app.getElementAtPosition(x, y);
    return t === 'text' && app.getElementAtPosition(x, y, { includeBoundTextElement: true })?.type === 'text';
  }

  /* events */
  // Excalidraw looks at an event's target. With another target it leaves the event alone, and the board still gets the real one.
  const hide = (e) => {
    Object.defineProperty(e, 'target', { value: el, configurable: true });
    if (e.type === 'keydown') for (const k of ['key', 'code']) Object.defineProperty(e, k, { value: '', configurable: true });
  };
  const show = (e) => { delete e.target; delete e.key; delete e.code; };
  const mine = (e) => !own && el.contains(e.target);
  const typingIn = (e) => e.target.matches?.('textarea,input');
  const fate = new WeakMap(); // event -> who gets it
  const focused = () => el.contains(document.activeElement);
  const hold = (v) => { held = v; el.classList.toggle('away', v); };

  listen(window, 'wheel', (e) => { if (mine(e)) { e.preventDefault(); hide(e); } }, { capture: true, passive: false });
  listen(window, 'pointerdown', (e) => {
    if (!mine(e)) return;
    settle();
    if ((e.button === 0 || e.button === 5) && (typingIn(e) || hits(e.clientX, e.clientY))) fate.set(e, 'draw');
    else hide(e);
  }, true);
  listen(window, 'pointermove', (e) => { if (!e.buttons && mine(e)) el.classList.toggle('away', !typingIn(e) && !hits(e.clientX, e.clientY)); }, true);
  listen(window, 'dblclick', (e) => { if (mine(e)) { if (typingIn(e) || hits(e.clientX, e.clientY)) fate.set(e, 'draw'); else hide(e); } }, true);
  for (const type of ['pointerover', 'pointerout']) listen(window, type, (e) => { if (mine(e)) hide(e); }, true); // it would change how the whole page scrolls
  listen(window, 'contextmenu', (e) => { if (mine(e)) { e.preventDefault(); hide(e); } }, true);
  listen(window, 'keydown', (e) => {
    if (!mine(e) || e.isComposing || e.keyCode === 229) return;
    const typing = typingIn(e), idle = !typing && (e.ctrlKey || e.metaKey) && /^[cx]$/i.test(e.key) && !selected().length; // would put an empty drawing on the clipboard
    const to = idle ? 'none' : owner(e, typing);
    if (e.key === ' ' && !typing) { e.preventDefault(); hold(true); hide(e); return; }
    if (e.key === 'Tab' && !typing) e.preventDefault(); // stay in the drawing
    if (to === 'draw') settle();
    else if (to !== 'both') hide(e);
    fate.set(e, to);
  }, true);
  listen(window, 'keyup', (e) => { if (e.key === ' ' && held) hold(false); }, true);
  listen(document, 'keyup', (e) => { // moving with the arrow keys is one undo step; Excalidraw forgets to make it one
    if (e.key.startsWith('Arrow') && focused() && !editor()) flushSync(() => app.syncActionResult({ captureUpdate: CaptureUpdateAction.IMMEDIATELY }));
  });
  listen(window, 'blur', () => { if (held) hold(false); });
  // When the clipboard refuses, Excalidraw copies through a text box of its own, and the keyboard goes when that goes.
  // (Not with focusout: a window without focus sends none, and that is when the clipboard refuses.)
  const boxes = new MutationObserver((l) => {
    if (document.activeElement === document.body && l.some((m) => [...m.removedNodes].some((n) => n.localName === 'textarea' && n.style.left === '-9999px'))) focus();
  });
  boxes.observe(document.body, { childList: true }); off.push(() => boxes.disconnect());
  listen(el, 'keydown', (e) => {
    const to = fate.get(e);
    if (to === 'board') show(e); else if (to !== 'both') e.stopPropagation();
  });
  for (const type of ['pointerdown', 'dblclick']) listen(el, type, (e) => { if (fate.get(e) === 'draw') e.stopPropagation(); });
  // Excalidraw listens for these on the document, so they end there and not at the host.
  for (const type of ['keyup', 'copy', 'cut', 'paste']) listen(document, type, (e) => { if (focused()) e.stopPropagation(); });
  for (const type of ['copy', 'cut']) listen(window, type, (e) => { // with nothing selected Excalidraw would put an empty drawing on the clipboard
    if (focused() && !editor() && !selected().length) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  listen(window, 'paste', (e) => {
    if (!focused() || editor()?.contains(document.activeElement)) return;
    e.stopPropagation(); e.preventDefault(); paste(e.clipboardData);
  }, true);
  listen(window, 'drop', (e) => {
    if (!mine(e)) return;
    if (!inside(rect, ...toScene(e.clientX, e.clientY))) return hide(e); // dropped on the board
    e.stopPropagation(); e.preventDefault(); settle(); drop([...e.dataTransfer.files], e.dataTransfer.getData('text/plain'), e.clientX, e.clientY);
  }, true);
  listen(window, 'resize', settle, true);

  // Pasted things land under the pointer, or in the middle of what is visible of the sheet when the pointer is elsewhere.
  function aim(cx, cy) {
    const r = el.getBoundingClientRect(), z = want.zoom, x0 = r.left + (rect[0] + want.scrollX) * z, y0 = r.top + (rect[1] + want.scrollY) * z;
    if (!inside(rect, ...toScene(cx, cy)) || !(document.elementFromPoint(cx, cy) instanceof HTMLCanvasElement)) {
      cx = (Math.max(r.left, x0) + Math.min(r.right, x0 + rect[2] * z)) / 2; cy = (Math.max(r.top, y0) + Math.min(r.bottom, y0 + rect[3] * z)) / 2;
    }
    app.lastViewportPosition.x = cx; app.lastViewportPosition.y = cy;
  }
  function paste(data, cx = app.lastViewportPosition.x, cy = app.lastViewportPosition.y) {
    settle(); focus(); aim(cx, cy); pasted = data.getData('text/plain');
    const clean = new DataTransfer(); // without the web page version: pictures in it would be fetched from the web
    for (const f of data.files) clean.items.add(f);
    if (pasted) clean.setData('text/plain', tidy(pasted));
    return app.pasteFromClipboard(new ClipboardEvent('paste', { clipboardData: clean }));
  }
  async function drop(list, text, cx, cy) {
    for (const f of list) {
      const found = await importFile(f).then((l) => l.at(-1), () => null); // Excalidraw itself would replace our drawing with it
      if (!open) return;
      if (found) { app.addElementsFromPasteOrLibrary({ elements: readable(found.scene.elements), files: withData(found.files), position: { clientX: cx, clientY: cy } }); continue; }
      if (!f.type.startsWith('image/')) continue;
      const one = new DataTransfer(); one.items.add(f); await paste(one, cx, cy);
    }
    if (!list.length && text) { const one = new DataTransfer(); one.setData('text/plain', text); paste(one, cx, cy); }
  }

  /* changes */
  const filled = (e) => ['rectangle', 'diamond', 'ellipse', 'line', 'freedraw'].includes(e.type);
  const styleOf = () => {
    const all = selected().filter((e) => e.type !== 'image' && e.type !== 'frame'), s = S();
    if (!all.length) return { stroke: s.currentItemStrokeColor, fill: s.currentItemBackgroundColor, width: s.currentItemStrokeWidth };
    const same = (list, k) => (list.every((e) => e[k] === list[0][k]) ? list[0]?.[k] ?? null : null); // null: they differ, or have none
    return { stroke: same(all, 'strokeColor'), fill: same(all.filter(filled), 'backgroundColor'), width: same(all.filter((e) => e.type !== 'text'), 'strokeWidth') };
  };
  const resting = (s) => !restT && s.cursorButton !== 'down' && !s.newElement && !s.multiElement && !s.editingTextElement;
  function wake() { // idle(): movement, strokes and typing are over
    busy = true; clearTimeout(idleT);
    idleT = setTimeout(() => { if (open && busy && resting(S())) { busy = false; studio.on.idle?.(); } }, REST + 30);
  }
  function onChange(all, s) {
    const shut = {};
    for (const k in SHUT) if (s[k] !== SHUT[k]) shut[k] = SHUT[k];
    if (s.stats.open) shut.stats = { ...s.stats, open: false };
    if (s.pasteDialog.shown) shut.pasteDialog = { shown: false, data: null };
    if (Object.keys(shut).length) later(() => {
      flushSync(() => api.updateScene({ appState: shut }));
      if ('errorMessage' in shut || 'openDialog' in shut || shut.pasteDialog) focus(); // the window had taken the keyboard
    });
    if (!stretched && (s.scrollX !== drawn.scrollX || s.scrollY !== drawn.scrollY || s.zoom.value !== drawn.zoom)) later(draw); // only the board moves the view
    const name = NAMES[s.activeTool.type];
    if (!name) later(() => api.setActiveTool({ type: 'selection' }));
    else if (name !== toolNow) { toolNow = name; emit('tool', name); }
    const st = styleOf(), key = JSON.stringify(st);
    if (key !== styleNow) { styleNow = key; emit('style', st); }
    const k = hashElementsVersion(all);
    if (k !== keyNow) { keyNow = k; bounds = box(solid()); mask(); emit('changed'); }
    wake();
  }

  /* what is on the sheet */
  const solid = () => kept.solid();
  // Text being typed is part of the drawing letter by letter, so it is always included. Without keepTyping the typing also ends.
  function flush({ keepTyping = false } = {}) {
    if (!area()) throw fallen();
    if (!keepTyping) endTyping();
    return kept.pack();
  }

  /* editing */
  function endTyping() {
    const ta = editor(); if (!ta) return false;
    own = true;
    try { flushSync(() => ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))); } finally { own = false; }
    return true;
  }
  const letGo = () => flushSync(() => app.maybeCleanupAfterMissingPointerUp(null)); // as if the button was released
  const pick = (type) => flushSync(() => api.setActiveTool({ type }));
  function setTool(name) {
    if (!TOOLS[name]) return;
    settle(); endTyping();
    if (S().multiElement) act('finalize');
    pick(TOOLS[name]);
  }
  function setStyle({ stroke, fill, width }) {
    const ids = new Set([...selected().map((e) => e.id), S().editingTextElement?.id].filter(Boolean)), next = {};
    if (stroke) next.currentItemStrokeColor = stroke;
    if (fill) next.currentItemBackgroundColor = fill;
    if (width) next.currentItemStrokeWidth = width;
    const paint = (e) => {
      if (!ids.has(e.id) && !(stroke && ids.has(e.containerId))) return e; // words in a box take its colour
      const p = {};
      if (stroke && e.type !== 'image') p.strokeColor = stroke;
      if (fill && filled(e)) p.backgroundColor = fill;
      if (width && e.type !== 'text' && e.type !== 'image') p.strokeWidth = width;
      return newElementWith(e, p);
    };
    flushSync(() => api.updateScene({ appState: next, ...(ids.size && { elements: api.getSceneElementsIncludingDeleted().map(paint), captureUpdate: CaptureUpdateAction.IMMEDIATELY }) }));
  }
  function escape() {
    settle();
    if (endTyping()) return true;
    const s = S(), n = s.newElement;
    if (s.multiElement) { act('finalize'); return true; } // a line made of clicks ends at the last click
    if (n) { // a shape under the pointer goes away again, and leaves no undo step
      flushSync(() => {
        app.maybeCleanupAfterMissingPointerUp(null);
        api.updateScene({
          elements: api.getSceneElementsIncludingDeleted().filter((e) => e.id !== n.id), captureUpdate: CaptureUpdateAction.NEVER,
          appState: { newElement: null, multiElement: null, selectedElementIds: {}, selectedLinearElement: null },
        });
      });
      return true;
    }
    if (s.selectionElement || s.selectedElementsAreBeingDragged || s.isResizing || s.isRotating) { letGo(); return true; }
    if (s.editingLinearElement) { act('finalize'); return true; }
    if (s.croppingElementId) { flushSync(() => app.finishImageCropping()); return true; }
    if (selected().length || s.editingGroupId) {
      flushSync(() => api.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null, selectedLinearElement: null } }));
      return true;
    }
    if (s.activeTool.type === 'selection') return false;
    pick('selection');
    return true;
  }
  function step(name) { // undo and redo; while typing they are the text field's own
    settle();
    if (editor()) document.execCommand(name); else act(name);
  }
  function focus() { const t = editor() || area(); if (document.activeElement !== t) t?.focus({ preventScroll: true }); }
  function close() {
    if (!open) return;
    clearTimeout(restT); clearTimeout(idleT);
    if (app && area()) { endTyping(); letGo(); }
    open = false; off.forEach((f) => f());
    const canvases = [...mount.querySelectorAll('canvas')];
    root.unmount(); el.remove(); app = api = null;
    for (const c of canvases) c.width = c.height = 0; // gives their memory back now, not some time later
    document.querySelectorAll('body > .excalidraw-tooltip').forEach((e) => e.remove());
  }

  const studio = {
    on, setTool, setStyle, setView, escape, flush, focus, hits, close,
    undo: () => step('undo'), redo: () => step('redo'),
    setRect(r) { rect = r; mask(); }, // the sheet was enlarged
    bounds: () => bounds,
    still: (r, px) => still(solid(), api.getFiles(), r, px),
    svg: (r) => svg(solid(), api.getFiles(), r),
  };

  /* start */
  try {
    await new Promise((ok, no) => {
      const late = setTimeout(() => no(new Error('The drawing editor did not start')), 10000);
      let ready = false;
      flushSync(() => root.render(createElement(Excalidraw, {
        initialData: {
          elements: structuredClone(readable(alive(scene))), files: { ...withData(scene?.files), ...files },
          appState: {
            ...DEFAULTS, currentItemStrokeColor: current.stroke, currentItemBackgroundColor: current.fill, currentItemStrokeWidth: current.width,
            viewBackgroundColor: 'transparent', scrollX: view.scrollX, scrollY: view.scrollY, zoom: { value: view.zoom }, frameRendering: frames,
          },
        },
        excalidrawAPI: (a) => { api = a; }, theme: 'light', langCode: 'en', aiEnabled: false, isCollaborating: false, validateEmbeddable: false,
        handleKeyboardGlobally: false, autoFocus: true, detectScroll: false,
        UIOptions: { canvasActions: { changeViewBackgroundColor: false, clearCanvas: false, export: false, loadScene: false, saveToActiveFile: false, saveAsImage: false, toggleTheme: false } },
        onPaste(data) { // a table would open the chart window: keep it as words
          if (data.spreadsheet) { delete data.spreadsheet; data.text = pasted; }
          return true;
        },
        onLinkOpen(e, ev) { ev.preventDefault(); if (/^https?:/.test(e.link)) window.open(e.link, '_blank', 'noopener'); },
        onChange(all, s) { if (kept) onChange(all, s); else if (ready) return; else if (!s.isLoading) { ready = true; clearTimeout(late); ok(); } },
      })));
    });
    if (dir === null) page.removeAttribute('dir'); // Excalidraw sets one for its own menus
    // Undo and finding what is under the pointer are not in the public interface, but every action is handed the app itself.
    api.registerAction({ name: 'corkboard', label: '', trackEvent: false, perform: () => false, keyTest: (e, s, all, a) => { app = a; return false; } });
    own = true; area().dispatchEvent(new KeyboardEvent('keydown', { key: 'F24', bubbles: true })); own = false;
    if (!app) throw new Error('This version of Excalidraw is not supported');
    kept = keeper(api, scene); keyNow = kept.key0;
    bounds = box(solid()); styleNow = JSON.stringify(styleOf()); mask();
    if (tool !== 'select') setTool(tool);
  } catch (e) { own = false; close(); throw e; }
  off.push(watch(mount, () => open && on.fallen?.()));
  return studio;
}

/* ---------- files in and out ---------- */
const latin = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const bytesOf = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
async function unpack(json) { // Excalidraw's envelope around a scene inside a picture
  const d = JSON.parse(json); if (!('encoded' in d)) return d;
  const raw = bytesOf(d.encoded);
  return JSON.parse(d.compressed ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).text() : new TextDecoder().decode(raw));
}
async function pack(json) {
  const bytes = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
  return JSON.stringify({ version: '1', encoding: 'bstring', compressed: true, encoded: latin(new Uint8Array(bytes)) });
}
async function readScene(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (latin(bytes.subarray(0, 8)) === '\x89PNG\r\n\x1a\n') {
    const dv = new DataView(bytes.buffer);
    for (let p = 8; p + 12 <= bytes.length;) {
      const n = dv.getUint32(p), type = latin(bytes.subarray(p + 4, p + 8)), end = p + 8 + n;
      if (type === 'tEXt' && end <= bytes.length) { const t = latin(bytes.subarray(p + 8, end)), i = t.indexOf('\0'); if (t.slice(0, i) === MIME) return unpack(t.slice(i + 1)); }
      p = end + 4;
    }
    throw new Error('This picture holds no drawing');
  }
  const text = new TextDecoder().decode(bytes);
  if (/^\s*</.test(text)) {
    const m = text.includes(`payload-type:${MIME}`) && text.match(/<!-- payload-start -->\s*(.+?)\s*<!-- payload-end -->/s);
    if (!m) throw new Error('This picture holds no drawing');
    const raw = atob(m[1]), version = text.match(/<!-- payload-version:(\d+) -->/)?.[1] || '1';
    return unpack(version === '1' ? new TextDecoder().decode(bytesOf(raw)) : raw);
  }
  return JSON.parse(text);
}
const piece = (name, elements, from, files, bounds = box(readable(elements))) => ({ name, scene: makeScene(elements, from), files: usedFiles(elements, files), bounds });

// One entry per frame in the file, then the whole drawing; without frames just one, named after the file.
export async function importFile(blob) {
  const d = await readScene(blob);
  if (!['excalidraw', 'excalidraw/clipboard', 'excalidraw-api/clipboard'].includes(d?.type) || !Array.isArray(d.elements)) throw new Error('This is not an Excalidraw drawing');
  if (d.type === 'excalidraw-api/clipboard') { await loadFonts(); d.elements = convertToExcalidrawElements(d.elements); }
  const all = alive(d), name = (blob.name || '').replace(/(\.(excalidraw|png|svg|json))+$/i, '') || 'Drawing';
  const list = all.filter((e) => e.type === 'frame' || e.type === 'magicframe').map((f, i) => {
    const ids = new Set(all.filter((e) => e.frameId === f.id).map((e) => e.id));
    const kids = all.filter((e) => ids.has(e.id) || ids.has(e.containerId)).map((e) => ({ ...e, frameId: null }));
    return piece(f.name || `Frame ${i + 1}`, kids, d, d.files, [f.x, f.y, f.x + f.width, f.y + f.height]);
  });
  return [...list, piece(list.length ? 'Whole drawing' : name, all, d, d.files)];
}
export async function fromMermaid(text) {
  const [{ parseMermaidToExcalidraw }] = await Promise.all([import('@excalidraw/mermaid-to-excalidraw'), loadFonts()]);
  const code = text.trim().replace(/^```\s*mermaid[^\n]*\n([\s\S]*?)\n?```$/i, '$1');
  const { elements, files } = await parseMermaidToExcalidraw(code);
  roomy(elements);
  return [piece('Diagram', convertToExcalidrawElements(elements, { regenerateIds: true }), null, files)];
}
// Mermaid sizes its shapes for a smaller font, and only half of a diamond's width is for words, so words were cut in two.
// The label gets a little smaller, then the shape wider; arrows keep touching its outline.
function roomy(elements) {
  const pen = document.createElement('canvas').getContext('2d');
  for (const e of elements) {
    const share = { diamond: .5, ellipse: Math.SQRT1_2, rectangle: 1 }[e.type];
    if (!share || !e.label?.text || !e.width) continue;
    pen.font = '100px Excalifont';
    const word = Math.max(...e.label.text.split(/\s+/).map((w) => pen.measureText(w).width)) / 100, size = e.label.fontSize || 20, pad = e.type === 'rectangle' ? 11 : 12;
    const fits = (e.width * share - pad) / word; // the font size at which the longest word just fits
    if (fits >= size) continue;
    e.label.fontSize = Math.max(Math.min(size, 16), Math.floor(fits));
    const w = Math.max(e.width, Math.ceil((e.label.fontSize * word + pad) / share)), grow = w / e.width, mid = e.x + e.width / 2;
    if (grow === 1) continue;
    e.x = mid - w / 2; e.width = w;
    for (const a of elements) if (a.type === 'arrow' && a.points?.length > 1) {
      if (a.start?.id === e.id) { const d = (a.x - mid) * (grow - 1); a.x += d; a.points = a.points.map(([x, y], i) => (i ? [x - d, y] : [x, y])); }
      if (a.end?.id === e.id) { const [x, y] = a.points.at(-1); a.points = [...a.points.slice(0, -1), [x + (a.x + x - mid) * (grow - 1), y]]; }
    }
  }
}
// background: a colour, true for the drawing's own, or nothing for transparent. Pictures are put back in, so the file is complete.
export async function exportAs(kind, { scene, files, background = false }) {
  const elements = alive(scene), all = usedFiles(elements, { ...withData(scene.files), ...files }), full = { ...scene, elements, files: all };
  if (kind === 'excalidraw') return new Blob([JSON.stringify(full, null, 2)], { type: MIME });
  const own = scene.appState?.viewBackgroundColor || PAPER, paint = background === true ? own : background;
  const opts = { elements, files: all, exportPadding: 16, appState: { ...scene.appState, exportEmbedScene: true, exportBackground: !!paint, viewBackgroundColor: paint || own, frameRendering: frames } };
  if (kind === 'png') return exportToBlob({ ...opts, mimeType: 'image/png', getDimensions: (w, h) => ({ width: w * 2, height: h * 2, scale: 2 }) });
  if (kind === 'svg') {
    const s = await exportToSvg(opts), inside = [...s.querySelector('metadata').childNodes].find((n) => n.nodeType === 3);
    inside.data = btoa(await pack(JSON.stringify(full))); // Excalidraw's own copy leaves out shapes it does not know
    return new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' });
  }
  throw new Error(`Cannot export as ${kind}`);
}
