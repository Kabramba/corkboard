// Asks the reader of calendars, and gives up on a calendar that takes it too long.
const PATIENCE = 20000, waiting = new Map();
let worker = null, n = 0, rest = 0;
function stop(why) { worker?.terminate(); worker = null; clearTimeout(rest); for (const w of waiting.values()) { clearTimeout(w.t); w.no(new Error(why)); } waiting.clear(); }
function ask(what) {
  clearTimeout(rest);
  if (!worker) {
    worker = new Worker(new URL('./ics.worker.js', import.meta.url), { type: 'module' });
    worker.onerror = () => stop('This calendar can’t be read.');
    worker.onmessage = ({ data: d }) => {
      const w = waiting.get(d.n); if (!w) return;
      clearTimeout(w.t); waiting.delete(d.n); if (d.error) w.no(new Error(d.error)); else w.yes(d.value);
      if (!waiting.size) rest = setTimeout(() => stop(''), 30000); // it takes memory only while it has work
    };
  }
  return new Promise((yes, no) => { waiting.set(++n, { yes, no, t: setTimeout(() => stop('This calendar takes too long to read.'), PATIENCE) }); worker.postMessage({ n, ...what }); });
}
/** The events of a calendar file, as cards. */
export const readFile = (text) => ask({ file: true, text });
/** Everything in a calendar, with the next time of each series from a day on: { name, events }. */
export const readAll = (text, from) => ask({ text, from });
