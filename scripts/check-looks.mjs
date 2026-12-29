// Presenting, used the way a person would: node scripts/check-looks.mjs [folder for screenshots]
import fs from 'node:fs';
import path from 'node:path';
import { app, sleep, sixty } from './drive.mjs';

const SHOTS = process.argv[2], res = [];
const check = (name, ok, extra = '') => { res.push(!!ok); console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${extra ? '  ' + extra : ''}`); };
const a = await app(sixty(12), { x: 60, y: 60, s: 0.6 });
const shot = (n) => SHOTS && a.shot(path.join(SHOTS, n + '.png'));
const mode = () => a.js('return document.body.dataset.mode || "board"');
const view = () => a.js('const m = new DOMMatrix(getComputedStyle(document.querySelector("#world")).transform); return [m.e, m.f, m.a]');
const near = (p, q, e = 1) => p.every((v, i) => Math.abs(v - q[i]) <= (i === 2 ? 0.002 : e));
const button = (t) => a.js(`const b = [...document.querySelectorAll('button')].find((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden' && (b.textContent.trim() === ${JSON.stringify(t)} || b.title === ${JSON.stringify(t)})); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]`);
const press = async (t) => { const p = await button(t); if (!p) throw new Error('no button: ' + t); await a.click(...p); };
try {
  await sleep(600); await shot('l1-board'); await press('Present'); await sleep(300);
  check('Present opens set-up without the bottom bar', (await mode()) === 'presenting-setup' && (await a.js('return getComputedStyle(document.querySelector("#dock")).display === "none"'))); await shot('l2-empty');
  await press('Add look'); await sleep(250); const n = () => (a.saved().S.looks || []).length;
  await a.wheel(500, 500, -240, true); await sleep(700); await press('Add look'); await sleep(200);
  await a.dragTo([1100, 900], [300, 500]); await sleep(300); await press('Add look'); await sleep(700);
  check('Add look frames what is on screen', n() === 3, JSON.stringify(a.saved().S.looks)); await shot('l3-setup');
  await a.key('z', { mods: 2 }); await sleep(600); check('Ctrl+Z takes the last one back', n() === 2); await press('Add look'); await sleep(600);
  const before = fs.readFileSync(path.join(a.vault, 'board.json')), v0 = await view();
  await press('Play'); await sleep(2200); check('Play hides everything else', (await mode()) === 'showing' && !(await button('Play')) && !(await button('Present'))); await shot('l4-show');
  await a.key('Home'); await sleep(2000); const v1 = await view(); await a.key('ArrowRight'); await sleep(2000); const v2 = await view(); check('Right glides to the next look', !near(v1, v2)); await shot('l5-second');
  await a.key('ArrowLeft'); await sleep(2000); check('Left goes back to the same place', near(await view(), v1));
  await a.click(600, 500); await sleep(2000); check('a click goes on too', near(await view(), v2));
  await a.key('Delete'); await a.key('z', { mods: 2 }); await a.wheel(600, 500, 200, false); await a.dragTo([500, 500], [900, 700]); await sleep(1800);
  check('nothing on the board can be touched', (await a.js('return document.querySelectorAll(".item:not(.board)").length')) === 12);
  await a.key('1'); await sleep(2000); check('1 jumps to the first', near(await view(), v1));
  await a.key('Escape'); await sleep(1900); check('Esc comes back to where it was', (await mode()) === 'presenting-setup' && near(await view(), v0), `${v0} / ${await view()}`);
  await sleep(700); check('a show writes nothing', fs.readFileSync(path.join(a.vault, 'board.json')).equals(before));
  for (let i = 0; i < 3 && (await mode()) !== 'board'; i++) { await a.key('Escape'); await sleep(300); } check('Esc leaves set-up', (await mode()) === 'board' && (await a.js('return getComputedStyle(document.querySelector("#dock")).display !== "none"')));
  await a.key('F5'); await sleep(2000); check('F5 plays from the board', (await mode()) === 'showing'); await a.key('Escape'); await sleep(1800); check('and comes back to it', (await mode()) === 'board');
  await a.press('[data-add=diagram]'); await a.until('document.querySelector(".drawing-now")', 9000); check('Present is hidden while drawing', !(await button('Present'))); await a.key('F5'); await sleep(200); check('and F5 does nothing there', (await mode()) === 'drawing'); await a.press('[data-add=done]'); await sleep(900);
  check('no errors in the page', !a.logs.length, a.logs.slice(0, 2).join(' | '));
} catch (e) { check('run completed', false, e.stack); await shot('l-error'); }
await a.stop(); fs.rmSync(a.home, { recursive: true, force: true, maxRetries: 5 });
const bad = res.filter((x) => !x).length; console.log(`\n${res.length - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
