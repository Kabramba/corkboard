// Kills the app at random moments while drawing and while a drawing is being put away, then opens it again.
// Every sheet must come back readable, with everything drawn more than 4 seconds before the kill: node scripts/check-crash.mjs [rounds]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { app, sleep } from './drive.mjs';

const ROUNDS = +process.argv[2] || 50, LOST_MAX = 4000;
let bad = 0, recovered = 0, worst = 0;
const fail = (n, why) => { bad++; console.log(`  FAIL round ${n}: ${why}`); };
let home, a = await app({ items: [], yarns: [], looks: [{ id: 'l', x: 0, y: 0, w: 800, name: 'one' }] }, { x: 0, y: 0, s: 1 });
home = a.home;
const sceneOf = (it) => { const b = fs.readFileSync(path.join(a.vault, 'drawings', it.src + '.excalidraw')); if (createHash('sha256').update(b).digest('hex').slice(0, 20) !== it.src) throw new Error('content does not match its name'); return JSON.parse(b); };
await a.press('[data-add=diagram]'); await a.until('document.querySelector(".drawing-now")', 9000); await sleep(200);
await a.press('[data-add=done]'); await a.until('!document.querySelector("#studio")'); await sleep(400);
let have = 0; // shapes known to be drawn, all rounds
for (let n = 1; n <= ROUNDS; n++) {
  const it = a.saved().S.items[0];
  if (!(await a.until(`document.querySelector('[data-id="${it.id}"] .content')`, 15000))) { fail(n, 'the sheet is not on the board'); break; }
  await a.js(`document.querySelector('[data-id="${it.id}"] .content').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
  if (!(await a.until('document.querySelector(".drawing-now")', 9000))) { fail(n, 'the sheet did not open'); break; }
  const r = { x: 544, y: 315 }, at = [], during = n % 2 === 0, stop = 300 + Math.random() * (during ? 1500 : 6500), t0 = Date.now();
  const draw = async () => { const x = r.x + 20 + Math.random() * 480, y = r.y + 20 + Math.random() * 330; await a.key('r'); await a.dragTo([x, y], [x + 30, y + 24], 3); at.push(Date.now()); await sleep(60 + Math.random() * 200); };
  try {
    while (Date.now() - t0 < stop) await draw();
    if (during) { a.press('[data-add=done]').catch(() => {}); await sleep(Math.random() * 700); } // in the middle of being put away
  } catch { /* killed below either way */ }
  const killed = Date.now(); await a.stop('SIGKILL');
  a = await app(null, null, { home }); await sleep(500);
  const now = a.saved().S.items.filter((i) => i.type === 'drawing');
  if (now.length !== 1) fail(n, `${now.length} sheets after the restart`);
  let count = 0; try { count = now[0].src ? sceneOf(now[0]).elements.length : 0; } catch (e) { fail(n, e.message); }
  const must = have + at.filter((t) => killed - t > LOST_MAX).length, most = have + at.length;
  if (count < must || count > most) fail(n, `${count} shapes, expected ${must} to ${most}`);
  const first = at[count - have]; if (first) worst = Math.max(worst, killed - first); // the oldest shape that did not make it
  if (now[0].recovered) recovered++;
  if (a.drafts().length) fail(n, 'a draft was left behind');
  if (a.logs.length) fail(n, a.logs[0]);
  have = count;
  if (n % 10 === 0) console.log(`  ${n} kills, ${have} shapes on the sheet, ${recovered} recoveries, at most ${(worst / 1000).toFixed(1)} s of drawing lost`);
}
await a.stop(); fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
console.log(bad ? `\n${bad} problems` : `\nnothing was lost beyond the last ${(worst / 1000).toFixed(1)} s in ${ROUNDS} kills`);
process.exit(bad ? 1 : 0);
