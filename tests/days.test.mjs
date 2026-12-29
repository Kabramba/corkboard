import test from 'node:test';
import assert from 'node:assert/strict';
import { today, num, addDays, long, short, by, countdown, nextTime, parseDay, parseTime, month, isDay, weekday } from '../src/days.mjs';

const T = '2026-12-29'; // a Tuesday
test('today is the day on the owner’s clock, not in Greenwich', () => { assert.equal(today(new Date(2026, 11, 29, 0, 5)), T); assert.equal(today(new Date(2026, 11, 29, 23, 55)), T); });
test('counting days over a new year, a leap day and summer time', () => {
  assert.equal(num('2027-01-10') - num(T), 12); assert.equal(addDays(T, 3), '2027-01-01'); assert.equal(addDays('2028-02-28', 1), '2028-02-29'); assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(num('2027-03-29') - num('2027-03-28'), 1); assert.equal(addDays('2026-10-25', 1), '2026-10-26'); assert.equal(addDays('2027-01-01', -1), '2026-12-31');
});
test('days in words', () => {
  assert.equal(long('2026-01-09', T), '9 January'); assert.equal(long('2027-01-09', T), '9 January 2027'); assert.equal(short('2027-01-09', T), '9 Jan'); assert.equal(short('2028-01-09', T), '9 Jan 2028');
  assert.deepEqual(['2026-12-29', '2026-12-30', '2026-12-28', '2027-01-09'].map((d) => by(d, T)), ['today', 'tomorrow', 'yesterday', '9 January']);
});
test('a countdown', () => { assert.deepEqual(['2027-01-10', '2026-12-30', T, '2026-12-28', '2026-12-26'].map((d) => countdown(d, T)), ['12 days left', '1 day left', 'today', '1 day ago', '3 days ago']); });
test('the next time of something that repeats', () => {
  const n = (day, repeat, t = T) => nextTime({ day, repeat }, t);
  assert.equal(n('2026-12-01'), '2026-12-01'); assert.equal(n('2027-02-01', 'week'), '2027-02-01'); assert.equal(n('2026-12-22', 'week'), T); assert.equal(n('2026-12-23', 'week'), '2026-12-30'); assert.equal(n('2026-12-14', '2weeks'), '2027-01-11');
  assert.equal(n('2026-12-01', 'day'), T); assert.equal(n('2026-01-31', 'month', '2027-02-01'), '2027-03-31'); assert.equal(n('2026-03-15', 'month'), '2027-01-15'); assert.equal(n('2024-02-29', 'year'), '2028-02-29'); assert.equal(n('2020-06-01', 'year'), '2027-06-01'); assert.equal(n('1999-01-01', 'nonsense'), '1999-01-01');
});
test('typing a day', () => {
  const p = (s) => parseDay(s, T);
  assert.equal(p('9 jan'), '2027-01-09'); assert.equal(p('January 9'), '2027-01-09'); assert.equal(p('9 Jan 2028'), '2028-01-09'); assert.equal(p('2027-01-09'), '2027-01-09'); assert.equal(p('9/1/2027'), '2027-01-09'); assert.equal(p('9.1.'), '2027-01-09');
  assert.equal(p('30 december'), '2026-12-30'); assert.equal(p('28 december'), '2026-12-28'); assert.equal(p('today'), T); assert.equal(p('Tomorrow'), '2026-12-30'); assert.equal(p('friday'), '2027-01-01'); assert.equal(p('tue'), '2027-01-05');
  for (const bad of ['', '31 feb', 'soon', '99', '2027-13-01', '0 jan', '9 foo']) assert.equal(p(bad), null, bad);
});
test('typing a time', () => { assert.deepEqual(['20:00', '8pm', '8:30 PM', '20', '7.45', '12am', '12 pm', '0830', '24:00', 'x', '', '13pm', '9:75'].map(parseTime), ['20:00', '20:00', '20:30', '20:00', '07:45', '00:00', '12:00', '08:30', '', '', '', '', '']); });
test('a month as a sheet of weeks that start on Monday', () => { const m = month('2027-01-09'); assert.equal(m.title, 'January 2027'); assert.equal(m.days.length % 7, 0); assert.equal(m.days[0], '2026-12-28'); assert.ok(m.days.includes('2027-01-31')); });
test('what is a day', () => { assert.ok(isDay('2027-01-09')); for (const x of ['2027-1-9', '2027-02-30', null, 5, '', 'x']) assert.ok(!isDay(x), String(x)); });
test('days before 1970, when computers began to count', () => {
  assert.equal(weekday('1969-07-20'), 'Sunday'); assert.equal(weekday('1066-10-14'), 'Sunday'); assert.equal(weekday('1970-01-01'), 'Thursday');
  const m = month('1969-07-20'); assert.equal(m.days[0], '1969-06-30'); assert.equal(m.days.length % 7, 0); assert.ok(m.days.includes('1969-07-31')); assert.equal(nextTime({ day: '1969-07-20', repeat: 'year' }, T), '2027-07-20');
  assert.equal(parseDay('monday', '1960-01-01'), '1960-01-04');
});
test('other ways to type a day', () => { const p = (s, t = T) => parseDay(s, t); assert.equal(p('9.1.27'), '2027-01-09'); assert.equal(p('9 jan 27'), '2027-01-09'); assert.equal(p('fri 9 jan'), '2027-01-09'); assert.equal(p('Saturday, 9 January 2027'), '2027-01-09'); });
test('an end is read from the first day on', () => { assert.equal(parseDay('2 jan', '2027-12-28'), '2028-01-02'); assert.equal(parseDay('2 jan', '2026-12-28'), '2027-01-02'); });
test('something of several days that repeats is still on until its last one', () => { const c = { day: '2027-01-01', end: '2027-01-03', repeat: 'week' }; assert.equal(nextTime(c, '2027-01-02'), '2027-01-01'); assert.equal(nextTime(c, '2027-01-04'), '2027-01-08'); assert.equal(nextTime(c, '2027-01-10'), '2027-01-08'); assert.equal(nextTime({ day: '2026-12-30', end: '2027-01-02', repeat: 'year' }, '2028-01-01'), '2027-12-30'); });
