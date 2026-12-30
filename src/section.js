// The sheet a section of a file is chosen on: its parts on the left, the file itself on the right.
import { REEL_MAX } from './unpack.mjs';
import { cut, partsOf } from './parts.mjs';
import { rows } from './code.mjs';
import { highlight } from './code.js';
import { esc } from './mode.js';

const COLOURED = 150000; // a longer file is shown in one colour, so that it is there at once
/** Resolves to { text, line }, or to null when nothing was chosen. `paper`: it becomes a paper, not a code reel. */
export function pickSection(modal, { name, text, lang, paper }) {
  const lines = text.split('\n'), parts = partsOf(text, paper && !/\.(md|markdown)$/i.test(name) ? '' : lang || (paper ? 'markdown' : '')), shown = text.length > COLOURED ? esc(text) : highlight(text, lang || (paper ? 'markdown' : 'plaintext')).html;
  const word = paper ? 'paper' : 'code reel', big = text.length > REEL_MAX, count = (n) => `${n.toLocaleString('en')} line${n === 1 ? '' : 's'}`;
  modal.innerHTML = `<div class="sheet cutout"><header>Which part of ${esc(name)}?<small>${count(lines.length)} · drag over the lines you want${parts.length ? ', or pick a part on the left' : ''}</small></header>
    <div class="cut">${parts.length ? `<nav>${parts.map((p, i) => `<button data-p="${i}" style="--in:${Math.min(p.level, 5)}" title="${esc(p.name)}"><span>${esc(p.name)}</span><i>${p.from}</i></button>`).join('')}</nav>` : ''}
    <div class="code page"><div class="reel" style="--n:${Math.max(2, String(lines.length).length)}"><div class="lns">${rows(shown).map((r, i) => `<div class="ln" data-n="${i + 1}"><span>${r || '\u200b'}</span></div>`).join('')}</div></div></div></div>
    <footer><button data-x>Cancel</button><button data-all${big ? ' disabled title="It is too long for one piece. Choose a part of it."' : ''}>All of it</button><button class="go" disabled>Add to a ${word}</button></footer></div>`;
  modal.hidden = false;
  const page = modal.querySelector('.page'), list = [...modal.querySelectorAll('.ln')], go = modal.querySelector('.go'), nav = modal.querySelector('nav'); let a = 0, b = 0, from = 0;
  const show = (x, y) => {
    for (let n = Math.min(a, b) || 1; n <= Math.max(a, b); n++) list[n - 1]?.classList.remove('in');
    a = x; b = y; const lo = Math.min(a, b), hi = Math.max(a, b); for (let n = lo; n <= hi; n++) list[n - 1]?.classList.add('in');
    const size = lines.slice(lo - 1, hi).join('\n').length; go.disabled = size > REEL_MAX || !lines.slice(lo - 1, hi).some((l) => l.trim());
    go.textContent = size > REEL_MAX ? 'Too long for one piece' : lo === hi ? `Add line ${lo} to a ${word}` : `Add lines ${lo} to ${hi} to a ${word}`;
    nav?.querySelectorAll('button').forEach((e) => { const p = parts[e.dataset.p]; e.classList.toggle('on', p.from === lo && p.to === hi); });
  };
  const row = (x, y) => { const r = page.getBoundingClientRect(); return +document.elementFromPoint(Math.min(r.right - 24, Math.max(r.left + 4, x)), Math.min(r.bottom - 3, Math.max(r.top + 3, y)))?.closest('.ln')?.dataset.n || 0; };
  page.addEventListener('pointerdown', (e) => {
    const n = +e.target.closest('.ln')?.dataset.n; if (!n || e.button) return;
    e.preventDefault(); from = e.shiftKey && a ? a : n; show(from, n); page.setPointerCapture(e.pointerId);
    let at = e, roll = 0;
    const step = () => { const r = page.getBoundingClientRect(), out = at.clientY < r.top ? at.clientY - r.top : at.clientY > r.bottom ? at.clientY - r.bottom : 0; if (out) page.scrollTop += Math.max(-30, Math.min(30, out / 2)); const m = row(at.clientX, at.clientY); if (m && m !== b) show(from, m); roll = requestAnimationFrame(step); };
    const move = (ev) => { at = ev; }, up = () => { cancelAnimationFrame(roll); page.removeEventListener('pointermove', move); page.removeEventListener('pointerup', up); page.removeEventListener('pointercancel', up); };
    page.addEventListener('pointermove', move); page.addEventListener('pointerup', up); page.addEventListener('pointercancel', up); roll = requestAnimationFrame(step);
  });
  nav?.addEventListener('click', (e) => { const p = parts[e.target.closest('button')?.dataset.p]; if (!p) return; show(p.from, p.to); list[p.from - 1].scrollIntoView({ block: p.to - p.from > 12 ? 'start' : 'center' }); });
  return new Promise((ok) => {
    const end = (v) => { removeEventListener('keydown', key, true); modal.hidden = true; modal.innerHTML = ''; ok(v); }, take = () => end(cut(text, Math.min(a, b), Math.max(a, b), !paper));
    const key = (e) => { if (e.key === 'Enter' && !go.disabled && !e.target.closest?.('footer')) { e.preventDefault(); e.stopPropagation(); take(); } };
    addEventListener('keydown', key, true);
    modal.querySelector('[data-x]').onclick = () => end(null); go.onclick = take; modal.querySelector('[data-all]').onclick = () => end(cut(text, 1, lines.length, false));
  });
}
