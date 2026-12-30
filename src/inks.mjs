// Butter paper is written on with three pens, and that is all it takes. Kept free of the page so it can be unit-tested.
export const INKS = { Black: '#1e1e1e', Red: '#e03131', Blue: '#1971c2' };
/** The pen that comes closest to a colour. */
export function inkOf(c) {
  if (Object.values(INKS).includes(c)) return c;
  const m = /^#([0-9a-f]{6}|[0-9a-f]{3})/i.exec(c || ''); if (!m) return INKS.Black;
  const [r, g, b] = (m[1].length === 3 ? [...m[1]].map((x) => x + x) : m[1].match(/../g)).map((x) => parseInt(x, 16)), top = Math.max(r, g, b), low = Math.min(r, g, b);
  if (top - low < 48) return INKS.Black;
  return r === top && b < (r + low) / 2 + 40 ? INKS.Red : b >= g || b > r ? INKS.Blue : INKS.Black;
}
/** Shapes from elsewhere as they look on butter paper: in its pens, see-through, and without pictures. */
export const inked = (elements) => elements.filter((e) => e.type !== 'image').map((e) => ({ ...e, strokeColor: e.strokeColor === 'transparent' ? 'transparent' : inkOf(e.strokeColor), backgroundColor: 'transparent' }));
