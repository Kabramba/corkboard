// Checks src/studio.js in a small packaged app (an asar), in a throwaway home folder, with real mouse and keyboard input.
//   node scripts/studio-check.cjs first            the go or no-go check, hidden
//   node scripts/studio-check.cjs first --visible  the same on the screen, twice: with and without graphics acceleration
//   node scripts/studio-check.cjs full             everything else, hidden, on its own screen (needs xvfb-run) so the clipboard is not touched
// Screenshots go to STUDIO_OUT, or a temporary folder. SCALE=1.75 and FPS=240 set the screen of a hidden window; ONLY=keys,typing runs parts of full.
const fs = require('fs'), os = require('os'), path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!__filename.includes('.asar')) return outside();
const { app, BrowserWindow, screen, session } = require('electron');
app.setPath('userData', path.join(process.env.HOME, 'ud'));
if (process.env.SOFT) app.disableHardwareAcceleration();
const OUT = process.env.STUDIO_OUT, VISIBLE = !!process.env.VISIBLE;
let win, bad = 0, requests = [];
const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra !== '' ? '  ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); };
const note = (name, v) => console.log(`       ${name}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const js = (code) => win.webContents.executeJavaScript(`(async () => { ${code} })()`, true);
const send = (o) => win.webContents.sendInputEvent(o);
const mouse = (type, x, y, o = {}) => send({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1, ...o });
async function press(x, y, o = {}) { mouse('mouseMove', x, y, { button: undefined }); mouse('mouseDown', x, y, o); mouse('mouseUp', x, y, o); await sleep(o.wait ?? 80); }
async function drag(x1, y1, x2, y2, o = {}) {
  mouse('mouseMove', x1, y1, { button: undefined }); mouse('mouseDown', x1, y1, o);
  const held = { modifiers: [...(o.modifiers || []), 'leftButtonDown'], button: o.button || 'left' };
  for (let i = 1; i <= 8; i++) { mouse('mouseMove', x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8, held); await sleep(8); }
  if (!o.keep) mouse('mouseUp', x2, y2, o); await sleep(o.wait ?? 80);
}
async function key(k, modifiers = []) { send({ type: 'keyDown', keyCode: k, modifiers }); if (k.length === 1 && !modifiers.some((m) => m !== 'shift')) send({ type: 'char', keyCode: k, modifiers }); send({ type: 'keyUp', keyCode: k, modifiers }); await sleep(60); }
async function type(text) { for (const c of text) await key(c); }
const wheel = (x, y, dx, dy, modifiers = []) => send({ type: 'mouseWheel', x, y, deltaX: -dx, deltaY: -dy, canScroll: true, hasPreciseScrollingDeltas: true, modifiers });
async function shot(name) { const i = await win.webContents.capturePage(); fs.writeFileSync(path.join(OUT, name + '.png'), i.toPNG()); return i; }
const flush = () => js('return T.st.flush()');
const count = async () => (await js('return T.st.flush({ keepTyping: true }).scene.elements.length'));
const seen = async () => js('return T.seen.splice(0)');
const at = (X, Y) => js(`return T.screen(${X}, ${Y})`);

async function start(o = {}) {
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => { const web = !/^(file|data|blob|devtools):/.test(d.url); if (web) requests.push(d.url); cb({ cancel: web }); });
  win = new BrowserWindow({ width: 1648, height: 1030, useContentSize: true, show: false, backgroundColor: '#b98a5a', title: 'Corkboard drawing check', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false, spellcheck: false, offscreen: VISIBLE ? false : { deviceScaleFactor: +process.env.SCALE || 1 }, ...o } });
  win.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning') console.log(`       [${e.level}] ${e.message.slice(0, 300)}`); });
  win.webContents.on('render-process-gone', (e, d) => { console.log('GONE', d); app.exit(1); });
  win.webContents.setWindowOpenHandler(({ url }) => { requests.push('window.open ' + url); return { action: 'deny' }; });
  await win.loadFile(path.join(__dirname, 'dist/studio-check.html'));
  if (VISIBLE) win.showInactive(); else win.webContents.setFrameRate(+process.env.FPS || 60);
  for (let i = 0; i < 100 && !(await js('return window.ready === true').catch(() => false)); i++) await sleep(50);
  await sleep(VISIBLE ? 700 : 300);
}

/* ---------- the first check ---------- */
// How far the red squares in the drawing are from the green ones that lie on the board, from a picture of the window.
async function alignment(cams) {
  let worst = 0; // the green squares are placed by a transform: left and top would be rounded before the zoom. DEBUG prints who is off, in device pixels

  for (const [w, x, y, s] of cams) {
    await js(`T.it.w = ${w}; const k = T.k(); T.setView({ x: ${x}, y: ${y}, s: ${s} }); document.querySelectorAll('.mk').forEach((d) => d.remove());
      for (const m of T.marks) { const d = document.createElement('div'); d.className = 'mk'; d.style.cssText = 'left:0;top:0;width:16px;height:16px;transform-origin:0 0;transform:translate(' + (T.it.x + (m[0] + 24) * k) + 'px,' + (T.it.y + m[1] * k) + 'px) scale(' + k + ')'; document.querySelector('#items').append(d); }`);
    await sleep(260);
    const pts = await js('return T.marks.map((m) => [T.screen(m[0] + 8, m[1] + 8), T.screen(m[0] + 32, m[1] + 8)])'), img = await win.webContents.capturePage(), { width, height } = img.getSize(), buf = img.toBitmap(), r = Math.sqrt(buf.length / 4 / width / height), W = width * r, f = W / win.getContentSize()[0];
    const centre = ([cx, cy], g, half) => { // middle of the patch of one colour around a point
      let sx = 0, sy = 0, n = 0; const R = Math.ceil(half * f);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const px = Math.round(cx * f) + i, py = Math.round(cy * f) + j; if (px < 0 || py < 0 || px >= W || py >= height * r) return null; const o = (py * W + px) * 4, B = buf[o], G = buf[o + 1], R_ = buf[o + 2]; if (g ? G > 200 && R_ < 90 && B < 90 : R_ > 200 && G < 90 && B < 90) { sx += px; sy += py; n++; } }
      return n > 8 ? [(sx / n + .5) / f, (sy / n + .5) / f] : null;
    };
    const z = s * w / 520;
    for (const [a, b] of pts) { const p = centre(a, false, 11 * z), q = centre(b, true, 11 * z); if (p && q) { worst = Math.max(worst, Math.abs(q[0] - p[0] - 24 * z), Math.abs(q[1] - p[1]), Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])); // against the board, and against the sums
      if (process.env.DEBUG) { const e = (u, v) => [((u[0] - v[0]) * f).toFixed(1), ((u[1] - v[1]) * f).toFixed(1)].join(','); console.log(`       w ${w} s ${s}: drawing off ${e(p, a)}  board off ${e(q, b)}`); } } }
  }
  await js(`document.querySelectorAll('.mk').forEach((d) => d.remove()); T.it.w = 520; T.setView({ x: 0, y: 0, s: 1 });`);
  return +worst.toFixed(2);
}
async function first() {
  await start();
  const d = screen.getPrimaryDisplay(); note('screen', { hz: d.displayFrequency, scale: d.scaleFactor, dpr: await js('return devicePixelRatio'), size: win.getContentSize(), gpu: app.getGPUFeatureStatus().gpu_compositing, canvas: app.getGPUFeatureStatus()['2d_canvas'] });
  await js('window.before = T.styles()');
  note('opening from cold (ms: load the code, open, first painted since the click)', await js('return T.open(T.scene(0))'));
  const leak = await js(`await new Promise((r) => setTimeout(r, 300)); const a = T.styles(), out = []; for (const k in before) for (const p in before[k]) if (a[k]?.[p] !== before[k][p]) out.push(k + ' ' + p + ': ' + before[k][p] + ' -> ' + a[k]?.[p]); return [Object.keys(before).length, out]`);
  check('board looks the same with Excalidraw on the page', !leak[1].length, `${leak[0]} elements, ${leak[1].length} differences ${leak[1].slice(0, 5).join(' | ')}`);
  await press(600, 600); await seen(); // the pointer has come in
  check('and still does with the pointer over it', (await js(`const a = T.styles(); for (const k in before) for (const p in before[k]) if (a[k][p] !== before[k][p] && !/cursor/.test(p)) return k + ' ' + p; return ''`)) === '');

  const n0 = await count();
  await press(...(await js(`const r = document.querySelector('[data-tool=box]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]`)));
  check('bar button picks the tool', (await js('return T.events.some((e) => e[0] === "tool" && e[1] === "box")')));
  await drag(500, 300, 640, 380);
  const e = (await flush()).scene.elements.at(-1);
  check('draw with the mouse', (await count()) === n0 + 1 && e.type === 'rectangle' && Math.abs(e.x - 170) < 1.5 && Math.abs(e.y - 80) < 1.5 && Math.abs(e.width - 140) < 1.5, [e.type, e.x, e.y, e.width, e.height]);
  await key('Delete'); check('Delete takes the shape', (await count()) === n0);
  await key('Z', ['control']); check('Ctrl+Z brings it back', (await count()) === n0 + 1);
  await key('o'); await drag(400, 420, 470, 480); check('press O and draw a circle', (await flush()).scene.elements.at(-1).type === 'ellipse');
  await js(`const dt = new DataTransfer(); dt.setData('text/plain', 'pasted words'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))`); await sleep(200);
  check('paste goes into the drawing', (await flush()).scene.elements.at(-1).text === 'pasted words', (await flush()).scene.elements.at(-1).type);
  const s1 = await seen(); check('the board heard none of it', !s1.some((x) => !/^key (Shift|Control|Alt)/.test(x)), s1.join(', '));
  check('Esc lets go, then says it is done', await (async () => { await key('Escape'); const a = await seen(); await key('Escape'); const b = await seen(); return a.join() === 'key Escape' && b.join() === 'key Escape,done'; })());
  for (let i = 0; i < 10; i++) { wheel(700, 450, 6, 24); await sleep(12); } await sleep(250);
  const v1 = await js('return T.V'); for (let i = 0; i < 10; i++) { wheel(700, 450, 0, -12, ['control']); await sleep(12); } await sleep(300);
  const v2 = await js('return T.V'); check('wheel scrolls and zooms the board, not Excalidraw', v1.y < -100 && v1.x < 0 && v2.s > 1.5 && (await js('const v = T.view(), a = document.querySelector(".cork-studio"); return a.firstChild.style.transform')) === '', { v1, v2 });
  await js('T.setView({ x: 0, y: 0, s: 1 })'); await seen();
  await drag(1300, 700, 1360, 740); const s2 = await seen(), v3 = await js('return T.V'); check('a press on the cork belongs to the board', s2.includes('press') && Math.round(v3.x) === 60, { s2, v3 });
  await js('T.setView({ x: 0, y: 0, s: 1 })');
  const cams = VISIBLE ? [[520, 0, 0, 1], [260, -133.4, 57.3, 1.37], [1040, -300.5, -210.25, 1.1], [520, -900.5, -610.25, 3.1], [520, 211.7, 90.2, .62]] : [260, 520, 1040].flatMap((w) => [[w, 0, 0, 1], [w, -133.4, 57.3, 1.37], [w, 211.7, 90.2, .62], [w, -900.5, -610.25, 3.1], [w, 400, 260, .31]]);
  const off = await alignment(cams); check('drawing and board line up within 1 px', off <= 1, `${off} px at worst, ${cams.length} views`);
  await shot(`first-${process.env.SOFT ? 'soft' : 'gpu'}`);
  await js('T.close()'); note('gliding, board alone', { move: await js('return T.glide(false)'), zoom: await js('return T.glide(true)') });
  for (const n of [50, 300, 1000]) { const o = await js(`return T.open(T.scene(${n}, false))`); note(`gliding, ${n} shapes`, { move: await js('return T.glide(false)'), zoom: await js('return T.glide(true)'), open: o.open }); await js('T.close()'); }
}

app.whenReady().then(async () => {
  const t0 = Date.now(); setTimeout(() => { console.log(' FAIL  took too long'); app.exit(1); }, VISIBLE ? 58000 : 420000);
  try {
    if (process.env.PART === 'first') await first(); else await full();
    check('no network requests', !requests.length, requests.join(' '));
  } catch (e) { check('ran to the end', false, e.stack || String(e)); }
  console.log(`       ${((Date.now() - t0) / 1000).toFixed(1)} s, ${bad} failed`); app.exit(bad ? 1 : 0);
});
/* ---------- everything else ---------- */
const els = async () => (await js('return T.st.flush({ keepTyping: true }).scene.elements'));
const last = async () => (await els()).at(-1);
const events = (name) => js(`const l = T.events.splice(0); return l.filter((e) => e[0] === ${JSON.stringify(name)}).map((e) => e[1])`);
const reopen = (code, o = '{}') => js(`T.close(); T.seen = []; T.setView({ x: 0, y: 0, s: 1 }); return T.open(${code}, ${o})`);
// Anything of Excalidraw's own window that exists where it could be seen
const windows = () => js(`return [...document.querySelectorAll('.excalidraw-modal-container, .Modal, .context-menu, .Toast, .sidebar, .popover, .color-picker-content, .excalidraw-hyperlinkContainer, .excalidraw-eye-dropper-backdrop, .exc-stats, [role=dialog]')].filter((e) => e.getClientRects().length).map((e) => e.className)`);
const visibleParts = () => js(`return [...document.querySelectorAll('.cork-studio .excalidraw *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => e.tagName + '.' + (e.className.baseVal ?? e.className))`);

async function full() {
  await start(); note('window', await js('return [innerWidth, innerHeight, devicePixelRatio]'));
  const all = { tools, keys, typing, edges, escapes, styling, saving, pasting, pictures, files, sums, rounds }, only = (process.env.ONLY || '').split(',').filter(Boolean);
  await js('await T.open(null); T.close()'); // loads the code, so every part can also run alone
  for (const [name, fn] of Object.entries(all)) if (!only.length || only.includes(name)) await fn();
  if (!only.length || only.includes('policy')) await policy();
  if (process.env.SCRATCH) await eval(fs.readFileSync(process.env.SCRATCH, 'utf8'));
}
async function tools() {
  console.log('\ntools');
  await js('return T.open(null, { tool: "pencil" })');
  await drag(400, 300, 460, 330); check('a new drawing starts with the tool it was given', (await last()).type === 'freedraw');
  const kinds = { box: 'rectangle', diamond: 'diamond', circle: 'ellipse', arrow: 'arrow', line: 'line', pencil: 'freedraw' }; let y = 250;
  for (const [t, k] of Object.entries(kinds)) { await js(`T.st.setTool('${t}')`); await drag(500, y, 580, y + 40); const e = await last(); check(`${t} draws`, e.type === k && e.roughness === 1 && e.strokeWidth === 2 && !e.roundness && e.strokeColor === '#2b2622', [e.type, Math.round(e.width), Math.round(e.height)]); y += 45; }
  await js(`T.st.setTool('eraser')`); const n = await count(); await drag(495, 260, 520, 300); check('eraser wipes', (await count()) < n);
  await js(`document.activeElement.blur(); T.st.setTool('box')`); check('setTool leaves the keyboard where it is', await js('return document.activeElement === document.body'));
  await js('T.st.focus()'); check('focus() gives it to the drawing', await js(`return !!document.activeElement.closest('.excalidraw')`));
  const parts = [...new Set(await visibleParts())]; check('only canvases and the eraser layer are there to see', parts.every((p) => /CANVAS|canvas-wrapper|SVGLayer|svg|path/i.test(p)), parts);
}
async function keys() {
  console.log('\nkeys');
  await reopen('T.scene(6)'); await js('T.events = []'); const got = [];
  for (const k of ['r', 'd', 'o', 'a', 'l', 'p', 't', 'e', 'v', '2', '3', '4', '5', '6', '7', '8', '0', '1']) { await key(k); got.push(...(await events('tool'))); }
  check('letters and numbers pick tools, by the names of the plan', got.join() === 'box,diamond,circle,arrow,line,pencil,text,eraser,select,box,diamond,circle,arrow,line,pencil,text,eraser,select', got.join());
  await seen(); const before = await flush(), v0 = JSON.stringify(await js('return T.view()')), odd = [];
  const c = 'control', s = 'shift', a = 'alt';
  const tries = [['9'], ['f'], ['h'], ['k'], ['i'], ['g'], ['s'], ['?', s], ['/'], ['s', s], ['g', s], ['f', s], ['1', s], ['2', s], ['3', s], ['PageUp'], ['PageDown'], ['Tab'], ['F1'],
    ['p', c], ['f', c], ['o', c], ['s', c], ['k', c], ['/', c], ["'", c], ['e', c, s], ['s', c, s], ['p', c, s], ['Backspace', c], ['Delete', c], ['=', c], ['-', c], ['0', c],
    ['z', a], ['r', a], ['s', a], ['/', a], ['d', a, s], ['c', a, s]];
  for (const selectAll of [false, true]) for (const [k, ...m] of tries) {
    if (selectAll) await key('a', [c]);
    await key(k, m); const w = await windows(), t = await events('tool'); if (w.length || t.length) odd.push([k, ...m, w, t].join('+'));
  }
  const after = await flush();
  check(`${tries.length} other shortcuts open nothing, with and without a selection`, !odd.length, odd.join(' '));
  check('and change nothing', JSON.stringify(after.scene.elements) === JSON.stringify(before.scene.elements) && JSON.stringify(await js('return T.view()')) === v0 && !after.changed);
  const heard = [...new Set(await seen())]; check('the board hears only Ctrl with 0, + and -, the F keys and bare Shift, Ctrl, Alt', heard.every((x) => /^key (0|=|-|F\d+|Shift|Control|Alt)$/.test(x)), heard.join(', '));
  check('the drawing still has the keyboard', await js(`return !!document.activeElement.closest('.excalidraw')`));
  await press(700, 700, { button: 'right' }); await press(...(await at(68, 68)), { button: 'right' }); check('right click opens nothing', !(await windows()).length && (await seen()).includes('contextmenu'));
  await key('Escape'); await key('Escape');
}
async function typing() {
  console.log('\ntyping');
  await reopen('T.scene(0)', '{ tool: "text" }'); await seen(); const n = await count();
  await press(450, 330); await sleep(150); await type('hello cabin'); await sleep(100);
  const mid = await js('return T.st.flush({ keepTyping: true })'), t = mid.scene.elements.at(-1);
  check('autosave has the words while typing goes on', t.text === 'hello cabin' && mid.changed && (await js(`return document.activeElement.matches('textarea.excalidraw-wysiwyg')`)), t.text);
  await type('s'); check('and typing carries on after it', (await last()).text === 'hello cabins'); check('in the hand font', t.fontFamily === 5);
  await key('Backspace'); await key('Delete'); wheel(700, 450, 0, 30); await sleep(150); check('the wheel moves the board while typing', (await js('return T.V.y')) === -30);
  const box1 = await js(`const r = document.querySelector('textarea.excalidraw-wysiwyg').getBoundingClientRect(); return [r.x, r.y]`), want = await at(t.x, t.y); check('the words move with the sheet', Math.abs(box1[0] - want[0]) < 1.6 && Math.abs(box1[1] - want[1]) < 1.6, { box1, want });
  await shot('typing');
  const s = await seen(); check('the board heard no letters', !s.some((x) => !/^wheel|^key (Shift|Control)/.test(x)), s.join());
  const done = await flush(); check('flush() ends the typing and keeps the words', done.scene.elements.at(-1).text === 'hello cabin' && !(await js(`return document.querySelector('textarea.excalidraw-wysiwyg')`)), done.scene.elements.at(-1).text);
  const f = await js(`const c = document.createElement('canvas').getContext('2d'); c.font = '20px Excalifont'; return c.measureText('hello cabin').width`); check('measured with the right font', Math.abs(done.scene.elements.at(-1).width - f) < 1, [done.scene.elements.at(-1).width, f]);
  await js(`T.st.setTool('text')`); await press(500, 420); await key('Escape'); check('an empty text leaves nothing', (await count()) === n + 1);
  await js(`T.st.setTool('text')`); await press(500, 420); await type('abc'); await js(`T.st.setTool('box')`); check('picking a tool ends the typing', (await last()).text === 'abc' && (await js(`return !!document.activeElement.closest('.excalidraw')`)));
  await js(`T.st.setTool('select')`); await press(400, 500); await seen(); mouse('mouseDown', 560, 560, { clickCount: 1 }); mouse('mouseUp', 560, 560); mouse('mouseDown', 560, 560, { clickCount: 2 }); mouse('mouseUp', 560, 560, { clickCount: 2 }); await sleep(150);
  check('double click writes', await js(`return !!document.querySelector('textarea.excalidraw-wysiwyg')`)); check('and stays in the drawing', !(await seen()).includes('dblclick')); await key('Escape'); await key('Escape');
}
async function edges() {
  console.log('\nthe edge of the sheet');
  await reopen('T.scene(0)'); await seen(); const n = await count(), W = 850, Y = 400; // the sheet ends at x 850
  for (const t of ['box', 'pencil', 'arrow', 'text', 'select', 'eraser']) { await js(`T.st.setTool('${t}'); T.setView({ x: 0, y: 0 })`); await drag(1000, Y, 1060, Y + 30); const s = await seen(), v = await js('return T.V'); check(`${t}: a press off the sheet draws nothing and moves the board`, (await count()) === n && s.includes('press') && Math.abs(v.x - 60) < .7, [s.join(), v.x]); }
  await js(`T.setView({ x: 0, y: 0 }); T.st.setTool('box')`); await drag(800, 380, 960, 460); await sleep(100); const e = await last(); check('a stroke may run past the edge', Math.round(e.width) === 160, [e.x, e.width]);
  check('bounds() tells how far', Math.abs((await js('return T.st.bounds()'))[2] - e.x - e.width) < .01, await js('return T.st.bounds()'));
  check('what sticks out is faint', await js(`return document.querySelector('.cork-studio').classList.contains('spill')`)); await key('Escape'); await shot('edge');
  const px = await win.webContents.capturePage(), f = px.getSize().width / 1648, buf = px.toBitmap(), full_ = Math.round(Math.sqrt(buf.length / 4 / (1030 / 1648))), F = full_ / 1648; const dark = (x) => { let m = 255; for (let d = -4; d <= 4; d++) { const o = (Math.round(380 * F + d * F) * full_ + Math.round(x * F)) * 4; m = Math.min(m, buf[o + 1]); } return m; };
  note('darkest pixel of the top line inside, outside', [dark(830), dark(900), f]);
  check('hits(): on the line outside yes, in the empty middle no, far away no', JSON.stringify(await js('return [T.st.hits(900, 380), T.st.hits(900, 420), T.st.hits(1200, 700), T.st.hits(600, 400)]')) === '[true,false,false,true]');
  await seen(); await press(900, 380); check('its visible part can be picked up from outside', !(await seen()).includes('press') && (await js('return T.st.hits(900, 420)')));
  await drag(900, 420, 880, 440); const m = await last(); check('and moved', Math.round(m.x) === Math.round(e.x) - 20, [m.x, e.x]);
  const [hx, hy] = await at(m.x + m.width + 6, m.y + m.height + 6); check('its corner square outside is taken too', await js(`return T.st.hits(${hx}, ${hy})`)); await drag(hx, hy, hx + 40, hy + 20); check('and resizes', Math.round((await last()).width) === 200, (await last()).width);
  await js('T.st.setTool("box")'); check('with a drawing tool that same place belongs to the board', !(await js('return T.st.hits(900, 440)')));
  await js('T.st.setTool("line")'); await press(700, 500); await press(900, 520); await press(950, 480); const heard = await seen(); await key('Enter'); check('a line made of clicks may leave the sheet', (await last()).type === 'line' && (await last()).points.length === 3 && !heard.includes('press'), (await last()).points?.length);
  await js(`T.st.setTool('box'); T.it.rect = [0, 0, 760, 372]; T.it.w = 760; T.st.setRect(T.it.rect); T.setView({})`); await seen();
  check('setRect: a bigger sheet takes presses there', await js('return T.st.hits(1000, 560)')); await drag(1000, 540, 1040, 570); check('and strokes', (await last()).type === 'rectangle' && Math.round((await last()).width) === 40); check('and nothing is faint any more', !(await js(`return document.querySelector('.cork-studio').classList.contains('spill')`)));
  await js(`T.it.rect = [0, 0, 520, 372]; T.it.w = 520; T.st.setRect(T.it.rect); T.st.setTool('select'); T.setView({ x: 0, y: 0, s: 1 })`); await key('Escape'); await seen();
  const n2 = await count(); await drag(600, 350, 660, 390, { button: 'middle' }); check('the middle button moves the board', Math.abs((await js('return T.V.x')) - 60) < .7 && (await count()) === n2, await js('return T.V'));
  await js(`T.setView({ x: 0, y: 0 }); T.st.setTool('box')`); send({ type: 'keyDown', keyCode: 'Space' }); await sleep(40); await drag(600, 350, 640, 390); send({ type: 'keyUp', keyCode: 'Space' }); await sleep(60);
  check('Space and drag moves the board, and draws nothing', Math.abs((await js('return T.V.x')) - 40) < .7 && (await count()) === n2, await js('return T.V')); check('and it is over when Space is up', await js('return T.st.hits(600, 400)'));
  await js('T.setView({ x: 0, y: 0 })');
}
async function escapes() {
  console.log('\nEsc and undo');
  await reopen('T.scene(0)', '{ tool: "box" }'); const n = await count(), esc = () => js('return T.st.escape()');
  for (const t of ['box', 'arrow', 'pencil']) { await js(`T.st.setTool('${t}')`); await drag(500, 300, 600, 360, { keep: true }); const a = await esc(); mouse('mouseUp', 600, 360); await sleep(80); check(`Esc drops a ${t} that is being drawn`, a === true && (await count()) === n, await count()); }
  check('that left nothing to undo', await (async () => { await js('T.st.undo()'); return (await count()) === n; })());
  await js(`T.st.setTool('box')`); check('Esc puts a tool away, then has nothing to do', (await esc()) === true && (await esc()) === false);
  await js(`T.st.setTool('line')`); await press(500, 300); await press(560, 340); await press(600, 300); await js(`T.st.escape()`); check('Esc ends a line of clicks and keeps it', (await last()).type === 'line', (await last()).points?.length); while (await esc()) await sleep(10); check('Esc comes to an end', true);
  await js(`T.st.setTool('box')`); await drag(400, 300, 460, 340); check('a finished shape is selected; Esc lets go of it', (await esc()) && !(await esc()));
  const k = await count(); await js('T.st.undo()'); const u = await count(); await js('T.st.redo()'); check('undo() and redo()', u === k - 1 && (await count()) === k, [k, u, await count()]);
  for (let i = 0; i < 12; i++) await key('Z', ['control']); check('undo stops at what was there when it opened', (await count()) === n); for (let i = 0; i < 12; i++) await key('Z', ['control', 'shift']); check('Ctrl+Shift+Z goes all the way back', (await count()) === k, await count());
}
async function styling() {
  console.log('\ncolour panel');
  await reopen('T.scene(0)', '{ tool: "box" }'); await js('T.events = []');
  await js(`T.st.setStyle({ stroke: '#e03131', fill: '#ffc9c9', width: 4 })`); await drag(500, 300, 600, 360); let e = await last();
  check('applies to what is drawn next', e.strokeColor === '#e03131' && e.backgroundColor === '#ffc9c9' && e.strokeWidth === 4);
  await js(`T.st.setStyle({ stroke: '#1971c2' })`); e = await last(); check('and to the selection', e.strokeColor === '#1971c2' && e.backgroundColor === '#ffc9c9'); await js('T.st.undo()'); check('as one undo step', (await last()).strokeColor === '#e03131');
  await js(`T.events = []`); await key('Escape'); await press(...(await at(68, 68))); await sleep(60); const st = await events('style'); check('on.style tells the selection’s own', st.at(-1)?.stroke === '#ff0000' && st.at(-1)?.width === 1, st.at(-1));
  await key('a', ['control']); await sleep(60); check('mixed values are null', (await events('style')).at(-1)?.stroke === null);
  await sleep(300); await js('T.events = []'); await sleep(400); check('nothing is told while nothing happens', !(await js('return T.events.length'))); await key('Right'); await sleep(300); const l = (await js('return T.events')).map((x) => x[0]); check('changed, then idle once it rests', l.includes('changed') && l.at(-1) === 'idle' && l.filter((x) => x === 'idle').length === 1, l.join());
}
async function saving() {
  console.log('\nsaving');
  const odd = `(() => { const s = T.scene(6); s.future = { a: 1 }; s.appState.lockedMultiSelections = { x: 1 }; s.elements[1].glow = 'neon'; s.elements.splice(3, 0, { type: 'hologram', id: 'h1', x: 5, y: 5, width: 9, height: 9, beam: [1, 2] }); s.elements.push({ type: 'hologram', id: 'h2', x: 1, y: 1 });
    s.elements.push(T.el({ type: 'iframe', id: 'web', x: 100, y: 100, width: 120, height: 90, customData: { generationData: { status: 'done', html: '<img src="https://example.com/a.png">' } } }), T.el({ type: 'embeddable', id: 'yt', x: 300, y: 100, width: 120, height: 90, link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })); window.odd = structuredClone(s); return s; })()`;
  await reopen(odd); await sleep(300);
  let f = await flush(); check('opened and left alone: not changed, and the scene is the file itself', !f.changed && !f.empty && (await js('return JSON.stringify(T.st.flush().scene) === JSON.stringify(odd)')), Object.keys(f.scene).join());
  check('web pages in a file are not loaded', !(await js(`return document.querySelectorAll('iframe').length`)) && !requests.length);
  await js(`T.st.setTool('box')`); await drag(500, 420, 560, 460); await key('Escape'); await press(...(await at(68, 68))); await key('Right'); f = await flush(); const el = f.scene.elements, id = (x) => el.find((e) => e.id === x);
  check('after edits: unknown shapes are where they were, unknown fields too', el.findIndex((e) => e.id === 'h1') === 3 && id('h2').x === 1 && id('h1').beam[1] === 2 && id('m1').glow === 'neon' && f.scene.future.a === 1 && f.scene.appState.lockedMultiSelections.x === 1 && id('web').type === 'iframe', el.map((e) => e.id.slice(0, 4)).join());
  check('the background is the file’s own', f.scene.appState.viewBackgroundColor === '#fffce8', f.scene.appState); check('changed', f.changed);
  await key('Z', ['control']); await key('Z', ['control']); await key('Z', ['control']); await key('Z', ['control']); check('undone completely, also a nudge with the arrow keys, counts as not changed', !(await flush()).changed);
  await key('a', ['control']); await key('Delete'); f = await flush(); check('deleted shapes are gone from the scene', f.scene.elements.every((e) => e.type === 'hologram') && !f.scene.elements.some((e) => e.isDeleted), f.scene.elements.length);
  await reopen('null'); f = await flush(); check('a new sheet: empty, not changed, no bounds', f.empty && !f.changed && f.bounds === null && f.scene.appState.viewBackgroundColor === '#ffffff' && (await js('return T.st.bounds()')) === null);
  await js(`T.st.setTool('box')`); await drag(500, 300, 600, 360, { keep: true }); f = await js('return T.st.flush({ keepTyping: true })'); mouse('mouseUp', 600, 360); await sleep(60); check('a save in the middle of a stroke takes it as it is, and the stroke goes on', f.scene.elements.length === 1 && (await count()) === 1 && (await last()).width >= f.scene.elements[0].width, [f.scene.elements[0]?.width, (await last()).width]);
  await reopen('T.scene(1000, false)'); note('1,000 shapes: flush() and bounds() in ms', await js(`await new Promise((r) => setTimeout(r, 400)); const a = performance.now(); T.st.flush({ keepTyping: true }); const b = performance.now(); for (let i = 0; i < 1000; i++) T.st.bounds(); return [+(b - a).toFixed(1), +((performance.now() - b) / 1000).toFixed(4)]`));
}
const PNG = `async (c = '#d7352a') => { const v = document.createElement('canvas'); v.width = 60; v.height = 40; const g = v.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 60, 40); return new Promise((r) => v.toBlob(r)); }`;
const PASTE = `(dt) => document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))`;
async function pasting() {
  console.log('\npaste and drop');
  const { clipboard } = require('electron'); // this screen's own clipboard, not the owner's
  // a clipboard that refuses (here: another window has the focus) makes Excalidraw copy through a text box of its own
  await reopen('T.scene(0)'); await press(...(await at(68, 68))); await js(`navigator.clipboard.writeText = navigator.clipboard.write = () => Promise.reject(new DOMException('no', 'NotAllowedError')); T.away = document.execCommand; document.execCommand = () => false`); await key('X', ['control']); await sleep(300);
  await js('T.events = []'); await key('r'); const keeps = [await windows(), await events('tool'), await js('return document.activeElement.className')]; check('a clipboard that refuses: no window, and the drawing keeps the keyboard', !keeps[0].length && keeps[1].join() === 'box', keeps); await js('delete navigator.clipboard.writeText; delete navigator.clipboard.write; document.execCommand = T.away');
  await reopen('T.scene(0)'); await press(600, 500); await seen(); const n = await count();
  win.focus(); win.webContents.focus(); await sleep(100); await clipboard.writeText('real clipboard'); await key('V', ['control']); await sleep(300); check('Ctrl+V from the real clipboard', (await last()).text === 'real clipboard', (await count()) - n);
  const e = await last(), r = await at(e.x + e.width / 2, e.y + e.height / 2); note('landed at', r);
  await key('C', ['control']); await sleep(300); check('copy puts shapes on the clipboard', (await clipboard.readText()).includes('excalidraw/clipboard')); const c0 = await count(); await key('V', ['control']); await sleep(300); check('and pastes them', (await count()) === c0 + 1);
  await key('X', ['control']); await sleep(300); const c1 = await count(); await key('V', ['control']); await sleep(300); check('cut, and pasted back', c1 === c0 && (await count()) === c0 + 1, [c0, c1, await count()]);
  await key('Escape'); await clipboard.writeText('keep me'); await key('C', ['control']); await key('X', ['control']); await sleep(300); check('copy and cut with nothing selected leave the clipboard alone', (await clipboard.readText()) === 'keep me', (await clipboard.readText()).slice(0, 50));
  mouse('mouseMove', 1400, 900, { button: undefined }); await sleep(50); await js(`const dt = new DataTransfer(); dt.setData('text/plain', 'from afar'); (${PASTE})(dt)`); await sleep(200); const a = await last(); check('pasted while the pointer is off the sheet: lands in its middle', a.text === 'from afar' && a.x > 100 && a.x < 420 && a.y > 100 && a.y < 260, [a.x, a.y]);
  await js(`const dt = new DataTransfer(); dt.items.add(new File([await (${PNG})()], 'a.png', { type: 'image/png' })); (${PASTE})(dt)`); await sleep(500); let f = await flush(), i = f.scene.elements.at(-1); check('a picture', i.type === 'image' && f.files[i.fileId]?.dataURL.startsWith('data:image/png') && !Object.keys(f.scene.files).length, [i.type, Math.round(i.width), Math.round(i.height), i.status]);
  const n1 = await count(); await js(`const dt = new DataTransfer(); dt.setData('text/html', '<p>look</p><img src="https://example.com/x.png">'); dt.setData('text/plain', 'look'); (${PASTE})(dt)`); await sleep(400); check('a web page with a picture: its words, and nothing is fetched', (await last()).text === 'look' && !requests.length, (await count()) - n1);
  await js(`const dt = new DataTransfer(); dt.setData('text/plain', 'a\\t1\\nb\\t2\\nc\\t3'); (${PASTE})(dt)`); await sleep(300); check('a table: words, no chart window', !(await windows()).length && /a\s+1/.test((await els()).slice(-3).map((x) => x.text).join(' ')), (await last()).text);
  await js(`const dt = new DataTransfer(); dt.setData('text/plain', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'); (${PASTE})(dt)`); await sleep(300); check('a video link: words', (await last()).type === 'text' && !(await js(`return document.querySelectorAll('iframe').length`)));
  const DROP = `(files, x, y) => { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); document.elementFromPoint(x, y).dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: x, clientY: y, bubbles: true, cancelable: true })); }`; await seen();
  const n2 = await count(); await js(`(${DROP})([new File([JSON.stringify(T.scene(0))], 'x.excalidraw')], 600, 400)`); await sleep(400); check('an Excalidraw file dropped on the sheet is added, not swapped in', (await count()) === n2 + 5, (await count()) - n2);
  await js(`(${DROP})([new File([await (${PNG})('#1f9d57')], 'b.png', { type: 'image/png' })], 600, 400)`); await sleep(500); check('a picture dropped on it too', (await last()).type === 'image' && (await count()) === n2 + 6); check('the board heard none of it', !(await seen()).some((x) => x === 'drop' || x === 'paste'));
  await js(`(${DROP})([new File(['x'], 'b.txt')], 1300, 700)`); check('a drop beside the sheet is the board’s', (await seen()).includes('drop') && (await count()) === n2 + 6);
}
async function pictures() {
  console.log('\npictures of a drawing');
  const S = `(() => { const s = T.scene(0); s.elements.push(T.el({ type: 'text', id: 't', x: 120, y: 120, width: 150, height: 45, text: 'the sun! ąž', fontSize: 36 }), T.el({ type: 'rectangle', id: 'out', x: 460, y: 300, width: 200, height: 150, strokeColor: '#1971c2', backgroundColor: '#a5d8ff', fillStyle: 'hachure' }), T.el({ type: 'text', id: 'code', x: 60, y: 220, width: 100, height: 25, text: 'code()', fontFamily: 3 }), T.el({ type: 'image', id: 'pic', x: 300, y: 60, width: 90, height: 60, fileId: 'f1', status: 'saved', scale: [1, 1], crop: null })); return s; })()`;
  await js(`window.pic = { f1: { id: 'f1', mimeType: 'image/png', created: 1, dataURL: await new Promise(async (r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(await (${PNG})()); }) } }; window.big = ${S};
    window.compare = (a, b) => { const n = a.width * a.height, A = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, B = b.getContext('2d').getImageData(0, 0, a.width, a.height).data; let ink = 0, apart = 0; for (let i = 3; i < n * 4; i += 4) { if (A[i] > 128 || B[i] > 128) ink++; if (Math.abs(A[i] - B[i]) > 128) apart++; } return +(apart / ink).toFixed(4); };
    window.paint = async (src, w, h) => { const i = new Image(); i.src = src; await i.decode(); await new Promise((r) => setTimeout(r, 150)); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c; };
    window.shift = (a, b) => { let best = [1, 0, 0]; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; c.getContext('2d').drawImage(b, dx, dy); const d = compare(a, c); if (d < best[0]) best = [d, dx, dy]; } return best; };`);
  await reopen('big', '{ files: pic }');
  const r = await js(`const R = [0, 0, 520, 372], c = await T.st.still(R, 2080), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, p = (x, y) => [...d.slice((y * c.width + x) * 4, (y * c.width + x) * 4 + 4)]; const t = performance.now(), v = await T.st.svg(R), ms = Math.round(performance.now() - t); window.stillC = c; window.svgT = v; const s = await paint('data:image/svg+xml;utf8,' + encodeURIComponent(v), c.width, c.height);
    const c2 = await T.studio.render({ scene: big, files: pic, rect: R, px: 2080 }), v2 = await T.studio.renderSvg({ scene: big, files: pic, rect: R }), same = (a, b) => compare(a, b);
    return { size: [c.width, c.height], corner: p(2, 2), mark: p(4 * 68, 4 * 68), edge: p(4 * 60 - 8, 4 * 68), out: p(2078, 1400), ms, kb: Math.round(v.length / 1024), fonts: [...v.matchAll(/font-family: ([^;]+); src: url\\((data:[^;,]+)[^)]{0,0}/g)].map((m) => m[1] + ' ' + m[2]), font: (v.match(/@font-face[^}]+/g) || []).map((x) => x.length), web: /https?:\\/\\/(?!www\\.w3\\.org)/.test(v), scene: v.includes('payload'), apart: same(c, s), shift: shift(c, s), again: same(c, c2), svgSame: v === v2, head: v.slice(0, 160) }`);
  check('still: exactly the rectangle, sharp, transparent', r.size.join() === '2080,1488' && r.corner[3] === 0 && r.edge[3] === 0 && r.mark[0] === 255 && r.mark[3] === 255, r);
  check('SVG: hand font inside, no web address, no scene', r.fonts.some((f) => f.startsWith('Excalifont data:')) && !r.web && !r.scene, [r.fonts, r.font, r.kb + ' kB', r.ms + ' ms']);
  check('SVG and still line up and look the same', r.shift[1] === 0 && r.shift[2] === 0 && r.apart < .01, { apart: r.apart, best: r.shift }); check('render() and renderSvg() give the same without opening', r.again === 0 && r.svgSame, [r.again, r.svgSame]);
  fs.writeFileSync(path.join(OUT, 'drawing.svg'), await js('return svgT')); fs.writeFileSync(path.join(OUT, 'still.png'), Buffer.from((await js(`return stillC.toDataURL('image/png')`)).split(',')[1], 'base64'));
  await js(`T.close(); const i = new Image(); i.id = 'fromdisk'; i.src = ${JSON.stringify('file://' + path.join(OUT, 'drawing.svg'))}; i.style.cssText = 'position:fixed;left:40px;top:40px;width:780px;background:#fff;z-index:99'; await i.decode(); document.body.append(i); const c = stillC.cloneNode(); c.getContext('2d').drawImage(stillC, 0, 0); c.style.cssText = 'position:fixed;left:840px;top:40px;width:780px;background:#fff;z-index:99'; c.id = 'fromstill'; document.body.append(c)`); await sleep(300); await shot('svg-left-still-right'); check('the SVG loads from a file as a plain picture', (await js(`return document.querySelector('#fromdisk').naturalWidth`)) === 520); await js(`document.querySelector('#fromdisk').remove(); document.querySelector('#fromstill').remove()`);
  const big = await js(`const s = T.scene(1000, false); const t = performance.now(); await T.studio.render({ scene: s, files: {}, rect: [0, 0, 520, 372], px: 2080 }); const u = performance.now(); const v = await T.studio.renderSvg({ scene: s, files: {}, rect: [0, 0, 520, 372] }); return [Math.round(u - t), Math.round(performance.now() - u), Math.round(v.length / 1024)]`); note('1,000 shapes: still ms, SVG ms, SVG kB', big);
  check('a rectangle away from the origin', await js(`const c = await T.studio.render({ scene: big, files: pic, rect: [240, 180, 100, 50], px: 200 }), d = c.getContext('2d').getImageData(0, 0, 200, 100).data, a = (x, y) => d[(y * 200 + x) * 4 + 3]; return c.width === 200 && c.height === 100 && a(36, 36) === 255 && a(80, 80) === 0`));
}
async function files() {
  console.log('\nfiles in and out');
  await js(`window.pic ||= { f1: { id: 'f1', mimeType: 'image/png', created: 1, dataURL: await new Promise(async (r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(await (${PNG})()); }) } }; window.paint ||= async (src, w, h) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); return c; }`);
  await js(`window.F = T.scene(0); F.elements.push({ type: 'hologram', id: 'h' }, T.el({ type: 'frame', id: 'fr', x: 40, y: 40, width: 200, height: 160, name: 'Plan A' }), T.el({ type: 'image', id: 'pic', x: 300, y: 60, width: 90, height: 60, fileId: 'f1', status: 'saved', scale: [1, 1], crop: null })); F.elements[0].frameId = 'fr'; F.elements[0].boundElements = [{ type: 'text', id: 'lab' }]; F.elements.push(T.el({ type: 'text', id: 'lab', x: 62, y: 62, width: 10, height: 12, text: 'k', containerId: 'm0', fontSize: 10 })); window.named = (b, n) => new File([b], n, { type: b.type }); window.brief = (l) => l.map((p) => [p.name, p.scene.elements.length, Object.keys(p.files).join(), p.bounds.join()])`);
  const x = await js(`const j = await T.studio.exportAs('excalidraw', { scene: F, files: pic }); window.J = j; return [j.type, brief(await T.studio.importFile(named(j, 'my plan.excalidraw'))), JSON.parse(await j.text()).files.f1.dataURL.slice(0, 15), JSON.parse(await j.text()).elements.some((e) => e.type === 'hologram')]`);
  check('.excalidraw out: complete, with its pictures and unknown shapes', x[0] === 'application/vnd.excalidraw+json' && x[2] === 'data:image/png;' && x[3]); check('in: one entry per frame, then the whole', x[1].length === 2 && x[1][0].join('|') === 'Plan A|2||40,40,240,200' && x[1][1][0] === 'Whole drawing' && x[1][1][1] === 9 && x[1][1][2] === 'f1', x[1]);
  for (const k of ['png', 'svg']) {
    const y = await js(`const b = await T.studio.exportAs('${k}', { scene: F, files: pic, background: true }), l = await T.studio.importFile(named(b, 'my plan.excalidraw.${k}')), i = await createImageBitmap(await paint(URL.createObjectURL(b), 300, 200)), u = await T.studio.exportAs('${k}', { scene: F, files: pic }), pt = async (bl) => [...(await paint(URL.createObjectURL(bl), 300, 200)).getContext('2d').getImageData(2, 2, 1, 1).data]; return [b.type, Math.round(b.size / 1024), brief(l), l.at(-1).scene.appState.viewBackgroundColor, await pt(b), await pt(u), l.at(-1).scene.elements.some((e) => e.type === 'hologram')]`);
    check(`.excalidraw.${k}: out, and in again with everything`, y[2].length === 2 && y[2][1][1] === 9 && y[2][1][2] === 'f1' && y[6] && y[3] === '#fffce8' && y[4].join() === '255,252,232,255' && y[5][3] === 0, y);
  }
  const own = await js(`const L = await T.excalidraw(), out = []; for (const k of ['excalidraw', 'png', 'svg']) { const d = await L.loadFromBlob(await T.studio.exportAs(k, { scene: F, files: pic }), null, null); out.push([d.elements.length, Object.keys(d.files).join(), d.appState.viewBackgroundColor]); } return out`); check('Excalidraw itself reads all three (without the unknown shape)', own.every((o) => o.join() === '8,f1,#fffce8'), own);
  const c = await js(`return brief(await T.studio.importFile(new Blob([JSON.stringify({ type: 'excalidraw/clipboard', elements: T.scene(0).elements, files: {} })])))`); check('clipboard text', c.length === 1 && c[0][0] === 'Drawing' && c[0][1] === 5, c);
  const no = await js(`const out = []; for (const b of [await (${PNG})(), new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>']), new Blob(['{"type":"excalidrawlib"}']), new Blob(['hello']), new Blob(['null'])]) out.push(await T.studio.importFile(b).then(() => 'read it', (e) => e.message)); return out`); check('anything else is refused with a reason', no.every((m) => m !== 'read it'), no);
  const m = await js(`const n = document.querySelectorAll('body *').length, out = []; for (const t of ['\`\`\`mermaid\\nflowchart LR\\n  A[Cabin] -->|path| B{Lake?}\\n  B --> C((Boat))\\n\`\`\`', 'sequenceDiagram\\n  Ann->>Bob: Hello', 'pie title Wood\\n "pine" : 40\\n "oak" : 60']) { const t0 = performance.now(), [p] = await T.studio.fromMermaid(t); out.push([p.name, [...new Set(p.scene.elements.map((e) => e.type))].join('+'), p.scene.elements.length, Object.keys(p.files).length, p.bounds.map(Math.round).join(), Math.round(performance.now() - t0) + ' ms', p.scene.elements.find((e) => e.text)?.fontFamily]); window.lastM ||= p; } return [out, document.querySelectorAll('body *').length - n]`); check('Mermaid: flow chart, sequence, and a kind that comes as a picture', m[0][0][1].includes('arrow') && m[0][0][6] === 5 && m[0][1][2] > 3 && m[0][2][1] === 'image' && m[1] === 0, m);
  await js(`T.it = { x: 330, y: 220, w: 620, rect: [-20, -20, 620, 300] }`); await reopen('lastM.scene'); await sleep(300); await shot('mermaid'); await js(`T.close(); T.it = { x: 330, y: 220, w: 520, rect: [0, 0, 520, 372] }`);
  const words = await js(`const [p] = await T.studio.fromMermaid('flowchart LR\\n A[Start] --> B{Good?}\\n B -->|yes| C((Boathouse))\\n B -->|no| D{Reconsider everything}\\n D --> E{Ok}\\n C --> F[Internationalisation]'); window.lastW = p; return p.scene.elements.filter((e) => e.containerId && p.scene.elements.find((c) => c.id === e.containerId).type !== 'arrow').map((e) => [e.text, e.originalText, e.fontSize])`);
  check('no word in a Mermaid shape is cut in two', words.length === 6 && words.every(([t, o]) => t.split(/\s+/).join(' ') === o.split(/\s+/).join(' ')), words);
  const box = await js('return lastW.bounds'); await js(`T.it = { x: 120, y: 200, w: ${'${0}'}, rect: [-20, -20, 0, 0] }`.replace('${0}', Math.round(box[2] - box[0] + 40)).replace('0, 0]', `${Math.round(box[2] - box[0] + 40)}, ${Math.round(box[3] - box[1] + 40)}]`)); await reopen('lastW.scene'); await sleep(300); await shot('mermaid-words'); await js(`T.close(); T.it = { x: 330, y: 220, w: 520, rect: [0, 0, 520, 372] }`);
  check('a broken Mermaid text is refused', await js(`return T.studio.fromMermaid('flowchart LR\\n A--').then(() => false, () => true)`));
}
async function sums() {
  console.log('\nthe view');
  await reopen('T.scene(0)'); const off = await alignment([260, 520, 1040].flatMap((w) => [[w, 0, 0, 1], [w, -133.4, 57.3, 1.37], [w, 211.7, 90.2, .62], [w, -900.5, -610.25, 3.1], [w, 400, 260, .31]])); check('drawing and board line up within 1 px at scale ' + (await js('return devicePixelRatio')), off <= 1, off + ' px at worst, 15 views');
  await reopen('T.scene(300)'); // stretched, then caught by a press before it rests
  const r = await js(`T.setView({ s: 1.4, x: -120, y: -60 }); const a = document.querySelector('.cork-studio > div').style.transform; await new Promise((r) => setTimeout(r, 250)); return [a, document.querySelector('.cork-studio > div').style.transform]`); check('a heavy drawing is stretched while zooming and sharp at rest', r[0].includes('scale') && r[1] === '', r);
  await reopen('T.scene(1000)'); const pan = await js(`let slid = 0, off = 0; const m = document.querySelector('.cork-studio > div'); for (let i = 1; i <= 60; i++) { T.setView({ x: -i * 5, y: -i }); if (m.style.transform) slid++; await new Promise(requestAnimationFrame); } const left = m.style.transform; await new Promise((r) => setTimeout(r, 250)); return [slid, left, m.style.transform]`);
  check('a slow drawing slides along with the board, and is redrawn at rest', pan[2] === '', pan); const same = await js(`const px = () => { const c = document.querySelector('.cork-studio canvas.static'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }, a = px(); T.setView({ x: 900, y: 400, s: 1.3 }); await new Promise((r) => setTimeout(r, 250)); const far = px(); T.setView({ x: -300, y: -60, s: 1 }); await new Promise((r) => setTimeout(r, 250)); const b = px(); let d = 0, e = 0; for (let i = 0; i < a.length; i++) { d += a[i] !== b[i]; e += a[i] !== far[i]; } return [d, e]`); check('exactly the picture that view gives when gone to directly', same[0] === 0 && same[1] > 1000, same);
  await js(`T.setView({ x: -300, y: -60 }); T.setView({ x: -310, y: -60 })`); const g0 = await at(100, 100); await js(`T.st.setTool('box')`); await drag(...g0, g0[0] + 50, g0[1] + 40); check('and a press while it slides lands right', Math.abs((await last()).x - 100) < 1.2, (await last()).x);
  await reopen('T.scene(300)'); await js('T.setView({ s: 1.4, x: -120, y: -60 })');
  await js(`T.st.setTool('box'); T.setView({ s: 1.8, x: -200, y: -100 })`); const p = await at(100, 100), q = await at(200, 150); mouse('mouseMove', ...p, { button: undefined }); mouse('mouseDown', ...p); await sleep(20); mouse('mouseMove', ...q, { modifiers: ['leftButtonDown'] }); await sleep(20); mouse('mouseUp', ...q); await sleep(80); const e = await last(); check('a press in the middle of that lands in the right place', Math.abs(e.x - 100) < 1 && Math.abs(e.width - 100) < 1.2, [e.x, e.y, e.width, e.height]);
  await reopen('T.scene(0)'); win.setContentSize(1300, 800); await sleep(300); const g = await js('return [innerWidth, document.querySelector(".cork-studio canvas").getBoundingClientRect().width]'); check('it follows the size of the window', Math.abs(g[0] - g[1]) < 1.5, g); const o2 = await alignment([[520, 30, 20, 1.2]]); check('and still lines up', o2 <= 1, o2); win.setContentSize(1648, 1030); await sleep(300);
}
async function policy() {
  console.log('\na page that forbids eval');
  await win.loadFile(path.join(__dirname, 'dist/strict.html')); for (let i = 0; i < 100 && !(await js('return window.ready === true').catch(() => false)); i++) await sleep(50);
  check('eval is really off', await js(`try { new Function('return 1')(); return false; } catch { return true; }`)); await js('T.blocked = []');
  const r = await js(`await T.open(T.scene(5), { tool: 'text' }); const s = T.scene(0); s.elements.push(T.el({ type: 'text', id: 't', x: 9, y: 9, width: 50, height: 25, text: 'sun' })); const v = await T.studio.renderSvg({ scene: s, files: {}, rect: [0, 0, 99, 99] }), m = await T.studio.fromMermaid('flowchart LR\\n A --> B'); await T.st.still([0, 0, 520, 372], 800); return [(v.match(/@font-face[^}]+/g) || []).map((x) => x.length), m[0].scene.elements.length, T.blocked]`);
  check('opening, SVG with a cut-down font, Mermaid and stills all work', r[0][0] > 500 && r[0][0] < 5000 && r[1] >= 3 && !r[2].length, r);
}
async function rounds() {
  console.log('\nopening and closing 20 times');
  const d = win.webContents.debugger; d.attach('1.3'); await d.sendCommand('Performance.enable'); await js('T.close()');
  const mem = async () => { for (let i = 0; i < 3; i++) { await d.sendCommand('HeapProfiler.collectGarbage'); await sleep(250); } const m = Object.fromEntries((await d.sendCommand('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); let pss = 0; for (const p of app.getAppMetrics()) if (p.type === 'Tab' || p.type === 'GPU') try { pss += // the main process only holds this hidden window's own pictures
      +fs.readFileSync(`/proc/${p.pid}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m)[1] / 1024; } catch { /* gone */ } return { listeners: m.JSEventListeners, nodes: m.Nodes, heapMB: +(m.JSHeapUsedSize / 1e6).toFixed(1), pssMB: Math.round(pss) }; };
  const round = (i) => js(`await T.open(T.scene(200), { tool: 'text' }); T.st.setTool('text'); T.st.setView(T.view()); await T.st.still([0, 0, 520, 372], 1040); await T.st.svg([0, 0, 520, 372]); ${i % 2 ? 'T.st.flush();' : ''} T.close(); return document.querySelectorAll('body > *').length`);
  for (let i = 0; i < 20; i++) await round(i); // the first ones fill caches
  const a = await mem(), all = [a]; let b; for (let n = 0; n < 3; n++) { for (let i = 0; i < 20; i++) await round(i); all.push(b = await mem()); }
  note('after 20, 40, 60 and 80 rounds', all); note('left in the page', await js('return [...document.body.children].map((e) => e.tagName + "#" + e.id + "." + e.className).join(" ")'));
  check('no listeners or nodes stay behind', b.listeners <= a.listeners && b.nodes <= a.nodes + 20, { listeners: b.listeners - a.listeners, nodes: b.nodes - a.nodes });
  const p = all.map((m) => m.pssMB); check('memory does not grow', b.heapMB - a.heapMB < 6 && !(p[1] > p[0] + 10 && p[2] > p[1] + 10 && p[3] > p[2] + 10) && p[3] - Math.min(...p) < 60, { heap: +(b.heapMB - a.heapMB).toFixed(1), pss: p });
  const cut = async () => { await js(`await T.open(T.scene(0), { tool: 'text' })`); await press(500, 400); await type('ab'); await js('T.close()'); await js(`await T.open(T.scene(0), { tool: 'box' })`); await drag(500, 300, 560, 340, { keep: true }); await js('T.close()'); mouse('mouseUp', 560, 340); await sleep(100); };
  await cut(); const c = await mem(); for (let i = 0; i < 5; i++) await cut(); const e = await mem(); await js(`await T.open(T.scene(0)); T.close()`); const g = await mem(); // Excalidraw holds on to the last one until the next is opened
  check('closed in the middle of a word or a stroke: never more than one is held, and the next opening lets go of it', e.listeners <= c.listeners && g.listeners <= b.listeners, { once: c.listeners - b.listeners, sixTimes: e.listeners - b.listeners, afterNext: g.listeners - b.listeners });
}

/* ---------- outside the app: build, pack, run ---------- */
async function outside() {
  const { execFileSync, spawnSync } = require('child_process'), root = path.join(__dirname, '..'), asar = require('@electron/asar');
  const out = process.env.STUDIO_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'studio-check-')), part = process.argv[2] || 'full', visible = process.argv.includes('--visible');
  fs.mkdirSync(out, { recursive: true }); const pack = fs.mkdtempSync(path.join(out, 'pack-'));
  execFileSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--config', path.join(__dirname, 'studio-check.vite.mjs'), '--outDir', path.join(pack, 'app/dist'), '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
  const page = path.join(pack, 'app/dist/studio-check.html'), rule = "default-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'";
  fs.writeFileSync(path.join(pack, 'app/dist/strict.html'), fs.readFileSync(page, 'utf8').replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="${rule}">`));
  fs.copyFileSync(__filename, path.join(pack, 'app/main.cjs')); fs.writeFileSync(path.join(pack, 'app/package.json'), JSON.stringify({ name: 'studio-check', version: '1.0.0', main: 'main.cjs' }));
  await asar.createPackage(path.join(pack, 'app'), path.join(pack, 'app.asar')); fs.rmSync(path.join(pack, 'app'), { recursive: true });
  let failed = 0;
  for (const SOFT of part === 'first' ? ['', '1'] : [process.env.SOFT || '']) {
    if (process.argv.includes('--gpu') && SOFT) continue;
    const home = fs.mkdtempSync(path.join(pack, 'home-')), env = { ...process.env, HOME: home, PART: part, SOFT, VISIBLE: visible ? '1' : '', STUDIO_OUT: out, SCALE: process.env.SCALE || (part === 'full' ? '1.75' : '1') };
    const bin = require('electron'), args = [path.join(pack, 'app.asar'), '--no-sandbox', ...(visible ? [] : ['--ozone-platform=x11'])]; // on Wayland a hidden window ignores SCALE
    console.log(`\n${part}, ${visible ? 'visible' : 'hidden'}, ${SOFT ? 'without' : 'with'} graphics acceleration`);
    const r = part === 'full' && !process.env.NOXVFB ? spawnSync('xvfb-run', ['-a', '-s', '-screen 0 2880x1800x24', bin, ...args], { env, stdio: 'inherit' }) : spawnSync(bin, args, { env, stdio: 'inherit' });
    failed += r.status ? 1 : 0;
  }
  fs.rmSync(pack, { recursive: true, force: true }); console.log(`\nscreenshots in ${out}`); process.exit(failed ? 1 : 0);
}
