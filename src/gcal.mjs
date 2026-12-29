// Events and to-dos on their way out: Google's own page with everything filled in, or a calendar file for any other program.
// Every one carries its Corkboard id in the notes, so that it can be recognised when it comes back.
import { addDays, long, today, isDay } from './days.mjs';

export const REPEAT = { day: 'Every day', week: 'Every week', '2weeks': 'Every two weeks', month: 'Every month', year: 'Every year' };
export const REMIND = { 0: 'When it starts', 10: '10 minutes before', 30: 'Half an hour before', 60: 'An hour before', 1440: 'A day before', 10080: 'A week before' };
const RULE = { day: 'FREQ=DAILY', week: 'FREQ=WEEKLY', '2weeks': 'FREQ=WEEKLY;INTERVAL=2', month: 'FREQ=MONTHLY', year: 'FREQ=YEARLY' };
const flat = (day, time) => day.replace(/-/g, '') + (time ? `T${time.replace(':', '')}00` : '');
export const tagOf = (card) => `Corkboard ${card.id}`;
const name = (c) => c.text?.trim() || long(c.day, '');

/** From when to when: [start, end] as calendars write it. Whole days end on the day after the last. */
function span(c) {
  if (!c.from) return [flat(c.day), flat(addDays(c.end && c.end > c.day ? c.end : c.day, 1))];
  let end = c.end && c.end > c.day ? c.end : c.day, to = c.to;
  if (!to) { const h = +c.from.slice(0, 2) + 1; to = String(h % 24).padStart(2, '0') + c.from.slice(2); }
  if (end === c.day && to <= c.from) end = addDays(end, 1);
  return [flat(c.day, c.from), flat(end, to)];
}
const words = (c, more) => [c.note?.trim(), [c.people?.trim() && `With ${c.people.trim()}`, c.link?.trim(), more].filter(Boolean).join('\n'), tagOf(c)].filter(Boolean).join('\n\n');

const LONGEST = 2000; // Windows hands no longer address to a browser
export function googleUrl(c, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  for (let card = { ...c }; ; ) {
    const url = fillIn(card, zone), over = url.length - LONGEST; if (over <= 0) return url;
    const k = ['note', 'people', 'link', 'place', 'text'].find((x) => card[x]?.length > 40); if (!k) return url;
    card[k] = card[k].slice(0, Math.max(20, card[k].length - Math.max(20, Math.ceil(over / 9)))).trimEnd().replace(/…$/, '') + '…';
  }
}
function fillIn(c, zone) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: name(c), dates: span(c).join('/'), details: words(c, REMIND[c.remind] && `Reminder: ${REMIND[c.remind].toLowerCase()}`) }); // Google's page takes no reminders, so it is said in the notes
  if (c.from && zone) p.set('ctz', zone);
  if (c.place) p.set('location', c.place);
  if (RULE[c.repeat]) p.set('recur', 'RRULE:' + RULE[c.repeat]);
  const mails = (c.people || '').match(/[^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+/g); if (mails) p.set('add', mails.join(','));
  return 'https://calendar.google.com/calendar/render?' + p;
}

const clean = (t) => String(t).replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n');
function fold(line) { // at most 75 bytes, never in the middle of a letter
  const out = ['']; let n = 0; const size = new TextEncoder();
  for (const ch of line) { const b = size.encode(ch).length; if (n + b > 75) { out.push(' '); n = 1; } out[out.length - 1] += ch; n += b; }
  return out.join('\r\n');
}
export function icsFile(cards, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Corkboard//Corkboard//EN'];
  for (const c of cards) {
    const [a, b] = span(c), k = c.from ? ':' : ';VALUE=DATE:';
    L.push('BEGIN:VEVENT', `UID:${c.id}@corkboard`, `DTSTAMP:${stamp}`, `DTSTART${k}${a}`, `DTEND${k}${b}`, `SUMMARY:${clean(name(c))}`, `DESCRIPTION:${clean(words(c))}`);
    if (c.place) L.push(`LOCATION:${clean(c.place)}`);
    if (RULE[c.repeat]) L.push(`RRULE:${RULE[c.repeat]}`);
    if (c.remind >= 0 && c.remind !== '' && c.remind != null) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(name(c))}`, `TRIGGER:-PT${+c.remind}M`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  return [...L, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

/* ---------- calendar files from elsewhere ---------- */
const two = (n) => String(n).padStart(2, '0'), unclean = (t) => t.replace(/\\([nN,;\\])/g, (m, c) => (/n/i.test(c) ? '\n' : c));
/** The moment a clock in `zone` shows this time. */
function inZone(utc, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utc)).map((x) => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
}
/** How far a zone that is described in the file itself was from Greenwich at a moment of its own clock, in minutes; undefined when it is not described. */
function described(zone, wall) {
  let best; const y = new Date(wall).getUTCFullYear();
  for (const part of zone?.parts || []) {
    const s = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/.exec(part.DTSTART || ''), o = /^([+-])(\d\d)(\d\d)/.exec(part.TZOFFSETTO || ''); if (!s || !o) continue;
    const r = Object.fromEntries((part.RRULE || '').split(';').map((x) => x.split('='))), by = /^(-?\d)(SU|MO|TU|WE|TH|FR|SA)$/.exec(r.BYDAY || ''), until = r.UNTIL ? +r.UNTIL.slice(0, 4) : 9999;
    for (const year of part.RRULE ? [y - 1, y].filter((n) => n >= +s[1] && n <= until) : [+s[1]]) {
      const m = +(r.BYMONTH || s[2]) - 1; let d = +s[3];
      if (by) { const want = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].indexOf(by[2]), n = +by[1], first = new Date(Date.UTC(year, m, 1)).getUTCDay(), last = new Date(Date.UTC(year, m + 1, 0)); d = n > 0 ? 1 + ((want - first + 7) % 7) + (n - 1) * 7 : last.getUTCDate() - ((last.getUTCDay() - want + 7) % 7) + (n + 1) * 7; }
      const at = Date.UTC(year, m, d, +s[4], +s[5]); if (at <= wall && (!best || at > best.at)) best = { at, off: (o[1] === '-' ? -1 : 1) * (+o[2] * 60 + +o[3]) };
    }
  }
  return best?.off;
}
/** One date of a calendar file as the owner's clock shows it: { day, time }. The time of a zone nobody knows is left as it is, and marked `lost`. */
function when(v, zone, zones) {
  const r = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?$/.exec(v || ''); if (!r) return null;
  const day = `${r[1]}-${r[2]}-${r[3]}`; if (!isDay(day)) return null;
  if (!r[4]) return { day };
  if (!r[6] && !zone) return { day, time: `${r[4]}:${r[5]}` };
  const wall = Date.UTC(r[1], r[2] - 1, r[3], r[4], r[5]); let at = wall;
  if (!r[6]) try { at = wall - (inZone(wall, zone) - wall); at -= inZone(at, zone) - wall; } catch { // Outlook has names of its own, and describes them in the file
    const off = described(zones.get(zone), wall); if (off === undefined) return { day, time: `${r[4]}:${r[5]}`, lost: zone };
    at = wall - off * 60000;
  }
  const d = new Date(at); return { day: today(d), time: `${two(d.getHours())}:${two(d.getMinutes())}` };
}
const length = (v) => { const r = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(v || ''); return r ? ((+r[1] || 0) * 7 + (+r[2] || 0)) * 1440 + (+r[3] || 0) * 60 + (+r[4] || 0) : 0; };
function rule(v) { // only what a card can say; anything finer is left to the calendar it came from
  const r = Object.fromEntries((v || '').split(';').map((x) => x.split('='))), n = +(r.INTERVAL || 1);
  if (!r.FREQ || r.COUNT || r.UNTIL || r.BYSETPOS || /,|\d/.test(r.BYDAY || '')) return '';
  return { DAILY1: r.BYDAY ? '' : 'day', WEEKLY1: 'week', WEEKLY2: '2weeks', MONTHLY1: 'month', YEARLY1: 'year' }[r.FREQ + n] || '';
}
/** The events in a calendar file, as cards. Changed single dates of a series are left out: the series is one card. */
export function readIcs(text) {
  const out = [], zones = new Map(); let e = null, inside = 0, zone = null;
  for (const line of String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const r = /^([\w-]+)((?:;[^:"]*(?:"[^"]*"[^:"]*)*)?):(.*)$/.exec(line); if (!r) continue;
    const [, key, more, v] = r, k = key.toUpperCase();
    if (k === 'BEGIN' && v === 'VTIMEZONE') { zone = { parts: [] }; continue; }
    if (zone) { if (k === 'TZID') zones.set(v, zone); else if (k === 'BEGIN') zone.parts.push({}); else if (k === 'END' && v === 'VTIMEZONE') zone = null; else if (zone.parts.length) zone.parts.at(-1)[k] = v; continue; }
    if (k === 'BEGIN' && v === 'VEVENT') { e = { guests: [] }; inside = 0; continue; }
    if (!e) continue;
    if (k === 'BEGIN') { inside++; continue; } // an alarm has a description of its own
    if (k === 'END' && v !== 'VEVENT') { inside--; continue; }
    if (k !== 'END') { if (!inside) { if (k === 'ATTENDEE') e.guests.push(/CN="?([^";:]+)/i.exec(more)?.[1] || v.replace(/^mailto:/i, '')); else e[k] = { v, zone: /TZID="?([^";:]+)/i.exec(more)?.[1] }; } continue; }
    const a = when(e.DTSTART?.v, e.DTSTART?.zone, zones), get = (x) => unclean(e[x]?.v || '').trim();
    if (a && !e['RECURRENCE-ID'] && e.STATUS?.v !== 'CANCELLED') {
      const c = { text: get('SUMMARY').slice(0, 200) || 'Event', day: a.day }; let b = when(e.DTEND?.v, e.DTEND?.zone, zones);
      if (a.time) {
        c.from = a.time;
        if (!b?.time && e.DURATION) { const t = new Date(Date.UTC(...a.day.split('-').map((x, i) => x - (i === 1)), ...a.time.split(':')) + length(e.DURATION.v) * 60000).toISOString(); b = { day: t.slice(0, 10), time: t.slice(11, 16) }; }
        if (b?.time && (b.day !== a.day || b.time !== a.time)) { c.to = b.time; if (b.day > a.day && !(b.day === addDays(a.day, 1) && b.time <= a.time)) c.end = b.day; }
      } else { const last = b ? addDays(b.day, -1) : a.day; if (last > a.day) c.end = last; }
      if (get('LOCATION')) c.place = get('LOCATION').slice(0, 300);
      if (e.guests.length) c.people = e.guests.join(', ').slice(0, 500);
      if (/^https?:/.test(get('URL'))) c.link = get('URL');
      if (get('DESCRIPTION')) c.note = get('DESCRIPTION').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').slice(0, 4000);
      if (a.lost) c.note = [c.note, `The time is as in “${a.lost}”, which Corkboard doesn’t know.`].filter(Boolean).join('\n\n');
      const again = rule(e.RRULE?.v); if (again) c.repeat = again;
      out.push(c);
    }
    e = null;
  }
  return out;
}
