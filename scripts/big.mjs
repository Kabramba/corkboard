// A made-up system diagram with n figures: frames of labelled boxes joined by arrows, as an Excalidraw file.
export function big(n = 500) {
  const el = [], at = { angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100, groupIds: [], frameId: null, version: 2, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false, roundness: null };
  const put = (o) => { const e = { ...at, seed: el.length * 7919 + 1, versionNonce: el.length + 1, ...o }; el.push(e); return e; };
  const fills = ['#a5d8ff', '#b2f2bb', '#ffec99', '#ffc9c9', '#d0bfff', 'transparent'], inFrame = 12, frames = Math.ceil(n / (inFrame * 2)), cols = Math.ceil(Math.sqrt(frames * 1.3));
  let made = 0;
  for (let f = 0; f < frames; f++) {
    const X = (f % cols) * 1040, Y = Math.floor(f / cols) * 700, id = 'f' + f; let last = null;
    for (let i = 0; i < inFrame && made < n; i++) {
      const x = X + 40 + (i % 4) * 245, y = Y + 50 + Math.floor(i / 4) * 195, b = `b${f}_${i}`, type = ['rectangle', 'rectangle', 'diamond', 'ellipse'][(i + f) % 4], text = `Part ${f + 1}.${i + 1}`;
      const s = put({ id: b, type, x, y, width: 180, height: 110, frameId: id, backgroundColor: fills[(i + f) % 6], fillStyle: i % 3 ? 'solid' : 'hachure', roundness: type === 'rectangle' ? { type: 3 } : null, boundElements: [{ type: 'text', id: 't' + b }] }); made++;
      put({ id: 't' + b, type: 'text', x: x + 52, y: y + 43, width: 76, height: 25, frameId: id, strokeWidth: 1, fontSize: 20, fontFamily: 5, text, originalText: text, textAlign: 'center', verticalAlign: 'middle', containerId: b, lineHeight: 1.25, autoResize: true });
      if (last && i % 4 && made < n) { const a = `a${b}`, bind = (e) => ({ elementId: e.id, focus: 0, gap: 4 });
        put({ id: a, type: 'arrow', x: last.x + 184, y: y + 55, width: 57, height: 0, frameId: id, points: [[0, 0], [57, 0]], lastCommittedPoint: null, startBinding: bind(last), endBinding: bind(s), startArrowhead: null, endArrowhead: 'arrow', elbowed: false });
        last.boundElements.push({ type: 'arrow', id: a }); s.boundElements.push({ type: 'arrow', id: a }); made++; }
      last = s;
    }
    put({ id, type: 'frame', name: `Module ${f + 1}`, x: X, y: Y, width: 1000, height: 640, strokeColor: '#bbb', strokeWidth: 2, roughness: 0 });
  }
  return { type: 'excalidraw', version: 2, source: 'corkboard', appState: { gridSize: 20, viewBackgroundColor: '#ffffff' }, files: {}, elements: el };
}
