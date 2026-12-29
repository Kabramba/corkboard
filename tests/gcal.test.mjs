import test from 'node:test';
import assert from 'node:assert/strict';
import { googleUrl, icsFile } from '../src/gcal.mjs';
import { readIcs } from '../src/ics.mjs';

const ev = { id: 'k3f9x2ab', type: 'event', text: 'Night run & more', day: '2027-01-09', from: '20:00', to: '06:00', place: 'Lab 3', people: 'Priya, tom@example.org', link: 'https://x.org/a?b=1&c=2', note: 'Early!\nReally', repeat: '2weeks', remind: 60 };
const q = (c, z) => new URL(googleUrl(c, z)).searchParams;
test('an event that ends after midnight', () => {
  const u = new URL(googleUrl(ev, 'Asia/Kolkata')); assert.equal(u.origin + u.pathname, 'https://calendar.google.com/calendar/render'); const p = u.searchParams;
  assert.equal(p.get('action'), 'TEMPLATE'); assert.equal(p.get('text'), 'Night run & more'); assert.equal(p.get('dates'), '20270109T200000/20270110T060000'); assert.equal(p.get('ctz'), 'Asia/Kolkata'); assert.equal(p.get('location'), 'Lab 3');
  assert.equal(p.get('recur'), 'RRULE:FREQ=WEEKLY;INTERVAL=2'); assert.equal(p.get('add'), 'tom@example.org'); assert.match(p.get('details'), /Early!\nReally\n\nWith Priya, tom@example.org\nhttps:\/\/x.org\/a\?b=1&c=2\nReminder: an hour before\n\nCorkboard k3f9x2ab$/);
});
test('whole days end on the day after', () => {
  assert.equal(q({ id: 'a', type: 'event', text: 'x', day: '2027-01-31' }).get('dates'), '20270131/20270201'); assert.equal(q({ id: 'a', type: 'event', text: 'x', day: '2027-01-30', end: '2027-02-02' }).get('dates'), '20270130/20270203');
  assert.equal(q({ id: 'a', type: 'task', text: 'Book', day: '2027-01-14' }).get('dates'), '20270114/20270115'); assert.equal(q({ id: 'a', type: 'date', text: '', day: '2027-01-14' }).get('text'), '14 January 2027');
});
test('an event without an end takes an hour, also over midnight', () => { assert.equal(q({ id: 'a', type: 'event', text: 'x', day: '2027-01-31', from: '23:30' }).get('dates'), '20270131T233000/20270201T003000'); });
test('several days with times', () => { assert.equal(q({ id: 'a', type: 'event', text: 'x', day: '2027-01-01', end: '2027-01-03', from: '09:00', to: '08:00' }).get('dates'), '20270101T090000/20270103T080000'); });
test('a calendar file', () => {
  const f = icsFile([{ ...ev, text: 'A, b; c\\d ' + 'é'.repeat(60) }, { id: 'z', type: 'task', text: 'Book', day: '2027-01-14' }], new Date(Date.UTC(2026, 11, 29, 10))), lines = f.split('\r\n');
  assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75), 'no line is longer than 75 bytes'); assert.equal(lines[0], 'BEGIN:VCALENDAR'); assert.equal(lines.at(-1), '');
  const flat = f.replace(/\r\n /g, ''); assert.match(flat, /SUMMARY:A\\, b\\; c\\\\d é{60}\r\n/); assert.match(flat, /DTSTART:20270109T200000\r\nDTEND:20270110T060000/); assert.match(flat, /DTSTART;VALUE=DATE:20270114\r\nDTEND;VALUE=DATE:20270115/);
  assert.match(flat, /RRULE:FREQ=WEEKLY;INTERVAL=2/); assert.match(flat, /BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:[^\r]+\r\nTRIGGER:-PT60M\r\nEND:VALARM/); assert.match(flat, /UID:k3f9x2ab@corkboard/); assert.match(flat, /DTSTAMP:20261229T100000Z/); assert.match(flat, /DESCRIPTION:Early!\\nReally/);
});

const ics = (...l) => ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', ...l, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
test('what goes out comes back the same', () => {
  const [e] = readIcs(icsFile([{ ...ev, text: 'A, b; c\\d ' + 'é'.repeat(60) }])); assert.deepEqual([e.text, e.day, e.from, e.to, e.end, e.place, e.repeat], ['A, b; c\\d ' + 'é'.repeat(60), '2027-01-09', '20:00', '06:00', undefined, 'Lab 3', '2weeks']);
  const all = readIcs(icsFile([{ id: 'a', text: 'x', day: '2027-01-30', end: '2027-02-02' }, { id: 'b', text: 'y', day: '2027-01-30' }])); assert.deepEqual(all.map((x) => [x.day, x.end]), [['2027-01-30', '2027-02-02'], ['2027-01-30', undefined]]);
});
test('times from another zone are shown on the owner’s clock', () => {
  const at = new Date(Date.UTC(2027, 6, 1, 8, 0)), own = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  assert.equal(readIcs(ics('DTSTART:20270701T080000Z', 'SUMMARY:x'))[0].from, own); assert.equal(readIcs(ics('DTSTART;TZID=Europe/Berlin:20270701T100000', 'SUMMARY:x'))[0].from, own); assert.equal(readIcs(ics('DTSTART;TZID=Nowhere/Land:20270701T100000', 'SUMMARY:x'))[0].from, '10:00');
});
test('files from other programs', () => {
  const [e] = readIcs(ics('DTSTART:20270109T090000', 'DURATION:PT1H30M', 'SUMMARY:Seminar', 'DESCRIPTION:<b>Bring</b><br>the logger', 'ATTENDEE;CN="Priya R";ROLE=X:mailto:p@example.org', 'BEGIN:VALARM', 'DESCRIPTION:ring', 'END:VALARM', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE')); assert.deepEqual([e.to, e.note, e.people, e.repeat], ['10:30', 'Bring\nthe logger', 'Priya R', undefined]);
  assert.equal(readIcs(ics('DTSTART:20270109', 'RRULE:FREQ=WEEKLY;BYDAY=SA'))[0].repeat, 'week'); assert.deepEqual(readIcs(ics('SUMMARY:no day')), []); assert.deepEqual(readIcs('nonsense'), []); assert.deepEqual(readIcs(ics('DTSTART:20270230', 'SUMMARY:x')), []);
});
const outlook = (zone, ...l) => ['BEGIN:VCALENDAR', 'BEGIN:VTIMEZONE', `TZID:${zone}`, 'BEGIN:STANDARD', 'DTSTART:16010101T020000', 'TZOFFSETFROM:-0700', 'TZOFFSETTO:-0800', 'RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=1SU;BYMONTH=11', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:16010101T020000', 'TZOFFSETFROM:-0800', 'TZOFFSETTO:-0700', 'RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=2SU;BYMONTH=3', 'END:DAYLIGHT', 'END:VTIMEZONE', 'BEGIN:VEVENT', ...l, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
test('Outlook names its zones differently', () => {
  for (const [day, name] of [['20270115', 'winter'], ['20270715', 'summer'], ['20270313', 'the day before the change'], ['20270315', 'the day after it'], ['20271108', 'autumn']]) {
    const own = readIcs(ics(`DTSTART;TZID=America/Los_Angeles:${day}T100000`, 'SUMMARY:x'))[0], out = readIcs(outlook('Pacific Standard Time', `DTSTART;TZID=Pacific Standard Time:${day}T100000`, `DTEND;TZID="Pacific Standard Time":${day}T110000`, 'SUMMARY:x'))[0];
    assert.deepEqual([out.day, out.from], [own.day, own.from], name);
  }
  assert.match(readIcs(ics('DTSTART;TZID=Nowhere/Land:20270701T100000', 'SUMMARY:x', 'DESCRIPTION:hi'))[0].note, /^hi\n\n.*Nowhere\/Land/s);
});
test('an address never gets too long for a browser', () => {
  const u = googleUrl({ ...ev, note: 'Ünicode & more. '.repeat(1200), text: 'é'.repeat(200) }, 'Asia/Kolkata'); assert.ok(u.length <= 2000, String(u.length)); const p = new URL(u).searchParams; assert.match(p.get('details'), /Corkboard k3f9x2ab$/); assert.match(p.get('details'), /…/); assert.equal(p.get('location'), 'Lab 3');
});
