// Chiplets. Each is four things: an icon, a short name, a note of at most 40 letters, and what a double-click does. The plain one is here, and it
// may open a web page. Files and folders are in chips.js, to-dos in cards.js, timelines in timeline.js: those have a face of their own and share
// the paper, its colours and the way they are written on.
import { B, Item, SEP, colours, said, wide } from './item.js';
import { iconOf } from '../symbols.mjs';
import { pickIcon } from '../icon-picker.js';
import { esc } from '../mode.js';

export const NOTE_MAX = 40;
export const TINTS = ['#fff6e3', '#ffdde5', '#dbecfc', '#dcf2d4', '#ffdfbd', '#e8dcff'];
const web = (v) => (/^https?:\/\/\S+$/i.test(v || '') ? v : '');
const asLink = (v) => web(/^[a-z][\w+.-]*:/i.test(v) || !/^[\w-]+(\.[\w-]+)+/.test(v) ? v : 'https://' + v);
export const siteOf = (v) => { try { return new URL(v).host.replace(/^www\./, ''); } catch { return v; } };

export class Chiplet extends Item {
  family = 'chiplet'; tilt = 3; def = { w: 270, font: 'plain' }; narrow = 130;
  /** Changes one by id: undo may have replaced it, or taken it away, while something was asked. */
  change({ id }, fn) { const it = B.byId(id); if (!it) return; fn(it); B.kind(it)?.fit(it); B.refresh(it); B.buildBar(); B.commit(); }

  /* what it looks like. `link` is an empty text while a web link still waits for its address. */
  missing(it) { return it.link === '' ? 'Web address' : 'Name'; }
  colours(it) { return colours(TINTS, it.c || TINTS[0]); }
  /** The icon the owner chose, or the one it has by itself. */
  icon(it) {
    const i = iconOf(it.icon) || ('link' in it ? iconOf('symbol:globe') : null); if (!i) return this.ownIcon(it);
    return `<i class="cicon">${i.symbol ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${i.symbol}"/></svg>` : i.emoji ? `<span>${esc(i.emoji)}</span>` : `<img draggable="false" alt="" src="${i.picture}">`}</i>`;
  }
  ownIcon() { return ''; }
  body(it) { return `<div class="chip">${this.icon(it)}<div><b class="cname f-${it.font === 'mono' ? 'mono' : 'plain'}">${said(it.text, this.missing(it))}</b><span class="cnote">${it.text || it.note ? esc((it.note || '').slice(0, NOTE_MAX)) : said('', 'Note')}</span></div>${this.more(it)}</div>`; }
  more() { return ''; }
  cls(it) { return this.icon(it) ? 'with-icon' : ''; }
  drawn(el, it) { el.title = web(it.link); }
  least() { return this.narrow; }
  /** As wide as what is written on it. */
  fit(it) {
    const name = wide(it.text || this.missing(it), it.font === 'mono' ? '700 16px "JetBrains Mono"' : '700 17.5px "Courier Prime"'), note = wide(it.note || '', '15px Excalifont');
    it.w = Math.round(Math.min(440, Math.max(this.narrow, (this.icon(it) ? 108 : 66) + Math.max(name, note))));
  }
  mend(it) {
    if (typeof it.text !== 'string' || !it.text) it.text = this.unnamed(it);
    if ('note' in it && typeof it.note !== 'string') { if (Number.isFinite(it.note)) it.note = String(it.note); else delete it.note; }
    if ('icon' in it && !iconOf(it.icon)) delete it.icon;
    if ('link' in it && it.link !== '' && !web(it.link)) delete it.link;
  }
  /** What it is called when nobody has given it a name. */
  unnamed() { return ''; }

  /* what it does */
  open(it) { if (web(it.link)) window.open(it.link, '_blank', 'noopener'); else this.write(it); }

  /* writing on it */
  write(it, { link = 'link' in it } = {}) {
    const row = (tag, cls, name, value, max, hint) => `<${tag} class="${cls}"><input class="line" name="${name}" value="${esc(value || '')}" maxlength="${max}" placeholder="${hint}" spellcheck="false"></${tag}>`;
    B.fill(it, B.els.get(it.id).querySelector('.chip > div'), (link ? row('i', 'cnote', 'link', it.link, 2000, 'A web address') : '') + row('b', `cname f-${it.font === 'mono' ? 'mono' : 'plain'}`, 'name', it.text, 200, 'Name') + row('i', 'cnote', 'note', it.note, NOTE_MAX, `Note, up to ${NOTE_MAX} letters`), (now, n) => {
      const v = (k) => n.querySelector(`[name=${k}]`)?.value.trim() || '', to = v('link'), good = asLink(to), note = v('note');
      if (to && !good) B.toast(`“${to}” is not a web address, so a double-click does nothing yet.`);
      if (link) now.link = good;
      now.text = v('name') || (good && siteOf(good)) || this.unnamed(now); if (note) now.note = note; else delete now.note;
      this.fit(now);
    });
  }
  line(it, part, key, max, hint) { B.fillLine(it, B.els.get(it.id).querySelector(part), { value: it[key], max, hint }, (now, v) => { if (v) now[key] = v; else if (key !== 'text') delete now[key]; this.fit(now); }); }
  async chooseIcon(it) { const r = B.els.get(it.id).getBoundingClientRect(), icon = await pickIcon(r, it.icon, B.toast); if (icon !== undefined) this.change(it, (i) => { if (icon) i.icon = icon; else delete i.icon; }); }

  /* its bar and its menu */
  bar(it) { return ['plain', 'mono'].map((f) => `<button data-act="cfont" data-v="${f}" class="f-${f}${(it.font === 'mono') === (f === 'mono') ? ' on' : ''}">${f === 'mono' ? 'Mono' : 'Plain'}</button>`).join('') + SEP + '<button data-act="cnote">Note</button><button data-act="cicon">Icon</button>' + SEP + this.colours(it); }
  act(it, b) {
    const { act, v } = b.dataset;
    if (act === 'cfont') this.change(it, (i) => { i.font = v; }); else if (act === 'cnote') this.line(it, '.cnote', 'note', NOTE_MAX, `Up to ${NOTE_MAX} letters`); else if (act === 'cicon') this.chooseIcon(it); else return false;
    return true;
  }
  iconMenu(it) { return [{ label: it.icon ? 'Another icon…' : 'Give it an icon…', act: () => this.chooseIcon(it) }, ...(it.icon ? [{ label: 'Take the icon away', act: () => this.change(it, (i) => { delete i.icon; }) }] : [])]; }
  menu(it) {
    return [...(web(it.link) ? [{ label: 'Open the web page', act: () => this.open(it) }, null] : []), { label: 'Change the words', act: () => this.write(it) }, ...this.iconMenu(it), null,
      { label: 'A double-click opens', sub: () => [{ title: 'A double-click opens' }, { label: 'A web page…', on: 'link' in it, act: () => this.write(it, { link: true }) }, ...this.leads(it), { label: 'Nothing', on: !('link' in it), act: () => this.change(it, (i) => { delete i.link; }) }] }];
  }
  /** What else it can be made to open: filled in by chips.js. */
  leads() { return []; }
}
