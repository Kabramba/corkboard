// Tells what a dropped or pasted thing really is by looking inside it. Pure, and never throws: anything odd is "no".
const EXCALIDRAW = 'application/vnd.excalidraw+json';

function typed(text, type) {
  if (typeof text !== 'string' || !text.includes(`"${type}"`)) return false; // cheap: most text stops here
  try { const o = JSON.parse(text.replace(/^\uFEFF/, '')); return o?.type === type && Array.isArray(o.elements); } catch { return false; }
}
/** The text of an .excalidraw file. */
export const isExcalidrawJson = (text) => typed(text, 'excalidraw');
/** What Excalidraw puts on the clipboard when shapes are copied. */
export const isExcalidrawClipboard = (text) => typed(text, 'excalidraw/clipboard');

/** An SVG that Excalidraw exported with the drawing inside. */
export function isExcalidrawSvg(text) {
  if (typeof text !== 'string' || !text.includes(`<!-- payload-type:${EXCALIDRAW} -->`) || !text.includes('<!-- payload-start -->')) return false;
  // It has to be an SVG from the start, not a page or a note that has one in it.
  for (let i = 0; ;) {
    while (/[\s\uFEFF]/.test(text[i] || '')) i++;
    if (/^<svg[\s>]/.test(text.slice(i, i + 5))) return true;
    const end = text.startsWith('<!--', i) ? '-->' : text.startsWith('<?', i) ? '?>' : /^<!doctype svg/i.test(text.slice(i, i + 13)) ? '>' : null;
    const j = end ? text.indexOf(end, i) : -1;
    if (j < 0) return false;
    i = j + end.length;
  }
}

/** A PNG that Excalidraw exported with the drawing inside: a tEXt chunk named after its file type, usually the last one. */
export function isExcalidrawPng(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 20) return false;
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].some((b, i) => bytes[i] !== b)) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const is = (at, word) => { for (let i = 0; i < word.length; i++) if (bytes[at + i] !== word.charCodeAt(i)) return false; return true; };
  for (let i = 8; i + 12 <= bytes.length;) { // length (4), type (4), data, checksum (4)
    const len = view.getUint32(i);
    if (is(i + 4, 'IEND') || i + 12 + len > bytes.length) return false;
    if (is(i + 4, 'tEXt') && len > EXCALIDRAW.length && is(i + 8, EXCALIDRAW + '\0')) return true;
    i += 12 + len;
  }
  return false;
}

/* ---------- Mermaid ---------- */
// One row per kind of diagram: [its first line, what the next line may look like, a line that must be there somewhere].
// Words that also start ordinary notes (graph, pie, timeline…) have to prove themselves with the third.
const COMMON = 'title|accTitle|accDescr|direction|classDef|style';
const words = (list) => new RegExp(`^(?:${COMMON}|${list})\\b`);
const either = (...res) => new RegExp(res.map((r) => `(?:${r.source})`).join('|'));
const LINK = /(?:--|==)[>xo]|-\.+->?|[^\s=~-]\s*(?:---+|===+|~~~)\s*[^\s=~-]/, SHAPE = /^[\p{L}\p{N}_.-]+(?:\[|\(|\{|>)/u;
const FLOW = '(?:graph|flowchart|flowchart-elk)';
const KINDS = [
  [new RegExp(`^${FLOW}\\s+(?:TB|TD|BT|RL|LR|[<>^v])$`), either(words('subgraph|class|linkStyle|click'), LINK, new RegExp(SHAPE.source), /^[\w-]+(?::::\w+)?$/), either(LINK, new RegExp(SHAPE.source))],
  [new RegExp(`^${FLOW}$`), /^(?:subgraph|direction)\b|^[\w.-]+(?:\[[^\]]*\]|\([^)]*\)|\{[^}]*\})?\s*(?:--|==|-\.)/, /(?:--|==|-\.-?)>/],
  [/^sequenceDiagram$/, either(words('participant|actor|autonumber|loop|alt|opt|par|critical|break|rect|box|activate|create|links?'), /^note\s+(?:left|right|over)\b/i, /^(?=[^:]+:)[^:]*-(?:>|x|\))/)],
  [/^classDiagram(?:-v2)?$/, either(words('class|namespace|note|link|click|callback|cssClass'), /^<<.+>>|<\|--|--\|>|<\|\.\.|\.\.\|>|\*--|--\*|o--|--o|<?--+>?|<?\.\.>?|^\w+\s*:\s*\S/)],
  [/^stateDiagram(?:-v2)?$/, either(words('state|note|class|hide'), /-->|^\w+\s*:\s*\S/)],
  [/^erDiagram$/, either(words('class'), /(?:\|o|\|\||\}o|\}\|)(?:--|\.\.)(?:o\||\|\||o\{|\|\{)/, /^["\w-]+(?:\[.*\])?\s*\{/)],
  [/^gantt$/, words('dateFormat|axisFormat|tickInterval|section|excludes|includes|todayMarker|weekday|weekend|inclusiveEndDates|topAxis'), /^[^:]+:.*(?:\d{4}-\d\d|\b\d+(?:\.\d+)?(?:ms|[smhdwMy])\b|\bafter\s+\w)/],
  [/^pie(?:\s+showData)?(?:\s+title\s+\S.*)?$/, either(words('showData'), /^(["']).+["']\s*:/), /^(?:"[^"]+"|'[^']+')\s*:\s*\d+(?:\.\d+)?$/],
  [/^journey$/, words('section'), /^[^:]+:\s*[0-9]\s*(?::.*)?$/],
  [/^timeline(?:\s+(?:LR|TD))?$/, words('section'), /^(?!title\b|section\b)[^:]*\S\s+:\s+\S/],
  [/^quadrantChart$/, either(words('x-axis|y-axis|quadrant-[1-4]'), /:\s*\[\s*[\d.]+\s*,/)],
  [/^requirementDiagram$/, words('requirement|functionalRequirement|interfaceRequirement|performanceRequirement|physicalRequirement|designConstraint|element|class')],
  [/^gitGraph(?:\s+(?:LR|TB|BT))?\s*:?$/, words('commit|branch|checkout|switch|merge|cherry-pick|options')],
  [/^C4(?:Context|Container|Component|Dynamic|Deployment)$/, either(words('title'), /^[A-Z]\w+\s*\(/)],
  [/^xychart(?:-beta)?(?:\s+(?:horizontal|vertical))?$/, words('x-axis|y-axis|bar|line')],
  [/^sankey(?:-beta)?$/, /^[^,]+,[^,]+,\s*\d+(?:\.\d+)?$/],
  [/^block(?:-beta)?$/, /^columns\s+(?:\d+|auto)$|^block:|^[\w-]+(?:\[|\(|\{)|-->/, /^columns\s|["\])}]|-->/],
  [/^packet(?:-beta)?$/, /^title\b|^\+?\d+(?:-\d+)?\s*:/, /^\+?\d+(?:-\d+)?\s*:\s*"/],
  [/^architecture(?:-beta)?$/, words('group|service|junction'), /^(?:group|service)\s+[\w-]+\s*[([]/],
  [/^radar-beta$/, words('axis|curve|max|min|ticks|graticule|showLegend')],
  [/^treemap(?:-beta)?$/, /^(?:title\b|"[^"]+")/, /^"[^"]+"/],
];
const MOST = 100_000; // Mermaid itself gives up at 50,000 characters

// These two are drawn from how far each line is indented.
function indented(head, body) {
  const deep = body.map((l) => l.search(/\S/));
  if (head === 'mindmap') { // one root with everything else further in; a bulleted list is just a list
    return body.length > 1 && !/^\s*(?:[-*+•]|\d+[.)])\s/.test(body[0]) && (deep[0] > 0 || /^\w*(?:\(|\[|\{|\))/.test(body[0])) && deep.slice(1).every((d) => d > deep[0]);
  }
  if (head === 'kanban') return deep[0] > 0 && !/^\s*[-*+•]\s/.test(body[0]) && body.some((l, i) => deep[i] > deep[0] && /^\s+[\w-]*\[[^\]]{2,}\]/.test(l));
  return false;
}

/** The Mermaid source in `text`, or null. Either the whole text is one ```mermaid block, or it is bare Mermaid.
 *  A block with other writing around it is left alone, because turning that into a drawing would lose the writing. */
export function mermaidText(text) {
  if (typeof text !== 'string' || text.length > MOST) return null;
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd(), lines = src.split('\n');
  const fence = lines[0].match(/^\s*(`{3,}|~{3,})\s*mermaid\s*$/i);
  if (fence) {
    const close = lines.findIndex((l, i) => i > 0 && l.trim().startsWith(fence[1]) && !l.trim().replaceAll(fence[1][0], ''));
    if (close > 0 && close < lines.length - 1) return null;
    const inner = lines.slice(1, close > 0 ? close : undefined).join('\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd();
    return inner || null;
  }
  // Settings and comments may come before the first real line.
  let i = 0;
  if (lines[0].trim() === '---') { i = lines.findIndex((l, n) => n > 0 && l.trim() === '---') + 1; if (!i) return null; }
  for (let open = false; i < lines.length; i++) {
    const l = lines[i].trim();
    if (open || l.startsWith('%%{')) open = !l.includes('}%%');
    else if (l && !l.startsWith('%%')) break;
  }
  if (i >= lines.length) return null;
  const [head, ...more] = lines[i].trim().split(';').map((s) => s.trim());
  const body = [...more, ...lines.slice(i + 1)].filter((l) => l.trim() && !/^\s*%%/.test(l));
  if (!body.length) return null;
  if (indented(head, body)) return src;
  const kind = KINDS.find(([first]) => first.test(head)), rows = body.map((l) => l.trim().slice(0, 1000)); // long enough to tell, short enough to stay quick
  return kind && kind[1].test(rows[0]) && (!kind[2] || rows.some((l) => kind[2].test(l))) ? src : null;
}

/** True for bytes that are not readable text. Looks at the first 8 KB. */
export function looksBinary(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length) return false;
  const part = bytes.subarray(0, 8192);
  if (part.includes(0) || String.fromCharCode(...part.subarray(0, 5)) === '%PDF-') return true;
  let odd = 0, high = 0;
  for (const b of part) { if (b > 127) high++; else if (b === 127 || (b < 32 && !(b >= 8 && b <= 13) && b !== 27)) odd++; }
  if (odd > part.length / 100) return true;
  try { new TextDecoder('utf-8', { fatal: true }).decode(part, { stream: true }); return false; }
  catch { return odd > 0 || high > part.length * 0.3; } // older Western text is not UTF-8 either, but it is mostly plain letters
}
