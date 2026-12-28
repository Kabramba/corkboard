// Drives the looks feature on a stand-in board with real mouse and key events, in a window that is never shown.
//   node_modules/electron/dist/electron scripts/looks-check.cjs --no-sandbox
// CORK_REAL=1 uses real fullscreen and a mapped window. Only for a virtual display:
//   CORK_REAL=1 xvfb-run -s "-screen 0 1920x1080x24" sh -c 'fluxbox & sleep 1; node_modules/electron/dist/electron scripts/looks-check.cjs --no-sandbox --ozone-platform=x11'
// Pictures go to $CORK_SHOTS when it is set.
const fs = require('fs');
const os = require('os');
const path = require('path');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-looks-'));
Object.assign(process.env, { HOME, USERPROFILE: HOME, CORK_USERDATA: path.join(HOME, 'userdata') });
const { app, BrowserWindow, ipcMain } = require('electron');
app.setPath('userData', process.env.CORK_USERDATA);

const REAL = !!process.env.CORK_REAL, SHOTS = process.env.CORK_SHOTS, SET = [1648, 1030];
const SCREEN = (process.env.CORK_SCREEN || '1920x1080').split('x').map(Number); // what the pretend fullscreen measures
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = '') => { results.push(!!ok); console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra !== '' ? '  ' + extra : ''}`); };
const near = (a, b, eps = 1) => Math.abs(a - b) <= eps;

let win, isFull = false, saved = null;
async function setFull(on) {
  if (REAL) return win.setFullScreen(on);
  isFull = on; await sleep(60); // a window manager takes a moment
  win.setContentSize(...(on ? SCREEN : SET)); win.webContents.send('fullscreen', on);
}
ipcMain.handle('fullscreen', (e, on) => { const was = REAL ? win.isFullScreen() : isFull; setFull(on); return was; });
ipcMain.on('save', (e, json) => { saved = json; });
const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`, true);
const get = (code) => js(`return (${code})`);
const until = async (code, ms = 4000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(20)) if (await get(code)) return true; return false; };

/* ---------- hands ---------- */
const send = (e) => win.webContents.sendInputEvent(e);
const mouse = (type, x, y, o = {}) => send({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1, ...o });
async function click(x, y, o) { mouse('mouseMove', x, y); mouse('mouseDown', x, y, o); mouse('mouseUp', x, y, o); await sleep(50); }
async function drag(x, y, dx, dy, { drop = true, ...o } = {}) {
  mouse('mouseMove', x, y); mouse('mouseDown', x, y, o);
  for (let i = 1; i <= 8; i++) { mouse('mouseMove', x + (dx * i) / 8, y + (dy * i) / 8, { modifiers: ['leftButtonDown'], ...o }); await sleep(12); }
  if (drop) mouse('mouseUp', x + dx, y + dy, o);
  await sleep(60);
}
async function key(k, modifiers = []) {
  send({ type: 'keyDown', keyCode: k, modifiers });
  if (k.length === 1 && !modifiers.length) send({ type: 'char', keyCode: k });
  send({ type: 'keyUp', keyCode: k, modifiers }); await sleep(50);
}
const wheel = async (x, y, dx, dy, modifiers = []) => { send({ type: 'mouseWheel', x, y, deltaX: dx, deltaY: dy, canScroll: true, modifiers }); await sleep(80); };
const box = (sel) => get(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r && { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; })()`);
const press = async (sel, o) => { const r = await box(sel); await click(r.cx, r.cy, o); };
const look = (i) => get(`fake.looks()[${i}]`);
const ids = () => get('(fake.looks() || []).map((l) => l && l.id).join()');
const names = () => get('[...document.querySelectorAll("#looklist .row .name")].map((n) => n.matches("input") ? n.value : n.textContent).join("|")');
const commits = () => get('T.commits');
const start = async (L = 'LOOKS', view) => { await js(`fake.start(${L}${view ? ', ' + JSON.stringify(view) : ''})`); await sleep(60); };
const resting = () => until('document.querySelector("#lookshow").classList.contains("rest")').then(() => sleep(450)); // past the end of the glide
const fits = async (i) => get(`(() => { const l = fake.looks()[${i}], V = fake.V(), s = Math.min(innerWidth / l.w, innerHeight / (l.w * .625));
  return Math.max(Math.abs(V.s / s - 1) * innerWidth, Math.abs((l.x + l.w / 2) * V.s + V.x - innerWidth / 2), Math.abs((l.y + l.w * .3125) * V.s + V.y - innerHeight / 2)); })()`);
async function shot(name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true }); await sleep(150); // let the last change be drawn
  fs.writeFileSync(path.join(SHOTS, name + '.png'), (await win.webContents.capturePage()).toPNG());
}
const shown = (sel) => get(`!!document.querySelector(${JSON.stringify(sel)})?.checkVisibility()`);

async function setup() {
  console.log('present button');
  await start();
  const at = async () => { const c = await box('#chip'), p = await box('#present'); return { gap: p.x - c.x - c.w, dy: p.y - c.y, dh: p.h - c.h }; };
  let g = await at();
  check('sits right of the board name, level with it', near(g.gap, 8) && near(g.dy, 0, 0.6) && near(g.dh, 0, 1.5), JSON.stringify(g));
  await js('document.querySelector("#chip").textContent = "A much longer board name than before"');
  check('moves along when the name changes', near((await at()).gap, 8));
  await js('document.querySelector("#chip").textContent = "Corkboard"');
  await js('fake.board.setMode("drawing")'); check('hidden while drawing', !(await shown('#present')));
  await js('fake.board.setMode("board")');
  check('nothing of looks shows on the plain board', !(await shown('#looks')) && !(await shown('#looklist')) && !(await shown('#lookshow')) && await shown('#dock'));
  const paper = await box('.item.photo'); await click(paper.cx, paper.cy);
  check('papers are clickable on the plain board', (await get('T.touched')) === 1);

  console.log('set-up');
  await press('#present');
  check('Present opens set-up', (await get('fake.mode()')) === 'presenting-setup' && await shown('#looks') && await shown('#looklist') && !(await shown('#dock')) && await shown('#zoom'));
  check('one numbered outline per look, names in the list', (await get('[...document.querySelectorAll("#looks .tag b")].map((t) => t.textContent).join()')) === '1,2,3' && (await names()) === 'The idea|Floor plan|Where it sits');
  await js('T.touched = 0');
  const card = await box('.item.sticky'); await click(card.cx, card.cy); await click(card.cx, card.cy, { button: 'right' });
  check('papers cannot be touched', (await get('T.touched')) === 0);
  let v0 = await get('fake.V()'); await drag(1500, 900, -80, -60); let v1 = await get('fake.V()');
  check('dragging the cork pans', near(v1.x - v0.x, -80) && near(v1.y - v0.y, -60));
  await wheel(700, 400, 0, -120, ['control']); let v2 = await get('fake.V()');
  check('zooming works, also over an outline', v2.s !== v1.s, `${v1.s} -> ${v2.s.toFixed(3)}`);
  await wheel(700, 400, 30, 40); check('scrolling works over an outline', (await get('fake.V()')).x !== v2.x);
  await js('fake.board.setView({ x: 0, y: 0, s: .8 })');
  await press('#looklist .row[data-id=l3] .num');
  const sizes = [];
  for (const s of [0.15, 0.8, 4]) {
    await js(`fake.board.setView({ x: 100, y: 100, s: ${s} })`);
    const t = await box('#looks .tag'), h = await box('#looks .grips .nw'), o = await box('#looks .look[data-id=l1]'), l = await look(0);
    sizes.push([t.h, h.w, await get('getComputedStyle(document.querySelector("#looks .look")).boxShadow')].join());
    check(`outline is on its place at ${s * 100}%`, near(o.x, l.x * s + 100) && near(o.y, l.y * s + 100) && near(o.w, l.w * s) && near(o.h, l.w * 0.625 * s));
  }
  check('tags, handles and borders keep their size at any zoom', new Set(sizes).size === 1, sizes[0].slice(0, 12));
  await js('fake.board.setView({ x: 0, y: 0, s: .8 })');
  await shot('setup-1648x1030');

  console.log('editing looks');
  await start(); await press('#present');
  let l = await look(0), r = await box('#looks .look[data-id=l1]');
  await drag(r.cx, r.cy + 60, 100, 60); let n = await look(0);
  check('drag by the inside moves it', near(n.x - l.x, 125, 0.1) && near(n.y - l.y, 75, 0.1) && n.w === l.w && (await commits()) === 1, JSON.stringify(n));
  await key('z', ['control']);
  check('Ctrl+Z puts it back, outline too', (await look(0)).x === l.x && near((await box('#looks .look[data-id=l1]')).x, r.x));
  const tag = await box('#looks .look[data-id=l1] .tag'); await drag(tag.cx, tag.cy, -40, 0);
  check('drag by the tag moves it', near((await look(0)).x - l.x, -50, 0.1));
  await js('fake.board.setView({ x: -1200, y: -700, s: 3 })'); v0 = await get('fake.V()'); l = await look(2);
  await drag(1100, 620, 60, 30); v1 = await get('fake.V()');
  check('inside a look larger than the screen, dragging pans', near(v1.x - v0.x, 60) && (await look(2)).x === l.x);
  await js('fake.board.setView({ x: 0, y: 0, s: .8 })');
  for (const [c, dx, dy] of [['nw', -48, -30], ['ne', 64, -40], ['sw', 40, -25], ['se', 80, 5]]) {
    await start(); await press('#present'); await press('#looklist .row[data-id=l3] .num');
    l = await look(2); const h = await box(`#looks .grips .${c}`); await drag(h.cx, h.cy, dx, dy); n = await look(2);
    const o = await box('#looks .look[data-id=l3]');
    const fx = c[1] === 'w' ? [l.x + l.w, n.x + n.w] : [l.x, n.x], fy = c[0] === 'n' ? [l.y + l.w * 0.625, n.y + n.w * 0.625] : [l.y, n.y];
    check(`corner ${c} resizes, ratio and opposite corner hold`, n.w !== l.w && near(o.w / o.h, 1.6, 0.01) && near(...fx, 0.05) && near(...fy, 0.05) && (await commits()) === 1, `${l.w} -> ${n.w}`);
  }
  await start(); await press('#present'); r = await box('#looks .look[data-id=l1]');
  await drag(r.cx, r.cy + 60, 90, 0, { drop: false }); const mid = await get('JSON.stringify(fake.looks())'); await key('Escape'); mouse('mouseUp', r.cx + 90, r.cy + 60); await sleep(60);
  check('a drag is only written on release, and Esc gives it up', mid === (await get('JSON.stringify(LOOKS)')) && (await commits()) === 0 && near((await box('#looks .look[data-id=l1]')).x, r.x) && (await get('fake.mode()')) === 'presenting-setup');

  await start(); await press('#present'); await press('#looklist .row[data-id=l2] .name');
  check('clicking a name opens it for typing', await get('document.activeElement.matches("#looklist input")'));
  await key('Delete'); for (const c of 'Hall') await key(c); await key('Enter');
  await key('0', ['control']); await key('z', ['control', 'shift']);
  check('Enter renames, in one undo step', (await look(1)).name === 'Hall' && (await commits()) === 1 && (await names()) === 'The idea|Hall|Where it sits');
  await press('#looklist .row[data-id=l2] .name'); await key('x'); await key('Escape');
  check('Esc keeps the old name and stays in set-up', (await look(1)).name === 'Hall' && (await commits()) === 1 && (await get('fake.mode()')) === 'presenting-setup' && !(await get('!!document.querySelector("#looklist input")')));
  await press('#looklist .row[data-id=l2] .name'); await key('Delete'); await click(1500, 900);
  check('an empty name is not taken', (await look(1)).name === 'Hall' && (await commits()) === 1);
  await press('#looklist .row[data-id=l2] .name'); await key('Delete'); for (const c of 'Den') await key(c); await click(1500, 900);
  check('clicking the cork finishes a rename', (await look(1)).name === 'Den' && (await commits()) === 2 && !(await get('!!document.querySelector("#looklist input")')) && (await get('fake.V().s')) === 1);
  await js('fake.looks()[1].name = "<img src=x onerror=alert(1)>"; fake.board.commit(); window.fake.board.setMode("board"); fake.board.setMode("presenting-setup")');
  check('names are shown as plain text', (await names()).includes('<img src=x') && !(await get('!!document.querySelector("#looklist img, #looks img")')));

  await start(); await press('#present');
  const row = await box('#looklist .row[data-id=l1]'); await drag(row.x + 60, row.cy, 0, 72);
  check('dragging a row reorders: numbers and outlines follow', (await ids()) === 'l2,l3,l1' && (await commits()) === 1 && (await get('document.querySelector("#looks .look[data-id=l1] .tag b").textContent')) === '3' && (await names()) === 'Floor plan|Where it sits|The idea' && !(await get('!!document.querySelector("#looklist input")')));
  await key('z', ['control']); check('one Ctrl+Z restores the order', (await ids()) === 'l1,l2,l3' && (await names()).startsWith('The idea'));
  mouse('mouseMove', row.x + 60, row.cy); await sleep(60); await press('#looklist .row[data-id=l1] .del');
  check('the × deletes a look', (await ids()) === 'l2,l3' && (await commits()) === 2 && (await get('document.querySelectorAll("#looks .look").length')) === 2);
  await key('z', ['control']); check('and Ctrl+Z brings it back', (await ids()) === 'l1,l2,l3');
  await press('#looklist .row[data-id=l2] .num'); await key('Delete');
  check('Delete removes the selected look, never a paper', (await ids()) === 'l1,l3' && (await get('T.deleted')) === 0);

  await start(); await press('#present'); await press('#looklist .add');
  n = await look(3); r = await box('#looks .look:nth-child(4)');
  check('Add look frames the screen with a margin', near(SET[1] - r.y - r.h, 44) && near(r.cx, SET[0] / 2) && r.x >= 44 && r.w > SET[0] * 0.8, JSON.stringify(r));
  const nt = await box('#looks .look:nth-child(4) .tag'), pb = await box('#present'); check('its tag is clear of the buttons at the top', nt.y >= pb.y + pb.h && await get(`document.elementFromPoint(${nt.cx}, ${nt.cy}).closest(".tag") !== null`));
  check('it is selected, named, and one undo step', n.name === 'Look 4' && (await commits()) === 1 && await get('document.querySelector("#looklist .row:nth-child(4)").classList.contains("on")'));
  await press('#looklist .add'); const r2 = await box('#looks .look:nth-child(5)');
  check('adding again does not hide the one before', near(r2.x - r.x, 30) && near(r2.y - r.y, 30));
  await key('Escape'); const m1 = [await get('fake.mode()'), await get('!!document.querySelector("#looklist .on")')]; await key('Escape');
  check('Esc drops the selection first, then leaves set-up', m1[0] === 'presenting-setup' && !m1[1] && (await get('fake.mode()')) === 'board' && !(await shown('#looklist')));
  await press('#present'); await press('#present'); check('Present again also leaves', (await get('fake.mode()')) === 'board');

  await start('LOOKS', { x: 5000, y: 5000, s: 1 }); await press('#present'); await press('#looklist .row[data-id=l1] .num'); await sleep(1900);
  check('picking a look that is out of sight brings it in', await get(`(() => { const r = document.querySelector('#looks .look[data-id=l1]').getBoundingClientRect(); return r.left > 0 && r.top > 0 && r.right < innerWidth && r.bottom < innerHeight; })()`) && (await commits()) === 0);

  await start('[{ id: "big", name: "All of it", x: 60, y: 60, w: 1700 }, ...LOOKS]'); await press('#present'); r = await box('#looks .look[data-id=l3]'); await click(r.cx, r.cy);
  const inner = await get('document.querySelector("#looklist .on").dataset.id'); await click(r.x + r.w + 160, r.y + r.h + 120);
  check('a look inside a larger one can be picked, and so can the larger', inner === 'l3' && (await get('document.querySelector("#looklist .on").dataset.id')) === 'big');
  await click(1600, 960); check('a click on bare cork lets go', !(await get('!!document.querySelector("#looklist .on")')));
  await press('#looklist .row[data-id=l2] .name'); await shot('setup-rename'); await key('Escape');
  const held = await box('#looklist .row[data-id=l1]'); await drag(held.x + 60, held.cy, 0, 50, { drop: false }); await sleep(200); await shot('setup-reorder'); mouse('mouseUp', held.x + 60, held.cy + 50); await sleep(50);
  await start('Array.from({ length: 40 }, (_, i) => ({ id: "m" + i, name: i % 7 ? "Look " + (i + 1) : "A look with quite a long name " + i, x: 100 + (i % 8) * 230, y: 120 + Math.floor(i / 8) * 180, w: 200 }))'); await press('#present');
  const lb = await box('#looklist'), last = async () => { const a = await box('#looklist .row:last-child'), b = await box('#looklist .rows'); return a.y + a.h <= b.y + b.h + 1; };
  const far = await last(); await press('#looklist .add'); check('a long list scrolls inside the window and shows the new look', lb.y + lb.h < SET[1] - 20 && !far && await last(), Math.round(lb.h) + ' px high'); await shot('setup-many');

  await start('undefined'); await press('#present');
  check('an empty list says what to do, Play is off', await shown('#looklist p') && await get('document.querySelector("#looklist .play").disabled') && (await box('#looklist p')).h > 10);
  await sleep(250); await shot('setup-empty'); await press('#looklist .add');
  check('the first look can be added to a board without any', (await ids()).length > 0 && !(await shown('#looklist p')));
  await start('[null, LOOKS[0], { id: "bad", x: NaN, w: 5 }, LOOKS[1], "x"]'); await press('#present');
  await drag((await box('#looklist .row[data-id=l1]')).x + 60, row.cy, 0, 40); await press('#looklist .add');
  check('broken entries are skipped and kept', (await names()).startsWith('Floor plan|The idea|Look 3') && (await get('fake.looks().length')) === 6 && (await get('fake.looks()[2].id')) === 'bad' && (await get('fake.looks()[0]')) === null);
  await start('({ odd: 1 })'); await press('#present'); await press('#looklist .add');
  check('even a list that is no list is kept', (await get('fake.looks()[0].odd')) === 1 && (await get('fake.looks().length')) === 2);
  await js('fake.board.setMode("board")');
}

async function theShow() {
  console.log('the show');
  await start(); await js('fake.save()'); await sleep(80); const before = saved, V0 = { x: 13.37, y: -21.5, s: 0.7123 };
  await js(`fake.board.setView(${JSON.stringify(V0)}); fake.save()`); await sleep(80); const disk = saved; saved = null;
  const S0 = await get('JSON.stringify(fake.S())');
  await key('F5');
  check('F5 on the plain board starts the show', (await get('fake.mode()')) === 'showing');
  await resting();
  const size = await get('[innerWidth, innerHeight]');
  check('fullscreen', size.join() === SCREEN.join() && (!REAL || win.isFullScreen()), size.join('x'));
  check('starts on the first look, filling the screen', (await fits(0)) < 0.01);
  check('nothing but the board is visible', await get(`[...document.body.children].filter((e) => e.checkVisibility()).map((e) => e.id).join()`) === 'viewport,lookshow' && !(await shown('#looks')));
  await shot('show-1');
  const side = await get('getComputedStyle(document.querySelector("#lookshow"), "::before").opacity');
  check('the shade is up while it rests', side === '1');
  mouse('mouseMove', 500, 500); await sleep(30);
  await js('T.views = []; T.reads = 0'); await key('Right'); await sleep(250);
  const mids = await get('[getComputedStyle(document.querySelector("#lookshow"), "::before").opacity, T.reads - 1]');
  await resting(); const path1 = await get('T.views');
  check('Right glides to look 2', (await fits(1)) < 0.01);
  check('the shade is gone while gliding', +mids[0] < 0.5, mids[0]);
  check('no page measuring during the glide', mids[1] <= 0, mids[1]);
  const ms = path1.at(-1)[0] - path1[0][0], gaps = path1.slice(1).map((v, i) => v[0] - path1[i][0]).sort((a, b) => a - b);
  check('it takes 0.6 to 1.6 s', ms > 550 && ms < 1650, `${Math.round(ms)} ms, ${path1.length} frames, middle frame ${gaps[gaps.length >> 1].toFixed(1)} ms, slowest 5% ${gaps[Math.floor(gaps.length * 0.95)].toFixed(1)} ms`);
  for (const [k, i] of [['Space', 2], ['Left', 1], ['PageDown', 2], ['PageUp', 1], ['Home', 0], ['End', 2], ['1', 0], ['3', 2], ['2', 1]]) { await key(k); await resting(); check(`${k} goes to look ${i + 1}`, (await fits(i)) < 0.01); }
  await shot('show-2');
  await click(700, 500); await resting(); check('a click goes on', (await fits(2)) < 0.01);
  await key('Right'); await click(700, 500); await key('9'); await sleep(200); check('after the last look, next does nothing', (await fits(2)) < 0.01);
  await click(700, 500, { button: 'right' }); await click(700, 500, { button: 'middle' }); await sleep(100);

  await key('Home'); await resting(); await js('T.views = []'); await key('Right'); await sleep(330); await key('Right'); await resting();
  const p2 = await get('T.views'); let step = 0, jolt = 0;
  for (let i = 2; i < p2.length; i++) { // the screen's middle followed over the board: its speed must never break off
    const [a, b, c] = p2.slice(i - 2, i + 1).map(([t, x, y, s]) => [t, (SCREEN[0] / 2 - x) / s, (SCREEN[1] / 2 - y) / s, s]);
    const v = (p, q) => [1, 2].map((k) => ((q[k] - p[k]) * b[3]) / (q[0] - p[0])), [ux, uy] = v(a, b), [wx, wy] = v(b, c);
    step = Math.max(step, Math.hypot(wx, wy)); jolt = Math.max(jolt, Math.hypot(wx - ux, wy - uy) / ((c[0] - a[0]) / 2));
  }
  check('next during a glide goes on from where the view is, without a jolt', (await fits(2)) < 0.01 && jolt < 0.06, `top speed ${step.toFixed(1)} px/ms, hardest change ${jolt.toFixed(3)} px/ms²`);

  await js('T.views = []'); await key('Home');
  await js('const t = performance.now(); while (performance.now() - t < 1500) { const u = performance.now(); while (performance.now() - u < 120); await new Promise(requestAnimationFrame); }');
  await resting(); const slow = await get('T.views');
  check('slow frames are skipped, the glide takes no longer', slow.length < 30 && slow.at(-1)[0] - slow[0][0] < 1700 && (await fits(0)) < 0.01, `${slow.length} frames, ${Math.round(slow.at(-1)[0] - slow[0][0])} ms`);

  mouse('mouseMove', 640, 480); await sleep(300); const c1 = await get('getComputedStyle(document.querySelector("#lookshow")).cursor');
  await sleep(2100); const c2 = await get('getComputedStyle(document.querySelector("#lookshow")).cursor');
  mouse('mouseMove', 660, 480); await sleep(60); const c3 = await get('getComputedStyle(document.querySelector("#lookshow")).cursor');
  check('the pointer hides after 2 s and returns when moved', c1 === 'default' && c2 === 'none' && c3 === 'default', [c1, c2, c3].join());

  if (!REAL) { win.setContentSize(1400, 1000); await sleep(200); check('a new window size is fitted at once', (await fits(0)) < 0.01); win.setContentSize(...SCREEN); await sleep(150); }
  await drag(900, 500, 120, 80); await resting(); await key('Delete'); await key('z', ['control']); await wheel(700, 400, 0, 120); await wheel(700, 400, 0, 120, ['control']); await sleep(80);
  check('dragging, Delete, Ctrl+Z and scrolling change nothing', (await get('T.touched')) === 0 && (await get('T.deleted')) === 0 && (await get('JSON.stringify(fake.S())')) === S0 && (await fits(1)) < 0.01);
  await key('Escape'); const m = await get('fake.mode()'); await sleep(1900);
  check('Esc returns the exact view, the mode and the window', m === 'board' && JSON.stringify(await get('fake.V()')) === JSON.stringify(V0) && (await get('innerWidth')) === SET[0] && !(REAL && win.isFullScreen()), JSON.stringify(await get('fake.V()')));
  await sleep(400); const silent = saved === null && (await commits()) === 0; await js('fake.save()'); await sleep(80);
  check('a show writes nothing: the saved board is identical', silent && saved === disk && before !== null);

  console.log('starting and stopping');
  await start(); await press('#present'); await press('#looklist .row[data-id=l3] .num'); const vs = await get('JSON.stringify(fake.V())');
  await press('#looklist .play'); await click(800, 500); await resting();
  check('Play starts at the selected look; the second half of a double click is ignored', (await fits(2)) < 0.01 && (await get('fake.mode()')) === 'showing');
  await key('Home'); await sleep(300); await key('Escape'); await key('Escape', ['isAutoRepeat']); await key('Escape', ['isAutoRepeat']); await sleep(1900);
  check('Esc in the middle of a glide returns to set-up, also when held down', (await get('fake.mode()')) === 'presenting-setup' && (await get('JSON.stringify(fake.V())')) === vs && await shown('#looklist'));
  await key('F5'); await resting(); await shot('show-3'); await key('Home'); await sleep(420); await shot('show-gliding'); await key('3'); await resting(); check('F5 works in set-up too', (await fits(2)) < 0.01);
  await setFull(false); const ended = await until('fake.mode() === "presenting-setup"'); await sleep(1900);
  check('losing fullscreen ends the show', ended && (await get('JSON.stringify(fake.V())')) === vs && !(await get('T.full.slice(-2).includes("ask true")')));
  await key('F5'); await sleep(500); await setFull(false); check('also when it is lost right after starting', await until('fake.mode() === "presenting-setup"')); await sleep(1900);
  await setFull(true); await sleep(500); await shot('setup-fullscreen'); await key('F5'); await resting(); await key('Escape'); await sleep(1900);
  check('a window that was fullscreen stays fullscreen', (await get('innerWidth')) === SCREEN[0] && (!REAL || win.isFullScreen()));
  await setFull(false); await sleep(600);
  await js('T.views = []'); await key('F5'); await key('Escape'); await key('F5'); await resting();
  check('F5, Esc, F5 in quick succession still shows', (await get('fake.mode()')) === 'showing' && (await fits(2)) < 0.01); await key('Escape'); await sleep(1900);
  check('and the earlier view is not lost', (await get('JSON.stringify(fake.V())')) === vs, await get('JSON.stringify(fake.V())'));
  await key('F5'); await resting(); await js('window.left = null; fake.leaveAll().then((r) => { window.left = r.join(); })'); await sleep(60);
  check('leaving the board mid-show restores the view first', (await get('left')) === 'saved' && (await get('JSON.stringify(fake.V())')) === vs); await sleep(500);

  await start('[]'); await key('F5'); check('F5 without looks says so and does nothing', (await get('T.toasts.length')) === 1 && (await get('fake.mode()')) === 'board');
  await start('[{ id: "s", name: "Small", x: 0, y: 0, w: 80 }, { id: "b", name: "Big", x: -20000, y: -9000, w: 40000 }]'); await key('F5'); await resting();
  const s1 = [(await fits(0)), (await get('fake.V().s'))]; await key('Right'); await resting();
  check('very small and very large looks fill the screen', s1[0] < 0.01 && s1[1] > 4 && (await fits(1)) < 0.01 && (await get('fake.V().s')) < 0.15, `${s1[1].toFixed(1)} and ${(await get('fake.V().s')).toFixed(3)}`);
  await key('Escape'); await sleep(1900);

  win.webContents.debugger.attach();
  await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await start(); await key('F5'); await sleep(500); await js('T.views = []'); await key('Right'); await sleep(100);
  check('reduced motion cuts instead of gliding', (await get('T.views.length')) === 1 && (await fits(1)) < 0.01);
  await key('Escape'); await sleep(400);
  await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [] }); win.webContents.debugger.detach();
}

app.whenReady().then(async () => {
  try {
    const { build } = await import('vite'), ROOT = path.join(__dirname, '..'), OUT = path.join(HOME, 'page');
    await build({ root: ROOT, base: './', configFile: false, logLevel: 'error', build: { target: 'esnext', outDir: OUT, rollupOptions: { input: path.join(__dirname, 'looks-check.html') } } });
    win = new BrowserWindow({ width: SET[0], height: SET[1], useContentSize: true, frame: false, show: REAL, enableLargerThanScreen: true,
      webPreferences: { nodeIntegration: true, contextIsolation: false, backgroundThrottling: false, offscreen: !REAL } }); // a hidden window draws nothing unless it is offscreen
    for (const [ev, on] of [['enter-full-screen', true], ['leave-full-screen', false]]) win.on(ev, () => REAL && win.webContents.send('fullscreen', on));
    win.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning') { console.log('page:', e.message); if (e.level === 'error') results.push(false); } });
    const page = path.join(OUT, 'scripts', 'looks-check.html');
    const load = async (hash = '') => { await win.loadURL('about:blank'); await win.loadFile(page, { hash }); await until('window.__ready'); await win.webContents.insertCSS('#looks .look, #looklist { animation: none !important; }'); await sleep(200); };
    await load('late'); const alone = await box('#present'); await js('fake.chip()'); await sleep(60);
    const late = await box('#present'), name = await box('#chip');
    check('without a board name, Present takes its place; it moves over when the name comes later', near(alone.x, 16) && near(late.x, name.x + name.w + 8));
    await load(); win.setContentSize(...SET); win.webContents.focus(); await sleep(300);
    await setup();
    await theShow();
    await setFull(true); await sleep(500); await load(); await key('F5'); await resting(); await key('Escape'); await sleep(1900);
    check('a page that opens in a fullscreen window leaves it so', (await get('innerWidth')) === SCREEN[0] && (!REAL || win.isFullScreen()));
  } catch (err) { console.error(err); results.push(false); }
  const bad = results.filter((r) => !r).length;
  console.log(bad ? `${bad} of ${results.length} FAILED` : `all ${results.length} passed`);
  fs.rmSync(HOME, { recursive: true, force: true });
  app.exit(bad ? 1 : 0);
});
