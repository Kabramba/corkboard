// What a board is made of, kept free of the DOM so it can be unit-tested.
const num = (v, or) => (Number.isFinite(v) ? v : or);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const newId = () => Math.random().toString(36).slice(2, 10);

/** Fills in what drawing the board needs and leaves everything else exactly as it was found, including
 *  papers and keys this version does not know: a newer Corkboard may have written them. */
export function normalize(S) {
  if (!isObj(S)) S = {};
  S.items = Array.isArray(S.items) ? S.items.filter(isObj) : [];
  S.yarns = Array.isArray(S.yarns) ? S.yarns.filter(isObj) : [];
  const seen = new Set();
  let top = 1;
  for (const it of S.items) {
    if (typeof it.id !== 'string' || !it.id || seen.has(it.id)) it.id = newId();
    seen.add(it.id);
    it.x = num(it.x, 0); it.y = num(it.y, 0); it.rot = num(it.rot, 0); it.z = num(it.z, top);
    it.w = it.w > 0 ? num(it.w, 300) : 300;
    top = Math.max(top, it.z);
    if (!Array.isArray(it.f)) it.f = [];
    if (it.f.some((f) => !isObj(f) || !f.id)) it.f = it.f.filter(isObj).map((f) => (f.id ? f : { ...f, id: newId() }));
    if (it.text === undefined || it.text === null) it.text = '';
  }
  return S;
}

/** True when there is something to open: papers, or anything else a newer version put on the board. */
export function hasContent(S) {
  if (!isObj(S)) return false;
  if (Array.isArray(S.items) && S.items.length) return true;
  return Object.entries(S).some(([k, v]) => k !== 'items' && k !== 'yarns' && v && (typeof v !== 'object' || Object.keys(v).length > 0));
}

/** Yarn goes only when its paper or its pin is taken away by hand. */
export const withoutYarn = (yarns, id, pin) => yarns.filter((y) => ![y.a, y.b].some((e) => e?.[0] === id && (pin === undefined || e[1] === pin)));

/** The cards on a timeline. A card is on it when a yarn runs from the card to its own point there, [timeline, card];
 *  any other yarn to that point is just a thread. Nothing else is stored, so a point cannot exist without its card. */
export function membersOf(yarns, line) {
  const on = new Set();
  for (const { a, b } of yarns) for (const [p, q] of [[a, b], [b, a]]) if (p?.[0] === line && q?.[0] && p[1] === q[0]) on.add(q[0]);
  return [...on];
}

/** Drops the yarn that other papers had tied to a point which is gone. */
export function withoutDead({ items, yarns }) {
  const alive = new Map();
  for (const it of items) if (it.type === 'timeline' && (it.format ?? 1) <= 1) alive.set(it.id, new Set([...it.f.map((f) => f.id), ...membersOf(yarns, it.id)]));
  const dead = (end) => alive.has(end?.[0]) && !alive.get(end[0]).has(end[1]);
  return yarns.some((y) => dead(y.a) || dead(y.b)) ? yarns.filter((y) => !dead(y.a) && !dead(y.b)) : yarns;
}
