// The drawing room: Excalidraw's own editor over the full window, with the icon packs. In here Excalidraw owns the view, the menus and the keys.
// A diagram has endless paper that hides the board. Butter paper (`film`) has none: the board shows through and moves along, there is only as much
// room as the sheet has, three pens and no pictures. Like studio.js this file never reads or writes files.
import { createElement as h, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Excalidraw, MainMenu, Sidebar, convertToExcalidrawElements, exportToCanvas, hashElementsVersion, restoreElements, serializeLibraryAsJSON } from '@excalidraw/excalidraw';
import { DEFAULTS, INK, alive, box, importFile, keeper, loadFonts, readable, still, svg, fallen, tidy, watch, withData } from './studio.js';
import { PACKS, skeleton } from './icons.mjs';
import { INKS, inked } from './inks.mjs';
import './room.css';

export { render, renderSvg, importFile, fromMermaid, exportAs } from './studio.js';

const LIB = 'application/vnd.excalidrawlib+json', MORE = 'https://libraries.excalidraw.com';
const STOCKS = { white: 'White', graph: 'Graph', kraft: 'Kraft' };
const uid = () => Math.random().toString(36).slice(2, 12);
const KEPT = ['currentItemStrokeColor', 'currentItemBackgroundColor', 'currentItemFillStyle', 'currentItemStrokeWidth', 'currentItemStrokeStyle', 'currentItemRoughness', 'currentItemOpacity',
  'currentItemFontFamily', 'currentItemFontSize', 'currentItemTextAlign', 'currentItemRoundness', 'currentItemArrowType', 'currentItemStartArrowhead', 'currentItemEndArrowhead', 'gridModeEnabled', 'objectsSnapModeEnabled'];

/* ---------- icons ---------- */
/** Reads an .excalidrawlib file, old or new kind. -> [{ id, name, elements }] */
export function readLibrary(text) {
  const d = JSON.parse(text), list = Array.isArray(d?.libraryItems) ? d.libraryItems : Array.isArray(d?.library) ? d.library.map((elements) => ({ elements })) : null;
  if (d?.type !== 'excalidrawlib' || !list) throw new Error('This is not an icon pack');
  return list.map((i) => ({ id: uid(), name: typeof i?.name === 'string' ? i.name.slice(0, 80) : '', elements: readable((Array.isArray(i?.elements) ? i.elements : []).filter((e) => e && !e.isDeleted)) })).filter((i) => i.elements.length);
}
let own = null; // our packs as real shapes, made the first time the panel opens
const ourPacks = () => (own ||= PACKS.map(({ name, items }) => ({ name, ours: true, items: Object.entries(items).map(([names, parts]) => {
  const [label, more = ''] = names.split('|'), id = uid();
  return { id, name: label, find: `${label} ${more}`.toLowerCase(), elements: convertToExcalidrawElements(skeleton(parts, id)) };
}) })));

function Icon({ it, put, drop }) {
  const ref = useRef(null);
  useEffect(() => { // drawn when it comes into view
    const seen = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      const c = await exportToCanvas({ elements: restoreElements(it.elements, null), files: null, exportPadding: 8, appState: { exportBackground: false }, getDimensions: (w, hh) => { const s = 104 / Math.max(w, hh, 60); return { width: w * s, height: hh * s, scale: s }; } }).catch(() => null);
      if (c) ref.current?.querySelector('i')?.replaceChildren(c);
    });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [it]);
  return h('button', { ref, type: 'button', className: 'room-icon', title: it.name || 'Icon', draggable: true, onClick: () => put(it),
    onDragStart: (e) => { e.dataTransfer.setData(LIB, serializeLibraryAsJSON([{ id: it.id, status: 'unpublished', created: 1, elements: it.elements }])); e.dataTransfer.effectAllowed = 'copy'; } },
  h('i'), it.name && h('span', null, it.name), drop && h('b', { title: 'Remove', role: 'button', onClick: (e) => { e.stopPropagation(); drop(it); } }, '×'));
}

/* ---------- the room ---------- */
// scene, files: the drawing. view: where to look first. on: { changed, done, stock, area, icons, copy, say, view, slide }.
// film = { rect }: butter paper, and the part of the drawing its sheet covers. on.view(view) is told when the drawing moves, so that the board can follow,
// and on.slide(e) gets a press beside the sheet.
// icons = { mine, packs }: what the owner added. Returns the same kind of thing as studio.js, without a sheet to stay on.
export async function open(host, { scene = null, files = {}, view, stock = 'white', area = false, tool = 'select', prefs = {}, icons = {}, wheelZoom = false, film = null, on = {} }) {
  await loadFonts();
  const el = document.createElement('div'), paper = document.createElement('div'), mount = document.createElement('div');
  el.className = film ? 'room over' : 'room'; paper.className = 'room-paper'; mount.className = 'room-mount'; el.append(...(film ? [] : [paper]), mount); host.append(el);

  let api, app = null, kept = null, open = true, keyNow, bounds, off = [], put = 0;
  const S = () => api.getAppState();
  const area_ = () => mount.querySelector('.excalidraw'), editor = () => mount.querySelector('textarea.excalidraw-wysiwyg');
  const listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); off.push(() => t.removeEventListener(type, fn, o)); };
  const selected = () => { const ids = S().selectedElementIds; return api.getSceneElements().filter((e) => ids[e.id]); };

  // a very small store: what our own buttons show
  let ui = { stock, area, nudge: false, picked: false, mine: icons.mine || [], packs: icons.packs || [] };
  const subs = new Set(), tell = (p) => { if (Object.keys(p).every((k) => ui[k] === p[k])) return; ui = { ...ui, ...p }; subs.forEach((f) => f()); };
  const useUi = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ui);

  /* the paper: endless, and it moves with the drawing */
  const dress = () => { paper.className = `room-paper on-${ui.stock}`; };
  function lay(x, y, z) {
    if (film) { on.view?.({ scrollX: x, scrollY: y, zoom: z }); return edge(x, y, z); }
    let g = 20 * z; while (g < 12) g *= 5; // the squares merge into bigger ones instead of turning grey
    paper.style.cssText = `--x:${(x * z).toFixed(2)}px;--y:${(y * z).toFixed(2)}px;--g:${g.toFixed(3)}px`;
  }

  /* a sheet with an end: what sticks out of it is faint */
  function edge(x = S().scrollX, y = S().scrollY, z = S().zoom.value) {
    const [X, Y, W, H] = film.rect, b = kept && studio.bounds(), out = !!b && (b[0] < X - 2 || b[1] < Y - 2 || b[2] > X + W + 2 || b[3] > Y + H + 2);
    el.classList.toggle('spill', out); if (out) for (const [k, v] of [['--rx', (X + x) * z], ['--ry', (Y + y) * z], ['--rw', W * z], ['--rh', H * z]]) el.style.setProperty(k, v.toFixed(1) + 'px');
  }
  const beside = (e) => { const r = el.getBoundingClientRect(), s = S(), z = s.zoom.value, x = (e.clientX - r.left) / z - s.scrollX, y = (e.clientY - r.top) / z - s.scrollY, [X, Y, W, H] = film.rect; return x < X || y < Y || x > X + W || y > Y + H; };
  if (film) listen(el, 'pointerdown', (e) => { // a new line cannot begin where there is no paper: such a press moves everything along
    if (!app || e.button || !(e.target instanceof HTMLCanvasElement) || !beside(e) || ['selection', 'hand', 'lasso', 'laser'].includes(S().activeTool.type) || S().multiElement) return;
    e.preventDefault(); e.stopImmediatePropagation(); on.slide?.(e);
  }, true);
  const fits = (elements) => (film ? inked(elements) : elements);

  /* icons */
  function insert(it) { // each a little further along, so ten clicks do not make one pile
    const n = put++ % 8, r = el.getBoundingClientRect();
    app.addElementsFromPasteOrLibrary({ elements: fits(it.elements), files: null, position: { clientX: r.left + (r.width - 320) / 2 + n * 34, clientY: r.top + r.height / 2 + n * 26 } });
    api.setActiveTool({ type: 'selection' });
  }
  const mineNow = (list) => { tell({ mine: list }); on.icons?.({ mine: list, packs: ui.packs }); };
  function packsNow(packs) { tell({ packs }); on.icons?.({ mine: ui.mine, packs }); }
  function addPack(name, items) {
    if (!items.length) return;
    packsNow([...ui.packs.filter((p) => p.name !== name), { name, items }]);
  }
  async function takePack(file) { addPack(file.name.replace(/\.excalidrawlib$/i, ''), readLibrary(await file.text())); }
  function keepSelection() {
    const ids = new Set(selected().map((e) => e.id)), list = api.getSceneElements().filter((e) => ids.has(e.id) || ids.has(e.containerId) || ids.has(e.frameId));
    if (list.length) mineNow([{ id: uid(), name: '', elements: structuredClone(list) }, ...ui.mine]);
  }
  function Icons() {
    const { mine, packs, picked } = useUi(), [q, setQ] = useState(''), [shut, setShut] = useState({}), file = useRef(null);
    const want = q.trim().toLowerCase(), hit = (p, i) => !want || (i.find || i.name || '').toLowerCase().includes(want) || p.name.toLowerCase().includes(want);
    const all = [...(mine.length ? [{ name: 'Yours', items: mine, mine: true }] : []), ...packs, ...ourPacks()].map((p) => ({ ...p, items: p.items.filter((i) => hit(p, i)) })).filter((p) => p.items.length);
    return h('div', { className: 'room-icons' },
      h('input', { value: q, placeholder: 'Find an icon', spellCheck: false, onChange: (e) => setQ(e.target.value), onKeyDown: (e) => { e.stopPropagation(); if (e.key === 'Escape') { if (q) setQ(''); else area_()?.focus(); } } }),
      h('div', { className: 'room-packs' }, all.map((p) => h('section', { key: p.name },
        h('header', { onClick: () => setShut({ ...shut, [p.name]: !shut[p.name] }), className: shut[p.name] && !want ? 'shut' : '' }, p.name, h('small', null, p.items.length),
          !p.ours && !p.mine && h('b', { title: 'Remove this pack', role: 'button', onClick: (e) => { e.stopPropagation(); packsNow(packs.filter((x) => x.name !== p.name)); } }, '×')),
        (!shut[p.name] || want) && h('div', null, p.items.map((i) => h(Icon, { key: i.id, it: i, put: insert, drop: p.mine && ((x) => mineNow(mine.filter((m) => m.id !== x.id))) }))))),
      !all.length && h('p', null, 'Nothing by that name.')),
      h('footer', null,
        h('button', { type: 'button', disabled: !picked, title: 'Keeps the selected shapes as an icon of your own', onClick: keepSelection }, 'Save icon'),
        h('button', { type: 'button', title: 'An .excalidrawlib file', onClick: () => file.current.click() }, 'Add a pack'),
        h('button', { type: 'button', title: 'Opens libraries.excalidraw.com in your browser', onClick: () => window.open(MORE, '_blank', 'noopener') }, 'Find more'),
        h('input', { ref: file, type: 'file', accept: '.excalidrawlib', multiple: true, hidden: true, onChange: async (e) => { for (const f of [...e.target.files]) await takePack(f).catch(() => on.say?.(`${f.name} is not an icon pack.`)); } })));
  }

  /* our own buttons */
  const iconsOpen = () => S().openSidebar?.name === 'icons';
  function Corner({ shown }) {
    const { nudge } = useUi();
    return h('div', { className: 'room-corner' },
      h('button', { type: 'button', className: 'room-btn' + (shown ? ' on' : ''), 'data-icons': '', title: 'Icon packs', onClick: () => api.toggleSidebar({ name: 'icons' }) },
        h('svg', { viewBox: '0 0 24 24' }, h('path', { d: 'M4 4h6.5v6.5H4zM17 4l3.6 6.5h-7.2zM4 13.5h6.5V20H4z' }), h('circle', { cx: 17, cy: 16.8, r: 3.4 })), 'Icons'),
      h('button', { type: 'button', className: 'room-btn go' + (nudge ? ' nudge' : ''), 'data-add': 'done', title: 'Back to the board (Ctrl+Enter)', onClick: () => on.done?.() }, nudge ? 'Esc again' : 'Done'));
  }
  function Menu() {
    const u = useUi();
    if (film) return h(MainMenu, null, h(MainMenu.DefaultItems.SearchMenu), h(MainMenu.Item, { onSelect: () => on.copy?.() }, 'Save a copy…'), h(MainMenu.DefaultItems.Help), h(MainMenu.DefaultItems.ClearCanvas));
    return h(MainMenu, null,
      h(MainMenu.ItemCustom, { className: 'room-stocks' }, h('span', null, 'Paper'), Object.entries(STOCKS).map(([k, n]) => h('button', { key: k, type: 'button', title: n, 'data-stock': k, className: `stock-${k}${u.stock === k ? ' on' : ''}`, onClick: () => { tell({ stock: k }); dress(); on.stock?.(k); } }))),
      h(MainMenu.Separator),
      h(MainMenu.Item, { selected: !u.area, onSelect: () => { tell({ area: false }); on.area?.(null); } }, 'Show all of it on the board'),
      h(MainMenu.Item, { selected: u.area, disabled: !u.picked, onSelect: () => { const b = box(selected()); if (b) { tell({ area: true }); on.area?.(b); } } }, 'Show only what’s selected'),
      h(MainMenu.Separator),
      h(MainMenu.DefaultItems.SearchMenu), h(MainMenu.Item, { onSelect: () => on.copy?.() }, 'Save a copy…'), h(MainMenu.DefaultItems.Help), h(MainMenu.DefaultItems.ClearCanvas));
  }
  /** The three pens, in the place of Excalidraw's own colours. */
  function Pens({ elements, appState, updateData, title, prop, now }) {
    const ids = appState.selectedElementIds, all = elements.filter((e) => ids[e.id] && !e.isDeleted && e.type !== 'frame').map((e) => e[prop]), same = all.every((c) => c === all[0]), at = all.length ? same && all[0] : appState[now];
    return h('div', { className: 'room-pens' }, h('h3', null, title), h('div', null, [...(prop === 'backgroundColor' ? [['None', 'transparent']] : []), ...Object.entries(INKS)].map(([name, c]) => h('button', { key: c, type: 'button', title: name, 'data-pen': name, className: (c === at ? 'on ' : '') + (c === 'transparent' ? 'none' : ''), style: { '--c': c }, onClick: () => updateData({ [now]: c }) }))));
  }
  function takePens() {
    for (const [name, title, prop, now] of [['changeStrokeColor', 'Pen', 'strokeColor', 'currentItemStrokeColor'], ['changeBackgroundColor', 'Fill', 'backgroundColor', 'currentItemBackgroundColor']])
      app.actionManager.registerAction({ ...app.actionManager.actions[name], PanelComponent: (p) => h(Pens, { ...p, title, prop, now }) });
  }
  function Room() {
    const inside = useMemo(() => [h(Menu, { key: 'm' }), h(Sidebar, { key: 'i', name: 'icons', docked: true, className: 'room-side' }, h(Sidebar.Header, null, h('strong', null, 'Icons')), h(Icons))], []);
    return h(Excalidraw, props, inside);
  }

  /* what the board would otherwise do, or what Excalidraw would do to a file of ours */
  const mine = (e) => host.contains(e.target) || e.target === document.body || e.target === document;
  const isField = (t) => t?.matches?.('input,textarea,[contenteditable=true]');
  listen(window, 'keydown', (e) => {
    if (film && open && mine(e) && !isField(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey && /^[sgi]$/i.test(e.key)) return e.stopImmediatePropagation(); // they open the colours it does not have
    if (!open || !mine(e) || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 's' || k === 'o' || (k === 'e' && e.shiftKey)) { e.preventDefault(); e.stopImmediatePropagation(); if (k === 's') on.saveNow?.(); } // it is saved all the time
  }, true);
  for (const type of ['copy', 'cut']) listen(window, type, (e) => { if (!isField(document.activeElement) && !selected().length) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // or the clipboard would be emptied
  listen(window, 'paste', (e) => {
    if (isField(document.activeElement) || !mine(e)) return;
    e.stopImmediatePropagation(); e.preventDefault(); paste(e.clipboardData);
  }, true);
  const nopics = () => on.say?.('Butter paper takes lines and words, no pictures. Put the picture on the board, and the butter paper over it.');
  /** Shapes that were copied somewhere else, in the pens of butter paper. */
  function penned(text) { try { const d = JSON.parse(text); return Array.isArray(d?.elements) ? JSON.stringify({ ...d, elements: inked(d.elements), files: {} }) : text; } catch { return text; } }
  function paste(data, at) {
    const p = app.lastViewportPosition, text = data.getData('text/plain'), clean = new DataTransfer(); // without the web page version: pictures in it would be fetched from the web
    area_()?.focus({ preventScroll: true });
    if (at) [p.x, p.y] = at; else if (!(document.elementFromPoint(p.x, p.y) instanceof HTMLCanvasElement)) { const r = el.getBoundingClientRect(); p.x = r.left + r.width / 2; p.y = r.top + r.height / 2; }
    for (const f of data.files) if (!film || !f.type.startsWith('image/')) clean.items.add(f); else nopics();
    if (text) clean.setData('text/plain', film ? penned(tidy(text)) : tidy(text));
    if (film && !clean.items.length) return undefined;
    return app.pasteFromClipboard(new ClipboardEvent('paste', { clipboardData: clean }));
  }
  listen(window, 'drop', (e) => {
    const icon = e.dataTransfer.getData(LIB); if (!mine(e) || (icon && !film)) return; // an icon: Excalidraw knows what to do
    if (icon) { e.stopImmediatePropagation(); e.preventDefault(); for (const i of readLibrary(icon)) app.addElementsFromPasteOrLibrary({ elements: inked(i.elements), files: null, position: { clientX: e.clientX, clientY: e.clientY } }); return; }
    e.stopImmediatePropagation(); e.preventDefault(); drop([...e.dataTransfer.files], e.dataTransfer.getData('text/plain'), e.clientX, e.clientY);
  }, true);
  async function drop(list, text, cx, cy) {
    for (const f of list) {
      if (/\.excalidrawlib$/i.test(f.name)) { await takePack(f).then(() => api.toggleSidebar({ name: 'icons', force: true }), () => on.say?.(`${f.name} is not an icon pack.`)); continue; }
      const found = await importFile(f).then((l) => l.at(-1), () => null); // Excalidraw itself would replace our drawing with it
      if (!open) return;
      if (found) { app.addElementsFromPasteOrLibrary({ elements: fits(readable(found.scene.elements)), files: film ? null : withData(found.files), position: { clientX: cx, clientY: cy } }); continue; }
      if (!f.type.startsWith('image/')) continue;
      if (film) { nopics(); continue; }
      const one = new DataTransfer(); one.items.add(f); await paste(one, [cx, cy]);
    }
    if (!list.length && text) { const one = new DataTransfer(); one.setData('text/plain', text); paste(one, [cx, cy]); }
  }
  if (wheelZoom) listen(window, 'wheel', (e) => { if (e.target instanceof HTMLCanvasElement && !e.shiftKey) Object.defineProperty(e, 'ctrlKey', { value: true }); }, { capture: true, passive: true });

  function onChange(all, s) {
    tell({ picked: Object.keys(s.selectedElementIds).length > 0 });
    const k = hashElementsVersion(all);
    if (k !== keyNow) { keyNow = k; bounds = undefined; if (film) edge(); on.changed?.(); }
  }
  function endTyping() { const ta = editor(); if (ta) flushSync(() => ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))); }

  const start = { zoom: { value: view.zoom }, scrollX: view.scrollX, scrollY: view.scrollY };
  let ready = null;
  const props = {
    initialData: {
      elements: structuredClone(readable(alive(scene))), files: { ...withData(scene?.files), ...files },
      appState: { ...DEFAULTS, currentItemRoundness: 'round', currentItemStrokeColor: INK[stock] || INK.white, ...prefs, ...start, viewBackgroundColor: 'transparent' },
    },
    excalidrawAPI: (a) => { api = a; }, theme: 'light', langCode: 'en', name: film ? 'Butter paper' : 'Diagram', aiEnabled: false, isCollaborating: false, validateEmbeddable: false,
    handleKeyboardGlobally: true, autoFocus: true, detectScroll: false,
    UIOptions: { tools: { image: !film }, canvasActions: { changeViewBackgroundColor: false, export: false, loadScene: false, saveToActiveFile: false, saveAsImage: false, toggleTheme: false } },
    renderTopRightUI: (mobile, s) => h(Corner, { shown: s.openSidebar?.name === 'icons' }),
    onScrollChange: (x, y, z) => lay(x, y, z.value),
    onLibraryChange: (items) => { // 'Add to library' in Excalidraw's own menu ends up with your icons too
      if (!ready || !items.length) return;
      mineNow([...items.map((i) => ({ id: uid(), name: i.name || '', elements: structuredClone(i.elements) })), ...ui.mine]);
      queueMicrotask(() => api?.updateLibrary({ libraryItems: [], merge: false }));
    },
    onLinkOpen(e, ev) { ev.preventDefault(); if (/^https?:/.test(e.link)) window.open(e.link, '_blank', 'noopener'); },
    onChange: (all, s) => { if (ready === true) onChange(all, s); else if (!s.isLoading) ready?.(); },
  };
  const root = createRoot(mount), page = document.documentElement, dir = page.getAttribute('dir');
  function close() {
    if (!open) return;
    if (app && area_()) { endTyping(); flushSync(() => app.maybeCleanupAfterMissingPointerUp(null)); }
    open = false; off.forEach((f) => f());
    const canvases = [...mount.querySelectorAll('canvas')];
    root.unmount(); el.remove(); app = api = null;
    for (const c of canvases) c.width = c.height = 0;
    document.querySelectorAll('body > .excalidraw-tooltip, body > .excalidraw-modal-container').forEach((e) => e.remove());
  }
  const studio = {
    on, close, takePack,
    flush({ keepTyping = false } = {}) { if (!area_()) throw fallen(); if (!keepTyping) endTyping(); return kept.pack(); },
    bounds: () => (bounds === undefined ? (bounds = box(kept.solid())) : bounds),
    still: (r, px) => still(kept.solid(), api.getFiles(), r, px),
    svg: (r) => svg(kept.solid(), api.getFiles(), r),
    focus: () => (editor() || area_())?.focus({ preventScroll: true }),
    /** For butter paper: the board has moved, or the sheet was enlarged. */
    setView(v) { const s = S(); if (Math.abs(s.scrollX - v.scrollX) + Math.abs(s.scrollY - v.scrollY) > .01 || Math.abs(s.zoom.value / v.zoom - 1) > 1e-6) flushSync(() => api.updateScene({ appState: { scrollX: v.scrollX, scrollY: v.scrollY, zoom: { value: v.zoom } } })); },
    setRect(r) { film.rect = r; edge(); },
    view: () => { const s = S(); return { scrollX: s.scrollX, scrollY: s.scrollY, zoom: s.zoom.value }; },
    prefs: () => { const s = S(); return Object.fromEntries(KEPT.map((k) => [k, s[k]])); },
    nudge: (v) => tell({ nudge: v }),
    /** What Esc means now: 'busy' (Excalidraw has a use for it), 'let go' (it did: the selection is dropped) or 'idle'. */
    escape() {
      const s = S(), quiet = s.activeTool.type === 'selection' && !editor() && !isField(document.activeElement)
        && !['openDialog', 'openMenu', 'openPopup', 'contextMenu', 'multiElement', 'newElement', 'editingTextElement', 'editingLinearElement', 'croppingElementId', 'editingGroupId', 'errorMessage'].some((k) => s[k])
        && !s.pasteDialog.shown && !document.querySelector('.room [data-radix-popper-content-wrapper], .room .dropdown-menu, .excalidraw-modal-container .Modal');
      if (!quiet) return 'busy';
      if (!Object.keys(s.selectedElementIds).length) return 'idle';
      api.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {}, selectedLinearElement: null } }); // Excalidraw itself would keep it
      return 'let go';
    },
  };
  try {
    if (!film) { dress(); lay(view.scrollX, view.scrollY, view.zoom); }
    await new Promise((ok, no) => {
      const late = setTimeout(() => no(new Error('The drawing room did not start')), 10000);
      ready = () => { ready = null; clearTimeout(late); ok(); };
      flushSync(() => root.render(h(Room)));
    });
    if (dir === null) page.removeAttribute('dir');
    // Adding icons and pasted things is not in the public interface, but every action is handed the app itself.
    api.registerAction({ name: 'corkboard', label: '', trackEvent: false, perform: () => false, keyTest: (e, s, all, a) => { app = a; return false; } });
    area_().dispatchEvent(new KeyboardEvent('keydown', { key: 'F24', bubbles: true }));
    if (!app) throw new Error('This version of Excalidraw is not supported');
    if (film) takePens();
    kept = keeper(api, scene); keyNow = hashElementsVersion(api.getSceneElementsIncludingDeleted()); ready = true;
    if (tool !== 'select') api.setActiveTool({ type: tool });
  } catch (e) { close(); throw e; }
  if (film) edge();
  off.push(watch(mount, () => open && on.fallen?.()));
  return studio;
}
