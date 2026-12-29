// Drives the real app through Cards and Chips: node scripts/check-cards.mjs [part]. See docs/superpowers/specs/2026-12-29-cards-and-chips-design.md
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { app, sleep } from './drive.mjs';

const pin = (id, c = 0, x = .5, y = .1) => ({ id, k: 'pin', x, y, c }), base = (o) => ({ rot: 0, z: 1, seed: 7, f: [], text: '', format: 1, ...o });
let bad = 0, n = 0;
const ok = (what, good, more = '') => { n++; if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${good ? '' : '  ' + JSON.stringify(more)}`); };
const only = process.argv[2];
const part = async (name, S, fn, o = {}) => {
  if (only && !name.includes(only)) return;
  console.log(`\n${name}`);
  if (o.home) for (const d of ['ud', 'board']) fs.rmSync(path.join(o.home, d), { recursive: true, force: true });
  o.before?.();
  S.items = [...(S.items || []), base({ id: 'keep', type: 'sticky', x: 1320, y: 760, w: 120, z: 0, text: 'here', c: '#fdf08a', font: 'hand', fs: 16 })]; // an empty board would get the welcome papers
  const a = await app({ yarns: [], looks: [], ...S }, { x: 0, y: 0, s: 1 }, { w: 1500, h: 940, ...o });
  a.menu = (label) => a.js(`return [...document.querySelectorAll('.glassmenu button')].some((b) => b.textContent.includes(${JSON.stringify(label)}))`);
  a.choose = async (label) => { const r = await a.js(`const b = [...document.querySelectorAll('.glassmenu button')].find((b) => b.textContent.includes(${JSON.stringify(label)})); const r = b?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]`); if (!r) throw new Error('not in the menu: ' + label); await a.click(...r); await sleep(120); };
  a.right = async (sel) => { const r = typeof sel === 'string' ? await a.el(sel) : { cx: sel[0], cy: sel[1] }; if (!r) throw new Error('nothing there: ' + sel); await a.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.cx, y: r.cy }); for (const type of ['mousePressed', 'mouseReleased']) await a.send('Input.dispatchMouseEvent', { type, x: r.cx, y: r.cy, button: 'right', buttons: type === 'mousePressed' ? 2 : 0, clickCount: 1 }); await sleep(120); };
  a.type = async (t) => { await a.send('Input.insertText', { text: t }); await sleep(40); };
  a.opened = () => { try { return fs.readFileSync(path.join(a.home, 'ud', 'opened.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
  a.S = async () => { await sleep(450); return a.saved().S; };
  try { await fn(a); ok('no errors on the page', !a.logs.length, a.logs.slice(0, 3)); } catch (e) { ok('it got through', false, e.message); }
  await a.stop(); if (!o.home) fs.rmSync(a.home, { recursive: true, force: true });
};

const home = (o = {}) => { // a home folder with things in it
  const h = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-cards-')), put = (p, t = 'x') => { const f = path.join(h, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); return f; };
  return { h, put, opened: () => { try { return fs.readFileSync(path.join(h, 'ud', 'opened.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } } };
};
const drop = async (a, files, x, y) => { const data = { items: [], files, dragOperationsMask: 1 }; for (const type of ['dragEnter', 'dragOver', 'drop']) await a.send('Input.dispatchDragEvent', { type, x, y, data }); await sleep(500); };
const of = (S, type) => S.items.filter((i) => i.type === type);
const shot = (a, n) => process.env.SHOTS && a.shot(path.join(process.env.SHOTS, n + '.png'));

/* ---------- 3: files and folders ---------- */
{
  const H = home(), docx = H.put('uni/Thesis draft.docx'), m = H.put('uni/fit_drift.m', 'x = linspace(0, 1);\nplot(x, x.^2)\n'), odd = H.put(`uni/a "b" & <img src=x onerror=alert(1)> ${'long '.repeat(30)}.xlsx`.replace(/[<>"]/g, process.platform === 'win32' ? '_' : '$&'));
  H.put('logger/CMakeLists.txt'); H.put('papers/one.pdf'); const app1 = H.put('setup.exe'), txt = H.put('notes.md', '# Notes\nhello');
  await part('files', {}, async (a) => {
    await drop(a, [docx], 300, 200); let S = await a.S(); const [d] = of(S, 'file');
    ok('a dropped Word file is a chiplet', S.items.length === 2 && d?.text === 'Thesis draft.docx' && d.to === '~/uni/Thesis draft.docx' && !d.note, S.items);
    ok('its name is in Plain, and there is no code reel', d.font === 'plain' && !of(S, 'code').length);
    const at = await a.el(`[data-id="${d.id}"] .chip`); await a.click(at.cx, at.cy, 2); await sleep(300);
    ok('a double-click opens the real file', JSON.stringify(H.opened()) === JSON.stringify([['open', docx]]), H.opened());
    await a.press('[data-act=cfont][data-v=mono]'); S = await a.S(); ok('Mono', of(S, 'file')[0].font === 'mono' && (await a.js('return !!document.querySelector(".cname.f-mono")')));
    await a.press('[data-act=cnote]'); await a.type('x'.repeat(60)); await a.key('Enter', { text: '\r' }); S = await a.S(); ok('a note stops at 40 letters', of(S, 'file')[0].note?.length === 40, of(S, 'file')[0].note);
    await a.right(`[data-id="${d.id}"] .chip`); ok('no code reel for a Word file', !(await a.menu('code reel')) && (await a.menu('Keep a copy'))); await a.key('Escape'); ok('Escape closes the menu', !(await a.menu('Open')));
    await a.right(`[data-id="${d.id}"] .chip`); await a.choose('Change the name'); await a.key('a', { mods: 2 }); await a.type('My thesis'); await a.key('Enter', { text: '\r' }); S = await a.S(); ok('it can be called something else', of(S, 'file')[0].text === 'My thesis' && of(S, 'file')[0].to === '~/uni/Thesis draft.docx');
    await a.right(`[data-id="${d.id}"] .chip`); await a.choose('Keep a copy'); S = await a.S(); ok('a copy in the board folder', of(S, 'file')[0].to === 'files/Thesis draft.docx' && fs.existsSync(path.join(a.vault, 'files', 'Thesis draft.docx')));
    await drop(a, [m], 300, 420); S = await a.S(); const f = of(S, 'file')[1]; ok('a code file is a chiplet too', f?.text === 'fit_drift.m');
    await a.right(`[data-id="${f.id}"] .chip`); await a.choose('Extract into a code reel'); await sleep(300); S = await a.S(); const [c] = of(S, 'code');
    ok('its code in a reel, tied to it', c?.lang === 'matlab' && c.text.startsWith('x = linspace') && S.yarns.length === 1 && S.yarns[0].a[0] === f.id && S.yarns[0].b[0] === c.id, S.yarns);
    await a.key('z', { mods: 2 }); S = await a.S(); ok('one step of undo takes both away', !of(S, 'code').length && !S.yarns.length);
    await drop(a, [app1], 300, 560); S = await a.S(); const p = of(S, 'file')[2], n = H.opened().length; const pe = await a.el(`[data-id="${p.id}"] .chip`); await a.click(pe.cx, pe.cy, 2); await sleep(300); ok('a program is only shown in its folder', JSON.stringify(H.opened().slice(n)) === JSON.stringify([['show', app1]]), H.opened().slice(n));
    await drop(a, [odd], 300, 680); ok('a strange name is only text', (await a.js('return document.querySelectorAll(".chip img").length')) === 0 && (await a.js('return [...document.querySelectorAll(".item.file")].every((e) => e.offsetWidth <= 460 && e.offsetHeight < 90)')));
    await drop(a, [txt], 900, 300); S = await a.S(); const s = of(S, 'scrap')[0]; ok('Markdown lands as today', s?.text.startsWith('# Notes') && s.from === '~/notes.md');
    await a.right(`[data-id="${s.id}"] .content`); await a.choose('Make it a chiplet'); S = await a.S(); ok('and can become a chiplet', !of(S, 'scrap').length && of(S, 'file').some((i) => i.to === '~/notes.md'));
    await shot(a, 'files');
  }, { home: H.h });

  await part('folders', {}, async (a) => {
    await drop(a, [path.join(H.h, 'papers')], 300, 200); await drop(a, [path.join(H.h, 'logger')], 300, 360); let S = await a.S(); const [p, l] = of(S, 'folder');
    ok('a folder and a project', p && !p.project && l?.project === true, of(S, 'folder'));
    let r = await a.el(`[data-id="${p.id}"] .chip`), n = H.opened().length; await a.click(r.cx, r.cy, 2); await sleep(300); ok('a folder opens in the file manager', H.opened().at(-1)[0] === 'open' && H.opened().length === n + 1);
    r = await a.el(`[data-id="${l.id}"] .chip`); await a.click(r.cx, r.cy, 2); await sleep(400); ok('a project asks which program the first time', await a.menu('Fake Studio'), await a.js('return document.querySelector(".glassmenu")?.textContent')); n = H.opened().length;
    await a.choose('Fake Studio'); await a.choose('Only this one'); await sleep(300); ok('and opens in it', JSON.stringify(H.opened().slice(n)) === JSON.stringify([['start', '/opt/fake studio/bin/run', path.join(H.h, 'logger')]]), H.opened().slice(n));
    await a.click(r.cx, r.cy, 2); await sleep(300); ok('the second time it opens at once', H.opened().length === n + 2 && !(await a.menu('Fake Studio')));
    ok('the board knows nothing of programs', !JSON.stringify(a.saved()).includes('fake'));
    await a.right(`[data-id="${l.id}"] .chip`); await a.choose('Make it a plain folder'); S = await a.S(); ok('it can be made a plain folder', of(S, 'folder')[1].project === false);
    fs.renameSync(path.join(H.h, 'papers'), path.join(H.h, 'articles')); r = await a.el(`[data-id="${p.id}"] .chip`); await a.click(r.cx, r.cy, 2); await sleep(400); ok('a moved folder turns pale', await a.js(`return document.querySelector('[data-id="${p.id}"]').classList.contains('gone')`));
    await a.right(`[data-id="${p.id}"] .chip`); await a.choose('Find it'); S = await a.S(); ok('and can be found again', of(S, 'folder')[0].to === '~/articles', of(S, 'folder')[0]);
    await shot(a, 'folders');
  }, { home: H.h, env: { CORK_PICK: path.join(H.h, 'articles') }, before: () => H.put('.local/share/applications/fake.desktop', '[Desktop Entry]\nName=Fake Studio\nExec="/opt/fake studio/bin/run" %F\nCategories=IDE;\n') });

  await part('a board from someone else', { items: [base({ id: 'x', type: 'file', x: 200, y: 200, w: 260, text: 'Holiday.pdf', to: '~/secret.pdf', font: 'plain', f: [pin('p')] }), base({ id: 'y', type: 'file', x: 200, y: 400, w: 260, text: '<b>x</b>', to: '\\\\evil\\share\\a.docx', note: 'y'.repeat(90), f: [] })] }, async (a) => {
    H.put('secret.pdf'); ok('nothing is looked at', !(await a.js('return document.querySelectorAll("[data-id=x].gone").length')));
    const n = H.opened().length, r = await a.el('[data-id=x] .chip'); await a.click(r.cx, r.cy, 2); await sleep(400); ok('nothing opens without a yes', H.opened().length === n);
    ok('a note that is too long is cut on the board', (await a.js('return document.querySelector("[data-id=y] .cnote").textContent.length')) === 40);
  }, { home: H.h, fresh: true });
}

/* ---------- 4 and 5: to-dos, events, dates ---------- */
const D = await import('../src/days.mjs'), T = D.today(), enter = (a) => a.key('Enter', { text: '\r' }), out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cork-out-')), 'out.ics');
await part('to-dos', { items: [base({ id: 'l', type: 'task', x: 700, y: 500, w: 230, text: 'Late one', state: 'doing', day: D.addDays(T, -3), f: [pin('p', 1, .95, .2)] })] }, async (a) => {
  await a.press('[data-add=task]'); await a.type('Book the lab'); await enter(a); let S = await a.S(), t = of(S, 'task')[1];
  ok('type, Enter, there it is', t?.text === 'Book the lab' && t.state === 'todo' && !t.day, of(S, 'task')); const q = `[data-id="${t.id}"]`;
  await a.press(q + ' .box'); S = await a.S(); ok('a click on the box: done', of(S, 'task')[1].state === 'done' && of(S, 'task')[1].f[0].c === 3, of(S, 'task')[1]);
  await a.press(q + ' .state'); await a.press(q + ' .state'); S = await a.S(); ok('a click on the state goes round', of(S, 'task')[1].state === 'doing' && (await a.js('return document.querySelector("#itembar .on").textContent')) === 'Doing');
  await a.press('#itembar [data-act=day]'); await sleep(150); ok('the month sheet', await a.js('return !!document.querySelector(".month .on, .month .now")')); await shot(a, 'month');
  await a.type('soon'); await enter(a); ok('words that are no day are not taken', await a.js('return !!document.querySelector(".mtype.bad")'));
  await a.key('a', { mods: 2 }); await a.type('tomorrow'); await enter(a); S = await a.S(); ok('a day by typing', of(S, 'task')[1].day === D.addDays(T, 1) && (await a.js(`return document.querySelector('${q} .tday').textContent`)) === 'tomorrow');
  await a.press(q + ' .tday'); await a.press(`.month [data-day="${T}"]`); S = await a.S(); ok('and by clicking', of(S, 'task')[1].day === T);
  await a.press(q + ' .tday'); await a.press('.month footer [data-day=""]'); S = await a.S(); ok('and none again', !of(S, 'task')[1].day);
  await a.right(q + ' .tname'); await a.choose('Write notes'); await a.type('Ask Priya'); await enter(a); await a.type('for the key'); await a.click(60, 600); S = await a.S(); ok('notes, with a mark for them', of(S, 'task')[1].note.startsWith('Ask Priya') && (await a.js(`return !!document.querySelector('${q} .tmark')`)), of(S, 'task')[1].note);
  ok('a day that has passed is red', await a.js('return getComputedStyle(document.querySelector("[data-id=l] .tday")).color') === 'rgb(194, 58, 43)');
  await a.press('[data-id=l] .box'); ok('until it is done', !(await a.js('return document.querySelector("[data-id=l] .late")')));
  const n = (await a.S()).items.length; await a.press('[data-add=task]'); await a.key('Escape'); S = await a.S(); ok('nothing written, nothing left', S.items.length === n && !(await a.js('return document.querySelectorAll(".item").length !== ' + n)));
  await a.press('[data-add=task]'); await a.type('x'); await a.key('Escape'); await a.press('#itembar [data-act=day]'); await a.key('Escape'); await a.click(60, 600); await a.key('z', { mods: 2 }); S = await a.S(); ok('one undo takes a new one away', S.items.length === n, S.items.length);
  await a.press(q + ' .tname'); await a.press('#itembar [data-act=day]'); await a.js('dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }))'); await sleep(200); ok('undo with the month open closes it', !(await a.js('return !!document.querySelector(".month")')));
  await a.js(`const R = Date, ms = 864e5; window.Date = class extends R { constructor(...v) { if (v.length) super(...v); else super(R.now() + ms); } static now() { return R.now() + ms; } }; dispatchEvent(new Event('focus'))`); await sleep(200);
  ok('after midnight the board knows', (await a.js('return document.querySelector("[data-id=l] .tday").textContent')).includes(String(+D.addDays(T, -3).slice(8))));
});
await part('events', {}, async (a) => {
  await a.right('[data-add=card]'); ok('three kinds, and no board card', (await a.menu('Title card')) && (await a.menu('Event card')) && (await a.menu('Date card')) && !(await a.menu('Board')));  await shot(a, 'kinds');
  await a.choose('Event card'); await sleep(200); const day = D.addDays(T, 11), into = async (name, text) => { await a.press(`.evf [name=${name}]`); await a.key('a', { mods: 2 }); await a.type(text); };
  await a.type('Repeat the night run'); await into('day', D.long(day, '')); await shot(a, 'event-form'); await into('from', '8pm'); await into('to', '06:00'); await into('place', 'Lab 3, the bench by the window'); await into('people', 'Priya, Tom'); await into('link', 'example.org/run'); await a.js('document.querySelector(".evf [name=remind]").value = "60"'); await a.press('.evf [name=note]'); await a.type('Switch the logger on early!'); await a.click(60, 600);
  let S = await a.S(), [e] = of(S, 'event'); const q = `[data-id="${e?.id}"]`;
  ok('an event, filled in on the card', e && e.text === 'Repeat the night run' && e.day === day && e.from === '20:00' && e.to === '06:00' && e.link === 'https://example.org/run' && e.remind === 60 && e.people === 'Priya, Tom' && !('end' in e) && !('repeat' in e), e);
  ok('it says so', (await a.js(`return document.querySelector('${q} .content').innerText`)).includes('20:00 to 06:00 the next day'));
  await a.press(q + ' .fold'); S = await a.S(); [e] = of(S, 'event'); ok('minimised to day and name', e.small && e.w < 400 && (await a.js(`return !!document.querySelector('${q} .sm')`)) && e.f.length === 1, e); await shot(a, 'event-small');
  const m = await a.el(q + ' .sm h2'); await a.click(m.cx, m.cy, 2); await sleep(200); ok('a double-click fills it in', await a.js('return !!document.querySelector(".evf")')); await into('text', 'Night run'); await enter(a); S = await a.S(); [e] = of(S, 'event'); ok('and it folds up again', e.small && e.text === 'Night run' && e.day === day && e.big === 440, e);
  await a.press(q + ' .fold'); S = await a.S(); ok('and opens as wide as it was', of(S, 'event')[0].w === 440 && !('big' in of(S, 'event')[0]));
  await a.press('#itembar [data-act=tint][data-v="0"]'); S = await a.S(); ok('its pin takes the colour along', of(S, 'event')[0].c === '#d7352a' && of(S, 'event')[0].f[0].c === 0);
  await a.right(q + ' h2'); await a.choose('Add to Google Calendar'); await sleep(200); const web = new URL(a.opened().at(-1)?.[1] || 'x:x'); ok('Google’s page, filled in', web.host === 'calendar.google.com' && web.searchParams.get('text') === 'Night run' && web.searchParams.get('dates').startsWith(day.replace(/-/g, '') + 'T200000/'), a.opened());
  await a.right(q + ' h2'); await a.choose('Save as a calendar file'); await sleep(200); ok('a calendar file', fs.readFileSync(out, 'utf8').includes('SUMMARY:Night run'));
  const el = await a.el(q + ' h2'); await a.click(el.cx, el.cy, 2); await into('day', 'some day'); await into('from', 'evening'); await enter(a); S = await a.S(); ok('what cannot be read changes nothing', of(S, 'event')[0].day === day && of(S, 'event')[0].from === '20:00', of(S, 'event')[0]);
  await drop(a, [out], 1000, 300); S = await a.S(); ok('a calendar file becomes an event', of(S, 'event').length === 2 && of(S, 'event')[1].text === 'Night run' && of(S, 'event')[1].from === '20:00');
}, { env: { CORK_SAVE: out } });
await part('dates', {}, async (a) => {
  await a.right('[data-add=card]'); await a.choose('Date card'); await sleep(200); const day = D.addDays(T, 12); await a.type(D.long(day, '')); await a.press('.dtf [name=text]'); await a.type('Abstract due'); await enter(a); let S = await a.S(); const [d] = of(S, 'date'), q = `[data-id="${d?.id}"]`;
  ok('a date with a countdown', d?.day === day && d.text === 'Abstract due' && (await a.js(`return document.querySelector('${q} .cd').innerText`)) === '12 days left', d); await shot(a, 'date');
  await a.right(q + ' strong'); await a.choose('Count the days'); S = await a.S(); ok('without it', of(S, 'date')[0].count === false && !(await a.js(`return document.querySelector('${q} .cd')`)));
  await a.right(q + ' strong'); await a.choose('Change the day'); await a.key('ArrowDown'); await enter(a); S = await a.S(); ok('a week on with an arrow key', of(S, 'date')[0].day === D.addDays(day, 7), of(S, 'date')[0]);
  await a.key('d', { mods: 2 }); S = await a.S(); ok('a copy is a card of its own', of(S, 'date').length === 2 && of(S, 'date')[0].id !== of(S, 'date')[1].id);
});

console.log(`\n${n - bad} of ${n} ok`);
process.exit(bad ? 1 : 0);
