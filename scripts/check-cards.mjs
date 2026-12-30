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
const shot = async (a, n) => process.env.SHOTS && (await sleep(500), 1) && a.shot(path.join(process.env.SHOTS, n + '.png'));

/* ---------- 3: files and folders ---------- */
{
  const H = home(), docx = H.put('uni/Thesis draft.docx'), m = H.put('uni/fit_drift.m', 'x = linspace(0, 1);\nplot(x, x.^2)\n'), odd = H.put(`uni/a "b" & <img src=x onerror=alert(1)> ${'long '.repeat(30)}.xlsx`.replace(/[<>"]/g, process.platform === 'win32' ? '_' : '$&'));
  H.put('logger/CMakeLists.txt'); H.put('papers/one.pdf'); const app1 = H.put('setup.exe'), txt = H.put('notes.md', '# Notes\nhello');
  await part('files', {}, async (a) => {
    await drop(a, [docx], 300, 200); let S = await a.S(); const [d] = of(S, 'file');
    ok('a dropped Word file is a chiplet', of(S, 'file').length === 1 && d?.text === 'Thesis draft.docx' && d.to === '~/uni/Thesis draft.docx' && !d.note, S.items);
    ok('its name is in Plain, and there is no code reel', d.font === 'plain' && !of(S, 'code').length);
    const at = await a.el(`[data-id="${d.id}"] .chip`); await a.click(at.cx, at.cy, 2); await sleep(300);
    ok('a double-click opens the real file', JSON.stringify(H.opened()) === JSON.stringify([['open', docx]]), H.opened());
    await a.press('[data-act=cfont][data-v=mono]'); S = await a.S(); ok('Mono', of(S, 'file')[0].font === 'mono' && (await a.js('return !!document.querySelector(".cname.f-mono")')));
    await a.press('[data-act=cnote]'); await a.type('x'.repeat(60)); await a.key('Enter', { text: '\r' }); S = await a.S(); ok('a note stops at 40 letters', of(S, 'file')[0].note?.length === 40, of(S, 'file')[0].note);
    await a.right(`[data-id="${d.id}"] .chip`); ok('nothing to take out of a Word file', !(await a.menu('Add a section')) && (await a.menu('Keep a copy'))); await a.key('Escape'); ok('Escape closes the menu', !(await a.menu('Open')));
    await a.right(`[data-id="${d.id}"] .chip`); await a.choose('Change the words'); await a.key('a', { mods: 2 }); await a.type('My thesis'); await a.key('Enter', { text: '\r' }); S = await a.S(); ok('it can be called something else', of(S, 'file')[0].text === 'My thesis' && of(S, 'file')[0].to === '~/uni/Thesis draft.docx');
    await a.right(`[data-id="${d.id}"] .chip`); await a.choose('Keep a copy'); S = await a.S(); ok('a copy in the board folder', of(S, 'file')[0].to === 'files/Thesis draft.docx' && fs.existsSync(path.join(a.vault, 'files', 'Thesis draft.docx')));
    await drop(a, [m], 300, 420); S = await a.S(); const f = of(S, 'file')[1]; ok('a code file is a chiplet too', f?.text === 'fit_drift.m');
    await a.right(`[data-id="${f.id}"] .chip`); await a.choose('Add a section to a code reel'); await a.until('document.querySelector(".cutout")'); await a.press('.cutout [data-all]'); await sleep(300); S = await a.S(); const [c] = of(S, 'code');
    ok('its code in a reel, tied to it', c?.lang === 'matlab' && c.text.startsWith('x = linspace') && S.yarns.length === 1 && S.yarns[0].a[0] === f.id && S.yarns[0].b[0] === c.id, S.yarns);
    await a.key('z', { mods: 2 }); S = await a.S(); ok('one step of undo takes both away', !of(S, 'code').length && !S.yarns.length);
    await drop(a, [app1], 300, 560); S = await a.S(); const p = of(S, 'file')[2], n = H.opened().length; const pe = await a.el(`[data-id="${p.id}"] .chip`); await a.click(pe.cx, pe.cy, 2); await sleep(300); ok('a program is only shown in its folder', JSON.stringify(H.opened().slice(n)) === JSON.stringify([['show', app1]]), H.opened().slice(n));
    await drop(a, [odd], 300, 680); ok('a strange name is only text', (await a.js('return document.querySelectorAll(".chip img").length')) === 0 && (await a.js('return [...document.querySelectorAll(".item.file")].every((e) => e.offsetWidth <= 460 && e.offsetHeight < 90)')));
    await drop(a, [txt], 900, 300); S = await a.S(); const s = of(S, 'file').at(-1); ok('Markdown is a chiplet too', s.to === '~/notes.md' && !of(S, 'scrap').length);
    await a.right(`[data-id="${s.id}"] .chip`); await a.choose('Add a section to a paper'); await a.until('document.querySelector(".cutout")'); await a.press('.cutout [data-all]'); await sleep(250); S = await a.S(); const t = of(S, 'scrap')[0];
    ok('all of it on a paper, tied to it', t?.text.startsWith('# Notes') && t.from === '~/notes.md' && S.yarns.some((y) => y.a[0] === s.id && y.b[0] === t.id), t);
    await a.right(`[data-id="${t.id}"] .content`); ok('it is not offered as a chiplet a second time', !(await a.menu('Make it a chiplet'))); await a.key('Escape');
    await shot(a, 'files');
    const sketch = H.put('sketch.excalidraw', JSON.stringify({ type: 'excalidraw', version: 2, elements: [{ id: 'r', type: 'rectangle', x: 0, y: 0, width: 120, height: 80, angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1, version: 1, versionNonce: 1, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false }], appState: {}, files: {} }));
    await drop(a, [sketch], 1100, 520); S = await a.S(); const sk = of(S, 'file').at(-1); ok('an Excalidraw drawing is a chiplet', sk.to === '~/sketch.excalidraw' && !of(S, 'drawing').length);
    await a.right(`[data-id="${sk.id}"] .chip`); await a.choose('Put the drawing on the board'); await a.until('document.querySelector(".item.drawing")', 9000); await sleep(1500); S = await a.S(); const w = of(S, 'drawing')[0]; ok('and hangs on the board from there, by a thread', w?.from === '~/sketch.excalidraw' && S.yarns.some((y) => y.b[0] === w.id), [w, S.yarns]); await shot(a, 'sketch');
    await a.key('z', { mods: 2 }); S = await a.S(); ok('one step of undo takes both away again', !of(S, 'drawing').length && !S.yarns.some((y) => y.b[0] === w.id));
    const [csv, sh] = [H.put('data.csv', 'a,b'), H.put('clean.sh', 'echo 1')]; await drop(a, [csv], 620, 640); S = await a.S(); const v = of(S, 'file').find((i) => i.to === '~/data.csv'); await a.right(`[data-id="${v.id}"] .chip`); await a.choose('Open with'); await sleep(300); await a.choose('Another program'); await sleep(200); ok('for all files with that ending, and it says which', await a.menu('All .csv files')); await a.key('Escape');
    await drop(a, [sh], 620, 760); S = await a.S(); const h = of(S, 'file').find((i) => i.to === '~/clean.sh'); await a.right(`[data-id="${h.id}"] .chip`); await a.choose('Open with'); await sleep(300); await a.choose('Another program'); await sleep(200); ok('for a script a program is only picked for that one', (await a.menu('Only this one')) && !(await a.menu('All .sh')));  await a.key('Escape');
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
const D = await import('../src/days.mjs'), T = D.today(), d0 = (n) => D.addDays(T, n), enter = (a) => a.key('Enter', { text: '\r' }), out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cork-out-')), 'out.ics');
await part('to-dos', { items: [base({ id: 'l', type: 'task', x: 700, y: 500, w: 230, text: 'Late one', state: 'doing', day: D.addDays(T, -3), f: [pin('p', 1, .95, .2)] })] }, async (a) => {
  await a.behind('chiplet', 'To-do'); await a.type('Book the lab'); await enter(a); let S = await a.S(), t = of(S, 'task')[1];
  ok('type, Enter, there it is', t?.text === 'Book the lab' && t.state === 'todo' && !t.day, of(S, 'task')); const q = `[data-id="${t.id}"]`;
  await a.press(q + ' .box'); S = await a.S(); ok('a click on the box: done', of(S, 'task')[1].state === 'done' && of(S, 'task')[1].f[0].c === 3, of(S, 'task')[1]);
  await a.press(q + ' .state'); await a.press(q + ' .state'); S = await a.S(); ok('a click on the state goes round', of(S, 'task')[1].state === 'doing' && (await a.js(`return document.querySelector('${q} .state').textContent`)) === 'doing');
  await a.press('#itembar [data-act=day]'); await sleep(150); ok('the month sheet', await a.js('return !!document.querySelector(".month .on, .month .now")')); await shot(a, 'month');
  await a.type('soon'); await enter(a); ok('words that are no day are not taken', await a.js('return !!document.querySelector(".mtype.bad")'));
  await a.key('a', { mods: 2 }); await a.type('tomorrow'); await enter(a); S = await a.S(); ok('a day by typing', of(S, 'task')[1].day === D.addDays(T, 1) && (await a.js(`return document.querySelector('${q} .tday').textContent`)) === 'tomorrow');
  await a.press(q + ' .tday'); await a.press(`.month [data-day="${T}"]`); S = await a.S(); ok('and by clicking', of(S, 'task')[1].day === T);
  await a.press(q + ' .tday'); await a.press('.month footer [data-day=""]'); S = await a.S(); ok('and none again', !of(S, 'task')[1].day);
  await a.right(q + ' .tname'); await a.choose('Write notes'); await a.type('Ask Priya'); await enter(a); await a.type('for the key'); await a.click(60, 600); S = await a.S(); ok('notes, with a mark for them', of(S, 'task')[1].note.startsWith('Ask Priya') && (await a.js(`return !!document.querySelector('${q} .tmark')`)), of(S, 'task')[1].note);
  ok('a day that has passed is red', await a.js('return getComputedStyle(document.querySelector("[data-id=l] .tday")).color') === 'rgb(194, 58, 43)');
  await a.press('[data-id=l] .box'); ok('until it is done', !(await a.js('return document.querySelector("[data-id=l] .late")')));
  const n = (await a.S()).items.length; await a.behind('chiplet', 'To-do'); await a.key('Escape'); S = await a.S(); ok('left blank it stays, and says what is missing', S.items.length === n + 1 && S.items.at(-1).text === '' && await a.js(`return document.querySelector('[data-id="${S.items.at(-1).id}"] .tname .empty').textContent === 'What has to be done?'`)); await a.key('Delete'); S = await a.S(); ok('and goes with Delete', S.items.length === n);
  await a.behind('chiplet', 'To-do'); await a.type('x'); await a.key('Escape'); await a.press('#itembar [data-act=day]'); await a.key('Escape'); await a.click(60, 600); await a.key('z', { mods: 2 }); S = await a.S(); ok('one undo takes a new one away', S.items.length === n, S.items.length);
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
  await drop(a, [out], 1000, 300); S = await a.S(); await a.right(`[data-id="${of(S, 'file')[0].id}"] .chip`); await a.choose('Put its events on the board'); await sleep(900); S = await a.S(); ok('the event comes back out of a calendar file', of(S, 'event').length === 2 && of(S, 'event')[1].text === 'Night run' && of(S, 'event')[1].from === '20:00');
}, { env: { CORK_SAVE: out } });
await part('dates', {}, async (a) => {
  await a.right('[data-add=card]'); await a.choose('Date card'); await sleep(200); const day = D.addDays(T, 12); await a.type(D.long(day, '')); await a.press('.dtf [name=text]'); await a.type('Abstract due'); await enter(a); let S = await a.S(); const [d] = of(S, 'date'), q = `[data-id="${d?.id}"]`;
  ok('a date with a countdown', d?.day === day && d.text === 'Abstract due' && (await a.js(`return document.querySelector('${q} .cd').innerText`)) === '12 days left', d); await shot(a, 'date');
  await a.right(q + ' strong'); await a.choose('Count the days'); S = await a.S(); ok('without it', of(S, 'date')[0].count === false && !(await a.js(`return document.querySelector('${q} .cd')`)));
  await a.right(q + ' strong'); await a.choose('Change the day'); await a.key('ArrowDown'); await enter(a); S = await a.S(); ok('a week on with an arrow key', of(S, 'date')[0].day === D.addDays(day, 7), of(S, 'date')[0]);
  await a.key('d', { mods: 2 }); S = await a.S(); ok('a copy is a card of its own', of(S, 'date').length === 2 && of(S, 'date')[0].id !== of(S, 'date')[1].id);
});

/* ---------- 6: the timeline ---------- */
{
  const d = (n) => D.addDays(T, n), items = () => [
    base({ id: 'tl', type: 'timeline', x: 200, y: 420, w: 1000, show: 'all', f: [pin('own', 5, .024, .17)] }),
    base({ id: 'ev', type: 'event', x: 300, y: 120, w: 300, z: 2, text: 'Night run', day: d(10), c: '#1f9d57', small: true, big: 440, f: [pin('p', 3, .5, .1)] }), base({ id: 'da', type: 'date', x: 1000, y: 60, w: 160, z: 3, text: 'Talk', day: d(30), c: '#d7352a', f: [pin('p', 0, .5, .05)] }),
    base({ id: 'td', type: 'task', x: 500, y: 680, w: 230, z: 4, text: 'Book the lab', state: 'doing', day: d(18), f: [pin('p', 1, .9, .2)] }), base({ id: 'un', type: 'task', x: 820, y: 700, w: 230, z: 5, text: 'Some day', state: 'todo', f: [pin('p', 4, .9, .2)] }),
    base({ id: 'st', type: 'sticky', x: 40, y: 640, w: 130, z: 6, text: 'a note', c: '#fdf08a', font: 'hand', fs: 16, f: [pin('p', 0, .5, .1)] })];
  const yarns = () => [{ id: 'a', a: ['ev', 'p'], b: ['tl', 'ev'], c: '#1f9d57' }, { id: 'b', a: ['tl', 'td'], b: ['td', 'p'], c: '#f2b01e' }, { id: 'c', a: ['da', 'p'], b: ['tl', 'da'], c: '#d7352a' }];
  const P = (a, id) => a.el(`[data-id=tl] .pin.point[data-f="${id}"]`), points = (a) => a.js('return [...document.querySelectorAll("[data-id=tl] .pin.point")].map((e) => e.dataset.f).join()');
  const yarn = async (a, from, to, off = true) => { await a.press('[data-add=yarn]'); const f = await a.el(from), t = await a.el(to); await a.dragTo([f.cx, f.cy], [t.cx, t.cy]); if (off) await a.press('[data-add=yarn]'); };
  await part('timeline by hand', { items: items() }, async (a) => {
    ok('empty at first, and it says what to do', (await points(a)) === '' && (await a.js('return !!document.querySelector(".tl-empty")')));
    await yarn(a, '[data-id=ev] .pin', '[data-id=tl] .pin'); let S = await a.S(); ok('a thread from a card to its pin puts the card on it', (await points(a)) === 'ev' && JSON.stringify(S.yarns[0].b) === '["tl","ev"]', S.yarns);
    ok('its pin is on the circle, in the colour of the card', await a.js('const p = document.querySelector("[data-id=tl] .pin.point"), c = document.querySelector("[data-id=tl] circle"), r = p.getBoundingClientRect(), q = c.getBoundingClientRect(); return p.style.getPropertyValue("--c") === "#1f9d57" && Math.hypot(r.x + r.width / 2 - q.x - q.width / 2, r.y + r.height / 2 - q.y - q.height / 2) < 4'));
    await yarn(a, '[data-id=tl] .pin[data-f=own]', '[data-id=td] .pin'); ok('also when tied the other way round', (await points(a)) === 'ev,td');
    const gap = await a.js('const p = document.querySelector("[data-f=td]").getBoundingClientRect(), b = document.querySelector("g[data-point=td] path").getBoundingClientRect(); return [p.top - b.bottom, p.x + p.width / 2 - b.x - b.width / 2]'); ok('the pin of a to-do is below its box, as its card is', gap[0] > -6 && Math.abs(gap[1]) < 3, gap);
    await a.key('z', { mods: 2 }); ok('undo takes it off', (await points(a)) === 'ev'); await a.key('y', { mods: 2 }); ok('redo puts it on', (await points(a)) === 'ev,td');
    await yarn(a, '[data-id=ev] .pin', '[data-id=tl] .pin[data-f=own]'); S = await a.S(); ok('a card is on it only once', S.yarns.length === 2, S.yarns);
    await yarn(a, '[data-id=st] .pin', '[data-f=td].point'); S = await a.S(); ok('a note can be tied to a point and stays a note', S.yarns.length === 3 && (await points(a)) === 'ev,td');
    await yarn(a, '[data-id=un] .pin', '[data-id=tl] .pin[data-f=own]', false); await sleep(200); ok('a to-do without a day is asked for one', await a.js('return !!document.querySelector(".month")')); await a.key('Escape'); await sleep(150); await a.press('[data-add=yarn]'); S = await a.S(); ok('no day, no place', S.yarns.length === 3 && (await points(a)) === 'ev,td', S.yarns);
    await yarn(a, '[data-id=un] .pin', '[data-id=tl] .pin[data-f=own]', false); await sleep(200); await a.type(D.long(d(25), '')); await enter(a); await sleep(200); await a.press('[data-add=yarn]'); ok('with a day it takes its place', (await points(a)) === 'ev,td,un');
    await shot(a, 'timeline');
    await a.right('[data-id=un] .tname'); await a.choose('Change the day'); await a.press('.month footer [data-day=""]'); ok('and leaves when the day is taken away', (await points(a)) === 'ev,td');
    await a.right('[data-id=td] .pin'); S = await a.S(); ok('without its pin the to-do leaves, and the note’s thread with it', (await points(a)) === 'ev' && S.yarns.length === 1, S.yarns);
    await a.key('z', { mods: 2 }); S = await a.S(); ok('undo brings all of it back', (await points(a)) === 'ev,td' && S.yarns.length === 3, S.yarns);
    await a.press('[data-id=ev] h2'); await a.key('Delete'); S = await a.S(); ok('no card, no point', (await points(a)) === 'td' && !S.yarns.some((y) => y.a[1] === 'ev' || y.b[1] === 'ev'));
  });
  await part('timeline in time', { items: items(), yarns: yarns() }, async (a) => {
    ok('in the order of the days', (await points(a)) === 'ev,td,da'); let p = await P(a, 'ev'), q = await P(a, 'td');
    await a.dragTo([p.cx, p.cy], [p.cx + (q.cx - p.cx) / 2, p.cy + 6]); let S = await a.S(), ev = S.items.find((i) => i.id === 'ev'); ok('dragging a point changes the day on its card', ev.day === d(14) && (await a.js('return document.querySelector("[data-id=ev] strong").textContent')) === String(+d(14).slice(8)), ev.day);
    ok('the thread is still tied to it', S.yarns.length === 3); await a.key('z', { mods: 2 }); S = await a.S(); ok('undo', S.items.find((i) => i.id === 'ev').day === d(10));
    const b = await a.el('g[data-point=td]'); await a.click(b.cx, b.cy); S = await a.S(); ok('a click on the box ticks it, on the chiplet as well', S.items.find((i) => i.id === 'td').state === 'done' && (await a.js('return !!document.querySelector("[data-id=td] .is-done")')) && (await a.js('return document.querySelector(".point[data-f=td]").style.getPropertyValue("--c")')) === '#1f9d57' && S.yarns.find((y) => y.id === 'b').c === '#1f9d57');
    p = await P(a, 'da'); await a.right([p.cx, p.cy]); ok('a point has its own menu', (await a.menu('Show its card')) && !(await a.menu('New event'))); await a.choose('Take it off'); ok('take it off', (await points(a)) === 'ev,td'); S = await a.S(); ok('the card stays', S.items.some((i) => i.id === 'da'));
    await a.right('[data-id=da] strong'); await a.choose('Put on the timeline'); ok('put it on again from the card', (await points(a)) === 'ev,td,da');
    const l = await a.el('[data-id=tl]'); await a.right([l.cx, l.cy]); await a.choose('New event'); await sleep(200); await a.type('Seminar'); await enter(a); S = await a.S(); const e = of(S, 'event')[1]; ok('a new event is a real card, tied, on the day that was clicked', e?.text === 'Seminar' && Math.abs(D.num(e.day) - D.num(d(15))) <= 2 && S.yarns.some((y) => y.b[1] === e.id) && (await points(a)).includes(e.id), e); ok('where it can be seen', e.x > 0 && e.x + e.w < 1500 && e.y > 40, e);
    await shot(a, 'timeline2'); await a.key('z', { mods: 2 }); S = await a.S(); ok('one undo takes card and point away', of(S, 'event').length === 1 && S.yarns.length === 3 && (await points(a)) === 'ev,td,da');
    await a.right([l.cx, l.cy]); await a.choose('New to-do'); await a.key('Escape'); S = await a.S(); ok('left blank: a card and its point all the same', of(S, 'task').length === 3 && S.yarns.length === 4 && (await points(a)).split(',').length === 4); await a.key('z', { mods: 2 }); S = await a.S(); ok('and one Ctrl+Z takes both away', of(S, 'task').length === 2 && S.yarns.length === 3 && (await points(a)) === 'ev,td,da');
    await a.right([l.cx, l.cy]); await a.key('z', { mods: 2 }); ok('undo with a menu open', !(await a.menu('New event')));
  });
  const many = Array.from({ length: 40 }, (_, i) => base({ id: 'm' + i, type: i % 3 ? 'task' : 'event', x: 20 + (i % 20) * 70, y: i % 2 ? 40 : 800, w: 60, z: i + 2, text: 'Something number ' + i, day: d(i < 30 ? 5 : i * 90), state: 'todo', c: '#2f7de1', small: true, f: [pin('p', 2)] }));
  await part('a full timeline', { items: [base({ id: 'tl', type: 'timeline', x: 100, y: 380, w: 1300, show: 'all', f: [pin('own', 5, .024, .17)] }), ...many], yarns: many.map((m) => ({ id: 'y' + m.id, a: [m.id, 'p'], b: ['tl', m.id], c: '#2f6fd1' })) }, async (a) => {
    ok('forty points, thirty on one day', (await points(a)).split(',').length === 40); ok('names are there from the first moment, in full where there is room', await a.js('return [...document.querySelectorAll("[data-id=tl] .tl-name b")].length === 40')); ok('nothing hangs over the edge', await a.js('const r = document.querySelector("[data-id=tl]").getBoundingClientRect(); return [...document.querySelectorAll("[data-id=tl] [data-point]")].every((e) => { const q = e.getBoundingClientRect(); return q.left >= r.left - 1 && q.right <= r.right + 1 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1; })')); await shot(a, 'timeline-full');
    const l = await a.el('[data-id=tl]'); await a.click(l.x + l.w - 8, l.cy + 40); await a.press('#itembar [data-act=show][data-v=today]'); ok('from today', (await a.S()).items.find((i) => i.id === 'tl').show === 'today');
  });
}

/* ---------- boards that are not in order ---------- */
{
  const at = (id, type, n, o) => base({ id, type, x: 60 + (n % 5) * 280, y: 60 + Math.floor(n / 5) * 230, w: 240, z: n + 1, f: [pin('p')], ...o });
  const mean = { toString: 1, valueOf: 1 }; // cannot even be turned into text
  const broken = [at('e1', 'event', 0, { text: 'No such end', day: d0(3), end: 'soon', c: '#1f9d57' }), at('f1', 'file', 1, { text: 'a.pdf', to: '~/a.pdf', note: 5 }), at('t1', 'task', 2, { text: { a: 1 }, state: 9, day: 12, note: [1] }), at('e2', 'event', 3, { text: 'Moon landing', day: '1969-07-20', from: 5, repeat: 'never', remind: 'x', c: 7 }),
    at('d1', 'date', 4, { text: null, day: '2027-02-31', c: {} }), at('f2', 'folder', 5, { text: 'no way there' }), at('tl', 'timeline', 6, { w: 700, show: 3, f: [pin('own', 5)] }), at('s1', 'scrap', 9, { text: { b: 2 }, font: 'sans' }), at('s2', 'scrap', 11, { text: 'odd font', font: mean }), at('s3', 'sticky', 12, { text: 'odd pin', c: mean, fs: mean, f: [{ id: 'p', k: 'pin', x: mean, y: .1, c: 0 }] })];
  await part('damaged papers', { items: broken, yarns: [{ id: 'y', a: ['e1', 'p'], b: ['tl', 'e1'], c: '#1f9d57' }, { id: 'y2', a: ['t1', 'p'], b: ['tl', 't1'], c: '#1f9d57' }, null, { id: 'y3', a: ['keep', 'p'], b: ['e2', 'p'], c: mean }, { id: mean, a: ['e2', 'p'], b: ['f1', 'p'], c: '#1f9d57', sl: mean }] }, async (a) => {
    ok('the board opens, with every paper on it', (await a.js('return document.querySelectorAll(".item").length')) === broken.length + 2 && (await a.js('return document.querySelector("[data-id=keep]").innerText')) === 'here'); await shot(a, 'damaged');
    ok('an event from 1969', (await a.js('return document.querySelector("[data-id=e2] .day").innerText')).replace(/\s+/g, ' ') === 'Sun 20 July 1969', await a.js('return document.querySelector("[data-id=e2]").innerText'));
    ok('the good end of the damaged event is on the timeline', (await a.js('return [...document.querySelectorAll("[data-id=tl] .pin.point")].map((e) => e.dataset.f).join()')) === 'e1');
    ok('what cannot be shown says so', (await a.js('return document.querySelector("[data-id=s1]").innerText')).includes('can’t be shown'));
    await a.press('[data-id=keep]'); await a.press('#itembar [data-act=pin]'); let S = await a.S(); ok('and is still saved as it was', JSON.stringify(S.items.find((i) => i.id === 's1').text) === '{"b":2}' && S.yarns.some((y) => y.id === 'y'), S.yarns);
    await a.press('[data-id=s1] .content'); await a.press('#itembar [data-act=del]'); S = await a.S(); ok('and can be removed', !S.items.some((i) => i.id === 's1')); await a.key('z', { mods: 2 }); ok('and undo works', (await a.js('return document.querySelectorAll(".item").length')) === broken.length + 2);
    a.logs.length = 0; // what could not be shown is written down there, rightly
  });
  const E = '//evil.invalid/share/', bad = `url(${E}c.png)`;
  await part('a board that reaches out', { items: [at('e', 'event', 0, { text: 'x', day: d0(2), from: `<img id=pwn src="file:${E}a.png">`, to: '<b id=pwn2>1</b>', c: bad }), at('m', 'scrap', 1, { font: 'sans', text: `![x](${E}m.png)\n\n<img src="\\\\evil.invalid\\share\\n.png"><img srcset="${E}o.png 1x"><video poster="${E}p.png" src="${E}q.mp4"></video><p style="background:${bad}">p</p><p style="background:u\\72l(${E}r.png)">q</p>\n<table background="${E}t.png"><tr><td>1</td></tr></table>\n\n<style>body{background:${bad}}</style><svg><image href="${E}s.png" width="9" height="9"/></svg>` }),
    at('s', 'sticky', 2, { text: 'x', c: bad }), at('c', 'card', 3, { text: 'x', c: bad }), at('g', 'scrap', 4, { font: 'sans', text: '![ok](data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=)\n\n$x^2$' })], yarns: [{ id: 'y', a: ['s', 'p'], b: ['c', 'p'], c: bad }] }, async (a) => {
    await a.send('Network.enable'); await a.send('Page.enable'); await a.send('Page.reload'); await sleep(1500); const out = a.asked.filter((u) => /evil/.test(u)); ok('nothing on it reaches for another computer', a.asked.length > 3 && !out.length, out);
    await a.js('const i = new Image(); i.src = "file:' + '//evil.invalid/share/z.png"; document.body.append(i)'); await sleep(300); ok('and the app itself would not let it', a.opened().some((l) => l[0] === 'refused' && l[1].endsWith('z.png')));
    ok('text stays text', !(await a.js('return document.querySelector("#pwn, #pwn2")')) && (await a.js('return document.querySelectorAll("[data-id=g] img[src^=data]").length')) === 1 && (await a.js('return !!document.querySelector("[data-id=g] .katex")')));
  });
}

/* ---------- days that end, and threads that are there already ---------- */
await part('ends', { items: [base({ id: 'ev', type: 'event', x: 300, y: 80, w: 440, z: 2, text: 'Fair', day: d0(10), end: d0(12), c: '#1f9d57', f: [pin('p', 3, .5, .04)] }), base({ id: 'tl', type: 'timeline', x: 100, y: 480, w: 1100, show: 'today', f: [pin('own', 5, .024, .17)] }), base({ id: 'on', type: 'event', x: 900, y: 80, w: 300, z: 3, text: 'Going on', day: d0(-1), end: d0(2), small: true, c: '#2f7de1', f: [pin('p', 2, .5, .1)] })],
  yarns: [{ id: 'a', a: ['ev', 'p'], b: ['tl', 'ev'], c: '#1f9d57' }, { id: 'b', a: ['on', 'p'], b: ['tl', 'on'], c: '#2f6fd1' }] }, async (a) => {
  const ev = async () => { const i = (await a.S()).items.find((x) => x.id === 'ev'); return [i.day, i.end]; }, open = async () => { const h = await a.el('[data-id=ev] .day strong'); await a.click(h.cx, h.cy, 2); await sleep(150); }, into = async (name, text) => { await a.press(`.evf [name=${name}]`); await a.key('a', { mods: 2 }); await a.type(text); }, said = () => a.js('const t = document.querySelector("#toast"), s = t?.textContent || ""; t?.remove(); return s');
  ok('what is still going on is not “earlier”', await a.js('return document.querySelectorAll("[data-id=tl] .pin.point").length === 2 && !document.querySelector(".tbefore")'));
  await a.right('[data-id=tl] .pin.point[data-f=ev]'); await a.choose('Change the day'); await a.type(D.long(d0(20), '')); await enter(a); ok('another day keeps the length', (await ev()).join() === [d0(20), d0(22)].join(), await ev()); ok('and the card says until when, without a year', (await a.js('return document.querySelector("[data-id=ev] p").innerText')).trim() === 'until ' + D.long(d0(22), d0(22)));
  await open(); await shot(a, 'ends'); await into('end', '8 jna'); await enter(a); ok('an end that cannot be read is said, and the old one stays', (await ev())[1] === d0(22) && (await said()).includes('8 jna'));
  await open(); await into('day', D.long(d0(15), '')); await enter(a); ok('another first day in the form keeps the length too', (await ev()).join() === [d0(15), d0(17)].join(), await ev());
  const y = +T.slice(0, 4) + 1; await open(); await into('day', `28 december ${y}`); await into('end', '2 jan'); await enter(a); ok('over New Year', (await ev()).join() === `${y}-12-28,${y + 1}-01-02`, await ev());
  await open(); await into('end', `1 december ${y}`); await enter(a); ok('an end before the beginning is said', (await ev())[1] === `${y + 1}-01-02` && (await said()).includes('before'), await ev());
  await open(); await into('end', ''); await enter(a); ok('and it can be taken away', (await ev())[1] === undefined);
  await a.press('[data-add=yarn]'); const f = await a.el('[data-id=ev] .pin'), t = await a.el('[data-id=tl] .pin.point[data-f=ev]'); await a.dragTo([f.cx, f.cy], [t.cx, t.cy]); ok('a card tied to its own point again gets no second thread', (await a.S()).yarns.length === 2, (await a.S()).yarns);
});

/* ---------- 8: the board card ---------- */
{
  const H = home(), B0 = path.join(H.h, 'board'), cfg = () => JSON.parse(fs.readFileSync(path.join(H.h, 'ud', 'config.json'), 'utf8')), read = (d) => JSON.parse(fs.readFileSync(path.join(H.h, d, 'board.json'), 'utf8')).S, brd = (S) => S.items.find((i) => i.type === 'board');
  const boards = (list) => { fs.mkdirSync(path.join(H.h, 'ud'), { recursive: true }); fs.writeFileSync(path.join(H.h, 'ud', 'config.json'), JSON.stringify({ win: { width: 1500, height: 940 }, boards: list, current: list[0] })); };
  const pic = path.join(import.meta.dirname, '..', 'art', 'demo', 'photo.jpg'), title = (a) => a.js('return document.querySelector(".item.board h1")?.textContent');
  await part('board card', { items: [base({ id: 'ph', type: 'photo', x: 300, y: 420, w: 300, asset: 'photo', ar: .75, f: [pin('p')] })] }, async (a) => {
    await sleep(500); let S = read('board'), c = brd(S);
    await a.press('[data-id=ph]'); await a.press('#itembar [data-act=pin]'); await sleep(500); S = read('board'); c = brd(S); ok('named after the board', c?.text === 'board' && c.named === 'board' && c.y + 200 < 420, c);
    await a.key('z', { mods: 2 }); await a.key('z', { mods: 2 }); await a.key('z', { mods: 2 }); ok('undo does not take it away', (await title(a)) === 'board');
    await a.right('.item.board'); await a.until('document.querySelector(".glassmenu")'); ok('the settings of the board', (await a.menu('Change the name')) && (await a.menu('Picture behind it')) && (await a.menu('Felt'))); await shot(a, 'board-menu');
    await a.choose('Felt'); await sleep(600); ok('felt', (await a.js('return getComputedStyle(document.querySelector("#viewport")).backgroundColor')) === 'rgb(146, 171, 82)' && brd(read('board')).back === 'felt'); await shot(a, 'felt-board');
    await a.key('z', { mods: 2 }); await sleep(300); ok('undo brings the cork back', (await a.js('return getComputedStyle(document.querySelector("#viewport")).backgroundColor')) === 'rgb(185, 138, 90)'); await a.key('y', { mods: 2 }); await sleep(300);
    await a.press('.item.board h1'); await a.key('Delete'); await a.key('d', { mods: 2 }); S = await a.js('return document.querySelectorAll(".item.board").length'); ok('it cannot be thrown away or copied', S === 1);
    await a.press('[data-id=ph]'); const el = await a.el('.item.board h1'); await a.click(el.cx, el.cy, 2); await a.type('What? Why: how'); await enter(a); await sleep(700);
    ok('the folder follows, without what a folder cannot have', !fs.existsSync(B0) && fs.existsSync(path.join(H.h, 'What Why how', 'board.json')) && cfg().current === path.join(H.h, 'What Why how') && cfg().boards.length === 1, fs.readdirSync(H.h));
    ok('the card says it as it was typed', (await title(a)) === 'What? Why: how' && (await a.js('return document.querySelector("#chip").textContent')) === 'What Why how'); c = brd(read('What Why how')); ok('and it is written down', c.text === 'What? Why: how' && c.named === 'What Why how' && c.back === 'felt', c);
    ok('pictures are still found', await a.js('const im = document.querySelector("[data-id=ph] img"); await im.decode(); return im.src.includes("What%20Why%20how") && im.naturalWidth > 0'));
    await a.press('[data-id=ph]'); await a.press('#itembar [data-act=tape]'); await sleep(500); ok('what is done next lands in the renamed folder', read('What Why how').items.find((i) => i.id === 'ph').f.some((f) => f.k === 'tape') && !fs.existsSync(B0));
    await a.key('z', { mods: 2 }); await a.key('z', { mods: 2 }); await sleep(400); ok('undo keeps the name', (await title(a)) === 'What? Why: how');
    await a.right('.item.board'); await sleep(250); await a.choose('Picture behind it'); await sleep(200); const { root } = await a.send('DOM.getDocument'); const { nodeId } = await a.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#boardpic' }); await a.send('DOM.setFileInputFiles', { nodeId, files: [pic] }); await sleep(900);
    c = brd(read('What Why how')); ok('a picture behind it, pale', !!c.pic && fs.existsSync(path.join(H.h, 'What Why how', 'assets', c.pic + '.jpg')) && (await a.js('return getComputedStyle(document.querySelector(".bcard img")).opacity')) === '0.3', c); await shot(a, 'board-pic');
    fs.mkdirSync(path.join(H.h, 'Taken')); await a.press('#chip'); await a.press('.brow.cur [data-b=rename]'); await a.key('a', { mods: 2 }); await a.type('Taken'); await enter(a); await sleep(700); ok('from the list of boards, and a name that is taken gets a number', (await title(a)) === 'Taken' && fs.existsSync(path.join(H.h, 'Taken 2', 'board.json')) && !fs.readdirSync(path.join(H.h, 'Taken')).length, fs.readdirSync(H.h));
  }, { home: H.h, env: { CORK_VAULT: '' }, before: () => boards([B0]) });
  if (fs.existsSync(path.join(H.h, 'Taken 2'))) fs.renameSync(path.join(H.h, 'Taken 2'), path.join(H.h, 'Renamed outside')); boards([path.join(H.h, 'Renamed outside')]);
  if (!only || 'board card again'.includes(only)) {
    console.log('\nboard card again'); const a = await app(null, null, { home: H.h, w: 1500, h: 940, env: { CORK_VAULT: '' } }); await sleep(400);
    ok('a folder renamed somewhere else gives the board its name', (await title(a)) === 'Renamed outside'); ok('the background is still there', (await a.js('return getComputedStyle(document.querySelector("#viewport")).backgroundColor')) === 'rgb(146, 171, 82)'); await a.stop();
  }
  {
    const N = home(), dir = (n) => path.join(N.h, n), conf = () => JSON.parse(fs.readFileSync(path.join(N.h, 'ud', 'config.json'), 'utf8')), S = (n) => JSON.parse(fs.readFileSync(path.join(dir(n), 'board.json'), 'utf8')).S;
    const only1 = () => { fs.mkdirSync(path.join(N.h, 'ud'), { recursive: true }); fs.writeFileSync(path.join(N.h, 'ud', 'config.json'), JSON.stringify({ win: { width: 1500, height: 940 }, boards: [dir('board')], current: dir('board'), settings: { root: N.h } })); };
    await part('names of boards', {}, async (a) => {
      const write = async (text, end = () => enter(a)) => { const h = await a.el('.item.board h1'); await a.click(h.cx, h.cy, 2); await a.key('a', { mods: 2 }); await a.type(text); await end(); await sleep(600); };
      await write('Oops', () => a.key('Escape')); ok('Escape leaves the name as it was', (await title(a)) === 'board' && fs.existsSync(dir('board')));
      if (process.platform !== 'win32') { fs.chmodSync(N.h, 0o555); await write('Thesis'); ok('a folder that may not be renamed', (await title(a)) === 'Thesis' && fs.existsSync(dir('board'))); fs.chmodSync(N.h, 0o755); await write('Thesis'); ok('gets its name when asked again', fs.existsSync(dir('Thesis')) && !fs.existsSync(dir('board'))); } else await write('Thesis');
      const h = await a.el('.item.board h1'); await a.click(h.cx, h.cy, 2); await a.key('a', { mods: 2 }); await a.type('Second thoughts'); fs.mkdirSync(dir('Other'), { recursive: true });
      await a.js('window.desk.call("new", "What? Why: how")').catch(() => {}); await sleep(1800); ok('a name that was being typed is kept when the board is left', fs.existsSync(dir('Second thoughts')) && S('Second thoughts').items.find((i) => i.type === 'board').text === 'Second thoughts', fs.readdirSync(N.h));
      await a.until('window.__ready === true'); ok('a new board is called what was typed', (await title(a)) === 'What? Why: how' && conf().current.endsWith('What Why how'), [await title(a), conf().current]);
    }, { home: N.h, env: { CORK_VAULT: '' }, before: only1 });
    fs.rmSync(N.h, { recursive: true, force: true });
    await part('a card from a newer Corkboard', { items: [base({ id: 'nb', type: 'board', format: 9, x: 100, y: 60, w: 700, text: 'Later', named: 'board' })] }, async (a) => {
      await a.press('#chip'); await a.press('.brow.cur [data-b=rename]'); await a.key('a', { mods: 2 }); await a.type('Renamed'); await enter(a); await sleep(1500); ok('the board can still be renamed', fs.existsSync(dir('Renamed')), fs.existsSync(N.h) && fs.readdirSync(N.h));
    }, { home: N.h, env: { CORK_VAULT: '' }, before: only1 });
    fs.rmSync(N.h, { recursive: true, force: true });
  }
  await part('two board cards', { items: [base({ id: 'b1', type: 'board', x: 100, y: 100, w: 700, text: 'One', named: 'board' }), base({ id: 'b2', type: 'board', x: 100, y: 400, w: 700, text: 'Two', named: 'board' })] }, async (a) => {
    ok('only one stays, the other becomes a title card', (await a.js('return document.querySelectorAll(".item.board").length + " " + document.querySelector("[data-id=b2]").classList.contains("card")')) === '1 true' && (await title(a)) === 'One');
  });
}

/* ---------- 7: events from Google Calendar ---------- */
{
  const { createServer } = await import('node:http'), flat = (d) => d.replace(/-/g, ''), d = d0;
  let events = [], status = 200, asked = 0, cookies = 0;
  const vevent = (uid, day, text, more = []) => ['BEGIN:VEVENT', `UID:${uid}@google.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, ...(more.some((l) => l.startsWith('DTSTART')) ? [] : [`DTSTART;VALUE=DATE:${flat(day)}`]), `SUMMARY:${text}`, ...more, 'END:VEVENT'];
  const site = createServer((q, r) => {
    asked++; if (q.headers.cookie) cookies++;
    if (q.url.startsWith('/away')) { r.writeHead(302, { location: 'http://example.invalid/x.ics' }); return r.end(); }
    if (q.url.startsWith('/page')) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>Sign in</title>'); }
    r.writeHead(status, { 'content-type': 'text/calendar', 'set-cookie': 'NID=1; path=/' }); r.end(['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:me@example.org', ...events.flat(), 'END:VCALENDAR', ''].join('\r\n'));
  }).listen(0, '127.0.0.1'); await new Promise((r) => site.once('listening', r));
  const U = `http://127.0.0.1:${site.address().port}`, SECRET = `${U}/private-abc/basic.ics`, H = home();
  const T1 = `${flat(d(9))}T200000`, T2 = `${flat(d(9))}T213000`;
  events = [vevent('run', '', 'Repeat the night run', [`DTSTART:${T1}`, `DTEND:${T2}`, 'LOCATION:Lab 3', 'ATTENDEE;CN=Priya R:mailto:p@example.org', 'DESCRIPTION:from Google']), vevent('fair', d(20), 'Science fair', [`DTEND;VALUE=DATE:${flat(d(23))}`]), vevent('old', d(-30), 'Long ago'), vevent('grp', d(-70), 'Group meeting', ['RRULE:FREQ=WEEKLY']), vevent('bad', d(12), 'A <img src=x onerror=alert(1)> name'), ...Array.from({ length: 30 }, (_, i) => vevent('m' + i, d(40 + i * 9), 'Later ' + i))];
  const picks = (a) => a.js('return [...document.querySelectorAll(".glist button")].map((b) => b.querySelector("span").firstChild.textContent)'), take = async (a, text) => { const i = (await picks(a)).findIndex((t) => t.startsWith(text)); await a.press(`.glist button[data-n="${i}"]`); await sleep(250); };
  const fill = async (a, address, called = '') => { await a.press('[name=address]'); await a.key('a', { mods: 2 }); await a.type(address); await a.press('[name=called]'); await a.key('a', { mods: 2 }); await a.type(called); await a.press('.cals .go'); await a.until('!/Looking/.test(document.querySelector(".calsay")?.textContent || "")'); await sleep(150); return a.js('return document.querySelector(".calsay")?.textContent'); };
  const files = () => { const out = []; const walk = (p) => { for (const f of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, f.name); if (f.isDirectory()) walk(q); else if (f.isFile() && f.size !== 0) out.push([q, fs.readFileSync(q, 'latin1')]); } }; walk(H.h); return out; };
  const g = (S, text) => S.items.find((i) => i.text.startsWith(text));
  await part('google calendar', { items: [base({ id: 'mine1234', type: 'event', x: 60, y: 560, w: 440, z: 3, text: 'Sent from here', day: d(5), people: 'Tom', c: '#1f9d57', f: [pin('p', 3)] }), base({ id: 'task5678', type: 'task', x: 60, y: 780, w: 230, z: 4, text: 'Book', state: 'doing', day: d(6), f: [pin('p', 1, .9, .2)] }), base({ id: 'tl', type: 'timeline', x: 60, y: 330, w: 900, show: 'all', f: [pin('own', 5, .024, .17)] })] }, async (a) => {
    await sleep(600); ok('nothing goes online before an address was pasted', asked === 0);
    await a.right('[data-add=card]'); await a.choose('From Google Calendar'); ok('without a calendar it says how to set one up', await a.js('return document.querySelector(".cals")?.innerText.includes("Secret address in iCal format")')); await shot(a, 'cal-setup');
    ok('a wrong address is explained', /Secret address/.test(await fill(a, 'https://calendar.google.com/calendar/u/0/r')) && /begins with https/.test(await fill(a, 'http://example.org/a.ics')) && /no calendar/i.test(await fill(a, `${U}/page`)) && /reached/.test(await fill(a, `${U}/away`))); await shot(a, 'cal-wrong');
    status = 404; ok('and one that no longer counts', /doesn’t know/.test(await fill(a, SECRET))); status = 200;
    await fill(a, SECRET, 'Uni'); await a.until('document.querySelectorAll(".glist button").length > 5'); const l = await picks(a);
    ok('what is coming up, a series once, nothing that is over', l[0] === 'Group meeting' && l.includes('Repeat the night run') && l.includes('Science fair') && !l.includes('Long ago') && l.filter((t) => t === 'Group meeting').length === 1, l); await shot(a, 'cal-list');
    ok('names are only text', !(await a.js('return document.querySelector(".glist img")')) && l.some((t) => t.includes('<img')));
    await a.press('.gpick input'); await a.type('long'); ok('looking for something finds what is over too', (await picks(a)).join() === 'Long ago', await picks(a)); await a.key('a', { mods: 2 }); await a.type('fair'); await enter(a); await sleep(250); let S = await a.S(); const f = g(S, 'Science fair');
    ok('Enter takes the first', f?.type === 'event' && f.day === d(20) && f.end === d(22) && f.small && f.gcal.uid === 'fair@google.com' && f.gcal.name === 'Uni', f);
    await a.press('.gpick input'); await a.key('a', { mods: 2 }); await a.key('Backspace'); await take(a, 'Repeat the night'); await take(a, 'Group'); S = await a.S(); const r = g(S, 'Repeat'), m = g(S, 'Group'); ok('each one that is clicked is a card, and the list stays', r?.from === '20:00' && r.to === '21:30' && r.place === 'Lab 3' && r.people === 'Priya R' && !r.note && m?.day === d(0) && m.repeat === 'week' && (await a.js('return document.querySelectorAll(".glist .on").length')) === 3, [r, m]); await shot(a, 'cal-picked');
    const rects = await a.js('return [...document.querySelectorAll(".item.event")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })'); ok('no card lands on another', rects.every((p, i) => rects.every((q, j) => i === j || p[0] >= q[2] || p[2] <= q[0] || p[1] >= q[3] || p[3] <= q[1])), rects);
    await take(a, 'Repeat the night'); S = await a.S(); ok('a second click makes no second card', S.items.filter((i) => i.text.startsWith('Repeat')).length === 1); await a.key('Escape'); ok('Escape closes it', !(await a.js('return document.querySelector(".gpick")')));
    await a.right('[data-id=tl] .paper'); await a.choose('From Google Calendar'); await sleep(200); await take(a, 'A <img'); S = await a.S(); const b = g(S, 'A <img'); ok('from a timeline it is tied to it', S.yarns.some((y) => y.a[0] === b.id && y.b[0] === 'tl' && y.b[1] === b.id), S.yarns); ok('and not under the list', await a.js(`const r = document.querySelector('[data-id="${b.id}"]').getBoundingClientRect(), g = document.querySelector('.gpick').getBoundingClientRect(); return r.right <= g.left || r.top >= g.bottom`)); await a.key('Escape'); await shot(a, 'cal-timeline');

    // what comes from the calendar is the calendar's
    const q = `[data-id="${r.id}"]`; await a.press(q + ' .fold'); await sleep(200); await shot(a, 'cal-card'); ok('the card says where it is', (await a.js(`return document.querySelector('${q}').innerText`)).includes('In Google Calendar'));
    await a.press(q + ' a[data-do=gcal]'); await sleep(250); const [y, mo, da] = d(9).split('-').map(Number); ok('and opens that day', a.opened().at(-1)?.[1] === `https://calendar.google.com/calendar/r/day/${y}/${mo}/${da}`, a.opened());
    const h = await a.el(q + ' h2'); await a.click(h.cx, h.cy, 2); await sleep(200); ok('a double-click writes notes of your own, nothing else', await a.js('return document.querySelectorAll(".filling textarea").length === 1 && !document.querySelector(".evf")')); await a.type('Bring the logger'); await a.key('Escape'); S = await a.S(); ok('they are kept', g(S, 'Repeat').note === 'Bring the logger');
    const p = await a.el(`[data-id=tl] .pin.point[data-f="${b.id}"]`); await a.dragTo([p.cx, p.cy], [p.cx - 120, p.cy]); S = await a.S(); ok('its point does not move', g(S, 'A <img').day === d(12) && (await a.js('return document.querySelector("#toast").textContent')).includes('Change it there'));

    // changes over there, and what was sent from here
    events = [vevent('run', '', 'Night run, moved', [`DTSTART:${flat(d(10))}T190000`, `DTEND:${flat(d(10))}T200000`]), vevent('grp', d(-70), 'Group meeting', ['RRULE:FREQ=WEEKLY']), vevent('sent', d(7), 'Sent and renamed', ['DESCRIPTION:With Tom\\n\\nCorkboard mine1234']), vevent('tsk', d(8), 'Book the lab', ['DESCRIPTION:Corkboard task5678']), vevent('bad', d(13), 'A <img src=x onerror=alert(1)> name')];
    const settings = async () => { await a.press('#chip'); await a.press('[data-b=settings]'); await a.press('[data-cal]'); await sleep(300); };
    await a.js('const t = Date.now; Date.now = () => t() + 6 * 60e3; window.dispatchEvent(new Event("focus")); Date.now = t'); await sleep(900); S = await a.S(); const r2 = S.items.find((i) => i.id === r.id);
    ok('a change over there arrives', r2.text === 'Night run, moved' && r2.day === d(10) && r2.from === '19:00' && !r2.place && r2.note === 'Bring the logger', r2);
    ok('gone over there: marked, not removed', S.items.find((i) => i.id === f.id).gcal.gone === true && (await a.js(`return !!document.querySelector('[data-id="${f.id}"] .gmark.off')`)));
    const s = S.items.find((i) => i.id === 'mine1234'), t = S.items.find((i) => i.id === 'task5678'); ok('what was sent from here is known again', s.gcal?.uid === 'sent@google.com' && s.text === 'Sent and renamed' && s.day === d(7) && s.people === 'Tom' && t.gcal?.uid === 'tsk@google.com' && t.text === 'Book the lab' && t.state === 'doing' && S.items.length === 9, [s, t, S.items.length]); await shot(a, 'cal-followed');
    ok('the point went along', S.items.find((i) => i.id === b.id).day === d(13) && (await a.js(`return document.querySelector('[data-id=tl] .tl-name[data-point="${b.id}"] i').textContent`)) === D.short(d(13)));
    for (let i = 0; i < 3; i++) await a.key('z', { mods: 2 }); S = await a.S(); ok('undo takes back what was done here, not what Google said', !S.items.some((i) => i.id === r.id && i.text !== 'Night run, moved') && S.items.find((i) => i.id === 'mine1234').text === 'Sent and renamed'); for (let i = 0; i < 3; i++) await a.key('y', { mods: 2 });
    await a.right(`[data-id="${f.id}"] h2`); await a.choose('Make it my own'); S = await a.S(); ok('one can be let go of', S.items.find((i) => i.id === f.id).gcal === null); const fh = await a.el(`[data-id="${f.id}"] h2`); await a.click(fh.cx, fh.cy, 2); await sleep(200); ok('and is filled in like any other', await a.js('return !!document.querySelector(".evf")')); await a.key('Escape');
    await a.wheel(700, 700, 260); await sleep(400); await a.press('[data-id=task5678] .box'); S = await a.S(); ok('a to-do is still ticked here', S.items.find((i) => i.id === 'task5678').state === 'done'); await a.press('[data-id=task5678] .tname'); await a.key('d', { mods: 2 }); S = await a.S(); ok('a copy is not in the calendar', S.items.filter((i) => i.type === 'task').length === 2 && S.items.filter((i) => i.type === 'task' && i.gcal).length === 1);
    // while the owner is at work
    const later = async () => { await a.js('const t = Date.now; Date.now = () => t() + 6 * 60e3; window.dispatchEvent(new Event("focus")); Date.now = t'); await sleep(700); }, text = (id) => a.js(`return document.querySelector('[data-id="${id}"]')?.innerText || ''`);
    await a.key('z', { mods: 2 }); await sleep(100); const n0 = (await a.S()).items.length; await a.press('[data-id=keep]'); events[2] = vevent('sent', d(7), 'Renamed again', ['DESCRIPTION:Corkboard mine1234']); await later(); ok('a change arrives', (await text('mine1234')).includes('Renamed again')); await a.key('y', { mods: 2 }); S = await a.S(); ok('and redo is still there', S.items.length === n0 + 1, [n0, S.items.length]);
    await a.right('[data-add=card]'); await a.choose('From Google Calendar'); await sleep(200); const gi = (await picks(a)).findIndex((t) => t === 'Group meeting'); await a.press(`.glist button[data-n="${gi}"]`); await sleep(200); events[1] = vevent('grp', d(-70), 'Group meeting, new room', ['RRULE:FREQ=WEEKLY']); await later();
    ok('the list keeps the keyboard when something new arrives', await a.js('return document.activeElement?.textContent.includes("Group meeting, new room")')); const cnt = (await a.S()).items.length; await a.key('Backspace'); await a.key('Delete'); ok('and no key reaches the board', (await a.S()).items.length === cnt); await a.key('Escape'); ok('Escape still closes it', !(await a.js('return document.querySelector(".gpick")')));
    S = await a.S(); const lone = S.items.find((i) => i.gcal === null); await a.right(`[data-id="${lone.id}"] h2`); await a.choose('Add to Google Calendar'); await sleep(200); events.push(vevent('again', d(21), 'Science fair, sent again', [`DESCRIPTION:Corkboard ${lone.id}`])); await later(); S = await a.S(); ok('one that was let go of and sent again is known again', S.items.find((i) => i.id === lone.id).gcal?.uid === 'again@google.com');
    events.push(vevent('never', d(3), 'Never comes', ['RRULE:FREQ=DAILY;BYMONTH=2;BYMONTHDAY=30'])); events[2] = vevent('sent', d(7), 'After the bad one', ['DESCRIPTION:Corkboard mine1234']); await later(); ok('one impossible rule does not hold up the rest', await a.until('document.querySelector("[data-id=mine1234]").innerText.includes("After the bad one")', 16000));
    await settings(); ok('the calendar is in the settings', await a.js('return document.querySelector(".callist b").textContent === "Uni"')); await shot(a, 'cal-settings'); await a.press('.cals [data-x]');
  }, { home: H.h });
  if (!only || 'google calendar'.includes(only)) {
    const found = files().filter(([f, t]) => (t.includes('private-abc') || t.includes(Buffer.from('private-abc').toString('hex'))) && !/ud[\\/](Local|Session|blob|GPU|Shared)/.test(f)); ok('the address is in no board, log or list', !found.length, found.map(([f]) => f)); ok('no cookie was ever sent', cookies === 0 && asked > 3);
    console.log('\ngoogle calendar again'); status = 500; const a = await app(null, null, { home: H.h, w: 1500, h: 940 }); await sleep(900); ok('without the internet the board stays as it was', a.saved().S.items.some((i) => i.text === 'Night run, moved' && !i.gcal.gone));
    const wait = async (t) => { for (let i = 0; i < 40 && !(await a.js(`return [...document.querySelectorAll('.glassmenu button')].some((b) => b.textContent.includes(${JSON.stringify(t)}))`)); i++) await sleep(50); }; const c = await a.el('[data-add=card]'); for (const type of ['mousePressed', 'mouseReleased']) await a.send('Input.dispatchMouseEvent', { type, x: c.cx, y: c.cy, button: 'right', buttons: type === 'mousePressed' ? 2 : 0, clickCount: 1 }); await wait('From Google'); await a.js('[...document.querySelectorAll(".glassmenu button")].find((b) => b.textContent.includes("From Google")).click()'); await sleep(400);
    await a.until('/how it was before/.test(document.querySelector(".gpick footer").innerText)', 14000);
    ok('and the list shows how it was, and says so', (await picks(a)).includes('Night run, moved') && (await a.js('return document.querySelector(".gpick footer").innerText')).includes('how it was before'), await a.js('return document.querySelector(".gpick")?.innerText')); if (process.env.SHOTS) await a.shot(path.join(process.env.SHOTS, 'cal-offline.png'));
    ok('no errors on the page', !a.logs.length, a.logs.slice(0, 3)); await a.stop();
  }
  site.close(); fs.rmSync(H.h, { recursive: true, force: true });
}

/* ---------- where file icons are, and the way to the folder ---------- */
{
  const H = home(), all = ['.env', 'config.yaml', 'Makefile', 'cad/part.sldprt', 'data.qqq', 'mail.msg'].map((n) => H.put('things/' + n));
  await part('file icons and folders', { items: [base({ id: 'p', type: 'chiplet', x: 900, y: 120, w: 220, text: 'config.yaml', font: 'plain', f: [pin('pp')] }), base({ id: 'w', type: 'chiplet', x: 900, y: 240, w: 220, text: 'paper.pdf', link: 'https://example.org/paper.pdf', font: 'plain', f: [pin('wp')] })] }, async (a) => {
    await drop(a, all, 200, 120); const S = await a.S(), f = of(S, 'file'), art = (id) => a.js(`return document.querySelector('[data-id="${id}"] .chip > svg, [data-id="${id}"] .chip > i.cicon')?.outerHTML || ''`);
    ok('six files, six chiplets, each with an icon', f.length === 6 && (await Promise.all(f.map((i) => art(i.id)))).every((h) => h.startsWith('<svg')), f.map((i) => i.to));
    ok('a plain chiplet has none, even when it is called like a file', (await art('p')) === ''); ok('a web link has its globe', (await art('w')).includes('cicon'));
    for (const i of f) { const n = a.opened().length; await a.right(`[data-id="${i.id}"] .chip`); await a.choose('Show in its folder'); await sleep(250); const l = a.opened().slice(n); ok(`${i.text}: shown in its folder`, l.length === 1 && l[0][0] === 'show' && l[0][1].endsWith(i.to.slice(1)), l); }
    const y = f.find((i) => i.to.endsWith('.yaml')), e = await a.el(`[data-id="${y.id}"] .chip`), n = a.opened().length; await a.click(e.cx, e.cy, 2); await sleep(300); ok('a double-click opens a settings file', a.opened()[n]?.[0] === 'open', a.opened().slice(n)); await shot(a, 'icons');
  }, { home: H.h });
  fs.rmSync(H.h, { recursive: true, force: true });
}

/* ---------- taking things out of files ---------- */
{
  const H = home(), code = '# reads the sensor\nimport numpy as np\n\n\ndef read(pin):\n    return adc(pin)\n\n\nclass Station:\n    """One place."""\n\n    def go(self):\n        for _ in range(9):\n            self.log(read(3))\n\n    def stop(self):\n        self.on = False\n', py = H.put('lab/station.py', code), md = H.put('lab/plan.md', '# Plan\nintro\n\n## Parts\n- a sensor\n- a box\n\n## Dates\nin May\n'), ics = H.put('lab/runs.ics', 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART;VALUE=DATE:20270301\r\nSUMMARY:Run\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n');
  const pages = [1, 2, 3], obj = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Kids[${pages.map((n) => `${n + 2} 0 R`).join(' ')}]/Count 3>>`, ...pages.map(() => '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]>>')]; let body = '%PDF-1.4\n'; const at = obj.map((o, i) => { const p = body.length; body += `${i + 1} 0 obj${o}endobj\n`; return p; }), x = body.length;
  const pdf = H.put('lab/paper.pdf', `${body}xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${obj.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`), png = H.put('lab/dot.png'); fs.copyFileSync(path.join(import.meta.dirname, '..', 'docs', 'icon.png'), png);
  await part('taking things out of files', {}, async (a) => {
    await drop(a, [pdf, png, py, md, ics], 200, 120); let S = await a.S(); const f = of(S, 'file'), by = (n) => of(S, 'file').find((i) => i.to.endsWith(n)), tied = (from, to) => S.yarns.some((y) => y.a[0] === from.id && y.b[0] === to.id), take = async (n, what) => { await a.right(`[data-id="${by(n).id}"] .chip`); await a.choose(what); };
    ok('a PDF, a picture, code, text and a calendar: five chiplets, one under the other', f.length === 5 && S.items.length === 7 && new Set(f.map((i) => i.y)).size === 5, S.items.map((i) => i.type));
    await take('.pdf', 'Tear out pages'); await a.until('document.querySelectorAll("#modal .pg canvas").length === 3', 9000); await a.js('document.querySelectorAll("#modal .pg")[0].click(); document.querySelectorAll("#modal .pg")[2].click()'); await a.press('#modal .go'); await a.until('document.querySelectorAll(".item.pdf").length === 2', 9000); S = await a.S(); const p = of(S, 'pdf');
    ok('two pages torn out, tied to it, neither on the other', p.map((i) => i.page).join() === '1,3' && p.every((i) => tied(by('.pdf'), i) && i.from === '~/lab/paper.pdf') && (Math.abs(p[0].x - p[1].x) >= 380 || Math.abs(p[0].y - p[1].y) >= 380 * p[0].ar), p); await a.key('z', { mods: 2 }); S = await a.S(); ok('one Ctrl+Z puts both back', !of(S, 'pdf').length && !S.yarns.length);
    await take('.png', 'Put the picture on the board'); await a.until('document.querySelector(".item.photo")', 9000); S = await a.S(); ok('the picture, tied to it', of(S, 'photo').length === 1 && tied(by('.png'), of(S, 'photo')[0])); await a.key('z', { mods: 2 });
    await take('.py', 'Add a section to a code reel'); await a.until('document.querySelector(".cutout")'); await shot(a, 'cutout');
    ok('it shows the parts of the file', (await a.js('return [...document.querySelectorAll(".cut nav span")].map((e) => e.textContent).join()')) === 'read,Station,go,stop');
    await a.js('[...document.querySelectorAll(".cut nav button")].find((b) => b.innerText.startsWith("go")).click()'); ok('a click picks one', (await a.js('return document.querySelector(".cutout .go").textContent')) === 'Add lines 12 to 14 to a code reel');
    await a.press('.cutout .go'); await sleep(250); S = await a.S(); const c = of(S, 'code')[0]; ok('that part, as far left as it goes, with the numbers it has in the file', c.text === 'def go(self):\n    for _ in range(9):\n        self.log(read(3))' && c.line === 12 && c.lang === 'python' && tied(by('.py'), c) && (await a.js('return getComputedStyle(document.querySelector(".item.code .lns")).counterReset')).includes('11'), c); await shot(a, 'taken');
    await take('.md', 'Add a section to a paper'); await a.until('document.querySelector(".cutout")'); const r1 = await a.el('.cut .ln[data-n="5"]'), r2 = await a.el('.cut .ln[data-n="6"]'); await a.dragTo([r1.x + 80, r1.cy], [r2.x + 90, r2.cy], 6); ok('or lines are dragged over', (await a.js('return document.querySelector(".cutout .go").textContent')) === 'Add lines 5 to 6 to a paper');
    await a.key('Enter', { text: '\r' }); await sleep(250); S = await a.S(); ok('and Enter takes them', of(S, 'scrap').some((i) => i.text === '- a sensor\n- a box' && tied(by('.md'), i)), of(S, 'scrap'));
    await take('.md', 'Add a section to a paper'); await a.until('document.querySelector(".cutout")'); await a.key('Escape'); const n = S.items.length; S = await a.S(); ok('Escape takes nothing', S.items.length === n && await a.js('return document.querySelector("#modal").hidden'));
    await take('.ics', 'Put its events on the board'); await sleep(900); S = await a.S(); ok('and events out of a calendar file', of(S, 'event').some((e) => e.text === 'Run' && e.day === '2027-03-01' && tied(by('.ics'), e)), of(S, 'event'));
    const odd = H.put('lab/plan.excalidraw.png'); fs.copyFileSync(png, odd); await drop(a, [odd], 300, 800); S = await a.S(); await take('plan.excalidraw.png', 'Put the drawing on the board'); await sleep(1500); S = await a.S(); ok('a picture that is only called a drawing still lands, as a picture', of(S, 'photo').some((i) => tied(by('plan.excalidraw.png'), i)), S.items.map((i) => i.type)); a.logs = a.logs.filter((l) => !/not a drawing after all/.test(l)); await a.key('z', { mods: 2 }); await a.key('z', { mods: 2 }); S = await a.S();
    for (const f of [H.put('lab/torn.pdf', 'nothing'), H.put('lab/torn.png', 'nothing')]) { const n = path.basename(f); await drop(a, [f], 300, 800); S = await a.S(); await take(n, n.endsWith('pdf') ? 'Tear out pages' : 'Put the picture'); await sleep(700); ok(`a damaged ${n} is said to be one`, (await a.js('return document.querySelector("#toast")?.textContent')).includes('could not be read') && await a.js('return document.querySelector("#modal").hidden')); await a.key('z', { mods: 2 }); S = await a.S(); }
    const boxes = await a.js('return [...document.querySelectorAll(".item:not(.board)")].map((e) => { const r = e.getBoundingClientRect(); return [r.left + 6, r.top + 6, r.right - 6, r.bottom - 6]; })'), over = boxes.filter((p, i) => boxes.some((q, k) => k > i && p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1])).length; ok('nothing lies on anything else', over === 0, over); await shot(a, 'all-taken');
  }, { home: H.h, w: 1800, h: 1000 });
  fs.rmSync(H.h, { recursive: true, force: true });
}

/* ---------- the families: what kinds share, and what the newest ones can do ---------- */
await part('chiplets are one family', { items: [base({ id: 'c', type: 'chiplet', x: 200, y: 300, w: 240, text: 'Plan', font: 'plain', f: [pin('p', 0, .95, .2)] }), base({ id: 't', type: 'task', x: 700, y: 300, w: 230, text: 'Do it', state: 'todo', f: [pin('q', 4, .95, .2)] }), base({ id: 'l', type: 'timeline', x: 200, y: 560, w: 700, show: 'all', f: [pin('o', 5, .03, .17)] }), base({ id: 'odd', type: 'chiplet', x: 700, y: 180, w: 240, text: 'Odd', icon: 'data:text/html;base64,AAAA', link: 'javascript:alert(1)', c: 'url(x)' })] }, async (a) => {
  const get = async (id) => (await a.S()).items.find((i) => i.id === id), inks = () => a.js('return [...document.querySelectorAll("#itembar [data-act=col]")].map((b) => b.dataset.v).join()'), pick = async (sel) => { const r = await a.el(sel); await a.click(r.x + r.w * .6, r.y + 12); await sleep(150); };
  await pick('[data-id=c]'); const all = await inks(); await a.press('#itembar [data-act=col][data-v="#dbecfc"]'); ok('a plain chiplet in another colour', (await get('c')).c === '#dbecfc');
  await a.press('[data-act=cicon]'); await a.until('document.querySelector(".icons")'); await a.type('rocket'); await enter(a); ok('an icon, found by its name', (await get('c')).icon === 'symbol:rocket' && await a.js('return !!document.querySelector("[data-id=c] .cicon svg")'));
  await a.right('[data-id=c]'); await a.choose('Another icon'); await a.type('👩‍🔬'); await enter(a); ok('an emoji made of several signs stays whole', (await get('c')).icon === 'emoji:👩‍🔬');
  await pick('[data-id=t]'); const t = await inks(); await pick('[data-id=l]'); ok('to-dos and timelines have the same colours', all.split(',').length === 6 && t === all && (await inks()) === all, [all, t]);
  await a.press('#itembar [data-act=col][data-v="#dcf2d4"]'); ok('and a timeline takes one', (await get('l')).c === '#dcf2d4');
  const odd = await get('odd'); ok('what is no icon, no link and no colour is not used', !odd.icon && !odd.link && !/url/.test(await a.js('return document.querySelector("[data-id=odd]").style.getPropertyValue("--c")')), odd);
  await a.behind('chiplet', 'Web link'); await sleep(200); await a.type('example.org/a/b?c=1'); await enter(a); const w = (await a.S()).items.at(-1); ok('a web link is called after its site', w.link === 'https://example.org/a/b?c=1' && w.text === 'example.org' && await a.js(`return !!document.querySelector('[data-id="${w.id}"] .cicon')`), w);
  { // left to fetch something from elsewhere
    const blank = async (label) => { await a.click(1200, 850); await a.behind('chiplet', label); await sleep(150); await a.click(1200, 850); await sleep(200); const i = (await a.S()).items.at(-1), r = await a.el(`[data-id="${i.id}"]`); return [i, r, await a.js(`return document.querySelector('[data-id="${i.id}"]').innerText.replace(/\\s+/g, ' ').trim()`)]; };
    let [i, r, says] = await blank('Plain chiplet'); ok('a chiplet that was left blank stays', i.type === 'chiplet' && i.text === '' && says === 'Name Note' && r.w >= 130, [i, says]);
    await a.click(r.cx, r.cy, 2); await sleep(150); await a.press('[name=note]'); await a.type('only a note'); await enter(a); i = await get(i.id); ok('a note without a name stays a note', i.text === '' && i.note === 'only a note', i); await a.key('Delete');
    [i, r, says] = await blank('Web link'); ok('and so does a web link without an address', i.link === '' && says === 'Web address Note', [i, says]);
    await a.click(r.cx, r.cy, 2); await sleep(150); ok('which it asks for again', await a.js('return document.activeElement.name') === 'link'); await a.type('example.com/x'); await enter(a); i = await get(i.id); ok('and then it is whole', i.link === 'https://example.com/x' && i.text === 'example.com', i); await a.key('Delete');
  }
  await a.right(`[data-id="${w.id}"]`); await a.choose('A double-click opens'); await a.choose('Nothing'); ok('and can be let go of', !(await get(w.id)).link);
});
{
  const H = home(); process.env.CORK_PICK = H.put('uni/plan.xlsx'); // what the dialog answers
  await part('a plain chiplet that opens a file', { items: [base({ id: 'c', type: 'chiplet', x: 300, y: 300, w: 240, text: 'The plan', note: 'mine', c: '#dcf2d4', icon: 'symbol:star', font: 'plain', f: [pin('p', 0, .95, .2)] }), base({ id: 'n', type: 'card', x: 800, y: 300, w: 240, fs: 19, font: 'serif', text: 'tied', c: '#c9493b', f: [pin('q')] })], yarns: [{ id: 'y', a: ['c', 'p'], b: ['n', 'q'], c: '#d7352a' }] }, async (a) => {
    await a.right('[data-id=c]'); await a.choose('A double-click opens'); await a.choose('A file'); await sleep(400); const S = await a.S(), c = S.items.find((i) => i.id === 'c');
    ok('it is a chiplet of that file now, and all of it stayed', c.type === 'file' && /plan\.xlsx$/.test(c.to) && c.text === 'The plan' && c.note === 'mine' && c.c === '#dcf2d4' && c.icon === 'symbol:star' && S.yarns.length === 1, c);
    const r = await a.el('[data-id=c]'); await a.click(r.x + r.w / 2, r.cy, 2); await sleep(500); ok('and a double-click opens it', a.opened().some((l) => JSON.stringify(l).includes('plan.xlsx')), a.opened());
  }, { home: H.h });
  delete process.env.CORK_PICK; fs.rmSync(H.h, { recursive: true, force: true });
}
await part('code reels and minis', { items: [base({ id: 'r', type: 'code', x: 200, y: 160, w: 520, fs: 13, font: 'mono', lang: 'python', text: 'def f(x):\n    return x', f: [pin('p')] }), base({ id: 'm', type: 'mini', x: 900, y: 300, w: 112, fs: 14, font: 'hand', c: '#ffb3c7', text: 'one' })] }, async (a) => {
  const get = async (id) => (await a.S()).items.find((i) => i.id === id); let r = await a.el('[data-id=r] .lns');
  ok('lines have numbers and colours', await a.js('return document.querySelectorAll("[data-id=r] .ln").length === 2 && !!document.querySelector("[data-id=r] .flow")'));
  await a.click(r.cx, r.cy, 2); await sleep(200); await enter(a); await a.type('def g():'); await enter(a); await a.type('pass'); await sleep(150);
  const fit = await a.js('const t = document.querySelector(".reel textarea"), l = document.querySelector(".typing .lns"), a = getComputedStyle(t), b = getComputedStyle(l.querySelector("span")); return [t.scrollHeight - l.offsetHeight, a.fontSize === b.fontSize && a.lineHeight === b.lineHeight && a.fontFamily === b.fontFamily && a.whiteSpace === b.whiteSpace]');
  ok('what is written lies exactly over the colours', Math.abs(fit[0]) <= 1 && fit[1], fit); await a.key('Escape'); const code = (await get('r')).text; ok('indents look after themselves', code === 'def f(x):\n    return x\n    def g():\n        pass', code);
  await a.press('#itembar [data-v=khaki]'); ok('Khaki', (await get('r')).theme === 'khaki' && await a.js('return !!document.querySelector("[data-id=r].reel-khaki")'));
  r = await a.el('[data-id=m]'); await a.click(r.cx, r.cy); await sleep(150); const h = await a.el('[data-id=m] .resize'); await a.dragTo([h.cx, h.cy], [h.cx + 120, h.cy - 90]); let m = await get('m'); ok('a mini becomes a strip, and no longer than 80% of a sticky', m.w === 176 && m.h < 40 && m.fs === 14 && await a.js('return !!document.querySelector("[data-id=m].strip")'), m);
  const write = async (t) => { r = await a.el('[data-id=m]'); await a.click(r.cx, r.cy, 2); await sleep(120); await a.key('a', { mods: 2 }); await a.type(t); await a.key('Escape'); await sleep(100); m = await get('m'); return a.el('[data-id=m]'); };
  ok('it has the livelier pink', m.c === '#ff9bb7' && await a.js('return document.querySelector("[data-id=m]").style.getPropertyValue("--c")') === '#ff9bb7', m.c);
  let e = await write('one line, that is all'); ok('one line stays one line', e.h < 42 && e.w <= 177, [e.h, m.w]);
  e = await write('this is a good deal longer than one line of a strip can ever be'); ok('more than that goes on in the next line', e.h > 42 && e.h <= 177 && e.w <= 177 && m.fs === 14, [e.w, e.h, m.fs]);
  e = await write('many words that go on and on, '.repeat(14)); ok('a lot of words get smaller, never the mini bigger', e.h <= 177 && e.w <= 177 && m.fs < 14 && !m.full, [e.w, e.h, m.fs]);
  e = await write('many words that go on and on, '.repeat(120)); ok('and what is too much is kept, and fades out', e.h <= 177 && m.full && m.text.length > 3590 && m.fs === 7, [e.w, e.h, m.fs, m.text.length]);
  e = await write('short'); ok('short again', !m.full && e.h <= 177, m); r = await a.el('[data-id=m]'); await a.click(r.cx, r.cy); await sleep(150); for (let k = 0; k < 24; k++) await a.press('#itembar [data-act=fs][data-v="1.14"]'); e = await a.el('[data-id=m]'); ok('bigger letters stop where the mini is full', e.h <= 177 && e.w <= 177, [e.w, e.h, (await get('m')).fs]);
  r = await a.el('[data-id=m]'); await a.click(r.cx, r.cy); await sleep(150); await a.press('#itembar [data-act=shape]'); m = await get('m'); ok('and square again', !m.h && m.w <= 176, m);
});

console.log(`\n${n - bad} of ${n} ok`);
process.exit(bad ? 1 : 0);
