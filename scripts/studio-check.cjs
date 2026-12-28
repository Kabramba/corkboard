// Checks src/studio.js in a small packaged app (an asar), in a throwaway home folder, with real mouse and keyboard input.
//   node scripts/studio-check.cjs first            the go or no-go check, hidden
//   node scripts/studio-check.cjs first --visible  the same on the screen, twice: with and without graphics acceleration
//   node scripts/studio-check.cjs full             everything else, hidden, on its own screen (needs xvfb-run) so the clipboard is not touched
// Screenshots go to STUDIO_OUT, or a temporary folder.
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
  win = new BrowserWindow({ width: 1648, height: 1030, useContentSize: true, show: false, backgroundColor: '#b98a5a', title: 'Corkboard drawing check', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false, spellcheck: false, offscreen: !VISIBLE, ...o } });
  win.webContents.on('console-message', (e) => { if (e.level === 'error' || e.level === 'warning') console.log(`       [${e.level}] ${e.message.slice(0, 300)}`); });
  win.webContents.on('render-process-gone', (e, d) => { console.log('GONE', d); app.exit(1); });
  win.webContents.setWindowOpenHandler(({ url }) => { requests.push('window.open ' + url); return { action: 'deny' }; });
  await win.loadFile(path.join(__dirname, 'dist/studio-check.html'));
  if (VISIBLE) win.showInactive(); else win.webContents.setFrameRate(60);
  for (let i = 0; i < 100 && !(await js('return window.ready === true').catch(() => false)); i++) await sleep(50);
  await sleep(VISIBLE ? 700 : 300);
}

/* ---------- the first check ---------- */
// How far the red squares in the drawing are from the green ones that lie on the board, from a picture of the window.
async function alignment(cams) {
  let worst = 0;
  for (const [w, x, y, s] of cams) {
    await js(`T.it.w = ${w}; const k = T.k(); T.setView({ x: ${x}, y: ${y}, s: ${s} }); document.querySelectorAll('.mk').forEach((d) => d.remove());
      for (const m of T.marks) { const d = document.createElement('div'); d.className = 'mk'; d.style.cssText = 'left:' + (T.it.x + (m[0] + 24) * k) + 'px;top:' + (T.it.y + m[1] * k) + 'px;width:' + 16 * k + 'px;height:' + 16 * k + 'px'; document.querySelector('#items').append(d); }`);
    await sleep(260);
    const pts = await js('return T.marks.map((m) => [T.screen(m[0] + 8, m[1] + 8), T.screen(m[0] + 32, m[1] + 8)])'), img = await win.webContents.capturePage(), { width, height } = img.getSize(), buf = img.toBitmap(), r = Math.sqrt(buf.length / 4 / width / height), W = width * r, f = W / win.getContentSize()[0];
    const centre = ([cx, cy], g, half) => { // middle of the patch of one colour around a point
      let sx = 0, sy = 0, n = 0; const R = Math.ceil(half * f);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const px = Math.round(cx * f) + i, py = Math.round(cy * f) + j; if (px < 0 || py < 0 || px >= W || py >= height * r) return null; const o = (py * W + px) * 4, B = buf[o], G = buf[o + 1], R_ = buf[o + 2]; if (g ? G > 200 && R_ < 90 && B < 90 : R_ > 200 && G < 90 && B < 90) { sx += px; sy += py; n++; } }
      return n > 8 ? [sx / n / f, sy / n / f] : null;
    };
    const z = s * w / 520;
    for (const [a, b] of pts) { const p = centre(a, false, 11 * z), q = centre(b, true, 11 * z); if (p && q) worst = Math.max(worst, Math.abs(q[0] - p[0] - 24 * z), Math.abs(q[1] - p[1])); }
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
async function full() {}

/* ---------- outside the app: build, pack, run ---------- */
async function outside() {
  const { execFileSync, spawnSync } = require('child_process'), root = path.join(__dirname, '..'), asar = require('@electron/asar');
  const out = process.env.STUDIO_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'studio-check-')), part = process.argv[2] || 'full', visible = process.argv.includes('--visible');
  fs.mkdirSync(out, { recursive: true }); const pack = fs.mkdtempSync(path.join(out, 'pack-'));
  execFileSync(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--config', path.join(__dirname, 'studio-check.vite.mjs'), '--outDir', path.join(pack, 'app/dist'), '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
  fs.copyFileSync(__filename, path.join(pack, 'app/main.cjs')); fs.writeFileSync(path.join(pack, 'app/package.json'), JSON.stringify({ name: 'studio-check', version: '1.0.0', main: 'main.cjs' }));
  await asar.createPackage(path.join(pack, 'app'), path.join(pack, 'app.asar')); fs.rmSync(path.join(pack, 'app'), { recursive: true });
  let failed = 0;
  for (const SOFT of part === 'first' ? ['', '1'] : [process.env.SOFT || '']) {
    if (process.argv.includes('--gpu') && SOFT) continue;
    const home = fs.mkdtempSync(path.join(pack, 'home-')), env = { ...process.env, HOME: home, PART: part, SOFT, VISIBLE: visible ? '1' : '', STUDIO_OUT: out };
    const bin = require('electron'), args = [path.join(pack, 'app.asar'), '--no-sandbox'];
    console.log(`\n${part}, ${visible ? 'visible' : 'hidden'}, ${SOFT ? 'without' : 'with'} graphics acceleration`);
    const r = part === 'full' ? spawnSync('xvfb-run', ['-a', '-s', '-screen 0 2880x1800x24', bin, ...args, '--ozone-platform=x11', '--force-device-scale-factor=1.75'], { env, stdio: 'inherit' }) : spawnSync(bin, args, { env, stdio: 'inherit' });
    failed += r.status ? 1 : 0;
  }
  fs.rmSync(pack, { recursive: true, force: true }); console.log(`\nscreenshots in ${out}`); process.exit(failed ? 1 : 0);
}
