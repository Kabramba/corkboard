// The six colours of a board. Sticky notes, minis and chiplets all come in the same six, each in a shade of its own: minis the liveliest, chiplets the
// palest. Title cards, threads and pins have colours of their own. No page in here.
export const HUES = {
  yellow: { sticky: '#fdf08a', mini: '#fbe633', chiplet: '#fff6e3' },
  pink: { sticky: '#ffb3c7', mini: '#ff9bb7', chiplet: '#ffdde5' },
  blue: { sticky: '#a9e2f5', mini: '#7adaf9', chiplet: '#dbecfc' },
  green: { sticky: '#b9eeb0', mini: '#96ea88', chiplet: '#dcf2d4' },
  orange: { sticky: '#ffc98a', mini: '#ffb556', chiplet: '#ffdfbd' },
  purple: { sticky: '#d9c2ff', mini: '#cba9ff', chiplet: '#e8dcff' },
};
const find = (c) => Object.entries(HUES).find(([, h]) => Object.values(h).includes(c));
/** All six, as a sticky, a mini or a chiplet has them. */
export const shades = (who) => Object.values(HUES).map((h) => h[who]);
/** The same colour in the shade of someone else. A colour that is none of the six stays what it is. */
export const shade = (c, who) => find(c)?.[1][who] ?? c;
export const hueOf = (c) => find(c)?.[0] ?? '';
