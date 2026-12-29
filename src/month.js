// The glass month sheet: a day is typed ("9 jan", "friday") or picked.
import { today, parseDay, month, moveMonth, addDays, long, isDay } from './days.mjs';
import { esc } from './mode.js';

const full = (day) => long(day, ''); // always with its year, so that reading it back gives the same day
let open = null; // { box, day, shown, pick, close }

export const closeMonth = () => open?.close();
function draw() {
  const { box, shown, day } = open, m = month(shown), now = today();
  box.querySelector('.msheet').innerHTML = `<header><button data-go="-1" aria-label="The month before">‹</button><b>${m.title}</b><button data-go="1" aria-label="The next month">›</button></header>
    <div class="mdays">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => `<i>${d}</i>`).join('')}${m.days.map((d) => `<button data-day="${d}" class="${+d.slice(5, 7) === m.month ? '' : 'out'}${d === now ? ' now' : ''}${d === day ? ' on' : ''}">${+d.slice(8)}</button>`).join('')}</div>`;
}
/** Shows the sheet under `rect`, or beside `paper` when that is being filled in: what comes next on it must stay in sight.
 *  `pick(day)` is told what was chosen; it is not told when the sheet just closes. */
function show(rect, day, pick, { foot = '', head = '', paper } = {}) {
  closeMonth();
  const box = document.createElement('div'); box.className = 'month glassmenu'; box.innerHTML = `${head}<div class="msheet"></div>${foot}`;
  const start = isDay(day) ? day : null, me = { box, day: start, shown: start || today(), pick, gone: null };
  me.close = () => { if (open !== me) return; open = null; box.remove(); removeEventListener('pointerdown', away, true); me.gone?.(); };
  const away = (e) => { if (!box.contains(e.target) && !me.keep?.contains(e.target)) me.close(); };
  open = me; draw(); document.body.append(box);
  const w = box.offsetWidth, h = box.offsetHeight, m = 8, side = paper && [paper.right + 14, paper.left - w - 14].find((x) => x >= m && x + w <= innerWidth - m);
  const y = side ? rect.top - 60 : rect.bottom + m + h < innerHeight - m ? rect.bottom + m : rect.top - h - m;
  box.style.left = Math.max(m, Math.min(side || rect.left, innerWidth - w - m)) + 'px'; box.style.top = Math.max(m, Math.min(y, innerHeight - h - m)) + 'px';
  box.onmousedown = (e) => { if (!e.target.closest('input')) e.preventDefault(); }; // whoever is being filled in keeps the cursor
  box.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { me.shown = moveMonth(me.shown.slice(0, 8) + '01', +b.dataset.go); draw(); } else if (b.dataset.day !== undefined) { me.close(); pick(b.dataset.day || null); }
  };
  addEventListener('pointerdown', away, true);
  return me;
}
/** Keeps the sheet on the day that is being typed. */
const follow = (me, text) => { const d = parseDay(text); if (d && open === me) { me.day = me.shown = d; draw(); } };
const STEP = { ArrowUp: -7, ArrowDown: 7 };
function step(me, e, input) { // up and down walk through the weeks while the cursor stays in the field
  if (!(e.key in STEP) && !/^Page/.test(e.key)) return false;
  e.preventDefault(); const from = parseDay(input.value) || me?.day || today();
  input.value = full(e.key in STEP ? addDays(from, STEP[e.key]) : moveMonth(from, e.key === 'PageUp' ? -1 : 1)); follow(me, input.value);
  return true;
}

/** Asks for a day: resolves to the day, to null for no day, or to undefined when it was closed. */
export function pickDay(rect, day, { none = !!day } = {}) {
  return new Promise((res) => {
    const me = show(rect, day, res, { head: `<input class="mtype" placeholder="Pick a day, or type “9 jan”" value="${isDay(day) ? esc(full(day)) : ''}" spellcheck="false">`,
      foot: `<footer><button data-day="${today()}">Today</button><button data-day="${addDays(today(), 1)}">Tomorrow</button>${none ? '<button data-day="">No day</button>' : ''}</footer>` });
    me.gone = () => setTimeout(() => res(undefined)); // after a pick, which has answered already
    const input = me.box.querySelector('input'); input.focus({ preventScroll: true }); input.select();
    input.oninput = () => { input.classList.remove('bad'); follow(me, input.value); };
    input.onkeydown = (e) => {
      e.stopPropagation(); if (e.isComposing || step(me, e, input)) return;
      if (e.key === 'Escape') me.close();
      if (e.key === 'Enter') { const d = parseDay(input.value); if (d) { me.close(); res(d); } else if (!input.value.trim()) me.close(); else input.classList.add('bad'); }
    };
  });
}
/** Gives a field on a paper the sheet beside it for as long as the cursor is in there. */
export function dayField(input, day) {
  input.value = isDay(day) ? full(day) : ''; let me = null;
  const begin = () => { input.select(); me = show(input.getBoundingClientRect(), parseDay(input.value), (d) => { input.value = full(d); input.dispatchEvent(new Event('picked')); }, { paper: input.closest('.item').getBoundingClientRect() }); me.keep = input; };
  input.addEventListener('focus', begin); if (document.activeElement === input) begin();
  input.addEventListener('blur', () => me?.close());
  input.addEventListener('input', () => follow(me, input.value));
  input.addEventListener('keydown', (e) => { if (me) step(me, e, input); });
}
addEventListener('resize', closeMonth);
addEventListener('wheel', (e) => { if (open && !open.box.contains(e.target)) closeMonth(); }, { capture: true, passive: true });
