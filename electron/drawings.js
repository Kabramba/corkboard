// Drawings sit in the board folder, next to board.json:
//   drawings/<name>.excalidraw       a finished drawing; its name is the first 20 hex characters of its sha256
//   drawings/<name>.webp, .svg       a still picture of one (a cache)
//   drawings/files/<name>.<ext>      pictures used inside drawings, shared between them
//   drawings/draft-<paper id>.json   work that is not finished yet; the only files that are rewritten
// A name says what the content must be, so damage is always noticed and saving the same thing again repairs it.
// Nothing in here deletes a drawing. The folder is made with the first drawing, not before.
const path = require('path');
const { createHash, randomBytes } = require('crypto');
const { isAnyArrayBuffer } = require('util').types;

const CAP = 50 * 1024 * 1024, DAY = 24 * 60 * 60 * 1000;
const KINDS = ['excalidraw', 'webp', 'svg'];
const PICTURES = new Map(Object.entries({
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/jfif': 'jpg', 'image/svg+xml': 'svg', 'image/webp': 'webp',
  'image/gif': 'gif', 'image/avif': 'avif', 'image/bmp': 'bmp', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico',
}));
const NAME = /^[0-9a-f]{20}$/, PICTURE = /^[0-9a-f]{20}\.(?:png|jpg|svg|webp|gif|avif|bmp|ico)$/;
const ID = /^[a-z0-9]{1,64}$/, DRAFT = /^draft-([a-z0-9]{1,64})\.json$/; // lower case only: Windows cannot tell "a" from "A"
const TEMP = /^(?:[0-9a-f]{20}\.[a-z0-9.-]+|draft-[a-z0-9]+\.json)\.[0-9a-f]{12}\.tmp$/;
const BUSY = ['EPERM', 'EBUSY', 'EACCES'], NO_FOLDER_SYNC = ['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EISDIR', 'EBADF', 'EPERM', 'EACCES'];

const LOCKED = 'Corkboard is not allowed to change this folder. It may be read-only, or another program may be holding the file.';
const WHY = {
  ENOSPC: 'The disk is full.', EDQUOT: 'The disk is full.', EFBIG: 'The disk does not accept a file this big.',
  ENOENT: 'The board folder is gone. It may have been moved, renamed or unplugged.', ENODEV: 'The disk was unplugged.', ENXIO: 'The disk was unplugged.',
  EROFS: LOCKED, EACCES: LOCKED, EPERM: LOCKED, EBUSY: LOCKED, EIO: 'The disk reported an error.',
  ENOTDIR: 'Something else is in the way inside the board folder.', EISDIR: 'Something else is in the way inside the board folder.',
};
const plain = (what, e) => Object.assign(new Error(`${what} ${WHY[e.code] || e.message}`, { cause: e }), { code: e.code });
const SAVING = 'The drawing could not be saved.', PICTURE_SAVING = 'A picture in the drawing could not be saved.';
const DRAFTING = 'Your latest changes to the drawing could not be saved.', OPENING = 'The drawing could not be opened.';

const sha20 = (data) => createHash('sha256').update(data).digest('hex').slice(0, 20);
const stamp = () => { const d = new Date(); return `${new Date(d - d.getTimezoneOffset() * 60000).toISOString().replace(/[:T]/g, '-').slice(0, 19)}-${randomBytes(3).toString('hex')}`; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parse = (text) => { try { const o = JSON.parse(text); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
const isDrawing = (data) => { try { const o = parse(data.toString()); return o?.type === 'excalidraw' && Array.isArray(o.elements); } catch { return false; } };
// UTF-8 text with an <svg element in it.
const isSvg = (data) => { try { return /<svg[\s/>]/i.test(new TextDecoder('utf-8', { fatal: true }).decode(data)); } catch { return false; } };

// Takes its own copy, so nobody can change the bytes between naming and writing them.
function toBuffer(bytes, what) {
  const b = isAnyArrayBuffer(bytes) ? new Uint8Array(bytes) : bytes;
  const size = typeof b === 'string' ? Buffer.byteLength(b) : ArrayBuffer.isView(b) ? b.byteLength : 0;
  if (!size) throw new Error(`${what} There was nothing in it.`);
  if (size > CAP) throw new Error(`${what} It is ${Math.ceil(size / 1024 / 1024)} MB, and the limit is ${CAP / 1024 / 1024} MB.`);
  return typeof b === 'string' ? Buffer.from(b) : Buffer.from(Buffer.from(b.buffer, b.byteOffset, b.byteLength));
}

const stores = new Map();
/** The drawing store of one board folder. Asking twice gives the same store, so a page that was reloaded shares its
 *  queues with the page before it. The second argument is for tests: a stand-in for fs.promises, and a platform. */
function openDrawings(dir, inject) {
  const key = path.resolve(dir);
  if (inject) return makeStore(key, inject);
  if (!stores.has(key)) stores.set(key, makeStore(key, {}));
  return stores.get(key);
}

function makeStore(DIR, { fs = require('fs').promises, platform = process.platform }) {
  const DRAW = path.join(DIR, 'drawings'), FILES = path.join(DRAW, 'files'), win = platform === 'win32';

  /* ---------- writing ---------- */
  // Windows briefly locks files that antivirus or the search indexer is reading: try again for about a second.
  async function patient(fn) {
    for (let i = 0; ; i++) {
      try { return await fn(); } catch (e) { if (!win || i >= 12 || !BUSY.includes(e.code)) throw e; }
      await sleep(Math.min(120, 10 * 2 ** i));
    }
  }
  // Puts a new or changed name on the disk itself. Windows has no such thing, and some network and USB drives refuse it.
  async function syncFolder(folder) {
    if (win) return;
    let h;
    try { h = await fs.open(folder, 'r'); await h.sync(); }
    catch (e) { if (!NO_FOLDER_SYNC.includes(e.code)) throw e; }
    finally { await h?.close(); }
  }
  // Never makes the board folder itself: if that was moved or unplugged, saving has to fail, not start an empty copy.
  async function makeFolder(folder) {
    if (folder === FILES) await makeFolder(DRAW);
    try { await fs.mkdir(folder); } catch (e) { if (e.code === 'EEXIST') return; throw e; }
    await syncFolder(path.dirname(folder));
  }
  // The same promise as atomicWrite in vault.js (all or nothing, and on the disk when it returns), without blocking.
  async function write(file, data) {
    const folder = path.dirname(file), tmp = `${file}.${randomBytes(6).toString('hex')}.tmp`;
    await sweep();
    await makeFolder(folder);
    const h = await fs.open(tmp, 'wx');
    try {
      try { await h.writeFile(data); await h.sync(); } finally { await h.close(); }
      await patient(() => fs.rename(tmp, file));
    } catch (e) { await fs.rm(tmp, { force: true }).catch(() => {}); throw e; }
    await syncFolder(folder);
  }
  // Temp files a crash left behind, once per store. Only our own, and only when they are more than a day old.
  let swept = null;
  const sweep = () => (swept ??= (async () => {
    for (const folder of [DRAW, FILES]) for (const f of await fs.readdir(folder).catch(() => [])) {
      if (!TEMP.test(f)) continue;
      const p = path.join(folder, f), st = await fs.lstat(p).catch(() => null);
      if (st?.isFile() && Date.now() - st.mtimeMs > DAY) await fs.rm(p, { force: true }).catch(() => {});
    }
  })());

  /* ---------- drawings and pictures: written once ---------- */
  // null: no such file. Bytes: it is what its name says. { damaged: true, bytes }: it is not; bytes is null if it is far too big.
  async function look(file, name) {
    try {
      const st = await patient(() => fs.stat(file));
      if (!st.isFile() || st.size > CAP) return { damaged: true, bytes: null };
      const bytes = await patient(() => fs.readFile(file));
      return sha20(bytes) === name ? bytes : { damaged: true, bytes };
    } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; }
  }
  async function keep(file, name, data) {
    const old = await look(file, name).catch(() => null); // cannot be read at all: write it again
    if (old && !old.damaged) return;
    // Still a drawing, only not ours: somebody changed the file in another program. Keep that work beside the repaired one.
    if (old?.bytes && file.endsWith('.excalidraw') && isDrawing(old.bytes)) await write(file.replace(/excalidraw$/, `changed-${stamp()}.excalidraw`), old.bytes);
    await write(file, data);
  }
  const writing = new Map(); // file -> promise, so identical saves at the same moment share one write
  async function store(folder, ext, data, what) {
    const name = sha20(data), file = path.join(folder, `${name}.${ext}`);
    if (!writing.has(file)) writing.set(file, keep(file, name, data).finally(() => writing.delete(file)));
    try { await writing.get(file); } catch (e) { throw plain(what, e); }
    return name;
  }

  async function put(kind, bytes) {
    if (!KINDS.includes(kind)) throw new Error(`${SAVING} "${kind}" is not a kind of drawing file.`);
    const data = toBuffer(bytes, SAVING);
    if (kind === 'excalidraw' && !isDrawing(data)) throw new Error(`${SAVING} It is not an Excalidraw drawing.`);
    if (kind === 'svg' && !isSvg(data)) throw new Error(`${SAVING} Its picture is not an SVG.`);
    return store(DRAW, kind, data, SAVING);
  }
  async function putFile(mime, bytes) {
    const ext = PICTURES.get(String(mime).split(';')[0].trim().toLowerCase());
    if (!ext) throw new Error(`${PICTURE_SAVING} Corkboard does not know this kind of picture (${String(mime).slice(0, 60) || 'no type'}).`);
    return `${await store(FILES, ext, toBuffer(bytes, PICTURE_SAVING), PICTURE_SAVING)}.${ext}`;
  }
  // A name that could not be one of ours, "../../secrets" for one, is simply a file that does not exist.
  const open = (file, name) => look(file, name).catch((e) => { throw plain(OPENING, e); });
  async function read(kind, name) {
    if (!KINDS.includes(kind)) throw new Error(`${OPENING} "${kind}" is not a kind of drawing file.`);
    return typeof name === 'string' && NAME.test(name) ? open(path.join(DRAW, `${name}.${kind}`), name) : null;
  }
  async function readFile(name) {
    return typeof name === 'string' && PICTURE.test(name) ? open(path.join(FILES, name), name.slice(0, 20)) : null;
  }

  /* ---------- drafts: one file per paper ---------- */
  // Every paper has its own queue. Jobs never overlap, and a draft that is still waiting gives way to a newer one.
  //   live, seq, saved   the session drawing now, its newest accepted seq, and its newest seq on the disk
  //   floor, over        sessions that are finished: numbers up to floor, and texts in over
  const lines = new Map();
  const line = (id) => {
    if (typeof id !== 'string' || !ID.test(id)) throw new Error(`${DRAFTING} The paper has a name Corkboard cannot use for a file.`);
    if (!lines.has(id)) lines.set(id, { jobs: [], busy: false, live: undefined, seq: -Infinity, saved: -Infinity, floor: -Infinity, over: new Set() });
    return lines.get(id);
  };
  const draftFile = (id) => path.join(DRAW, `draft-${id}.json`);

  function queue(l, kind, run) {
    return new Promise((resolve, reject) => {
      const last = l.jobs.at(-1), done = [{ resolve, reject }];
      if (last?.kind === 'draft' && kind === 'draft') done.push(...l.jobs.pop().done);
      if (last?.kind === 'draft' && kind === 'drop') done.push(...l.jobs.pop().done.map((d) => ({ resolve: () => d.resolve(false), reject: () => d.resolve(false) })));
      l.jobs.push({ kind, run, done });
      if (!l.busy) work(l);
    });
  }
  async function work(l) {
    l.busy = true;
    for (let job; (job = l.jobs.shift());) {
      try { const r = await job.run(); for (const d of job.done) d.resolve(r); }
      catch (e) { for (const d of job.done) d.reject(e); }
    }
    l.busy = false;
  }
  const finish = (l, session) => { if (typeof session === 'number') l.floor = Math.max(l.floor, session); else if (session !== undefined) l.over.add(session); };

  /** true: this draft, or a newer one, is on the disk. false: it came too late (its session was finished by dropDraft
   *  or replaced by a newer session, or a newer seq was already there) and nothing was written for it. */
  async function draft(id, object) {
    const l = line(id);
    if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error(`${DRAFTING} There was nothing in them.`);
    const session = typeof object.session === 'string' || Number.isFinite(object.session) ? object.session : undefined;
    const seq = Number.isFinite(object.seq) ? object.seq : undefined;
    let data;
    try { data = JSON.stringify({ ...object, paper: id }); } catch (e) { throw plain(DRAFTING, e); }
    if (session !== undefined) {
      if (typeof session === 'number' ? session <= l.floor || session < l.live : l.over.has(session)) return false;
      if (session === l.live && seq < l.seq) return false;
      if (session !== l.live) { finish(l, l.live); l.live = session; l.seq = l.saved = -Infinity; }
      if (seq !== undefined) l.seq = seq;
    }
    return queue(l, 'draft', async () => {
      try { await write(draftFile(id), data); }
      catch (e) { if (l.live === session && l.seq === seq) l.seq = l.saved; throw plain(DRAFTING, e); } // so the same seq may try again
      if (l.live === session && seq > l.saved) l.saved = seq;
      return true;
    });
  }
  async function dropDraft(id) {
    const l = line(id);
    finish(l, l.live); l.live = undefined; l.seq = l.saved = -Infinity;
    return queue(l, 'drop', async () => {
      try { await patient(() => fs.rm(draftFile(id), { force: true })); await syncFolder(DRAW); }
      catch (e) { if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw plain('An old draft could not be cleared away.', e); }
    });
  }
  async function readDraft(id) {
    let text;
    try { text = await patient(() => fs.readFile(draftFile(id), 'utf8')); } catch { return null; } // gone, or locked: leave it be
    const d = parse(text);
    if (d) return { ...d, paper: id };
    await patient(() => fs.rename(draftFile(id), path.join(DRAW, `draft-${id}.damaged-${stamp()}.json`))).catch(() => {});
    return null;
  }
  /** Every draft that can be read, after the writes already asked for. `paper` is always the id the file is named after. */
  async function drafts() {
    const ids = new Set([...lines].filter(([, l]) => l.busy).map(([id]) => id));
    await sweep();
    try { for (const f of await fs.readdir(DRAW)) { const m = DRAFT.exec(f); if (m) ids.add(m[1]); } }
    catch (e) { if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw plain('Unfinished drawings could not be looked up.', e); }
    return (await Promise.all([...ids].sort().map((id) => queue(line(id), 'read', () => readDraft(id))))).filter(Boolean);
  }

  return { dir: DIR, put, read, putFile, readFile, draft, dropDraft, drafts };
}

module.exports = { openDrawings };
