const { app, BrowserWindow, shell, ipcMain, dialog, Menu, Tray, powerSaveBlocker, session, safeStorage } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { openVault, atomicWrite } = require('./vault');
const { openDrawings } = require('./drawings');
const { openLinks, findPrograms } = require('./links');
const { openCalendars } = require('./calendars');

if (process.env.CORK_USERDATA) app.setPath('userData', process.env.CORK_USERDATA);
// One copy only: two of them writing the same board would fight each other.
if (!app.requestSingleInstanceLock()) { app.quit(); return; }
if (process.platform === 'win32') app.setAppUserModelId('io.github.kabramba.corkboard'); // taskbar grouping and pinning

const TEST = !!process.env.CORK_TEST; // automated runs keep the window off-screen
if (TEST) app.commandLine.appendSwitch('password-store', 'basic'); // and their hands off the owner's keyring
// With a touchpad on Wayland, Chromium scrolls about 12 times too far unless it is told not to. Whatever else was asked for on the command line stays.
app.commandLine.appendSwitch('enable-features', [...new Set([...app.commandLine.getSwitchValue('enable-features').split(',').filter(Boolean), 'WaylandUnscaledTouchpadScrolling'])].join(','));
const LEAVE_MS = 3000; // how long a board may take to save before it is asked about
const REPO = 'https://github.com/Kabramba/corkboard';
const ICON = path.join(__dirname, 'icon.png');
const CFG = path.join(app.getPath('userData'), 'config.json');
const ICONS = path.join(app.getPath('userData'), 'icons.json');
const AUTOSTART = path.join(os.homedir(), '.config', 'autostart', 'corkboard.desktop');
const DEFAULTS = { tray: false, autostart: false, wheelZoom: false, lowMemory: false, root: path.join(os.homedir(), 'Corkboards') };

/* ---------- config ---------- */
let cfg = { boards: [], current: null, settings: {}, win: null };
try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(CFG, 'utf8')) }; } catch { /* first run */ }
cfg.settings = { ...DEFAULTS, ...cfg.settings };
// Drawing without the graphics card saves well over 100 MB; it has to be decided before the app is ready.
if (cfg.settings.lowMemory) app.disableHardwareAcceleration();
const saveCfg = () => { fs.mkdirSync(path.dirname(CFG), { recursive: true }); atomicWrite(CFG, JSON.stringify(cfg, null, 2)); };

/* ---------- boards ---------- */
// Folder names that work on Linux and Windows alike: no reserved characters, no leading or
// trailing dots, and none of the device names Windows refuses (CON, NUL, COM1…).
const clean = (name) => {
  const n = String(name || '').replace(/[\/\\:*?"<>|\x00-\x1f]/g, '').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 80).trim();
  return !n ? 'Corkboard' : /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(n) ? n + ' board' : n;
};
function freshDir(root, name) {
  let p = path.join(root, clean(name));
  for (let i = 2; fs.existsSync(p); i++) p = path.join(root, `${clean(name)} ${i}`);
  return p;
}
function firstBoard() {
  const dest = freshDir(cfg.settings.root, 'My Corkboard');
  fs.mkdirSync(dest, { recursive: true });
  return dest;
}
// A board made by an early development copy lived inside the source folder: copy it to where boards live now.
function adoptLegacyBoard() {
  const legacy = path.join(__dirname, '..', 'vault');
  if (cfg.migrated || app.isPackaged || process.env.CORK_USERDATA || !fs.existsSync(path.join(legacy, 'board.json'))) return;
  const dest = freshDir(cfg.settings.root, 'My Corkboard');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(legacy, dest, { recursive: true });
  cfg.boards.unshift(dest); cfg.current = dest; cfg.migrated = true;
}
let vault = null, drawings = null;
const use = (dir) => { vault = openVault(dir); drawings = openDrawings(dir); };
function openCurrent() {
  if (process.env.CORK_VAULT) return use(process.env.CORK_VAULT);
  adoptLegacyBoard();
  // The first one that really opens: a board that has become read-only must not keep the app from starting.
  for (const p of new Set([cfg.current, ...cfg.boards].filter((p) => p && fs.existsSync(p)))) {
    try { use(p); cfg.current = p; break; } catch (err) { cfg.current = null; if (TEST) console.error(err); else dialog.showErrorBox('Corkboard', `The board "${path.basename(p)}" can\u2019t be opened.\n\n${err.message}`); }
  }
  if (!cfg.current || !fs.existsSync(cfg.current)) { cfg.current = firstBoard(); use(cfg.current); }
  if (!cfg.boards.includes(cfg.current)) cfg.boards.push(cfg.current);
  saveCfg();
}
function switchTo(dir) {
  if (!process.env.CORK_VAULT) use(dir); // if this fails the old board stays open, and stays the one that opens next time
  cfg.current = dir;
  if (!cfg.boards.includes(dir)) cfg.boards.push(dir);
  renamed.clear(); saveCfg(); syncTray();
  if (win) win.reload();
}

/* ---------- leaving a board ---------- */
// Before the open board is closed or swapped for another, its page saves everything and says so.
let pageReady = false, leaving = null, leaveId = 0;
ipcMain.on('page:ready', () => { pageReady = true; });
function leave() { // -> 'saved', 'kept' (unfinished work is safely on disk as a draft) or 'failed'
  if (!win || !pageReady || win.webContents.isCrashed()) return Promise.resolve('saved');
  return leaving ||= new Promise((res) => {
    const id = ++leaveId;
    let kept = false;
    const end = (how) => { clearTimeout(t); ipcMain.off('page:left', heard); leaving = null; res(how); };
    const heard = (e, from, how) => { if (from !== id) return; if (how === 'draft') kept = true; else end(how === 'saved' || how === 'kept' ? how : 'failed'); };
    const t = setTimeout(() => end(kept ? 'kept' : 'failed'), LEAVE_MS);
    ipcMain.on('page:left', heard);
    win.webContents.send('page:leave', id);
  });
}
async function mayLeave(anyway) {
  if ((await leave()) !== 'failed') return true;
  const r = await dialog.showMessageBox(win, { type: 'warning', title: 'Corkboard', message: 'Couldn\u2019t save your last changes',
    detail: `The board folder may be full, read-only or missing:\n${vault.dir}`, buttons: ['Stay', anyway], defaultId: 0, cancelId: 0, noLink: true });
  if (r.response === 1) return true;
  if (win) win.webContents.send('page:stay');
  return false;
}
// Runs `change` once the open board is safe. If it goes wrong the page is let go again.
async function moveOn(change) {
  if (!(await mayLeave('Switch anyway'))) return false;
  try { change(); return true; } catch (err) { if (win) win.webContents.send('page:stay'); throw err; }
}
const state = () => ({
  boards: cfg.boards.map((p) => ({ path: p, name: path.basename(p), missing: !fs.existsSync(p) })),
  current: vault.dir, settings: cfg.settings, version: app.getVersion(), repo: REPO,
  flat: !/^enabled/.test(app.getGPUFeatureStatus().gpu_compositing || 'enabled'), // no graphics card at work: blur is slow there, and shows ghosts when zoomed out
});

/* ---------- settings that reach outside the window ---------- */
function syncAutostart() {
  if (process.platform !== 'linux') { // Windows and macOS keep their own list of programs to start at login
    const args = app.isPackaged ? [] : [app.getAppPath()];
    return app.setLoginItemSettings({ openAtLogin: !!cfg.settings.autostart, path: process.execPath, args: cfg.settings.tray ? [...args, '--hidden'] : args });
  }
  if (!cfg.settings.autostart) return fs.rmSync(AUTOSTART, { force: true });
  const exec = app.isPackaged ? `"${process.execPath}"` : `"${process.execPath}" "${app.getAppPath()}" --no-sandbox`;
  fs.mkdirSync(path.dirname(AUTOSTART), { recursive: true });
  fs.writeFileSync(AUTOSTART, `[Desktop Entry]\nType=Application\nName=Corkboard\nExec=${exec}${cfg.settings.tray ? ' --hidden' : ''}\nIcon=corkboard\nX-GNOME-Autostart-enabled=true\n`);
}
let tray = null;
function syncTray() {
  if (!cfg.settings.tray) { tray?.destroy(); tray = null; return; }
  if (!tray) { tray = new Tray(path.join(__dirname, 'tray.png')); tray.setToolTip('Corkboard'); tray.on('click', showWindow); }
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Corkboard', click: showWindow },
    { type: 'separator' },
    ...cfg.boards.filter((p) => fs.existsSync(p)).map((p) => ({
      label: path.basename(p), type: 'radio', checked: p === vault.dir,
      click: guard(async () => { if (p !== vault.dir && !(await moveOn(() => switchTo(p)))) syncTray(); showWindow(); }),
    })),
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
}

/* ---------- ipc ---------- */
const guard = (fn) => (...a) => {
  const bad = (err) => { if (TEST) console.error(err); else dialog.showErrorBox('Corkboard', `${err.message}\n\nBoard folder: ${vault?.dir}`); return { error: err.message }; };
  try { const r = fn(...a); return r instanceof Promise ? r.catch(bad) : r; } catch (err) { return bad(err); }
};
// Saves name the board they belong to, so a late save can never land in a board that was just switched to.
const renamed = new Map(); // where the open board was before it got another name: what is still on its way there belongs here
const here = (dir) => dir === vault.dir || renamed.get(dir) === vault.dir;
const saveTo = (dir, json) => (here(dir) ? vault.save(json) : false);
const called = new Map(); // new boards → what was typed for them, which a folder cannot always be called
ipcMain.handle('vault:load', guard(() => ({ ...vault.load(), called: called.get(vault.dir) })));
ipcMain.on('vault:save', guard((e, dir, json) => saveTo(dir, json)));
ipcMain.on('vault:saveSync', (e, dir, json) => { guard(() => saveTo(dir, json))(); e.returnValue = true; });
ipcMain.handle('vault:saveNow', (e, dir, json) => { // the page decides what to say when this fails
  try { return { ok: here(dir) && vault.saveNow(json) }; } catch (err) { return { ok: false, error: err.message }; }
});
const DRAW = ['put', 'read', 'putFile', 'readFile', 'draft', 'dropDraft', 'drafts'];
ipcMain.handle('vault:draw', async (e, dir, what, ...a) => {
  if (!here(dir) || !DRAW.includes(what)) return { error: 'That board is no longer open.' };
  try { return { value: await drawings[what](...a) }; } catch (err) { return { error: err.message }; }
});
ipcMain.handle('vault:asset', guard((e, dir, id, data) => (here(dir) ? vault.asset(id, data) : false)));

/* ---------- links to files and projects ---------- */
const noted = (...a) => fs.appendFileSync(path.join(app.getPath('userData'), 'opened.log'), JSON.stringify(a) + '\n'); // automated runs open nothing for real
function startProgram(cmd, args) {
  if (TEST) return noted('start', cmd, ...args);
  const env = { ...process.env }; for (const k of Object.keys(env)) if (/^(ELECTRON_|CHROME_DESKTOP$|CORK_)/.test(k)) delete env[k]; // an editor made with Electron must not take them for its own
  return new Promise((res, rej) => {
    const c = spawn(cmd, args, { detached: true, stdio: 'ignore', cwd: os.homedir(), env });
    c.once('error', (e) => rej(new Error(e.code === 'ENOENT' ? `"${path.basename(cmd)}" is not on this computer any more.` : e.message))); c.once('spawn', () => { c.unref(); res(); });
  });
}
async function chooseFile(what, dir) {
  if (TEST) return process.env.CORK_PICK || null;
  const r = await dialog.showOpenDialog(win, { title: { file: 'Where is this file now?', folder: 'Where is this folder now?', program: 'Which program?' }[what],
    defaultPath: what === 'program' ? (process.platform === 'win32' ? process.env.ProgramFiles : '/usr/bin') : dir && fs.existsSync(dir) ? dir : os.homedir(),
    filters: what === 'program' && process.platform === 'win32' ? [{ name: 'Programs', extensions: ['exe'] }] : [], properties: [what === 'folder' ? 'openDirectory' : 'openFile'] });
  return r.canceled ? null : r.filePaths[0] || null;
}
const links = openLinks({
  home: os.homedir(), file: path.join(app.getPath('userData'), 'links.json'), save: (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); atomicWrite(f, d); },
  board: () => vault.dir, programs: () => findPrograms(os.homedir()), start: startProgram, choose: chooseFile,
  shell: TEST ? { openPath: async (p) => { noted('open', p); return ''; }, showItemInFolder: (p) => noted('show', p) } : shell,
  ask: async (p) => TEST ? process.env.CORK_AGREE === '1' : (await dialog.showMessageBox(win, { type: 'question', title: 'Corkboard', message: 'Open this link?',
    detail: `It was not made on this computer. It leads to:\n\n${p}`, buttons: ['Cancel', 'Open'], defaultId: 0, cancelId: 0, noLink: true })).response === 1,
});
const LINK = ['check', 'open', 'reveal', 'setProgram', 'keep', 'find', 'read', 'programs', 'programFor'];
ipcMain.handle('links:do', async (e, name, ...a) => {
  if (!LINK.includes(name)) return { error: 'No such thing to do.' };
  try { return { value: await links[name](...a) }; } catch (err) { return { error: err.message }; }
});
ipcMain.handle('links:add', (e, paths) => links.add(paths));
ipcMain.handle('links:pick', async (e, what) => {
  const r = TEST ? { filePaths: [process.env.CORK_PICK].filter(Boolean) } : await dialog.showOpenDialog(win, { title: what === 'folder' ? 'Which folder?' : 'Which files?', defaultPath: os.homedir(), properties: what === 'folder' ? ['openDirectory'] : ['openFile', 'multiSelections'] });
  return links.add(r.filePaths || []);
});

/* ---------- calendars ---------- */
// The only thing Corkboard goes online for, and only once the owner has pasted an address. It has a place of its own on the net: no cookies,
// nothing kept, https all the way, also where an address leads on to another one.
let net = null;
function online() {
  if (net) return net;
  net = session.fromPartition('calendars', { cache: false }); net.setUserAgent('Corkboard');
  net.webRequest.onBeforeRequest((d, answer) => { const u = new URL(d.url); answer({ cancel: u.protocol !== 'https:' && !(TEST && u.hostname === '127.0.0.1') }); });
  net.setPermissionRequestHandler((w, what, answer) => answer(false));
  return net;
}
let calendars = null; // opened when it is first asked for: most boards never do
const openCals = () => (calendars ||= openCalendars({
  dir: path.join(app.getPath('userData'), 'calendars'), fetch: (url, o) => online().fetch(url, { ...o, credentials: 'omit', cache: 'no-store', headers: { accept: 'text/calendar' } }),
  box: { on: () => safeStorage.isAsyncEncryptionAvailable(), seal: (t) => safeStorage.encryptStringAsync(t), open: async (b) => (await safeStorage.decryptStringAsync(b)).result },
}));
ipcMain.handle('calendars:do', async (e, name, ...a) => {
  if (!['list', 'add', 'forget', 'read'].includes(name)) return { error: 'No such thing to do.' };
  try { return { value: await openCals()[name](...a) }; } catch (err) { return { error: err.said ? err.message : 'That didn’t work.' }; } // never more than that: it could name the address
});

let exportPath = null, awake = null;
// Asking for a folder that was moved, or that Windows has lost track of, throws. Saving a copy has to work all the same.
const picturesDir = () => { for (const k of ['pictures', 'documents', 'home']) try { return app.getPath(k); } catch { /* the next one */ } return os.homedir(); };
const api = {
  state,
  new: async (name) => { await moveOn(() => { const dir = freshDir(cfg.settings.root, name); fs.mkdirSync(dir, { recursive: true }); called.set(dir, name.trim().slice(0, 80)); switchTo(dir); }); return state(); },
  open: async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Open a board folder', defaultPath: cfg.settings.root, properties: ['openDirectory', 'createDirectory'] });
    if (!r.canceled && r.filePaths[0] && r.filePaths[0] !== vault.dir) await moveOn(() => switchTo(r.filePaths[0]));
    return state();
  },
  switch: async (dir) => { if (cfg.boards.includes(dir) && fs.existsSync(dir) && dir !== vault.dir) await moveOn(() => switchTo(dir)); return state(); },
  rename: async (dir, name) => {
    const to = path.join(path.dirname(dir), clean(name));
    if (to === dir || !cfg.boards.includes(dir)) return state();
    const same = process.platform === 'win32' && to.toLowerCase() === dir.toLowerCase(); // only capitals change: Windows finds the folder itself
    if (!same && fs.existsSync(to)) return { ...state(), error: `A folder called "${clean(name)}" already exists there.` };
    const move = () => { fs.renameSync(dir, to); links.moved(dir, to); cfg.boards[cfg.boards.indexOf(dir)] = to; };
    if (cfg.current === dir) { await moveOn(() => { move(); switchTo(to); }); return state(); }
    move(); saveCfg(); syncTray();
    return state();
  },
  // The open board gets another name from its own card. The page stays as it is, so nothing is lost: not what is being typed, not undo.
  // The card may say what a folder cannot be called; the folder then leaves that out, or gets a number when the name is taken.
  retitle: (dir, name) => {
    if (!here(dir)) return null;
    const from = vault.dir, at = { ...state(), dir: from, url: pathToFileURL(from).href };
    let to = path.join(path.dirname(from), clean(name)); const same = to.toLowerCase() === from.toLowerCase();
    if (to === from || !cfg.boards.includes(from)) return at;
    for (let i = 2; !(same && process.platform === 'win32') && fs.existsSync(to); i++) { to = path.join(path.dirname(from), `${clean(name)} ${i}`); if (to === from) return at; }
    try { fs.renameSync(from, to); } catch (err) { return { ...at, kept: err.code === 'EACCES' || err.code === 'EPERM' || err.code === 'EBUSY' ? 'it is in use or may not be changed.' : err.message }; }
    cfg.boards[cfg.boards.indexOf(from)] = to; cfg.current = to;
    for (const k of renamed.keys()) renamed.set(k, to); renamed.set(from, to);
    use(to); links.moved(from, to); saveCfg(); syncTray();
    return { ...state(), dir: to, url: pathToFileURL(to).href };
  },
  forget: async (dir) => { // takes it off the list; the folder itself is left alone
    const drop = () => { cfg.boards = cfg.boards.filter((p) => p !== dir); };
    if (dir === vault.dir) await moveOn(() => { drop(); cfg.current = null; openCurrent(); syncTray(); if (win) win.reload(); });
    else { drop(); saveCfg(); syncTray(); }
    return state();
  },
  reveal: (dir) => { if (cfg.boards.includes(dir)) shell.openPath(dir); },
  set: (key, value) => {
    if (!(key in DEFAULTS) || key === 'root') return state();
    cfg.settings[key] = !!value; saveCfg();
    syncTray(); syncAutostart();
    return state();
  },
  chooseRoot: async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Where should new boards be created?', defaultPath: cfg.settings.root, properties: ['openDirectory', 'createDirectory'] });
    if (!r.canceled && r.filePaths[0]) { cfg.settings.root = r.filePaths[0]; saveCfg(); }
    return state();
  },
  restart: () => { relaunch = true; app.quit(); },
  fullscreen: (on) => { const was = !!win?.isFullScreen(); if (win && was !== !!on) win.setFullScreen(!!on); return was; },
  awake: (on) => { // the screen stays on during a presentation
    if (awake !== null) powerSaveBlocker.stop(awake);
    awake = on ? powerSaveBlocker.start('prevent-display-sleep') : null;
  },
  // Saving a drawing outside the board: the page only ever learns the kind of file, never the place.
  exportTo: async (name) => {
    const r = await dialog.showSaveDialog(win, { title: 'Save a copy of this drawing', defaultPath: path.join(picturesDir(), clean(name) + '.png'),
      filters: [{ name: 'Picture (PNG)', extensions: ['png'] }, { name: 'Vector picture (SVG)', extensions: ['svg'] }, { name: 'Excalidraw drawing', extensions: ['excalidraw'] }] });
    if (r.canceled || !r.filePath) return null;
    const ext = path.extname(r.filePath).slice(1).toLowerCase(), kind = ['png', 'svg', 'excalidraw'].includes(ext) ? ext : 'png';
    exportPath = kind === ext ? r.filePath : `${r.filePath}.png`;
    for (let i = 2; kind !== ext && fs.existsSync(exportPath); i++) exportPath = `${r.filePath} ${i}.png`; // the dialog only asked about the name as typed
    return { kind };
  },
  exportWrite: (bytes) => { const f = exportPath; exportPath = null; if (!f) return false; atomicWrite(f, Buffer.from(bytes)); return path.basename(f); },
  // Icon packs belong to the app, not to one board.
  iconsRead: () => { try { return fs.readFileSync(ICONS, 'utf8'); } catch { return null; } },
  iconsWrite: (json) => {
    if (typeof json !== 'string' || json.length > 6e7) return false;
    if (fs.existsSync(ICONS)) fs.copyFileSync(ICONS, ICONS + '.bak');
    atomicWrite(ICONS, json); return true;
  },
  saveCalendar: async (name, text) => {
    if (typeof text !== 'string' || !text.startsWith('BEGIN:VCALENDAR') || text.length > 1e6) return null;
    const to = TEST ? process.env.CORK_SAVE : (await dialog.showSaveDialog(win, { title: 'Save as a calendar file', defaultPath: path.join(app.getPath('home'), clean(name) + '.ics'), filters: [{ name: 'Calendar file', extensions: ['ics'] }] })).filePath;
    if (!to) return null;
    atomicWrite(to, text); return path.basename(to);
  },
  external: (url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); },
};
for (const [name, fn] of Object.entries(api)) ipcMain.handle('app:' + name, guard((e, ...a) => fn(...a)));

/* ---------- window ---------- */
let win = null, quitting = false, relaunch = false, lastCrash = 0;
function showWindow() {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); return; }
  const b = cfg.win || {};
  win = new BrowserWindow({
    width: b.width || 1440, height: b.height || 920, x: b.x, y: b.y, minWidth: 720, minHeight: 480,
    title: 'Corkboard', icon: ICON, backgroundColor: '#b98a5a', autoHideMenuBar: true, show: !TEST,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), spellcheck: false, backgroundThrottling: !TEST, offscreen: !!process.env.CORK_SHOT },
  });
  if (b.max) win.maximize();
  if (process.env.CORK_DEV) win.loadURL('http://localhost:5173');
  else win.loadFile(path.join(__dirname, '../dist/index.html'));
  for (const [ev, on] of [['enter-full-screen', true], ['leave-full-screen', false]]) win.on(ev, () => win?.webContents.send('fullscreen', on));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) { if (TEST) noted('web', url); else shell.openExternal(url); }
    return { action: 'deny' };
  });
  const w = win;
  // This window only ever shows the board. A form or an image map in someone else's note would otherwise take it, and everything it can reach, to a web page.
  w.webContents.on('will-navigate', (e) => { if (e.url !== w.webContents.getURL()) e.preventDefault(); });
  // Nor does it fetch files from another computer: Windows would introduce itself there with the owner's name and password.
  w.webContents.session.webRequest.onBeforeRequest({ urls: ['file://*/*'] }, (d, answer) => {
    const host = URL.canParse(d.url) ? new URL(d.url).host : '', own = [__dirname, vault?.dir].map((p) => (p ? pathToFileURL(p).host : '')); // the board, or Corkboard itself, may live on a network drive
    const cancel = host !== '' && !own.includes(host);
    if (cancel && TEST) noted('refused', d.url);
    answer({ cancel });
  });
  let safe = false, asking = false;
  w.webContents.on('did-start-navigation', (e) => { if (e.isMainFrame && !e.isSameDocument) pageReady = false; });
  w.webContents.on('render-process-gone', (e, d) => { // the page died: open the board again from disk, but never in a loop
    pageReady = false;
    if (d.reason !== 'clean-exit' && Date.now() - lastCrash > 10000) { lastCrash = Date.now(); w.reload(); }
  });
  w.on('close', (e) => {
    cfg.win = { ...w.getNormalBounds(), max: w.isMaximized() }; saveCfg();
    if (safe) return;
    e.preventDefault(); // this also stops a quit, which is asked for again below
    if (asking) return;
    asking = true;
    mayLeave(quitting ? 'Quit anyway' : 'Close anyway').then((ok) => {
      asking = false;
      if (!ok) { quitting = relaunch = false; return; }
      safe = true;
      setImmediate(() => { if (quitting) app.quit(); else if (!w.isDestroyed()) w.close(); }); // not while this close is still being turned down
    });
  });
  w.on('closed', () => { api.awake(false); win = null; pageReady = false; }); // with the tray on, the page is fully unloaded while the app waits
}
const ui = (what) => () => { showWindow(); win.webContents.send('ui', what); };
Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Board', submenu: [
    { label: 'Boards…', accelerator: 'CmdOrCtrl+O', click: ui('boards') },
    { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: ui('settings') },
    { type: 'separator' },
    { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
  ] },
  { label: 'View', submenu: [{ role: 'togglefullscreen' }] },
  { label: 'Help', submenu: [{ label: 'Corkboard on GitHub', click: () => shell.openExternal(REPO) }] },
]));

app.whenReady().then(() => {
  openCurrent(); syncTray();
  if (!(cfg.settings.tray && process.argv.includes('--hidden'))) showWindow();
});
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { if (relaunch) app.relaunch(); });
app.on('second-instance', showWindow);
app.on('window-all-closed', () => { if (!cfg.settings.tray) app.quit(); });
