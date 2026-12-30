// Notes are written in Markdown, the way Obsidian reads it, and what comes out is made safe: boards come from other people too.
import { marked } from 'marked';
import markedKatex from 'marked-katex-extension';
import DOMPurify from 'dompurify';

marked.use({ gfm: true, breaks: true });
marked.use(markedKatex({ throwOnError: false, nonStandard: true, output: 'html', strict: 'ignore' }));
export function md(t) {
  let h = marked.parse(t.replace(/==([^=\n]+)==/g, '<mark>$1</mark>').replace(/\[\[([^\]\n]+)\]\]/g, '<a class="wikilink">$1</a>'));
  h = h.replace(/<blockquote>\s*<p>\[!(\w+)\][+-]?[ \t]*([^\n<]*)/g, (m, k, title) =>
    `<blockquote class="callout callout-${k.toLowerCase()}"><p><span class="callout-title">${title || k}</span>`);
  h = h.replace(/<li>(\s*(?:<p>)?<input )/g, '<li class="task">$1');
  return DOMPurify.sanitize(h, { FORBID_TAGS: ['style'] });
}
// The app's own page is a file, so an address without a beginning (//server/picture.png) would be looked for on another computer, and Windows
// would introduce itself there with the owner's name and password. Pictures in notes come from the web or are part of the note.
DOMPurify.addHook('uponSanitizeAttribute', (el, a) => {
  if (a.attrName === 'style') { if (/url|image|src|\\|@/i.test(a.attrValue)) a.keepAttr = false; return; } // the formulas need styles, and none of these
  if (/^(src|poster|background|(xlink:)?href)$/.test(a.attrName) && el.nodeName !== 'A' && !/^(https?:|data:|#)/i.test(a.attrValue.trim())) a.keepAttr = false;
  if (a.attrName === 'srcset') a.keepAttr = false;
});
/** What is written on a note, or a word about how to. */
export const writing = (it) => (it.text.trim() ? md(it.text) : '<span class="empty">Double-click to write</span>');
