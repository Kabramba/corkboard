// File and folder chiplets: they say that something exists, take pins and threads, and open it on a double-click.
import { kindOf, extOf, title } from './kinds.mjs';
import { chipIcon, folderIcon } from './chip-icons.mjs';
import { inside } from './unpack.mjs';
import { pickSection } from './section.js';
import { Chiplet } from './families/chiplet.js';

const links = window.desk?.links;
/** Asks the app about a link. What went wrong comes back in words; `undefined` means it was said already. */
async function ask(name, ...args) {
  const r = await links.call(name, ...args).catch((e) => ({ error: e.message }));
  if (r?.error !== undefined) { if (r.error) say(r.error); return undefined; }
  return r.value;
}
let say = () => {}, B;

const isChip = (it) => it?.type === 'file' || it?.type === 'folder';

/* ---------- is it still there? ---------- */
const state = new Map(); // where a link leads → ok, gone or new
let looked = 0;
async function look(all) {
  const tos = B.S().items.filter((it) => isChip(it) && (all || !state.has(it.to))).map((it) => it.to); if (!tos.length) return;
  looked = Date.now();
  const now = await ask('check', tos); if (!now) return;
  for (const [to, s] of Object.entries(now)) state.set(to, s);
  for (const it of B.S().items) if (isChip(it)) B.els.get(it.id)?.classList.toggle('gone', state.get(it.to) === 'gone');
}

/* ---------- opening ---------- */
const at = (it) => { const r = B.els.get(it.id).getBoundingClientRect(); return [r.left + 40, r.bottom + 6]; };
async function open(it, asProject = !!it.project) {
  const { id, to } = it, how = await ask('open', to, asProject), now = B.byId(id);
  if (how === 'gone') { state.set(to, 'gone'); B.els.get(id)?.classList.add('gone'); say(`“${it.text}” is not where it was. Right-click it to find it again.`); }
  if (how === 'shown') say('Corkboard doesn’t start programs. This one is shown in its folder.');
  if (how === 'choose' && now) B.openMenu(...at(now), await programs(now, 'Which program opens this project?'));
  if (how === 'ok') { state.set(to, 'ok'); B.els.get(id)?.classList.remove('gone'); }
}
async function programs(it, heading = 'Open with') {
  const project = !!it.project, list = (await ask('programs', project)) || [], now = await ask('programFor', it.to, project);
  const ext = extOf(it.to), kind = project ? 'All projects' : ext ? `All .${ext} files` : `All files called ${title(it.to)}`;
  // A program picked by hand could be one that runs scripts, so for scripts it is only ever used for the one it was picked for.
  const pick = (id, name, own) => [{ title: name }, { label: 'Only this one', act: () => use(id, false) }, ...(own && !project && kindOf(it.to).runs ? [] : [{ label: kind, act: () => use(id, true) }])];
  const use = async (id, all) => { const n = await ask('setProgram', it.to, id, all, project); if (n === undefined || n === null) return; await open(it); tell(it.id); };
  return [{ title: heading }, ...list.map((p) => ({ label: p.name, on: p.name === now, sub: () => pick(p.id, p.name, p.own) })), null, { label: 'Another program…', sub: () => pick('other', 'Another program', true) },
    ...(project ? [] : [{ label: 'What the computer uses', on: !now, sub: () => pick(null, 'What the computer uses') }])];
}
/** Says in the hint under the pointer where a chiplet leads and what opens it. */
async function tell(id) {
  const it = B.byId(id); if (!it) return;
  const by = state.get(it.to) === 'new' ? '' : await ask('programFor', it.to, !!it.project), el = B.els.get(id);
  if (el) el.title = it.to + (by ? `\nOpens in ${by}` : '');
}

/* ---------- on the board ---------- */
function add(link, pos, more) {
  const it = { text: link.name, to: link.to, font: 'plain', ...(link.dir ? { project: !!link.project } : {}), ...more };
  linked.fit(it); state.set(link.to, 'ok');
  return B.addItem(link.dir ? 'folder' : 'file', { ...it, f: [{ id: B.uid(), k: 'pin', x: .955, y: .2, c: (Math.random() * 4) | 0 }] }, pos);
}

/* ---------- taking something out of a file ---------- */
const TAKE = { pages: 'Tear out pages…', code: 'Add a section to a code reel…', text: 'Add a section to a paper…', picture: 'Put the picture on the board', drawing: 'Put the drawing on the board', events: 'Put its events on the board' };
const MIME = { pdf: 'application/pdf', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', ico: 'image/x-icon' };
/** Lays something new beside a chiplet, where there is room and if possible in sight. */
function beside(chip, it) {
  const w = it.w, h = B.itemH(it), gap = 34, V = B.V(), [W, H] = B.size(), all = B.S().items.filter((o) => o.id !== it.id).map((o) => [o.x - 14, o.y - 14, o.x + o.w + 14, o.y + B.itemH(o) + 14]);
  const free = []; for (let n = 0; n < 5; n++) for (const x of [chip.x + chip.w + 80 + n * (w + gap), chip.x - 80 - w - n * (w + gap)]) for (let y = chip.y - 16, t = 0; t < 14 && y < chip.y + 1400; t++) {
    const hit = all.find(([a, b, c, d]) => x < c && x + w > a && y < d && y + h > b); if (!hit) { free.push([x, y]); break; } y = hit[3] + gap - 14;
  }
  const seen = ([x, y]) => x * V.s + V.x > 8 && (x + w) * V.s + V.x < W - 8 && y * V.s + V.y > 50 && (y + Math.min(h, 160)) * V.s + V.y < H - 100;
  const far = ([x, y]) => Math.abs(x - chip.x) + 1.2 * Math.abs(y - chip.y); free.sort((p, q) => far(p) - far(q)); // pages go side by side, small things one under the other
  [it.x, it.y] = free.find(seen) || free[0] || [chip.x + chip.w + 80, chip.y + 60]; B.refresh(it);
}
async function takeOut(it) {
  const { id, to } = it, what = inside(to), r = await ask('read', to); if (!r) return;
  if (r.error !== undefined) { if (r.error) say(r.error); return; }
  const lay = (thing, many = 1) => { const chip = B.byId(id); if (!chip) return; beside(chip, thing); if (many < 2) B.tie(chip, thing); }; // it hangs by a thread from where it came
  if (what !== 'code' && what !== 'text') {
    const name = title(to), e = extOf(to).split('.').at(-1), type = MIME[e] || (what === 'picture' || e === 'png' ? `image/${e}` : ''), chip = B.byId(id); if (!chip) return;
    const put = await B.unpack(new File([r.bytes], name, { type }), [chip.x + chip.w + 300, chip.y], { from: to }, lay).catch(() => false); // damaged, perhaps
    if (!put && what !== 'events') say(`“${name}” could not be read.`);
    return;
  }
  const part = await pickSection(B.modal, { name: title(to), text: r.text, lang: r.lang, paper: what === 'text' }); if (!part || !B.byId(id)) return;
  B.batch(() => { // what is new and its thread are one step of undo
    lay(what === 'code' ? B.addItem('code', { text: part.text, lang: r.lang, from: to, ...(part.line > 1 ? { line: part.line } : {}) }) : B.addItem('scrap', { text: part.text, from: to, font: /\.(txt|log)$/i.test(to) ? 'plain' : 'sans' }));
  });
}
async function toChip(it) {
  const { id, from } = it, link = { to: from, name: title(from) }, now = B.byId(id); if (!now) return;
  B.batch(() => { const c = add(link, [now.x + now.w / 2, now.y + 40]); B.moveYarn(now, c); B.takeOff(now.id); });
  say('Only a chiplet now. Ctrl+Z brings the paper back, with what you wrote on it.');
}
async function find(it) {
  const others = B.S().items.filter((o) => isChip(o) && state.get(o.to) === 'gone').map((o) => o.to), moved = (await ask('find', it.to, others, it.type === 'folder')) || {};
  let n = 0;
  for (const o of B.S().items) if (isChip(o) && moved[o.to]) { if (o.text === title(o.to)) o.text = title(moved[o.to]); o.to = moved[o.to]; state.set(o.to, 'ok'); linked.fit(o); B.renderItem(o); n++; }
  if (n) { B.drawYarn(); B.commit(); if (n > 1) say(`Found ${n} that had moved together.`); }
}
function menu(it) {
  const dir = it.type === 'folder', what = !dir && inside(it.to), gone = state.get(it.to) === 'gone';
  return [
    ...(gone ? [{ label: 'Find it…', act: () => find(it) }, null] : []),
    ...(dir ? [...(it.project ? [{ label: 'Open the project', act: () => open(it) }] : []), { label: 'Open in the file manager', act: () => open(it, false) }] : [{ label: 'Open', act: () => open(it) }]),
    ...(dir && !it.project ? [] : [{ label: 'Open with', sub: () => programs(it) }]),
    { label: 'Show in its folder', act: () => ask('reveal', it.to) }, null,
    ...(TAKE[what] ? [{ label: TAKE[what], act: () => B.arriving(takeOut(it)) }, null] : []),
    ...(dir ? [{ label: it.project ? 'Make it a plain folder' : 'Make it a project', act: () => linked.change(it, (i) => { i.project = !i.project; }) }]
      : it.copy ? [] : [{ label: 'Keep a copy in the board', act: async () => { const { id } = it, to = await ask('keep', it.to), now = B.byId(id); if (to && now) { state.set(to, 'ok'); linked.change(now, (i) => { i.to = to; i.copy = true; }); } } }]),
    null, { label: 'Change the words', act: () => linked.write(it) }, ...linked.iconMenu(it),
  ];
}
/** A file on this computer, or a folder: the double-click opens it with what it belongs to. */
class Linked extends Chiplet {
  narrow = 170;
  ownIcon(it) { return it.type === 'folder' ? folderIcon(it.project) : chipIcon(kindOf(it.to || it.text)); }
  more(it) { return it.copy ? '<i class="ccopy">copy</i>' : ''; }
  unnamed(it) { return title(it.to || '') || 'File'; }
  mend(it) { if (typeof it.to !== 'string') it.to = ''; super.mend(it); }
  drawn(el, it) { el.classList.toggle('gone', state.get(it.to) === 'gone'); el.title = it.to || ''; }
  open(it) { return open(it); }
  menu(it) { return menu(it); }
}
const linked = new Linked();

/** The plain chiplet. It can be given a file or a folder to open, and is a chiplet of that from then on: name, note, colour, icon and threads stay. */
class Plain extends Chiplet {
  leads(it) {
    const to = async (what, project) => { const [l] = await links.pick(what); if (l) this.change(it, (i) => { delete i.link; Object.assign(i, { type: l.dir ? 'folder' : 'file', to: l.to, ...(l.dir ? { project } : {}) }); state.set(l.to, 'ok'); }); };
    return [{ label: 'A file…', act: () => to('file') }, { label: 'A folder…', act: () => to('folder', false) }, { label: 'A project…', act: () => to('folder', true) }];
  }
}

export function initChips(board) {
  B = board; say = board.toast; Object.assign(board.types, { file: linked, folder: linked, chiplet: new Plain() });
  board.onMenu((it) => (it.from && !isChip(it) && it.type !== 'code' && !board.S().items.some((o) => isChip(o) && o.to === it.from) ? [{ label: 'Make it a chiplet', act: () => toChip(it) }] : []));
  const pick = async (what, more) => { let n = 0; for (const l of await links.pick(what)) { const [x, y] = board.toWorld(innerWidth / 2, innerHeight / 2 - 60); add(l, [x + n * 26, y + n++ * 84], more); } };
  board.addMenu('file', () => [{ label: 'File as a chiplet…', act: () => pick('file') }, { label: 'Folder…', act: () => pick('folder', { project: false }) }, { label: 'Project folder…', act: () => pick('folder', { project: true }) }]);
  board.onReset(() => look(false));
  addEventListener('focus', () => { if (Date.now() - looked > 4000) look(true); }); // back from the file manager, perhaps
  board.onSelect((it) => { if (isChip(it)) tell(it.id); });
  return {
    /** What was dropped, as a link: { to, name, dir?, project? }, or null when it has no place on this computer. */
    link: async (file) => (await links.dropped([file]).catch(() => []))[0] || null,
    add, start: () => look(true),
    /** A new plain one, with the cursor in its first field; `link`: it asks for a web address too. */
    make(link = false) { const it = B.quietly(() => B.addItem('chiplet', { f: [{ id: B.uid(), k: 'pin', x: .955, y: .24, c: (Math.random() * 4) | 0 }] })); B.kind(it).write(it, { link }); return it; },
  };
}
