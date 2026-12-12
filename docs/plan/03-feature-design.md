# 03 · Feature design: Diagrams, Frames, Butter Paper (Corkboard v2)

Base: `6092bcb` (v1.2.0, tag `gold-v2`). Branch: `plan/v2-diagrams-frames-butter-paper`.
This file holds the specs and technical design. Branches, phases, tests, CI, risks and the verification report are in `04-roadmap-testing-and-verification.md`. Nothing here is implemented yet.

**Labels**
- **[CODE]** read in `/home/kabramba/corkboard_app`, cited as path › symbol.
- **[LIB]** read in `@excalidraw/excalidraw@0.18.1` (and its siblings) under `/home/kabramba/Applications/excalidraw-workspace/node_modules`. `XL/` is short for `.../@excalidraw/excalidraw`.
- **[WS]** read in the Excalidraw Workspace code at `origin/claude/cool-bell-dtvg4j` (`569fb6b`).
- **[MEASURED]** run during planning (harness `/tmp/claude-1000/s/169352013462/scratchpad/exb`).
- **[EXTERNAL]** a claim from outside that nobody checked.
- **[DESIGN]** a proposal.
- **[OWNER-DECISION]** waits on the owner (J-numbers, §11; mapped to D1–D26 in `README.md` §7).
- **[UNVERIFIED]** must be proven by a spike or test before anyone relies on it.

Spot-checked against the files while writing this document [CODE]:
- `src/main.js` › `STICKS_TO = ['pdf','code','scrap']`.
- `flush()` = blur + `save()`.
- `beforeunload` alone uses `vault.saveSync`.
- `raise()` uses the global `++zTop`.
- Undo matches `e.key === 'z'`.
- Boot adopts `S = b.S` only when `b?.S?.items?.length`.
- `electron/main.js` › `autoHideMenuBar: true`.
- Menu `Boards…` = `CmdOrCtrl+O`; `Settings…` = `CmdOrCtrl+,`.
- `saveTo` drops writes when `dir !== vault.dir`.
- Tray items call `switchTo(p)` directly.
- `src/desk.js` › `desk.onUi` opens the panel or settings with no guard.
- `.github/workflows/ci.yml` › push `branches: [main]`, `timeout-minutes: 10`.
- `package.json` › `build.files` = `dist/**`, `electron/**`, `package.json`.

---

## 1. The idea in one paragraph

The board stays a DOM corkboard: papers tilt, lift, sway and are fastened with pins, tape and yarn. v2 adds **drawing paper**: one new item type, `drawing`, with a `stock` property. Opaque stocks (white, graph, kraft) are **Diagrams**. The translucent stock (`butter`) is **Butter Paper**. On the board every drawing is a still SVG **print**, so no Excalidraw code runs. Double-clicking one opens **drafting mode**, where the real Excalidraw 0.18.1 editor is mounted, lined up over that one sheet. **Board frames** are a second new type, `frame`. A frame is a named zone in its own bottom layer; it carries the papers whose centres lie inside it and can be photographed. Frames *inside* drawings are plain Excalidraw frames, and on import they can be torn out as separate sheets. One engine, one file format (`.excalidraw`), one lazily loaded editor host, one print path.

Rejected readings, kept for the record [DESIGN]:
- Excalidraw as the whole board. Briefing 10 §2 imagines this; it would delete sway, pins and tape.
- Shapes drawn directly on bare cork.
- A board-wide markup layer.
- Stored frame membership. Rejected for v2 in favour of computed membership (§4.3).

---

## 2. Shared groundwork (needed by all three features)

| # | Change | Why [CODE evidence] |
|---|---|---|
| G1 | **Type registry** `src/types.js`: `TYPES[type] = {def, layer:'frame'\|'paper', spawn:'pin'\|'none'\|'tape2'\|'pin2', tilt, rotatable, swayGain, swayDamp, lift, clip, render(el,it), bar(it), open(it), sticksTo, clings, tapeTarget, blocksSticking, resize:'w'\|'scale'\|'box'\|'roll', h:'dom'\|'stored'}` | Type behaviour is scattered over `STICKS_TO`, `isSticky`, `TEXT`, `DEF`, `clip()`, `addItem`, `renderItem`, `buildBar`, `edit`, `resizeItem` and `handleFiles` (`src/main.js`). Existing types must keep identical behaviour, proven by the `visual.unchanged` check. |
| G2 | **`itemH(it, H)`** = `it.h ?? H(it.id)` (`H` defaults to `els.get(id).offsetHeight`) | `quad`, `contains`, `tapeLinks`, `stickyHome` and `carryStart` all read `offsetHeight`. Frames and drawings store `h`. Injecting `H` makes the grouping code unit-testable. |
| G3 | **Pure `src/model.mjs`**: `normalize`, `SCHEMA=2`, `quad`/`contains` with `H` injected, `tapeLinks`, `stickyHome`, `group`, `frameAt`, `membersOf`, layer-aware `raise` | Gives sticking and carry their first unit coverage (none exists today; `tests/` holds only `geo` and `vault`). |
| G4 | **Layer containers** `#world > (#frames, #items, svg#yarn)`, each `#frames`/`#items` with `isolation:isolate` and its own z counter | `raise()` uses one global `zTop`; yarn already paints above `#items` (`style.css` › `#yarn`). |
| G5 | **`captured()`** = `editing \|\| drafting \|\| !modal.hidden`, checked by `keydown`, `paste`, `drop`, `wheel`, `pointerdown` and `desk.onUi` | Today `keydown` checks only `editing` and textarea/input targets, so Delete, Ctrl+Z and Ctrl+D fire while `#modal` is open (B5). `desk.onUi` has no guard at all. |
| G6 | **Yarn safety**: `drawYarn` never changes `S.yarns`; yarn is removed only by `removeSel`, by pin removal, and by `normalize` (item id missing) | `drawYarn` filters `S.yarns` and drops any yarn whose pin has no DOM element (B2). |
| G7 | **Escaping** (B1): numbers through `Number()`, ids and hashes through a regex, colours through a whitelist, for `it.asset`, `it.ar`, `f.id/x/y/r/l`, `y.id`, `y.c`, `src`, `print`; `name`/`text` of new types set via `textContent`; `api.reveal` limited to `cfg.boards` | `renderItem`/`drawYarn` interpolate these fields straight into `innerHTML`. `api.reveal` passes any path to `shell.openPath`. |
| G8 | **Keys**: match `e.key.toLowerCase()`; fall back to `e.code` only when `e.key` is not a Latin letter; no undo mid-drag | `e.key === 'z'` fails under Caps Lock; `e.code === 'KeyZ'` alone would break AZERTY. |
| G9 | **Fonts** (B6): re-run `drawYarn`/`positionBar` on `document.fonts` `loadingdone` | `document.fonts.ready` can resolve before unused families have loaded [UNVERIFIED]. |
| G10 | **B4 / B7**: queue pickers in `#modal` and destroy each task on close; unify the paste and drop text rules; an unknown binary file gives a toast instead of a code reel | `pdfPicker` returns before the user picks; `handleFiles` turns any unknown extension into `code`. |

---

## 3. Diagrams (drawing paper, opaque stocks)

### 3.1 Behaviour [DESIGN]

| Aspect | Spec |
|---|---|
| Create | Dock "Diagram" adds a 560×400 white sheet at the view centre and opens drafting straight away, mirroring the dock's `edit(addItem(k))` [CODE `src/main.js` dock handler]. Imports also create sheets (§3.4). |
| Spawn | One pin at top centre (`x:.5`, standing rule; [CODE] `addItem`). Tilt ±1°, as for code/pdf. `.landing` bounce. |
| Look | Straight cut; 1 px darker border; soft corners (`clip` = `''`). Stocks: white cartridge, graph (5 mm grid as a `repeating-linear-gradient` in world px), kraft. The print `<img>` sits on top of the stock. |
| On the board | A still print. Drag/sway, rotate, pins, tape, yarn via pins, frame member, stickies cling (`sticksTo:true`). |
| Resize | `resize:'scale'`: changes `k` (board px per scene unit) with the aspect locked (`aw = w/h`). The drawing never reflows. |
| Content outside the sheet | [OWNER-DECISION J-5]. Default **window**: the sheet keeps its size, `.paper` overflow clips the print, and an "Enlarge" tag appears. Enlarge grows `org`/`x`/`y`/`w`/`h` to the content bounds + 24 px, and `sheetmath.grow` re-fractions every fastener so pins, tape and yarn ends keep their world position. Scene coordinates are never rewritten. |
| Exit | Done tag (`renderTopRightUI` [LIB `XL/dist/types/excalidraw/types.d.ts`]), `Ctrl+Enter`, or `Esc` only when nothing is selected, no text is being edited and the selection tool is active. The check is a capture-phase listener reading `api.getAppState()`. **Clicking the dimmed board does nothing.** |
| Undo | Inside drafting: Excalidraw's own undo and redo. On the board: **one** `commit()` per session that changed the scene. A no-op session writes no files and makes no undo step. |
| Export (bar) | `.excalidraw` (stored scene with files re-injected); SVG (`exportEmbedScene:true`, so it can be re-imported); PNG 2× (`exportToBlob`, stock colour as background); "Copy as image". All go through a main-process `showSaveDialog` + `atomicWrite`. |
| Fonts | New text uses Excalifont (`currentItemFontFamily: 5` [LIB `XL/dist/types/excalidraw/constants.d.ts` › `FONT_FAMILY`]). Imported files keep their fonts [OWNER-DECISION J-3]. |
| Images in drawings | Image tool off for new drawings; images in imported files are kept [OWNER-DECISION J-4, default]. |

### 3.2 Edge cases
- A new sheet closed blank stays as blank paper.
- **Missing print**: "developing…" shimmer, then regenerated at idle (prints are a cache).
- **Missing scene**: placeholder "drawing file missing". The item is kept; the bar offers "Recover" from the draft or `drawings/recovered/`.
- **Hash mismatch on read**: look first for a good copy (draft, `recovered/`). Otherwise load the file anyway, toast "changed outside Corkboard", and store the next edit under a new hash.
- Scene elements JSON larger than 5 MB: toast.
- `duplicate` shares the immutable `src`/`print` and **clears `draft`**.
- Several files dropped at once: their pickers are queued (fixes B4 in the shared code).

### 3.3 Tear-out picker
Shown when an imported scene contains elements with `type:"frame"`. `#modal` (the `pdfPicker` pattern [CODE]) shows one thumbnail per frame via `exportToSvg({exportingFrame})` [LIB `XL/dist/types/utils/export.d.ts`; MEASURED: viewBox equals the frame, name not drawn], plus "Whole drawing". Each pick becomes a sheet holding the elements with `frameId === f.id` plus their bound text, with `name = f.name`. Option [OWNER-DECISION J-22]: put the torn-out sheets in a board frame named after the file.

### 3.4 Import and paste dispatch (order matters)
`handleFiles` currently tests `f.type.startsWith('image/')` first [CODE], so an Excalidraw-made PNG would become a photo. The new order:

1. Name matches `/\.excalidraw(\.svg|\.png)?$/i`, **or** MIME `application/vnd.excalidraw+json` [LIB `MIME_TYPES`], **or** a positive result from `src/sniff.mjs`:
   - `isExcalidrawSvg`: the text contains `payload-type:application/vnd.excalidraw+json`.
   - `isExcalidrawPng`: walks the PNG chunks for a `tEXt` chunk with keyword `application/vnd.excalidraw+json`, without inflating anything.
   - `isExcalidrawJson`.

   On a match, lazy-import the editor chunk, then `loadFromBlob` [LIB `XL/dist/types/excalidraw/index.d.ts`] → `restore(data, null, null, {repairBindings:true})` → `serializeAsJSON('local')` → strip files → store. The tear-out picker follows if the scene has frames.
2. `image/*` → photo (unchanged). Plain photos never load the editor chunk (e2e `lazy.no-editor-on-photo`).
3. PDF → picker; md/txt → scrap; `.excalidrawlib` → merged into Corkboard's library; unknown binary → toast.

Paste, checked before the text rule:
- JSON with `type:"excalidraw/clipboard"` [LIB `EXPORT_DATA_TYPES`] → drawing. That it arrives as `text/plain` is [UNVERIFIED, spike S9].
- A fenced ```` ```mermaid ```` block → drawing via `@excalidraw/mermaid-to-excalidraw@2.2.2` › `parseMermaidToExcalidraw` + `convertToExcalidrawElements` [LIB; OWNER-DECISION J-9, default on].

PLAN CORRECTION (minor): the workspace findings list `decodeSvgBase64Payload` as available; it lives in `XL/dist/types/excalidraw/scene/export.d.ts` but is **not exported** from the package index [LIB `index.d.ts`]. The final plan already uses `loadFromBlob` instead; this document follows the final plan.

---

## 4. Frames (board frames): SUPERSEDED, see 05 §1.1 (crkbrd-looks)

### 4.1 Behaviour [DESIGN]

| Aspect | Spec |
|---|---|
| Create | Dock "Frame" drops a 640×440 frame at the view centre with a heavy landing. **`F` tool**: drag a rectangle on the cork; papers whose centre lies inside are members at once (computed). |
| Spawn fastening | [OWNER-DECISION J-7b]. Default: **two pins on the top moulding** at `x:.08` and `x:.92`. This keeps the standing rule and gives yarn anchors. |
| Look | Style [OWNER-DECISION J-6]: wood (default) / black gallery / washi (4 strips in `TAPES` colours [CODE]) / sketch (`roughjs@4.6.4` `RoughSVG.rectangle` [LIB]) / none. Backing: cork (transparent, default) / linen / kraft / graph / white, all CSS gradients. Name tag at top-left, `textContent` only, any of the five fonts (default hand). |
| Membership | **Computed, never stored.** A non-frame paper belongs to the topmost frame whose rect contains its centre (using `itemH`). Evaluated at drag start and for UI cues. It cannot go stale under 1.2.0, undo or duplicate (invariant I5: relationships come from geometry). |
| Join cue | While a paper is dragged, the frame under its centre gets `.warm`. One rect test per frame per rAF tick. |
| Move | Drag by the **moulding or the tag**. The backing has `pointer-events:none`, so empty space inside pans the board via the dispatcher's "no item → pan" rule [CODE `pointerdown`]. The carry set is the members plus their closure over tape links and sticky homes (`group`), which includes a paper outside the frame taped to a member. **One-way**: dragging a member never moves the frame. |
| Feel | `swayGain .35, swayDamp .7, lift 1.008`. Members get one small damped jiggle on landing. |
| Resize | 2-D corner handle; contents stay put; membership follows the geometry. No rotate handle (`rot` = 0). |
| Tape | Tape found on a frame (for example added by 1.2.0) renders but is **inert** in `tapeLinks`. The bar offers "+ Pin" only. |
| Delete | `Delete` removes the frame only; `Shift+Delete` removes the frame and its members. One `commit()` each. [OWNER-DECISION J-16, default] |
| Duplicate | `Ctrl+D` copies the frame plus its members at +28 px, without yarn (matches `duplicate` [CODE]). |
| Navigate | Frames list in the chip popover (`#boards` [CODE `desk.js`]). Clicking an entry glides `V` to fit, with time-based easing like `glideTick`. `[` and `]` step through frames sorted by x, then y. |
| Photograph | Bar "Photograph" / "Copy". Add `body.capturing` (hides chrome, vignette and selection), fit the view, wait 2 rAF, call `app:capture(rect)` → `webContents.capturePage(rect)` (`capturePage()` without a rect is already used in [CODE `scripts/shots.cjs`, `scripts/render.cjs`]; the `rect` form and `app:capture` are new), restore the view. Resolution is screen × DPR with a camera flash [OWNER-DECISION J-17]. Later (P5): export as an `.excalidraw` frame via a `convertToExcalidrawElements` skeleton `{type:'frame', children, name}` [LIB `data/transform.d.ts`], with `customData:{corkboard:{id,type}}` on each element. |

Edge cases: overlapping frames → topmost wins. No nesting. Overhanging papers are never clipped on the board (exports are cropped). Rotated members use the centre test. 30+ members → see the perf budget (§9).

### 4.2 Why a frame is not "just another paper" [CODE reasoning]
Treating a frame as a normal item would break five things:
- (a) `tapeLinks` "below" would glue any taped paper to the frame, so dragging that paper would drag everything.
- (b) The `stickyHome` blocker check would treat the frame as a blocker.
- (c) `raise` on click would lift the frame above its members.
- (d) Its big hit area would eat pans.
- (e) Its drop-shadow filter region would be huge.

Fixes: a separate layer and z band (G4), exclusion from both scans, a non-hitting backing, and `box-shadow` on the moulding only.

### 4.3 Stored vs computed membership
Excalidraw stores `frameId` on children [LIB `element/types.d.ts`]. One design candidate copied that model with healing on load. The final plan picks **computed** membership, because 1.2.0 `duplicate` copies unknown fields (stale ids) and computed membership needs no migration. If spikes show real ambiguity, revisit it [DESIGN].

---

## 5. Butter paper (`drawing` with `stock:'butter'`)

| Aspect | Spec [DESIGN] |
|---|---|
| Create | Dock "Butter paper" arms the **roll tool**. Dragging on the cork pulls a live sheet 420 px wide (Shift = 600), any length, with a torn trailing end (`clip()` table). A click gives 420×594. Drafting then opens. Spawn animation: a 280 ms unroll wipe. |
| Spawn fastening | [OWNER-DECISION J-7]. Default: two beige drafting tapes `TAPES[4]` (`rgba(232,226,208,.85)` [CODE]) at `{k:'tape',c:4,x:.06/.94,y:.02,r:±35,l:70}`, then `tapeSettle`. Over a photo, the `tapeLinks` "below" rule joins them; over bare cork nothing links. |
| Look | `background: rgba(247,242,226,.58)`, grain at half opacity, one light shadow. **No `backdrop-filter`**: `.item` has `filter: drop-shadow(...)` [CODE `style.css`], and a filtered ancestor is a backdrop root [EXTERNAL, Filter Effects 2]. Stacked sheets naturally get milkier. |
| Rotation | [OWNER-DECISION J-23]. Default: `rot` fixed at 0, no rotate handle. This removes the rotation term from registration. |
| Feel | `swayGain 1.4, swayDamp .84`, fed into `dragItem`'s spring constants (`vx*.22`, `.14`, `.8` [CODE]). |
| Resize | `resize:'roll'`: changes `w`/`h`, **never `k`**, so the tracing scale stays true. Fasteners are re-fractioned. |
| Holds | Its scene, pins, tape, yarn via pins, and pinless stickies (`sticksTo:true`). A sheet between a paper and a sticky therefore becomes the sticky's home instead of blocking it, which resolves invariant I3. |
| Tracing | Transparent editor canvas: in [LIB `XL/dist/prod/chunk-K2UTITRG.js`] the background painter calls `clearRect` when `viewBackgroundColor === 'transparent'`. It is reached by overriding appState **after** `restore` (§6.3), and the editor is registered to the board (§6.4). |
| Ink | `currentItemStrokeColor:'#2b2622'` (`--ink` [CODE]). Freedraw as the default tool via `api.setActiveTool({type:'freedraw'})` [UNVERIFIED, S3]. Excalidraw's palette cannot be trimmed through props [LIB `UIOptions`]. |
| Peek | [OWNER-DECISION J-8]. Item-bar **Lift** toggle, plus press-and-hold on the torn end. `.peek{opacity:.12; pointer-events:none; translate:0 -2px}`. Never `display:none` (would break I1 and trigger B2). Not saved. **Not Alt**: with `autoHideMenuBar:true` and an app menu [CODE `electron/main.js`], Alt shows and focuses the menu bar on Linux and Windows. Optional hold-Space instead. |
| Mount on white | A bar toggle flips `stock` between `butter` and `white`: same item, same scene. |
| Fallback (REMOVED by D1, see 05 §1.3) | Native pen with `perfect-freehand@1.2.0` (MIT, 3,770 B ESM / 1.8 KB gzip [MEASURED]). Ink is an `<svg>` child of `.paper`. Strokes are written as Excalidraw `freedraw` elements into the **same** `.excalidraw` file: still one format. |

Edge cases: yarn draws above butter paper (global `svg#yarn`). A peeked sheet that gets dragged un-peeks. lowMemory mode uses the same rgba with no blur.

---

## 6. Drafting mode (shared editor host)

### 6.1 Host variants, chosen by spike P1 [UNVERIFIED until P1]

| Variant | Pros | Cons / unknowns |
|---|---|---|
| **(a) iframe `draft.html`**, removed on Done (default if P1 passes) | Keys, paste, drop and wheel are isolated by construction. The JS realm is discarded on close. A future `unsafe-eval` stays confined there. 0 bytes of React in the board bundle. | Is a `file://` iframe same-origin with its parent (and so able to reach `parent.vault`)? If its origin is opaque, can it still fetch `file://` fonts? Is memory returned? One frame of postMessage lag in registration. |
| (b) in-page `createRoot` into `#drafting` | Simplest. Zero-latency registration. Synchronous `serializeAsJSON`. Cold mount measured at 1,653 ms [MEASURED]. | Module code and CSS never unload. Isolation depends only on `captured()`. |
| (c) `WebContentsView` | Exact memory reclaim. | Positioning and transparency [EXTERNAL]. Most work. |

Protocol:
- host → editor: `open{scene,files,stock,k,view}`, `view{scrollX,scrollY,zoom}`, `finish`, `flushNow`.
- editor → host: `ready`, `scroll{…}`, `changed{json}` (debounced), `done{json,files,svg,bounds}` or `done{unchanged}`, `flushed{json}`.

### 6.2 Props [WS `src/renderer/editor/EditorHost.tsx`; LIB `types.d.ts`]
- `theme:'light'`, `autoFocus`.
- `handleKeyboardGlobally`: true in the iframe, false in-page.
- `aiEnabled:false`, `isCollaborating:false`, `validateEmbeddable:false`, `renderEmbeddable` → offline placeholder.
- `UIOptions:{canvasActions:{changeViewBackgroundColor:false, export:false, loadScene:false, saveToActiveFile:false, saveAsImage:false, toggleTheme:null, clearCanvas:true}, tools:{image:<J-4>}}`.
- `renderTopRightUI` → Done tag; `onScrollChange`.
- Mounted from plain JS: `createRoot(el).render(createElement(Excalidraw, props))`. No JSX, no `@vitejs/plugin-react`.

### 6.3 Initial data (fixed signature)
`restore(data, localAppState, localElements, elementsConfig?)` [LIB `XL/dist/types/excalidraw/data/restore.d.ts`]. Argument 2 only supplies fallbacks, and the file's own `viewBackgroundColor` wins. So:
```js
const r = restore(parsed, null, null, { repairBindings: true });
const bg0 = r.appState.viewBackgroundColor;            // remembered for this session
r.appState = { ...r.appState, viewBackgroundColor: 'transparent', currentItemFontFamily: 5,
               ...(butter ? { currentItemStrokeColor: '#2b2622' } : {}) };
// serialize: serializeAsJSON(els, { ...appState, viewBackgroundColor: bg0 ?? '#ffffff' }, files, 'local')
```
- Stored files keep their own background, so they look normal in Workspace [OWNER-DECISION J-25, default].
- The scene-key baseline is taken **after** `settled()` (fonts ready + 2 rAF) **and** after this override (quirk Q5).
- The container gets CSS `background:transparent` under `#drafting` [UNVERIFIED, S3].

### 6.4 Registration math (`src/sheetmath.mjs`, pure)
- Board: `screen = V + s·(it.x + k·(Q − org))`.
- Excalidraw: `screen = (Q + scroll)·zoom` [EXTERNAL convention; asserted in S3].
```
zoom    = s·k
scrollX = Vx/(s·k) + it.x/k − orgX          (Y likewise)
inverse: s = zoom/k ;  Vx = (scrollX + orgX − it.x/k)·zoom
```
- On entry: glide to fit, then `updateScene({appState:{scrollX,scrollY,zoom:{value}}})`. After that, `onScrollChange` → `V` → `applyView()`.
- Clamp `s` to 0.15–4 [CODE `zoomAt`] against Excalidraw's `MIN_ZOOM 0.1`/`MAX_ZOOM 30` [LIB `constants.d.ts`]; when the clamp bites, push back via `updateScene`.
- No rotation term: butter is always at 0° (J-23), and diagram sheets straighten visually. `positionBar` is suppressed while drafting.
- Tolerance target: ≤ 1 px after scroll/zoom, for k ∈ {0.5, 1, 2}.

### 6.5 Lifecycle
1. **Prewarm**: selecting a drawing adds `<link rel=modulepreload>` for the editor chunk.
2. **Open**:
   - Blur any textarea editor; set `drafting = it.id`, so `captured()` is true.
   - Hide dock, chip, item bar and zoom label.
   - `vault.read(dir, draft ? 'draft-'+id : src)` → re-inject files → `restoreContent` → override → mount.
   - About 350 ms of glide + straighten + lift + veil covers the cold load. The canvas fades in after `settled()`, then the baseline is taken.
3. **Change**:
   - `onChange` → `computeSceneKey` ([WS `scene-key.ts`]: `hashElementsVersion` + 4 appState fields + image fileIds), throttled to 250 ms. Never stringify inside `onChange` (Q4).
   - When the key moves: debounce **1 s, maxWait 4 s** → `serializeAsJSON` → strip files (new image bytes go to `vault.put(dir,'file',…)`) → host mirror → `await vault.draft(dir,id,json)` → `it.draft = true` → `save()` (no `commit`).
   - **Loss bound ≤ about 5 s**, even while drawing continuously.
4. **Done** (key unchanged → just unmount; otherwise run these in strict order):
   1. `src = await vault.put(dir,'excalidraw',stripped)`
   2. `print = await vault.put(dir,'svg',svg)`; set `pb`
   3. optional compat JPEG [OWNER-DECISION J-20]: `exportToCanvas` → `await putAssetAsync(canvas)` (sha-derived id); `it.asset` is set only after the write resolves
   4. delete `it.draft`; `commit()` once
   5. `await vault.saveNow(dir, JSON.stringify({S,V}))` (an invoke that resolves after both `board.json` and `.bak` are written atomically)
   6. `await vault.draft(dir,id,null)`
   7. `img.decode()` the new print under the still-visible canvas; cross-fade 150 ms; unmount (iframe: `remove()`); re-tilt and land
5. **Failure**: if any `put` or `saveNow` fails, abort Done, keep the editor and the draft open, and show a toast.

**Sync flush.** PLAN CORRECTION already folded into the final plan, restated as fact: today `flush()` is *not* synchronous. It calls `save()` → `vault.save` → `ipcRenderer.send` [CODE `src/main.js` › `flush`, `save`; `electron/preload.js`]. v2:
- `flush()` = blur → `if (drafting) finishDraftingSync()` → `vault.saveSync(dir,…)`.
- `finishDraftingSync`: synchronous `serializeAsJSON` (variant b, or a same-origin iframe), otherwise the last mirror (≤ about 5 s old); then `vault.draftSync`; then `it.draft = true`. No print is made; it is regenerated later.
- `beforeunload` does the same.
- Board switches never rely on this alone; see `prepareUnload` (§10.4).

**Recovery.**
- At boot, each `draft:true` item whose draft exists shows its last print with an "unsaved work recovered" mark.
- An orphan draft (its item is missing) becomes a new drawing with a toast, and the file is moved to `drawings/recovered/` (offered exactly once).
- `removeSel` of a `draft:true` item moves its draft there too.
- `duplicate` clears `draft` on the copy.
- Excalidraw is **not** loaded at boot.

### 6.6 Choreography
- **Enter**: glide to centre; the sheet straightens (diagram) or stays square (butter); `.lifted` shadow; `#veil` at 55% warm (about 25% for butter) with a mask hole at the sheet's screen rect; Excalidraw's toolbar slides in.
- **Leave**: the print "develops" (cross-fade), the sheet re-tilts and plays `.landing`.
- `#veil` and `#drafting` are **siblings of `#viewport`**, so editor wheel events never reach the `vp` wheel listener [CODE `src/main.js` › `vp.addEventListener('wheel'…)`].

---

## 7. How the three combine

| Concept | On the board | Inside a drawing |
|---|---|---|
| Frame: a named region that owns things and exports as one picture | Board frame (computed membership, never clips) | Excalidraw frame (`type:'frame'`, child `frameId` [LIB]); tear-out on import |
| Drawing paper | `drawing` with `stock` ∈ white / graph / kraft / butter: one renderer, one file format | The scene |
| Drafting | The only place drawing happens | Excalidraw's tools and shortcuts |
| Connectors | Yarn stays the only connector between pieces | Arrows live on paper; butter paper laid across two photos lets you draw arrows between them |
| Hand font | Excalifont is one of the five | Excalifont is the default (family 5) |

Typical flow: four photos inside a frame "Site" → a butter sheet taped over them (tape links it to the photo beneath) → trace in drafting → photograph the frame.

### 7.1 Interaction matrix

| | Diagram sheet | Butter paper | Board frame |
|---|---|---|---|
| Spawns with | 1 pin | 2 drafting tapes (J-7) | 2 pins (J-7b) |
| Tilt / sway | ±1°, normal | 0°, ×1.4 sway, slow settle | 0°, heavy, damped |
| Sticky home (`sticksTo`) | yes | yes | no (a sticky on the backing is a *member*) |
| Sticky blocker | no | no | no (excluded from scans) |
| Tape link target (`tapeTarget`) | yes | yes | no (tape on a frame renders but is inert) |
| Yarn | via its pins | via its pins | via moulding pins |
| Layer | `#items` | `#items` | `#frames` (own band) |
| Frame member | yes | yes | no nesting |
| Font bar | no | no | tag: five fonts, A−/A+ |
| Duplicate | shares `src`/`print`, clears `draft` | same | frame + members |
| Export | `.excalidraw` / SVG / PNG | transparent PNG/SVG, `.excalidraw` | Photograph (PNG) |

### 7.2 Existing systems: rule changes [CODE today → DESIGN v2]

| System | Today [CODE] | v2 |
|---|---|---|
| Sticking | `STICKS_TO=['pdf','code','scrap']`, ≥20% overlap, z blockers (`stickyHome`) | `sticksTo` = pdf, code, scrap, drawing (all stocks). Frames are excluded from home and blocker scans. |
| Tape | `tapeLinks` samples 10 points per tape and scans every item | Frames excluded as `a` and as `b`. Drawings and butter are ordinary. |
| Carry | `group` closure computed once at drag start; `carryStart`/`carryMove` | `group(frame)` = `membersOf(frame)` ∪ closure. One-way. Translation only (frames don't rotate). |
| Height | `offsetHeight` everywhere | `itemH` |
| z / raise | global `zTop`; raise on every click; not committed (B8) | Per-layer counters (frames in a negative band `-1e6+n`). [OWNER-DECISION J-10]: raise on first real move and commit it with the move, or keep raise-on-click (default: keep until the owner tries it). |
| Yarn | `drawYarn` filters `S.yarns` (B2) | Never mutates `S` (G6) |
| Undo | 40 whole-`S` JSON strings in `hist` | Same mechanism; `S` holds only hashes. One commit per drafting session, frame create/move/resize/delete and roll pull. Disabled while `captured()` and mid-drag. |
| Selection | single `sel` / `selYarn` | Unchanged. Frames are selected by moulding or tag. Drafting clears `sel`. |
| Item bar | `buildBar` per type | Drawing: Edit · Stock · Mount on white / Make tracing · Lift (butter) · Enlarge (when needed) · Export ▸ · + Pin · + Tape · Copy · Remove. Frame: Rename · Style · Backing · 5 fonts + A−/A+ · + Pin · Photograph · Copy · Remove. Hidden while drafting. |
| Keys | Esc, Delete/Backspace, Ctrl+Z, Ctrl+D, Ctrl+0 | + `F`, `[` `]`, `Shift+Delete`, `Ctrl+Enter`, optional hold-Space. All stand down under `captured()`. |
| Menu accelerators | `CmdOrCtrl+O` → `ui('boards')`, `CmdOrCtrl+,` → `ui('settings')` | `desk.onUi` ignores them while `captured()` |
| Paste | files → `handleFiles`; text >240 chars or >6 lines → scrap | Excalidraw clipboard JSON and mermaid fences first; paste and drop text rules unified (B7) |
| Middle-click guard | `midAt` 600 ms | kept |
| Wheel | `vp` listener, glide | `#drafting` lies outside `#viewport`; `captured()` is a second guard |

---

## 8. Data model and schema

### 8.1 `board.json`
The file stays `JSON.stringify({S, V})` [CODE `save`]. The version lives in **`S.v`**, because 1.2.0 adopts `S = b.S` verbatim [CODE boot IIFE] but saves only `{S, V}`, dropping any other top-level key.

```js
S = { v: 2, items: [ /* … */ ], yarns: [ /* unchanged */ ] }

// Drawing paper
{ "id":"k3j9x0aa", "type":"drawing", "stock":"white",       // white|graph|kraft|butter
  "x":120, "y":80, "w":560, "h":400, "aw":1.4,              // world px, unrotated box; h STORED; aw = w/h (opaque only)
  "rot":0.6, "z":42, "seed":123456789,                       // butter: rot 0
  "f":[{"id":"p1","k":"pin","x":0.5,"y":0.035,"c":0}],       // REQUIRED; butter: two tapes
  "text":"Drawing: open this board in Corkboard 2 to see it.",// REQUIRED fallback for 1.2.0 (B3)
  "src":"0123456789abcdef0123",                              // drawings/<src>.excalidraw, or null
  "print":"fedcba9876543210fedc",                            // drawings/<print>.svg, or null
  "org":[0,0], "k":1, "pb":[-8,-8,576,416],                  // scene origin, scale, print bounds
  "draft":true, "name":"Plan A",                             // optional
  "asset":"<sha20>", "ar":0.714 }                            // optional compat JPEG for 1.2.0 (J-20)

// Board frame
{ "id":"f00dcafe", "type":"frame", "x":0, "y":0, "w":640, "h":440, "rot":0,
  "z":-999998, "seed":42,
  "f":[{"id":"a","k":"pin","x":0.08,"y":0.01,"c":0},{"id":"b","k":"pin","x":0.92,"y":0.01,"c":0}],
  "name":"Site", "style":"wood", "back":"cork", "font":"hand", "fs":16,
  "text":"Frame: Site" }
```
No membership field anywhere.

### 8.2 Board folder additions

| Path | Mutability | Content |
|---|---|---|
| `drawings/<sha20>.excalidraw` | write-once | scene, `files[].dataURL` stripped (keeps `fileId`, `mimeType`, `id`, `created`) |
| `drawings/<sha20>.svg` | write-once (a cache) | print |
| `drawings/files/<sha20>.<png\|jpg\|svg\|webp\|gif>` | write-once | image bytes from scene `files` |
| `drawings/draft-<itemId>.excalidraw` | **the only mutable file** | autosave of an open drawing (stripped) |
| `drawings/recovered/<ts>-<id>.excalidraw` | kept | moved drafts |
| `assets/<sha20>.jpg` | write-once | compat JPEG (same dir as today's photos [CODE `vault.asset`]) |

`sha20` = the first 20 hex characters of a sha256 computed **in main** from the received bytes.

### 8.3 `normalize(S, {hasDraft})`: pure, idempotent, run after `vault.load` and before `renderAll`
1. `v0 = S.v ?? 1`. Then `S.items ??= []`, `S.yarns ??= []`.
2. Every item: `f ??= []`, `text ??= ''`, numeric `w` (or the `DEF` fallback).
3. `drawing`:
   - `src`/`print` must match `/^[0-9a-f]{20}$/`. A bad `print` becomes `null`. A bad `src` with no draft gets the placeholder. The item is always kept.
   - `draft && !hasDraft(id)` → delete `draft`.
   - **1.2.0-resize repair** (opaque stocks): if `|w/h − aw| > 0.5%`, then `k *= w/(aw·h)` and `h = w/aw` (`sheetmath.rescale`).
   - Butter: `rot = 0`.
4. `frame`:
   - `rot = 0`, `h = max(h,80)`, `w = max(w,120)`.
   - If `z > -1e5`, re-band it, keeping the relative order among frames.
   - Non-pin fasteners are kept but rendered inert.
5. Unknown `type` → placeholder renderer showing `text`; the object is untouched, so every field round-trips.
6. `v0 > SCHEMA` → toast "Made with a newer Corkboard". Unknown types are never edited; known types stay editable [OWNER-DECISION J-24].
7. Yarn whose **item id** is missing is dropped. This is the only automatic yarn removal.
8. At write time: `S.v = Math.max(v0, SCHEMA)`, never lowered. The first save after opening a v1 board therefore rewrites the file (accepted: the vault skips only byte-identical JSON [CODE `vault.js` › `lastJson`]).
9. **Never tighten `vault.valid`** (still just `Array.isArray(S.items)`). A stricter check would make `load()` treat good boards as damaged and restore an older `.bak` (B12).

### 8.4 Compatibility

| Case | Behaviour |
|---|---|
| v2 opens a 1.x board | `v` missing → 1; normalise; existing types unchanged; written back with `v:2`. |
| **1.2.0 opens a v2 board** [CODE reasoning] | `renderItem` shows a drawing via the `it.asset` branch as a picture if `asset` exists, otherwise as markdown of `text`. Pins render, so yarn survives. Frames show as small text papers; a click raises them; `tapeLinks` may link through them (cosmetic). 1.2.0 treats drawings as sticky blockers (not in its `STICKS_TO`). A 1.2.0 save keeps unknown fields (it re-stringifies `S`). |
| v2 reopens after 1.2.0 edits | normalize repairs: aspect/`k` (step 3), frame z band and tape (step 4), stale `draft` (step 3). |
| Without `text`/`f` | 1.2.0 would crash (B3), hence both are REQUIRED on every new item. |
| Newer-than-v2 board in v2 | J-24 rules above; `v` is never lowered. |
| Snapshots / `.bak` | Cover only `board.json`; every file they reference is write-once, so restores always resolve. |
| 1.3.0 | Ships first with the placeholder renderer, normalize, B2 and B3 fixes, so installed copies are safe (see 04). |

The 1.2.0 behaviour above is reasoned from code [CODE] and becomes proven only by the forward-compat CI job [UNVERIFIED until it runs].

---

## 9. Performance budget and measurement

Baselines: about 370 MB PSS for a fresh board, about 250 MB in lowMemory, idle CPU about 0.03%, main chunk about 527 KB, pdf chunk about 444 KB [MEASURED, possibly stale `dist/`].

| Metric | Budget [DESIGN] | Method |
|---|---|---|
| Board entry chunk | ≤ 560 KB raw; 0 bytes React/Excalidraw | `scripts/size.mjs` + Vite entry-graph guard |
| Lazy editor | about 1.5 MB (cap 1.8 MB); subset WASM 1.82 MB lazy [MEASURED] | same |
| Startup, no drawings | ±5% of 1.2.0; no editor chunk requested | e2e resource timing, median of 3 |
| Startup, 30 drawings + 5 frames | ≤ +150 ms vs the same board with photos | fixture `tests/fixtures/v2-heavy/` |
| Drop of a plain PNG | 0 editor-chunk requests | `lazy.no-editor-on-photo` |
| Idle memory, drawings never opened | ≤ +5 MB PSS | `scripts/mem.cjs`: sum `Pss` from `/proc/<pid>/smaps_rollup` over `app.getAppMetrics()` pids (Linux assert; Windows prints only) |
| 30 prints | ≤ +40 MB PSS | same |
| Drafting open | ≤ +150 MB PSS [OWNER-DECISION J-2] | 3 s after `ready` |
| After Done | iframe/WCV ≤ +15 MB; in-page ≤ +40 MB; 5 cycles < 10 MB growth each | **P1 gate** |
| Open latency | warm ≤ 600 ms; cold ≤ 1.8 s (cold mount measured 1,653 ms [MEASURED]) | `performance.mark` |
| Done latency | ≤ 400 ms for 200 elements, including the compat JPEG | marks |
| Drag | p95 ≤ 16.7 ms local (100 pieces incl. 20 drawings, a 30-member frame, 10 yarns); ≤ 33 ms lowMemory; CI ≤ 50 ms | `__perf` rAF collector + `sendInputEvent` |
| Drafting pan/zoom | p95 ≤ 16.7 ms local / 33 ms lowMemory, per host variant | `__perf` during scripted `updateScene` |
| Zoom glide 15%→400% | 30 prints within +20% p95 of 30 photos | `__perf` |
| Draft autosave main block | < 16 ms with 5 MB of images (stripped; async writes) | main-side `performance.now` |
| Pen fallback | 0 `renderItem` calls per stroke | spy |
| Idle CPU | < 2% (existing e2e), also after a drafting cycle and a frame drag | existing method |
| Print size | fixture SVG ≤ 60 KB (catches whole-font embedding: 40,151 vs 10,254 chars [MEASURED]) | file size |
| Install growth | fonts +0.44 MB without Xiaolai [MEASURED]; JS about +7.5 MB; fail at > +10 MB unpacked | CI `du` |
| Network | 0 blocked/proxied requests | `webRequest` counter + refusing proxy |

- While drafting, `body.drafting .item` swaps the two `drop-shadow` filters for `box-shadow` (the board is frozen under the veil).
- Sheets wider than 900 px always use `box-shadow`.
- Hot spots to fix **only if a budget fails** [CODE]: `drawYarn` (full `innerHTML` + `getBoundingClientRect` per endpoint), `positionBar` layout reads, `group()` O(N²), frame carry (switch to transform + `will-change`).
- "A print costs about a photo" is [UNVERIFIED] for zoom, because a vector `<img>` is re-rasterised on scale changes.

Print generation: once per Done, `exportToSvg({elements, files, appState:{exportBackground:false, viewBackgroundColor:'transparent'}, exportPadding:8})` with subset fonts inlined. That is about 10 KB, 161 ms for the first export (WASM load) and about 9 ms after [MEASURED]. If S6 shows embedded fonts failing in `<img>`, inline the SVG after DOMPurify (SVG profile) with `skipInliningFonts:true`.

---

## 10. Data safety

1. **Content-addressed, write-once files.** Main hashes the bytes and writes `drawings/<hash>.<ext>` atomically (async `fs.promises` + fsync). If the file already exists, main re-hashes it and **rewrites it on mismatch**, so a corrupt copy is repaired by the next put of the same content. Images are split into `drawings/files/`: 50 edits of a scene holding 3 MB of images cost about 3 MB plus 50 small JSONs. No GC in v2 [OWNER-DECISION J-13].
2. **Ordering**: every `put` awaited → `commit()` → `await saveNow` → only then delete the draft. A crash at any point leaves either the draft or a saved `board.json` whose references exist.
3. **Autosave**: draft debounce 1 s, maxWait 4 s → loss ≤ about 5 s.
4. **Switch, close and quit while drafting**:
   - `prepareUnload()` in main runs at the top of `switchTo`, `forget`, `rename`, `new`, `open`, restart, tray board items and window `close`.
   - It sends `ui:'prepareUnload'`. The renderer runs a full Done if it can, otherwise `finishDraftingSync` + `saveSync` **against the old dir**, then acks. Cap: 3 s. Only then does main swap `vault` and reload.
   - `win.on('close')`: `preventDefault` → handshake → `win.destroy()`. During `app.quit()`, re-issue `app.quit()` after the ack.
   - Side effect: this also closes today's gap where a tray switch can drop up to 300 ms of debounced commits. `switchTo` swaps the vault before the reload, so the old board's `beforeunload` save carries the old dir and `saveTo` drops it [CODE `switchTo` → `openCurrent`; `saveTo`].
5. **Dir-tagged IPC**: `vault:put/read/draft/draftSync/saveNow/recover` all carry `dir` and are refused unless `dir === vault.dir`. Also: `kind ∈ {excalidraw, svg, file}`, an extension whitelist, a 50 MB cap and an id regex.
6. **atomicWrite hardening** (stays synchronous for `save`/`saveSync`/`draftSync`/`saveNow`):
   - exclusive random temp name (`'wx'`);
   - folder fsync on POSIX;
   - read-only refusal (Workspace briefing 09 lesson R8; not 04's risk R8);
   - stale-temp sweep in `openVault` (briefing 09 lesson R9; not 04's risk R9);
   - Windows total `Atomics.wait` capped at about 500 ms.

   [CODE today: `${file}.${pid}.tmp`, `'w'`, no folder fsync, 20×25 ms retries.]
7. **Shrink guard** on `board.json` (≥10 items → <40%, or any → 0): snapshot first, then write, no dialog [WS `shrink-guard.ts` thresholds]. Drawings: old revisions are immutable; toast when non-deleted elements drop to 0.
8. **Import**: main checks the size cap, JSON parse, `type==='excalidraw'` and `Array.isArray(elements)`. The lazy chunk normalises through `restore` → `serializeAsJSON('local')`. Nothing reaches `innerHTML`: prints are shown as `<img>`, and SVG-as-image runs no scripts [EXTERNAL, standard].
9. **Export**: no Corkboard metadata in top-level `.excalidraw` keys, because `serializeAsJSON` drops them. Use `board.json` or element `customData` [LIB `element/types.d.ts`].
10. **Workspace interplay**: immutable files can't be clobbered by Workspace. Live round-trip is deferred [OWNER-DECISION J-18]. No `.excalidraw` file association (Workspace owns it).
11. **Library**: `userData/library/library.excalidrawlib` + `.bak`; a one-time read-only import from Workspace [OWNER-DECISION J-14].
12. **Compat JPEG**: `putAssetAsync` with sha ids, awaited before `commit`. Today's `putAsset` is fire-and-forget with `uid()` ids [CODE], so it is not reused.

---

## 11. Owner decisions referenced here
J-1 drawing allowed only on drawing paper in drafting · J-2 memory limit · J-3 fonts in drawings · J-4 images in drawings · J-5 content past the edge · J-6 frame default look · J-7/J-7b spawn fastening · J-8 peek · J-9 mermaid · J-10 raise timing · J-11 Xiaolai (default out) · J-12 remote images in notes (default allowed) · J-13 GC · J-14 library · J-16 frame delete · J-17 photograph resolution · J-18 Workspace round-trip · J-20 compat JPEG · J-22 tear-out into frame · J-23 butter tilt · J-24 newer boards · J-25 stored background.

The full list, with recommendations and the D1–D26 numbers the owner sees, is in [`README.md`](README.md) §7 (each D row shows its J number). [`04-roadmap-testing-and-verification.md`](04-roadmap-testing-and-verification.md) §2 explains which decisions gate which phase.
