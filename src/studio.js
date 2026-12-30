// What every drawing needs, open or not: reading scenes, making pictures of them, and turning them into files and back.
// With room.js, which is the editor itself, the only file that knows Excalidraw. It never reads or writes files.
import { convertToExcalidrawElements, exportToBlob, exportToCanvas, exportToSvg, getCommonBounds, hashElementsVersion, isInvisiblySmallElement } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

window.EXCALIDRAW_ASSET_PATH ||= new URL('./excalidraw/', document.baseURI).href; // its fonts, see scripts/excalidraw.vite.mjs

export const HAND = 5; // Excalifont
const MIME = 'application/vnd.excalidraw+json';
const PAPER = '#ffffff'; // background written into new files, so they look normal in Excalidraw itself
export const INK = { white: '#1e1e1e', graph: '#1e1e1e', kraft: '#1e1e1e', butter: '#2b2622' };
export const DEFAULTS = {
  currentItemFontFamily: HAND, currentItemRoundness: 'sharp', currentItemArrowType: 'sharp', currentItemRoughness: 1,
  currentItemStrokeWidth: 2, currentItemStrokeStyle: 'solid', currentItemFillStyle: 'hachure', currentItemOpacity: 100,
};
const frames = { enabled: true, clip: true, outline: true, name: true };

/* ---------- scenes ---------- */
const KNOWN = new Set(['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'draw', 'freedraw', 'text', 'image', 'frame', 'magicframe', 'embeddable', 'iframe']);
export const alive = (scene) => (scene?.elements || []).filter((e) => e && !e.isDeleted);
// An embedded web page would load itself. As an "embeddable" that is never approved it is a plain labelled box.
const tame = (e) => {
  if (e.type === 'iframe') e = { ...e, type: 'embeddable' };
  return Array.isArray(e.groupIds) ? e : { ...e, groupIds: [] }; // anything else brings the whole editor down at the first click
};
export const readable = (elements) => elements.filter((e) => KNOWN.has(e.type)).map(tame);
export const box = (elements) => (elements.length ? getCommonBounds(elements).map((n) => +n.toFixed(2)) : null);
function usedFiles(elements, files = {}) {
  const out = {};
  for (const e of elements) if (e.fileId && files[e.fileId]?.dataURL) out[e.fileId] = files[e.fileId];
  return out;
}
export const withData = (files = {}) => Object.fromEntries(Object.entries(files).filter(([, f]) => /^data:/i.test(f?.dataURL))); // never one from the web: fetching it would tell its owner who opened the drawing
/** What was copied from another drawing, without its pictures from the web. Any other text as it is. */
export function tidy(text) {
  if (!/^\s*\{[^]*"excalidraw/.test(text)) return text;
  try { const d = JSON.parse(text); return JSON.stringify({ ...d, ...(Array.isArray(d.elements) ? { elements: readable(d.elements) } : {}), files: withData(d.files) }); } catch { return text; }
}
/** Excalidraw takes everything it drew off the page when it crashes. Says so once. */
export function watch(mount, fell) {
  const o = new MutationObserver(() => { if (!mount.querySelector('.excalidraw')) { o.disconnect(); fell(); } });
  o.observe(mount, { childList: true }); return () => o.disconnect();
}
/** Thrown when Excalidraw itself has crashed. It then reports an empty drawing, which must never be saved. */
export const fallen = () => Object.assign(new Error('The drawing tools have stopped.'), { fallen: true });
const makeScene = (elements, from) => ({
  ...from, type: 'excalidraw', version: from?.version || 2, source: from?.source || 'https://github.com/Kabramba/corkboard', elements,
  appState: { ...(from?.appState || { gridSize: 20 }), viewBackgroundColor: from?.appState?.viewBackgroundColor || PAPER }, files: {},
});

/* ---------- pictures ---------- */
// Excalidraw frames an export by its content. An invisible speck up and to the left of everything, and as much negative
// padding, move the origin to the corner of the rectangle we want.
function framed(elements, [X, Y]) {
  const [x, y] = elements.length ? getCommonBounds(elements) : [X, Y], t = Math.max(0, X - x, Y - y) + 40; // and past the names over its frames
 
  const speck = { type: 'rectangle', id: 'speck', x: X - t, y: Y - t, width: 1, height: 1, opacity: 0, strokeColor: 'transparent', backgroundColor: 'transparent', roughness: 0 };
  return {
    elements: [...elements, speck], exportPadding: -t,
    appState: { exportBackground: false, viewBackgroundColor: 'transparent', exportWithDarkMode: false, frameRendering: frames },
  };
}
export const still = (elements, files, rect, px) => {
  const scale = px / Math.max(rect[2], rect[3]);
  return exportToCanvas({ ...framed(elements, rect), files, getDimensions: () => ({ width: Math.round(rect[2] * scale), height: Math.round(rect[3] * scale), scale }) });
};
export async function svg(elements, files, rect) {
  const s = await exportToSvg({ ...framed(elements, rect), files });
  s.setAttribute('viewBox', `0 0 ${rect[2]} ${rect[3]}`); s.setAttribute('width', rect[2]); s.setAttribute('height', rect[3]);
  return new XMLSerializer().serializeToString(s);
}
// px is the longer side of the canvas in pixels.
export const render = ({ scene, files, rect, px }) => still(readable(alive(scene)), { ...withData(scene?.files), ...files }, rect, px);
export const renderSvg = ({ scene, files, rect }) => svg(readable(alive(scene)), { ...withData(scene?.files), ...files }, rect);

// The hand font has to be there before anything is measured, or words are cut off.
let fontsReady;
export const loadFonts = () => (fontsReady ||= exportToCanvas({ elements: [{ type: 'text', id: 'a', x: 0, y: 0, width: 9, height: 25, text: 'a', fontSize: 20, fontFamily: HAND, lineHeight: 1.25 }], files: null })
  .then(() => document.fonts.load('20px Excalifont', 'a')));

/** Remembers a drawing as it came from disk, so that shapes nobody touched are written back exactly as they were. */
export function keeper(api, scene) {
  const all = alive(scene), original = new Map(all.map((e) => [e.id, e]));
  const strange = []; // elements this Excalidraw cannot read: kept aside, put back where they were
  all.forEach((e, i) => { if (!KNOWN.has(e.type)) strange.push([e, all[i - 1]?.id]); });
  const webPages = new Set(all.filter((e) => e.type === 'iframe').map((e) => e.id));
  const blank = (e) => e.type === 'text' && !(e.originalText || e.text);
  const solid = () => api.getSceneElements().filter((e) => !blank(e) && !isInvisiblySmallElement(e));
  const content = (list) => JSON.stringify(list.map(({ version, versionNonce, updated, index, ...e }) => e));
  const first = new Map(); // id -> version and nonce when it was opened
  for (const e of api.getSceneElements()) if (original.has(e.id)) first.set(e.id, [e.version, e.versionNonce]);
  const key0 = hashElementsVersion(api.getSceneElementsIncludingDeleted()), content0 = content(solid());
  function saved(now) { // the drawing as it goes to disk
    const out = now.map((e) => {
      const was = first.get(e.id);
      if (was && was[0] === e.version && was[1] === e.versionNonce) return original.get(e.id); // untouched: exactly as it was in the file
      const c = { ...e }; if (webPages.has(e.id)) c.type = 'iframe'; if (c.points) c.lastCommittedPoint = null;
      return c;
    });
    for (const [e, after] of strange) { const i = out.findIndex((x) => x.id === after); out.splice(i < 0 ? (after ? out.length : 0) : i + 1, 0, e); }
    return out;
  }
  return {
    solid, key0,
    pack() {
      const now = solid(), elements = saved(now), to = makeScene(elements, scene), used = new Set(elements.map((e) => e.fileId).filter(Boolean));
      for (const [id, f] of Object.entries(scene?.files || {})) if (used.has(id) && !f?.dataURL) to.files[id] = f; // notes the store keeps there
      const changed = hashElementsVersion(api.getSceneElementsIncludingDeleted()) !== key0 && content(now) !== content0;
      return { scene: to, files: usedFiles(elements, api.getFiles()), bounds: box(now), changed, empty: !elements.length };
    },
  };
}

/* ---------- files in and out ---------- */
const latin = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const bytesOf = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
async function unpack(json) { // Excalidraw's envelope around a scene inside a picture
  const d = JSON.parse(json); if (!('encoded' in d)) return d;
  const raw = bytesOf(d.encoded);
  return JSON.parse(d.compressed ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).text() : new TextDecoder().decode(raw));
}
async function pack(json) {
  const bytes = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
  return JSON.stringify({ version: '1', encoding: 'bstring', compressed: true, encoded: latin(new Uint8Array(bytes)) });
}
async function readScene(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (latin(bytes.subarray(0, 8)) === '\x89PNG\r\n\x1a\n') {
    const dv = new DataView(bytes.buffer);
    for (let p = 8; p + 12 <= bytes.length;) {
      const n = dv.getUint32(p), type = latin(bytes.subarray(p + 4, p + 8)), end = p + 8 + n;
      if (type === 'tEXt' && end <= bytes.length) { const t = latin(bytes.subarray(p + 8, end)), i = t.indexOf('\0'); if (t.slice(0, i) === MIME) return unpack(t.slice(i + 1)); }
      p = end + 4;
    }
    throw new Error('This picture holds no drawing');
  }
  const text = new TextDecoder().decode(bytes);
  if (/^\s*</.test(text)) {
    const m = text.includes(`payload-type:${MIME}`) && text.match(/<!-- payload-start -->\s*(.+?)\s*<!-- payload-end -->/s);
    if (!m) throw new Error('This picture holds no drawing');
    const raw = atob(m[1]), version = text.match(/<!-- payload-version:(\d+) -->/)?.[1] || '1';
    return unpack(version === '1' ? new TextDecoder().decode(bytesOf(raw)) : raw);
  }
  return JSON.parse(text);
}
const piece = (name, elements, from, files, bounds = box(readable(elements))) => ({ name, scene: makeScene(elements, from), files: usedFiles(elements, files), bounds });

// One entry per frame in the file, then the whole drawing; without frames just one, named after the file.
export async function importFile(blob) {
  const d = await readScene(blob);
  if (!['excalidraw', 'excalidraw/clipboard', 'excalidraw-api/clipboard'].includes(d?.type) || !Array.isArray(d.elements)) throw new Error('This is not an Excalidraw drawing');
  if (d.type === 'excalidraw-api/clipboard') { await loadFonts(); d.elements = convertToExcalidrawElements(d.elements); }
  const all = alive(d), name = (blob.name || '').replace(/(\.(excalidraw|png|svg|json))+$/i, '') || 'Drawing';
  const list = all.filter((e) => e.type === 'frame' || e.type === 'magicframe').map((f, i) => {
    const ids = new Set(all.filter((e) => e.frameId === f.id).map((e) => e.id));
    const kids = all.filter((e) => ids.has(e.id) || ids.has(e.containerId)).map((e) => ({ ...e, frameId: null }));
    return piece(f.name || `Frame ${i + 1}`, kids, d, d.files, [f.x, f.y, f.x + f.width, f.y + f.height]);
  });
  return [...list, piece(list.length ? 'Whole drawing' : name, all, d, d.files)];
}
export async function fromMermaid(text) {
  const [{ parseMermaidToExcalidraw }] = await Promise.all([import('@excalidraw/mermaid-to-excalidraw'), loadFonts()]);
  const code = text.trim().replace(/^```\s*mermaid[^\n]*\n([\s\S]*?)\n?```$/i, '$1');
  const { elements, files } = await parseMermaidToExcalidraw(code);
  roomy(elements);
  return [piece('Diagram', convertToExcalidrawElements(elements, { regenerateIds: true }), null, files)];
}
// Mermaid sizes its shapes for a smaller font, and only half of a diamond's width is for words, so words were cut in two.
// The label gets a little smaller, then the shape wider; arrows keep touching its outline.
function roomy(elements) {
  const pen = document.createElement('canvas').getContext('2d');
  for (const e of elements) {
    const share = { diamond: .5, ellipse: Math.SQRT1_2, rectangle: 1 }[e.type];
    if (!share || !e.label?.text || !e.width) continue;
    pen.font = '100px Excalifont';
    const word = Math.max(...e.label.text.split(/\s+/).map((w) => pen.measureText(w).width)) / 100, size = e.label.fontSize || 20, pad = e.type === 'rectangle' ? 11 : 12;
    const fits = (e.width * share - pad) / word; // the font size at which the longest word just fits
    if (fits >= size) continue;
    e.label.fontSize = Math.max(Math.min(size, 16), Math.floor(fits));
    const w = Math.max(e.width, Math.ceil((e.label.fontSize * word + pad) / share)), grow = w / e.width, mid = e.x + e.width / 2;
    if (grow === 1) continue;
    e.x = mid - w / 2; e.width = w;
    for (const a of elements) if (a.type === 'arrow' && a.points?.length > 1) {
      if (a.start?.id === e.id) { const d = (a.x - mid) * (grow - 1); a.x += d; a.points = a.points.map(([x, y], i) => (i ? [x - d, y] : [x, y])); }
      if (a.end?.id === e.id) { const [x, y] = a.points.at(-1); a.points = [...a.points.slice(0, -1), [x + (a.x + x - mid) * (grow - 1), y]]; }
    }
  }
}
// background: a colour, true for the drawing's own, or nothing for transparent. Pictures are put back in, so the file is complete.
export async function exportAs(kind, { scene, files, background = false }) {
  const elements = alive(scene), all = usedFiles(elements, { ...withData(scene.files), ...files }), full = { ...scene, elements, files: all };
  if (kind === 'excalidraw') return new Blob([JSON.stringify(full, null, 2)], { type: MIME });
  const own = scene.appState?.viewBackgroundColor || PAPER, paint = background === true ? own : background;
  const opts = { elements, files: all, exportPadding: 16, appState: { ...scene.appState, exportEmbedScene: true, exportBackground: !!paint, viewBackgroundColor: paint || own, frameRendering: frames } };
  if (kind === 'png') return exportToBlob({ ...opts, mimeType: 'image/png', getDimensions: (w, h) => ({ width: w * 2, height: h * 2, scale: 2 }) });
  if (kind === 'svg') {
    const s = await exportToSvg(opts), inside = [...s.querySelector('metadata').childNodes].find((n) => n.nodeType === 3);
    inside.data = btoa(await pack(JSON.stringify(full))); // Excalidraw's own copy leaves out shapes it does not know
    return new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' });
  }
  throw new Error(`Cannot export as ${kind}`);
}
