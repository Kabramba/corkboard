// The calendars whose events can be put on a board. Whoever has a private address can read the calendar, so it stays here: locked away on
// this computer, never in a board, never handed to the page again, never in a message.
const fs = require('fs');
const path = require('path');
const { createHash, createHmac, randomBytes } = require('crypto');
const { atomicWrite } = require('./vault');

const say = (text) => Object.assign(new Error(text), { said: true });
const isCalendar = (text) => /^\s*\uFEFF?\s*BEGIN:VCALENDAR/i.test(text);

/** The address of a calendar as it was pasted, put right; throws with words for the owner when it is something else. */
function addressOf(pasted) {
  const text = String(pasted || '').trim().replace(/^webcals?:\/\//i, 'https://');
  if (!URL.canParse(text)) throw say('That is not an address. The private address of a calendar begins with https:// and ends with .ics.');
  const u = new URL(text);
  if (u.protocol !== 'https:' && !(process.env.CORK_TEST && u.hostname === '127.0.0.1')) throw say('The address of a calendar begins with https://.');
  if (u.username || u.password) throw say('An address with a name and a password in it can’t be used.');
  if (/^calendar\.google\.[a-z.]+$/.test(u.hostname) && !u.pathname.includes('/ical/')) throw say('This is the address of Google’s page, not of the calendar. The right one is called “Secret address in iCal format”.');
  return u.href;
}

/** @param setup { dir, fetch, box: { on, seal, open }, wait, most } `box` locks text away with the computer's own key. */
function openCalendars({ dir, fetch, box, wait = 20000, most = 10e6 }) {
  const LIST = path.join(dir, 'calendars.json'), fileOf = (id) => path.join(dir, `calendar-${id}`), busy = new Map();
  // x: locked with the computer's key; p: this computer has nothing to lock with, so only the rights of the file protect it
  const lock = async (t) => ((await box.on()) ? 'x' + (await box.seal(t)).toString('base64') : 'p' + Buffer.from(t).toString('base64'));
  const unlock = async (t) => { const b = Buffer.from(t.slice(1), 'base64'); return t[0] === 'x' ? box.open(b) : b.toString(); };
  let all = [], key = randomBytes(16).toString('hex'); // the key makes the same calendar the same number again on this computer, and nowhere else
  try { const l = JSON.parse(fs.readFileSync(LIST, 'utf8')); if (typeof l.key === 'string' && l.key) key = l.key; if (Array.isArray(l.calendars)) all = l.calendars.filter((c) => /^[a-z0-9]+$/.test(c?.id) && typeof c.address === 'string' && typeof c.name === 'string'); } catch { /* none yet */ }
  const write = (file, text) => { fs.mkdirSync(dir, { recursive: true }); atomicWrite(file, text, 0o600); };
  const keep = () => write(LIST, JSON.stringify({ key, calendars: all }, null, 1));

  /** What is at an address now. */
  async function get(address) {
    const ctl = new AbortController(), stop = ctl.signal, t = setTimeout(() => ctl.abort(), wait);
    try { return await take(address, stop); } finally { clearTimeout(t); }
  }
  async function take(address, stop) {
    let r; try { r = await fetch(address, { signal: stop }); } catch { throw say(stop.aborted ? 'It takes too long to answer. Corkboard tries again later.' : 'It can’t be reached. Is there internet?'); }
    if ([401, 403, 404, 410].includes(r.status)) throw say('Google doesn’t know this address, or no longer. In Google Calendar’s settings you find the one that counts now.');
    if (!r.ok) throw say(`There was no good answer (${r.status}). Corkboard tries again later.`);
    const big = () => say('This calendar is too big for Corkboard.'); if (+r.headers.get('content-length') > most) throw big();
    const parts = []; let size = 0;
    try { for await (const p of r.body) { size += p.length; if (size > most) throw big(); parts.push(Buffer.from(p)); } } catch (e) { throw e.said ? e : say(stop.aborted ? 'It takes too long to answer. Corkboard tries again later.' : 'The connection broke off. Corkboard tries again later.'); }
    const text = Buffer.concat(parts).toString('utf8'); if (!isCalendar(text)) throw say('There is no calendar at this address.');
    return text;
  }
  /** Tells whether anything has changed: Google writes the time of asking into every event. */
  const markOf = (text) => createHash('sha256').update(text.replace(/^DTSTAMP.*$/gm, '')).digest('hex');
  const marks = new Map(); // calendar → what is on disk
  const list = () => all.map(({ id, name }) => ({ id, name }));
  async function add(pasted, name) {
    const address = addressOf(pasted), addresses = await Promise.all(all.map((c) => unlock(c.address).catch(() => ''))), known = all[addresses.indexOf(address)];
    if (known) throw say(`This calendar is already here. It is called “${known.name}”.`);
    const text = await get(address), own = /^X-WR-CALNAME(?:;[^:]*)?:(.+)$/im.exec(text)?.[1].replace(/\\(.)/g, '$1').trim() || '';
    const c = { id: createHmac('sha256', key).update(address).digest('hex').slice(0, 12), name: String(name || '').trim().slice(0, 60) || (own && !own.includes('@') ? own.slice(0, 60) : 'My calendar'), address: await lock(address) }; // an email address has no business in a board
    write(fileOf(c.id), await lock(text)); all.push(c); keep(); return { id: c.id, name: c.name };
  }
  function forget(id) { const c = all.find((x) => x.id === id); if (!c) return; all = all.filter((x) => x !== c); keep(); fs.rmSync(fileOf(id), { force: true }); }
  async function look(c) {
    const { id, name } = c, before = async () => { try { return await unlock(fs.readFileSync(fileOf(id), 'utf8')); } catch { return ''; } };
    let address; try { address = await unlock(c.address); } catch { return { id, name, fresh: false, text: '', mark: '', why: 'Corkboard can’t unlock its address. If that stays so, remove this calendar and add it again.' }; }
    try {
      const text = await get(address), mark = markOf(text);
      if (marks.get(id) !== mark) { const locked = await lock(text); if (all.includes(c)) { write(fileOf(id), locked); marks.set(id, mark); } }
      return { id, name, fresh: true, text, mark };
    } catch (e) { const text = await before(); return { id, name, fresh: false, text, mark: markOf(text), why: e.said ? e.message : 'It can’t be kept on this computer.' }; }
  }
  /** Every calendar as it is now, or as it was when it was last seen: [{ id, name, fresh, text, mark, why? }]. */
  const read = () => Promise.all(all.map((c) => { if (!busy.has(c.id)) busy.set(c.id, look(c).finally(() => busy.delete(c.id))); return busy.get(c.id); }));
  return { list, add, forget, read };
}
module.exports = { openCalendars, addressOf };
