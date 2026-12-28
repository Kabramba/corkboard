import { defineConfig } from 'vite';
import { excalidraw } from './scripts/studio-check.vite.mjs';
export default defineConfig({ base: './', plugins: [excalidraw()], build: { target: 'esnext', chunkSizeWarningLimit: 4000 }, server: { port: 5173 } });
