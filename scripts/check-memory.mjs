// Memory after opening and closing the same drawing again and again: node scripts/check-memory.mjs [rounds]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { app, sleep } from './drive.mjs';

const ROUNDS = +process.argv[2] || 20;
const a = await app({ items: [], yarns: [], looks: [{ id: 'l', x: 0, y: 0, w: 800, name: 'one' }] }, { x: 0, y: 0, s: 1 }, { args: ['--js-flags=--expose-gc'] });
const kids = (p) => { let out = [p]; try { for (const c of execFileSync('pgrep', ['-P', String(p)]).toString().trim().split('\n').filter(Boolean)) out = out.concat(kids(+c)); } catch { /* none */ } return out; };
const pss = () => Math.round(kids(a.child.pid).reduce((t, p) => { try { return t + +fs.readFileSync(`/proc/${p}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m)[1]; } catch { return t; } }, 0) / 1024);
const look = async (name) => { await a.js('gc(); await new Promise((r) => setTimeout(r, 300)); gc();'); await sleep(2500); const m = await a.send('Performance.getMetrics'), g = (k) => m.metrics.find((x) => x.name === k)?.value; console.log(`${name.padEnd(26)} ${pss()} MB in all, page heap ${(g('JSHeapUsedSize') / 1048576).toFixed(1)} MB, ${g('Nodes')} nodes, ${g('JSEventListeners')} listeners`); };
await a.send('Performance.enable'); await look('before any drawing');
await a.press('[data-add=diagram]');
for (let i = 1; i <= ROUNDS; i++) {
  await a.until('document.querySelector(".drawing-now")', 9000); const r = await a.el('.item.open');
  await a.press('[data-add=box]'); await a.dragTo([r.x + 30 + i * 12, r.y + 40], [r.x + 90 + i * 12, r.y + 100], 4);
  if (i === 1) await look('open, first time');
  await a.press('[data-add=done]'); await a.until('!document.querySelector("#studio")', 9000);
  if (i === 1 || i % 10 === 0) await look(`closed, round ${i}`);
  if (i < ROUNDS) { const q = await a.el('.item.drawing'); await a.click(q.cx, q.cy + 60, 2); }
}
console.log('errors:', a.logs.length, a.logs[0] || ''); await a.stop(); fs.rmSync(a.home, { recursive: true, force: true, maxRetries: 5 });
