// Calendars are read beside the page, so that a big or a mean one never holds up the board.
import { readCalendar, readIcs } from './ics.mjs';
onmessage = ({ data: { n, file, text, day, time, skip } }) => {
  try { postMessage({ n, value: file ? readIcs(text) : readCalendar(text, day, time, { skip, tell: (at) => postMessage({ at }) }) }); } catch (e) { postMessage({ n, error: e.message }); }
};
