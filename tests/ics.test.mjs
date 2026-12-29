import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readCalendar } from '../src/ics.mjs';
import { icsFile } from '../src/gcal.mjs';

const BERLIN = ['BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE'];
const cal = (...events) => ['BEGIN:VCALENDAR', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN', 'VERSION:2.0', 'X-WR-CALNAME:me@example.org', ...BERLIN, ...events.flatMap((e) => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
const read = (from, ...e) => readCalendar(cal(...e), from).events;
const clock = (y, m, d, h, min = 0) => { const t = new Date(Date.UTC(y, m - 1, d, h, min)); return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
const B = 'TZID=Europe/Berlin';

test('single events, in the order they come', () => {
  const l = read('2027-01-01', ['UID:b@google.com', 'DTSTART;VALUE=DATE:20270110', 'DTEND;VALUE=DATE:20270113', 'SUMMARY:Fair'], ['UID:a@google.com', 'DTSTART:20270105T190000Z', 'DTEND:20270105T200000Z', 'SUMMARY:Call\\, short', 'LOCATION:Lab 3', 'X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij', 'ATTENDEE;CN=me@example.org;X-NUM-GUESTS=0:mailto:me@example.org', 'ATTENDEE;CN=Priya R;PARTSTAT=ACCEPTED:mailto:p@example.org']);
  assert.deepEqual(l.map((e) => [e.uid, e.text, e.day, e.end, e.last]), [['a@google.com', 'Call, short', l[0].day, undefined, l[0].last], ['b@google.com', 'Fair', '2027-01-10', '2027-01-12', '2027-01-12']]);
  assert.deepEqual([l[0].from, l[0].place, l[0].people, l[0].link], [clock(2027, 1, 5, 19), 'Lab 3', 'Priya R', 'https://meet.google.com/abc-defg-hij']);
  assert.equal(readCalendar(cal(), '2027-01-01').name, 'me@example.org');
});
test('a series stands there with its next time, through summer and winter', () => {
  const s = ['UID:s', `DTSTART;${B}:20260105T100000`, `DTEND;${B}:20260105T113000`, 'RRULE:FREQ=WEEKLY;BYDAY=MO', 'SUMMARY:Group'];
  for (const [from, day, utc] of [['2026-03-24', '2026-03-30', [2026, 3, 30, 8]], ['2026-03-17', '2026-03-23', [2026, 3, 23, 9]], ['2027-01-04', '2027-01-04', [2027, 1, 4, 9]], ['2031-07-01', '2031-07-07', [2031, 7, 7, 8]]]) { const [e] = read(from, s); assert.deepEqual([e.day, e.from, e.repeat], [day, clock(...utc), 'week'], from); }
});
test('times taken out, put off, called off or changed', () => {
  const s = ['UID:s', `DTSTART;${B}:20270104T100000`, `DTEND;${B}:20270104T110000`, 'RRULE:FREQ=WEEKLY', `EXDATE;${B}:20270111T100000`, 'SUMMARY:Group'], at = (day) => [`RECURRENCE-ID;${B}:${day}T100000`, 'UID:s'];
  assert.equal(read('2027-01-05', s)[0].day, '2027-01-18');
  assert.deepEqual(read('2027-01-12', s, [...at('20270118'), `DTSTART;${B}:20270120T150000`, `DTEND;${B}:20270120T160000`, 'SUMMARY:Group, elsewhere']).map((e) => [e.day, e.text]), [['2027-01-20', 'Group, elsewhere']]);
  assert.equal(read('2027-01-12', s, [...at('20270118'), `DTSTART;${B}:20270118T100000`, 'STATUS:CANCELLED'])[0].day, '2027-01-25');
  assert.equal(read('2027-01-12', s, [...at('20270201'), `DTSTART;${B}:20270113T100000`, `DTEND;${B}:20270113T110000`, 'SUMMARY:Sooner'])[0].text, 'Sooner');
  assert.equal(read('2027-01-13', ['UID:z', 'DTSTART:20270104T090000Z', 'RRULE:FREQ=WEEKLY', 'SUMMARY:x'], ['UID:z', 'RECURRENCE-ID:20270111T090000Z', 'DTSTART:20270115T090000Z', 'SUMMARY:put off from before today'])[0].text, 'put off from before today');
});
test('a series that is over keeps its last time, and is not lost', () => {
  const [e] = read('2027-06-01', ['UID:s', 'DTSTART;VALUE=DATE:20270101', 'RRULE:FREQ=DAILY;UNTIL=20270105', 'SUMMARY:x']); assert.deepEqual([e.day, e.repeat], ['2027-01-05', 'other']);
  assert.equal(read('2027-06-01', ['UID:s', 'DTSTART;VALUE=DATE:20100101', 'RRULE:FREQ=DAILY;COUNT=5', 'SUMMARY:x'])[0].day, '2010-01-05');
});
test('what a card can say about repeating', () => {
  for (const [r, w] of [['FREQ=DAILY', 'day'], ['FREQ=WEEKLY;INTERVAL=2', '2weeks'], ['FREQ=MONTHLY', 'month'], ['FREQ=YEARLY', 'year'], ['FREQ=WEEKLY;BYDAY=MO,WE', 'other'], ['FREQ=MONTHLY;BYDAY=2TU', 'other'], ['FREQ=WEEKLY;COUNT=3', 'other']]) assert.equal(read('2027-01-01', ['UID:a', 'DTSTART;VALUE=DATE:20270105', `RRULE:${r}`, 'SUMMARY:x'])[0].repeat, w, r);
});
test('something that is still going on is still coming up', () => { assert.equal(read('2027-01-12', ['UID:s', 'DTSTART;VALUE=DATE:20260110', 'DTEND;VALUE=DATE:20260114', 'RRULE:FREQ=YEARLY', 'SUMMARY:Fair'])[0].day, '2027-01-10'); });
test('invited to single times of someone else’s series', () => {
  const l = read('2027-01-10', ['UID:o', 'RECURRENCE-ID:20270105T090000Z', 'DTSTART:20270105T090000Z', 'SUMMARY:One'], ['UID:o', 'RECURRENCE-ID:20270112T090000Z', 'DTSTART:20270112T090000Z', 'SUMMARY:Two']); assert.deepEqual(l.map((e) => e.text), ['Two']);
});
test('called off altogether is not there', () => { assert.deepEqual(read('2027-01-01', ['UID:c', 'DTSTART;VALUE=DATE:20270105', 'STATUS:CANCELLED', 'SUMMARY:x']), []); });
test('what came from a board is known by its tag, however Google writes the notes', () => {
  for (const note of ['Early!\\n\\nCorkboard k3f9x2ab', '<p>Early!</p><br>Corkboard k3f9x2ab', 'Corkboard k3f9x2ab\\nand something I added in Google']) assert.deepEqual(read('2027-01-01', ['UID:g@google.com', 'DTSTART;VALUE=DATE:20270105', 'SUMMARY:x', `DESCRIPTION:${note}`])[0].tags, ['k3f9x2ab'], note);
  const [e] = readCalendar(icsFile([{ id: 'k3f9x2ab', type: 'task', text: 'Book the lab', day: '2027-01-14' }]), '2027-01-01').events; assert.deepEqual([e.tags, e.text, e.day], [['k3f9x2ab'], 'Book the lab', '2027-01-14']);
});
test('one broken event does not take the others along', () => {
  const l = read('2027-01-01', ['UID:1', 'DTSTART:nonsense', 'SUMMARY:x'], ['UID:2', 'DTSTART;VALUE=DATE:20270105', 'RRULE:FREQ=SOMETIMES', 'SUMMARY:odd'], ['UID:3', 'DTSTART;VALUE=DATE:20270106', 'SUMMARY:good', 'a line that is no line'], ['UID:4', 'SUMMARY:no day'], ['UID:5', 'DTSTART;VALUE=DATE:20270107', 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30', 'SUMMARY:never']); assert.ok(l.some((e) => e.text === 'good')); assert.ok(!l.some((e) => e.uid === '1' || e.uid === '4'));
});
test('what is no calendar is said', () => { for (const t of ['', '<!doctype html><title>Sign in</title>', '{}']) assert.throws(() => readCalendar(t), /no calendar/); });
test('ten thousand events and old series are read in good time', () => {
  const many = Array.from({ length: 9900 }, (_, i) => [`UID:m${i}`, `DTSTART;${B}:20${String(10 + (i % 18)).padStart(2, '0')}0${1 + (i % 9)}${10 + (i % 18)}T100000`, `DTEND;${B}:20${String(10 + (i % 18)).padStart(2, '0')}0${1 + (i % 9)}${10 + (i % 18)}T110000`, `SUMMARY:Number ${i}`]), old = Array.from({ length: 100 }, (_, i) => [`UID:o${i}`, `DTSTART;${B}:20100101T0${i % 10}0000`, 'RRULE:FREQ=DAILY', 'SUMMARY:old']);
  const t = Date.now(), l = read('2027-01-01', ...many, ...old); assert.equal(l.length, 10000); assert.ok(Date.now() - t < 15000, `${Date.now() - t} ms`); console.log(`# ten thousand: ${Date.now() - t} ms`);
});
const readAt = (day, time, ...e) => readCalendar(cal(...e), day, time).events;
test('a night that ended this morning is over, one that is still going on is not', () => {
  const s = ['UID:n', 'DTSTART:20270104T220000', 'DTEND:20270105T060000', 'RRULE:FREQ=DAILY', 'SUMMARY:Night']; assert.equal(readAt('2027-01-06', '14:00', s)[0].day, '2027-01-06'); assert.equal(readAt('2027-01-06', '03:00', s)[0].day, '2027-01-05');
  const m = ['UID:m', 'DTSTART:20270104T100000', 'DTEND:20270104T110000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Morning']; assert.equal(readAt('2027-01-11', '15:00', m)[0].day, '2027-01-11'); // what was on today stays today's
});
test('one time that is put off does not hide the next ordinary one', () => {
  const s = ['UID:s', 'DTSTART:20270101T100000Z', 'RRULE:FREQ=DAILY', 'SUMMARY:x'], moved = ['UID:s', 'RECURRENCE-ID:20270105T100000Z', 'DTSTART:20270109T100000Z', 'SUMMARY:moved']; assert.deepEqual(read('2027-01-05', s, moved).map((e) => [e.day, e.text]), [[read('2027-01-06', s)[0].day, 'x']]); assert.equal(read('2027-01-05', s, moved)[0].day, '2027-01-06');
});
test('tags are found wherever Google leaves them', () => {
  const long = 'x'.repeat(5000); for (const note of ['<ul><li>Bring the logger</li></ul>Corkboard mine1234', '<p>logger</p><p>Corkboard&nbsp\\;mine1234</p>', `${long}\\nCorkboard mine1234`, 'Corkboard <b>mine1234</b>']) assert.deepEqual(read('2027-01-01', ['UID:g', 'DTSTART;VALUE=DATE:20270105', 'SUMMARY:x', `DESCRIPTION:${note}`])[0].tags, ['mine1234'], note.slice(-60));
});
test('finer rules are not called something simpler', () => { for (const [r, w] of [['FREQ=MONTHLY;BYMONTHDAY=1,15', 'other'], ['FREQ=MONTHLY;BYMONTHDAY=5', 'month'], ['FREQ=MONTHLY;BYDAY=TU', 'other'], ['FREQ=YEARLY;BYMONTH=1', 'year'], ['FREQ=YEARLY;BYMONTH=1,7', 'other'], ['FREQ=MONTHLY;BYMONTHDAY=-1', 'other'], ['FREQ=WEEKLY;BYDAY=TU;WKST=SU', 'week']]) assert.equal(read('2027-01-01', ['UID:a', 'DTSTART;VALUE=DATE:20270105', `RRULE:${r}`, 'SUMMARY:x'])[0].repeat, w, r); });
test('a series that cannot be counted out can be left at its first day', () => {
  const told = [], l = readCalendar(cal(['UID:bad', 'DTSTART;VALUE=DATE:20270105', 'RRULE:FREQ=DAILY;BYMONTH=2;BYMONTHDAY=30', 'SUMMARY:never'], ['UID:ok', 'DTSTART;VALUE=DATE:20270106', 'RRULE:FREQ=WEEKLY', 'SUMMARY:good']), '2027-01-01', '', { skip: ['bad'], tell: (u) => told.push(u) }).events; assert.deepEqual(l.map((e) => [e.text, e.day]), [['never', '2027-01-05'], ['good', '2027-01-06']]); assert.deepEqual(told, ['ok', '']);
});
test('an unknown time zone is said', () => { const [e] = read('2027-01-01', ['UID:a', 'DTSTART;TZID=Nowhere/Land:20270105T100000', 'SUMMARY:x', 'DESCRIPTION:hi']); assert.match(e.warn, /Nowhere\/Land/); assert.equal(e.note, 'hi'); });
