// Sticky notes: the big one and the mini. A mini can have any shape, down to a strip with one line on it.
import { B, Item, SEP, colours, fonts, sizes, wide } from './item.js';
import { writing } from '../markdown.js';

const COLOURS = ['#fdf08a', '#ffb3c7', '#a9e2f5', '#b9eeb0', '#ffc98a', '#d9c2ff'];
const FACE = { sans: '"Inter Variable"', hand: 'Excalifont', serif: 'Lora', plain: '"Courier Prime"', mono: '"JetBrains Mono"' };

export class Sticky extends Item {
  family = 'sticky'; def = { w: 220, font: 'hand', fs: 20, c: COLOURS[0] }; pinned = false; strews = true; writes = true; grows = true; clings = true;
  body(it) { return writing(it); }
  bar(it) { return fonts(it.font) + sizes + colours(COLOURS, it.c); }
  /** Cut paper is never quite straight: the right and the lower edge wave a little. */
  clip(it) {
    const N = 16, wave = (i) => (1.6 + 1.6 * Math.sin((i / N) * 9 + it.seed)).toFixed(1), at = (i) => ((i / N) * 100).toFixed(1), run = [...Array(N).keys()];
    return `polygon(0 0,100% 0,${run.map((i) => `calc(100% - ${wave(i)}px) ${at(i)}%`)},${run.map((i) => `${at(N - i)}% calc(100% - ${wave(i)}px)`)},0 100%)`;
  }
}

const LEAD = 1.2, STRIP = 10; // height of a line of a mini, and what is above and below it on a strip
const line = (it) => Math.round(it.fs * LEAD + STRIP);
/** `h` is only there once a mini has been given a shape of its own; until then it is square. */
export class Mini extends Sticky {
  def = { w: 112, font: 'hand', fs: 14, c: COLOURS[1] };
  mend(it) { if ('h' in it && !(it.h > 0 && it.h < 5000)) delete it.h; }
  strip(it) { return it.h > 0 && it.h < it.fs * LEAD * 2 + STRIP; }
  cls(it) { return this.strip(it) ? 'strip' : ''; }
  drawn(el, it) { if (it.h) el.style.setProperty('--h', it.h + 'px'); else el.style.removeProperty('--h'); }
  least() { return 40; }
  bar(it) { return `<button data-act="shape">${this.strip(it) ? 'Square' : 'Strip'}</button>${SEP}${super.bar(it)}`; }
  act(it, b) {
    if (b.dataset.act !== 'shape') return false;
    if (this.strip(it)) { delete it.h; it.w = Math.max(it.fs * 8, 70); } else { it.h = line(it); it.w = 0; this.wrote(it); }
    B.refresh(it); B.buildBar(); B.commit(); return true;
  }
  /** Any shape, and the words keep their size. With Shift it keeps its shape, and the words grow with it. */
  resize(e, it, el) {
    const a = (it.rot * Math.PI) / 180, s = B.V().s, w0 = it.w, h0 = el.offsetHeight, fs0 = it.fs, had = it.h, { clientX: X, clientY: Y } = e;
    B.drag(e, (ev) => {
      const dx = (ev.clientX - X) / s, dy = (ev.clientY - Y) / s, right = dx * Math.cos(a) + dy * Math.sin(a), down = dy * Math.cos(a) - dx * Math.sin(a);
      it.w = Math.round(Math.max(this.least(it), Math.min(2400, w0 + right)));
      if (ev.shiftKey) { it.fs = +(fs0 * (it.w / w0)).toFixed(1); if (had) it.h = Math.round(had * (it.w / w0)); else delete it.h; } else { it.fs = fs0; it.h = Math.round(Math.max(line(it), Math.min(2400, h0 + down))); }
      B.refresh(it);
    }, () => B.commit());
    return true;
  }
  /** One line stays one line: a strip gets longer with what is written on it. */
  wrote(it, text = it.text) {
    if (!this.strip(it)) return;
    const longest = Math.max(...text.split('\n').map((t) => wide(t, `${it.fs}px ${FACE[it.font] || FACE.hand}`)), it.fs * 2.4);
    it.w = Math.round(Math.max(it.w, Math.min(900, longest + it.fs * 1.7 + 4)));
  }
}
