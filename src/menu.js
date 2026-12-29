// The one glass menu: right-click on a paper or on a button of the bar.
//   { label, hint?, icon?, on?, off?, act }   something to do          { title }        a heading
//   { label, sub: () => entries }             opens in its place       { tiles: [...] } a row of pictures: { label, css, on, act }
//   null                                      a line
import { esc } from './mode.js';

let box = null, before = null, list = [];

export const menuOpen = () => !!box;
export function closeMenu() {
  if (!box) return;
  const held = box.contains(document.activeElement);
  box.remove(); box = null; list = [];
  if (held && before?.isConnected) before.focus(); // whoever was typing goes on typing
  before = null;
}
function draw(entries) {
  list = entries;
  box.innerHTML = entries.map((e, n) => {
    if (!e) return '<hr>';
    if (e.title) return `<h5>${esc(e.title)}</h5>`;
    if (e.tiles) return `<div class="tiles">${e.tiles.map((t, m) => `<button role="menuitemradio" aria-checked="${!!t.on}" data-n="${n}" data-m="${m}"${t.on ? ' class="on"' : ''}><i style="${esc(t.css)}"></i>${esc(t.label)}</button>`).join('')}</div>`;
    return `<button role="menuitem" data-n="${n}"${e.off ? ' disabled' : ''}>${e.icon || ''}<span>${esc(e.label)}</span>${e.on ? '<b>✓</b>' : ''}${e.sub ? '<b>›</b>' : ''}${e.hint ? `<small>${esc(e.hint)}</small>` : ''}</button>`;
  }).join('');
}
/** Opens at a point of the window; `up` for a button of the bar, which has the room above it. */
export function openMenu(x, y, entries, { up = false } = {}) {
  closeMenu();
  before = document.activeElement;
  box = document.createElement('div'); box.className = 'glassmenu'; box.setAttribute('role', 'menu');
  draw(entries); document.body.append(box);
  const fit = () => {
    if (!box) return;
    const w = box.offsetWidth, h = box.offsetHeight, m = 8;
    box.style.left = Math.max(m, Math.min(up ? x - w / 2 : x, innerWidth - w - m)) + 'px';
    box.style.top = Math.max(m, up || y + h > innerHeight - m ? y - h : y) + 'px';
  };
  fit();
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const entry = list[b.dataset.n], it = b.dataset.m ? entry.tiles[b.dataset.m] : entry, here = box;
    if (it.sub) { const next = await it.sub(); if (box === here && next) { draw(next); fit(); focus(0); } return; }
    closeMenu(); it.act?.();
  };
  box.oncontextmenu = (e) => e.preventDefault();
  box.onmousemove = (e) => e.target.closest('button')?.focus({ preventScroll: true });
  box.focus();
}
const buttons = () => [...box.querySelectorAll('button:not(:disabled)')];
function focus(i) { const all = buttons(); all[(i + all.length) % all.length]?.focus(); }
addEventListener('keydown', (e) => {
  if (!box) return;
  const at = buttons().indexOf(document.activeElement), step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (step) focus(at < 0 && step < 0 ? -1 : at + step);
  else if (e.key === 'Escape' || e.key === 'Tab') closeMenu();
  else if (e.key === 'Enter' || e.key === ' ') { if (at < 0) return closeMenu(); buttons()[at].click(); }
  else closeMenu(); // any other key was meant for the board
  if (step || ['Escape', 'Tab', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener('pointerdown', (e) => { if (box && !box.contains(e.target)) closeMenu(); }, true);
addEventListener('wheel', () => closeMenu(), { capture: true, passive: true });
addEventListener('blur', () => closeMenu());
addEventListener('resize', () => closeMenu());
