// To-dos, events and dates: papers with a day on them. Each one is itself; a timeline only shows them.
import { today, num, addDays, long, by, short, countdown, nextTime, parseDay, parseTime, monthOf, weekday, isDay } from './days.mjs';
import { googleUrl, icsFile, REPEAT, REMIND } from './gcal.mjs';
import { readFile } from './reading.js';
import { dayField, pickDay, closeMonth } from './month.js';
import { wide } from './families/item.js';
import { Card } from './families/card.js';
import { Chiplet } from './families/chiplet.js';
import { esc } from './mode.js';

let B, now = today();
export const DATED = ['task', 'event', 'date'];
export const STATES = { todo: ['To do', 4], doing: ['Doing', 1], done: ['Done', 3] };
const TINTS = [3, 2, 0, 1, 5]; // the board's pin colours, for events and dates
export const stateOf = (it) => (Object.hasOwn(STATES, it.state) ? it.state : 'todo');
/** The day a card stands on: of something that repeats, the next one. */
export const dayOf = (it, t = now) => (!isDay(it.day) ? null : it.type === 'event' ? nextTime(it, t) : it.day);
/** The last day of an event that takes several, or nothing. */
export const lastOf = (it, t = now) => (it.type === 'event' && isDay(it.day) && it.end > it.day ? addDays(dayOf(it, t), num(it.end) - num(it.day)) : undefined);
/** Another first day. What takes several days keeps its length. */
export function shift(it, day) { if (it.end && isDay(it.day)) it.end = addDays(it.end, num(day) - num(it.day)); it.day = day; }
/** The pin that goes with a card, as a number of the board's pin colours. */
export const pinOf = (it) => (it.type === 'task' ? STATES[stateOf(it)][1] : Math.max(0, B.PINS.indexOf(it.c)));

const line = (d, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  day: 'M4.5 6h15v13.5h-15ZM4.5 10.500h15M8.5 3.500v4M15.5 3.500v4', time: 'M12 6.500V12l3.6 2.200M12 3.500a8.5 8.5 0 1 0 .01 0Z', place: 'M12 21s6.8-6 6.8-11.200a6.8 6.8 0 0 0-13.6 0C5.2 15 12 21 12 21ZM12 7.600a2.3 2.3 0 1 0 .01 0Z',
  people: 'M9 11.400a3.4 3.4 0 1 0-.01 0ZM2.8 19.500c.5-3.6 3-5.4 6.2-5.400s5.7 1.8 6.2 5.400M16.3 11.200a2.8 2.8 0 0 0 0-5.600M17.6 14.300c2.1.6 3.4 2.3 3.7 5', link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  bell: 'M12 4a5.5 5.5 0 0 1 5.5 5.500c0 5 2 6.5 2 6.500h-15s2-1.5 2-6.500A5.5 5.5 0 0 1 12 4ZM10 19.500a2.2 2.2 0 0 0 4 0', again: 'M5 11a7 7 0 0 1 12-4.500L19.5 9M19.5 4.500V9H15M19 13a7 7 0 0 1-12 4.500L4.5 15M4.5 19.500V15H9',
};

/* ---------- changing one ---------- */
/** Changes a paper by id: undo may have replaced it, or taken it away, while something was asked. */
function change(id, fn) { const it = B.byId(id); if (!it) return; fn(it); B.refresh(it); B.buildBar(); B.commit(); }
/** Which of the board's thread colours goes with a pin colour. */
export const THREAD = [0, 3, 1, 2, 4, 5];
/** Its pins that wear its colour go along when the colour changes, and so do its threads to a timeline. */
function recolour(it, fn) {
  const was = pinOf(it); fn(it); const now = pinOf(it);
  for (const f of it.f) if (f.k === 'pin' && f.c === was) f.c = now;
  for (const y of B.S().yarns) if (y.c === B.YARNS[THREAD[was]] && (y.a?.[1] === it.id || y.b?.[1] === it.id) && (y.a[0] === it.id || y.b[0] === it.id)) y.c = B.YARNS[THREAD[now]];
}
export const setState = (id, s) => change(id, (it) => recolour(it, (i) => { i.state = s; }));
/* ---------- in the calendar ---------- */
export const isLinked = (it) => !!it.gcal?.uid;
/** The day of a card on Google's page. */
const openDay = (it) => { const [y, m, d] = (dayOf(it) || now).split('-').map(Number); window.open(`https://calendar.google.com/calendar/r/day/${y}/${m}/${d}`, '_blank', 'noopener'); };
/** True, and it is said, when something can only be changed in the calendar. */
export function theirs(it) { if (isLinked(it)) B.toast(it.gcal.gone ? 'This was in Google Calendar and no longer is. A right-click makes it a card of your own.' : 'This comes from Google Calendar. Change it there, and it changes here too.'); return isLinked(it); }
const mark = (it) => (isLinked(it) ? (it.gcal.gone ? 'No longer in Google Calendar' : 'In Google Calendar') : ''), markHint = (it) => esc(`${mark(it)}${it.gcal.name ? ` (${it.gcal.name})` : ''}. Click to open that day.`);
export const sent = { at: 0 }; // when something last went out to Google

export const setDay = (id, day) => change(id, (it) => { if (!day) delete it.day; else shift(it, day); if (it.type === 'task') it.w = Math.max(it.w, Math.round(lineOf(it))); });
const rectOf = (it, part) => (B.els.get(it.id).querySelector(part) || B.els.get(it.id)).getBoundingClientRect();
/** Asks for the day of a card, beside the card. Resolves to the day, or to nothing when it was not given. */
export async function askDay(it, part = '.tday', none) { if (theirs(it)) return undefined; const { id } = it, d = await pickDay(rectOf(it, part), it.day, { none }); if (d !== undefined) setDay(id, d); return d; }
const put = (it, k, v) => { if (v) it[k] = v; else delete it[k]; };
/** A new one is only kept once something was written on it. */
const drop = (it) => B.takeOff(it.id);

/** What was read from a file may be anything. What a card cannot be drawn with is put right or left out, the rest stays as it was. */
const mend = (it) => {
  if (typeof it.text !== 'string') it.text = Number.isFinite(it.text) ? String(it.text) : '';
  for (const k of ['note', 'place', 'people', 'link', 'repeat']) if (k in it && typeof it[k] !== 'string') delete it[k];
  for (const k of ['from', 'to']) if (k in it && !/^([01]\d|2[0-3]):[0-5]\d$/.test(it[k])) delete it[k];
  if ('day' in it && !isDay(it.day)) delete it.day;
  if (it.type !== 'task') it.day ||= now;
  if (it.gcal && !(typeof it.gcal.uid === 'string' && typeof it.gcal.cal === 'string')) delete it.gcal;
  if ('end' in it && !(isDay(it.end) && it.end > it.day)) delete it.end;
  if ('big' in it && !(it.big > 0)) delete it.big;
  if (it.w < least(it)) it.w = least(it);
};
const longest = (text, font) => Math.max(0, ...text.split(/\s+/).map((w) => wide(w, font)));
/** How narrow a card may be: no word and no month on it is ever broken in two, unless it is a very long one. */
function least(it) {
  if (it.type === 'task') return Math.round(Math.max(200, lineOf(it)));
  const [min, beside, font] = it.type === 'date' ? [150, 38, '700 22px Lora'] : it.small ? [170, 84 + FOLDED, '700 21px Lora'] : [320, 190, '700 25px Lora'];
  return Math.round(Math.min(440, Math.max(min, beside + longest(it.text, font))));
}

/* ---------- to-dos ---------- */
const lineOf = (it) => 172 + (dayOf(it) ? wide(byWords(dayOf(it)), '700 14.5px Excalifont') : 0) + (it.note ? 27 : 0) + (isLinked(it) ? 27 : 0); // what stands under the words
const fitTask = (it) => { it.w = Math.round(Math.max(200, lineOf(it), Math.min(430, 96 + wide(it.text, '19px Excalifont')))); };
const byWords = (day) => { const w = by(day, now); return /day|tomorrow/.test(w) ? w : 'by ' + w; };
function writeTask(it, fresh) {
  if (theirs(it)) return;
  B.fillLine(it, B.els.get(it.id).querySelector('.tname'), { value: it.text, max: 300, hint: 'What has to be done?' }, (i, v) => { if (v) i.text = v; else if (fresh) return drop(i); fitTask(i); });
}
function writeNote(it) {
  const el = B.els.get(it.id).querySelector('.content'), box = document.createElement('div'); box.className = 'tnotes'; el.append(box);
  B.fill(it, box, `<textarea class="line" name="note" placeholder="Notes" maxlength="20000" spellcheck="false">${esc(it.note || '')}</textarea>`, (i, n) => { put(i, 'note', n.querySelector('textarea').value.trim()); i.w = Math.max(i.w, Math.round(lineOf(i))); });
}
/** A chiplet whose icon is a box to tick. Its tick and its state keep their own colours, so they say the same on every paper. */
class Todo extends Chiplet {
  def = { w: 230, state: 'todo' };
  mend(it) { mend(it); }
  least(it) { return least(it); }
  fit(it) { fitTask(it); }
  cls() { return ''; }
  body(it) {
    const s = stateOf(it), day = dayOf(it);
    return `<div class="todo is-${s}"><i class="box" data-do="box">${line('M7 16L13 22L24 8', '0 0 30 30')}</i><div><b class="tname">${esc(it.text)}</b><div class="tmeta"><i class="state" data-do="state">${STATES[s][0].toLowerCase()}</i>${
      day ? `<i class="tday${s !== 'done' && day < now ? ' late' : ''}" data-do="day">${byWords(day)}</i>` : ''}${it.note ? `<i class="tmark" data-do="note" title="${esc(it.note.slice(0, 600))}">${line('M5 6.5h14M5 12h14M5 17.500h8')}</i>` : ''}${isLinked(it) ? `<i class="tmark gmark${it.gcal.gone ? ' off' : ''}" data-do="gcal" title="${markHint(it)}">${line(I.day)}</i>` : ''}</div></div></div>`;
  }
  tap(it, node) {
    const what = node.closest?.('[data-do]')?.dataset.do, all = Object.keys(STATES), s = stateOf(it);
    if (what === 'box') setState(it.id, s === 'done' ? 'todo' : 'done');
    if (what === 'state') setState(it.id, all[(all.indexOf(s) + 1) % 3]);
    if (what === 'day') askDay(it);
    if (what === 'note') writeNote(it);
    if (what === 'gcal') openDay(it);
  }
  copied(it) { delete it.gcal; }
  open(it, e) { if (!e?.target.closest('[data-do]')) writeTask(it); }
  /** Its state is changed on the paper itself, or by a right-click. */
  bar(it) { return '<button data-act="day">Day</button><button data-act="note">Notes</button><i class="sep"></i>' + this.colours(it); }
  act(it, b) {
    const { act } = b.dataset;
    if (act === 'day') askDay(it); else if (act === 'note') writeNote(it); else return false;
    return true;
  }
  menu(it) { return [...Object.entries(STATES).map(([s, [name]]) => ({ label: name, on: stateOf(it) === s, act: () => setState(it.id, s) })), null,
    ...(isLinked(it) ? [] : [{ label: it.day ? 'Change the day' : 'Give it a day', act: () => askDay(it) }]), { label: it.note ? 'Read the notes' : 'Write notes', act: () => writeNote(it) }, ...(isLinked(it) ? [] : [{ label: 'Change the words', act: () => writeTask(it) }]), ...calendar(it)]; }
}

/* ---------- events ---------- */
const FOLDED = 60; // px between the day and the end of a minimised card that are not its name
function fold(it, on) { // the middle of its upper edge stays where it is
  const was = it.w; recall(it, on);
  it.x += (was - it.w) / 2;
}
/** How wide a minimised card is. */
export const smallWide = (text) => Math.round(Math.max(200, 82 + FOLDED + wide(text, '700 21px Lora')));
function recall(it, on) {
  if (!!it.small === on) return;
  if (on) { it.big = it.w; it.small = true; it.w = Math.min(it.w, smallWide(it.text)); } else { it.w = it.big > 0 ? it.big : 440; delete it.big; delete it.small; }
}
function timeWords(it) {
  const last = lastOf(it), until = last ? long(last, dayOf(it)) : ''; // the year only when it is another one
  if (!it.from) return until && `until ${until}`;
  if (!it.to) return it.from + (until && ` until ${until}`);
  return `${it.from} to ${it.to}${until ? ` on ${until}` : it.to <= it.from ? ' the next day' : ''}`;
}
const safeLink = (v) => (/^https?:\/\/\S+$/i.test(v || '') ? v : '');
const linkWords = (v) => { try { const u = new URL(v); return u.host.replace(/^www\./, '') + (u.pathname.length > 1 ? u.pathname : ''); } catch { return v; } };
const row = (icon, html) => (html ? `<p>${line(I[icon])}<span>${html}</span></p>` : '');
const select = (name, none, all, value) => `<select name="${name}"><option value="">${none}</option>${Object.entries(all).map(([k, w]) => `<option value="${k}"${String(value) === k ? ' selected' : ''}>${w}</option>`).join('')}</select>`;
const field = (it, name, hint, more = '') => `<input class="line" name="${name}" value="${esc(it[name] || '')}" placeholder="${hint}" maxlength="500" spellcheck="false"${more}>`;
const values = (node) => (name) => node.querySelector(`[name=${name}]`).value.trim();
/** The day that was typed. What cannot be read is said, and the old one stays. */
function readDay(it, text, old = now) { const d = parseDay(text); if (!d && text) B.toast(`“${text}” is not a day Corkboard can read, so it stays ${long(it.day || old, now)}.`); return d || it.day || old; }
/** Of an event from the calendar only the notes are the owner's. */
function writeOwn(it) {
  const { id } = it; if (it.small) { change(id, (i) => fold(i, false)); it = B.byId(id); }
  const el = B.els.get(id).querySelector('.ev > div:last-child'), box = document.createElement('div'); box.className = 'nt'; el.querySelector('.nt')?.remove(); el.append(box);
  B.fill(it, box, `<textarea class="line" name="note" placeholder="Your own notes" maxlength="20000" spellcheck="false">${esc(it.note || '')}</textarea>`, (i, n) => put(i, 'note', n.querySelector('textarea').value.trim()));
  grow(box.querySelector('textarea'));
}
function writeEvent(it, fresh) {
  if (isLinked(it)) return writeOwn(it);
  const { id } = it, folded = !!it.small; if (folded) { fold(it, false); B.refresh(it); }
  const node = B.els.get(id).querySelector('.content'), lab = (icon, html) => `<label>${line(I[icon])}${html}</label>`;
  B.fill(it, node, `<div class="evf"><input class="line evn" name="text" value="${esc(it.text)}" placeholder="What is it?" maxlength="200" spellcheck="false" autofocus>
    ${lab('day', '<input class="line" name="day" placeholder="9 January"><em>to</em><input class="line" name="end" placeholder="the same day">')}${lab('time', field(it, 'from', 'all day') + '<em>to</em>' + field(it, 'to', ''))}
    ${lab('place', field(it, 'place', 'Where?'))}${lab('people', field(it, 'people', 'With whom?'))}${lab('link', field(it, 'link', 'A link'))}
    ${lab('bell', select('remind', 'No reminder', REMIND, it.remind))}${lab('again', select('repeat', 'Once', REPEAT, it.repeat))}
    <textarea class="line" name="note" placeholder="Notes" maxlength="20000" spellcheck="false">${esc(it.note || '')}</textarea></div>`, (i, n) => {
    const v = values(n), day = readDay(i, v('day')), from = parseTime(v('from')), to = parseTime(v('to'));
    if (fresh && !v('text') && !['place', 'people', 'link', 'note', 'from'].some(v)) return drop(i);
    i.text = v('text') || i.text || 'Event'; shift(i, day);
    if (v('end') !== n.querySelector('[name=end]').was) { // read from the first day on: “2 jan” after 28 December is next year's
      const end = parseDay(v('end'), day);
      if (!v('end') || end === day) delete i.end; else if (end > day) i.end = end; else B.toast(end ? `${long(end, day)} is before the first day, so the last one stays as it was.` : `“${v('end')}” is not a day Corkboard can read, so the last one stays as it was.`);
    }
    if (v('from') && !from) B.toast(`“${v('from')}” is not a time Corkboard can read. Write it like 20:00.`);
    put(i, 'from', from || (v('from') && i.from)); put(i, 'to', i.from && (to || (v('to') && i.to)));
    for (const k of ['place', 'people', 'note', 'repeat']) put(i, k, v(k));
    const link = v('link'); put(i, 'link', !link || /^[a-z]+:/i.test(link) || !/^[\w-]+(\.[\w-]+)+/.test(link) ? link : 'https://' + link);
    if (v('remind') === '') delete i.remind; else i.remind = +v('remind');
    if (folded) fold(i, true);
  });
  for (const k of ['day', 'end']) { const f = node.querySelector(`[name=${k}]`); dayField(f, it[k]); f.was = f.value; }
  grow(node.querySelector('textarea'));
}
function grow(ta) { const fit = () => { ta.style.height = '0'; ta.style.height = Math.max(ta.scrollHeight, 30) + 'px'; B.drawYarn(); }; fit(); ta.addEventListener('input', fit); }
const tints = (it) => TINTS.map((n) => `<button class="swatch${it.c === B.PINS[n] ? ' on' : ''}" data-act="tint" data-v="${n}" style="--c:${B.PINS[n]}" title="Colour"></button>`).join('') + '<i class="sep"></i>';
const tint = (it, b) => { if (b.dataset.act !== 'tint') return false; change(it.id, (i) => recolour(i, (j) => { j.c = B.PINS[b.dataset.v]; })); return true; };
/** A card that stands on a day, in one of five colours. */
class DayCard extends Card {
  mend(it) { mend(it); }
  least(it) { return least(it); }
  bar(it) { return tints(it); }
  act(it, b) { return tint(it, b); }
}
class EventCard extends DayCard {
  def = { w: 440 };
  body(it) {
    const day = dayOf(it) || now, n = +day.slice(8), btn = `<i class="fold" data-do="fold" title="${it.small ? 'Show everything' : 'Minimise'}">${line(it.small ? 'M7 12h10M12 7v10' : 'M7 12h10')}</i>`;
    if (it.small) return `${btn}${isLinked(it) ? `<i class="gmark${it.gcal.gone ? ' off' : ''}" data-do="gcal" title="${markHint(it)}">${line(I.day)}</i>` : ''}<div class="sm"><div class="day"><strong>${n}</strong><i>${monthOf(day).slice(0, 3)}</i></div><div><h2>${esc(it.text)}</h2>${it.gcal?.gone ? '<small>no longer in the calendar</small>' : ''}</div></div>`;
    const link = safeLink(it.link), year = day.slice(0, 4) === now.slice(0, 4) || by(day, now) === long(day, day) ? '' : ' ' + day.slice(0, 4);
    return `${btn}<div class="ev"><div class="day"><b>${weekday(day).slice(0, 3)}</b><strong>${n}</strong><i>${monthOf(day)}${year}</i></div><div><h2>${esc(it.text)}</h2>${row('time', esc(timeWords(it)))}${row('place', esc(it.place || ''))}${row('people', esc(it.people || ''))}${
      row('link', link ? `<a href="${esc(link)}">${esc(linkWords(link))}</a>` : esc(it.link || ''))}${row('bell', REMIND[it.remind] || '')}${row('again', REPEAT[it.repeat] || (it.repeat === 'other' ? 'Repeats' : ''))}${isLinked(it) ? row('day', `<a data-do="gcal"${it.gcal.gone ? ' class="off"' : ''} title="${markHint(it)}">${mark(it)}</a>`) : ''}${it.note ? `<div class="nt">${esc(it.note)}</div>` : ''}</div></div>`;
  }
  tap(it, node) { const what = node.closest?.('[data-do]')?.dataset.do; if (what === 'fold') change(it.id, (i) => fold(i, !i.small)); if (what === 'gcal') openDay(it); }
  copied(it) { delete it.gcal; }
  open(it, e) { if (!e?.target.closest('[data-do]')) writeEvent(it); }
  menu(it) { return [{ label: isLinked(it) ? 'Write your own notes' : 'Change it', act: () => writeEvent(it) }, { label: it.small ? 'Show everything' : 'Minimise', act: () => change(it.id, (i) => fold(i, !i.small)) }, ...(safeLink(it.link) ? [{ label: 'Open the link', act: () => window.open(it.link, '_blank', 'noopener') }] : []), ...calendar(it)]; }
}

/* ---------- dates ---------- */
const RING = '<svg viewBox="0 0 150 40" preserveAspectRatio="none" aria-hidden="true"><path d="M9 21C6 5 40 3 78 4C122 5 146 10 143 22C141 36 104 37 70 36C32 35 5 31 11 15"/></svg>';
function writeDate(it, fresh) {
  const node = B.els.get(it.id).querySelector('.content');
  B.fill(it, node, `<div class="dt dtf"><div class="mo"><i></i><i></i><input class="line" name="day" placeholder="9 January"${fresh ? ' autofocus' : ''}></div>
    <input class="line dn" name="text" value="${esc(it.text)}" placeholder="What is on this day?" maxlength="200" spellcheck="false"${fresh ? '' : ' autofocus'}><label><input type="checkbox" name="count"${it.count === false ? '' : ' checked'}> Count the days</label></div>`, (i, n) => {
    const v = values(n); i.day = readDay(i, v('day')); i.text = v('text'); if (n.querySelector('[name=count]').checked) delete i.count; else i.count = false;
    i.w = Math.max(i.w, least(i));
  });
  const day = node.querySelector('[name=day]'); dayField(day, it.day);
  if (fresh) day.addEventListener('picked', () => node.querySelector('[name=text]').focus());
}
class DateCard extends DayCard {
  def = { w: 226 };
  open(it) { writeDate(it); }
  body(it) {
    const day = dayOf(it) || now, year = day.slice(0, 4) === now.slice(0, 4) || Math.abs(Date.parse(day) - Date.parse(now)) < 183 * 864e5 ? '' : `<small>${day.slice(0, 4)}</small>`;
    return `<div class="dt"><div class="mo"><i></i><i></i>${monthOf(day)}${year}</div><strong>${+day.slice(8)}</strong>${it.text ? `<h2>${esc(it.text)}</h2>` : ''}${it.count === false ? '' : `<div class="cd">${countdown(day, now)}${RING}</div>`}</div>`;
  }
  menu(it) { return [{ label: 'Change the day', act: () => askDay(it, '.mo', false) }, { label: it.text ? 'Change the words' : 'Write something on it', act: () => writeDate(it) }, { label: 'Count the days', on: it.count !== false, act: () => change(it.id, (i) => { if (i.count === false) delete i.count; else i.count = false; }) }]; }
}

/* ---------- out to a calendar ---------- */
const calendar = (it) => (isLinked(it) ? [null, { label: 'Open in Google Calendar', act: () => openDay(it) }, { label: 'Make it my own card', act: () => change(it.id, (i) => { i.gcal = null; if (i.repeat === 'other') delete i.repeat; }) }] : !isDay(it.day) ? [] : [null, { label: 'Add to Google Calendar', act: () => { sent.at = Date.now(); if (it.gcal === null) B.amend((i) => i.id === it.id, (i) => { if (i.gcal === null) delete i.gcal; }); window.open(googleUrl(it), '_blank', 'noopener'); } },
  { label: 'Save as a calendar file', act: async () => { const n = await window.desk.call('saveCalendar', it.text, icsFile([it])); if (typeof n === 'string') B.toast(`Saved as ${n}.`); } }]);

/* ---------- new ones ---------- */
const START = { task: (it) => writeTask(it, true), event: (it) => writeEvent(it, true), date: (it) => writeDate(it, true) };
/** Puts a new, empty one on the board and starts writing on it; `then` can do more with it that belongs to the same step.
 *  `low`: its pin goes to the lower edge, for a thread that leaves downwards. */
export function make(type, pos, more = {}, then, low) {
  const pin = { task: [4, .955, .2], event: [3, .5, .04], date: [0, .5, .05] }[type];
  const it = B.quietly(() => B.addItem(type, { ...(type === 'task' ? {} : { day: now, c: B.PINS[pin[0]] }), ...more, f: [{ id: B.uid(), k: 'pin', x: pin[1], y: low ? 1 - pin[2] : pin[2], c: pin[0] }] }, pos));
  then?.(it); START[type](it); return it;
}
const S = (b) => `<svg viewBox="0 0 26 20" aria-hidden="true">${b}</svg>`, P = '<path d="M1 2H25V18H1Z" fill="#fdfbf3"/>';
const KINDS = [
  { label: 'Title card', icon: S(P + '<path d="M1 2H25V5H1Z" fill="#c9493b"/>'), act: () => B.edit(B.addItem('card')) },
  { label: 'Event card', icon: S(P + '<path d="M1 2H25V5H1Z" fill="#2e8b57"/><path d="M4 8h5v7H4Z" fill="#2e8b57"/><path d="M12 9h10M12 13h7" stroke="#9a8f80" stroke-width="1.6"/>'), act: () => make('event') },
  { label: 'Date card', icon: S('<path d="M5 1H21V19H5Z" fill="#fdfbf3"/><path d="M5 1H21V6H5Z" fill="#c9493b"/><path d="M10.5 9.5 12.5 8.500V16M15 9h3l-2 7" fill="none" stroke="#3a3230" stroke-width="1.7"/><path d="M5 6.400H21" stroke="#2b2622" stroke-width="1.2"/>'), act: () => make('date') },
];

export function initCards(board) {
  const more = []; // what else a right-click on Title card offers
  B = board; Object.assign(board.types, { task: new Todo(), event: new EventCard(), date: new DateCard() });
  board.addMenu('card', () => [...KINDS, ...more.flatMap((fn) => fn())]);
  board.onReset(closeMonth);
  // Papers that say "tomorrow" or "12 days left" have to be right after midnight too.
  const turn = () => {
    if (today() === now) return;
    now = today();
    for (const it of B.S().items) if ((DATED.includes(it.type) || it.type === 'timeline') && !B.strange(it) && !B.els.get(it.id)?.querySelector('.filling')) B.renderItem(it);
    B.drawYarn();
  };
  setInterval(turn, 20000); addEventListener('focus', turn);
  return {
    make, more,
    /** After the calendar has changed what is written on a card: as wide as it has to be. */
    fit(it, changed) { if (it.type === 'task') fitTask(it); else if (it.small && 'text' in changed) { delete it.small; it.w = it.big > 0 ? it.big : 440; recall(it, true); } },
    /** An event of the calendar, small, on the board. `low`: its pin is at the lower edge, for a thread that leaves downwards. */
    pick: (e, gcal, pos, c, low) => { const { uid, tags, last, note, warn, ...rest } = e; return B.quietly(() => { const it = B.addItem('event', { ...rest, ...(warn ? { note: warn } : {}), c: B.PINS[c], gcal, f: [{ id: B.uid(), k: 'pin', x: .5, y: low ? .92 : .06, c }] }, pos); recall(it, true); it.x = pos[0] - it.w / 2; B.renderItem(it); return it; }); },
    /** A calendar file becomes event cards, unless it is a whole calendar. */
    async takeFile(file, pos) {
      if (!/\.(ics|vcs)$/i.test(file.name) || file.size > 5e6) return false;
      let all; try { all = await readFile(await file.text()); } catch { return false; }
      if (all.length > 12) { B.toast(`There are ${all.length} events in this calendar, too many for a board. It is here as a file.`); return false; }
      if (!all.length) return false;
      const [x, y] = pos || B.toWorld(innerWidth / 2, innerHeight / 3);
      B.batch(() => all.forEach((e, n) => { const it = B.addItem('event', { ...e, c: B.PINS[3], f: [{ id: B.uid(), k: 'pin', x: .5, y: .04, c: 3 }] }, [x + (n % 4) * 300, y + (n >> 2) * 110]); if (all.length > 1) { recall(it, true); B.renderItem(it); } }));
      return true;
    },
  };
}
