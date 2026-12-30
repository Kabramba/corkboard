// Colours for code: on code reels, and in the code blocks of notes.
import hljs from 'highlight.js/lib/common';
import { MORE } from './langs.mjs';
import { flowing } from './code.mjs';
import { esc } from './mode.js';

for (const [name, lang] of MORE) hljs.registerLanguage(name, lang);
export const block = (el) => hljs.highlightElement(el);
export const nameOf = (lang) => (hljs.getLanguage(lang || '')?.name || '').replace(/, .*| \(.*/, '');
let all = null;
export const LANGUAGES = () => (all ||= hljs.listLanguages().map((id) => [id, nameOf(id)]).filter(([id, name]) => name && !/^(php-template|python-repl|plaintext)$/.test(id)).sort((a, b) => a[1].localeCompare(b[1])));
const LONG = 20000, done = new Map(); // a board is drawn again and again, and finding out the language is slow
/** The code in colour and the language it is in. A long one whose language nobody has said stays plain. */
export function highlight(text, lang = '') {
  const key = `${lang}\n${text}`; let h = done.get(key); if (h) return h;
  if (hljs.getLanguage(lang)) h = { html: hljs.highlight(text, { language: lang, ignoreIllegals: true }).value, lang };
  else if (text.trim() && text.length < LONG) { const r = hljs.highlightAuto(text); h = { html: r.value, lang: r.language || '' }; } else h = { html: esc(text), lang: '' };
  h.html = flowing(h.html); done.set(key, h); if (done.size > 60) done.delete(done.keys().next().value);
  return h;
}
