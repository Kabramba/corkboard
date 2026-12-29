// Asks the reader of calendars. A repeat that can never come true keeps the reader busy for ever: it is stopped then, and started again
// without the event it was stuck on. Once can be bad luck (a computer that went to sleep), so only the second time counts.
const PATIENCE = 20000, STUCK = 4000, waiting = new Map(), stuckOn = new Map();
let worker = null, n = 0, rest = 0, watch = 0, at = ''; // at: the series that is being counted out

function stop() { worker?.terminate(); worker = null; at = ''; clearTimeout(rest); clearTimeout(watch); }
function giveUp(why) { stop(); for (const w of waiting.values()) w.no(new Error(why)); waiting.clear(); }
function mind() { clearTimeout(watch); if (waiting.size) watch = setTimeout(stuck, at ? STUCK : PATIENCE); }
function stuck() {
  if (!at) return giveUp('This calendar takes too long to read.');
  stuckOn.set(at, (stuckOn.get(at) || 0) + 1); stop();
  for (const [k, w] of waiting) send(k, w.what);
}
function hear({ data: d }) {
  if ('at' in d) { at = d.at; return mind(); }
  const w = waiting.get(d.n); waiting.delete(d.n); at = ''; mind();
  if (d.error) w?.no(new Error(d.error)); else w?.yes(d.value);
  if (!waiting.size) rest = setTimeout(stop, 30000); // it takes memory only while it has work
}
function send(k, what) {
  clearTimeout(rest);
  if (!worker) { worker = new Worker(new URL('./ics.worker.js', import.meta.url), { type: 'module' }); worker.onerror = () => giveUp('This calendar can’t be read.'); worker.onmessage = hear; }
  worker.postMessage({ n: k, ...what, skip: [...stuckOn].filter(([, times]) => times > 1).map(([uid]) => uid) }); mind();
}
const ask = (what) => new Promise((yes, no) => { waiting.set(++n, { what, yes, no }); send(n, what); });
/** The events of a calendar file, as cards. */
export const readFile = (text) => ask({ file: true, text });
/** Everything in a calendar, with the next time of each series from a moment on: { name, events }. */
export const readAll = (text, day, time) => ask({ text, day, time });
