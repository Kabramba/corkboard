// The parts a file is made of: its functions, classes, headings, sections. Good enough to find them by, not a compiler. No page in here.
import { commentOf } from './code.mjs';

/** The text without what is in quotes and comments, so that brackets in there are not counted. Every line stays where it is. */
function bare(text, hash, chars) { // chars: ' is only ever around one letter
  const re = chars ? /\/\*[^]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\[^']{1,9}|\\'|[^'\\\n])'/g : hash ? /#[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g : /\/\*[^]*?\*\/|\/\/[^\n]*|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
  return text.replace(re, (s) => s.replace(/[^\n]/g, ' '));
}
const deep = (l) => l.length - l.trimStart().length;
// How a part ends. Each gets { lines, plain, i } and gives the last line of the part that begins on line i.
const ENDS = {
  /** Where its bracket closes. */
  brace({ plain, i }) {
    let open = 0, seen = false;
    for (let n = i; n < plain.length; n++) {
      for (const c of plain[n]) { if (c === '{') { open++; seen = true; } else if (c === '}') open--; else if (c === ';' && !seen) return -1; }
      if (seen && open <= 0) return n;
      if (!seen && n > i + 6) return -1;
    }
    return seen ? plain.length - 1 : -1;
  },
  /** At the last line that is further in. */
  indent({ lines, i }) { const d = deep(lines[i]); let last = i; for (let n = i + 1; n < lines.length; n++) { if (!lines[n].trim()) continue; if (deep(lines[n]) <= d && !/^\s*[)\]}]/.test(lines[n])) break; last = n; } return last; },
  /** At an `end…` as far in as its beginning. */
  end({ lines, i }) { const d = deep(lines[i]); for (let n = i + 1; n < lines.length; n++) if (/^\s*end/i.test(lines[n]) && deep(lines[n]) === d) return n; return -1; },
  /** At the semicolon. */
  semi({ plain, i }) { for (let n = i; n < plain.length; n++) if (/;\s*$/.test(plain[n])) return n; return plain.length - 1; },
};
const NOT = '(?!\\s*(?:if|for|foreach|while|switch|return|else|catch|do|new|throw|delete|case|typedef|using|sizeof|await|with|elif|assert|print)\\b)';
const TYPES = /^\s*(?:[\w@()]+\s+)*?(?:class|struct|enum|union|interface|trait|impl|namespace|object|extension|protocol|record)(?:\s*<[^>]*>)?\s+([\w:]+(?:(?:<[^>]*>)?\s+for\s+\w+)?)/;
const CALLS = new RegExp(`^${NOT}\\s*(?:[\\w:<>*&,\\[\\]~@.?]+\\s+)*[*&]*((?:[\\w]+::)*(?:operator\\s*\\S{1,3}|~?\\w+))\\s*\\((?!.*(?:;\\s*$|=>))`);
const FUNCS = /^\s*(?:[\w()]+\s+)*?(?:function\*?|func|fn|fun|sub)\s+(?:\([^)]*\)\s*)?([\w.$-]+)/;
const ARROW = /^\s*(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>)/;
const brace = (...starts) => starts.map((s) => [s, 'brace']);
const RULES = {
  python: [[/^\s*(?:async\s+)?(?:def|class)\s+(\w+)/, 'indent']], yaml: [[/^([\w"'-][^:#]*):/, 'indent']], makefile: [[/^([\w./%-]+)\s*:(?!=)/, 'indent']],
  matlab: [[/^\s*function\s+(?:(?:\[[^\]]*\]|\w+)\s*=\s*)?([\w.]+)/, 'end'], [/^\s*classdef\s+(?:\([^)]*\)\s*)?(\w+)/, 'end']],
  ruby: [[/^\s*(?:def|class|module)\s+([\w.:?!]+)/, 'end']], lua: [[/^\s*(?:local\s+)?function\s+([\w.:]+)/, 'end']], julia: [[/^\s*(?:function|(?:mutable\s+)?struct|macro|module)\s+([\w.!]+)/, 'end']],
  fortran: [[/^\s*(?!end\b)(?:[\w()=* ]+\s+)?(?:subroutine|function|program|module)\s+(\w+)/i, 'end']], verilog: [[/^\s*(?:module|task|function|interface|package|class)\s+(?:automatic\s+)?(?:\[[^\]]*\]\s*)?(\w+)/, 'end']],
  vhdl: [[/^\s*(?:entity|architecture|package(?:\s+body)?|function|procedure|component)\s+(\w+)/i, 'end'], [/^\s*(\w+)\s*:\s*process\b/i, 'end']],
  sql: [[/^\s*((?:create|insert|select|update|with|alter|delete|drop)\b[^(;]{0,48})/i, 'semi']], css: brace(/^\s*([^\s{};@/][^{};]*?)\s*\{/), r: brace(/^\s*([\w.]+)\s*(?:<-|=)\s*function/),
  bash: brace(/^\s*(?:function\s+)?([\w-]+)\s*\(\)/), javascript: brace(ARROW, FUNCS, TYPES, CALLS), typescript: brace(ARROW, FUNCS, TYPES, CALLS), x86asm: [[/^([\w.$@]+):/, 'next']], ini: [[/^\s*\[+([^\]]+)\]+/, 'next']],
};
RULES.scss = RULES.css; RULES.systemverilog = RULES.verilog;
const BRACES = /^(c|cpp|arduino|java|csharp|go|rust|kotlin|swift|php|scala|dart|glsl|perl|powershell|zig|objectivec|less)$/;
const CELL = /^\s*(?:#\s*%%|%%)\s*(.*)$/; // the cells of MATLAB and of Python notebooks

/** Headings: each goes on until the next one that is as high or higher. */
function headed(lines, find) {
  const all = []; let fence = false;
  lines.forEach((l, n) => { if (/^\s*(```|~~~)/.test(l)) fence = !fence; const h = !fence && find(l, lines[n + 1]); if (h) all.push({ name: h[1], rank: h[0], from: n + 1 }); });
  return all.map((h, i) => { const next = all.slice(i + 1).find((o) => o.rank <= h.rank); return { ...h, to: next ? next.from - 1 : lines.length }; });
}
const LEVEL = { part: 0, chapter: 1, section: 2, subsection: 3, subsubsection: 4 };
/** [{ name, from, to, level }], in the order of the file; lines count from 1, `level` is how many others it is in. */
export function partsOf(text, lang = '') {
  const lines = text.split('\n'); let out = [];
  if (lang === 'markdown' || lang === '') out = headed(lines, (l, next) => { const m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(l) || /^(\*{1,6})\s+(\S.*)$/.exec(lang ? '' : l); return m ? [m[1].length, m[2]] : l.trim() && /^(=|-){3,}\s*$/.test(next || '') && !/^\s*[-=|>]/.test(l) ? [next[0] === '=' ? 1 : 2, l.trim()] : null; });
  else if (lang === 'latex') out = headed(lines, (l) => { const m = /\\(part|chapter|(?:sub){0,2}section)\*?\{(.+?)\}/.exec(l); return m && [LEVEL[m[1]], m[2]]; });
  else {
    const rules = RULES[lang] || (BRACES.test(lang) ? brace(FUNCS, TYPES, CALLS) : null), note = commentOf(lang);
    if (/^(python|matlab)$/.test(lang)) out = headed(lines, (l) => { const m = CELL.exec(l); return m && [0, m[1] || 'Cell']; });
    if (rules) {
      const plain = bare(text, note === '#', /^(c|cpp|arduino|java|csharp|go|rust|kotlin|swift|scala|glsl|zig)$/.test(lang)).split('\n'), above = (l) => (note && l.trimStart().startsWith(note)) || /^\s*(@\w|#\[|template\s*<|\/\*|\*)/.test(l), starts = [];
      for (let i = 0; i < lines.length; i++) for (const [re, how] of rules) {
        const m = re.exec(/^(sql|ini)$/.test(lang) ? lines[i] : plain[i]); if (!m) continue;
        starts.push({ i, name: m[1].trim().replace(/\s+/g, ' '), how }); break;
      }
      starts.forEach(({ i, name, how }, k) => {
        let to = how === 'next' ? (starts[k + 1]?.i ?? lines.length) - 1 : ENDS[how]({ lines, plain, i });
        if (to < 0) { if (how !== 'end') return; to = (starts[k + 1]?.i ?? lines.length) - 1; } // MATLAB functions may do without an end
        let from = i; while (from > 0 && above(lines[from - 1]) && !CELL.test(lines[from - 1])) from--;
        while (to > i && !lines[to].trim()) to--;
        out.push({ name, from: from + 1, to: to + 1 });
      });
    }
  }
  out.sort((a, b) => a.from - b.from || b.to - a.to);
  const inn = []; // those we are inside of
  return out.slice(0, 500).map(({ name, from, to }) => { while (inn.length && inn.at(-1) < from) inn.pop(); const level = inn.length; inn.push(to); return { name, from, to, level }; });
}
/** Lines a to b of a text, without empty ones around them, and (code) no further in than needed: { text, line } */
export function cut(text, a, b, code) {
  const all = text.split('\n'); while (a < b && !all[a - 1].trim()) a++; while (b > a && !all[b - 1].trim()) b--;
  const some = all.slice(a - 1, b), tabs = some.some((l) => /^\t/.test(l)) && some.some((l) => /^ +\S/.test(l)), d = code && !tabs ? Math.min(...some.filter((l) => l.trim()).map(deep)) : 0;
  return { text: some.map((l) => l.slice(d)).join('\n').replace(/\s+$/, ''), line: a };
}
