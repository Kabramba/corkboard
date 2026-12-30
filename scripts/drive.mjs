// Drives the real app from outside with real mouse and keyboard input, on a throwaway board in a hidden window.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.join(import.meta.dirname, '..'), WIN = process.platform === 'win32';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEMO = path.join(ROOT, 'art', 'demo'), EL = process.env.CORK_BIN || createRequire(import.meta.url)('electron');
export function sixty(n = 60) {
  const md = '## Notes\n- [x] one\n- [ ] two ==mark==\n\n> [!tip] Tip\n> callout text\n\n$$\\hat\\beta=(X^TX)^{-1}X^Ty$$\n\nSome more text to fill the paper out a little.';
  const items = [], yarns = [];
  for (let i = 0; i < n; i++) {
    const t = ['scrap', 'sticky', 'photo', 'code', 'pdf', 'card'][i % 6], b = { id: 'i' + i, type: t, x: (i % 10) * 480, y: Math.floor(i / 10) * 520, rot: (i % 5) - 2, z: i + 1, seed: i * 7919, text: '', f: [{ id: 'p' + i, k: 'pin', x: .5, y: .05, c: i % 6 }] };
    Object.assign(b, { scrap: { w: 340, font: 'sans', fs: 15, text: md }, sticky: { w: 220, font: 'hand', fs: 20, c: '#fdf08a', text: 'Remember **this**' }, photo: { w: 320, asset: 'photo', ar: .667 }, code: { w: 420, font: 'mono', fs: 12, lang: 'js', text: 'function a(b) {\n  return b.map((x) => x * 2);\n}\n'.repeat(5) }, pdf: { w: 300, asset: 'page', ar: 1.294 }, card: { w: 360, font: 'serif', fs: 19, c: '#c9493b', text: '# Title\nsubtitle' } }[t]);
    items.push(b); if (i > 0 && i % 6 === 0) yarns.push({ id: 'y' + i, a: ['i' + (i - 1), 'p' + (i - 1)], b: ['i' + i, 'p' + i], c: '#d7352a', sl: .5 });
  }
  return { items, yarns };
}
/** Opens the app on a board holding S at view V. Pass `home` again to reopen the same one. */
export async function app(S, V, { env = {}, args = [], bin = EL, dir = process.env.CORK_BIN ? null : process.env.CORK_APP || ROOT, dpr = 1.75, w = 1648, h = 1030, home, shot = true, soon = false } = {}) {
  home ||= fs.mkdtempSync(path.join(os.tmpdir(), 'cork-v2-'));
  const vault = path.join(home, 'board'), ud = path.join(home, 'ud');
  fs.mkdirSync(path.join(vault, 'assets'), { recursive: true }); fs.mkdirSync(ud, { recursive: true });
  for (const f of ['photo.jpg', 'page.jpg']) fs.copyFileSync(`${DEMO}/${f}`, `${vault}/assets/${f}`);
  if (!fs.existsSync(ud + '/config.json')) fs.writeFileSync(ud + '/config.json', JSON.stringify({ win: { width: w, height: h } }));
  if (S) fs.writeFileSync(vault + '/board.json', JSON.stringify({ S, V }));
  const port = 9300 + Math.floor(Math.random() * 600);
  const child = spawn(bin, [...(dir ? [dir] : []), '--no-sandbox', `--remote-debugging-port=${port}`, `--force-device-scale-factor=${dpr}`, ...args], { env: { ...process.env, HOME: home, USERPROFILE: home, CORK_USERDATA: ud, CORK_VAULT: vault, CORK_TEST: '1', ...(shot ? { CORK_SHOT: '1' } : {}), ...env }, stdio: 'ignore' });
  let t; for (let i = 0; i < 80 && !t; i++) { await sleep(200); t = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map(), logs = [], asked = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait.get(d.id)?.(d); else if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Network.requestWillBeSent') asked.push(d.params.request.url); }; // asked: only after Network.enable
  const send = (method, params = {}) => new Promise((r) => { wait.set(++id, (d) => r(d.result ?? d.error)); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable');
  if (shot) await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 0, mobile: false }); // the same page size on every machine, however small its screen
  const js = async (code) => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
  for (let i = 0; !soon && i < 80 && !(await js('return window.__ready === true').catch(() => false)); i++) await sleep(100);
  const shotTo = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; };
  const mouse = (type, x, y, o = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? (o.down ? 'left' : 'none') : 'left', buttons: o.down || type === 'mousePressed' ? 1 : 0, clickCount: o.n || 1, ...o.p });
  const click = async (x, y, n = 1) => { await mouse('mouseMoved', x, y); for (let i = 1; i <= n; i++) { await mouse('mousePressed', x, y, { n: i }); await mouse('mouseReleased', x, y, { n: i }); } };
  const dragTo = async (a, b, steps = 12) => { await mouse('mouseMoved', ...a); await mouse('mousePressed', ...a); for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps, { down: true }); await sleep(8); } await mouse('mouseReleased', ...b); };
  const wheel = (x, y, dy, ctrl) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy, modifiers: ctrl ? 2 : 0 });
  const key = async (key, { code = key, mods = 0, text, vk = 0 } = {}) => { const p = { key, code, modifiers: mods, windowsVirtualKeyCode: vk || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : { Escape: 27, Delete: 46, Enter: 13, ArrowRight: 39, ArrowLeft: 37, F5: 116, ' ': 32, Backspace: 8 }[key] || 0) }; await send('Input.dispatchKeyEvent', { type: text || (key.length === 1 && !mods) ? 'keyDown' : 'rawKeyDown', text: text ?? (key.length === 1 && !mods ? key : undefined), ...p }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); };
  const quit = () => { if (WIN) send('Browser.close'); else child.kill('SIGTERM'); }; // both mean Quit; on Windows every kill is a hard one
  const stop = async (sig) => { if (sig) child.kill(sig); else quit(); for (let i = 0; i < 40 && child.exitCode === null && child.signalCode === null; i++) await sleep(100); if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); try { ws.close(); } catch {} if (WIN) await sleep(1000); }; // its helpers let go of the folder a moment later
  const saved = () => JSON.parse(fs.readFileSync(vault + '/board.json', 'utf8'));
  const papers = () => saved().S.items.filter((i) => i.type !== 'board'); // every board has a card of its own besides
  const el = (sel) => js(`const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null`);
  const press = async (sel) => { const r = await el(sel); if (!r) throw new Error('nothing to press: ' + sel); await click(r.cx, r.cy); };
  const until = async (code, ms = 6000) => { for (let t = Date.now(); Date.now() - t < ms; await sleep(40)) if (await js('return !!(' + code + ')').catch(() => false)) return true; return false; };
  const drafts = () => { try { return fs.readdirSync(path.join(vault, 'drawings')).filter((f) => /^draft-[^.]*\.json$/.test(f)); } catch { return []; } };
  /** Something behind a right-click on a button of the bar. */
  const behind = async (button, label) => {
    const b = await el(`[data-add=${button}]`); for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: b.cx, y: b.cy, button: 'right', buttons: type === 'mousePressed' ? 2 : 0, clickCount: 1 });
    await sleep(200); await js(`[...document.querySelectorAll('.glassmenu button')].find((b) => b.innerText.trim().startsWith(${JSON.stringify(label)})).click()`); await sleep(120);
  };
  return { behind, el, press, until, drafts, js, send, shot: shotTo, click, dragTo, wheel, key, mouse, stop, quit, saved, papers, vault, home, child, logs, asked };
}
export const FRAMES = `window.__frames = (ms) => new Promise((done) => { const d = []; let t0 = 0, last = 0; const f = (n) => { if (!t0) t0 = n; else d.push(n - last); last = n; if (n - t0 < ms) requestAnimationFrame(f); else { d.sort((a, b) => a - b); done({ n: d.length, med: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(1), max: +d.at(-1).toFixed(1) }); } }; requestAnimationFrame(f); });`;
