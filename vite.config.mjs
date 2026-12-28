import { defineConfig } from 'vite';
import fs from 'node:fs';
import { excalidraw } from './scripts/studio-check.vite.mjs';
// licences.txt: everything the app is built from, for the link in Settings
const licences = { name: 'corkboard-licences', enforce: 'post', generateBundle: { order: 'post', handler(_, bundle) {
  const list = bundle['licences.md'];
  this.emitFile({ type: 'asset', fileName: 'licences.txt', source: fs.readFileSync('LICENSE', 'utf8') + '\n\n' + fs.readFileSync('licences/drawing.txt', 'utf8') + (list?.source || '') });
  delete bundle['licences.md'];
} } };
export default defineConfig({ base: './', plugins: [excalidraw(), licences], build: { target: 'esnext', chunkSizeWarningLimit: 4000, license: { fileName: 'licences.md' } }, server: { port: 5173 } });
