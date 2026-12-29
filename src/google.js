// Events from Google Calendar on the board: setting a calendar up, choosing what goes on the board, and keeping those cards right.
// Corkboard only ever reads a calendar. Fetching and the private address are the app's (electron/calendars.js), reading is ics.mjs,
// and what a calendar may change on a card is follow.mjs.
import { today, long, monthOf, weekday } from './days.mjs';
import { REPEAT } from './gcal.mjs';
import { changes, onBoard, patch } from './follow.mjs';
import { sent, smallWide } from './cards.js';
import { readAll } from './reading.js';
import { mode, esc } from './mode.js';

const OFTEN = 15 * 60e3, SOON = 60e3, TINT = [2, 0, 1, 5, 3], MOST = 200, WIDE = 380;
let B, cards, line;
let known = [], cals = [], looking = null, looked = 0, later = 0, down = false, picker = null;
const parsed = new Map(); // calendar → { key, events } as they were last read

/** Asks the app; what went wrong comes back in words. */
async function ask(name, ...args) {
  const r = await window.desk.calendars(name, ...args).catch(() => ({ error: 'That didn’t work.' }));
  return r?.error !== undefined ? { error: r.error } : { value: r.value };
}

/* ---------- looking ---------- */
function look() {
  return looking ||= (async () => {
    const { value: got } = await ask('read'); looked = Date.now(); if (!got) return;
    const d = new Date(), day = today(d), time = d.toTimeString().slice(0, 5), zone = Intl.DateTimeFormat().resolvedOptions().timeZone, next = [];
    for (const { id, name, fresh, why, text, mark } of got) {
      const key = `${mark} ${day} ${time.slice(0, 2)} ${zone}`, // a night that is over makes room for the next one within the hour
        was = parsed.get(id), c = { id, name, fresh, why, events: was?.events || [] };
      if (was?.key !== key && text) try { c.events = (await readAll(text, day, time)).events; parsed.set(id, { key, events: c.events }); } catch { c.fresh = false; c.why = 'It can’t be read.'; }
      next.push(c);
    }
    cals = next.filter((c) => known.some((k) => k.id === c.id)); follow(); drawPicker();
  })().finally(() => { looking = null; drawPicker(); });
}
const busy = () => down || mode() !== 'board' || !!document.querySelector('#items :is(.filling, textarea)');
/** Brings the cards of this board up to what the calendars say. Not a step of undo: the owner did nothing. */
function follow() {
  clearTimeout(later);
  const list = changes(B.S().items.filter((i) => !B.strange(i)), cals, today()); if (!list.length) return;
  if (busy()) { later = setTimeout(follow, 1500); return; } // nothing moves under the owner's hand
  const by = new Map(list.map((c) => [c.id, c]));
  B.amend((i) => by.has(i.id), (i) => { const c = by.get(i.id); patch(i, c); cards.fit(i, c.set); });
  for (const { id } of list) B.renderItem(B.byId(id));
  line.redraw(); B.drawYarn(); B.buildBar(); // no commit: that could make a step of undo, and take redo away
}

/* ---------- choosing ---------- */
const span = (e) => (e.from ? e.from + (e.to ? ` to ${e.to}` : '') : e.end ? `until ${long(e.end, e.day)}` : ''), at = (e) => e.day + (e.from || '');
const about = (e, c) => [span(e), REPEAT[e.repeat] || (e.repeat ? 'Repeats' : ''), e.place, cals.length > 1 && c.name].filter(Boolean).join(' · ');
/** Everything there is to choose from, each event once: what is coming up, and what is over only when it is looked for. */
function offers(words) {
  const seen = new Set(), now = today(), all = cals.flatMap((c) => c.events.map((e) => [e, c])).filter(([e]) => !seen.has(e.uid) && seen.add(e.uid)).sort(([a], [b]) => (at(a) < at(b) ? -1 : 1));
  const q = words.toLowerCase().split(/\s+/).filter(Boolean), fits = q.length ? all.filter(([e]) => { const t = `${e.text} ${e.place || ''} ${e.people || ''} ${long(e.day, '')}`.toLowerCase(); return q.every((w) => t.includes(w)); }) : all;
  return { next: fits.filter(([e]) => e.last >= now), over: q.length ? fits.filter(([e]) => e.last < now).reverse() : [] };
}
function drawPicker() {
  if (!picker) return;
  const { list } = picker, had = document.activeElement, on = list.contains(had) && picker.shown[had.dataset.n]?.[0].uid, top = list.scrollTop, set = picker.foot.contains(had);
  const { next, over } = offers(picker.input.value), items = B.S().items, now = today(); let month = '';
  picker.shown = [...next, ...over].slice(0, MOST);
  list.innerHTML = picker.shown.map(([e, c], n) => {
    const title = e.last < now ? 'Earlier' : e.day < now ? 'Now' : `${monthOf(e.day)}${e.day.slice(0, 4) === now.slice(0, 4) ? '' : ' ' + e.day.slice(0, 4)}`, head = title === month ? '' : `<h5>${title}</h5>`, there = onBoard(items, e); month = title;
    return `${head}<button data-n="${n}"${there ? ' class="on" title="On the board. Click to see it."' : ''}><i><b>${+e.day.slice(8)}</b>${title === 'Earlier' ? monthOf(e.day).slice(0, 3) : weekday(e.day).slice(0, 3)}</i><span>${esc(e.text)}<small>${esc(about(e, c))}</small></span>${there ? '<em>✓</em>' : ''}</button>`;
  }).join('') || `<p>${looking ? 'Looking…' : picker.input.value.trim() ? 'Nothing found.' : 'Nothing is coming up.'}</p>`;
  const wrong = cals.filter((c) => !c.fresh);
  picker.foot.innerHTML = (wrong.length ? `<small>${wrong.map((c) => `${esc(c.name)}: ${esc(c.why || '')} ${c.events.length ? 'This is how it was before.' : ''}`).join('<br>')}</small>` : `<small>${looking ? 'Looking…' : 'Click to put one on the board'}</small>`) + '<button data-set>Calendars…</button>';
  // Whoever was in the list stays in it: without a place for the keys they would go to the board.
  list.scrollTop = top;
  if (on !== false) (list.querySelector(`[data-n="${picker.shown.findIndex(([e]) => e.uid === on)}"]`) || picker.input).focus({ preventScroll: true }); else if (set) picker.foot.querySelector('button').focus();
}
/** A free place for a small card, where the owner is looking and the list does not cover it. */
function free(w, h = 100) {
  const [L, T] = B.toWorld(30, 74), [R, Z] = B.toWorld(Math.max(w + 60, innerWidth - WIDE - 40), innerHeight - 130), stepX = Math.max(40, (R - L) / 30), stepY = Math.max(24, (Z - T) / 30);
  const all = B.S().items.map((i) => [i.x - 14, i.y - 14, i.x + i.w + 14, i.y + (B.els.get(i.id)?.offsetHeight || 80) + 14]);
  for (let y = T; y + h <= Z; y += stepY) for (let x = L; x + w <= R; x += stepX) if (!all.some(([a, b, c, d]) => x < c && x + w > a && y < d && y + h > b)) return [x + w / 2, y + 30];
  return [(L + R) / 2, (T + Z) / 2];
}
function pick([e, c]) {
  const have = onBoard(B.S().items, e); if (have) return line.visit(have.id);
  const colour = TINT[Math.max(0, known.findIndex((k) => k.id === c.id)) % TINT.length], w = Math.min(440, smallWide(e.text)), make = (pos, low) => cards.pick(e, { uid: e.uid, cal: c.id, name: c.name }, pos || free(w), colour, low);
  if (picker.line) line.beside(picker.line, e.day, [w, 100], WIDE + 20, make); else make(null);
  B.commit(); B.drawYarn(); drawPicker();
}
function closePicker() { picker?.box.remove(); picker = null; removeEventListener('pointerdown', away, true); }
const away = (e) => { if (picker && !picker.box.contains(e.target)) closePicker(); };
/** The list of what is coming up; for a timeline, what is chosen is tied to it. */
function openPicker(timeline = null) {
  if (!known.length) return setUp(timeline);
  closePicker();
  const box = document.createElement('div'); box.className = 'glassmenu gpick'; box.style.width = WIDE + 'px';
  box.innerHTML = '<input class="mtype" placeholder="Find an event" spellcheck="false" aria-label="Find an event"><div class="glist"></div><footer></footer>'; document.body.append(box);
  picker = { box, line: timeline, input: box.querySelector('input'), list: box.querySelector('.glist'), foot: box.querySelector('footer'), shown: [] };
  picker.input.oninput = drawPicker;
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if ('set' in b.dataset) { closePicker(); setUp(timeline); } else { b.focus({ preventScroll: true }); pick(picker.shown[b.dataset.n]); } };
  box.oncontextmenu = (e) => e.preventDefault();
  box.onkeydown = (e) => {
    e.stopPropagation(); if (e.isComposing) return;
    const all = [...picker.list.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (e.key === 'Escape') closePicker();
    else if (e.key === 'ArrowDown') { e.preventDefault(); all[Math.min(i + 1, all.length - 1)]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) all[i - 1].focus(); else picker.input.focus(); }
    else if (e.key === 'Enter' && document.activeElement === picker.input) { e.preventDefault(); all[0]?.click(); }
  };
  addEventListener('pointerdown', away, true);
  if (Date.now() - looked > SOON) look();
  drawPicker(); picker.input.focus();
}

/* ---------- setting up ---------- */
const PAGE = 'https://calendar.google.com/calendar/r/settings';
/** The sheet where calendars are added and taken away. `then`: go on to choosing for this timeline, or for the board (null). */
function setUp(then) {
  const { modal } = B, close = () => { modal.hidden = true; modal.innerHTML = ''; };
  modal.innerHTML = `<form class="sheet small cals"><header>Calendars<small>Corkboard only reads them. Nothing in your calendar is ever changed.</small></header><div class="body"><div class="callist"></div>
    <ol><li>Open <a data-page>Google Calendar’s settings</a> and click your calendar under <b>Settings for my calendars</b>.</li><li>Under <b>Integrate calendar</b>, copy the <b>Secret address in iCal format</b>.</li><li>Paste it here:</li></ol>
    <input name="address" class="calin" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" autocomplete="off" spellcheck="false" aria-label="The secret address">
    <input name="called" class="calin" placeholder="What do you call it? (Uni, Work…)" maxlength="60" autocomplete="off" spellcheck="false" aria-label="Its name">
    <p class="calsay" role="status"></p>
    <p class="about">Whoever has this address can read the calendar. It stays on this computer and never goes into a board. Events you put on a board do go along when you share that board.</p>
    </div><footer><button type="button" data-x>Done</button><button class="go">Add</button></footer></form>`;
  modal.hidden = false;
  const form = modal.querySelector('form'), list = modal.querySelector('.callist'), { address, called } = form.elements, note = modal.querySelector('.calsay'), go = modal.querySelector('.go');
  const draw = () => { list.innerHTML = known.map((k) => { const c = cals.find((x) => x.id === k.id); return `<div class="opt"><span><b>${esc(k.name)}</b><small>${c ? (c.fresh ? 'Up to date' : esc(c.why || '')) : 'Looking…'}</small></span><button type="button" data-id="${esc(k.id)}">Remove</button></div>`; }).join(''); };
  draw(); if (known.length && (!cals.length || Date.now() - looked > SOON)) look().then(() => { if (list.isConnected) draw(); });
  address.focus();
  modal.querySelector('[data-x]').onclick = close;
  modal.querySelector('[data-page]').onclick = () => window.open(PAGE, '_blank', 'noopener');
  list.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Cards stay'; b.classList.add('warn'); return; }
    const { id } = b.dataset; await ask('forget', id); known = known.filter((k) => k.id !== id); cals = cals.filter((c) => c.id !== id); parsed.delete(id); draw();
  };
  form.onkeydown = (e) => { if (e.key === 'Escape') close(); };
  form.onsubmit = async (e) => {
    e.preventDefault(); if (go.disabled) return;
    note.className = 'calsay'; note.textContent = 'Looking…'; go.disabled = true;
    const r = await ask('add', address.value, called.value); go.disabled = false;
    if (r.error !== undefined) { note.className = 'calsay bad'; note.textContent = r.error; return; }
    known.push(r.value); await looking; await look(); if (!form.isConnected) return;
    if (then !== undefined) { close(); openPicker(then); } else { address.value = called.value = ''; note.textContent = `“${r.value.name}” is here. A right-click on Title card shows what is coming up.`; draw(); }
  };
}

const ICON = '<svg viewBox="0 0 26 20" aria-hidden="true"><path d="M4 3H22V18H4Z" fill="#fdfbf3"/><path d="M4 3H22V7H4Z" fill="#2f6fd1"/><path d="M8 1.500v3M18 1.500v3" stroke="#3a3230" stroke-width="1.600"/><path d="M7.500 10.500h3M11.500 10.500h3M15.500 10.500h3M7.500 14.500h3M11.500 14.500h3" stroke="#9a8f80" stroke-width="1.700"/></svg>';
export function initGoogle(board, c, l) {
  B = board; cards = c; line = l;
  const entry = (timeline) => [null, { label: 'From Google Calendar…', icon: timeline ? '' : ICON, act: () => openPicker(timeline) }];
  cards.more.push(() => entry(null));
  board.onMenu((it, target) => (it.type === 'timeline' && !board.strange(it) && !target?.closest?.('[data-point]') ? entry(it.id) : []));
  addEventListener('pointerdown', () => { down = true; }, true); for (const up of ['pointerup', 'pointercancel', 'blur']) addEventListener(up, () => { down = false; }, true);
  board.onReset(() => { closePicker(); follow(); }); // an older step of undo may not know the latest yet
  const due = () => { const fresh = Date.now() - sent.at < 10 * 60e3; if (known.length && document.visibilityState === 'visible' && Date.now() - looked > (fresh ? SOON : OFTEN)) look(); };
  return {
    setUp: () => setUp(),
    async start() {
      known = (await ask('list')).value || [];
      if (known.length) look();
      setInterval(due, 20000);
      addEventListener('focus', () => { if (known.length && Date.now() - looked > (Date.now() - sent.at < 30 * 60e3 ? 15e3 : SOON * 5)) look(); }); // back from Google's page, perhaps
    },
  };
}
