// File and folder chiplets: they say that something exists, take pins and threads, and open it on a double-click.
import { kindOf, extOf, title } from './kinds.mjs';
import { chipIcon, folderIcon } from './chip-icons.mjs';
import { esc } from './mode.js';

export const NOTE_MAX = 40;
const links = window.desk?.links;
/** Asks the app about a link. What went wrong comes back in words; `undefined` means it was said already. */
async function ask(name, ...args) {
  const r = await links.call(name, ...args).catch((e) => ({ error: e.message }));
  if (r?.error !== undefined) { if (r.error) say(r.error); return undefined; }
  return r.value;
}
let say = () => {}, B;

const pen = document.createElement('canvas').getContext('2d');
export const wide = (text, font) => { pen.font = font; return pen.measureText(text).width; };
/** Makes a chiplet as wide as what is written on it. */
function fit(it) {
  const name = wide(it.text, it.font === 'mono' ? '700 16px "JetBrains Mono"' : '700 17.5px "Courier Prime"'), note = wide(it.note || '', '15px Excalifont');
  const [min, beside] = it.type === 'chiplet' ? [130, 66] : [170, 108];
  it.w = Math.round(Math.min(440, Math.max(min, beside + Math.max(name, note))));
}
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
  fit(it); state.set(link.to, 'ok');
  return B.addItem(link.dir ? 'folder' : 'file', { ...it, f: [{ id: B.uid(), k: 'pin', x: .955, y: .2, c: (Math.random() * 4) | 0 }] }, pos);
}
const change = (it, fn) => { fn(it); fit(it); B.refresh(it); B.commit(); };
const write = {
  name: (it) => B.fillLine(it, B.els.get(it.id).querySelector('.cname'), { value: it.text, max: 200, hint: 'Name' }, (now, v) => { if (v) now.text = v; fit(now); }),
  note: (it) => B.fillLine(it, B.els.get(it.id).querySelector('.cnote'), { value: it.note, max: NOTE_MAX, hint: `Up to ${NOTE_MAX} letters` }, (now, v) => { if (v) now.note = v; else delete now.note; fit(now); }),
};
async function reel(it) {
  const { id, to } = it, r = await ask('code', to), now = B.byId(id); if (!r || !now) return;
  if (r.error !== undefined) { if (r.error) say(r.error); return; }
  B.batch(() => { // the reel and its thread are one step of undo
    const c = B.addItem('code', { text: r.text, lang: r.lang, from: to }, [now.x + now.w + 330, now.y + 20]);
    B.tie(now, c);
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
  for (const o of B.S().items) if (isChip(o) && moved[o.to]) { if (o.text === title(o.to)) o.text = title(moved[o.to]); o.to = moved[o.to]; state.set(o.to, 'ok'); fit(o); B.renderItem(o); n++; }
  if (n) { B.drawYarn(); B.commit(); if (n > 1) say(`Found ${n} that had moved together.`); }
}
function menu(it) {
  const dir = it.type === 'folder', k = kindOf(it.to), gone = state.get(it.to) === 'gone';
  return [
    ...(gone ? [{ label: 'Find it…', act: () => find(it) }, null] : []),
    ...(dir ? [...(it.project ? [{ label: 'Open the project', act: () => open(it) }] : []), { label: 'Open in the file manager', act: () => open(it, false) }] : [{ label: 'Open', act: () => open(it) }]),
    ...(dir && !it.project ? [] : [{ label: 'Open with', sub: () => programs(it) }]),
    { label: 'Show in its folder', act: () => ask('reveal', it.to) }, null,
    ...(k.lang && !dir ? [{ label: 'Extract into a code reel', act: () => reel(it) }] : []),
    ...(dir ? [{ label: it.project ? 'Make it a plain folder' : 'Make it a project', act: () => change(it, (i) => { i.project = !i.project; }) }]
      : it.copy ? [] : [{ label: 'Keep a copy in the board', act: async () => { const { id } = it, to = await ask('keep', it.to), now = B.byId(id); if (to && now) { state.set(to, 'ok'); change(now, (i) => { i.to = to; i.copy = true; }); } } }]),
    null, { label: 'Change the name', act: () => write.name(it) }, { label: it.note ? 'Change the note' : 'Write a note', act: () => write.note(it) },
  ];
}
const type = {
  mend(it) { // what was read from a file may be anything
    if (it.type !== 'chiplet' && typeof it.to !== 'string') it.to = '';
    if (typeof it.text !== 'string' || !it.text) it.text = title(it.to || '') || (it.type === 'chiplet' ? 'Chiplet' : 'File');
    if ('note' in it && typeof it.note !== 'string') { if (Number.isFinite(it.note)) it.note = String(it.note); else delete it.note; }
  },
  format: 1, tilt: 3, menu, open: (it) => open(it), least: () => 170,
  body: (it) => `<div class="chip">${it.type === 'folder' ? folderIcon(it.project) : chipIcon(kindOf(it.to || it.text))}<div><b class="cname f-${it.font === 'mono' ? 'mono' : 'plain'}">${esc(it.text)}</b><span class="cnote">${esc((it.note || '').slice(0, NOTE_MAX))}</span></div>${it.copy ? '<i class="ccopy">copy</i>' : ''}</div>`,
  bar: (it) => ['plain', 'mono'].map((f) => `<button data-act="cfont" data-v="${f}" class="f-${f}${(it.font === 'mono') === (f === 'mono') ? ' on' : ''}">${f === 'mono' ? 'Mono' : 'Plain'}</button>`).join('') + '<i class="sep"></i><button data-act="cnote">Note</button><i class="sep"></i>',
  act(it, b) {
    if (b.dataset.act === 'cfont') { change(it, (i) => { i.font = b.dataset.v; }); B.select(it.id); return true; }
    if (b.dataset.act === 'cnote') { write.note(it); return true; }
    return false;
  },
  drawn(el, it) { el.classList.toggle('gone', state.get(it.to) === 'gone'); el.title = it.to || ''; },
};

/* ---------- a plain one ---------- */
/** Only a name and a note, and nothing behind it. */
function writePlain(it, fresh) {
  const row = (cls, name, value, max, hint) => `<${cls}><input class="line" name="${name}" value="${esc(value || '')}" maxlength="${max}" placeholder="${hint}" spellcheck="false"></${cls[0]}>`;
  B.fill(it, B.els.get(it.id).querySelector('.chip > div'), row(`b class="cname f-${it.font === 'mono' ? 'mono' : 'plain'}"`, 'name', it.text, 200, 'Name') + row('i class="cnote"', 'note', it.note, NOTE_MAX, `Note, up to ${NOTE_MAX} letters`), (now, n) => {
    const [name, note] = ['name', 'note'].map((k) => n.querySelector(`[name=${k}]`).value.trim());
    if (fresh && !name && !note) return B.takeOff(now.id);
    now.text = name || now.text || note; if (note && now.text !== note) now.note = note; else delete now.note;
    fit(now);
  });
}
const plain = {
  mend: (it) => type.mend(it), format: 1, tilt: 3, def: { w: 270, font: 'plain' }, least: () => 130, bar: type.bar, act: type.act, open: (it) => writePlain(it),
  body: (it) => `<div class="chip"><div><b class="cname f-${it.font === 'mono' ? 'mono' : 'plain'}">${esc(it.text)}</b><span class="cnote">${esc((it.note || '').slice(0, NOTE_MAX))}</span></div></div>`,
  menu: (it) => [{ label: 'Change the words', act: () => writePlain(it) }],
};

export function initChips(board) {
  B = board; say = board.toast; Object.assign(board.types, { file: type, folder: type, chiplet: plain });
  board.onMenu((it) => (it.from && !isChip(it) && it.type !== 'code' ? [{ label: 'Make it a chiplet', act: () => toChip(it) }] : []));
  const pick = async (what, more) => { let n = 0; for (const l of await links.pick(what)) { const [x, y] = board.toWorld(innerWidth / 2, innerHeight / 2 - 60); add(l, [x + n * 26, y + n++ * 84], more); } };
  board.addMenu('file', () => [{ label: 'File as a chiplet…', act: () => pick('file') }, { label: 'Folder…', act: () => pick('folder', { project: false }) }, { label: 'Project folder…', act: () => pick('folder', { project: true }) }]);
  board.onReset(() => look(false));
  addEventListener('focus', () => { if (Date.now() - looked > 4000) look(true); }); // back from the file manager, perhaps
  board.onSelect((it) => { if (isChip(it)) tell(it.id); });
  return {
    /** What was dropped, as a link: { to, name, dir?, project? }, or null when it has no place on this computer. */
    link: async (file) => (await links.dropped([file]).catch(() => []))[0] || null,
    add, start: () => look(true),
    /** A new plain one, with the cursor in its name. */
    make() { const it = B.quietly(() => B.addItem('chiplet', { f: [{ id: B.uid(), k: 'pin', x: .955, y: .24, c: (Math.random() * 4) | 0 }] })); writePlain(it, true); return it; },
  };
}
