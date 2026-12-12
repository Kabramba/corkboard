# 02 · Excalidraw 0.18.1, reuse from Excalidraw Workspace, and licensing

Verified facts for the v2 Diagrams / Frames / Butter Paper work. Sibling: [`01-architecture-today.md`](01-architecture-today.md) (Corkboard as it is today).

Labels: **[CODE]** Corkboard repo (path + symbol). **[LIB]** package source/types at the stated version; `XL/` = `/home/kabramba/Applications/excalidraw-workspace/node_modules/@excalidraw/excalidraw` (0.18.1). **[WS]** Excalidraw Workspace at `origin/claude/cool-bell-dtvg4j` (`569fb6b`; the local working tree `e006bb0` is 9 commits behind — read origin). **[MEASURED]** run in this workflow (harness `/tmp/claude-1000/s/169352013462/scratchpad/exb`: Corkboard's Vite 8.3.8 + Electron 45, `file://`, all http(s) cancelled and logged). **[EXTERNAL]** not verified. **[DESIGN]** proposal. **[OWNER-DECISION]**. **[UNVERIFIED]**.

---

## 1. Short answers

- **"Can we freely use parts of Excalidraw's source?"** Yes. `XL/package.json` `"license": "MIT"` [LIB]. MIT allows use, modification, redistribution; the only condition is shipping the copyright + permission notice with every copy. The npm package contains **no LICENSE file** [MEASURED], so we must supply the MIT text ("Copyright (c) 2020 Excalidraw", copied from [WS] `packaging/licenses/excalidraw.LICENSE.txt`; upstream confirmed MIT via GitHub API [EXTERNAL]).
- Not everything around it is OFL/MIT: some bundled **fonts** have different or missing licence records (§2.2).
- Corkboard **already** fails to ship any licence texts (fonts or libraries) (§8).
- Do not name the feature "Excalidraw" or use its logo [EXTERNAL, trademark practice]. Do not claim the `.excalidraw` file association (the Workspace owns it) [DESIGN].

## 2. Licences

### 2.1 Packages

| Package | Version | Licence | Evidence |
|---|---|---|---|
| @excalidraw/excalidraw | 0.18.1 | MIT, **no LICENSE file** | [LIB] package.json; [MEASURED] `find -iname '*licen*'` hits only nested deps |
| @excalidraw/mermaid-to-excalidraw | 2.2.2 | MIT (file present) | [LIB] |
| @excalidraw/laser-pointer · random-username · markdown-to-text | 1.3.1 · 1.1.0 · 0.1.2 | MIT | [LIB] |
| roughjs | 4.6.4 | MIT, "Copyright (c) 2019 Preet Shihn" (deps hachure-fill, path-data-parser, points-on-curve, points-on-path: MIT) | [LIB] `roughjs/LICENSE` |
| perfect-freehand | 1.2.0 | MIT, "Copyright (c) 2021 Stephen Ruiz Ltd" | [LIB] |
| react / react-dom | 19.3.1 | MIT | [LIB] |
| pako | 2.0.3 | MIT AND Zlib | [LIB] |
| mermaid / @mermaid-js/parser | 11.17.2 / 0.6.3 | MIT | [LIB] |
| @radix-ui/* | various | MIT per package.json, **~21 packages ship no licence file** | [MEASURED] |
| browser-fs-access · fractional-indexing | — | Apache-2.0 · CC0-1.0 | [LIB per review of the final technical plan, which is not in this folder]; listed in 04 §4.1 `notices.test` |

Corkboard's own bundled libraries today: marked, KaTeX (MIT); highlight.js (BSD-3-Clause); pdfjs-dist 6.5.438, idb-keyval (Apache-2.0; idb-keyval ships `LICENCE`, British spelling [MEASURED]); DOMPurify (MPL-2.0 OR Apache-2.0).

### 2.2 Fonts in `XL/dist/prod/fonts` (fontTools 4.46 name table: ID 0 copyright, 13 licence, 14 licence URL) [MEASURED]

| Family (files, bytes) | Version | Copyright (ID 0) | Licence in file | Conclusion |
|---|---|---|---|---|
| Excalifont (7 subsets, 64,768) | 1.000 | "Copyright (c) 2024 by Excalidraw. All rights reserved." | **none** | No licence record. [EXTERNAL] plus.excalidraw.com/excalifont says OFL-1.1 "included in the font file" — not true of these npm subsets; github.com/excalidraw/excalifont returned 404. |
| Virgil (1, 56,156) | 001.001 | © 2011 Your Own Font Foundry | full OFL-1.1 + URL | OFL-1.1; trademark "Virgil YOFF" (ID 7) |
| Nunito (5, 57,564) | 3.602 | 2014 The Nunito Project Authors | URL only | OFL-1.1 |
| Lilita One (2, 12,092) | 1.002 | Juan Montoreano, **RFN "Lilita One"** | URL only | OFL-1.1 + Reserved Font Name |
| Comic Shanns (4, 31,452) | 1.3.0 | full MIT text inside ID 0 | none | **MIT, not OFL** |
| Liberation Sans (1, 70,668) | 1.05 | 2007 Ascender Corp; Red Hat trademark | "subject to the license agreement…" | [EXTERNAL] 1.x = GPLv2 + font exception (only 2.x is OFL) |
| Cascadia Code (1, 65,732) | 2005.150 | © 2020 Microsoft | Microsoft text + OFL URL | Hybrid metadata; [EXTERNAL] upstream OFL-1.1 |
| Assistant (4, 81,144) — UI font | 3.000 | Assistant + Source Sans authors, **RFN "Source"** | OFL text + URL | OFL-1.1 |
| Xiaolai SC (209, 12,667,492) | 3.11 | © 2020 LXGW | none | [EXTERNAL] OFL-1.1 |

Corkboard's Fontsource fonts: the woff2 files carry only the OFL URL (ID 14), but each `@fontsource/*/LICENSE` ships full copyright + OFL text [MEASURED]; `@fontsource/lora/LICENSE` declares **Reserved Font Name "Lora"** [MEASURED]. Check RFNs of Inter, Courier Prime, JetBrains Mono when generating `fonts.txt` [UNVERIFIED].

### 2.3 What the licences require

- **MIT**: include the copyright notice and permission notice "in all copies or substantial portions" [LIB wording, `roughjs/LICENSE`]. Bundlers strip comments — Corkboard's built `dist/assets/*.js` contain zero "Copyright" strings [MEASURED] — so a separate notices file is required.
- **OFL-1.1**: not sold alone; bundling allowed if each copy carries the copyright notice and the licence (file, header or metadata); subsetting/conversion = "Modified Version", which may not use a Reserved Font Name; no endorsement; font stays OFL. Documents using the font (e.g. SVG prints with embedded subsets) are unaffected [EXTERNAL reading; full text embedded in Virgil, MEASURED].
- **Apache-2.0**: ship licence + any NOTICE. **BSD-3**: ship copyright + licence. **GPLv2 + font exception** (Liberation 1.05): ship its licence text if shipped [EXTERNAL].

## 3. Runtime requirements [LIB / MEASURED]

- Peers `react`, `react-dom` `^17.0.2 || ^18.2.0 || ^19.0.0` [LIB]. Nested `@radix-ui/react-tabs` 1.0.2 peers only up to React 18 → npm warning under 19 (Q8) [LIB].
- `dist/prod/index.js` is ESM with bare imports (`react` ×91, `react/jsx-runtime` ×157, `react-dom` ×6, `roughjs/bin/rough`, `jotai`, …) [LIB]: **needs a bundler** (Corkboard has Vite). One entry (`exports["."]` + `./index.css`); **no utils-only subpath**; no `sideEffects` field → weak tree-shaking. No `process.env`/`import.meta.env` reads, so no Vite `define` needed [LIB].
- **React is required even for export utilities**: the index imports React, react-dom, Radix, jotai and CSS at top level; a utilities-only bundle was still 1.10 MB [MEASURED].
- **Mounts fine from plain JS** [MEASURED, `exb/b`]: `createRoot(div).render(createElement(Excalidraw, {excalidrawAPI, initialData}))` + `import '@excalidraw/excalidraw/index.css'` + absolute `window.EXCALIDRAW_ASSET_PATH`. Cold mount 1,653 ms (lazy import); working sets Tab 116 MB / GPU 251 MB / Browser 210 MB (`getAppMetrics` working set — **not comparable** to Corkboard's PSS baselines); 0 network requests; no console errors. No JSX/TypeScript needed.

### 3.1 Measured sizes (Vite 8 build, raw / gzip -9) [MEASURED]

| Piece | Raw | Gzip |
|---|---|---|
| Utilities-only entry (exportToSvg etc.) | 1,104,052 B | 345 KB |
| Editor `prod-*.js` | 1,133,062 B | 359 KB |
| Editor `client-*.js` (react-dom) | 207,366 B | 64 KB |
| Editor CSS | 141,685 B | 22 KB |
| Font-subset WASM chunk `chunk-EIO257PC` (lazy, first font-inlining export) | 1,820,997 B | 741 KB |
| roughjs `bundled/rough.esm.js` | 27,202 B | 8.8 KB |
| perfect-freehand ESM | 3,770 B | 1.8 KB |

- Total emitted JS: utils build 7.56 MB / 164 files; editor build 7.81 MB / 167 files (mostly lazy mermaid/cytoscape/KaTeX, loaded only when used).
- `XL/dist/prod` on disk 18 MB: fonts 13.1 MB (Xiaolai 12.67 MB in 209 files; everything else 439,576 B in 25 files), locales 1.65 MB, JS+CSS 2.94 MB [LIB/MEASURED du].
- **Vite does not emit the drawing fonts** (only the 4 Assistant UI fonts via CSS); they must be copied to `EXCALIDRAW_ASSET_PATH/fonts/` [MEASURED].
- Excalidraw CSS contains ~57 unscoped selectors that could leak into the board [MEASURED; checked by spike S1 in 04 §3].
- Already dynamic inside the package: locales, mermaid-to-excalidraw, `canvas-roundrect-polyfill`, `subset-worker`/`subset-shared`, pica, image-blob-reduce [LIB].

## 4. Utilities usable without mounting the editor [LIB `XL/dist/types/...`]

| Function | Signature (abridged) | File |
|---|---|---|
| `exportToSvg` | `(ExportOpts & {exportPadding?, renderEmbeddables?, skipInliningFonts?: true, reuseImages?}) => Promise<SVGSVGElement>` | `utils/export.d.ts` |
| `exportToCanvas` / `exportToBlob` / `exportToClipboard` | shared `ExportOpts = {elements, appState?, files, maxWidthOrHeight?, exportingFrame?, getDimensions?}`; blob adds `mimeType?, quality?` | `utils/export.d.ts` |
| `restore` | `(data, localAppState, localElements, elementsConfig?: {refreshDimensions?, repairBindings?})` → `{elements, appState, files}`; also `restoreElements`, `restoreAppState` | `excalidraw/data/restore.d.ts` |
| `serializeAsJSON` | `(elements, appState, files, 'local'|'database') => string` | `excalidraw/data/json.d.ts` |
| `loadFromBlob` / `loadSceneOrLibraryFromBlob` | decodes `.excalidraw`, Excalidraw-made PNG (tEXt metadata) and SVG (payload marker) | `excalidraw/data/blob.d.ts`; exported from index |
| `convertToExcalidrawElements` | skeletons incl. `{type:'frame', children:id[], name?}` | `excalidraw/data/transform.d.ts` |
| also exported | `getCommonBounds`, `hashElementsVersion`, `hashString`, `getSceneVersion`, `FONT_FAMILY`, `MIME_TYPES`, `getFreeDrawSvgPath`, `elementsOverlappingBBox`, `isElementInsideBBox` | `excalidraw/index.d.ts` |

- `decodeSvgBase64Payload` and `exportEmbedScene` are **declared in `excalidraw/scene/export.d.ts` but `decodeSvgBase64Payload` is not exported from `index.d.ts`** [LIB, re-checked: 0 matches in index.d.ts]. Use `loadFromBlob` (03 §3.4 already does).
- `restore()` arg 2 (`localAppState`) only supplies fallbacks; the file's own `viewBackgroundColor` wins. To get a transparent editor, override `appState` **after** `restore(data, null, null, {repairBindings:true})` [LIB; 03 §6.3].
- The library's background painter calls `clearRect` when `viewBackgroundColor === 'transparent'` [LIB `XL/dist/prod/chunk-K2UTITRG.js`], so a see-through editor canvas is supported at library level; container CSS backgrounds still need checking (spike S3, 04 §3) [UNVERIFIED].

**Static SVG without the editor** [MEASURED, `exb/a`]: frame + labelled hachure rect + Excalifont text + arrow + ellipse → `serializeAsJSON` → `restore` → `exportToSvg`:

| Case | Result |
|---|---|
| Fonts inlined | 10,254 / 10,268 chars; `@font-face src:url(data:font/woff2;base64,…)` **subset** |
| `skipInliningFonts:true` | 6,843 chars, no `@font-face` |
| Timing | first 161 ms (incl. WASM load), next two 18 ms total |
| Network | 0 non-file requests (absolute asset path) |

Needs a DOM (returns a live `SVGSVGElement`), `fetch()` of font files (works for `file://` in Electron 45 [MEASURED]; inside `app.asar` [UNVERIFIED]), and WebAssembly. The subset Worker crashed ("Failed to use workers for subsetting, falling back to the main thread" + `ReferenceError: document is not defined`) — Q2 reproduced; main-thread fallback worked.

## 5. Frames API, file format, hand-drawn look

### 5.1 Frames [LIB `element/types.d.ts`, `types.d.ts`, `constants.d.ts`]

- `ExcalidrawFrameElement = base & {type:'frame'; name: string|null}`; same for `'magicframe'`; union `ExcalidrawFrameLikeElement`. **Every element has `frameId: string|null`; membership lives on the child**; the frame has no children array (only the skeleton input does).
- `convertToExcalidrawElements` with `children:['r1','t1']` set `frameId` on r1, t1 **and r1's bound label** [MEASURED].
- `AppState.frameRendering {enabled, name, outline, clip}`, `frameToHighlight`, `editingFrame`; `api.updateFrameRendering`; `FRAME_STYLE`; `ToolType` includes `'frame'`, `'magicframe'`.
- `exportingFrame` [MEASURED]: full export viewBox `0 0 710 340.5` with `<clipPath>` (rx 8) and name "My frame"; with `exportingFrame` viewBox `0 0 400 300` (exactly the frame), outside ellipse dropped, **name not drawn**.
- Helpers `getFrameChildren`, `addElementsToFrame`, `isElementInFrame`, `getFrameLikeTitle`, … are declared in `excalidraw/frame.d.ts` but **not exported** — filter by `frameId` ourselves.
- Excalidraw frames do not nest [EXTERNAL].

### 5.2 `.excalidraw` format

- `serializeAsJSON(…,'local')` top-level keys in order: `type:"excalidraw"`, `version:2`, `source` (= `location.origin`, `"file://"` here), `elements`, `appState`, `files` [MEASURED]. `VERSIONS.excalidraw = 2`, `MIME_TYPES.excalidraw = "application/vnd.excalidraw+json"`, `EXPORT_DATA_TYPES.excalidrawClipboard = "excalidraw/clipboard"` [LIB `constants.d.ts`]. Clipboard arriving as `text/plain` [EXTERNAL, spike S9].
- Exported appState reduced by `cleanAppStateForExport` to `{gridModeEnabled?, viewBackgroundColor?, gridSize?, gridStep?}` [LIB `appState.d.ts`].
- Element keys [MEASURED]: `id, type, x, y, width, height, angle, strokeColor, backgroundColor, fillStyle, strokeWidth, strokeStyle, roughness, opacity, groupIds, frameId, index` (fractional), `roundness, seed, version, versionNonce, isDeleted, boundElements, updated, link, locked, name` + type extras. `customData?: Record<string, any>` exists [LIB].
- `files: Record<FileId, {mimeType, id, dataURL, created, lastRetrieved?, version?}>` — images are base64 inside the file [LIB `BinaryFileData`].
- `serializeAsJSON` drops unknown top-level keys → never store Corkboard metadata there; use `board.json` or `customData` [WS note].
- Always pass loaded data through `restore()` (migrates, repairs; `repairBindings`).

### 5.3 Hand-drawn look

Excalidraw draws with roughjs 4.6.4 and perfect-freehand 1.2.0 (freedraw) [LIB]. Its option mapping (`chunk-K2UTITRG.js`, minified): `seed: el.seed`; strokeWidth +0.5 and `disableMultiStroke` when not solid; dashed/dotted → `strokeLineDash`; `fillWeight = strokeWidth/2`; `hachureGap = strokeWidth*4`; `roughness` (architect 0 / artist 1 / cartoonist 2, scaled down for small shapes); `preserveVertices` when roughness < 2; ellipse `curveFitting: 1` [LIB]. `new RoughSVG(svg).rectangle/ellipse/line/path(…)` gives the look natively in ~9 KB gzip [LIB `roughjs/bin/svg.d.ts`], but not Excalidraw's text layout, bindings or semantics — for faithful `.excalidraw` rendering use `exportToSvg`.

### 5.4 Mermaid

`parseMermaidToExcalidraw(definition, config?) => Promise<{elements: skeleton[], files?}>` → `convertToExcalidrawElements` [LIB 2.2.2]. Depends on mermaid ^11.12.1 (11.17.2 installed, 97 MB in node_modules). Standalone bundle: 217 KB up front, 3.42 MB total JS (mostly lazy); `flowchart LR A-->B{Ok?}-->C` → 5 skeletons in ~53 ms, 0 network [MEASURED]. Default On per D11 (J-9), README §7 [OWNER-DECISION, defaulted].

### 5.5 UI control limits [LIB `types.d.ts`]

`UIOptions.tools` can hide only `image`. `canvasActions` can hide background picker, export, load, save, saveAsImage, theme toggle, clearCanvas. **No supported option to trim the font picker or colour palette** (04 §6 R20). Props `theme`, `viewModeEnabled`, `handleKeyboardGlobally`, `renderTopRightUI`, `onScrollChange`, `autoFocus` exist. `MIN_ZOOM 0.1`, `MAX_ZOOM 30` [LIB `constants.d.ts`]. Excalifont = `FONT_FAMILY` 5.

## 6. Offline and CSP quirks (Q1–Q8) for Corkboard

Corkboard today: page via `win.loadFile(dist/index.html)` (`file://`), no CSP, no request filter [CODE `electron/main.js`, `index.html`] — see [`01`](01-architecture-today.md) §1.

| # | Quirk | Evidence | Bites Corkboard? |
|---|---|---|---|
| Q1 | CDN font fallback `ASSETS_FALLBACK_URL = https://esm.sh/@excalidraw/excalidraw@0.18.1/dist/prod/` | [LIB] `chunk-K2UTITRG.js` (re-checked); [MEASURED] | **Yes, always.** `EXCALIDRAW_ASSET_PATH='./'` goes through `normalizeBaseUrl` (uses `location.origin`) → `file:///fonts/...` fails → 2 requests to esm.sh and `url(https://esm.sh/…)` embedded in the SVG. With `new URL('./', location.href).href` → 0 requests. With no CSP/filter, a wrong path or a missing font (e.g. Xiaolai omitted) silently goes online [DESIGN inference for Xiaolai]. Fix: port `excalidrawOffline` + absolute path + request allowlist. |
| Q2 | Subset worker chunk imports app code | [MEASURED] worker crash, main-thread fallback | **Yes**, worse than in Workspace: `src/main.js` touches the DOM at top level. Port `subsetWorkerDeps` + `codeSplitting.groups`. |
| Q3 | Worker needs `unsafe-eval` (`chunk-EIO257PC` has 2 `new Function`) | [MEASURED] test CSP `script-src 'self'`: subsetting failed, whole 24,956 B font embedded (SVG 40,151 vs 10,254 chars) | Only once a CSP exists (deferred to `feat/hardening`). Then `'unsafe-eval'` only for `subset-worker.chunk*.js`, regex `[\\/]`. |
| Q4 | `onChange` per pointer move | briefing; [WS] | **Yes** if hosting the editor: throttled `computeSceneKey`, never stringify in `onChange`. |
| Q5 | Font load makes a fresh scene look edited | briefing; [WS] | **Yes**: baseline after `settled()` (and after appState overrides). Identical-JSON skip in `vault.save` doesn't help. |
| Q6 | Multiple editors per page | briefing | Avoided: one editor at a time. |
| Q7 | Vite dev pre-bundling | briefing | Dev only; apply the offline plugin to `optimizeDeps` too. |
| Q8 | Radix React-peer warning under React 19 | [LIB] react-tabs 1.0.2 peers | npm warning only. |

Failure ladder [LIB]: worker fails → main-thread subsetting (jank); that fails → `subsetToBase64` logs "Skipped glyph subsetting" and embeds whole fonts (`chunk-EIO257PC.js` `QB`). Workspace tests do not catch whole-font embedding; Corkboard adds a print-size bound [DESIGN].

## 7. Reuse from Excalidraw Workspace [WS]

| Item | Source | Decision | Notes |
|---|---|---|---|
| Offline Vite plugin `excalidrawOffline` (strip fallback push, rewrite `https://esm.sh/`, fail build if nothing patched; also on `optimizeDeps`) | `vite.renderer.config.mts` | **Port** (JS, `fileURLToPath`) | Patched code exists: `r.push(new URL(n, jn.ASSETS_FALLBACK_URL))` [LIB] |
| `subsetWorkerDeps` + `codeSplitting.groups` (`excalidraw-subset`) | same | **Port** | Module-id regexes accept `\` and `/` (W2) |
| Asset copy | `scripts/copy-excalidraw-assets.mjs`, `src/renderer/asset-path.ts` | **Port as a Vite `buildStart` plugin** that fails if Excalifont subsets are missing; path **absolute** (`new URL('excalidraw-assets/', document.baseURI).href`) | Not a `prebuild` hook: `dist*`/`start`/`test` call `vite build` directly [CODE `package.json`] |
| Editor props set | `src/renderer/editor/EditorHost.tsx` | **Port idea** (plain `createElement`) | Hides collab, AI, embeds, theme toggle, file dialogs; `theme:'light'`; one editor at a time; unmount on close |
| `restoreContent`, `serializeScene`, `applyContent`, `settled` | `src/renderer/editor/scene.ts` | **Port almost verbatim** | All used exports exist in 0.18.1 [LIB] |
| `computeSceneKey` + test, `throttle` | `scene-key.ts`, `lib/timing.ts` | **Port** | Pure |
| `parseExcalidraw`, `countNonDeleted`, `mergeExtras` | `src/main/core/excalidraw-file.ts` | **Port** (main-side validation) | Pure Node |
| Shrink-guard thresholds (`≥1→0` or `≥10→<40%`) | `src/main/core/shrink-guard.ts` | **Port thresholds**; Corkboard: snapshot-then-write, no dialog | Owner prefers few questions |
| `atomic-write.ts` ideas: exclusive random temp, folder fsync, read-only refusal (briefing 09 R8), stale-temp sweep (briefing 09 R9) | `src/main/core/atomic-write.ts` | **Port ideas into the sync `atomicWrite`** | Workspace version is async TS; Corkboard needs sync for `sendSync`/`beforeunload` |
| Retention (`planRetention`, gzip) | `retention.ts`, `backup-store.ts` | Optional later | Corkboard instead uses content-addressed immutable files with images split out |
| `recordingProxy` refusing proxy + offline e2e | `tests/e2e/helpers/proxy.ts`, `offline.spec.ts` | **Port** (Node `http`) + negative-control build + print-size bound | Workspace test misses whole-font embedding |
| CSP strings, `cspForAsset`, `app://` protocol, `hardenSession` | `url-policy.ts`, `protocol.ts`, `security.ts` | **Later** (`feat/hardening`); allowlist request filter earlier | |
| Licence files format | `packaging/licenses/{excalidraw.LICENSE.txt,fonts.txt}` | **Reuse as template** | |
| `gen-third-party-notices.mjs` (`npm ls --omit=dev`) | `scripts/` | **Do not port** | Corkboard's deps are all devDependencies → it would list nothing; use a Vite module-graph collector |
| `doc-controller.ts`, `workspace.ts`, `save-machine.ts`, `LibraryHub`, Forge/Squirrel | — | **Do not port** | Built around tabs/files; library shrinks to ~20 lines |

Lessons that apply (briefing 09): W1 realpath keys; W2 `[\\/]` regexes; W4 re-sync throttled state before close/unload/`saveSync`; W5 kill process trees in Windows crash tests; R1–R6 "never-mounted editor" (delete/duplicate/export/switch work on stored data, never the editor API); R2 flush during in-flight save must chain; R8 read-only refusal / R9 stale-temp sweep (briefing numbering, not 04's risk numbers R8/R9); R15 never trust a check you haven't seen fail.

Briefing caveat: briefing 05/10 "CorkBoard on frames" assumes the board **is** an Excalidraw canvas. That is not Corkboard (DOM board with sway physics, pins, tape, yarn [CODE `src/main.js`]); only per-diagram knowledge transfers. Briefing facts tool: 42/42 verified [MEASURED].

## 8. Corkboard licence obligations: current gap and fix

### 8.1 Gap today [CODE / MEASURED]

- `src/fonts/Excalifont.woff2` (24,956 B, sha256 `e4423b31…`) is **byte-identical** to `XL/dist/prod/fonts/Excalifont/Excalifont-Regular-a88b72a24fb54c9f94e3b5fdaa7481c9.woff2`, the Basic-Latin piece (212 code points, U+0020–U+2212) of 7 subsets; Excalidraw registers it with `unicodeRange: U+20-7e, U+a0-ff, …, U+2013-2026, U+20ac, U+2122, U+2212` [LIB `chunk-K2UTITRG.js`]. Other glyphs (→, ✓, Latin Extended, Cyrillic, CJK) fall back to `'Comic Sans MS', cursive` [CODE `style.css` `--hand`]. Arrived in first commit `8991553` [CODE git log].
- Its name table: copyright only, **no licence text or URL** (IDs 13/14 absent) [MEASURED].
- `README.md` says "All fonts are under the SIL Open Font License" — not backed by anything in the repo; the README does already credit Excalifont [CODE].
- Repo has only Corkboard's own MIT `LICENSE`; no OFL text, no notices [CODE grep].
- Package: `build.files = dist/**, electron/**, package.json`; `app.asar` holds only those; the `.deb` holds only `LICENSE.electron.txt`, `LICENSES.chromium.html`, `changelog.gz` — **no Corkboard LICENSE, no OFL, no third-party notices** [MEASURED]. Fontsource `LICENSE` files stay in `node_modules`.

### 8.2 Fix (P0a → 1.3.0, before any Excalidraw code ships) [DESIGN, per 04 §2 P0a and §5]

1. `licenses/` in repo: `LICENSE-Corkboard.txt`; `excalidraw.LICENSE.txt` (MIT, "Copyright (c) 2020 Excalidraw"); `OFL-1.1.txt`; `fonts.txt` (per family: version, copyright, licence, RFN — Inter/Lora/Courier Prime/JetBrains Mono from Fontsource `LICENSE`, Lora RFN "Lora"; Excalifont OFL-1.1 per upstream [EXTERNAL] with its file's copyright line; later the drawing fonts incl. Comic Shanns MIT, Liberation 1.05 GPLv2+FE [EXTERNAL], RFNs "Lilita One", "Source"; Xiaolai only if J-11); `THIRD_PARTY_NOTICES.txt` (generated).
2. Licence-collector Vite plugin (`generateBundle`): for every bundled `node_modules` package collect `/^(licen[cs]e|copying|notice)/i` files; **fail the build** if none, except allow-list `@excalidraw/excalidraw` → `licenses/excalidraw.LICENSE.txt`, `@radix-ui/*` → `licenses/radix.LICENSE.txt` (upstream copyright [EXTERNAL]). Run it against the 1.2.0 graph first.
3. `build.extraResources: [{from:'licenses', to:'licenses'}]` → `resources/licenses/`; smoke tests assert presence.
4. "About & licences" in `openSettings()` [CODE `src/desk.js`] via `app:licenses`.
5. README: replace the "all fonts OFL" sentence with "Fonts: see licenses/fonts.txt" + an "Opens .excalidraw files; drawing tools from the MIT-licensed Excalidraw project" credit.
6. Ship Excalidraw font files unmodified; never subset/rename them ourselves (OFL Modified Version / RFN). Subsets embedded in exported SVG prints are documents.
7. Trademark: feature names "Diagram", "Drawing paper"; no Excalidraw name/logo; no `.excalidraw` file association.
8. P3: point `--hand` at Excalidraw's 7 Excalifont subsets with `unicode-range`, then delete `src/fonts/Excalifont.woff2` (one source, wider glyph coverage).

Open licence items before 2.0 (04 §6 R18) [UNVERIFIED]: Excalifont OFL claim (upstream only), Xiaolai licence (not shipped by default), Liberation Sans 1.05 terms, Cascadia hybrid metadata, Radix copyright holders.

## 9. Owner-facing implications

- [OWNER-DECISION] D1 (J-1): the original brief said "no drawing / handwriting"; any in-app drawing reverses it.
- [OWNER-DECISION] D3 (J-3): drawings may show Excalidraw's other fonts (Virgil, Nunito, Comic Shanns, …) beyond the five; the picker cannot be trimmed by supported options.
- [OWNER-DECISION] D13 (J-11): Chinese/Japanese/Korean drawing font = +12.7 MB; default leave out (CJK text then falls back to another font, and Q1 makes a missing font a network risk unless the offline plugin and allowlist are in place).
- Package growth: fonts +0.44 MB without Xiaolai; JS ≈ +7.5 MB (mostly lazy) [MEASURED/DESIGN].
- Memory with the editor open/closed is **not yet measured in PSS** — spike P1 gate.

No PLAN CORRECTION was needed for the facts in this file: the final plan's statements about `restore()`'s signature, `loadFromBlob` (not `decodeSvgBase64Payload`), devDependencies, `flush()` being asynchronous, and the licence-file regex all match the code and library as re-checked.
