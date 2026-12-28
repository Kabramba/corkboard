// Looks: 16:10 camera windows on the cork, shown one after another.
// Set-up places, names and orders them; the show glides from one to the next and never writes anything.
import './looks.css';
import { lookRect, usable, reorder, fitView, fromView, inView, resizeLocked, glide, blend, smooth } from './looks.mjs';

const $ = (s) => document.querySelector(s);
const make = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls }, props);
const PAD = 44;       // px a framed look stays clear of the screen's edges, so its tag and corners show
const TOP = 40;       // px more at the top, so the tag stays clear of the board's name
const HAND = 280;     // ms over which an interrupted glide hands over to the next one
const SETTLE = 1000;  // ms a window manager gets to go fullscreen and back
const IDLE = 2000;    // ms without movement before the pointer hides in a show
const LIMITS = { pad: PAD, min: 0.15, max: 4 }; // the hand-zoom range: set-up never leaves it

export function initLooks(board) {
  let [W, H] = board.size();
  let sel = null;       // id of the selected look
  let live = null;      // { id, x, y, w }: a look being dragged; the board only hears about it on release
  let dragging = null;  // { cancel(), again() }
  let renaming = null;  // { id, end(keep) }
  let show = null;      // { i, mode, view, full, entered, t }
  let flight = null;    // the glide under way
  let full = false;     // is the window fullscreen
  const ui = new Map(); // look id -> its elements

  const list = () => usable(board.S().looks);
  const find = (id) => list().find((l) => String(l.id) === id); // looked up each time: an undo replaces the objects
  const nameOf = (l) => (typeof l.name === 'string' && l.name.trim() ? l.name : 'Untitled');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- elements ---------- */
  const present = make('button', '', { id: 'present', textContent: 'Present' });
  const layer = make('div', '', { id: 'looks' }), pane = make('div', 'pane'), grips = make('div', 'grips');
  const panel = make('div', '', { id: 'looklist' }), rows = make('div', 'rows');
  const none = make('p', '', { textContent: 'Find a spot on the board, then press Add look.' });
  const addBtn = make('button', 'add', { textContent: 'Add look', title: 'Frame what is on screen now' });
  const playBtn = make('button', 'play', { textContent: 'Play', title: 'Start the show (F5)' });
  const stage = make('div', '', { id: 'lookshow' }); // lies over everything in a show: takes the clicks, shades the sides
  for (const c of ['nw', 'ne', 'sw', 'se']) grips.append(make('i', c));
  panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Looks');
  pane.append(grips); layer.append(pane); $('#viewport').append(layer);
  panel.append(rows, none, addBtn, make('hr', ''), playBtn);
  document.body.append(present, panel, stage);

  /* ---------- moving the view ---------- */
  const stop = () => { if (flight) cancelAnimationFrame(flight.raf); flight = null; };
  function fly(to, landing) { // landing() runs as the view settles
    const now = performance.now(), old = flight, g = calm.matches ? { ms: 0 } : glide(board.V(), to, W, H);
    stop();
    if (!g.ms) { board.setView(to, { free: true }); landing?.(); return; }
    // An unfinished glide carries on underneath and fades into the new one, so the speed never jumps.
    const at = (n) => {
      const v = g.at((n - now) / g.ms), k = (n - now) / HAND;
      return old && k < 1 ? blend(old.at(n), v, smooth(Math.max(k, 0)), W, H) : v;
    };
    const f = flight = { to, at, raf: 0, seen: null };
    const tick = (n) => {
      const V = board.V();
      if (!show && f.seen && (V.x !== f.seen.x || V.y !== f.seen.y || V.s !== f.seen.s)) return stop(); // moved by hand: let go
      const t = (n - now) / g.ms;
      board.setView(t >= 1 ? to : at(n), { free: true });
      f.seen = { ...board.V() };
      if (t > 0.72 && landing) { landing(); landing = null; }
      if (t >= 1) flight = null; else f.raf = requestAnimationFrame(tick);
    };
    f.raf = requestAnimationFrame(tick);
  }

  /* ---------- set-up: drawing it ---------- */
  function keep(parent, L, part) { // the right children in the right order, moving only what has to move
    L.forEach((l, i) => { const n = ui.get(String(l.id))[part]; if (parent.children[i] !== n) parent.insertBefore(n, parent.children[i] || null); });
  }
  function build(id) {
    const box = make('div', 'look'), tag = make('div', 'tag'), row = make('div', 'row'), num = make('span', 'num'), name = make('button', 'name', { title: 'Rename' });
    tag.append(make('b', ''), make('span', ''));
    box.append(make('i', 'fill'), make('i', 'edge'), tag);
    row.append(num, name, make('button', 'del', { textContent: '×', title: 'Delete look', ariaLabel: 'Delete look' }));
    box.dataset.id = row.dataset.id = id;
    ui.set(id, { box, tag, row, num, name });
  }
  function render() {
    const chip = $('#chip'); // Present is placed off the board's name (see looks.css), which has to come first in the page
    if (chip && !(chip.compareDocumentPosition(present) & Node.DOCUMENT_POSITION_FOLLOWING)) chip.after(present);
    const L = list(), ids = new Set(L.map((l) => String(l.id)));
    if (!ids.has(sel)) sel = null;
    for (const [id, u] of ui) if (!ids.has(id)) { u.box.remove(); u.row.remove(); ui.delete(id); }
    for (const id of ids) if (!ui.has(id)) build(id);
    keep(pane, L, 'box'); keep(rows, L, 'row');
    L.forEach((l, i) => {
      const u = ui.get(String(l.id)), on = String(l.id) === sel;
      u.tag.firstChild.textContent = u.num.textContent = i + 1; u.tag.lastChild.textContent = nameOf(l);
      u.name.textContent = u.box.title = nameOf(l);
      u.row.classList.toggle('on', on); u.box.classList.toggle('on', on);
    });
    // smaller looks lie on top, so one inside another can still be reached
    [...L].sort((a, b) => b.w - a.w).forEach((l, i) => ui.get(String(l.id)).box.style.setProperty('--z', i + 1));
    none.hidden = !!L.length; playBtn.disabled = !L.length;
    draw();
  }
  function draw() { // puts the outlines where the view has them; sums only, nothing is measured
    if (board.mode() !== 'presenting-setup') return;
    const V = board.V();
    pane.style.transform = `translate(${V.x}px,${V.y}px)`;
    grips.hidden = !sel;
    for (const l of list()) {
      const id = String(l.id), r = lookRect(live?.id === id ? live : l), { box } = ui.get(id) || {};
      if (!box) continue;
      for (const e of id === sel ? [box, grips] : [box]) {
        e.style.left = r.x * V.s + 'px'; e.style.top = r.y * V.s + 'px'; e.style.width = r.w * V.s + 'px'; e.style.height = r.h * V.s + 'px';
      }
      box.classList.toggle('whole', inView(r, V, W, H)); // seen whole, it can be dragged by its inside; otherwise that pans
    }
  }

  /* ---------- set-up: changing things ---------- */
  function pick(id, reveal) {
    sel = id;
    const l = id && find(id);
    if (l && reveal && !inView(lookRect(l), board.V(), W, H)) { const v = fitView(lookRect(l), W, H - TOP, LIMITS); fly({ ...v, y: v.y + TOP }); }
    render();
  }
  function put(id, { x, y, w }) {
    const l = find(id), r = (n) => +n.toFixed(2);
    if (l) { Object.assign(l, { x: r(x), y: r(y), w: r(w) }); board.commit(); }
  }
  function add() {
    const S = board.S(), V = board.V(), r = fromView({ ...V, y: V.y - TOP }, W, H - TOP, PAD), L = list();
    while (L.some((l) => Math.hypot(l.x - r.x, l.y - r.y) * V.s < 12)) { r.x += 30 / V.s; r.y += 30 / V.s; } // not exactly on top of another
    let n = L.length + 1;
    while (L.some((l) => l.name === `Look ${n}`)) n++;
    if (!Array.isArray(S.looks)) S.looks = S.looks == null ? [] : [S.looks]; // whatever was there is kept
    const id = String(board.uid());
    S.looks.push({ id, name: `Look ${n}`, x: 0, y: 0, w: 1 });
    put(id, r); pick(id);
    ui.get(id)?.row.scrollIntoView({ block: 'nearest' });
  }
  function remove(id) {
    const S = board.S(), l = find(id); if (!l) return;
    S.looks.splice(S.looks.indexOf(l), 1);
    board.commit(); render();
  }
  function rename(id) {
    const u = ui.get(id), l = find(id); if (!l || renaming) return;
    const inp = make('input', 'name', { value: nameOf(l), maxLength: 80, ariaLabel: 'Look name' });
    const end = (save) => {
      if (!renaming) return;
      renaming = null;
      const v = inp.value.trim(), now = find(id);
      inp.replaceWith(u.name);
      if (save && now && v && v !== nameOf(now)) { now.name = v; board.commit(); }
      render();
    };
    renaming = { id, end };
    inp.onblur = () => end(true);
    inp.onkeydown = (e) => {
      e.stopPropagation(); // typing never reaches the board
      if (e.key === 'Enter') end(true);
      else if (e.key === 'Escape') end(false);
      else if (e.key === 'F5') { e.preventDefault(); play(); }
    };
    u.name.replaceWith(inp); inp.focus(); inp.select();
  }
  function finish() { dragging?.cancel(); renaming?.end(true); }

  /** Follows the pointer once it has moved 4 px. `done(true)` when let go after moving, `done(false)` otherwise. */
  function drag(e, move, done) {
    const id = e.pointerId, sx = e.clientX, sy = e.clientY;
    let last = null;
    const on = (ev) => {
      if (ev.pointerId !== id || (!last && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4)) return;
      last = ev; move(ev.clientX, ev.clientY);
    };
    const end = (ok) => {
      removeEventListener('pointermove', on); removeEventListener('pointerup', up); removeEventListener('pointercancel', off);
      dragging = null; done(ok && !!last);
    };
    const up = (ev) => { if (ev.pointerId === id) end(true); }, off = (ev) => { if (ev.pointerId === id) end(false); };
    addEventListener('pointermove', on); addEventListener('pointerup', up); addEventListener('pointercancel', off);
    dragging = { cancel: () => end(false), again: () => last && move(last.clientX, last.clientY) };
  }
  const toBoard = (cx, cy) => { const V = board.V(); return [(cx - V.x) / V.s, (cy - V.y) / V.s]; };
  layer.addEventListener('pointerdown', (e) => {
    if (e.button) return;             // the middle button pans, as on the bare cork
    e.stopPropagation(); e.preventDefault(); renaming?.end(true);
    if (dragging) return;
    const corner = e.target.parentNode === grips && e.target.className, id = corner ? sel : e.target.closest('.look')?.dataset.id;
    const l = id && find(id); if (!l) return;
    if (id !== sel) pick(id);
    const from = { x: l.x, y: l.y, w: l.w }, [px, py] = toBoard(e.clientX, e.clientY);
    layer.style.cursor = getComputedStyle(e.target).cursor; layer.classList.add('busy'); // the same cursor wherever the pointer strays
    drag(e, (cx, cy) => {
      const [x, y] = toBoard(cx, cy), dx = x - px, dy = y - py;
      live = { id, ...(corner ? resizeLocked(from, corner, dx, dy) : { x: from.x + dx, y: from.y + dy, w: from.w }) };
      draw();
    }, (moved) => {
      const l = live; live = null; layer.style.cursor = ''; layer.classList.remove('busy');
      if (moved && l) put(id, l);
      render();
    });
  });
  // A click on bare cork lets go of the selection; dragging the cork only moves the view.
  let down = null;
  $('#viewport').addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; renaming?.end(true); });
  $('#viewport').addEventListener('click', (e) => {
    if (sel && down && board.mode() === 'presenting-setup' && !layer.contains(e.target) && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) pick(null);
  });

  let swallow = false; // the click that ends a drag of a row is not a click on the row
  rows.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('.row'); swallow = false;
    if (e.button || !row || dragging || e.target.closest('.del,input')) return;
    const all = [...rows.children], from = all.indexOf(row), h = row.offsetHeight, y0 = e.clientY + rows.scrollTop, id = row.dataset.id;
    let to = from;
    drag(e, (cx, cy) => {
      const dy = Math.max(-from * h, Math.min((all.length - 1 - from) * h, cy + rows.scrollTop - y0));
      to = from + Math.round(dy / h); swallow = true;
      rows.classList.add('sorting'); row.classList.add('held');
      all.forEach((r, i) => { r.style.translate = r === row ? `0 ${dy}px` : i > from && i <= to ? `0 ${-h}px` : i < from && i >= to ? `0 ${h}px` : ''; });
    }, (moved) => {
      rows.classList.remove('sorting'); row.classList.remove('held'); all.forEach((r) => { r.style.translate = ''; });
      if (moved && to !== from) { const S = board.S(); S.looks = reorder(S.looks, id, to); board.commit(); }
      if (moved) pick(id);
    });
  });
  rows.addEventListener('click', (e) => {
    const id = e.target.closest('.row')?.dataset.id;
    if (!id || swallow || e.target.closest('input')) { swallow = false; return; }
    if (e.target.closest('.del')) return remove(id);
    pick(id, true);
    if (e.target.closest('.name')) rename(id);
  });
  addBtn.onclick = add;
  playBtn.onclick = play;
  present.onclick = () => { present.blur(); board.setMode(board.mode() === 'presenting-setup' ? 'board' : 'presenting-setup'); };

  /* ---------- the show ---------- */
  let asked = { on: false, t: -Infinity }, real = false, settleT = 0;
  function fullscreen(on) { // resolves to whether the window was fullscreen before
    asked = { on, t: performance.now() };
    return Promise.resolve(board.setFullscreen(on)).catch(() => false);
  }
  // The window reports back late. Shortly after we asked for one state, news of the other is most likely
  // the answer to an earlier request (Play, Esc, Play), so it is looked at again once things have settled.
  function settle() {
    clearTimeout(settleT);
    const wait = asked.t + SETTLE - performance.now();
    if (real !== asked.on && wait > 0) { settleT = setTimeout(settle, wait + 1); return; }
    if (show && real) show.entered = true;
    else if (show?.entered) return leave({ dropped: true });
    full = real;
  }
  function play() {
    const was = board.mode();
    if (show || (was !== 'board' && was !== 'presenting-setup')) return;
    finish();
    const L = list();
    if (!L.length) return board.toast('There are no looks yet. Click Present, then Add look.');
    board.select(null);
    const s = show = { i: Math.max(0, L.findIndex((l) => String(l.id) === sel)), mode: was, view: { ...(flight ? flight.to : board.V()) }, full, entered: full, t: performance.now() };
    stop(); document.activeElement?.blur();
    board.setMode('showing');
    if (!full) {
      const quiet = performance.now() - asked.t > SETTLE; // none of our own requests is still under way
      fullscreen(true).then((was) => { if (was && quiet) s.full = s.entered = full = real = true; }); // it was before this page loaded
    }
    wake(); go(show.i);
  }
  function go(i) {
    const l = list()[i]; if (!l) return;
    show.i = i; stage.classList.remove('rest'); // the sides clear while the view travels
    fly(fitView(lookRect(l), W, H), () => stage.classList.add('rest'));
  }
  const jump = (i) => { if (i >= 0 && i < list().length && i !== show.i) go(i); };
  /** Back to the view, the window and the mode from before. `dropped`: the system already took fullscreen away. */
  function leave({ dropped = false, atOnce = false, mode = true } = {}) {
    const s = show; show = null;
    clearTimeout(idleT); stage.classList.remove('rest', 'idle');
    if (!s.full && !dropped) fullscreen(false);
    full = s.full && !dropped;
    if (mode) board.setMode(s.mode);
    if (atOnce) { stop(); board.setView(s.view, { free: true }); } else fly(s.view);
  }
  board.onFullscreen((on) => { real = on; settle(); });
  let idleT = 0, at = '';
  function wake() { stage.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => stage.classList.add('idle'), IDLE); }
  // Browsers send a "move" when things slide under a still pointer, so only a new position counts.
  stage.addEventListener('pointermove', (e) => { const p = `${e.clientX},${e.clientY}`; if (show && p !== at) { at = p; wake(); } });
  stage.addEventListener('click', () => { if (show && performance.now() - show.t > 450) jump(show.i + 1); }); // not the second half of a double click on Play
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });

  /* ---------- keys ---------- */
  /** True when the key was for looks and the board must leave it alone. */
  function onKey(e) {
    const mode = board.mode(), mod = e.ctrlKey || e.metaKey || e.altKey, k = e.key;
    if (show) {
      if (mod) return true;
      const act = { ArrowRight: 1, ' ': 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[k];
      if (act || /^([1-9]|Home|End|Escape|F5)$/.test(k)) e.preventDefault();
      if (k === 'Escape') leave();
      else if (e.repeat) return true; // a held key moves one look, not all of them
      else if (act) jump(show.i + act);
      else if (k === 'Home') jump(0);
      else if (k === 'End') jump(list().length - 1);
      else if (/^[1-9]$/.test(k)) jump(k - 1);
      return true;
    }
    if (k === 'F5' && !mod && (mode === 'board' || mode === 'presenting-setup')) { e.preventDefault(); if (!e.repeat) play(); return true; }
    if (mode !== 'presenting-setup') return false;
    if (e.ctrlKey || e.metaKey) { // of the board's own keys only undo and 100% work here
      if (k.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); board.undo(); } else if (k === '0') $('#zoom').click();
    } else if (k === 'Escape' && e.repeat) return true; // held down, it ended the show; it does not go on to close set-up
    else if (k === 'Escape') { if (dragging) dragging.cancel(); else if (sel) pick(null); else board.setMode('board'); }
    else if ((k === 'Delete' || k === 'Backspace') && sel && !dragging) remove(sel);
    return true;
  }

  /* ---------- joining the board ---------- */
  board.onMode((now) => {
    if (now !== 'presenting-setup') finish();
    if (show && now !== 'showing') leave({ mode: false });
    if (now === 'board' || now === 'drawing') sel = null;
    if (now === 'presenting-setup') board.select(null);
    document.body.classList.toggle('presenting', now === 'presenting-setup');
    document.body.classList.toggle('showing', now === 'showing');
    present.hidden = now === 'drawing';
    present.classList.toggle('on', now === 'presenting-setup');
    present.title = now === 'presenting-setup' ? 'Leave set-up (Esc)' : 'Set up and show looks';
    present.setAttribute('aria-pressed', now === 'presenting-setup');
    render();
  });
  board.onView(() => { if (dragging) dragging.again(); draw(); });
  board.onReset(() => { dragging?.cancel(); render(); });
  board.onLeave(async () => {
    finish();
    if (show) leave({ atOnce: true });
    else if (flight) { const { to } = flight; stop(); board.setView(to, { free: true }); }
    return 'saved';
  });
  addEventListener('resize', () => {
    [W, H] = board.size();
    if (!show) return draw();
    if (flight) return go(show.i); // aim again from wherever the view is
    const l = list()[show.i]; if (l) board.setView(fitView(lookRect(l), W, H), { free: true });
  });
  present.title = 'Set up and show looks'; present.setAttribute('aria-pressed', false);
  render();
  if (!$('#chip')) new MutationObserver((_, o) => { if ($('#chip')) { o.disconnect(); render(); } }).observe(document.body, { childList: true }); // the name may come later
  return { onKey, render };
}
