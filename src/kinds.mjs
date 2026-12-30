// What a file is, going by its name: its type, the family it belongs to, its icon and tag, and whether it is code. The file types themselves are in
// filetypes.mjs, and nothing but this file reads them.
import { ENDINGS, NAMES, RUNS, STARTS } from './filetypes.mjs';

export const FAMILIES = {
  document: { c: '#4c82cf', word: 'Document' }, slides: { c: '#dd6c40', word: 'Slides' }, table: { c: '#3f9461', word: 'Table' }, pdf: { c: '#c9493b', word: 'PDF' },
  text: { c: '#7d7468', word: 'Text' }, tex: { c: '#2f8f8a', word: 'TeX' }, picture: { c: '#8a5fbf', word: 'Picture' }, video: { c: '#b04a86', word: 'Video' }, sound: { c: '#c77a1e', word: 'Sound' },
  archive: { c: '#8a7a68', word: 'Archive' }, '3d': { c: '#6b63b5', word: '3D part' }, circuit: { c: '#2f8a5b', word: 'Circuit' }, matlab: { c: '#c98524', word: 'MATLAB' },
  code: { c: '#3b6ea8', word: 'Code' }, notebook: { c: '#d0762b', word: 'Notebook' }, data: { c: '#5d7f3f', word: 'Data' }, web: { c: '#2d88b5', word: 'Web page' }, drawing: { c: '#6a5fd0', word: 'Drawing' },
  book: { c: '#9a5a3c', word: 'Book' }, mail: { c: '#4a78a8', word: 'Mail' }, calendar: { c: '#c9493b', word: 'Calendar' }, font: { c: '#5a5148', word: 'Font' }, firmware: { c: '#4f6a72', word: 'Firmware' },
  program: { c: '#5b5b66', word: 'Program' }, disk: { c: '#66727c', word: 'Disk image' }, plain: { c: '#8d857a', word: 'File' },
};
const BY = new Map(ENDINGS.map((e) => [e.name, e])), WHOLE = new Map(NAMES.map((e) => [e.name, e]));
const TWO = ENDINGS.filter((e) => e.name.includes('.')).map((e) => '.' + e.name); // .tar.gz and the like

/** The last part of a path, whichever computer it was written on. */
export const title = (p) => String(p).split(/[\\/]/).filter(Boolean).at(-1) || '';
export function extOf(name) {
  const n = title(name).toLowerCase(), two = TWO.find((t) => n.endsWith(t) && !/^\.*$/.test(n.slice(0, -t.length)));
  return two ? two.slice(1) : /[^.].*\.([^.\s]+)$/.exec(n)?.[1] || '';
}
/** { type, family, icon, tag, c, word, known, lang?, runs? }. `type` is one of the ten in filetypes.mjs; a file nobody knows is `unknown`. */
export function kindOf(name) {
  const whole = WHOLE.get(title(name).toLowerCase()), ext = extOf(name), k = whole || BY.get(ext) || (STARTS.has(ext) ? { type: 'binary', family: 'program', icon: 'program', tag: ext.toUpperCase().slice(0, 4) } : null), family = k?.family || 'plain';
  const out = { type: k?.type || 'unknown', family, icon: k?.icon || 'unknown', tag: k ? k.tag : ext.toUpperCase().slice(0, 4), c: FAMILIES[family].c, word: FAMILIES[family].word, known: !!k };
  if (k?.lang) out.lang = k.lang;
  if (!whole && RUNS.has(ext)) out.runs = true;
  return out;
}

const MARKS = [[/^cmakelists\.txt$/i, 'CMake'], [/^platformio\.ini$/i, 'PlatformIO'], [/^package\.json$/i, 'Node'], [/^cargo\.toml$/i, 'Rust'], [/^go\.mod$/i, 'Go'], [/^(pyproject\.toml|setup\.py|requirements\.txt)$/i, 'Python'], [/\.(sln|vcxproj|csproj)$/i, 'Visual Studio'],
  [/^(build\.gradle(\.kts)?|pom\.xml)$/i, 'Java'], [/\.prj$/i, 'MATLAB'], [/\.kicad_pro$/i, 'KiCad'], [/\.xcodeproj$/i, 'Xcode'], [/^(makefile|gnumakefile|meson\.build)$/i, 'Make'], [/\.ino$/i, 'Arduino'], [/^\.(vscode|idea)$/i, 'Project'], [/^\.git$/i, 'Git']];
/** What kind of project a folder holds, going by the names in it, or null. */
export const isProject = (names) => MARKS.find(([re]) => names.some((n) => re.test(n)))?.[1] || null;
