// One value says who is in charge of keys, paste, drop, wheel and pointer:
//   board             the ordinary board
//   drawing           a sheet is open for drawing
//   presenting-setup  arranging looks
//   showing           a presentation is running
let now = 'board', frozen = false;
const subs = [];
export const mode = () => now;
export const onMode = (fn) => { subs.push(fn); };
export function setMode(next) {
  if (next === now) return;
  const before = now;
  now = next; document.body.dataset.mode = next;
  for (const fn of subs) fn(next, before);
}
/** While the app waits to leave a board nothing may change, or it would miss the save. */
export function freeze(on) { frozen = on; document.body.inert = on; }
export const isFrozen = () => frozen;
/** Text that goes into the page as text. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A colour from a board's file, or nothing: it could also be the address of a picture. */
export const colour = (c) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '');
