// End-to-end check: runs the real app (window kept off-screen) against a throwaway home folder.
//   electron scripts/e2e.cjs --no-sandbox
const fs = require('fs');
const os = require('os');
const path = require('path');

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-e2e-'));
process.env.HOME = HOME;
process.env.USERPROFILE = HOME; // Windows' home folder
process.env.CORK_USERDATA = path.join(HOME, 'userdata');
process.env.CORK_TEST = '1';
delete process.env.CORK_VAULT;

const { app, BrowserWindow } = require('electron');
require('../electron/main.js');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra ? '  ' + extra : ''}`); };
const board = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'board.json'), 'utf8'));
const win = () => BrowserWindow.getAllWindows()[0];
const js = (code) => win().webContents.executeJavaScript(`(async () => { ${code} })()`, true);
function mem() { // proportional memory (shared pages counted once), per process type
  const out = {}; let total = 0;
  for (const p of app.getAppMetrics()) {
    let kb = 0;
    try { kb = +fs.readFileSync(`/proc/${p.pid}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m)[1]; } catch { kb = p.memory.workingSetSize; }
    out[p.type] = (out[p.type] || 0) + Math.round(kb / 1024); total += kb / 1024;
  }
  return `${Math.round(total)} MB  (${Object.entries(out).map(([k, v]) => `${k} ${v}`).join(', ')})`;
}
async function ready() { // wait for the page to (re)load and finish booting
  for (let i = 0; i < 150; i++) {
    await sleep(100);
    if (win() && !win().webContents.isLoading() && (await win().webContents.executeJavaScript('window.__ready === true').catch(() => false))) return;
  }
  throw new Error('the app did not finish loading');
}
async function reloaded(action) { // run something that makes the app reload, then wait for it
  await js('window.__ready = false;');
  await action();
  await ready();
}
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]/Contents 4 0 R/Resources<<>>>>endobj
4 0 obj<</Length 44>>stream
0.8 0.2 0.2 rg 40 40 220 320 re f
endstream endobj
trailer<</Root 1 0 R>>
`;

app.whenReady().then(async () => {
  try {
    const first = path.join(HOME, 'Corkboards', 'My Corkboard');
    await ready();

    console.log('first run');
    check('default board folder is created in ~/Corkboards', fs.existsSync(first));
    check('welcome pieces are on the board', (await js('return document.querySelectorAll(".item").length')) === 5);
    check('board name shows in the switcher', (await js('return document.querySelector("#chip").textContent')) === 'My Corkboard');
    await sleep(700);
    check('auto-save wrote board.json', board(first).S.items.length === 5);
    check('stickies start without a pin', (await js('return document.querySelectorAll(".item.sticky .pin, .item.mini .pin").length')) === 0);

    console.log('   memory, fresh board: ' + mem());
    console.log('content');
    await js(`const d = new DataTransfer(); d.setData('text/plain', 'Euler: $e^{i\\\\pi}+1=0$');
      window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true }));`);
    check('pasted text becomes a sticky with a rendered equation', await js('return !!document.querySelector(".item.sticky .katex")'));
    await js(`const c = document.createElement('canvas'); c.width = 640; c.height = 480;
      const g = c.getContext('2d'); g.fillStyle = '#3a7'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#fc3'; g.fillRect(200, 150, 240, 180);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      const d = new DataTransfer(); d.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
      window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true }));`);
    await sleep(900);
    check('pasted image becomes a photo', (await js('return document.querySelectorAll(".item.photo").length')) === 1);
    const jpgs = fs.readdirSync(path.join(first, 'assets'));
    check('photo is stored as a .jpg in the board folder', jpgs.length === 1 && jpgs[0].endsWith('.jpg'));
    await js(`const d = new DataTransfer(); d.items.add(new File([${JSON.stringify(PDF)}], 'doc.pdf', { type: 'application/pdf' }));
      const e = new DragEvent('drop', { dataTransfer: d, bubbles: true, clientX: 400, clientY: 300 }); window.dispatchEvent(e);`);
    let pages = 0;
    for (let i = 0; i < 60 && !pages; i++) { await sleep(150); pages = await js('return document.querySelectorAll("#modal .pg canvas").length'); }
    check('PDF opens in the page picker', pages === 1);
    await js('document.querySelector("#modal .pg").click(); document.querySelector("#modal .go").click();');
    await sleep(1200);
    check('torn-out PDF page lands on the board', (await js('return document.querySelectorAll(".item.pdf").length')) === 1);
    await sleep(600);
    const zoomPct = () => js('return parseInt(document.querySelector("#zoom").textContent)');
    const wheel = (dy, n = 1) => js(`for (let i = 0; i < ${n}; i++) document.querySelector("#viewport").dispatchEvent(new WheelEvent("wheel", { deltaY: ${dy}, ctrlKey: true, clientX: 400, clientY: 300, bubbles: true, cancelable: true }));`);
    await js('window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16)'); // a hidden window gets no frames of its own
    const z0 = await zoomPct();
    await wheel(-120);
    const mid = await js('return new Promise((r) => requestAnimationFrame(() => r(parseInt(document.querySelector("#zoom").textContent))))');
    await sleep(500);
    const z1 = await zoomPct();
    check('one mouse-wheel notch zooms a little, not across the whole range', z1 > z0 * 1.1 && z1 < z0 * 1.25, `${z0}% -> ${z1}%`);
    check('and glides there instead of jumping', mid < z1, `${mid}% on the way to ${z1}%`);
    await wheel(120); await sleep(500);
    check('one notch back returns to the same zoom', Math.abs((await zoomPct()) - z0) <= 1);
    await wheel(-120, 40); await sleep(900);
    check('zoom still stops at its limits', (await zoomPct()) === 400);
    await wheel(120, 12); await sleep(900);
    check('everything is saved (8 pieces, 2 images)', board(first).S.items.length === 8 && fs.readdirSync(path.join(first, 'assets')).length === 2);

    console.log('boards');
    await reloaded(() => js('window.desk.call("new", "Second / Board");'));
    const second = path.join(HOME, 'Corkboards', 'Second  Board');
    check('new board gets its own folder (unsafe characters stripped)', fs.existsSync(second), fs.readdirSync(path.join(HOME, 'Corkboards')).join(', '));
    check('new board starts with the welcome pieces', (await js('return document.querySelectorAll(".item").length')) === 5);
    await sleep(700);
    check('switching never writes one board into another', board(first).S.items.length === 8 && board(second).S.items.length === 5);
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(first)});`));
    check('switching back restores the first board', (await js('return document.querySelectorAll(".item").length')) === 8);
    await sleep(500);
    check('its images load from the board folder', await js('return [...document.querySelectorAll(".item img")].every((i) => i.complete && i.naturalWidth > 0 && i.src.startsWith("file:"))'));
    let st = await js(`return window.desk.call("rename", ${JSON.stringify(second)}, "Ideas");`);
    const ideas = path.join(HOME, 'Corkboards', 'Ideas');
    check('renaming a board renames its folder', fs.existsSync(ideas) && !fs.existsSync(second) && st.boards.some((b) => b.name === 'Ideas'));
    st = await js(`return window.desk.call("rename", ${JSON.stringify(ideas)}, "My Corkboard");`);
    check('renaming onto an existing folder is refused', !!st.error && fs.existsSync(ideas));
    st = await js(`return window.desk.call("forget", ${JSON.stringify(ideas)});`);
    check('removing a board from the list leaves its files alone', st.boards.length === 1 && fs.existsSync(path.join(ideas, 'board.json')));

    console.log('nothing is lost');
    const edit = (text) => js(`const it = document.querySelector('.item.sticky'); it.querySelector('.content').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      const ta = document.querySelector('.item textarea'); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event('input'));`);
    await reloaded(() => js(`window.desk.call("new", "Third");`));
    const third = path.join(HOME, 'Corkboards', 'Third');
    await sleep(500);
    await edit('typed a moment before leaving');
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(first)});`)); // no flush, still typing, as from the tray
    check('text still being typed is saved when the board is switched', JSON.stringify(board(third)).includes('typed a moment before leaving'));
    const strange = { id: 'zz1', type: 'hologram', format: 9, x: 40, y: 40, w: 260, rot: 0, z: 50, f: [], text: 'x', beam: { list: [1, { a: null }] } };
    const S3 = board(third); S3.S.items.push(strange); S3.S.looks = [{ id: 'l1', x: 0, y: 0, w: 800, name: 'A' }];
    S3.S.yarns.push({ id: 'y"><img src=x onerror=alert(1)>', a: ['zz1', 'nope'], b: ['gone', 'x'], c: '#d7352a' });
    fs.writeFileSync(path.join(third, 'board.json'), JSON.stringify(S3));
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(third)});`));
    check('a paper from a newer version is shown plainly', /newer Corkboard/.test(await js('return document.querySelector(".item.strange")?.textContent || ""')));
    await edit('changed');
    await js('document.querySelector("#viewport").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })); dispatchEvent(new PointerEvent("pointerup"));'); await sleep(700);
    const kept = board(third).S;
    check('and saved back untouched, with looks and yarn', JSON.stringify(kept.items.find((i) => i.id === 'zz1')) === JSON.stringify(strange) && kept.looks.length === 1 && kept.yarns.length === 1 && JSON.stringify(kept).includes('"changed"'));
    S3.S = { items: [], yarns: [], looks: S3.S.looks };
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(first)});`));
    fs.writeFileSync(path.join(third, 'board.json'), JSON.stringify(S3));
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(third)});`));
    check('a board with looks but no papers opens as it is', (await js('return document.querySelectorAll(".item:not(.board)").length')) === 0);
    const { dialog } = require('electron'), realBox = dialog.showMessageBox; let asked = 0, answer = 0;
    dialog.showMessageBox = async () => { asked++; return { response: answer }; };
    await js(`const d = new DataTransfer(); d.setData('text/plain', 'cannot be saved'); window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true }));`);
    fs.renameSync(third, third + '-gone'); fs.writeFileSync(third, 'in the way');
    await js(`await window.desk.call("switch", ${JSON.stringify(first)});`);
    check('a board that cannot be saved is not left without asking', asked === 1 && (await js('return document.querySelector("#chip").textContent')) === 'Third');
    check('and can still be used after choosing Stay', (await js('return document.body.inert')) === false);
    win().close(); await sleep(600);
    check('closing asks as well', asked === 2 && !!win());
    fs.rmSync(third); fs.renameSync(third + '-gone', third);
    await reloaded(() => js(`window.desk.call("switch", ${JSON.stringify(first)});`));
    check('once it can be saved again nothing is missing', asked === 2 && JSON.stringify(board(third)).includes('cannot be saved'));
    dialog.showMessageBox = realBox;
    await js(`return window.desk.call("forget", ${JSON.stringify(third)});`);

    console.log('saving a drawing elsewhere');
    const { dialog: dlg } = require('electron'), out = path.join(HOME, 'out'); fs.mkdirSync(out);
    const real = dlg.showSaveDialog; let target = '';
    dlg.showSaveDialog = async () => ({ canceled: !target, filePath: target });
    for (const [file, sign] of [['a.png', '\x89PNG'], ['b.svg', '<svg'], ['c.excalidraw', '{'], ['no-ending', '\x89PNG']]) {
      target = path.join(out, file);
      const to = await js('return window.desk.call("exportTo", "Drawing")');
      const name = await js(`return window.desk.call("exportWrite", new TextEncoder().encode(${JSON.stringify(sign)}))`);
      check(`a copy is written as ${file}`, to.kind && fs.existsSync(path.join(out, name)), `${to.kind} -> ${name}`);
    }
    check('and only once for each place chosen', (await js('return window.desk.call("exportWrite", new Uint8Array(3))')) === false);
    dlg.showSaveDialog = real;

    console.log('settings');
    st = await js('return window.desk.call("set", "tray", true);');
    const cfg = () => JSON.parse(fs.readFileSync(path.join(HOME, 'userdata', 'config.json'), 'utf8'));
    check('settings persist to config.json', st.settings.tray === true && cfg().settings.tray === true);
    const auto = path.join(HOME, '.config', 'autostart', 'corkboard.desktop');
    const login = () => process.platform === 'linux'
      ? (fs.existsSync(auto) && /--hidden/.test(fs.readFileSync(auto, 'utf8')))
      : app.getLoginItemSettings({ path: process.execPath, args: [app.getAppPath(), '--hidden'] }).openAtLogin;
    await js('return window.desk.call("set", "autostart", true);');
    check('start-at-login registers the app', login());
    await js('return window.desk.call("set", "autostart", false);');
    check('and removes it again', !login());
    st = await js('return window.desk.call("set", "root", "/etc");');
    check('unknown or protected settings are ignored', st.settings.root === path.join(HOME, 'Corkboards'));
    await js('return window.desk.call("set", "tray", false);');

    console.log('recovery');
    fs.writeFileSync(path.join(first, 'board.json'), '{"S":{"items":[{"id":"x"');
    await reloaded(async () => win().reload());
    check('a damaged board file is repaired on load', (await js('return document.querySelectorAll(".item").length')) === 8);
    check('the user is told', /restored from/.test(await js('return document.querySelector("#toast")?.textContent || ""')));
    check('the damaged file is kept', fs.readdirSync(first).some((f) => f.startsWith('board.damaged-')));

    console.log('resources');
    await sleep(4000);
    app.getAppMetrics(); await sleep(3000); // second call reports CPU over the interval
    const cpu = app.getAppMetrics().reduce((t, p) => t + p.cpu.percentCPUUsage, 0);
    console.log('   memory, board with photos and a PDF: ' + mem());
    if (!process.env.CI) check('idle CPU is near zero', cpu < 2, `${cpu.toFixed(2)}%`); // shared CI machines are too noisy to judge
    await js('return window.desk.call("set", "tray", true);'); // so closing the window does not quit
    win().destroy(); await sleep(3000);
    check('with the tray on, the app outlives its window', BrowserWindow.getAllWindows().length === 0);
    console.log('   memory, window closed (tray mode): ' + mem());
  } catch (err) { check('run completed', false, err.stack); }
  const failed = results.filter((r) => !r).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  try { fs.rmSync(HOME, { recursive: true, force: true, maxRetries: 5 }); } catch {} // Windows keeps the folder locked until the app exits
  app.exit(failed ? 1 : 0);
});
