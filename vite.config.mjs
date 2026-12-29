import { defineConfig } from 'vite';
import fs from 'node:fs';
import { excalidraw } from './scripts/studio-check.vite.mjs';
// licences.txt: everything the app is built from, for the link in Settings
const licences = { name: 'corkboard-licences', enforce: 'post', generateBundle: { order: 'post', handler(_, bundle) {
  const list = bundle['licences.md'];
  this.emitFile({ type: 'asset', fileName: 'licences.txt', source: fs.readFileSync('LICENSE', 'utf8') + '\n\n' + fs.readFileSync('licences/drawing.txt', 'utf8') + (list?.source || '') + '\n\n' + fs.readFileSync('licences/liberation.txt', 'utf8')
    // Runs in a worker, which the list above leaves out.
    + `\n\n## ical.js - ${JSON.parse(fs.readFileSync('node_modules/ical.js/package.json', 'utf8')).version} (MPL-2.0)\n\nReads calendars. Used unchanged; its source is at https://github.com/kewisch/ical.js\n\n` + fs.readFileSync('node_modules/ical.js/LICENSE', 'utf8') });
  delete bundle['licences.md'];
} } };
// The built page runs only its own code: a board or drawing from someone else can never bring a script along.
const policy = { name: 'corkboard-policy', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head-prepend', attrs: { 'http-equiv': 'Content-Security-Policy',
  content: "default-src 'self' file: data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' file: data: blob: https: http:; worker-src 'self' file: blob:; form-action 'none'" } }] };
export default defineConfig({ base: './', plugins: [excalidraw(), licences, policy], build: { target: 'esnext', chunkSizeWarningLimit: 4000, license: { fileName: 'licences.md' } }, server: { port: 5173 } });
