// A board is a plain folder, like an Obsidian vault:
//   board.json        the board (text, positions, pins, yarn)
//   board.json.bak    a second copy of the latest save
//   assets/<id>.jpg   photos and PDF pages
//   backups/          timestamped snapshots
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const SNAP_EVERY = 10 * 60 * 1000, KEEP_RECENT = 60;

const valid = (json) => { try { return Array.isArray(JSON.parse(json).S.items); } catch { return false; } };
const read = (f) => { try { const j = fs.readFileSync(f, 'utf8'); return valid(j) ? j : null; } catch { return null; } };
const stamp = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().replace(/[:T]/g, '-').slice(0, 19); };

// Write to a temp file, flush it to disk, then swap it in: a crash can never leave a half-written file.
function atomicWrite(file, data, mode = 0o666) {
  const tmp = `${file}.${process.pid}.tmp`, fd = fs.openSync(tmp, 'w', mode);
  try { fs.writeFileSync(fd, data); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, file); return; }
    catch (e) { // Windows briefly locks files that antivirus or the search indexer is reading
      if (i >= 20 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { fs.rmSync(tmp, { force: true }); throw e; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
}

function openVault(DIR) {
  const BOARD = path.join(DIR, 'board.json'), BAK = BOARD + '.bak';
  const ASSETS = path.join(DIR, 'assets'), BACKUPS = path.join(DIR, 'backups');
  let lastJson = null, lastSnap = 0;
  for (const d of [DIR, ASSETS, BACKUPS]) fs.mkdirSync(d, { recursive: true });

  const snapshots = () => fs.readdirSync(BACKUPS).filter((f) => /^board-.*\.json$/.test(f)).sort();

  function snapshot(json) {
    const all = snapshots();
    if (all.length && read(path.join(BACKUPS, all.at(-1))) === json) return;
    let name = `board-${stamp()}.json`;
    for (let i = 2; fs.existsSync(path.join(BACKUPS, name)); i++) name = `board-${stamp()}-${i}.json`;
    atomicWrite(path.join(BACKUPS, name), json);
    lastSnap = Date.now();
    // Keep the newest ones, plus the last snapshot of every older day.
    const old = snapshots().slice(0, -KEEP_RECENT), lastOfDay = new Set();
    for (let i = old.length - 1, day = ''; i >= 0; i--) { const d = old[i].slice(6, 16); if (d !== day) { day = d; lastOfDay.add(old[i]); } }
    for (const f of old) if (!lastOfDay.has(f)) fs.rmSync(path.join(BACKUPS, f), { force: true });
  }

  function load() {
    let json = read(BOARD), note = null;
    if (!json && (fs.existsSync(BOARD) || fs.existsSync(BAK) || snapshots().length)) {
      if (fs.existsSync(BOARD)) fs.renameSync(BOARD, path.join(DIR, `board.damaged-${stamp()}.json`));
      const tries = [BAK, ...snapshots().reverse().map((f) => path.join(BACKUPS, f))];
      for (const f of tries) if ((json = read(f))) { note = `The board file was damaged, so it was restored from ${path.basename(f)}.`; break; }
      if (json) atomicWrite(BOARD, json);
      else note = 'The board file was damaged and no backup could be read. The damaged file was kept in the board folder.';
    }
    if (json) { lastJson = json; try { snapshot(json); } catch (e) { note ||= `No backup copy could be made (${e.code || e.message}). Your board is fine.`; } }
    return { json, note, dir: DIR, url: pathToFileURL(DIR).href, name: path.basename(DIR) };
  }

  function save(json) {
    if (json === lastJson || !valid(json)) return false;
    atomicWrite(BOARD, json);
    atomicWrite(BAK, json); // a second, separately written copy of the same state
    const papers = (j) => JSON.parse(j).S.items.filter((i) => i?.type !== 'board').length; // the board's own card is always there
    const emptied = lastJson && !papers(json) && papers(lastJson);
    if (emptied) snapshot(lastJson); // never let "everything deleted" be the only copy
    lastJson = json;
    if (Date.now() - lastSnap > SNAP_EVERY) snapshot(json);
    return true;
  }

  // Like save, but answers "is this exact board on disk now?" and throws when it cannot be.
  function saveNow(json) {
    if (json === lastJson) return true;
    if (!valid(json)) throw new Error('The board could not be read back, so it was not saved.');
    return save(json);
  }

  function asset(id, dataUrl) {
    if (!/^[a-z0-9]+$/.test(id)) return false;
    const file = path.join(ASSETS, `${id}.jpg`);
    if (!fs.existsSync(file)) atomicWrite(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
    return true;
  }

  return { load, save, saveNow, asset, snapshots, dir: DIR };
}

module.exports = { openVault, atomicWrite };
