// How a board follows a calendar. Once a card is in the calendar, the calendar's version of what, when, where and with whom counts.
// Its colour, notes, place, threads and whether it is done are the board's. Nothing is ever removed.
//   card.gcal: { uid, cal, name, gone? } the event, the calendar and its nickname; null: let go of on purpose
const PART = { event: ['day', 'end', 'from', 'to', 'place', 'people', 'link', 'repeat'], task: ['day'] };
const isFor = (it) => Object.hasOwn(PART, it.type);

/** The card on this board that stands for an event of the calendar. One that was let go of stands for itself. */
export const onBoard = (items, e) => items.find((it) => it.gcal?.uid === e.uid) || items.find((it) => isFor(it) && it.gcal === undefined && e.tags?.includes(it.id));

/** When "this and following" is changed, Google ends a series and goes on with another one: name@… and then name_R20270118T090000@… */
const rootOf = (uid) => uid.replace(/_R\d{8}(T\d{6}Z?)?(?=@|$)/, '');

/** What has to change so that the board says what the calendars say: [{ id, set, drop, uid }].
 *  calendars: [{ id, name, fresh, events }], `fresh` when it was really read just now. */
export function changes(items, calendars, now) {
  const all = new Map(), tagged = new Map(), roots = new Map(), taken = new Set(items.map((it) => it.gcal?.uid)), out = [];
  const into = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  for (const c of calendars) for (const e of c.events) {
    into(all, e.uid, [c, e]); if (e.repeat) into(roots, rootOf(e.uid), [c, e]);
    if (!taken.has(e.uid)) for (const t of e.tags || []) if (!tagged.has(t)) tagged.set(t, [c, e]);
  }
  for (const it of items) {
    if (!isFor(it) || it.gcal === null) continue;
    const own = calendars.find((c) => c.id === it.gcal?.cal), mine = it.gcal && all.get(it.gcal.uid);
    let hit = it.gcal ? mine?.find(([c]) => c === own) || (own && !own.fresh ? null : mine?.[0]) : tagged.get(it.id);
    if (it.gcal && hit?.[1].repeat && hit[1].last < now) hit = roots.get(rootOf(it.gcal.uid)).find(([c, e]) => c === hit[0] && e.last >= now && !taken.has(e.uid)) || hit;
    const set = {}, drop = [], put = (k, v) => { if (JSON.stringify(it[k]) !== JSON.stringify(v)) set[k] = v; };
    if (hit) {
      // The card may have been picked by someone else, or on another computer: then it is followed, but who is said to come and which calendar
      // it is in stay as they are. Two people would otherwise go on correcting each other.
      const [c, e] = hit, sent = e.tags?.includes(it.id), foreign = it.gcal && !own; put('text', e.text);
      for (const k of PART[it.type]) if (foreign && k === 'people') continue; else if (e[k] !== undefined) put(k, e[k]); else if (it[k] !== undefined && !(sent && (k === 'people' || k === 'link'))) drop.push(k); // those went out in the notes
      put('gcal', { uid: e.uid, ...(foreign ? { cal: it.gcal.cal, name: it.gcal.name } : { cal: c.id, name: c.name }) });
    } else if (it.gcal && !it.gcal.gone && own?.fresh && (it.repeat || (it.end || it.day) >= now)) set.gcal = { ...it.gcal, gone: true };
    if (drop.length || Object.keys(set).length) out.push({ id: it.id, set, drop, uid: it.gcal?.uid });
  }
  return out;
}
/** Carries out one of them, on the board or in a step of undo. */
export function patch(it, { set, drop, uid }) {
  if (it.gcal === null || it.gcal?.uid !== uid) return;
  Object.assign(it, set); for (const k of drop) delete it[k];
}
