// Paper: a scrap with Markdown on it, a code reel, a photo and a page torn out of a PDF. Sticky notes stick to written paper and to pages.
import { B, Item, SEP, fonts, picture, sizes } from './item.js';
import { writing } from '../markdown.js';
import { LANGUAGES, highlight, nameOf } from '../code.js';
import { commentOf, rows, typed } from '../code.mjs';
import { title } from '../kinds.mjs';
import { esc } from '../mode.js';

function rnd(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The edges of torn paper; `deep`: how deep each side is torn, in pixels: top, right, bottom, left. */
function torn(seed, deep) {
  const r = rnd(seed), N = 30, pts = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) {
    const p = ((i / N) * 100).toFixed(1), q = (100 - (i / N) * 100).toFixed(1), o = (r() * deep[s]).toFixed(1);
    pts.push([`${p}% ${o}px`, `calc(100% - ${o}px) ${p}%`, `${q}% calc(100% - ${o}px)`, `${o}px ${q}%`][s]);
  }
  return `polygon(${pts.join(',')})`;
}

/** What all paper shares: it is torn somewhere, and a copy lands at an angle of its own. */
class Sheet extends Item {
  family = 'paper'; strews = true; tears = null;
  clip(it) { return this.tears ? torn(it.seed, this.tears) : ''; }
}
export class Paper extends Sheet {
  def = { w: 340, font: 'sans', fs: 15 }; tears = [5, 5, 6, 5]; writes = true; sticksTo = true;
  body(it) { return writing(it); }
  bar(it) { return fonts(it.font) + sizes; }
}
export class Photo extends Sheet { def = { w: 300 }; body(it) { return picture(it); } }
export class PdfPage extends Sheet { def = { w: 380 }; tilt = 2; tears = [0, 0, 0, 7]; sticksTo = true; body(it) { return picture(it); } }

/* ---------- code ---------- */
const THEMES = { gray: ['Gray', '#ecebe8'], khaki: ['Khaki', '#eee3c2'] };
const themeOf = (it) => (Object.hasOwn(THEMES, it.theme) ? it.theme : 'gray');
const langOf = (it) => (typeof it.lang === 'string' ? it.lang : '');
const lines = (html) => rows(html).map((r) => `<div class="ln"><span>${r || '\u200b'}</span></div>`).join('');
/** `line`: the number of its first line, when it is a section of a longer file. */
const gutter = (text, line = 1) => `--n:${Math.max(2, String(text.split('\n').length + line - 1).length)};--before:${line - 1}`;

/** Written on like in a code editor: line numbers, colours while typing, and the usual help with indents and brackets. */
export class CodeReel extends Sheet {
  def = { w: 500, font: 'mono', fs: 12.5, theme: 'gray' }; tilt = 2; tears = [3.5, 0, 3.5, 0]; writes = true; sticksTo = true;
  mend(it) { if ('line' in it && !(Number.isInteger(it.line) && it.line > 1 && it.line < 1e7)) delete it.line; }
  cls(it) { return `reel-${themeOf(it)}`; }
  least() { return 170; }
  body(it) {
    const { html, lang } = highlight(it.text, langOf(it)), name = typeof it.from === 'string' ? title(it.from) : '';
    return `<div class="reel" style="${gutter(it.text, it.line)}"><header><b>${esc(name)}</b><i>${esc(it.text ? nameOf(lang) : '')}</i></header><div class="lnw"><div class="lns">${it.text ? lines(html) : '<div class="ln"><span class="empty">Double-click to write or paste code</span></div>'}</div></div></div>`;
  }
  /** The page to write on lies exactly over the coloured lines; only its cursor and its selection are seen. */
  page(it, el) {
    const reel = el.querySelector('.reel'), box = reel.querySelector('.lns'), label = reel.querySelector('header i'), ta = document.createElement('textarea'), set = langOf(it);
    let lang = set, later = 0;
    const here = () => { const n = ta.value.slice(0, ta.selectionEnd).split('\n').length - 1; [...box.children].forEach((r, i) => r.classList.toggle('now', i === n)); };
    const paint = () => { box.innerHTML = lines(highlight(ta.value, lang || 'plaintext').html); reel.style = gutter(ta.value, it.line); label.textContent = lang ? nameOf(lang) : ''; here(); };
    const guess = () => { if (!set) lang = highlight(ta.value).lang; paint(); };
    ta.value = it.text; reel.classList.add('typing'); box.after(ta); guess();
    for (const ev of ['selectionchange', 'keyup', 'pointerup']) ta.addEventListener(ev, here);
    return {
      ta, fit() { paint(); clearTimeout(later); if (!set) later = setTimeout(() => { if (ta.isConnected) guess(); }, 500); }, // which language it is takes too long to find out at every letter
      key(e) {
        const c = typed(ta.value, ta.selectionStart, ta.selectionEnd, e, { comment: commentOf(lang), four: /^(python|matlab|c|cpp|java|rust|arduino)$/.test(lang) }); if (!c) return;
        e.preventDefault(); ta.setSelectionRange(c.from, c.to); // through the browser, so that its own undo knows about it
        if (c.put) document.execCommand('insertText', false, c.put); else if (c.to > c.from) document.execCommand('delete');
        ta.setSelectionRange(c.a, c.b); here();
      },
    };
  }
  bar(it) { return Object.entries(THEMES).map(([k, [n, c]]) => `<button class="swatch${themeOf(it) === k ? ' on' : ''}" data-act="theme" data-v="${k}" style="--c:${c}" title="${n}"></button>`).join('') + SEP + sizes; }
  act(it, b) { if (b.dataset.act !== 'theme') return false; this.set(it, { theme: b.dataset.v }); return true; }
  set({ id }, o) { const it = B.byId(id); if (!it) return; Object.assign(it, o); B.refresh(it); B.buildBar(); B.commit(); }
  menu(it) {
    const now = langOf(it), guess = nameOf(highlight(it.text, now).lang);
    return [{ label: guess ? `Language: ${guess}` : 'Language', sub: () => [{ title: 'Language' }, { label: 'Find out by itself', on: !now, act: () => this.set(it, { lang: '' }) }, null, ...LANGUAGES().map(([id, name]) => ({ label: name, on: nameOf(now) === name, act: () => this.set(it, { lang: id }) }))] },
      null, ...Object.entries(THEMES).map(([k, [n]]) => ({ label: n, on: themeOf(it) === k, act: () => this.set(it, { theme: k }) })),
      ...(it.text ? [null, { label: 'Copy the code', act: () => navigator.clipboard.writeText(it.text).then(() => B.toast('The code is copied.'), () => {}) }] : [])];
  }
}
