// What a board is made of. The choice is kept on the board card.
import corkUrl from './cork.svg?url';
import feltUrl from './paper/felt.webp?url';

// size: how wide a tile is on screen at 100%; colour: what shows until the picture is there
export const BACKS = {
  cork: { name: 'Cork', url: corkUrl, size: 512, colour: '#b98a5a' }, dark: { name: 'Dark cork', url: corkUrl, size: 512, colour: '#66492f', filter: 'brightness(.55) saturate(1.05)' },
  white: { name: 'White cork', url: corkUrl, size: 512, colour: '#ddd3c6', filter: 'saturate(.3) brightness(1.42)' }, felt: { name: 'Felt', url: feltUrl, size: 640, colour: '#92ab52' },
};
export const backOf = (id) => (Object.hasOwn(BACKS, id) ? id : 'cork');
const made = new Map(); // drawn once at double size, so that sliding and zooming stay smooth
/** The tile of a background as a picture address. */
export function tile(id) {
  const b = BACKS[backOf(id)];
  if (!made.has(b)) made.set(b, (async () => {
    const im = new Image(); im.src = b.url; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = b.size * 2;
    const g = c.getContext('2d'); if (b.filter) g.filter = b.filter; g.drawImage(im, 0, 0, c.width, c.height);
    return URL.createObjectURL(await new Promise((r) => c.toBlob(r)));
  })().catch(() => { made.delete(b); return b.url; }));
  return made.get(b);
}
