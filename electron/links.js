// Links from a board to files, folders and projects on this computer. The only place that opens any of them.
// A board says where a link leads, and nothing more: which program opens it, and which links the owner made or agreed to, is kept
// in links.json in the app's own data. Whatever is not in there is asked about before anything so much as looks at it: on
// Windows, looking whether \\server\share exists already hands the server a login.
const fs = require('fs');
const path = require('path');
const { kindOf, extOf, isProject } = require('../src/kinds.mjs');
const { inside } = require('../src/unpack.mjs');

const MB = 1024 * 1024, MOST = { code: 2 * MB, text: 2 * MB, pages: 400 * MB, picture: 100 * MB, drawing: 100 * MB, events: 5 * MB }; // what is read at one go

/** A path below the home folder is written with ~, so that a board carries no user name and still works on a second computer. */
const near = (home, abs) => { const r = path.relative(home, abs); return r && !r.startsWith('..') && !path.isAbsolute(r) ? '~/' + r.split(path.sep).join('/') : abs; };

/** Splits the Exec line of a .desktop file and puts the file where the program wants it. */
function execArgs(exec, file) {
  const args = []; let cur = null, quoted = false;
  for (let i = 0; i < exec.length; i++) {
    const c = exec[i];
    if (quoted && c === '\\' && i + 1 < exec.length) cur += exec[++i];
    else if (c === '"') { quoted = !quoted; cur ??= ''; }
    else if (!quoted && /\s/.test(c)) { if (cur !== null) args.push(cur); cur = null; } else cur = (cur ?? '') + c;
  }
  if (cur !== null) args.push(cur);
  let placed = false;
  const out = args.flatMap((a) => (/^%[fFuU]$/.test(a) ? (placed ? [] : (placed = true, [file])) : /^%[a-zA-Z]$/.test(a) ? [] : [a.replace(/%%/g, '%')]));
  return placed ? out : [...out, file];
}
const KNOWN = /^(matlab|(gnu )?octave|kicad|arduino|spyder|rstudio|jupyter|labview|quartus|vivado|qt ?creator|eclipse|android studio)\b(?!.*(viewer|converter|calculator|standalone|handler))/i;
/** What a .desktop file says about a program people write code with, or null. */
function desktopEntry(text, id) {
  const main = /^\[Desktop Entry\]\s*$([\s\S]*?)(?=^\[|(?![\s\S]))/m.exec(text)?.[1]; if (!main) return null;
  const get = (k) => new RegExp(`^${k}=(.*)$`, 'm').exec(main)?.[1].trim();
  const name = get('Name'), exec = get('Exec'), cats = (get('Categories') || '').split(';'), ide = KNOWN.test(name) || (cats.includes('IDE') && !/standalone|viewer/i.test(name));
  if (!name || !exec || get('NoDisplay') === 'true' || get('Hidden') === 'true' || get('Terminal') === 'true' || !(ide || cats.includes('TextEditor'))) return null;
  return { id, name, exec, ide };
}
function linuxPrograms(home) {
  const found = new Map();
  for (const dir of [path.join(home, '.local/share/applications'), '/usr/local/share/applications', '/usr/share/applications', '/var/lib/snapd/desktop/applications', path.join(home, '.local/share/flatpak/exports/share/applications'), '/var/lib/flatpak/exports/share/applications']) {
    let files = []; try { files = fs.readdirSync(dir); } catch { continue; }
    for (const f of files) if (f.endsWith('.desktop') && !found.has(f)) try { const e = desktopEntry(fs.readFileSync(path.join(dir, f), 'utf8'), f); if (e) found.set(f, e); } catch { /* unreadable: not offered */ }
  }
  return [...found.values()];
}
function windowsPrograms(env) {
  const out = [], pf = [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Programs')].filter(Boolean);
  const add = (name, file, ide = true) => { if (file && fs.existsSync(file) && !out.some((p) => p.name === name)) out.push({ id: file, name, cmd: file, args: ['%F'], ide }); };
  const list = (d) => { try { return fs.readdirSync(d).sort().reverse(); } catch { return []; } };
  for (const d of pf) {
    add('VS Code', path.join(d, 'Microsoft VS Code', 'Code.exe')); add('Cursor', path.join(d, 'cursor', 'Cursor.exe')); add('Arduino IDE', path.join(d, 'Arduino IDE', 'Arduino IDE.exe')); add('Notepad++', path.join(d, 'Notepad++', 'notepad++.exe'), false); add('Sublime Text', path.join(d, 'Sublime Text', 'sublime_text.exe'), false);
    for (const v of list(path.join(d, 'MATLAB'))) add('MATLAB ' + v, path.join(d, 'MATLAB', v, 'bin', 'matlab.exe'));
    for (const v of list(path.join(d, 'JetBrains'))) for (const f of list(path.join(d, 'JetBrains', v, 'bin'))) if (/^(clion|pycharm|idea|webstorm|rider|goland|rustrover|phpstorm|rubymine)64\.exe$/.test(f)) add(v, path.join(d, 'JetBrains', v, 'bin', f));
    for (const y of list(path.join(d, 'Microsoft Visual Studio'))) for (const e of list(path.join(d, 'Microsoft Visual Studio', y))) add(`Visual Studio ${y}`, path.join(d, 'Microsoft Visual Studio', y, e, 'Common7', 'IDE', 'devenv.exe'));
  }
  return out;
}
const findPrograms = (home, env = process.env) => (process.platform === 'win32' ? windowsPrograms(env) : linuxPrograms(home)).sort((a, b) => b.ide - a.ide || a.name.localeCompare(b.name));

/**
 * home, file (links.json), board() the folder of the open board, programs() what can be offered, shell, start(cmd, args),
 * ask(path) the owner's yes or no in a dialog of the app, choose(what, near) a dialog for a file, folder or program.
 */
function openLinks(setup) {
  const { home, file, board, shell, start, ask, choose, stat = (p) => fs.promises.stat(p), real: realOf = (p) => fs.promises.realpath(p), wait = 1500 } = setup;
  const save = setup.save || ((f, d) => fs.writeFileSync(f, d));
  let mine = { known: [], open: {}, kinds: {}, extra: [] };
  try { mine = { ...mine, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* the first link is still to come */ }
  const known = new Set(mine.known), keepMine = () => { mine.known = [...known].slice(-20000); save(file, JSON.stringify(mine)); };
  let found = null;
  const programs = () => { found ||= setup.programs(); return [...found, ...mine.extra]; }; // found on this computer, and picked by hand
  const program = (id) => programs().find((p) => p.id === id);

  /** Where a link leads, or an error: only ~/…, a full path, or files/… inside the board. */
  function full(to) {
    if (typeof to !== 'string' || !to || to.includes('\0')) throw new Error('This link leads nowhere.');
    for (const [mark, root] of [['~/', home], ['files/', path.join(board(), 'files')]]) if (to.startsWith(mark)) {
      const abs = path.join(root, to.slice(mark.length));
      if (!abs.startsWith(root + path.sep)) throw new Error('This link leads out of its folder.');
      return abs;
    }
    if (!path.isAbsolute(to)) throw new Error('This link leads nowhere.');
    return path.normalize(to);
  }
  const trust = (paths) => { for (const p of paths) known.add(p); keepMine(); };
  async function allowed(abs) {
    if (known.has(abs)) return true;
    if (!(await ask(abs))) return false;
    trust([abs]); return true;
  }
  // A drive that sleeps can hold a look for minutes, and every such look keeps one of the four hands busy that all reading and writing in the
  // app is done with. So looking around by itself never takes more than two, and nobody waits twice for the same file.
  const hanging = new Set(); let around = 0;
  const slow = () => Object.assign(new Error('no answer'), { code: 'SLOW' });
  function look(abs) {
    if (hanging.has(abs)) return Promise.reject(slow());
    let t; const s = stat(abs); s.then(() => {}, () => {}).then(() => hanging.delete(abs));
    return Promise.race([s, new Promise((_, no) => { t = setTimeout(() => { hanging.add(abs); no(slow()); }, wait); })]).finally(() => clearTimeout(t));
  }
  function lookAround(abs) { // for check: gives up at once while two are still out
    if (around >= 2) return Promise.reject(slow());
    around++; let t; const s = stat(abs); s.then(() => {}, () => {}).then(() => around--);
    return Promise.race([s, new Promise((_, no) => { t = setTimeout(() => no(slow()), wait); })]).finally(() => clearTimeout(t));
  }

  async function add(paths) {
    const out = [];
    for (const p of paths) {
      if (typeof p !== 'string' || !path.isAbsolute(p)) continue;
      const abs = path.normalize(p).replace(/(?<=[^\\/:])[\\/]+$/, ''), s = await look(abs).catch(() => null); if (!s) continue;
      const it = { to: near(home, abs), name: path.basename(abs) };
      if (s.isDirectory()) { it.dir = true; const kind = isProject(await fs.promises.readdir(abs).catch(() => [])); if (kind) it.project = kind; }
      known.add(abs); out.push(it);
    }
    if (out.length) keepMine();
    return out;
  }
  /** ok, gone, or new: not made on this computer and not agreed to yet. Nothing touches a new one. */
  async function check(tos) {
    const out = {}, queue = [...new Set(tos)];
    const one = async () => { for (let to; (to = queue.shift()) !== undefined;) {
      let abs; try { abs = full(to); } catch { out[to] = 'gone'; continue; }
      if (!known.has(abs)) { out[to] = 'new'; continue; }
      out[to] = await lookAround(abs).then(() => 'ok', (e) => (['ENOENT', 'ENOTDIR'].includes(e.code) ? 'gone' : 'ok')); // no answer is not the same as gone
    } };
    await Promise.all([one(), one()]);
    return out;
  }
  const kindKey = (abs, project) => (project ? 'project' : '.' + (extOf(abs) || path.basename(abs).toLowerCase()));
  /** What the owner chose. A program picked by hand could be one that runs scripts, so for scripts it counts for that one file only. */
  const chosen = (abs, project) => { const all = program(mine.kinds[kindKey(abs, project)]); return program(mine.open[abs]) || (all?.own && !project && kindOf(abs).runs ? undefined : all); };
  const run = (p, abs) => { const [cmd, ...args] = p.exec ? execArgs(p.exec, abs) : [p.cmd, ...p.args.map((a) => (a === '%F' ? abs : a))]; return start(cmd, args); };
  const show = (abs) => { shell.showItemInFolder(abs); return 'shown'; };

  /** ok, gone, no (the owner said no), shown (in its folder instead), choose (a project that still needs a program), or an error in words. */
  async function open(to, project) {
    const abs = full(to);
    if (!(await allowed(abs))) return 'no';
    let real, s; try { s = await look(abs); real = await realOf(abs); } catch (e) { if (e.code === 'SLOW') throw new Error('The drive with this file does not answer.'); return 'gone'; }
    const own = chosen(abs, project && s.isDirectory());
    if (s.isDirectory()) {
      if (project && !own) return 'choose';
      if (project) { await run(own, abs); return 'ok'; }
    } else {
      const k = kindOf(real), as = kindOf(abs);
      // On Windows the ending alone decides what is started, and there are more of those than anyone can list: only known ones are opened there.
      const starts = process.platform === 'win32' ? !k.known || !as.known : !k.known && s.mode & 0o111;
      if (k.family === 'program' || as.family === 'program' || (starts && !own)) return show(abs);
      if (own) { await run(own, abs); return 'ok'; }
      if (k.runs || as.runs) { programs(); const ed = found.find((p) => p.ide) || found[0]; if (!ed) return show(abs); await run(ed, abs); return 'ok'; }
    }
    const err = await shell.openPath(abs); if (err) throw new Error(err);
    return 'ok';
  }
  async function reveal(to) { const abs = full(to); if (!(await allowed(abs))) return 'no'; if (!(await look(abs).catch(() => null))) return 'gone'; return show(abs); }
  /** id: one of programs(), 'other' for a dialog, null for what the computer uses. */
  async function setProgram(to, id, all, project) {
    const abs = full(to);
    if (id === 'other') {
      const p = await choose('program'); if (!p) return null;
      id = p; if (!program(p)) mine.extra.push({ id: p, name: path.basename(p).replace(/\.(exe|AppImage)$/i, ''), cmd: p, args: ['%F'], own: true });
    } else if (id !== null && !program(id)) return null;
    const isDir = project ?? (await look(abs).then((s) => s.isDirectory(), () => false));
    if (all) { delete mine.open[abs]; if (id) mine.kinds[kindKey(abs, isDir)] = id; else delete mine.kinds[kindKey(abs, isDir)]; } else if (id) mine.open[abs] = id; else delete mine.open[abs];
    keepMine(); return id ? program(id).name : '';
  }
  async function keep(to) {
    const abs = full(to); if (!(await allowed(abs))) return null;
    const dir = path.join(board(), 'files'), ext = path.extname(abs), stem = path.basename(abs, ext);
    if (!(await look(abs)).isFile()) throw new Error('Only a file can be copied into the board.');
    await fs.promises.mkdir(dir, { recursive: true });
    for (let i = 1; ; i++) {
      const name = i > 1 ? `${stem} ${i}${ext}` : stem + ext;
      try { await fs.promises.copyFile(abs, path.join(dir, name), fs.constants.COPYFILE_EXCL); trust([path.join(dir, name)]); return 'files/' + name; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    }
  }
  /** Asks where a file went. Others that were linked in the same folder and moved along with it are found as well: { old: new }. */
  async function find(to, others = [], dir = false) {
    const was = full(to), now = await choose(dir ? 'folder' : 'file', path.dirname(was)); if (!now) return {};
    const out = { [to]: near(home, now) }, a = path.dirname(was), b = path.dirname(now); trust([now]);
    for (const o of others) {
      let abs; try { abs = full(o); } catch { continue; }
      const r = path.relative(a, abs); if (o === to || !known.has(abs) || r.startsWith('..') || path.isAbsolute(r)) continue;
      const there = path.join(b, r); if (await look(there).catch(() => null)) { out[o] = near(home, there); known.add(there); }
    }
    keepMine(); return out;
  }
  async function read(to) {
    const abs = full(to), what = inside(abs); if (!what) return { error: 'Nothing can be taken out of a file of this kind.' };
    if (!(await allowed(abs))) return { error: '' };
    const s = await look(abs).catch(() => null); if (!s?.isFile()) return { error: 'The file is not there any more.' };
    if (s.size > MOST[what]) return { error: 'This file is too big to take something out of it.' };
    const b = await fs.promises.readFile(abs); if (what !== 'code' && what !== 'text') return { bytes: new Uint8Array(b) };
    if (b.includes(0)) return { error: 'This file does not hold text.' };
    return { text: b.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\s+$/, ''), lang: kindOf(abs).lang || '' };
  }
  /** A board folder has another name now: copies in it stay known. */
  function moved(from, to) {
    const at = (p) => (p.startsWith(from + path.sep) ? to + p.slice(from.length) : p), all = [...known].map(at); known.clear(); for (const p of all) known.add(p);
    mine.open = Object.fromEntries(Object.entries(mine.open).map(([p, id]) => [at(p), id])); keepMine();
  }
  return { moved, add, check, open, reveal, setProgram, keep, find, read, trust, setup,
    programs: (project) => programs().filter((p) => p.ide || p.own || !project).map(({ id, name, own }) => ({ id, name, own: !!own })), programFor: (to, project) => chosen(full(to), project)?.name || '' };
}
module.exports = { openLinks, findPrograms, execArgs, desktopEntry, near };
