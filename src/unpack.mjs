// What can be taken out of a file and put on the board, going by its name. No page in here: the desktop side uses it too.
import { extOf, kindOf, title } from './kinds.mjs';

export const REEL_MAX = 200 * 1024; // a reel is part of the board, and is read and coloured whenever it is opened
const SHOWN = /^(png|jpe?g|jfif|gif|webp|avif|bmp|svg|ico|apng)$/; // pictures the page can show
const NAMED = /^(readme|licen[cs]e|copying|authors|changelog|notice|notes|todo)$/i;
/** pages, picture, drawing, events, text, code, or nothing. */
export function inside(name) {
  const e = extOf(name), k = kindOf(name);
  if (e === 'pdf') return 'pages';
  if (SHOWN.test(e)) return 'picture';
  if (/^excalidraw(\.(png|svg))?$/.test(e)) return 'drawing'; // Excalidraw can keep the drawing inside a picture
  if (e === 'ics' || e === 'vcs') return 'events';
  if (e === 'msg') return ''; // Outlook's mails count as text, but are not written in it
  if ((k.type === 'text' && (!k.lang || /^(markdown|plaintext)$/.test(k.lang))) || (!e && NAMED.test(title(name)))) return 'text';
  return k.lang ? 'code' : '';
}
