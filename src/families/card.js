// Title cards: firm white cards in serif. The plain one is here; events and dates are in cards.js, the card with the board's name in boardcard.js.
import { Item, colours, fonts, sizes } from './item.js';
import { writing } from '../markdown.js';

const COLOURS = ['#c9493b', '#7a1f3d', '#d1249b', '#3f3aa8', '#17b3a8', '#e0a526', '#2e8b57', '#1d1b1a'];

/** What all of them share. */
export class Card extends Item { family = 'card'; tilt = 3; }

export class TitleCard extends Card {
  def = { w: 360, font: 'serif', fs: 19, c: COLOURS[0] }; tilt = 6; strews = true; writes = true;
  body(it) { return writing(it); }
  bar(it) { return fonts(it.font) + sizes + colours(COLOURS, it.c); }
}
