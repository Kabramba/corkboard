// Everything on the board belongs to one of five families: sticky notes, title cards, paper, chiplets and diagrams. A family is a class, a kind of
// thing (to-do, code reel, butter paper…) is a class that extends its family, and there is one object of each kind. The things themselves are plain
// data, because boards are saved, undone and shared as such: every method is handed the thing it is about.
import { esc } from '../mode.js';
import { hueOf } from '../hues.mjs';

export let B = null; // the board, see `board` in main.js
export const connect = (board) => { B = board; };

export const FONTS = { sans: 'Sans', hand: 'Hand', serif: 'Serif', plain: 'Plain', mono: 'Mono' };
const pen = globalThis.document?.createElement('canvas').getContext('2d');
/** How wide words are, in board pixels. */
export const wide = (text, font) => { pen.font = font; return pen.measureText(text).width; };

/** What is written, or a faint word for what is still missing. A thing that was left blank stays where it is, and this says what goes there. */
export const said = (text, missing) => (text ? esc(text) : `<span class="empty">${missing}</span>`);

/* ---------- parts of the bar over a chosen thing ---------- */
export const SEP = '<i class="sep"></i>';
/** A row of colours. They all work the same way, see `col` in main.js. */
export const colours = (list, now) => list.map((c) => `<button class="swatch${c === now ? ' on' : ''}" data-act="col" data-v="${c}" style="--c:${c}" title="${hueOf(c).replace(/^./, (l) => l.toUpperCase()) || 'Colour'}"></button>`).join('') + SEP;
export const fonts = (now) => Object.entries(FONTS).map(([k, n]) => `<button data-act="font" data-v="${k}" class="f-${k}${now === k ? ' on' : ''}">${n}</button>`).join('') + SEP;
export const sizes = `<button data-act="fs" data-v="0.88" title="Smaller text">A−</button><button data-act="fs" data-v="1.14" title="Bigger text">A+</button>${SEP}`;
/** A photo or a page: a picture that fills its paper. */
export const picture = (it) => `<img draggable="false" src="${esc(B.assetSrc(it.asset))}" style="aspect-ratio:${1 / (+it.ar || 1)}">`;

export class Item {
  family = 'item';
  format = 1;        // highest version of it this app understands
  def = {};          // what a new one starts with
  tilt = 6;          // how crooked a new one lands, in degrees
  pinned = true;     // a new one comes with a pin
  strews = false;    // a copy lands at an angle of its own
  writes = false;    // a double-click writes on it, in place
  hint = 'Write… (Markdown works)';
  grows = false;     // its writing gets bigger with it
  clings = false;    // without a pin it sticks to the paper beneath it
  sticksTo = false;  // such things stick to it
  fixed = false;     // it cannot be removed or copied

  /** Which kind it is, where one type of data stands for two. */
  as() { return this; }
  /** Puts one right that was read from a file: there may be anything in it. */
  mend() {}
  /** HTML for its face. */
  body() { return ''; }
  /** Extra class names, and the shape of its edges. */
  cls() { return ''; }
  clip() { return ''; }
  /** After it has been put on the board. */
  drawn() {}
  /** Its own buttons in the bar, and what they do: true when it was one of its own. */
  bar() { return ''; }
  act() { return false; }
  /** What a right-click offers. */
  menu() { return []; }
  /** How narrow it may be made, and its own way of resizing: true when it has one. */
  least() { return 70; }
  resize() { return false; }
  /** A press that it uses itself, and a click that was not a drag. */
  press() { return false; }
  tap() {}
  /** It is no longer the chosen one; a fresh copy of it; what is written on it changed, or the size or the font of it. */
  left() {}
  copied() {}
  wrote() {}
  /** A new yarn was tied to it, at y[end]. */
  tied() {}
  /** True: it travels with the paper it covers most, and that paper cannot be turned beneath it. */
  belongs() { return false; }
  // Only some kinds have these:
  //   open(it, e)    what a double-click does, instead of writing
  //   height(it)     its height, when that is stored and not measured
  //   page(it, el)   a page of its own to write on -> { ta, fit, key }
}
