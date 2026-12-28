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
// The Chinese, Japanese and Korean hand font (Xiaolai) is 13 of the 13.5 MB: only copied with { cjk: true }.
export function excalidraw({ cjk = false } = {}) {
  const list = () => fs.readdirSync(FONTS, { recursive: true }).map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.woff2') && (cjk || !f.startsWith('Xiaolai/')));
  return {
    name: 'corkboard-excalidraw',
    transform(code, id) {
      if (!id.includes('@excalidraw') || !code.includes('https://esm.sh/')) return null;
      return { code: code.replaceAll('https://esm.sh/', 'file:///offline/'), map: null };
    },
    generateBundle() {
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
