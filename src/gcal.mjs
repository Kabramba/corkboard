// Events and to-dos on their way out: Google's own page with everything filled in, or a calendar file for any other program.
// Every one carries its Corkboard id in the notes, so that it can be recognised when it comes back.
import { addDays, long } from './days.mjs';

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
