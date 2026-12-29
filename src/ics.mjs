// Reads calendars: a file that was dropped on the board, or everything a calendar's private address gives.
// Every event and every series becomes what one card can say. Days and times come out as the owner's clock shows them.
import ICAL from 'ical.js';
import { addDays, num, today, isDay } from './days.mjs';

ICAL.design.strict = false; // other programs are not always exact
const two = (n) => String(n).padStart(2, '0'), MOST = 20000; // how many times of one series are looked at

/* ---------- time zones a file only names ---------- */
const clocks = new Map();
class Named extends ICAL.Timezone { // the computer knows these by itself
  utcOffset(t) { const wall = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute), at = wall - this.ahead(wall) * 1000; return this.ahead(at); }
  ahead(utc) {
    const p = Object.fromEntries(clocks.get(this.tzid).formatToParts(new Date(utc)).map((x) => [x.type, +x.value]));
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(utc / 60000) * 60000) / 1000;
  }
}
function learn(tzid) {
  if (clocks.has(tzid) || ICAL.TimezoneService.has(tzid)) return;
  try { clocks.set(tzid, new Intl.DateTimeFormat('en-GB', { timeZone: tzid, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })); } catch { return; } // nobody knows it: the time stays as it is written
  ICAL.TimezoneService.register(tzid, new Named({ tzid }));
}

/* ---------- from text to events ---------- */
/** The events of a calendar, by name tag: { base, changed }. What cannot be read is left out, the rest is not. */
function open(text) {
  const root = new ICAL.Component(['vcalendar', [], []]), blocks = [], all = new Map(); let block = null, end = '', name = '';
  for (const line of String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (!/^[\w-]+[;:]/.test(line)) continue;
    const start = /^BEGIN:(VEVENT|VTIMEZONE)\s*$/i.exec(line);
    if (!block && start) { block = []; end = `END:${start[1].toUpperCase()}`; }
    if (block) { block.push(line); if (line.trim().toUpperCase() === end) { blocks.push(block); block = null; } } else if (/^X-WR-CALNAME[;:]/i.test(line)) name = line.slice(line.indexOf(':') + 1).replace(/\\(.)/g, '$1').trim();
  }
  const zones = new Set();
  for (const b of blocks) if (/TIMEZONE/i.test(b[0])) try { const z = new ICAL.Component(ICAL.parse(b.join('\r\n'))); zones.add(String(z.getFirstPropertyValue('tzid'))); root.addSubcomponent(z); } catch { /* the computer may know it */ }
  for (const b of blocks) if (/EVENT/i.test(b[0])) for (const l of b) { const z = /^(?:DTSTART|DTEND|RECURRENCE-ID|EXDATE|RDATE)[^:]*;TZID="?([^";:]+)/i.exec(l)?.[1]; if (z && !zones.has(z)) learn(z); }
  blocks.forEach((b, n) => {
    if (!/EVENT/i.test(b[0])) return;
    try {
      const c = new ICAL.Component(ICAL.parse(b.join('\r\n'))); if (!isDay(String(c.getFirstProperty('dtstart')?.jCal[3]).slice(0, 10))) return; // 30 February
      root.addSubcomponent(c);
      const uid = String(c.getFirstPropertyValue('uid') || `none ${n}`), e = all.get(uid) || { uid, base: null, changed: [] }; all.set(uid, e);
      if (c.hasProperty('recurrence-id')) e.changed.push(c); else e.base ||= c;
    } catch { /* this one is not readable */ }
  });
  return { name, all: [...all.values()] };
}

/* ---------- from an event to a card ---------- */
/** One moment as the owner's clock shows it: { day, time }, `lost` when its zone is unknown. */
function when(t, prop) {
  if (!t?.year) return null;
  const day = `${t.year}-${two(t.month)}-${two(t.day)}`; if (!isDay(day)) return null;
  if (t.isDate) return { day };
  const zone = prop?.getParameter('tzid'), floating = !t.zone || t.zone === ICAL.Timezone.localTimezone;
  if (floating) return { day, time: `${two(t.hour)}:${two(t.minute)}`, ...(zone ? { lost: zone } : {}) };
  const d = t.toJSDate(); return { day: today(d), time: `${two(d.getHours())}:${two(d.getMinutes())}` };
}
const cancelled = (c) => /^cancelled$/i.test(c.getFirstPropertyValue('status') || '');
const plain = (html) => html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
function rule(c) { // only what a card can say; anything finer is left to the calendar it came from
  const r = c.getFirstPropertyValue('rrule'); if (!r?.freq) return c.hasProperty('rdate') ? 'other' : '';
  const by = r.parts?.BYDAY || [], simple = !r.count && !r.until && !r.parts?.BYSETPOS && by.length < 2 && !/\d/.test(by[0] || '');
  return (simple && { DAILY1: by.length ? '' : 'day', WEEKLY1: 'week', WEEKLY2: '2weeks', MONTHLY1: 'month', YEARLY1: 'year' }[r.freq + r.interval]) || 'other';
}
function describe(c, start, end, mine = '') {
  const prop = c.getFirstProperty('dtstart'), a = when(start, prop), get = (k) => { const v = c.getFirstPropertyValue(k); return v == null ? '' : String(v).trim(); }; if (!a) return null;
  const b = when(end, c.getFirstProperty('dtend') || prop), e = { text: get('summary').slice(0, 200) || 'Event', day: a.day };
  if (a.time) {
    e.from = a.time;
    if (b?.time && b.day + b.time > a.day + a.time) { e.to = b.time; if (!(b.day === a.day || (b.day === addDays(a.day, 1) && b.time <= a.time))) e.end = b.day; }
  } else if (b && addDays(b.day, -1) > a.day) e.end = addDays(b.day, -1);
  const place = get('location'), web = [get('url'), get('x-google-conference'), place].find((v) => /^https?:\/\/\S+$/i.test(v));
  if (place && place !== web) e.place = place.slice(0, 300);
  const people = c.getAllProperties('attendee').map((p) => { const v = String(p.getFirstValue() || '').replace(/^mailto:/i, ''), n = p.getParameter('cn') || v; return mine && [v, n].includes(mine) ? '' : String(n); }).filter(Boolean);
  if (people.length) e.people = people.join(', ').slice(0, 500);
  if (web) e.link = web;
  const note = plain(get('description')).trim(); if (note) e.note = note.slice(0, 4000);
  if (a.lost) e.note = [e.note, `The time is as in “${a.lost}”, which Corkboard doesn’t know.`].filter(Boolean).join('\n\n');
  return e;
}
const event = (c, changed = []) => new ICAL.Event(c, { exceptions: changed, strictExceptions: true });
const single = (c, mine) => { const e = event(c); return describe(c, e.startDate, e.endDate, mine); };

/** The events in a calendar file, as cards. Changed single dates of a series are left out: the series is one card, on its first day. */
export function readIcs(text) {
  return open(text).all.flatMap(({ base }) => {
    try {
      if (!base || cancelled(base)) return [];
      const e = single(base), again = rule(base); if (e && again && again !== 'other') e.repeat = again;
      return e ? [e] : [];
    } catch { return []; }
  });
}

/* ---------- a whole calendar ---------- */
const last = (e) => e.end || (e.to && e.to <= e.from ? addDays(e.day, 1) : e.day), at = (e) => e.day + (e.from || '');
/** Of a series the next time from a day on, with whatever was changed about that one time; the last one when it is over. */
function nextOf(base, changed, from, mine) {
  const ev = event(base, changed), moved = changed.filter((c) => !cancelled(c)).map((c) => single(c, mine)).filter(Boolean);
  let best = null, past = null, t, n = 0, skipped = null;
  const early = num(from) - Math.ceil(Math.max(0, ev.duration?.toSeconds?.() || 0) / 86400) - 2, times = ev.iterator();
  const tell = (time) => { const d = ev.getOccurrenceDetails(time); return cancelled(d.item.component) ? null : describe(d.item.component, d.startDate, d.endDate, mine); };
  while (!best && n++ < MOST && (t = times.next())) {
    if (Date.UTC(t.year, t.month - 1, t.day) / 864e5 < early) { skipped = t.clone(); continue; } // years of old times are not worth a closer look
    const e = tell(t.clone()); if (!e) continue;
    if (last(e) >= from) best = e; else past = e;
  }
  for (const e of moved) if (last(e) >= from && (!best || at(e) < at(best))) best = e; // one that was put off to another day
  return best || past || (skipped && tell(skipped)) || single(base, mine);
}
/** Everything in a calendar, once each: what a card can say, with `uid`, the `tags` of the Corkboard cards it was made from, and of a series the next time from a day on. */
export function readCalendar(text, from = today()) {
  if (!/^\s*(\uFEFF)?BEGIN:VCALENDAR/i.test(text)) throw new Error('no calendar');
  const { name, all } = open(text), events = [];
  for (const { uid, base, changed } of all) try {
    if (base && cancelled(base)) continue;
    let e, again = '';
    if (!base) { const own = changed.filter((c) => !cancelled(c)).map((c) => single(c, name)).filter(Boolean).sort((a, b) => (at(a) < at(b) ? -1 : 1)); e = own.find((x) => last(x) >= from) || own.at(-1); } // invited to single times of someone's series
    else if ((again = rule(base))) try { e = nextOf(base, changed, from, name); } catch { e = single(base, name); } else e = single(base, name);
    if (!e) continue;
    if (again) e.repeat = again;
    const tags = [...(e.note || '').matchAll(/\bCorkboard ([a-z0-9]{4,12})\b/g)].map((m) => m[1]);
    events.push({ uid, ...(tags.length ? { tags } : {}), ...e, last: last(e) });
  } catch { /* this one is not readable, the others are */ }
  return { name, events: events.sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : 0)) };
}
