// What a code editor does with text, kept free of the page so it can be unit-tested.

/** Coloured code, line by line: a colour that goes on over the end of a line is closed there and begun again on the next. */
export function rows(html) {
  const out = [], open = []; let line = '';
  for (const [t] of html.matchAll(/<span[^>]*>|<\/span>|\n|[^<\n]+|</g)) {
    if (t === '\n') { out.push(line + '</span>'.repeat(open.length)); line = open.join(''); continue; }
    if (t === '</span>') open.pop(); else if (t.startsWith('<span')) open.push(t);
    line += t;
  }
  out.push(line + '</span>'.repeat(open.length));
  return out;
}

const HASH = /^(python|bash|shell|ruby|perl|r|yaml|makefile|cmake|dockerfile|powershell|julia|ini|toml|graphql|php-template)$/, PERCENT = /^(matlab|latex)$/, DASHES = /^(sql|lua|haskell|vhdl)$/;
export const commentOf = (lang) => (HASH.test(lang) ? '#' : PERCENT.test(lang) ? '%' : DASHES.test(lang) ? '--' : /^(xml|css|scss|less|markdown|json|plaintext)?$/.test(lang) ? '' : '//');
const PAIR = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' }, CLOSES = new Set(Object.values(PAIR));

/** What a key does to the text: { from, to, put, a, b } puts `put` in the place of from..to and leaves a..b selected. Nothing when it is just a letter. */
export function typed(text, a, b, { key, ctrlKey, metaKey, altKey, shiftKey }, { comment = '//', four = false } = {}) {
  const start = text.lastIndexOf('\n', a - 1) + 1, before = text.slice(start, a), mod = ctrlKey || metaKey;
  const unit = /^\t/m.test(text) ? '\t' : ' '.repeat(/^ {2}\S/m.test(text) ? 2 : /^ {4}\S/m.test(text) || four ? 4 : 2);
  const put = (s, to = s.length) => ({ from: a, to: b, put: s, a: a + to, b: a + to });
  /** The lines that are selected, each changed. */
  const each = (fn) => {
    const last = b > a && text[b - 1] === '\n' ? b - 1 : b, end = text.indexOf('\n', last) < 0 ? text.length : text.indexOf('\n', last), old = text.slice(start, end), now = fn(old.split('\n')).join('\n');
    if (now === old) return { from: a, to: a, put: '', a, b };
    const first = now.split('\n')[0].length - old.split('\n')[0].length;
    return { from: start, to: end, put: now, a: Math.max(start, a + first), b: Math.max(start, b + now.length - old.length) };
  };
  if (mod && !altKey && key === '/' && comment) return each((l) => {
    const some = l.filter((t) => t.trim()), off = some.length && some.every((t) => t.trimStart().startsWith(comment)), deep = Math.min(...some.map((t) => t.length - t.trimStart().length));
    return l.map((t) => (!t.trim() ? t : off ? t.replace(comment + ' ', comment).replace(comment, '') : `${t.slice(0, deep)}${comment} ${t.slice(deep)}`));
  });
  if (mod || altKey) return null;
  if (key === 'Tab' && shiftKey) return each((l) => l.map((t) => (t.startsWith('\t') ? t.slice(1) : t.slice(Math.min(unit.length, t.length - t.trimStart().length)))));
  if (key === 'Tab') return text.slice(a, b).includes('\n') ? each((l) => l.map((t) => (t ? unit + t : t))) : put(unit === '\t' ? unit : ' '.repeat(unit.length - (before.length % unit.length)));
  if (key === 'Enter') {
    const indent = before.match(/^[ \t]*/)[0], opens = /[([{:]\s*$/.test(before), closes = opens && b < text.length && PAIR[before.trimEnd().at(-1)] === text[b], s = `\n${indent}${opens ? unit : ''}`;
    return put(closes ? `${s}\n${indent}` : s, s.length);
  }
  if (key === 'Backspace') return a === b && a > 0 && PAIR[text[a - 1]] && PAIR[text[a - 1]] === text[a] ? { from: a - 1, to: a + 1, put: '', a: a - 1, b: a - 1 } : null;
  if (a === b && CLOSES.has(key) && text[a] === key) return { from: a, to: a, put: '', a: a + 1, b: a + 1 }; // over the one that is there already
  if (!PAIR[key]) return null;
  if (a !== b) return { from: a, to: b, put: key + text.slice(a, b) + PAIR[key], a: a + 1, b: b + 1 };
  if (text[a] && !/[\s)\]},;:]/.test(text[a])) return null;
  if (key === PAIR[key] && /[\w"'`]$/.test(before)) return null; // the end of a word: don't, 6"
  return put(key + PAIR[key], 1);
}

// Words that say what happens next, apart from words that build something: an editor colours the two differently.
const FLOW = /<span class="hljs-keyword">(return|if|else|elif|for|while|do|switch|case|default|break|continue|try|catch|except|finally|throw|throws|raise|import|from|export|include|use|using|require|package|as|in|of|is|not|and|or|new|delete|await|yield|with|pass|goto|loop|match|then|fi|done|esac|begin|end|where|select|SELECT|FROM|WHERE|JOIN|ON|ORDER|GROUP|BY)<\/span>/g;
export const flowing = (html) => html.replace(FLOW, '<span class="hljs-keyword flow">$1</span>');
