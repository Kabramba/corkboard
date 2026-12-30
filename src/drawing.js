// Drawing paper on the board, and what happens while a sheet is open. Butter paper is drawn on where it lies (studio.js);
// a diagram grows to the full window, with endless paper (room.js), and shrinks back to a sheet that shows it.
// On the board a drawing is a picture. Excalidraw is loaded the first time a sheet is opened, never before.
import { toStudio, enlarge, resizeSheet, fitSheet, spills, mend, placed, heightOf, flaky } from './sheet.mjs';
import { settings } from './desk.js';
import { isFrozen } from './mode.js';
import { isExcalidrawJson, isExcalidrawPng, isExcalidrawSvg, isExcalidrawClipboard, mermaidText } from './sniff.mjs';

const FALLBACK = 'Drawing: open this board in Corkboard 2 to see it.'; // what 1.2.0 shows
const STILL = 1680; // longest side of the picture on the board, in pixels
const SOON = 1000, LATEST = 3000; // a draft is written this long after the last change, and at least this often
const PAPER = { white: '#fdfcf7', graph: '#fbfcf8', kraft: '#d9b98c', butter: '#f7f0dc' };
const LIMIT = 90; // smallest sheet of butter paper
const STOCKS = { white: 'White', graph: 'Graph', kraft: 'Kraft' };

const ICON = {
  select: '<path d="M6 4l12 7-5.4 1.6L10 18z"/>', box: '<rect x="4" y="6" width="16" height="12" rx="2"/>',
  diamond: '<path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>', circle: '<ellipse cx="12" cy="12" rx="8.5" ry="7"/>',
  arrow: '<path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5"/>', line: '<path d="M4 17L20 7"/>',
  pencil: '<path d="M5 19l1-4L16.5 4.5l3 3L9 18z"/>', text: '<path d="M5 6h14M12 6v13"/>',
  eraser: '<path d="M8.5 19L4 14.5 14 4.5l6 6L11.5 19zM9 9.5l6 6"/>', done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const svg = (name) => `<svg class="ic" viewBox="0 0 24 24">${ICON[name]}</svg>`;
const TOOLS = [['select', 'Select'], ['box', 'Box'], ['diamond', 'Diamond'], ['circle', 'Circle'], ['arrow', 'Arrow'], ['line', 'Line'], ['pencil', 'Pencil'], ['text', 'Text'], ['eraser', 'Eraser']];
const STROKES = ['#1e1e1e', '#e03131', '#2f9e44', '#1971c2', '#f08c00', '#ffffff'], FILLS = ['transparent', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#ffec99', '#ffffff'], WIDTHS = [1, 2, 4];

const enc = new TextEncoder();
const sha20 = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))].slice(0, 10).map((b) => b.toString(16).padStart(2, '0')).join('');
const blobOf = (canvas, type, q) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be made.'))), type, q));
const within = (p, ms) => (ms ? Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('late')), ms))]) : p);
const dataUrl = (bytes, mime) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(new Blob([bytes], { type: mime })); });
const PLAIN = /^(#[0-9a-f]{3,8}|[a-z]{3,30}|rgba?\([\d., %]{3,40}\))$/i; // a colour and nothing else: it comes from files
const inline = (files) => Object.fromEntries(Object.entries(files || {}).filter(([, f]) => /^data:/i.test(f?.dataURL || ''))); // pictures that are in the file itself, never an address
const bytesOf = async (url) => new Uint8Array(await (await fetch(url)).arrayBuffer());

export function initDrawing(board) {
  const call = async (what, ...a) => { const r = await board.vault.draw(board.dir(), what, ...a); if (r.error) throw new Error(r.error); return r.value; };
  let lib = null, ses = null, lastTool = { sheet: 'box', butter: 'pencil' }, style = { stroke: STROKES[0], fill: FILLS[0], width: 2 };
  const studioLib = () => (lib ||= import('./studio.js').catch((e) => { lib = null; throw e; }));
  let roomP = null; const roomLib = () => (roomP ||= import('./room.js').catch((e) => { roomP = null; throw e; }));
  const warm = () => { studioLib().catch(() => {}); roomLib().catch(() => {}); }; // while the pointer is on its way
  const views = new Map(); // where each diagram was last looked at, until the app closes
  let prefs = {}; // the pens and colours last used in the room
  const item = () => ses && board.byId(ses.id);
  const lies = (it) => { const [l, t, w, h] = placed(it); return `left:${l}%;top:${t}%;width:${w}%;height:${h}%`; }; // where its picture lies on the sheet
  const url = (name, ext) => board.esc(`${board.url()}/drawings/${name}.${ext}`);
  const mine = (it) => it.type === 'drawing' && !board.strange(it);

  /* ---------- the paper on the board ---------- */
  board.types.drawing = {
    format: 1, sticksTo: true, tilt: 2, mend, height: (it) => heightOf(it),
    belongs: (it) => it.stock === 'butter',
    left: (it) => { if (peek === it.id) lift(it, false); },
    resize: (e, it, el) => { if (it.stock !== 'butter') return false; stretch(e, it, el); return true; },
    cls: (it) => (ses?.id === it.id ? (ses.room ? 'away ' : 'open ') + (ses.studio ? 'drawing-now ' : '') : '') + (peek === it.id ? 'peek ' : '') + 'on-' + (PAPER[it.stock] ? it.stock : 'white'),
    body: (it) => {
      const note = it.recovered ? '<button class="note" data-note title="Hide this">Unsaved work recovered</button>' : '';
      return `<div class="drawn" style="aspect-ratio:${+it.rect[2]} / ${+it.rect[3]}">${it.still ? `<img class="still" draggable="false" style="${lies(it)}" src="${url(it.still, 'webp')}">` : ''}</div>${note}`;
    },
    drawn: (el, it) => {
      if (it.stock === 'butter') el.querySelector('.paper').style.clipPath = flaky(it.seed, it.w, heightOf(it));
      const im = el.querySelector('.still');
      if (im) im.onerror = () => { im.remove(); it.stale = true; restill(); };
      el.querySelector('[data-note]')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); delete it.recovered; board.refresh(it); board.commit(); });
      soonSharp();
    },
    bar: (it) => (it.stock !== 'butter' && setTimeout(warm, 60), `<button data-act="draw">${it.stock === 'butter' ? 'Draw' : 'Open'}</button><i class="sep"></i>`)
      + (it.stock === 'butter' ? `<button data-act="lift" class="${peek === it.id ? 'on' : ''}" title="See what is underneath">Lift</button>` : Object.entries(STOCKS).map(([k, n]) => `<button class="swatch stock-${k}${it.stock === k ? ' on' : ''}" data-act="stock" data-v="${k}" style="--c:${PAPER[k]}" title="${n}"></button>`).join(''))
      + (it.over ? '<i class="sep"></i><button data-act="enlarge" title="There is more in this drawing than the sheet shows">Show all</button>' : '') + (it.src ? '<i class="sep"></i><button data-act="export" title="As a picture or an Excalidraw file">Save a copy</button>' : '') + '<i class="sep"></i>',
    act: (it, b) => {
      const { act, v } = b.dataset;
      if (act === 'draw') open(it);
      else if (act === 'export') exportCopy(it);
      else if (act === 'lift') { lift(it, peek !== it.id); board.select(it.id); }
      else if (act === 'stock') { it.stock = v; board.refresh(it); board.select(it.id); board.commit(); }
      else if (act === 'enlarge') { Object.assign(it, it.stock === 'butter' ? enlarge(it, it.over) : fitSheet(it, it.over)); delete it.over; delete it.crop; it.stale = true; board.refresh(it); board.select(it.id); board.commit(); restill(); }
      else return false;
      return true;
    },
    open: (it) => open(it),
    copied: (c) => { delete c.recovered; },
  };

  // Zoomed in past what the still can show, a sheet at rest gets its vector picture on top.
  let sharpT = 0;
  const soonSharp = () => { clearTimeout(sharpT); sharpT = setTimeout(sharpen, 60); };
  function sharpen() {
    const V = board.V(), [sw, sh] = board.size(), px = V.s * devicePixelRatio;
    for (const it of board.S().items) {
      if (!mine(it) || !it.sharp || !it.still) continue;
      const box = board.els.get(it.id)?.querySelector('.drawn'); if (!box) continue;
      const h = heightOf(it), x = V.x + it.x * V.s, y = V.y + it.y * V.s;
      const want = !it.stale && it.w * px > STILL * 1.05 * Math.min(1, it.rect[2] / it.rect[3]) && x < sw && y < sh && x + it.w * V.s > 0 && y + h * V.s > 0;
      const has = box.querySelector('.sharp');
      if (want && !has) {
        const im = new Image(); im.className = 'sharp'; im.draggable = false; im.style.cssText = lies(it); im.src = url(it.sharp, 'svg');
        im.decode().then(() => { if (box.isConnected && !box.querySelector('.sharp')) box.append(im); }).catch(() => {});
      } else if (!want && has) has.remove();
    }
  }
  board.onRest(soonSharp);
  board.onReset(() => restill()); // undo can bring back a sheet from before its picture was made

  /* ---------- files ---------- */
  // Pictures inside a drawing are stored once, outside it. -> the scene as it is written to disk
  async function lighten(scene, files, kept) {
    const out = { ...scene, files: {} };
    for (const [id, f] of Object.entries({ ...scene.files, ...inline(files) })) {
      let stored = f.stored || kept?.get(id);
      if (!stored && /^data:/i.test(f.dataURL || '')) { stored = await call('putFile', f.mimeType, await bytesOf(f.dataURL)); kept?.set(id, stored); }
      out.files[id] = { id, mimeType: f.mimeType, created: f.created, stored };
    }
    return out;
  }
  async function readScene(src) { // -> { scene, files } or null when it is gone or cannot be read
    const got = await call('read', 'excalidraw', src).catch(() => null); if (!got) return null;
    let scene; try { scene = JSON.parse(new TextDecoder().decode(got.damaged ? got.bytes : got)); } catch { return null; }
    if (!Array.isArray(scene?.elements)) return null;
    const files = {};
    for (const [id, f] of Object.entries(scene.files || {})) {
      if (f.dataURL && !/^data:/i.test(f.dataURL)) continue;
      const raw = f.dataURL ? null : await call('readFile', f.stored).catch(() => null), b = raw?.damaged ? raw.bytes : raw;
      if (f.dataURL || b) files[id] = { id, mimeType: f.mimeType, created: f.created, dataURL: f.dataURL || await dataUrl(b, f.mimeType) };
    }
    return { scene, files, changed: !!got.damaged };
  }
  async function putPictures(it, canvas, vector) { // -> what to put on the paper
    const still = await call('put', 'webp', new Uint8Array(await (await blobOf(canvas, 'image/webp', 0.92)).arrayBuffer()));
    const sharp = vector ? await call('put', 'svg', enc.encode(vector)) : null;
    const k = Math.min(1, 900 / canvas.width), c = document.createElement('canvas'); // 1.2.0 knows only JPEGs
    c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
    const g = c.getContext('2d'); g.fillStyle = PAPER[it.stock] || PAPER.white; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0, c.width, c.height);
    return { still, sharp, shown: [...it.rect], ...(await board.putAsset(c)), ar: +(it.rect[3] / it.rect[2]).toFixed(4) };
  }
  // Makes missing or outdated pictures again, one at a time, when nothing else is going on.
  let stillT = 0, stilling = false;
  const failed = new Set();
  const restill = () => { clearTimeout(stillT); stillT = setTimeout(makeStills, 700); };
  async function makeStills() {
    if (stilling || ses || board.mode() !== 'board') return;
    const it = board.S().items.find((i) => mine(i) && !failed.has(i.src) && i.src && (i.stale || !i.still)); if (!it) return;
    stilling = true;
    const { src } = it, rect = [...it.rect];
    try {
      const got = await readScene(src); if (!got) throw new Error('missing');
      const L = await studioLib(), args = { ...got, rect }, pics = await putPictures({ ...it, rect }, await L.render({ ...args, px: STILL }), await L.renderSvg(args).catch(() => null));
      board.amend((i) => mine(i) && i.src === src && String(i.rect) === String(rect) && (i.stale || !i.still), (i) => { Object.assign(i, pics); delete i.stale; });
      for (const i of board.S().items) if (mine(i) && i.still === pics.still) board.refresh(i);
    } catch (e) { failed.add(src); console.warn('no picture for', src, e); }
    stilling = false; restill();
  }

  /* ---------- a new sheet ---------- */
  let peek = null; // the sheet of butter paper that is lifted for a look underneath
  function lift(it, on) { peek = on ? it.id : null; board.els.get(it.id)?.classList.toggle('peek', on); }
  function stretch(e, it, el) { // butter paper gets bigger or smaller; what is traced stays exactly where it is
    const w0 = it.w, h0 = heightOf(it), sx = e.clientX, sy = e.clientY, first = { ...it, f: it.f };
    let moved = false;
    board.drag(e, (ev) => {
      moved = true;
      const s = board.V().s, w = Math.max(LIMIT, w0 + (ev.clientX - sx) / s), h = Math.max(LIMIT, h0 + (ev.clientY - sy) / s);
      Object.assign(it, resizeSheet(first, w, h)); if (it.still) it.shown ||= first.rect;
      board.refresh(it);
    }, () => { if (moved) { if (it.src) it.stale = true; board.commit(); restill(); } });
  }
  const tape = (w, h) => [-1, 1].map((side) => ({ id: board.uid(), k: 'tape', x: side < 0 ? 15 / w : 1 - 15 / w, y: 14 / h, c: 4, r: 38 * side, l: 74 }));
  /** Butter paper is rolled out by dragging; a click gives a standard sheet. */
  let rolling = false;
  function roll(on = !rolling) {
    rolling = on; document.body.classList.toggle('rolling', on); dock.querySelector('[data-add=diagram]')?.classList.toggle('on', on);
    if (on) board.select(null);
  }
  board.onGrab((e) => {
    if (!rolling) return false;
    e.preventDefault();
    const a = board.toWorld(e.clientX, e.clientY), ghost = document.createElement('div'); ghost.className = 'rollout';
    let box = null;
    document.querySelector('#items').append(ghost);
    const show = (ev) => {
      const b = board.toWorld(ev.clientX, ev.clientY), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
      box = Math.max(w, h) * board.V().s < 14 ? null : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(LIMIT, w), Math.max(LIMIT, h)];
      ghost.style.cssText = box ? `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px` : 'display:none';
    };
    board.drag(e, show, (ev) => {
      ghost.remove(); roll(false);
      if (ev?.type === 'pointercancel') return;
      const [x, y, w, h] = (box || [a[0] - 260, a[1] - 190, 520, 380]).map(Math.round);
      const it = add('butter', { size: [w, h], props: { rot: 0, f: tape(w, h) } }, [x + w / 2, y + h / 2]);
      board.saveNow(); open(it);
    });
    return true;
  });
  board.onKey((e) => { if (!rolling || e.key !== 'Escape') return false; roll(false); return true; });
  board.onMode((now) => { if (now !== 'board' && rolling) roll(false); });

  function add(stock, o = {}, pos) {
    const [W, H] = o.size || [560, 400], c = pos || board.toWorld(board.size()[0] / 2, board.size()[1] / 2 - 40);
    return board.addItem('drawing', { format: 1, stock, text: FALLBACK, w: W, rect: [0, 0, W, H], ar: +(H / W).toFixed(4), src: null, still: null, ...o.props }, [c[0], c[1] - H / 2 + 30]);
  }

  /* ---------- drawings from elsewhere, and copies for elsewhere ---------- */
  async function place(list, pos, more = {}) { // one sheet for each drawing, side by side
    let n = 0;
    for (const d of list) {
      const b = d.bounds || [0, 0, 200, 140], pad = 24, rect = [Math.floor(b[0] - pad), Math.floor(b[1] - pad), Math.ceil(b[2] - b[0] + 2 * pad), Math.ceil(b[3] - b[1] + 2 * pad)];
      const k = Math.min(1, 900 / rect[2], 900 / rect[3]), src = await call('put', 'excalidraw', enc.encode(JSON.stringify(await lighten(d.scene, d.files))));
      const c = pos || board.toWorld(board.size()[0] / 2, board.size()[1] / 2 - 40);
      mend(add('white', { size: [rect[2] * k, rect[3] * k], props: { src, rect, stale: true, ...more } }, [c[0] + n * 60, c[1] + n * 40])); n++;
    }
    restill();
    return n > 0;
  }
  /** A drawing taken straight from a board's folder names its pictures instead of holding them. */
  async function findPictures(list, raw) {
    let lost = 0;
    for (const [id, f] of Object.entries(raw?.files || {})) {
      if (typeof f?.stored !== 'string' || f.dataURL) continue;
      const here = await call('readFile', f.stored).catch(() => null);
      for (const d of list) if (d.scene.elements.some((e) => e.fileId === id)) { if (here) d.scene.files = { ...d.scene.files, [id]: { id, mimeType: f.mimeType, created: f.created, stored: f.stored } }; else lost++; }
    }
    return lost;
  }
  async function takeFile(file, pos, from) {
    if (/\.excalidrawlib$/i.test(file.name)) {
      try {
        const items = (await roomLib()).readLibrary(await file.text()), name = file.name.replace(/\.excalidrawlib$/i, ''), have = await icons();
        await keepIcons({ ...have, packs: [...have.packs.filter((p) => p.name !== name), { name, items }] });
        board.toast(`${items.length} icons added. Open a diagram and press Icons to use them.`);
      } catch (e) { console.warn(e); board.toast(`${file.name} is not an icon pack.`); }
      return true;
    }
    const named = /\.excalidraw(\.(png|svg))?$/i.test(file.name), picture = /\.(png|svg)$/i.test(file.name) || /^image\/(png|svg)/.test(file.type);
    if (!named && !picture && !/\.json$/i.test(file.name)) return false;
    if (!named) { // look inside: Excalidraw can hide the drawing in an ordinary picture
      if (/png/i.test(file.type || file.name)) { if (!isExcalidrawPng(new Uint8Array(await file.arrayBuffer()))) return false; }
      else { const t = await file.text(); if (!isExcalidrawSvg(t) && !isExcalidrawJson(t)) return false; }
    }
    try {
      const list = await (await studioLib()).importFile(file);
      for (const d of list) d.files = inline(d.files);
      const raw = await file.text().then(JSON.parse).catch(() => null), lost = raw ? await findPictures(list, raw) : 0;
      const put = await place(list.length > 1 ? await choose(file.name, list) : list, pos, from);
      if (lost) board.toast('Some pictures in this drawing are kept elsewhere and could not be found.');
      return put || list.length > 1;
    } catch (e) {
      console.warn('not a drawing after all:', e);
      if (picture) return false; // still a picture, then
      board.toast(`${file.name} could not be read as a drawing.`); return true;
    }
  }
  const takesText = (t) => isExcalidrawClipboard(t) || !!mermaidText(t);
  const takeText = (t) => board.arriving(landText(t));
  async function landText(t) {
    try {
      const L = await studioLib(), m = mermaidText(t);
      const list = m ? await L.fromMermaid(m) : await L.importFile(new Blob([t], { type: 'application/json' }));
      for (const d of list) d.files = inline(d.files);
      return await place(list);
    } catch (e) { console.warn('pasted as text instead:', e); return false; }
  }
  /** A drawing with frames can come in as separate sheets, one for each frame. */
  function choose(name, list) {
    return new Promise((res) => {
      const { modal, esc } = board, on = new Set();
      modal.innerHTML = `<div class="sheet"><header>Tear sheets out of ${esc(name)}<small>Click the ones you want on the board</small></header>
        <div class="pages wide"></div><footer><button data-x>Cancel</button><button class="go" disabled>Tear out</button></footer></div>`;
      modal.hidden = false;
      const grid = modal.querySelector('.pages'), go = modal.querySelector('.go'), end = (v) => { modal.hidden = true; modal.innerHTML = ''; res(v); };
      list.forEach(async (d, i) => {
        const pg = document.createElement('div'), label = document.createElement('span'); pg.className = 'pg'; label.textContent = d.name; pg.append(label); grid.append(pg);
        pg.onclick = () => { if (!on.delete(i)) on.add(i); pg.classList.toggle('on', on.has(i)); go.disabled = !on.size; };
        const [x, y, X, Y] = d.bounds; pg.prepend(await lib.then((L) => L.render({ scene: d.scene, files: d.files, rect: [x, y, X - x, Y - y], px: 400 })));
      });
      modal.querySelector('[data-x]').onclick = () => end([]);
      go.onclick = () => end([...on].sort((a, b) => a - b).map((i) => list[i]));
    });
  }
  /* icon packs belong to the app, not to one board */
  let iconsNow = null;
  async function icons() {
    if (iconsNow) return iconsNow;
    let d; try { d = JSON.parse(await window.desk.call('iconsRead')); } catch { /* none yet, or damaged: the old file is kept beside the next one */ }
    const good = (l) => (Array.isArray(l) ? l.filter((i) => i && Array.isArray(i.elements) && i.elements.length) : []);
    return (iconsNow = { mine: good(d?.mine), packs: (Array.isArray(d?.packs) ? d.packs : []).filter((p) => typeof p?.name === 'string').map((p) => ({ name: p.name, items: good(p.items) })) });
  }
  async function keepIcons(next) {
    iconsNow = next;
    if (!(await window.desk.call('iconsWrite', JSON.stringify(next)).catch(() => false))) board.toast('Your icons couldn’t be saved.');
  }
  async function exportCopy(it, open) {
    const to = await window.desk.call('exportTo', it.name || 'Drawing'); if (!to?.kind) return;
    try {
      const got = open || await readScene(it.src); if (!got) throw new Error('Its file is missing or damaged.');
      const blob = await (await studioLib()).exportAs(to.kind, { ...got, background: it.stock === 'butter' ? false : PAPER[it.stock] || PAPER.white });
      const r = await window.desk.call('exportWrite', new Uint8Array(await blob.arrayBuffer()));
      if (r?.error) throw new Error(r.error);
      board.toast(`Saved ${r}`);
    } catch (e) { board.toast('The copy could not be saved. ' + e.message); }
  }

  /* ---------- while a sheet is open ---------- */
  const tag = document.createElement('button'); tag.id = 'enlarge'; tag.textContent = 'Enlarge'; tag.title = 'Make the sheet big enough for everything drawn'; tag.hidden = true;
  const pal = document.createElement('div'); pal.id = 'colours'; pal.hidden = true;
  document.body.append(tag, pal);
  for (const el of [tag, pal]) el.addEventListener('mousedown', (e) => e.preventDefault()); // keeps the typing cursor where it is
  const dock = document.querySelector('#dock');

  function showBar() {
    board.setBar([...TOOLS.map(([id, name]) => [id, name, svg(id), id === ses.tool ? 'on' : '']), 0,
      ['colour', 'Colour', `<i class="dot" style="--s:${style.stroke};--f:${style.fill}"></i>`, pal.hidden ? '' : 'on'], 0, ['done', 'Done', svg('done'), 'go']], pick);
  }
  function pick(id) {
    if (!ses || ses.finishing) return;
    if (id === 'done') return done();
    if (id === 'colour') return colours(pal.hidden);
    ses.studio?.setTool(id); picked(id);
  }
  function picked(id) {
    if (!ses) return;
    ses.tool = id;
    if (id !== 'select' && id !== 'eraser') lastTool[ses.kind] = id;
    for (const b of dock.querySelectorAll('button')) if (b.dataset.add !== 'colour') b.classList.toggle('on', b.dataset.add === id);
  }
  function colours(on) {
    pal.hidden = !on;
    const row = (name, list, key) => `<div><span>${name}</span>${list.map((c) => `<button data-k="${key}" data-v="${c}" class="${style[key] === c ? 'on' : ''}${c === 'transparent' ? ' none' : ''}" style="--c:${c}" title="${c === 'transparent' ? 'No fill' : name}"></button>`).join('')}</div>`;
    pal.innerHTML = row('Line', STROKES, 'stroke') + row('Fill', FILLS, 'fill')
      + `<div><span>Thickness</span>${WIDTHS.map((w, i) => `<button class="w${style.width === w ? ' on' : ''}" data-k="width" data-v="${w}" title="${['Thin', 'Medium', 'Thick'][i]}"><i style="height:${w * 1.5}px"></i></button>`).join('')}</div>`;
    const b = dock.querySelector('[data-add=colour]'); b?.classList.toggle('on', on);
    if (on && b) { const r = b.getBoundingClientRect(); pal.style.left = r.left + r.width / 2 + 'px'; pal.style.bottom = innerHeight - r.top + 14 + 'px'; }
  }
  pal.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || !ses) return;
    style = { ...style, [b.dataset.k]: b.dataset.k === 'width' ? +b.dataset.v : b.dataset.v };
    ses.studio?.setStyle({ [b.dataset.k]: style[b.dataset.k] }); showBar(); colours(true);
  };
  const styled = (s) => { style = { ...style, ...Object.fromEntries(Object.entries(s).filter(([k, v]) => (k === 'width' ? v > 0 : PLAIN.test(v || '')))) }; // nothing for a mixed selection
    showBar(); if (!pal.hidden) colours(true); };

  board.onView((V) => { if (ses?.studio && !ses.room) { ses.studio.setView(toStudio(V, item())); placeTag(); } });
  function placeTag() {
    if (tag.hidden) return;
    const V = board.V(), it = item(), [w, h] = board.size();
    tag.style.left = Math.max(60, Math.min(w - 60, V.x + (it.x + it.w / 2) * V.s)) + 'px';
    tag.style.top = Math.max(12, Math.min(h - 150, V.y + (it.y + heightOf(it)) * V.s + 12)) + 'px';
  }
  function checkEdge() { if (!ses?.studio || ses.room) return; tag.hidden = !spills(item(), ses.studio.bounds()); placeTag(); }
  tag.onclick = () => {
    const it = item(), b = ses?.studio?.bounds(); if (!it || !b || ses.finishing) return;
    Object.assign(it, enlarge(it, b)); ses.grew = true;
    board.refresh(it); ses.studio.setRect(it.rect); ses.studio.setView(toStudio(board.V(), it)); changed(ses); ses.studio.focus();
  };

  async function open(it) {
    if (ses || board.mode() !== 'board' || isFrozen()) return;
    const kind = it.stock === 'butter' ? 'butter' : 'sheet';
    const me = ses = { id: it.id, kind, base: it.src, session: board.uid(), seq: 0, kept: new Map(), tool: it.src && kind === 'sheet' ? 'select' : lastTool[kind] };
    if (peek === it.id) lift(it, false);
    me.file = /^[a-z0-9]{1,64}$/.test(it.id) ? it.id : 'x' + [...it.id].map((c) => c.charCodeAt(0).toString(36)).join('').slice(0, 60); // the draft's name
    if (kind === 'sheet') return enter(it, me);
    board.setMode('drawing'); board.raise([it]); showBar(); board.renderItem(it);
    try {
      const got = it.src ? await readScene(it.src) : { scene: null, files: {} };
      if (!got) throw new Error('gone');
      const L = await studioLib();
      if (ses !== me) return;
      const host = me.host = document.createElement('div'); host.id = 'studio'; document.body.append(host); wire(host, me);
      const s = await L.open(host, { scene: got.scene, files: got.files, view: toStudio(board.V(), it), rect: it.rect, stock: it.stock, tool: me.tool, style });
      if (ses !== me) { s.close(); host.remove(); return; }
      Object.assign(s.on, { changed: () => changed(me), fallen: () => { if (!me.finishing) fell(me); }, tool: (t) => picked(t), style: styled });
      me.studio = s; s.setView(toStudio(board.V(), item()));
      board.els.get(me.id)?.classList.add('drawing-now'); // the still gives way to the real thing
      checkEdge(); s.focus();
    } catch (e) {
      if (ses !== me) return;
      if (e.message !== 'gone') console.error(e);
      close(me);
      board.toast(e.message === 'gone' ? 'The file of this drawing is missing or damaged, so it can’t be opened. Its last picture is still here.' : 'The drawing tools could not be opened. Nothing was changed.');
    }
  }
  /* ---------- the room: a diagram in the full window ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function lookAt([X, Y, W, H]) { // all of it, never bigger than it is
    const [w, h] = board.size(), zoom = Math.max(0.1, Math.min(1, (w - 300) / W, (h - 190) / H));
    return { zoom, scrollX: w / 2 / zoom - X - W / 2, scrollY: h / 2 / zoom - Y - H / 2 };
  }
  /** One sheet of paper and its picture, moved as a finished layer: from where it hangs to the full window, or back. */
  function flight(it, view, out, pic) {
    const V = board.V(), [W, H] = board.size(), home = toStudio(V, it), x = V.x + it.x * V.s, y = V.y + it.y * V.s, w = it.w * V.s, h = heightOf(it) * V.s;
    const el = document.createElement('div'), sheet = document.createElement('div'); el.className = `flight on-${PAPER[it.stock] ? it.stock : 'white'}`; sheet.className = 'sheetpaper';
    el.style.transformOrigin = `${x + w / 2}px ${y + h / 2}px`; el.append(sheet);
    const clip = [`inset(${y}px ${W - x - w}px ${H - y - h}px ${x}px round 3px)`, 'inset(0px 0px 0px 0px round 0px)'], turn = [`rotate(${it.rot || 0}deg)`, 'rotate(0deg)'];
    const how = { duration: calm.matches ? 1 : out ? 360 : 330, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'both' }, way = (a) => (out ? a : [...a].reverse());
    const all = [el.animate({ clipPath: way(clip), transform: way(turn) }, how)];
    if (pic) {
      const [X, Y, pw, ph] = pic.rect, base = Math.min(1500, pw * Math.max(home.zoom, view.zoom)), at = (v) => `translate(${(X + v.scrollX) * v.zoom}px, ${(Y + v.scrollY) * v.zoom}px) scale(${(pw * v.zoom) / base})`;
      pic.el.className = 'ink'; pic.el.style.cssText = `width:${base}px;height:${(base * ph) / pw}px`; el.append(pic.el);
      all.push(pic.el.animate({ transform: way([at(home), at(view)]) }, how));
    }
    document.body.append(el);
    return { el, done: Promise.all(all.map((a) => a.finished)).catch(() => {}) };
  }
  const frames = (n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); });
  function picture(it) { // the one that hangs on the board
    if (!it.still) return null;
    const im = new Image(); im.src = url(it.still, 'webp'); return { el: im, rect: it.shown || it.rect };
  }
  const full = (on) => document.body.classList.toggle('room-full', on); // the board rests while nobody can see it
  async function enter(it, me) {
    me.room = true; me.stock = it.stock;
    board.setMode('drawing'); document.body.classList.add('room'); board.raise([it]);
    const view = views.get(it.id) || lookAt(it.rect), pic = picture(it);
    if (pic) await within(pic.el.decode(), 300).catch(() => {});
    if (ses !== me) return;
    me.fly = flight(it, view, true, pic); board.renderItem(it);
    try {
      const [got, L, own] = await Promise.all([it.src ? readScene(it.src) : { scene: null, files: {} }, roomLib(), icons(), me.fly.done]);
      if (!got) throw new Error('gone');
      if (ses !== me) return;
      const host = me.host = document.createElement('div'); host.id = 'studio'; host.className = 'waiting'; document.body.append(host);
      const s = await L.open(host, { scene: got.scene, files: got.files, view, stock: it.stock, area: !!it.crop, tool: it.src ? 'select' : 'rectangle', prefs, icons: own, wheelZoom: !!settings.wheelZoom });
      if (ses !== me) { s.close(); host.remove(); return; }
      Object.assign(s.on, {
        fallen: () => { if (!me.finishing) fell(me); },
        changed: () => { s.nudge(false); changed(me); }, done: () => done(), saveNow: () => autosave(me), icons: keepIcons, say: board.toast,
        stock: (k) => { me.stock = k; me.grew = true; changed(me); }, area: (a) => { me.area = a; me.grew = true; changed(me); },
        copy: () => { const f = s.flush({ keepTyping: true }); exportCopy({ ...item(), stock: me.stock }, f); },
      });
      me.studio = s; host.className = ''; s.focus(); board.els.get(me.id)?.classList.add('drawing-now');
      const grown = me.fly; await frames(2); grown.el.remove(); if (me.fly === grown) me.fly = null; // it may be on its way back already
      if (ses === me && !me.finishing) full(true);
    } catch (e) {
      if (ses !== me) return;
      if (e.message !== 'gone') console.error(e);
      close(me);
      board.toast(e.message === 'gone' ? 'The file of this drawing is missing or damaged, so it can’t be opened. Its last picture is still here.' : 'The drawing room could not be opened. Nothing was changed.');
    }
  }
  /** What the sheet becomes when this session ends: everything drawn, or the part the owner chose. */
  function shapeOf(me, it, b) {
    if (!me.room) return {};
    const look = me.stock !== it.stock ? { stock: me.stock } : {};
    if (me.area) return { ...fitSheet(it, b, { area: me.area, pad: 14 }), ...look, crop: true };
    if (it.crop && me.area === undefined) return look;
    return { ...fitSheet(it, b, { fresh: !it.src || me.area === null }), ...look, crop: undefined };
  }
  function land(me, it, pic) { full(false); me.host.className = 'waiting'; return (me.fly = flight(it, me.studio.view(), false, pic)); }

  function close(me) {
    if (me.room) {
      if (me.studio) { views.set(me.id, me.studio.view()); prefs = me.studio.prefs(); }
      const f = me.fly; me.fly = null; if (f) frames(me.finishing ? 2 : 0).then(() => f.el.remove()); // the sheet is hanging again underneath
      full(false); document.body.classList.remove('room');
    }
    clearTimeout(me.soon); clearTimeout(me.late); clearTimeout(me.edge);
    me.studio?.close(); me.host?.remove();
    ses = null; tag.hidden = pal.hidden = true;
    board.setBar(null); board.setMode('board');
    const it = board.byId(me.id); if (it) board.refresh(it);
    restill();
  }

  // Presses on the drawing go to it; presses beside it, the middle button and Space slide the board.
  let space = false;
  function wire(host, me) {
    host.addEventListener('wheel', (e) => { e.stopImmediatePropagation(); board.onWheel(e); }, { capture: true, passive: false });
    host.addEventListener('pointerdown', (e) => {
      if (!pal.hidden) colours(false);
      if (me.studio && !me.finishing && e.button === 0 && !space && me.studio.hits(e.clientX, e.clientY)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.button !== 2) board.pan(e);
    }, true);
    host.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  }
  addEventListener('keydown', (e) => {
    if (board.mode() !== 'drawing' || isFrozen() || e.isComposing || !e.isTrusted) return; // the editor sends itself keys to end typing
    const use = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (ses?.finishing) return use(); // it is being put away: too late for changes
    if (ses?.room) { // everything else is Excalidraw's
      if (!ses.studio) return use();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { use(); done(); }
      else if (e.key === 'Escape') { // people press Esc a lot in Excalidraw, so one press too many does not throw you out
        const s = ses.studio.escape(); if (s !== 'busy') use(); if (s !== 'idle' || e.repeat) return;
        if (performance.now() - (ses.esc || -9e9) < 1600) return done();
        const me = ses; me.esc = performance.now(); me.studio.nudge(true); setTimeout(() => { if (ses === me && performance.now() - me.esc > 1550) me.studio?.nudge(false); }, 1600);
      }
      return;
    }
    if (e.key === 'Escape') { use(); if (!pal.hidden) colours(false); else if (!ses.studio?.escape()) done(); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { use(); done(); }
    else if (e.key === ' ' && !e.target.matches?.('textarea,input')) { use(); space = true; }
  }, true);
  addEventListener('keyup', (e) => { if (e.key === ' ') space = false; }, true);
  addEventListener('blur', () => { space = false; });

  /* ---------- keeping it safe ---------- */
  function changed(me) {
    if (ses !== me || me.finishing) return;
    clearTimeout(me.soon); me.soon = setTimeout(() => autosave(me), SOON);
    me.late ||= setTimeout(() => autosave(me), LATEST);
    me.edge ||= setTimeout(() => { me.edge = 0; checkEdge(); }, 120);
  }
  const draftOf = (me, scene, more, shape = shapeOf(me, item(), me.room ? me.studio.bounds() : null)) => { const { rect, x, y, w, f, stock, crop } = { ...item(), ...shape }; return { paper: me.file, of: me.id, base: me.base, session: me.session, seq: ++me.seq, rect, x, y, w, f, stock, crop, scene, ...more }; };
  async function autosave(me) {
    clearTimeout(me.soon); clearTimeout(me.late); me.late = 0;
    if (ses !== me || me.finishing) return;
    try {
      const f = me.studio.flush({ keepTyping: true });
      if (!(await call('draft', me.file, draftOf(me, await lighten(f.scene, f.files, me.kept)))) && ses === me && !me.finishing) throw new Error('');
      me.warned = false;
    } catch (e) {
      if (e.fallen) return void fell(me);
      if (!me.warned) board.toast('This drawing can’t be saved right now. ' + e.message);
      me.warned = true; if (ses === me) me.late ||= setTimeout(() => autosave(me), LATEST);
    }
  }
  /** Excalidraw has crashed. The sheet is put away as it was in the last draft, or as it hung there before. */
  async function fell(me, leaving) {
    if (ses !== me) return 'saved';
    me.drafted = true; me.tell?.(); close(me);
    if (leaving) return 'kept'; // the draft is put back at the next start
    await recover(true);
    board.toast('The drawing tools stopped working, so this sheet was put away. At most the last few seconds are missing.');
    return 'saved';
  }
  /** Puts the drawing away: draft, drawing file, pictures, board, and only then the draft goes. -> 'saved', 'kept' or 'failed' */
  function done({ leaving = false, drafted } = {}) {
    const me = ses; if (!me) return Promise.resolve('saved');
    if (!me.studio) { close(me); return Promise.resolve('saved'); } // still opening: nothing has been drawn
    if (me.finishing) { if (me.drafted) drafted?.(); else me.tell = drafted; return me.finishing; }
    colours(false); tag.hidden = true;
    return (me.finishing = finish(me, leaving, drafted));
  }
  async function finish(me, leaving, drafted) {
    clearTimeout(me.soon); clearTimeout(me.late); clearTimeout(me.edge);
    const it = item();
    me.drafted = false; // an earlier try says nothing about this one
    try {
      let f = me.studio.flush();
      const unread = () => f.scene.elements.some((e) => e.type === 'image' && !f.files[e.fileId] && !f.scene.files?.[e.fileId]); // a picture pasted a moment ago
      for (let i = 0; i < (leaving ? 16 : 40) && unread(); i++) { await new Promise((r) => setTimeout(r, 50)); f = me.studio.flush(); }
      me.host.inert = true;
      if (!f.changed && !me.grew) {
        const fly = me.room && !leaving && land(me, it, picture(it));
        if (me.seq) await call('dropDraft', me.file).catch(() => {});
        if (fly) await fly.done;
        close(me); return 'saved';
      }
      const shape = shapeOf(me, it, f.bounds), now = { ...it, ...shape }; let canvas = null;
      if (me.room && !leaving) { canvas = f.empty ? null : await me.studio.still(now.rect, STILL); land(me, now, canvas && { el: canvas, rect: now.rect }); }
      const scene = await lighten(f.scene, f.files, me.kept), text = JSON.stringify(scene), next = f.empty ? null : await sha20(text);
      if (!(await call('draft', me.file, draftOf(me, scene, { next, left: leaving }, shape)))) throw new Error('The draft was refused.');
      me.drafted = true; drafted?.(); me.tell?.();
      if (next) await call('put', 'excalidraw', enc.encode(text));
      let pics = { still: null, sharp: null };
      if (next) {
        try {
          pics = await within((async () => putPictures(now, canvas || await me.studio.still(now.rect, STILL), await (me.fly?.done || Promise.resolve()).then(() => me.studio.svg(now.rect)).catch(() => null)))(), leaving ? 1500 : 0);
          delete it.stale;
        } catch { pics = {}; if (it.still) it.shown ||= [...it.rect]; it.stale = true; } // the old picture stays until a new one can be made
      } else { delete it.asset; delete it.stale; }
      const before = { ...it };
      Object.assign(it, shape); if (!it.crop) delete it.crop;
      Object.assign(it, pics, { src: next, ar: +(it.rect[3] / it.rect[2]).toFixed(4) });
      if (f.bounds && spills(it, f.bounds)) it.over = f.bounds.map(Math.round); else delete it.over;
      delete it.recovered;
      if (!(await board.saveNow())) { for (const k in it) if (!(k in before)) delete it[k]; Object.assign(it, before); throw new Error('The board could not be written.'); }
      board.commit();
      await call('dropDraft', me.file).catch(() => {}); // a leftover is recognised by its name at the next start
      if (me.fly) await me.fly.done;
      if (!leaving && it.still) await swap(me, it);
      close(me);
      return 'saved';
    } catch (e) {
      if (e.fallen) return fell(me, leaving);
      console.error(e);
      me.finishing = me.tell = null; if (me.host) { me.host.inert = false; me.host.className = ''; }
      if (me.fly) { me.fly.el.remove(); me.fly = null; } if (me.room) { full(true); me.studio.focus(); }
      if (!leaving) board.toast('Couldn’t save this drawing, so it stays open. ' + e.message);
      changed(me);
      return me.drafted ? 'kept' : 'failed';
    }
  }
  async function swap(me, it) { // the new picture is ready before the drawing goes, so nothing blinks
    const im = new Image(); im.src = url(it.still, 'webp');
    await within(im.decode(), 800).catch(() => {});
  }
  board.onLeave((drafted) => done({ leaving: true, drafted }));

  /** After a crash: puts drafts back where they belong. A draft is only removed once its content is on the board. */
  async function recover(quiet) {
    let drafts; try { drafts = await call('drafts'); } catch { return; }
    let n = 0;
    for (const d of drafts) {
      try {
        const it = board.byId(d.of ?? d.paper), text = JSON.stringify(d.scene), name = await sha20(text), blank = !d.scene.elements.length;
        if (it && mine(it) && (it.src === name || (d.next && it.src === d.next) || (blank && !it.src))) { await call('dropDraft', d.paper); continue; }
        const src = blank ? null : await call('put', 'excalidraw', enc.encode(text)), fresh = { src, ...(blank ? { still: null, sharp: null } : { stale: true }), rect: d.rect, ...(d.left ? {} : { recovered: true }) };
        if (it && mine(it) && it.src === d.base) Object.assign(mend(Object.assign(it, fresh, { x: d.x, y: d.y, w: d.w, f: d.f, ...(PAPER[d.stock] ? { stock: d.stock } : {}), ...(d.crop ? { crop: true } : {}) })));
        else if (!blank) { const c = add(d.stock || 'white', { size: [d.rect[2], d.rect[3]], props: { ...fresh, w: d.w } }, [d.x + d.w / 2 + 40, d.y + 40]); board.select(null); mend(c); }
        if (!d.left) n++;
        if (await board.saveNow()) await call('dropDraft', d.paper);
      } catch (e) { console.error('draft kept for later:', e); }
    }
    if (drafts.length) { board.rebase(); board.renderAll(); }
    if (n && !quiet) board.toast(n === 1 ? 'A drawing had unsaved work. It has been recovered.' : `${n} drawings had unsaved work. It has been recovered.`);
  }

  return {
    async start() { await recover(); restill(); },
    add, open, done, roll, warm, takeFile, takesText, takeText, isOpen: () => !!ses,
  };
}
