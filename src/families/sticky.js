// Sticky notes: the big one, always square and as big as wanted, and the mini, of any shape but small, down to a strip with one line on it.
import { B, Item, SEP, colours, fonts, sizes, wide } from './item.js';
import { writing } from '../markdown.js';
import { shade, shades } from '../hues.mjs';

const BIG = 220; // how wide and high a new sticky is
const FACE = { sans: '"Inter Variable"', hand: 'Excalifont', serif: 'Lora', plain: '"Courier Prime"', mono: '"JetBrains Mono"' };

export class Sticky extends Item {
  shades = shades('sticky'); family = 'sticky'; def = { w: BIG, font: 'hand', fs: 20, c: this.shades[0] }; pinned = false; strews = true; writes = true; grows = true; clings = true;
  body(it) { return writing(it); }
  bar(it) { return fonts(it.font) + sizes + colours(this.shades, it.c); }
  /** Cut paper is never quite straight: the right and the lower edge wave a little. */
  clip(it) {
    const N = 16, wave = (i) => (1.6 + 1.6 * Math.sin((i / N) * 9 + it.seed)).toFixed(1), at = (i) => ((i / N) * 100).toFixed(1), run = [...Array(N).keys()];
    return `polygon(0 0,100% 0,${run.map((i) => `calc(100% - ${wave(i)}px) ${at(i)}%`)},${run.map((i) => `${at(N - i)}% calc(100% - ${wave(i)}px)`)},0 100%)`;
  }
}

const LEAD = 1.2, STRIP = 10, SMALL = 7; // height of a line of a mini; what is above and below it on a strip; the smallest letters
export const MOST = Math.round(.8 * BIG); // a mini is never wider or higher than this
const line = (it) => Math.round(it.fs * LEAD + STRIP);
const isStrip = (it) => it.h > 0 && it.h < it.fs * LEAD * 2 + STRIP;
let probe = null;
/** How high the words need a mini to be, at the width and the size it has now. */
function needs(it, text) {
  if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'visibility:hidden;--h:0px'; probe.innerHTML = '<div class="paper"><div></div></div>'; }
  const c = probe.firstChild.firstChild; probe.className = `item of-sticky mini${isStrip(it) ? ' strip' : ''}`; c.className = `content md f-${Object.hasOwn(FACE, it.font) ? it.font : 'hand'}`; c.innerHTML = writing({ ...it, text });
  probe.style.width = it.w + 'px'; probe.style.setProperty('--fs', it.fs + 'px'); document.body.append(probe);
  const h = probe.offsetHeight; probe.remove(); return h;
}
/** Small and lively, in any shape up to 80% of a sticky. `h` is only there once a mini has been given a shape of its own; until then it is square.
 *  `full`: there is more on it than fits, even in the smallest letters. */
export class Mini extends Sticky {
  shades = shades('mini'); def = { w: 112, font: 'hand', fs: 14, c: this.shades[1] }; begun = null;
  mend(it) {
    if ('h' in it && !(it.h > 0)) delete it.h;
    if (it.h) { it.w = Math.min(it.w, MOST); it.h = Math.min(it.h, MOST); } // square ones from before 2.1 may be bigger: they stay until they are touched
    it.c = shade(it.c, 'mini'); // until 2.1 minis had the colours of stickies
  }
  cls(it) { return (isStrip(it) ? 'strip ' : '') + (it.full ? 'full' : ''); }
  drawn(el, it) { if (it.h) el.style.setProperty('--h', it.h + 'px'); else el.style.removeProperty('--h'); }
  least() { return 40; }
  bar(it) { return `<button data-act="shape">${isStrip(it) ? 'Square' : 'Strip'}</button>${SEP}${super.bar(it)}`; }
  act(it, b) {
    if (b.dataset.act !== 'shape') return false;
    if (isStrip(it)) { delete it.h; it.w = Math.max(it.fs * 8, 70); } else { it.h = line(it); it.w = 0; }
    it.w = Math.min(it.w, MOST); this.wrote(it); B.refresh(it); B.buildBar(); B.commit(); return true;
  }
  /** Any shape. The words keep their size as long as they fit. With Shift it keeps its shape, and the words grow with it. */
  resize(e, it, el) {
    const a = (it.rot * Math.PI) / 180, s = B.V().s, w0 = it.w, h0 = el.offsetHeight, fs0 = it.fs, had = it.h, { clientX: X, clientY: Y } = e, within = (v, least) => Math.max(least, Math.min(MOST, v));
    B.drag(e, (ev) => {
      const dx = (ev.clientX - X) / s, dy = (ev.clientY - Y) / s, right = dx * Math.cos(a) + dy * Math.sin(a), down = dy * Math.cos(a) - dx * Math.sin(a);
      if (ev.shiftKey) {
        const k = Math.min(Math.max(this.least(it), w0 + right) / w0, MOST / Math.max(w0, h0));
        it.w = Math.round(w0 * k); it.fs = Math.max(SMALL, +(fs0 * k).toFixed(1)); if (had) it.h = Math.round(had * k); else delete it.h;
      } else { it.fs = fs0; it.w = Math.round(within(w0 + right, this.least(it))); it.h = Math.round(within(h0 + down, line(it))); }
      this.squeeze(it, it.text, MOST); B.refresh(it);
    }, () => B.commit());
    return true;
  }
  /** Words that do not fit get smaller. */
  squeeze(it, text, most) {
    let h = needs(it, text);
    while (h > most && it.fs > SMALL) { it.fs = Math.max(SMALL, +(it.fs * .94).toFixed(1)); h = needs(it, text); }
    if (h > most) it.full = true; else delete it.full;
  }
  /** What is written on it changed. One line stays one line as long as a strip can get longer; then the mini gets higher, wider, and at last its words
   *  get smaller. While it is written on, `text` is what it says so far, and every letter starts again from the size it had. */
  wrote(it, text) {
    const at = this.begun?.id === it.id ? this.begun : (this.begun = { id: it.id, w: it.w, fs: it.fs, most: Math.max(MOST, it.w) }), words = text ?? it.text;
    if (text === undefined) this.begun = null;
    it.w = at.w; it.fs = at.fs;
    if (isStrip(it)) {
      const longest = Math.max(...words.split('\n').map((t) => wide(t, `${it.fs}px ${FACE[it.font] || FACE.hand}`)), it.fs * 2.4);
      it.w = Math.round(Math.max(it.w, Math.min(at.most, longest + it.fs * 1.7 + 4)));
    }
    while (it.w < at.most && needs(it, words) > at.most) it.w = Math.min(at.most, it.w + 8);
    this.squeeze(it, words, at.most);
  }
}
