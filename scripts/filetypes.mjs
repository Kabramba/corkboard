// Writes docs/FILETYPES.md from src/filetypes.mjs: node scripts/filetypes.mjs. A test checks that it was done.
import fs from 'node:fs';
import path from 'node:path';
import { TYPES, ENDINGS, NAMES, STARTS } from '../src/filetypes.mjs';
import { FAMILIES } from '../src/kinds.mjs';

const TITLES = { source: 'Source code', text: 'Text', image: 'Images', page: 'Page-renders', creative: 'Creative', block: 'Block', data: 'Data', diagram: 'Diagram', binary: 'Binaries', unknown: 'Unknown' };
const row = (e) => `| \`${NAMES.includes(e) ? '' : '.'}${e.name}\` | ${e.says} | ${FAMILIES[e.family].word} | ${e.icon} | ${e.tag} | ${e.lang || ''} | ${e.also || ''} |`;
export function table() {
  const all = [...ENDINGS, ...NAMES], icons = new Set(all.map((e) => e.icon)).size;
  return `# File types

<!-- Written by scripts/filetypes.mjs from src/filetypes.mjs. Change it there, then run: node scripts/filetypes.mjs -->

What Corkboard knows about files: **${ENDINGS.length} endings and ${NAMES.length} whole names, with ${icons} icons** and one more for everything unknown. Every file is one of ten types, and its type decides what its icon lies on and what a right-click offers.

| Type | What belongs to it | Endings |
|---|---|---|
${Object.entries(TYPES).map(([t, says]) => `| [${TITLES[t]}](#${TITLES[t].toLowerCase().replace(/ /g, '-')}) | ${says} | ${ENDINGS.filter((e) => e.type === t).length || ''} |`).join('\n')}

In the tables below, *Colours* is the language a code reel is coloured in. Only files that have one can become a reel. *Can also be* is what else the ending is used for: Corkboard goes by the name alone, and takes what is likelier in development and research.

The icons are the well-known ones, redrawn by hand. Names and marks of programs belong to their owners; they are here to say what a file is, and nothing more.
${Object.keys(TYPES).filter((t) => t !== 'unknown').map((t) => `
## ${TITLES[t]}

| Ending | What it is | Kind | Icon | Tag | Colours | Can also be |
|---|---|---|---|---|---|---|
${all.filter((e) => e.type === t).map(row).join('\n')}
`).join('')}
## Unknown

Everything that is not listed. It shows a question mark and the first four letters of its ending.

A few endings that Windows and others start by themselves have no line of their own either: ${[...STARTS].sort().map((e) => `\`.${e}\``).join(', ')}. They count as programs, so Corkboard shows them in their folder and never starts them.
`;
}
const FILE = path.join(import.meta.dirname, '..', 'docs', 'FILETYPES.md');
if (process.argv[1] === import.meta.filename) { fs.writeFileSync(FILE, table()); console.log(`${ENDINGS.length} endings in docs/FILETYPES.md`); }
