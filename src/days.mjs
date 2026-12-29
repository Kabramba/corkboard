// Days as the owner's calendar shows them: 'YYYY-MM-DD', with no time and no time zone, so that nothing shifts by a day at night or in summer.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const two = (n) => String(n).padStart(2, '0'), DAY = 86400000, mod = (n, m) => ((n % m) + m) % m; // days before 1970 are negative numbers
const make = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return y >= 1000 && y <= 9999 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${two(m)}-${two(d)}` : null; };
const parts = (day) => day.split('-').map(Number);

export const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && make(...parts(v)) === v;
export const today = (now = new Date()) => `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
/** Days as numbers that can be subtracted. */
export const num = (day) => { const [y, m, d] = parts(day); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const fromNum = (n) => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (day, n) => fromNum(num(day) + n);
const inWeek = (day) => mod(num(day) + 3, 7); // 0 is a Monday
export const weekday = (day) => WEEK[inWeek(day)].replace(/^./, (c) => c.toUpperCase());
export const monthOf = (day) => MONTHS[parts(day)[1] - 1];

/** The year is only said when it is another one. */
export const long = (day, now = today()) => { const [y, m, d] = parts(day); return `${d} ${MONTHS[m - 1]}${y === parts(now)[0] ? '' : ' ' + y}`; };
/** On a timeline January follows December without a year; it is said from half a year away on. */
export const short = (day, now = today()) => { const [y, m, d] = parts(day); return `${d} ${MONTHS[m - 1].slice(0, 3)}${y === parts(now)[0] || Math.abs(num(day) - num(now)) < 183 ? '' : ' ' + y}`; };
const near = { '-1': 'yesterday', 0: 'today', 1: 'tomorrow' };
export const by = (day, now = today()) => near[num(day) - num(now)] || (Math.abs(num(day) - num(now)) < 183 ? long(day, day) : long(day, now));
export function countdown(day, now = today()) {
  const n = num(day) - num(now), a = Math.abs(n);
  return !n ? 'today' : `${a} day${a > 1 ? 's' : ''} ${n > 0 ? 'left' : 'ago'}`;
}

/** The next time of something that repeats, counted from today; the day itself when it does not. What takes several days is still on until the last
 *  of them. A 31st skips the months without one. */
export function nextTime({ day, end, repeat }, now = today()) {
  if (repeat && end > day) now = addDays(now, num(day) - num(end));
  if (!repeat || day >= now) return day;
  const step = { day: 1, week: 7, '2weeks': 14 }[repeat];
  if (step) return addDays(day, Math.ceil((num(now) - num(day)) / step) * step);
  const [y, m, d] = parts(day), [ny, nm] = parts(now), months = { month: 1, year: 12 }[repeat]; if (!months) return day;
  for (let k = Math.max(0, Math.floor(((ny - y) * 12 + nm - m) / months)), i = 0; i < 100; i++, k++) { const at = m - 1 + k * months, next = make(y + Math.floor(at / 12), (at % 12) + 1, d); if (next && next >= now) return next; }
  return day;
}

/** What someone types for a day, or null. Without a year it is the nearest one: not further back than half a year before `now`. */
export function parseDay(text, now = today()) {
  const t = String(text).trim().toLowerCase().replace(/\s+/g, ' '); if (!t) return null;
  if (t in { today: 1, tomorrow: 1, yesterday: 1 }) return addDays(now, { today: 0, tomorrow: 1, yesterday: -1 }[t]);
  const wd = t.length > 2 && !/\d/.test(t) ? WEEK.findIndex((w) => w.startsWith(t.replace(/^next /, ''))) : -1;
  if (wd >= 0) return addDays(now, mod(wd - inWeek(now) + 6, 7) + 1);
  const named = /^([a-z]{2,})\.?,? (?=.*\d)(.+)$/.exec(t); // "fri 9 jan": the day of the week adds nothing
  if (named && WEEK.some((w) => w.startsWith(named[1]))) return parseDay(named[2], now);
  let y, m, d, r;
  if ((r = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(t))) [y, m, d] = r.slice(1).map(Number);
  else if ((r = /^(\d\d?)[/.](\d\d?)(?:[/.](\d{4}|\d\d)?)?$/.exec(t))) { [d, m, y] = r.slice(1).map((v) => v && +v); if (m > 12 && d <= 12) [d, m] = [m, d]; }
  else if ((r = /^(\d\d?)(?:st|nd|rd|th|\.)? ([a-z]{3,})\.?,?(?: (\d{4}|\d\d))?$/.exec(t) || /^([a-z]{3,})\.? (\d\d?)(?:st|nd|rd|th)?,?(?: (\d{4}|\d\d))?$/.exec(t))) {
    const [a, b] = /^\d/.test(r[1]) ? [r[1], r[2]] : [r[2], r[1]]; d = +a; m = MONTHS.findIndex((x) => x.toLowerCase().startsWith(b)) + 1; y = r[3] && +r[3];
  }
  if (!m || !d) return null;
  if (y) return make(y < 100 ? 2000 + y : y, m, d);
  const ny = parts(now)[0], all = [ny - 1, ny, ny + 1].map((v) => make(v, m, d)).filter((v) => v && num(v) > num(now) - 183);
  return all[0] || null;
}
/** What someone types for a time, as HH:MM, or an empty string. */
export function parseTime(text) {
  const r = /^(\d{1,2})(?:[:.h]?(\d\d))?\s*(am|pm)?$/i.exec(String(text).trim()); if (!r) return '';
  let h = +r[1]; const m = +(r[2] || 0), half = r[3]?.toLowerCase();
  if (half) { if (h < 1 || h > 12) return ''; h = (h % 12) + (half === 'pm' ? 12 : 0); }
  return h > 23 || m > 59 ? '' : `${two(h)}:${two(m)}`;
}
/** The month a day is in, as whole weeks from Monday on. */
export function month(day) {
  const [y, m] = parts(day), first = make(y, m, 1), lead = inWeek(first), last = num(m === 12 ? make(y + 1, 1, 1) : make(y, m + 1, 1)) - num(first);
  return { title: `${MONTHS[m - 1]} ${y}`, month: m, days: Array.from({ length: Math.ceil((lead + last) / 7) * 7 }, (_, i) => addDays(first, i - lead)) };
}
/** The same day in another month, or the last one there is. */
export function moveMonth(day, n) { const [y, m, d] = parts(day), at = y * 12 + m - 1 + n; for (let k = d; ; k--) { const r = make(Math.floor(at / 12), (at % 12) + 1, k); if (r || k < 28) return r || day; } }
