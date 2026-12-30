// The timeline. It is made of event cards, date cards and to-dos: a point is there because its card is tied to it, and only then.
// Nothing about the points is stored here; see membersOf in model.mjs and layout in line.mjs.
import { layout, dayAt, roomFor } from './line.mjs';
import { today, num, addDays, long, short } from './days.mjs';
import { membersOf, withoutDead } from './model.mjs';
import { DATED, STATES, THREAD, dayOf, lastOf, shift, theirs, isLinked, pinOf, stateOf, setState, setDay, askDay, make } from './cards.js';
import { SEP, wide } from './families/item.js';
import { Chiplet } from './families/chiplet.js';
import { esc } from './mode.js';

let B;
const INK = '#3a3028', SOFT = { 0: '#f0a093', 1: '#ffdf8c', 2: '#9cc3ee', 3: '#a9d8a6', 4: '#fffdf6', 5: '#b8b2aa' };
const isLine = (it) => it?.type === 'timeline' && !B.strange(it), isDated = (it) => !!it && DATED.includes(it.type) && !B.strange(it);
const lines = () => B.S().items.filter(isLine);
const has = (tl, id) => membersOf(B.S().yarns, tl.id).includes(id);
/** The yarn that puts a card on a timeline. */
const isTie = (y, tl, id) => [[y.a, y.b], [y.b, y.a]].some(([p, q]) => p?.[0] === tl && p[1] === id && q?.[0] === id);

/* ---------- what is on it ---------- */
const heightOf = (it) => B.els.get(it.id)?.offsetHeight || 80;
/** True when a card lies above the line, seen the way the timeline is turned. */
function above(tl, card) {
  const a = (-tl.rot * Math.PI) / 180, dx = card.x + card.w / 2 - tl.x - tl.w / 2, dy = card.y + heightOf(card) / 2 - tl.y - heightOf(tl) / 2;
  return dx * Math.sin(a) + dy * Math.cos(a) < 0;
}
function pointsOf(tl) {
  const out = [];
  for (const id of membersOf(B.S().yarns, tl.id)) {
    const c = B.byId(id), day = isDated(c) && dayOf(c); if (!day) continue;
    const box = c.type === 'task', name = c.text || (c.type === 'date' ? '' : box ? 'To-do' : 'Event'), state = box ? stateOf(c) : '';
    out.push({ id, day, last: lastOf(c), name, box, state, pin: pinOf(c), up: above(tl, c), wide: Math.ceil(Math.max(name && wide(name, '17px Excalifont'), wide(short(day), '14px Excalifont'))) + 2 });
  }
  return out;
}
const read = (tl) => ({ points: pointsOf(tl), w: tl.w, today: today(), show: tl.show === 'today' ? 'today' : 'all', keep: tl.f.filter((f) => f.k === 'pin').map((f) => ({ x: Math.round(f.x * tl.w), above: f.y < .5 })) });
const drawn = new Map(); // timeline → what it was last drawn from, and its layout
let held = null; // while a point is dragged along the line the scale stays as it was: { line, l, id, x, day }

/* ---------- drawing ---------- */
/** A line as if drawn with a pencil: past the points, a hair beside each of them. */
function pencil(points, seed, off = .55) {
  let s = seed * 9301 + 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280 - .5) * 2 * off;
  const p = points.map(([x, y]) => [x + r(), y + r()]), f = (v) => v.toFixed(1);
  return `M${f(p[0][0])} ${f(p[0][1])}` + p.slice(1, -1).map(([x, y], i) => { const [a, b] = p[i + 2]; return `Q${f(x)} ${f(y)} ${f((x + a) / 2)} ${f((y + b) / 2)}`; }).join('') + `L${f(p.at(-1)[0])} ${f(p.at(-1)[1])}`;
}
const ring = (x, y, r, n = 14) => Array.from({ length: n + 2 }, (_, i) => { const a = (i / n) * Math.PI * 2 - 1.9; return [x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02]; });
const round = (x, y, w, h, c) => `M${x + c} ${y}h${w - 2 * c}q${c} 0 ${c} ${c}v${h - 2 * c}q0 ${c} ${-c} ${c}h${2 * c - w}q${-c} 0 ${-c} ${-c}v${2 * c - h}q0 ${-c} ${c} ${-c}Z`;
const boxLine = (x, y, r) => { const c = r * .5; return [[x - r + c, y - r], [x + r - c, y - r], [x + r - c * .3, y - r + c * .3], [x + r, y - r + c], [x + r, y + r - c], [x + r - c * .3, y + r - c * .3], [x + r - c, y + r], [x - r + c, y + r], [x - r + c * .3, y + r - c * .3], [x - r, y + r - c], [x - r, y - r + c], [x - r + c * .3, y - r + c * .3], [x - r + c, y - r]]; };
const stroke = (d, w = 2, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function face(tl) {
  const has = read(tl), l = layout(has), y = l.y, L = 34, R = l.w - 34, mid = [];
  drawn.set(tl.id, { key: JSON.stringify(has), l });
  for (let x = L + 6; x < R - 6; x += 110) mid.push(x); mid.push(R - 6);
  const cap = (x, from) => [0, .25, .5, .75, 1].map((k) => { const a = (from + k) * Math.PI; return [x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5]; });
  const rail = pencil([...mid.map((x) => [x, y - 5.5]), ...cap(R - 5.5, -.5), ...mid.toReversed().map((x) => [x, y + 5.5]), ...cap(L + 5.5, .5), [L + 12, y - 5.5]], 3, .5);
  const done = l.now ?? (l.points.length && num(today()) > l.hi ? R : null);
  let svg = `<g transform="translate(1.5 1.6)"><path d="${round(L, y - 5.5, R - L, 11, 5.4)}" fill="#efe3cc"/>${done > L + 11 ? `<path d="${round(L, y - 5.5, done - L, 11, 5.4)}" fill="#f2c063"/>` : ''}</g>${stroke(rail, 1.9)}`, words = '';
  if (l.now !== null) { svg += stroke(pencil([[l.now, y - 23], [l.now, y], [l.now, y + 25]], 11, .8), 2.6, '#2f6fd1'); words += `<em class="tnow" style="left:${l.now + 6}px;top:${y + 16}px">today</em>`; }
  if (l.before) words += `<em class="tbefore" style="left:${L}px;top:${y + 12}px">${l.before} earlier</em>`;
  for (const p of l.points) {
    const base = p.above ? y - 62 - p.row * 40 : y + 22 + p.row * 40, col = SOFT[p.pin] || SOFT[4], r = p.box ? l.r * .81 : l.r, k = r / 12.5, late = p.box && p.state !== 'done' && p.day < has.today;
    if (p.row && p.wide) svg = stroke(`M${p.x} ${p.above ? y - r - 3 : y + r + 3}V${p.above ? base + 41 : base - 1}`, 1, '#cdbfa8') + svg;
    svg += `<g data-point="${esc(p.id)}"><title>${esc((p.name && p.name + ', ') + long(p.day))}</title><g transform="translate(1.5 1.4)">${p.box ? `<path d="${round(p.x - r, y - r, 2 * r, 2 * r, r * .55)}" fill="${col}"/>` : `<circle cx="${p.x}" cy="${y}" r="${r}" fill="${col}"/>`}</g>${
      stroke(pencil(p.box ? boxLine(p.x, y, r) : ring(p.x, y, r), num(p.day) % 97 + 1, .45 * k), 2)}${p.state === 'done' ? stroke(`M${p.x - 5 * k} ${y}l${4 * k} ${4.5 * k}l${7.5 * k} ${-10 * k}`, 3 * k, '#2b6b3c') : ''}</g>`;
    if (p.wide) words += `<div class="tl-name" data-point="${esc(p.id)}" title="${esc(p.name)}" style="left:${p.tx - p.wide / 2}px;top:${base}px;width:${p.wide}px"><b>${esc(p.name)}</b><i${late ? ' class="late"' : ''}>${short(p.day)}</i></div>`;
  }
  if (!has.points.length) words += `<p class="tl-empty" style="top:${y - 44}px">Tie an event, a date or a to-do to this pin</p>`;
  return `<svg width="${l.w}" height="${l.h}" viewBox="0 0 ${l.w} ${l.h}">${svg}</svg>${words}`;
}
/** The pin of every point. A to-do's sits above or below its box, on the side its card is on. */
function pins(el, tl) {
  const { l } = drawn.get(tl.id), T = document.createElement('template');
  T.innerHTML = l.points.map((p) => `<div class="pin point" data-f="${esc(p.id)}" data-point="${esc(p.id)}" style="left:${p.x}px;top:${p.box ? l.y + (p.up ? -1 : 1) * (l.r * .81 + 11) : l.y}px;--c:${B.PINS[p.pin]}"></div>`).join('');
  el.querySelector('.paper').after(T.content);
}

/* ---------- keeping it right ---------- */
/** Before every step of undo: cards without a day leave, and timelines whose cards have changed are drawn again. */
function settle() {
  const S = B.S(), off = new Set();
  for (const tl of lines()) for (const id of membersOf(S.yarns, tl.id)) { const c = B.byId(id); if (isDated(c) && !dayOf(c)) for (const y of S.yarns) if (isTie(y, tl.id, id)) off.add(y); }
  if (off.size) { S.yarns = S.yarns.filter((y) => !off.has(y)); S.yarns = withoutDead(S); }
  redraw();
}
function redraw() {
  if (held) return;
  let any = false;
  for (const tl of lines()) if (B.els.has(tl.id) && drawn.get(tl.id)?.key !== JSON.stringify(read(tl))) { B.renderItem(tl); any = true; }
  if (any) B.drawYarn();
}
/** Puts a card on a timeline with a thread, or with the one that was just tied. */
function join(tl, card, y) {
  const S = B.S();
  if (has(tl, card.id)) { if (y) S.yarns = S.yarns.filter((o) => o !== y); return; } // once is enough
  const point = [tl.id, card.id];
  if (y) { y[y.a[0] === tl.id ? 'a' : 'b'] = point; y.c = colourOf(card); } else B.quietly(() => B.tie(card, tl, point, colourOf(card)));
  tl.w = Math.max(tl.w, Math.min(6000, roomFor(membersOf(S.yarns, tl.id).length)));
}
const colourOf = (card) => B.YARNS[THREAD[pinOf(card)]];
async function putOn(tlId, cardId) {
  let c = B.byId(cardId); if (!c) return;
  if (!dayOf(c)) { if (!(await askDay(c, undefined, false))) return; c = B.byId(cardId); }
  const tl = B.byId(tlId); if (tl && c) { join(tl, c); B.commit(); B.drawYarn(); }
}
function takeOff(tl, id) { const S = B.S(); S.yarns = S.yarns.filter((y) => !isTie(y, tl.id, id)); B.commit(); B.drawYarn(); }

/** Room for a new card near a place on the line: above or below it, on the free side. */
function spot(tl, x, w, h, covered = 0) { // covered: px at the right of the window that something lies over
  const a = (tl.rot * Math.PI) / 180, cx = tl.x + tl.w / 2 + (x - tl.w / 2) * Math.cos(a), H = heightOf(tl), all = B.S().items.filter((i) => i !== tl);
  const slope = (x - tl.w / 2) * Math.sin(a), tries = [];
  for (const up of [70, 190, 310]) for (const dx of [0, 1, -1, 2, -2, 3, -3, 4, -4]) for (const y of [tl.y + slope - h - up, tl.y + H + slope + up]) tries.push([cx + dx * 90 - w / 2, y]);
  const [L, T] = B.toWorld(10, 60), [R, Z] = B.toWorld(innerWidth - 10 - covered, innerHeight - 100), seen = ([l, t]) => l >= L && t >= T && l + w <= R && t + h <= Z; // where the owner is looking, if there is room
  const clear = tries.filter(([l, t]) => !all.some((i) => l < i.x + i.w + 12 && l + w + 12 > i.x && t < i.y + heightOf(i) + 12 && t + h + 12 > i.y)), free = clear.find(seen) || tries.find(seen) || clear[0] || tries[0];
  return [free[0] + w / 2, free[1] + 30];
}
const ROOM = { event: [440, 200], date: [226, 290], task: [230, 78] };
/** A real new card on the cork, already on the timeline. What is not written is not kept, thread and all. */
function fresh(tl, type, x) {
  const day = dayAt(drawn.get(tl.id).l, x), id = tl.id;
  const at = spot(tl, x, ...ROOM[type]);
  make(type, at, { day }, (card) => join(B.byId(id), card), at[1] < tl.y);
  redraw(); B.drawYarn();
}
/** Brings the card of a point into sight and chooses it. */
function visit(id) {
  const el = B.els.get(id); if (!el) return;
  const r = el.getBoundingClientRect(), V = B.V(), [w, h] = B.size();
  if (r.left < 20 || r.top < 60 || r.right > w - 20 || r.bottom > h - 110) B.setView({ x: V.x + w / 2 - (r.left + r.width / 2), y: V.y + h / 2 - 30 - (r.top + r.height / 2), s: V.s });
  B.select(id);
}

/* ---------- moving in time ---------- */
/** Where the pointer is along the paper, in the timeline's own pixels. */
function along(tl, el, e) { const r = el.getBoundingClientRect(), V = B.V(), a = (tl.rot * Math.PI) / 180; return (((e.clientX - r.left - r.width / 2) * Math.cos(a) + (e.clientY - r.top - r.height / 2) * Math.sin(a)) / V.s) + tl.w / 2; }
function press(e, tl, el, target) {
  const id = target.closest('[data-point]')?.dataset.point, card = B.byId(id); if (!card) return false;
  const l = drawn.get(tl.id).l, p = l.points.find((q) => q.id === id), sx = e.clientX, sy = e.clientY, day0 = card.day, name = !!target.closest('.tl-name'); if (!p) return false;
  B.select(tl.id);
  const mark = [...el.querySelectorAll('[data-point]')].filter((n) => n.dataset.point === id), x0 = along(tl, el, e);
  let moved = false;
  B.drag(e, (ev) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
    if (isLinked(card)) { if (!moved) theirs(card); moved = true; return; }
    moved = true; held = tl.id; document.body.classList.add('timing');
    const c = B.byId(id); if (!c) return;
    const x = Math.max(34, Math.min(tl.w - 34, p.x + along(tl, el, ev) - x0)), by = num(dayAt(l, x)) - num(dayAt(l, p.x)), day = addDays(day0, by);
    for (const n of mark) if (n instanceof SVGElement) n.setAttribute('transform', `translate(${x - p.x} 0)`); else n.style.translate = `${x - p.x}px 0`;
    if (c.day !== day) { shift(c, day); B.renderItem(c); const w = el.querySelector(`.tl-name[data-point="${CSS.escape(id)}"] i`); if (w) w.textContent = short(day); }
    B.drawYarn();
  }, () => {
    held = null; document.body.classList.remove('timing');
    if (moved) { drawn.delete(tl.id); B.commit(); B.drawYarn(); } else if (p.box && !name) setState(id, p.state === 'done' ? 'todo' : 'done');
  });
  return true;
}
/** A chiplet in its paper and its colours only: what is on it comes from the cards that are tied to it. */
class Timeline extends Chiplet {
  tilt = 0; def = { w: 900, show: 'all' };
  mend() {}
  fit() {}
  cls() { return ''; }
  body(tl) { return face(tl); }
  drawn(el, tl) { pins(el, tl); }
  press(e, tl, el, target) { return press(e, tl, el, target); }
  tied(tl, y, end) { // a card's own pin on the timeline's own pin: the card takes its place
    const from = y[end === 'a' ? 'b' : 'a'], card = B.byId(from[0]), S = B.S();
    if (card && y[end][1] === card.id && S.yarns.some((o) => o !== y && isTie(o, tl.id, card.id))) { S.yarns = S.yarns.filter((o) => o !== y); return; } // its own point: it is tied to that already
    if (!isDated(card) || !card.f.some((f) => f.id === from[1]) || !tl.f.some((f) => f.id === y[end][1])) return;
    if (dayOf(card)) return join(tl, card, y);
    S.yarns = S.yarns.filter((o) => o !== y); putOn(tl.id, card.id);
  }
  open(tl, e) { const id = e?.target.closest('[data-point]')?.dataset.point; if (id) visit(id); }
  resize(e, tl) {
    const a = (tl.rot * Math.PI) / 180, w0 = tl.w, sx = e.clientX, sy = e.clientY, { id } = tl;
    B.drag(e, (ev) => { const it = B.byId(id); if (!it) return; it.w = Math.round(Math.max(360, Math.min(6000, w0 + ((ev.clientX - sx) * Math.cos(a) + (ev.clientY - sy) * Math.sin(a)) / B.V().s))); B.refresh(it); }, () => B.commit());
    return true;
  }
  bar(tl) { return [['all', 'Everything'], ['today', 'From today']].map(([v, n]) => `<button data-act="show" data-v="${v}"${(tl.show === 'today') === (v === 'today') ? ' class="on"' : ''}>${n}</button>`).join('') + SEP + this.colours(tl); }
  act(tl, b) { if (b.dataset.act !== 'show') return false; tl.show = b.dataset.v; B.refresh(tl); B.buildBar(); B.commit(); return true; }
  menu(tl, e, target) {
    const el = B.els.get(tl.id), id = target.closest?.('[data-point]')?.dataset.point, card = B.byId(id);
    if (card) return [{ title: card.text || long(dayOf(card)) }, { label: 'Show its card', act: () => visit(id) }, ...(isLinked(card) ? [] : [{ label: 'Change the day', act: () => askDay(card, undefined, false) }]), { label: 'Take it off the timeline', act: () => takeOff(tl, id) },
      ...(card.type === 'task' ? [null, ...Object.entries(STATES).map(([s, [name]]) => ({ label: name, on: stateOf(card) === s, act: () => setState(id, s) }))] : [])];
    const x = Number.isFinite(e.clientX) ? along(tl, el, e) : tl.w / 2, day = dayAt(drawn.get(tl.id).l, x), again = () => B.byId(tl.id);
    return [{ title: long(day) }, ...[['event', 'New event'], ['task', 'New to-do'], ['date', 'New date card']].map(([t, label]) => ({ label, act: () => fresh(again(), t, x) })), null,
      { label: 'Everything', on: tl.show !== 'today', act: () => show('all') }, { label: 'From today', on: tl.show === 'today', act: () => show('today') }];
    function show(v) { const t = again(); t.show = v; B.refresh(t); B.buildBar(); B.commit(); }
  }
}

export function initTimeline(board) {
  B = board; board.types.timeline = new Timeline();
  board.onCommit(settle); board.onReset(() => { held = null; drawn.clear(); for (const tl of lines()) B.renderItem(tl); if (lines().length) B.drawYarn(); }); // now that every card has its height
  board.onMenu((it) => {
    if (!isDated(it)) return [];
    const all = lines(), on = all.filter((tl) => has(tl, it.id)), far = (tl) => Math.hypot(tl.x + tl.w / 2 - it.x - it.w / 2, tl.y - it.y), near = all.filter((tl) => !on.includes(tl)).sort((a, b) => far(a) - far(b))[0];
    return [...(near || on.length ? [null] : []), ...(near ? [{ label: on.length ? 'Put on another timeline' : 'Put on the timeline', act: () => putOn(near.id, it.id) }] : []), ...(on.length ? [{ label: 'Take off the timeline', act: () => { const t = B.byId(on[0].id); if (t) takeOff(t, it.id); } }] : [])];
  });
  return {
    visit, redraw,
    /** Puts something that was made elsewhere beside a timeline and ties it to it: make(position, low) answers with the card. */
    beside(id, day, size, covered, make) {
      const tl = B.byId(id); if (!isLine(tl)) return make(null, false);
      const l = drawn.get(id).l, x = l.x0 + Math.max(0, Math.min(1, (num(day) - l.lo) / (l.hi - l.lo || 1))) * (l.x1 - l.x0), at = spot(tl, x, ...size, covered), it = make(at, at[1] < tl.y); join(B.byId(id), it); return it;
    },
    add: () => B.addItem('timeline', { f: [{ id: B.uid(), k: 'pin', x: .024, y: .17, c: 5 }] }),
  };
}
