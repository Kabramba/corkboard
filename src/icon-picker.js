// The glass sheet an icon is chosen from: our own symbols, emoji, or an SVG file.
import { EMOJI, SYMBOLS, firstEmoji } from './symbols.mjs';
import { esc } from './mode.js';

let shut = null;
/** An SVG file as one line of text, without what a picture does not need. It is only ever shown as a picture, where nothing in it can run. */
export async function readSvg(file) {
  const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml'), svg = doc.documentElement; if (svg.nodeName !== 'svg' || doc.querySelector('parsererror')) throw new Error('This is not an SVG picture.');
  for (const e of [...svg.querySelectorAll('metadata,script,title,desc,foreignObject')]) e.remove();
  const w = parseFloat(svg.getAttribute('width')), h = parseFloat(svg.getAttribute('height')); if (!svg.getAttribute('viewBox') && w > 0 && h > 0) svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const text = new XMLSerializer().serializeToString(svg).replace(/<!--[^]*?-->/g, ''), bytes = new TextEncoder().encode(text); if (bytes.length > 140000) throw new Error('This picture is too detailed for an icon.');
  let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return `data:image/svg+xml;base64,${btoa(s)}`;
}
/** Resolves to the icon, to null for none, or to undefined when the sheet was closed. */
export function pickIcon(rect, now, say) {
  shut?.();
  return new Promise((done) => {
    const box = document.createElement('div'); box.className = 'glassmenu icons'; box.innerHTML = `<input class="mtype" placeholder="Find a symbol, or type an emoji" spellcheck="false"><div class="igrid"></div><footer><button data-file>SVG file…</button>${now ? '<button data-none>No icon</button>' : ''}</footer>`;
    const input = box.querySelector('input'), grid = box.querySelector('.igrid');
    const end = (v) => { if (!shut) return; shut = null; box.remove(); removeEventListener('pointerdown', away, true); done(v); }, away = (e) => { if (!box.contains(e.target)) end(undefined); };
    const draw = () => {
      const q = input.value.trim().toLowerCase(), typed = firstEmoji(input.value), hit = (words) => !q || typed || words.split(' ').some((w) => w.startsWith(q));
      const part = (title, list) => (list.length ? `<h5>${title}</h5><div>${list.join('')}</div>` : ''), b = (v, face, name) => `<button data-v="${esc(v)}"${v === now ? ' class="on"' : ''} title="${esc(name)}">${face}</button>`;
      grid.innerHTML = (typed ? part('This one', [b(`emoji:${typed}`, `<span>${esc(typed)}</span>`, typed)]) : '')
        + part('Symbols', Object.entries(SYMBOLS).filter(([k]) => hit(k)).map(([k, d]) => b(`symbol:${k.split(' ')[0]}`, `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, k.split(' ')[0])))
        + part('Emoji', EMOJI.filter(([, k]) => hit(k)).map(([e, k]) => b(`emoji:${e}`, `<span>${e}</span>`, k.split(' ')[0]))) || '<p>Nothing by that name.</p>';
    };
    shut = () => end(undefined); draw(); document.body.append(box);
    const w = box.offsetWidth, h = box.offsetHeight, m = 8; box.style.left = Math.max(m, Math.min(rect.left, innerWidth - w - m)) + 'px'; box.style.top = Math.max(m, rect.bottom + m + h < innerHeight - m ? rect.bottom + m : rect.top - h - m) + 'px';
    input.focus({ preventScroll: true }); input.oninput = draw;
    box.onkeydown = (e) => { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Escape') end(undefined); if (e.key === 'Enter' && e.target === input && input.value.trim()) { e.preventDefault(); const first = grid.querySelector('button'); if (first) end(first.dataset.v); } };
    box.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v) return end(b.dataset.v); if ('none' in b.dataset) return end(null);
      const f = document.createElement('input'); f.type = 'file'; f.accept = '.svg,image/svg+xml'; f.id = 'iconfile'; f.hidden = true; box.append(f);
      f.onchange = () => readSvg(f.files[0]).then(end, (err) => say(err.message)); f.click();
    };
    addEventListener('pointerdown', away, true);
  });
}
addEventListener('resize', () => shut?.());
