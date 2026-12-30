// The board card: the board's name in the biggest letters there are, and by a right-click everything there is to set about the board.
// Every board has exactly one. Its text is the name of the board; `named` is the name of the folder it was given for, so that a folder
// that was renamed somewhere else is noticed and wins.
import { BACKS, backOf, tile } from './backs.js';
import { wide } from './families/item.js';
import { Card } from './families/card.js';
import { esc } from './mode.js';

const W = 760, H = 200, desk = window.desk;
let B, showing = '';
const card = () => B.S().items.find((i) => i.type === 'board' && !B.strange(i));
const folder = (dir) => String(dir).split(/[\\/]/).filter(Boolean).at(-1) || 'Corkboard';
/** One line, as big as it goes. */
const size = (it) => { const full = wide(it.text || ' ', '700 82px Lora') * .985, room = W * .9; return Math.max(24, 82 * Math.min(1, room / full)) / W; };

function show() { // the background: part of the board, so undo brings it back as well
  const id = backOf(card()?.back); if (id === showing) return;
  showing = id; tile(id).then((url) => { if (showing === id) B.setBack(url, BACKS[id]); });
}
/** Gives the board another name: on the card, in the list, and its folder. Not a step of undo, as the folder would not follow one back. */
export async function rename(name) {
  const it = card(), text = name.trim().slice(0, 80); if (!it) return false; // a newer Corkboard looks after it
  if (!text) return true;
  const mine = (i) => i.type === 'board' && i.id === it.id;
  if (text !== it.text) { B.amend(mine, (i) => { i.text = text; }); B.refresh(card()); }
  const r = await B.retitle(text); if (!r) return true; // also when only the folder still has to follow
  B.amend(mine, (i) => { i.named = folder(r.dir); }); B.rename(r);
  if (r.kept) B.toast(`The board is called “${text}” now. Its folder kept its old name: ${r.kept}`);
  return true;
}
async function picture() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'boardpic'; inp.hidden = true; document.body.append(inp);
  inp.oncancel = () => inp.remove();
  inp.onchange = async () => {
    const file = inp.files[0]; inp.remove(); if (!file) return;
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try {
      await im.decode(); const k = Math.min(1, 1600 / im.width), c = document.createElement('canvas'), ar = H / W; // only the part that shows
      c.width = Math.round(im.width * k); c.height = Math.round(Math.min(im.height * k, c.width * Math.max(ar, .45)));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, (c.height - im.height * k) / 2, im.width * k, im.height * k);
      const p = await B.putAsset(c), it = card(); if (!p) return B.toast('The picture couldn’t be saved.');
      if (it) { it.pic = p.asset; B.refresh(it); B.commit(); }
    } catch { B.toast('This picture can’t be read.'); } finally { URL.revokeObjectURL(url); }
  };
  inp.click();
}
const write = (it) => B.fillLine(it, B.els.get(it.id).querySelector('h1'), { value: it.text, max: 80, hint: 'The name of this board' }, (i, v, left) => { if (v && !left) B.arriving(new Promise((r) => setTimeout(r)).then(() => rename(v))); }); // the board is not left before that is done
const set = (fn) => { const it = card(); if (!it) return; fn(it); B.refresh(it); B.commit(); show(); };
const ICON = (d) => `<svg viewBox="0 0 26 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

class BoardCard extends Card {
  mend(it) { if (typeof it.text !== 'string') it.text = ''; if ('pic' in it && typeof it.pic !== 'string') delete it.pic; }
  tilt = 0; fixed = true; def = { w: W, back: 'cork' };
  body(it) { return `<div class="bcard">${it.pic ? `<img draggable="false" src="${esc(B.assetSrc(it.pic))}" alt="">` : ''}<h1 style="font-size:calc(var(--w) * ${size(it).toFixed(4)})">${esc(it.text)}</h1></div>`; }
  open(it) { write(it); }
  async menu(it) {
    const now = backOf(it.back), css = await Promise.all(Object.keys(BACKS).map(async (id) => `background-image:url(${await tile(id)});background-color:${BACKS[id].colour}`));
    return [{ label: 'Change the name', icon: ICON('M4 16l1-4L16 2l3 3L8 15ZM13 17h9'), act: () => write(card()) },
      { label: it.pic ? 'Another picture behind it' : 'Picture behind it', icon: ICON('M3 3H23V17H3ZM3 14l6-5 4 4 3-2 7 5M17 7.5h.01'), act: picture }, ...(it.pic ? [{ label: 'Take the picture away', icon: ICON('M3 3H23V17H3ZM9.5 7l7 6M16.5 7l-7 6'), act: () => set((i) => { delete i.pic; }) }] : []),
      null, { title: 'Background' }, { tiles: Object.entries(BACKS).map(([id, b], n) => ({ label: b.name, css: css[n], on: id === now, act: () => set((i) => { i.back = id; }) })) }];
  }
}

export function initBoardCard(board) {
  B = board; board.types.board = new BoardCard();
  setTimeout(async () => { for (const id of Object.keys(BACKS)) { await tile(id); await new Promise((r) => (window.requestIdleCallback || setTimeout)(r)); } }, 4000); // so that its menu opens at once
  board.onReset(show); board.onCommit(show);
  return {
    rename,
    /** Sees to it that a board has its one card, before it is drawn. Says whether it had to be made. */
    ensure(S, dir, called) {
      const name = folder(dir), all = S.items.filter((i) => i.type === 'board'), mine = all.filter((i) => !B.strange(i));
      for (const extra of all.length > mine.length ? mine : mine.slice(1)) { extra.type = 'card'; extra.text = `# ${extra.text}`; delete extra.format; Object.assign(extra, { font: 'serif', fs: 19, c: '#c9493b' }); }
      if (all.length > mine.length) return false; // a newer Corkboard looks after it
      const it = mine[0];
      if (it) { if (it.named !== name) { it.text = name; it.named = name; } return false; }
      const box = S.items.reduce((b, i) => [Math.min(b[0], i.x), Math.min(b[1], i.y), Math.max(b[2], i.x + i.w)], [Infinity, Infinity, -Infinity]), some = S.items.length > 0, w = some ? W : Math.min(W, innerWidth - 60);
      const at = some ? [(box[0] + box[2]) / 2 - W / 2, box[1] - H - 110] : B.toWorld((innerWidth - w) / 2, innerHeight / 2 - 150 - H * w / W); // on a new board, above the welcome papers
      S.items.push({ id: B.uid(), type: 'board', format: 1, text: called || name, named: name, x: Math.round(at[0]), y: Math.round(at[1]), w, rot: 0, z: 1, seed: 1, back: 'cork', f: [{ id: B.uid(), k: 'pin', x: .03, y: .11, c: 0 }, { id: B.uid(), k: 'pin', x: .97, y: .11, c: 0 }] });
      return some;
    },
  };
}
