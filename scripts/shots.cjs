// Takes the README pictures by running the real app on a demo board, in a hidden window: electron scripts/shots.cjs --no-sandbox
//   docs/screenshot.png   the board          docs/diagram.jpg   its diagram, open in the full window          docs/looks.jpg   setting up looks
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cork-shot-'));
const DEMO = path.join(HOME, 'Demo');
Object.assign(process.env, { HOME, CORK_USERDATA: path.join(HOME, 'userdata'), CORK_VAULT: DEMO, CORK_TEST: '1', CORK_SHOT: '1' });
fs.mkdirSync(path.join(DEMO, 'assets'), { recursive: true });
fs.copyFileSync(path.join(__dirname, '../art/demo/photo.jpg'), path.join(DEMO, 'assets', 'photo.jpg'));
fs.copyFileSync(path.join(__dirname, '../art/demo/page.jpg'), path.join(DEMO, 'assets', 'page.jpg'));

let z = 1;
const pin = (id, c, x = 0.5, y = 0.06) => ({ id, k: 'pin', x, y, c });
const it = (o) => ({ id: 'i' + z, z: z++, text: '', rot: 0, seed: z * 7919, f: [], ...o });
const code = `export function stickyHome(sticky, papers) {
  // a sticky clings to the page it overlaps most
  let best = null, bestArea = 0;
  for (const page of papers) {
    const shared = overlap(quad(sticky), quad(page));
    if (shared > bestArea) { best = page; bestArea = shared; }
  }
  return bestArea >= area(sticky) * 0.2 ? best : null;
}`;
const items = [
  it({ type: 'card', x: 560, y: 46, w: 470, font: 'serif', fs: 19, c: '#c9493b', rot: -1.5, f: [pin('a', 1, 0.5, 0.09)], text: '# Thesis board\nEverything for chapter three, in one place.' }),
  it({ type: 'scrap', x: 96, y: 300, w: 370, font: 'sans', fs: 15, rot: 1.6, f: [pin('b', 2, 0.5, 0.04)], text: '## Reading notes\n- [x] Collect the sources\n- [x] Skim the methods\n- [ ] Compare ==sample sizes==\n\n> [!tip] Markdown\n> Headings, lists, tables and `code` all render.\n\n$$\n\\hat{\\beta} = (X^\\top X)^{-1} X^\\top y\n$$' }),
  it({ type: 'sticky', x: 110, y: 70, w: 220, font: 'hand', fs: 21, c: '#fdf08a', rot: -4, text: 'Ask Priya about\nthe **1998** survey\nbefore Friday!' }),
  it({ type: 'photo', x: 590, y: 300, w: 340, rot: 2.5, asset: 'photo', ar: 600 / 900, f: [pin('c', 0, 0.5, 0.05)] }),
  it({ type: 'pdf', x: 965, y: 425, w: 270, rot: -3, asset: 'page', ar: 1100 / 850, f: [{ id: 't', k: 'tape', x: 0.5, y: 0.01, c: 2, r: -3, l: 110 }] }),
  it({ type: 'code', x: 1090, y: 150, w: 450, font: 'mono', fs: 11.5, lang: 'js', rot: -1, f: [pin('d', 3, 0.5, 0.06)], text: code }),
  it({ type: 'mini', x: 395, y: 560, w: 118, font: 'hand', fs: 15, c: '#ffb3c7', rot: 6, text: 'cite\nthis!' }),
  it({ type: 'sticky', x: 1300, y: 540, w: 210, font: 'hand', fs: 20, c: '#b9eeb0', rot: 3, text: 'Figure 3 goes\nwith the photo\n→ yarn them' }),
  it({ type: 'mini', x: 1160, y: 500, w: 118, font: 'hand', fs: 15, c: '#a9e2f5', rot: -5, text: 'p. 42' }),
];

// Drawings are files named after what is in them. The app makes their pictures itself, a moment after it has started.
const { PACKS } = require('../src/icons.mjs');
let n = 0;
const shape = (o) => ({ id: 'e' + ++n, angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null,
  seed: n * 7919, version: 2, versionNonce: n, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false, roundness: null, ...o });
const route = (type, points, o) => { // a line or an arrow through these points
  const [x, y] = points[0], d = points.map(([a, b]) => [a - x, b - y]), size = (i) => Math.max(...d.map((p) => p[i])) - Math.min(...d.map((p) => p[i]));
  return shape({ type, x, y, width: size(0), height: size(1), points: d, lastCommittedPoint: null, startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: type === 'arrow' ? 'arrow' : null, ...o });
};
const words = (cx, cy, text, fontSize = 20, o) => { // in the hand font, around a middle
  const l = text.split('\n'), width = Math.max(...l.map((t) => t.length)) * fontSize * 0.52, height = l.length * fontSize * 1.25;
  return shape({ type: 'text', x: cx - width / 2, y: cy - height / 2, width, height, text, originalText: text, fontSize, fontFamily: 5, textAlign: 'center', verticalAlign: 'middle', containerId: null, lineHeight: 1.25, autoResize: true, ...o });
};
const icon = (name, X, Y, k = 1) => PACKS.flatMap((p) => Object.entries(p.items)).find(([names]) => names.split('|')[0] === name)[1].map(({ points, ...p }) => {
  const at = { x: X + p.x * k, y: Y + p.y * k }, rest = { roundness: null, ...p, ...at };
  return points ? route(p.type, points.map(([a, b]) => [at.x + a * k, at.y + b * k]), rest) : shape({ ...rest, width: p.width * k, height: p.height * k });
});
const box = (x, y, width, height, backgroundColor, text, type = 'rectangle') => [shape({ type, x, y, width, height, backgroundColor, roundness: type === 'rectangle' ? { type: 3 } : null }), words(x + width / 2, y + height / 2, text)];
function drawing(elements) {
  const text = JSON.stringify({ type: 'excalidraw', version: 2, source: 'corkboard', appState: {}, files: {}, elements }), name = crypto.createHash('sha256').update(text).digest('hex').slice(0, 20);
  fs.mkdirSync(path.join(DEMO, 'drawings'), { recursive: true });
  fs.writeFileSync(path.join(DEMO, 'drawings', name + '.excalidraw'), text);
  return name;
}
const sheet = (o) => it({ type: 'drawing', format: 1, stock: 'white', still: null, text: 'Drawing', ar: o.rect[3] / o.rect[2], ...o });
items.push(sheet({ stock: 'graph', x: 526, y: 624, w: 428, rot: -1.2, rect: [-8, 14, 784, 400], f: [pin('g', 4, 0.5, 0.05)], src: drawing([
  ...icon('Team', 40, 52, 1.05), words(94, 172, '1,204 people'),
  route('arrow', [[162, 104], [226, 104]]), ...box(234, 66, 150, 76, '#a5d8ff', 'Survey, 1998'),
  route('arrow', [[310, 150], [310, 214]]), ...box(226, 222, 168, 128, '#ffec99', 'Answered\nit all?', 'diamond'),
  route('arrow', [[222, 286], [158, 286]]), words(192, 264, 'no', 18), ...box(26, 250, 126, 72, '#ffc9c9', '87 left out'),
  route('arrow', [[400, 286], [474, 286]]), words(434, 264, 'yes', 18), ...icon('Database', 486, 236), words(536, 362, 'Results'),
  route('arrow', [[536, 226], [536, 160]]), ...icon('Chart', 488, 48, 1.02), route('arrow', [[604, 98], [650, 98]]), words(698, 98, 'Figure 3', 22, { strokeColor: '#e03131' }),
]) }));
// The tracing. Its sheet has the board's own coordinates, so a spot on the photo can be worked out from where the photo hangs.
const onPhoto = (u, v) => { const a = (2.5 * Math.PI) / 180, k = 318 / 900, x = 11 + u * k - 170, y = 11 + v * k - 118.5; return [760 + x * Math.cos(a) - y * Math.sin(a), 418.5 + x * Math.sin(a) + y * Math.cos(a)]; };
const pencil = { strokeColor: '#2b2622', roundness: { type: 2 } }, red = { strokeColor: '#c92a2a' }, [sx, sy] = onPhoto(620, 250);
const B = [628, 352, 322, 236];
items.push(sheet({ stock: 'butter', x: B[0], y: B[1], w: B[2], rect: B, f: [-1, 1].map((side) => ({ id: 'b' + side, k: 'tape', x: side < 0 ? 15 / B[2] : 1 - 15 / B[2], y: 14 / B[3], c: 4, r: 38 * side, l: 74 })), src: drawing([
  route('line', [[130, 454], [250, 450], [340, 453], [430, 463], [520, 482], [640, 515]].map((p) => onPhoto(...p)), pencil),
  route('line', [[338, 600], [400, 570], [470, 545], [560, 525], [650, 515], [760, 510], [900, 517]].map((p) => onPhoto(...p)), pencil),
  shape({ type: 'ellipse', x: sx - 22, y: sy - 22, width: 44, height: 44, ...pencil }),
  words(740, 566, 'trace only the skyline', 17, red), route('arrow', [[842, 562], [872, 548], [880, 522]], { ...red, roundness: { type: 2 } }),
]) }));
const looks = [['Chapter three', 545, -48, 500], ['Reading notes', 62, 286, 470], ['The skyline', 540, 288, 484], ['Who answered', 500, 606, 484], ['The code', 1072, 96, 486]].map(([name, x, y, w], i) => ({ id: 'l' + i, name, x, y, w }));
const yarns = [
  { id: 'y2', a: ['i4', 'c'], b: ['i6', 'd'], c: '#2f6fd1', sl: 0.5 },
  { id: 'y3', a: ['i2', 'b'], b: ['i4', 'c'], c: '#d7352a', sl: 0.55 },
];
fs.writeFileSync(path.join(DEMO, 'board.json'), JSON.stringify({ S: { items, yarns, looks }, V: { x: 0, y: 0, s: 1 } }));

const { app, BrowserWindow } = require('electron');
require('../electron/main.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0], js = (code) => win.webContents.executeJavaScript(`(() => { ${code} })()`);
  const until = async (code) => { for (let i = 0; i < 150; i++, await sleep(100)) if (await js('return !!(' + code + ')').catch(() => false)) return; throw new Error('waited in vain for ' + code); };
  const shot = async (file) => { const img = (await win.webContents.capturePage()).resize({ width: 1600 }); fs.writeFileSync(path.join(__dirname, '../docs', file), /png$/.test(file) ? img.toPNG() : img.toJPEG(90)); console.log('wrote docs/' + file); };
  try {
    win.setContentSize(1600, 960);
    await until('window.__ready');
    await js('document.querySelector("#chip").textContent = "Thesis board"; document.querySelector("#hint").remove();');
    await until('document.querySelectorAll(".drawing .still").length === 2'); // the app has drawn their pictures
    await sleep(1200); await shot('screenshot.png');

    await js('document.querySelector(".on-graph .content").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))');
    await until('document.querySelector(".drawing-now")'); await js('document.querySelector("[data-icons]").click()');
    await until('document.querySelectorAll(".room-icon canvas").length > 8'); await sleep(1200); await shot('diagram.jpg');
    await js('document.querySelector("[data-add=done]").click()'); await until('!document.querySelector("#studio") && !document.querySelector(".flight")');

    for (let i = 0; i < 2; i++) await js('document.querySelector("#viewport").dispatchEvent(new WheelEvent("wheel", { deltaY: 40, ctrlKey: true, clientX: 800, clientY: 420, bubbles: true, cancelable: true }))');
    await js('document.querySelector("#present").click()'); await sleep(1200); await shot('looks.jpg');
  } catch (e) { console.error(e); process.exitCode = 1; }
  fs.rmSync(HOME, { recursive: true, force: true });
  app.exit(process.exitCode || 0);
});
