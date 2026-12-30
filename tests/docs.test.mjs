// The documents name files and functions. When one of those goes or gets another name, the documents have to be told.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const DOCS = ['AGENTS.md', 'docs/ARCHITECTURE.md', 'docs/FEATURES.md', 'docs/DESIGN.md', 'docs/AGENDA.md'];
const code = ['src', 'src/families', 'electron', 'scripts'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /\.(m?js|cjs|css)$/.test(f)).map((f) => `${d}/${f}`)), all = code.map(read).join('\n');
const quoted = (doc) => [...read(doc).replace(/```[^]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);

for (const doc of DOCS) test(`${doc}: what it names is there`, () => {
  for (const q of quoted(doc)) {
    if (/^(src|electron|scripts|tests|docs)\/[\w./-]+\.\w+$/.test(q)) assert.ok(fs.existsSync(path.join(ROOT, q)), `no file ${q}`);
    else if (/^[a-z]\w+\([^`]*\)$/i.test(q)) assert.ok(new RegExp(`\\b${q.match(/^\w+/)[0]}\\b`).test(all), `nothing is called ${q}`);
    else if (/^([a-z]+[A-Z]\w+|[A-Z][a-z]+[A-Z]\w+)$/.test(q)) assert.ok(new RegExp(`\\b${q}\\b`).test(all), `nothing is called ${q}`);
  }
  for (const [, to] of read(doc).matchAll(/\]\((?!https?:)([^)#]+)(#[^)]*)?\)/g)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(doc), to)), `no page ${to}`);
});
