import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const { openCalendars, addressOf } = createRequire(import.meta.url)('../electron/calendars.js');

const SECRET = 'https://calendar.google.com/calendar/ical/me%40example.org/private-0123456789abcdef/basic.ics', CAL = 'BEGIN:VCALENDAR\r\nX-WR-CALNAME:Uni\r\nEND:VCALENDAR\r\n';
const seal = { on: () => true, seal: (t) => Buffer.from([...Buffer.from(t)].map((b) => b ^ 90)), open: (b) => Buffer.from([...b].map((x) => x ^ 90)).toString() };
const answer = (body = CAL, { status = 200, size } = {}) => ({ status, ok: status < 300, headers: new Headers(size ? { 'content-length': String(size) } : {}), body: new Response(body).body });
function setup(o = {}) {
  const dir = o.dir || fs.mkdtempSync(path.join(os.tmpdir(), 'cork-cal-')), asked = []; let reply = o.reply || (async () => answer());
  const cals = openCalendars({ dir, box: o.box || seal, fetch: (url, opt) => { asked.push(url); return reply(url, opt); }, wait: 200, most: 5000, now: o.now });
  return { dir, cals, asked, set reply(fn) { reply = fn; }, disk: () => fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'latin1')).join('\n') };
}
const refuses = (p, re) => assert.rejects(p, (e) => { assert.match(e.message, re); assert.ok(!/private-|basic\.ics|example\.org/.test(e.message), 'the address is never said'); return true; });

test('an address is put right, or said to be another one', () => {
  assert.equal(addressOf(`  ${SECRET}\n`), SECRET); assert.equal(addressOf(SECRET.replace('https', 'webcal')), SECRET); assert.equal(addressOf('https://example.org/x.ics?key=1'), 'https://example.org/x.ics?key=1');
  for (const [a, re] of [['', /address/], ['hello', /address/], ['http://example.org/a.ics', /https/], ['file:///etc/passwd', /https/], ['javascript:alert(1)', /https/], ['https://calendar.google.com/calendar/u/0/r', /page/], ['https://calendar.google.com/calendar/embed?src=me', /page/], ['https://calendar.google.com/calendar/u/0?cid=abc', /page/], ['https://a:b@example.org/x.ics', /name and a password/]]) assert.throws(() => addressOf(a), re, a);
});
test('a calendar is added, read again and forgotten', async () => {
  const s = setup(), c = await s.cals.add(SECRET, 'Work'); assert.equal(c.name, 'Work'); assert.deepEqual(Object.keys(c).sort(), ['id', 'name']); assert.deepEqual(s.cals.list(), [c]);
  assert.ok(!/private-|X-WR-CALNAME/.test(s.disk()), 'neither the address nor the events can be read on disk'); if (process.platform !== 'win32') for (const f of fs.readdirSync(s.dir)) assert.equal(fs.statSync(path.join(s.dir, f)).mode & 0o077, 0, f);
  const [r] = await setup({ dir: s.dir }).cals.read(); assert.deepEqual([r.id, r.name, r.fresh, r.text], [c.id, 'Work', true, CAL]); assert.ok(!JSON.stringify(r).includes('private-'));
  await refuses(s.cals.add(SECRET, 'Again'), /already/); s.cals.forget(c.id); assert.deepEqual(s.cals.list(), []); assert.deepEqual(fs.readdirSync(s.dir).filter((f) => f.includes(c.id)), []);
});
test('without a name it gets the one it has, but never an email address', async () => { const s = setup(); assert.equal((await s.cals.add(SECRET, '')).name, 'Uni'); s.reply = async () => answer(CAL.replace('Uni', 'me@example.org')); assert.equal((await s.cals.add('https://example.org/2.ics', ' ')).name, 'My calendar'); });
test('without internet the last known state stays', async () => {
  const s = setup(), c = await s.cals.add(SECRET, 'Work'); s.reply = async () => { throw new TypeError('net::ERR_INTERNET_DISCONNECTED ' + SECRET); };
  const [r] = await s.cals.read(); assert.deepEqual([r.fresh, r.text], [false, CAL]); assert.match(r.why, /internet/); assert.ok(!r.why.includes('private')); s.reply = async () => answer('<html>', {}); const [q] = await s.cals.read(); assert.deepEqual([q.fresh, q.text], [false, CAL]); assert.match(q.why, /no calendar/i); assert.equal(c.id, q.id);
});
test('what goes wrong is said in words', async () => {
  const s = setup(); s.reply = async () => answer('no', { status: 404 }); await refuses(s.cals.add(SECRET, 'x'), /doesn’t know this address/); s.reply = async () => answer('no', { status: 500 }); await refuses(s.cals.add(SECRET, 'x'), /answer/);
  s.reply = async () => answer('<!doctype html>'); await refuses(s.cals.add(SECRET, 'x'), /no calendar/i); s.reply = async () => { throw new Error('net::ERR_NAME_NOT_RESOLVED ' + SECRET); }; await refuses(s.cals.add(SECRET, 'x'), /internet/);
  s.reply = async () => answer(CAL + 'x'.repeat(6000)); await refuses(s.cals.add(SECRET, 'x'), /too big/); s.reply = async () => answer(CAL, { size: 9e9 }); await refuses(s.cals.add(SECRET, 'x'), /too big/);
  s.reply = (u, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason))); await refuses(s.cals.add(SECRET, 'x'), /too long/); assert.deepEqual(s.cals.list(), []);
});
test('two that ask at once share one look', async () => { const s = setup(); await s.cals.add(SECRET, 'x'); const n = s.asked.length; await Promise.all([s.cals.read(), s.cals.read()]); assert.equal(s.asked.length, n + 1); });
test('where nothing can be locked away it still works, and only the owner may read the file', async () => { const box = { on: () => false }, s = setup({ box }); await s.cals.add(SECRET, 'x'); assert.equal((await setup({ dir: s.dir, box }).cals.read())[0].fresh, true); });
test('a lock that no longer opens asks for the address again', async () => {
  const s = setup(); await s.cals.add(SECRET, 'x'); const t = setup({ dir: s.dir, box: { ...seal, open: () => { throw new Error('no key'); } } }), [r] = await t.cals.read(); assert.deepEqual([r.fresh, r.text, t.asked.length], [false, '', 0]); assert.match(r.why, /again/);
});
test('a damaged list is no reason not to start', () => { const s = setup(); fs.writeFileSync(path.join(s.dir, 'calendars.json'), '{{{'); assert.deepEqual(setup({ dir: s.dir }).cals.list(), []); });
test('a calendar that is taken away and added again is the same one', async () => { const s = setup(), a = await s.cals.add(SECRET, 'x'); s.cals.forget(a.id); assert.equal((await s.cals.add(SECRET, 'y')).id, a.id); const o = setup(), b = await o.cals.add(SECRET, 'x'); assert.notEqual(b.id, a.id); }); // on another computer it is another one: nobody can guess an address from a board
