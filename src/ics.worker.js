// Calendars are read beside the page, so that a big or a mean one never holds up the board.
import { readCalendar, readIcs } from './ics.mjs';
onmessage = ({ data: { n, file, text, from } }) => { try { postMessage({ n, value: file ? readIcs(text) : readCalendar(text, from) }); } catch (e) { postMessage({ n, error: e.message }); } };
