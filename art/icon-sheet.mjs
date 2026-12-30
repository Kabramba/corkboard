// A picture of file icons, to look at them together: electron art/icon-sheet.mjs --no-sandbox <out.png> [names of icons…]
// Without names: all of them. Each one is shown large, as big as on a chiplet, and at 60 % zoom, on the six colours of chiplets in turn.
// With --small: only as big as on a chiplet, many on one sheet. With --module=<file>: emblems from that file only.
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENDINGS, NAMES } from '../src/filetypes.mjs';
import { kindOf } from '../src/kinds.mjs';
import { chipIcon, sheetOf } from '../src/chip-icons.mjs';
import { shades } from '../src/hues.mjs';

const args = process.argv.slice(2).filter((a) => a !== '--no-sandbox' && !a.endsWith('icon-sheet.mjs')), small = args.includes('--small'), mod = args.find((a) => a.startsWith('--module='))?.slice(9), [out, ...only] = args.filter((a) => !a.startsWith('--'));
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'cork-icons-')));
app.whenReady().then(async () => {
const own = mod ? (await import(pathToFileURL(path.resolve(mod)))).default : null, all = [...ENDINGS, ...NAMES], hues = shades('chiplet');
// one of each icon, and one more for every other type it is used with
const seen = new Set(), every = [...all.filter((e) => !seen.has(`${e.icon} ${e.type}`) && seen.add(`${e.icon} ${e.type}`)).map((e) => ({ icon: e.icon, name: ENDINGS.includes(e) ? 'x.' + e.name : e.name })), { icon: 'program', name: 'x.reg' }, { icon: 'unknown', name: 'x' }];
const icons = only.length ? only.map((n) => every.find((e) => e.icon === n) || { icon: n, name: 'x' }) : own ? every.filter((e) => Object.hasOwn(own, e.icon)) : every;
const font = fs.readFileSync(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2', import.meta.url)).toString('base64');
const draw = ({ icon, name }) => { const k = kindOf(name); return own?.[icon] ? sheetOf(own[icon], k.type, k.tag, k.c) : chipIcon({ ...k, icon }); };
const cells = icons.map((e, i) => { const s = draw(e); return `<div style="background:${hues[i % 6]}">${small ? s : `<span class="big">${s}</span><span>${s}</span><span class="far">${s}</span>`}<b>${e.icon}</b></div>`; }).join('');
const zoom = small ? 1.5 : 1.3, cols = small ? 12 : 5, w = small ? 1080 : 1270, h = small ? 104 : 178;
const html = `<style>@font-face{font-family:JB;font-weight:700;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}html{zoom:${zoom};overflow:hidden}body{margin:0;padding:10px;background:#c79a63;display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:8px;font:11px sans-serif;color:#3a3028}
div{height:${h - 8}px;border-radius:14px;position:relative;display:flex;align-items:center;justify-content:center;gap:4px;padding-bottom:14px}b{position:absolute;bottom:5px;left:0;right:0;text-align:center;font-weight:500}.ci text{font:700 11.5px JB;letter-spacing:-.02em}.big .ci{width:140px;height:145px}.far .ci{width:34px;height:35px}span{display:flex}</style>${cells}`;
const size = { width: Math.round(w * zoom), height: Math.round((Math.ceil(icons.length / cols) * h + 14) * zoom) };
const win = new BrowserWindow({ show: false, width: 800, height: 600, webPreferences: { offscreen: true } });
const page = path.join(app.getPath('userData'), 'sheet.html'); fs.writeFileSync(page, `<!doctype html><meta charset="utf-8">${html}`);
await win.loadFile(page); win.webContents.debugger.attach(); const cdp = (m, p) => win.webContents.debugger.sendCommand(m, p);
await cdp('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 1, mobile: false }); // larger than any screen
await win.webContents.executeJavaScript('document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 250)))');
fs.writeFileSync(out, Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); console.log(`${icons.length} icons in ${out}`);
fs.rmSync(app.getPath('userData'), { recursive: true, force: true }); app.exit(0);
});
