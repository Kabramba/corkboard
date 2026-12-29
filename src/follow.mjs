// How a board follows a calendar. Once a card is in the calendar, the calendar's version of what, when, where and with whom counts.
// Its colour, notes, place, threads and whether it is done are the board's. Nothing is ever removed.
//   card.gcal: { uid, cal, name, gone? } the event, the calendar and its nickname; null: let go of on purpose
const PART = { event: ['day', 'end', 'from', 'to', 'place', 'people', 'link', 'repeat'], task: ['day'] };
const isFor = (it) => Object.hasOwn(PART, it.type);

/** The card on this board that stands for an event of the calendar. */
export const onBoard = (items, e) => items.find((it) => it.gcal?.uid === e.uid) || items.find((it) => isFor(it) && !it.gcal && e.tags?.includes(it.id));

/** What has to change so that the board says what the calendars say: [{ id, set, drop, uid }].
 *  calendars: [{ id, name, fresh, events }], `fresh` when it was really read just now. */
export function changes(items, calendars, now) {
  const all = new Map(), tagged = new Map(), taken = new Set(items.map((it) => it.gcal?.uid)), out = [];
  for (const c of calendars) for (const e of c.events) {
    if (!all.has(e.uid)) all.set(e.uid, []); all.get(e.uid).push([c, e]);
    if (!taken.has(e.uid)) for (const t of e.tags || []) if (!tagged.has(t)) tagged.set(t, [c, e]);
  }
  for (const it of items) {
    if (!isFor(it) || it.gcal === null) continue;
    const mine = it.gcal && all.get(it.gcal.uid), hit = it.gcal ? mine?.find(([c]) => c.id === it.gcal.cal) || mine?.[0] : tagged.get(it.id);
    const set = {}, drop = [], put = (k, v) => { if (JSON.stringify(it[k]) !== JSON.stringify(v)) set[k] = v; };
    if (hit) {
      const [c, e] = hit, sent = e.tags?.includes(it.id); put('text', e.text);
      for (const k of PART[it.type]) if (e[k] !== undefined) put(k, e[k]); else if (it[k] !== undefined && !(sent && (k === 'people' || k === 'link'))) drop.push(k); // those went out in the notes
      put('gcal', { uid: e.uid, cal: c.id, name: c.name });
    } else if (it.gcal && !it.gcal.gone && (it.end || it.day) >= now && calendars.some((c) => c.id === it.gcal.cal && c.fresh)) set.gcal = { ...it.gcal, gone: true };
    if (drop.length || Object.keys(set).length) out.push({ id: it.id, set, drop, uid: it.gcal?.uid });
  }
  return out;
}
/** Carries out one of them, on the board or in a step of undo. */
export function patch(it, { set, drop, uid }) {
  if (it.gcal === null || it.gcal?.uid !== uid) return;
  Object.assign(it, set); for (const k of drop) delete it[k];
}
