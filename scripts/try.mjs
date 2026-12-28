// npm run try: opens the version being built, with its own boards in ~/Corkboards-preview. Your real boards are not touched.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.join(import.meta.dirname, '..'), ud = path.join(os.homedir(), '.config', 'corkboard-preview'), cfg = path.join(ud, 'config.json');
execFileSync(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' });
if (!fs.existsSync(cfg)) { fs.mkdirSync(ud, { recursive: true }); fs.writeFileSync(cfg, JSON.stringify({ settings: { root: path.join(os.homedir(), 'Corkboards-preview') } })); }
spawn(createRequire(import.meta.url)('electron'), [ROOT, '--no-sandbox'], { detached: true, stdio: 'ignore', env: { ...process.env, CORK_USERDATA: ud, CORK_V2: '1' } }).unref();
console.log('Corkboard preview is opening. Its boards are in ~/Corkboards-preview.');
