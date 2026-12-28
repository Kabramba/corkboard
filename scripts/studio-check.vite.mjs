// Build settings for the drawing editor, and the build of its test page.
//   npx vite build --config scripts/studio-check.vite.mjs --outDir <folder>
// vite.config.mjs needs `plugins: [excalidraw()]` from here for the app itself.
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = path.join(ROOT, 'node_modules/@excalidraw/excalidraw/dist/prod/fonts');

// 1. Puts Excalidraw's fonts in excalidraw/fonts/ next to index.html, where src/studio.js points it.
// 2. Takes out the address of the font website it falls back to, so it can never go online.
// 3. Repairs one line: its text editor leaves a listener behind for every text, which kept closed drawings in memory.
// 4. Gives the worker that cuts fonts down a file of its own. As part of a shared one it does not start in every build,
//    and without it a page that forbids eval gets whole fonts in its SVGs.
// The build stops if a new version of Excalidraw no longer has these lines.
// The Chinese, Japanese and Korean hand font (Xiaolai) is 13 of the 13.5 MB: only copied with { cjk: true }.
const REPAIRS = [
  [/https:\/\/esm\.sh\//g, 'file:///offline/'],
  [/new Worker\([\w$]+,\s*\{\s*type:\s*"module"\s*\}\)/g, 'new Worker(new URL("./subset-worker.chunk.js", import.meta.url), { type: "module" })'],
  [/!import\.meta\.url\s*\|\|\s*[\w$]+\.toString\(\)\s*===\s*import\.meta\.url/g, 'false'],
  [/window\.removeEventListener\("pointerdown",\s*([\w$]+)\)/g, 'window.removeEventListener("pointerdown", $1, true)'],
];
export function excalidraw({ cjk = false } = {}) {
  const list = () => fs.readdirSync(FONTS, { recursive: true }).map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.woff2') && (cjk || !f.startsWith('Xiaolai/')));
  const done = REPAIRS.map(() => 0);
  return {
    name: 'corkboard-excalidraw', enforce: 'pre', // before Vite looks for workers
    transform(code, id) {
      if (!id.includes('@excalidraw')) return null;
      let out = code;
      REPAIRS.forEach(([from, to], i) => { out = out.replace(from, (...m) => { done[i]++; return to.replace('$1', m[1]); }); });
      return out === code ? null : { code: out, map: null };
    },
    generateBundle() {
      if (done.some((n) => n !== 1)) this.error(`Excalidraw has changed: check REPAIRS (found ${done.join(', ')} times, expected 1 each)`);
      for (const f of list()) this.emitFile({ type: 'asset', fileName: `excalidraw/fonts/${f}`, source: fs.readFileSync(path.join(FONTS, f)) });
    },
    configureServer(server) { // npm run dev
      server.middlewares.use('/excalidraw/fonts', (req, res, next) => {
        const f = path.join(FONTS, path.normalize(decodeURIComponent(req.url.split('?')[0])));
        if (!f.startsWith(FONTS) || !fs.existsSync(f)) return next();
        res.setHeader('Content-Type', 'font/woff2'); fs.createReadStream(f).pipe(res);
      });
    },
  };
}

export default defineConfig({
  root: path.join(ROOT, 'scripts'), base: './', plugins: [excalidraw()], logLevel: 'warn',
  build: { target: 'esnext', emptyOutDir: true, reportCompressedSize: false, chunkSizeWarningLimit: 1e6,
    rollupOptions: { input: path.join(ROOT, 'scripts/studio-check.html') } },
});
