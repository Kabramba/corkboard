# 01 · Corkboard architecture today (v1.2.0, `6092bcb`, tag `gold-v2`)

Purpose: a dense map of the app as it exists, for engineers adding Diagrams, Frames and Butter Paper. Sibling: [`02-excalidraw-and-licensing.md`](02-excalidraw-and-licensing.md). The v2 design itself lives in [`03-feature-design.md`](03-feature-design.md); this file describes only what is there now, plus the extension points and fragile spots that plan depends on.

Labels: **[CODE]** read in this repo (path + symbol). **[LIB]** read in a package at a stated version. **[MEASURED]** run by us. **[EXTERNAL]** third-party claim, not verified. **[DESIGN]** proposal. **[OWNER-DECISION]** needs the owner. **[UNVERIFIED]** inferred, not reproduced.

---

## 1. Process and module map

| Layer | File (size) | Responsibility |
|---|---|---|
| Main process | `electron/main.js` (190 lines) | Single-instance lock (`app.requestSingleInstanceLock`). `userData/config.json` (`cfg`, `DEFAULTS`, `saveCfg` via `atomicWrite`). Board list and switching (`openCurrent`, `switchTo`, `freshDir`, `clean`, `adoptLegacyBoard`). Tray (`syncTray`), autostart (`syncAutostart`), window (`showWindow`, bounds saved on `close`), app menu. IPC `vault:*` and `app:*` (the `api` object), every handler wrapped in `guard`. `lowMemory` → `app.disableHardwareAcceleration()` before ready. Env hooks `CORK_USERDATA`, `CORK_TEST`, `CORK_VAULT`, `CORK_DEV` (loads `http://localhost:5173`), `CORK_SHOT` (offscreen). [CODE] |
| Storage | `electron/vault.js` (84 lines) | `openVault(DIR)` → `{load, save, asset, snapshots, dir}`; exports `atomicWrite`. Folder: `board.json`, `board.json.bak`, `assets/<id>.jpg`, `backups/board-<stamp>.json`. [CODE] |
| Bridge | `electron/preload.js` (12 lines) | `window.vault = {load (invoke), save (send, fire-and-forget), saveSync (sendSync), asset (invoke)}`; `window.desk = {call(name,…) → invoke 'app:'+name, onUi(fn)}`. [CODE] |
| Renderer: board | `src/main.js` (712 lines) | Model `S`, view `V`, rendering, physics, fasteners, yarn, selection, item bar, undo, saving, paste/drop, PDF picker, boot. Module-level globals, no classes. [CODE] |
| Renderer: pure | `src/geo.mjs` (46 lines) | `clamp`, `zoomStep`/`NOTCH`, `rectQuad`, `polyArea`, `overlap` (Sutherland–Hodgman), `maxSag`, `yarnGeo`. DOM-free, unit-tested. [CODE] |
| Renderer: chrome | `src/desk.js` (91 lines) | Board chip + panel, `ask()` prompt, `openSettings()`, exported live `settings` (read by `main.js` for `wheelZoom`). Shares `#modal` with the PDF picker. Calls `flush()` before switch/open/restart/etc. [CODE] |
| Build | `vite.config.mjs` | Entire file: `base:'./'`, `build.target:'esnext'`, `server.port:5173`. [CODE] |
| Package | `package.json` | v1.2.0. **Every dependency is a devDependency** (`dependencies` is empty). `build.files = ['dist/**','electron/**','package.json']`. [CODE] |

Security posture [CODE]: `webPreferences` sets only `preload`, `spellcheck:false`, `backgroundThrottling`, `offscreen`. `contextIsolation`/`sandbox`/`nodeIntegration` are Electron 45 defaults ([EXTERNAL] isolation on, sandbox on, node off). `index.html` has **no CSP**; there is no `session.webRequest` filter and no `will-navigate` guard. `setWindowOpenHandler` denies and opens http(s) externally. npm scripts and the dev-mode autostart line pass `--no-sandbox`.

## 2. DOM structure and stacking

```
#viewport (fixed; cork background; ::after vignette z5 pointer-events:none; wheel listener)
  #world (transform-origin 0 0; translate(V) scale(s); z1)
    #items (isolation:isolate)  -> flat div.item[data-id] children, z local to #items
    svg#yarn (after #items, z1) -> always paints above every piece
#dock #itembar #hint #zoom #modal input#file   (+ #chip #boards added by desk.js initDesk)
```

- No nesting, grouping DOM or layer containers. [CODE] `index.html`, `src/style.css`
- Inside a piece: `.paper` (inline `clip-path`, overflow hidden, grain `::after` with `mix-blend-mode:multiply`) > `.content.md.f-<font>`. Fasteners `.pin` (z2), `.tape` (z1) and `.handle.resize|.rotate` (z3) are **siblings of `.paper`**, so the clip never cuts them. [CODE] `renderItem`
- Yarn hit areas: `.yh` (`pointer-events:stroke`, 16 px) and `.yk` slack knob. [CODE] `style.css`

## 3. Data model (`board.json`)

File content = `JSON.stringify({S, V})` [CODE] `src/main.js` `save`. **No schema version.** Vault validation is only `Array.isArray(JSON.parse(json).S.items)` [CODE] `vault.js` `valid`. Older/newer apps keep unknown item fields and types when they re-save `S`, but **drop unknown top-level keys** (only `{S,V}` are written).

### 3.1 Item (one shape for all types)

| Field | Meaning | Set by [CODE] |
|---|---|---|
| `id` | 8-char base36 (`uid`) | `addItem` |
| `type` | `sticky` · `mini` · `card` · `scrap` · `code` · `photo` · `pdf` | `addItem` |
| `text` | string, always present (`''`); markdown, raw code for `code` | `addItem`, `edit` |
| `x`,`y` | world px, top-left of the **unrotated** box | `addItem` (`c - w/2`, `c - 30`), drag |
| `w` | px, clamped 70–2400 on resize | `DEF`, `resizeItem` |
| height | **not stored**; read from DOM `els.get(id).offsetHeight` | — |
| `rot` | degrees, 1 dp; snaps to 0 within ±1.2 when rotating | `addItem` (±3, ±1 for code/pdf), `rotateItem`, carry |
| `z` | int from global `zTop` (only grows) | `addItem`, `raise` |
| `seed` | seeds `clip()` edge randomness | `addItem`, `duplicate` |
| `font` | `sans`·`hand`·`serif`·`plain`·`mono` (`FONTS`) | `DEF`, bar |
| `fs` | font px 7–90 | `DEF`, bar, sticky/mini resize |
| `c` | colour (sticky/mini `STICKY`, card `CARD`) | `DEF`, bar |
| `lang` | code language (file extension; `'js'` in welcome) | `handleFiles` |
| `asset`,`ar` | asset id, height/width ratio (photo, pdf) | `putAsset` |
| `f` | fasteners array, **must exist** (`it.f.map`, `hasPin`) | `addItem` |

`DEF` [CODE]: sticky w220 hand 20 · mini w112 hand 14 · card w360 serif 19 · scrap w340 sans 15 · code w500 mono 12.5 · photo w300 · pdf w380. Photo/pdf have no font → class `f-sans`, `--fs` 15.

`addItem(type, props, pos)` spread order: `id, type, text:'', rot, seed, z` → `...DEF[type]` → `...props` → **`f` (always overwritten)**, then `x/y` overwritten from `pos`. So `props.f`, `props.x`, `props.y` are silently ignored (B11). Stickies/minis get `f:[]`; every other type one pin at `x:.5`, `y=min(.25, 14/offsetHeight)`. [CODE]

### 3.2 Fasteners `it.f[]` [CODE]

- Pin `{id, k:'pin', x, y, c}`: `x/y` are **fractions of w/h**, clamped [−0.04, 1.04]; `c` indexes `PINS` (6 colours).
- Tape `{id, k:'tape', x, y, c, r, l?}`: `c` indexes `TAPES` (5; `TAPES[4]` = beige `rgba(232,226,208,.85)`), `r` degrees, `l` 36–800 px (default 88); clamp [−0.12, 1.12].
- `dragFastener`: drag moves; drag a `.tend` stretches/turns around the opposite end; click without move cycles colour; right-click (`contextmenu`) deletes; adding tape calls `tapeSettle`.
- **Pins have no physical effect.** Roles: decoration, yarn anchor, and (via `hasPin`) preventing a sticky from clinging.

### 3.3 Yarn `S.yarns[]` [CODE]

`{id, a:[itemId, fastenerId], b:[itemId, fastenerId], c:colour, sl?:0..1 (default .45 in yarnGeo)}`. Created pin→pin only (`startYarn`, `.closest('.pin')`). Endpoints resolved from the DOM every draw (`pinPos` → `getBoundingClientRect` → `toWorld`). Quadratic curve with sag `sl·maxSag(span)` (`yarnGeo`); vertical drag changes `sl` (`dragYarn`).

### 3.4 View, config, browser fallback [CODE]

- `V = {x, y, s}` (screen offset + scale, 0.15–4). Saved with the board, **not** in undo.
- `config.json`: `{boards[], current, settings{tray, autostart, wheelZoom, lowMemory, root}, win, migrated}`. `api.set` refuses unknown keys and `root`.
- No `window.vault` (Vite dev, `.claude/launch.json`): idb-keyval keys `'board'` and `'assets'` (data URLs).

### 3.5 Per-type behaviour is scattered (no registry) [CODE]

`STICKS_TO=['pdf','code','scrap']` · `isSticky` · `TEXT` · `DEF` · `clip()` table (scrap `[5,5,6,5]`, pdf `[0,0,0,7]`, code `[3.5,0,3.5,0]`, sticky/mini wave `'w'`, card/photo none) · `addItem` tilt + default fastener · `renderItem` content branch · `buildBar` · `edit` (TEXT only) · `resizeItem` (sticky/mini scale `fs`) · dock list · `handleFiles` · paste/drop heuristics · CSS `.sticky .paper` etc. **A new type touches ~12 places.**

## 4. View: transform, pan, zoom, wheel glide [CODE]

- `applyView`: sets `#world` transform; cork `backgroundPosition/Size = 512·s`; updates `#zoom`; calls `positionBar()` (a layout read every call).
- `zoomAt(cx,cy,f)` around a screen point, clamped 0.15–4. `toWorld(cx,cy) = ((cx−Vx)/s, (cy−Vy)/s)`.
- Cork: `cork.svg` drawn once to a 1024² canvas → blob URL → CSS background (`corkImg.onload`).
- Pan: pointerdown on empty cork or middle button → `drag` on `V`, `save()` on release.
- Wheel (`vp`, `passive:false`): zoom when Ctrl/Meta or `settings.wheelZoom`; Shift = horizontal pan. `deltaMode≠0` or |Δ|≥50 = mouse notch → accumulates in `glide` (`glide.z` log-scale, clamped to range; or `glide.x/y`), eased by `glideTick` with `k = 1 − exp(−dt/65ms)`, dt capped 50. Small deltas (touchpad) apply directly. `zoomStep`: one notch (120 px / 3 lines) = `NOTCH = 0.16` log-units (tanh below 120, linear above). Every wheel event → `saveSoon` (400 ms, **shares `saveT` with `commit`**).
- Minor: glide and pointer pan add together; `Ctrl+0` / zoom button reset scale only, around the screen centre.

## 5. Rendering pipeline [CODE]

- `renderItem(it)`: create or reuse `els.get(id)`; `className = item <type> [selected]`; `place` sets `left/top/width/zIndex` and `transform: rotate(rot+sway)` (default centre origin = geometry centre). Sets `--w`, `--fs`, `--c`. **Rebuilds `innerHTML` fully**: `.paper` with `clip-path:${clip(it)}`, content, every fastener, 2 handles. Content = `md()` (marked + GFM + breaks + KaTeX, `==mark==`, `[[wikilink]]`, callouts, task lists → `DOMPurify.sanitize`) or `codeHtml` (hljs with known `lang`; `highlightAuto` < 20 000 chars; else escaped); non-code items then `hljs.highlightElement` on `pre code`. **Any property change re-parses markdown/KaTeX/hljs.** Branch order: `it.asset` → `<img>` first, then code, else markdown.
- `refresh(it)` = `renderItem` + `drawYarn` + `positionBar`. `renderAll()` = clear `#items`/`els`, render all, `zTop = max z`, `drawYarn`, `buildBar` (boot, undo).
- `clip(it)`: seeded polygon in % + px; 30 points/side torn (120 total), 16/side sticky wave; `''` for types not in its table.
- `drawYarn()`: rebuilds `svg#yarn` `innerHTML`; each yarn = `<g>` with 3 paths + optional knob; `#yarn g` has `drop-shadow`. Called every drag frame (drag tick, resize, rotate, fastener drag, `edit` `fit`), every `select()`, and `setTimeout(drawYarn, 260)` after a drop (waits for `.lifted .pin` transition). **It filters `S.yarns`, deleting yarn whose pin is not in the DOM (B2).**
- Shadows: `.item { filter: drop-shadow(...) drop-shadow(...) }` with a `filter`/`scale` transition; `.lifted` = bigger shadow + `scale:1.035`; `.landing` keyframe pop. No `will-change`, no culling: every piece is always in the DOM.

## 6. Pointer dispatch and drag physics [CODE]

`vp` `pointerdown`, in order:
1. Ignore textarea clicks and right-clicks; blur any editor.
2. Middle button, or nothing under the pointer → **pan**.
3. Yarn → select + `dragYarn`.
4. `tool==='yarn'` → `startYarn` from a pin; else ignore.
5. Fastener → `dragFastener`.
6. Else `carried = carryStart(it, el)` (**raises z even on a plain click, uncommitted**), `select(it.id)`, then by class `resizeItem` / `rotateItem` / `dragItem`.

- `dragItem`: 4 px dead zone; first move adds `.lifted` (also to mates) and starts a rAF tick. Pointer deltas → `it.x/y` (÷ s), `vx += dx·.22`. Spring: `target = clamp(vx·.9, ±9)`, `sv = (sv + (target−sway)·.14)·.8`, `vx *= .8`. Sway is **visual only** (`place(el,it,sway)`, `carryMove(..., sway)`). Tick runs after release until |sway|,|sv| < .05. `commit()` only if moved.
- `resizeItem`: projects delta onto the rotated x-axis, changes **width only** (height reflows); sticky/mini scale `fs`; `x/y` fixed so a rotated piece's centre drifts; mates not moved.
- `rotateItem`: angle around the element's screen centre; `carryMove` swings mates; snap to 0 within ±1.2°.
- `toLocal`: pointer → paper frame (fasteners).

## 7. Sticking, tape grouping, carry: algorithms and invariants [CODE]

All geometry uses centre `(x+w/2, y+offsetHeight/2)`, half-sizes and `rot`. `quad(it)` = `rectQuad(...)`; `contains(it,px,py)` = inverse-rotated box test. **Both read `offsetHeight` from the DOM**, so none of this is unit-testable in node today.

- **`tapeLinks()`**: for each piece `a`, each tape: 10 samples (t ∈ {±.46, ±.23, 0}·length × n ∈ {±8 px}) in `a`'s frame → world. For samples off `a`, scan all `S.items` for pieces `b` containing them: `below` = highest `b` with `b.z < a.z`; `beside` = highest `b` above `a` whose quad does not overlap `a`. Link `[a, beside || below]`. Any type can be `b`. O(tapes·10·N) with layout reads.
- **`stickyHome(s)`** (sticky/mini, no pin, no tape): over `p` with `STICKS_TO.includes(p.type)` and `p.z ≤ s.z`, the largest overlap ≥ **20% of the sticky's area**, ties → higher z. **Blocked** if some `o` with `p.z < o.z < s.z` that is neither STICKS_TO nor a pinless sticky contains the sticky's centre. O(N²) per sticky.
- **`group(it)`**: fixed-point closure; tape links bidirectional, sticky→home one-way (moving the home carries the sticky). Computed **once at drag start**.
- **`raise(items)`**: `++zTop` each, in existing z order (keeps stickies above homes). **`tapeSettle(it)`** raises `it` and its homed stickies when its tape reaches onto a higher piece.
- **`carryStart`** stores mates' offsets from the dragged centre + initial `rot`; **`carryMove`** rotates offsets by `it.rot − pr0`; model gets no sway, DOM gets sway.

**Invariants new code must respect**

| # | Invariant |
|---|---|
| I1 | Every piece has a rendered element in `els` with meaningful `offsetHeight` (geometry, yarn, `positionBar` assume it). |
| I2 | Every item takes part in tape and sticking scans unless excluded by type; no layers. |
| I3 | Any non-STICKS_TO piece between a home and a sticky in z blocks sticking. |
| I4 | `raise` is global (one z space); clicking anything lifts it above everything. |
| I5 | Relationships are emergent from geometry, never stored. Only yarn endpoints and fasteners are stored references. |
| I6 | The model never contains sway. |
| I7 | Yarn endpoints must resolve to DOM pins or the yarn is deleted from `S` (B2). |

## 8. Selection, item bar, editing, keys [CODE]

- Single selection only: `sel` (item id) or `selYarn`. No multi-select, marquee or keyboard nudge. `select(id)` → `.selected`, `buildBar()`, `drawYarn()`.
- `buildBar`: yarn → colour swatches; TEXT → 5 font buttons + A−/A+ (×0.88/×1.14); sticky/mini/card → swatches; all pieces → `+ Pin`, `+ Tape`, `Copy`, `Remove`. `positionBar` = 54 px above the bounding box, clamped to the window.
- `duplicate`: deep copy, new id/seed/rot/z, +28 px, new fastener ids; yarn not copied, **unknown fields copied**. `removeSel` drops the element; attached yarn vanishes at the next `drawYarn`.
- `edit(it)` (dblclick or right after a dock add, `edit(addItem(k))`): TEXT types only (returns early otherwise). Replaces `.content` with `<textarea>`, sets global `editing`. `fit()` auto-grows + redraws yarn; Esc blurs; Tab inserts 2 spaces; `onblur` writes `it.text`, refreshes, commits.
- Global `keydown` (skipped while `editing` or target is textarea/input): Esc; Delete/Backspace → `removeSel`; `Ctrl+Z` → undo, matched as `e.key === 'z'` only; `Ctrl+D`; `Ctrl+0`. No redo. Guard does **not** cover `#modal` (B5).
- Menu accelerators: `Boards…` = `CmdOrCtrl+O` → `ui('boards')`; settings → `ui('settings')`; `desk.onUi` opens them unconditionally. Window uses `autoHideMenuBar: true` (Alt shows the menu bar on Linux/Windows). [CODE] `electron/main.js`, `src/desk.js`

## 9. Undo [CODE]

`hist`: up to **40 full `JSON.stringify(S)` strings**. `commit()` pushes when different from the last, then `saveT = setTimeout(save, 300)`. `undo()` pops, parses the previous into `S`, clears selection, `renderAll`, `save`. Schema-agnostic (new fields/types undo for free); cost = whole-board serialisation per commit and up to 40× `S` in memory. On the welcome path `hist` starts with the first item, so undo cannot reach an empty board.

## 10. Save path and vault [CODE]

1. Renderer: `commit` → 300 ms debounce; `saveSoon` (wheel) 400 ms; pan end → `save()` directly.
2. `save()` → `vault.save(vaultDir, JSON.stringify({S,V}))` = `ipcRenderer.send` (**asynchronous, no reply**).
3. `flush()` = blur editor (its `onblur` commits) + `save()`. **Not synchronous**; switch safety relies on in-order IPC plus `beforeunload`. Called by `desk.js` before switch/new/open/rename/forget/restart.
4. `beforeunload` → `vault.saveSync` (`sendSync`) — the only synchronous save.
5. Main: `vault:save` → `saveTo(dir,json)` writes **only if `dir === vault.dir`** (board-dir tagging drops late saves after a switch: `switchTo` → `openCurrent` → `win.reload` → beforeunload `saveSync(old dir)` → dropped). The tray item calls `switchTo(p)` in main directly, bypassing renderer `flush()`, so up to 300 ms of debounced commits can be lost [UNVERIFIED reproduction; code path CODE].
6. Vault `save(json)`: return if `json === lastJson` or `!valid`. Else `atomicWrite(BOARD)` then `atomicWrite(BAK)`; each = temp `${file}.${pid}.tmp` (`'w'`, not exclusive) → `fsyncSync` → `renameSync`, retried up to 20× on EPERM/EBUSY/EACCES with 25 ms `Atomics.wait` (blocks main ≤ ~500 ms). Folder not fsynced. If just emptied → `snapshot(lastJson)` first. Snapshot when > `SNAP_EVERY` (10 min). Prune: `KEEP_RECENT = 60` + last of each older day, forever.
7. Load: `read` validates; if invalid but present → rename to `board.damaged-<stamp>.json`, try `.bak`, then snapshots newest→oldest, write the winner back, toast `note`. Every load snapshots (deduped vs newest).
8. Cost: view-only changes rewrite `board.json` **and** `.bak` with two fsyncs; main parses the payload at least twice.

## 11. Assets [CODE]

`putAsset(canvas)` → `toDataURL('image/jpeg', .88)` into in-memory `assets[id]` (id = `uid()`) → `vault.asset(dir,id,dataUrl)` (invoke, **not awaited**) → main checks `dir` and `/^[a-z0-9]+$/`, writes `assets/<id>.jpg` **only if absent** (write-once) → on `true` the in-memory copy is dropped. `assetSrc(id)` = in-memory data URL else `${vaultUrl}/assets/${id}.jpg` (`pathToFileURL(DIR)`). JPEG only; images flattened onto white (`addPhoto` fills `#fff`), capped 1800 px; SVG rasterised. No asset GC (keeps undo/snapshots valid). Ordering relies on per-renderer IPC order [EXTERNAL].

## 12. Paste, drop, files, PDF picker [CODE]

- Capture-phase `paste`: swallowed within 600 ms of a middle mouse event (`midAt`, Linux primary-selection guard).
- `paste`: files → `handleFiles`; text > 240 chars **or > 6 lines** → scrap, else sticky.
- `drop`: files → `handleFiles(files, toWorld(pointer))`; text > 240 chars → scrap (no line rule) (B7).
- `handleFiles` (sequential, +36 px each): `f.type.startsWith('image/')` → `addPhoto` (first branch); PDF → `pdfPicker`; `md`/`markdown`/`txt`/no extension → scrap (`txt` = plain font); **anything else → `code` with `lang = extension`** (`.excalidraw` becomes a code reel; binaries become garbage text).
- `pdfPicker`: lazy `import('pdfjs-dist')`, worker via `?url`; 300 px thumbnails into `#modal`; "Tear out" renders picks at 1100 px → `putAsset` → `addItem('pdf')`; `close()` → `task.destroy()`. **This is the lazy-load and tear-out pattern v2 copies.** Multi-PDF drop leaks (B4).

## 13. Fonts [CODE]

Five families: `--sans` Inter Variable, `--hand` Excalifont, `--serif` Lora (400/400i/700), `--plain` Courier Prime (400/700), `--mono` JetBrains Mono (400/700). All but Excalifont from @fontsource imports at the top of `main.js`; Excalifont via `@font-face` (family name `Excalifont`, `font-display:block`) in `style.css` → `src/fonts/Excalifont.woff2` (Basic-Latin subset; provenance and licence gap in [`02`](02-excalidraw-and-licensing.md) §8.1). KaTeX brings math fonts. Boot awaits `document.fonts.ready` before first render; nothing redraws on `loadingdone` (B6).

## 14. Desktop shell [CODE]

Single instance; tray optional (`syncTray`, outlives window); autostart (`syncAutostart`; dev line adds `--no-sandbox`); window bounds persisted; app menu with accelerators; `api` = boards list/switch/new/open/rename/forget/reveal/settings get/set/restart/external…; `reveal(dir)` → `shell.openPath(dir)` with **no check against `cfg.boards`** (B1). Packaging via electron-builder: `.deb`, `.rpm`, NSIS one-click per-user; AUMID `io.github.kabramba.corkboard`. Release workflow builds, installs and smoke-tests on Ubuntu, Fedora, Windows before publishing (`.github/workflows/release.yml`).

## 15. Tests [CODE / MEASURED]

| Suite | Content |
|---|---|
| Unit `tests/geo.test.mjs`, `tests/vault.test.mjs` | `node --test tests/*.test.mjs` = 13/13 pass [MEASURED]. Geo: area under rotation, overlap, symmetry, sag cap, `zoomStep`. Vault: fresh load, save + `.bak`, identical skip, garbage refused, truncated → `.bak` restore + damaged kept, snapshot fallback, emptied snapshot, daily thinning, asset write-once + bad ids. Real temp dirs (`fs.mkdtempSync`). |
| e2e `scripts/e2e.cjs` | Real app off-screen, 33 `check()` calls (one failure-only, one skipped on CI): first run, welcome = 5 pieces, autosave, pinless stickies, KaTeX paste, image paste → photo + `.jpg`, PDF drop → picker → torn page, wheel notch/glide/limits, boards new/sanitise/no cross-writes/switch/rename/collision/forget, settings, autostart, protected keys, damaged-file repair + toast, idle CPU < 2%, tray, memory printout. |
| Smoke `scripts/smoke.sh`, `scripts/smoke-win.ps1` | Installed .deb/.rpm/NSIS start, save 5 pieces; uninstall keeps the board. |
| CI `.github/workflows/ci.yml` | Push to `main` + `pull_request`; unit + e2e on Ubuntu and Windows (Windows e2e `timeout-minutes: 10`); `actions/checkout@v4` default fetch depth. Release adds Fedora. |

**Not covered**: drag/sway, sticking, tape linking, carry, raise/z, rotate, resize, fastener ops, yarn create/slack/delete, undo, duplicate, textarea editing, item bar, markdown/hljs output, middle-click guard, lowMemory, browser fallback, multi-file drops. Grouping needs an injected height lookup before it can be unit-tested.

## 16. Performance facts

- Baselines (brief): ~370 MB PSS fresh board, ~250 MB with "Use less memory"; idle CPU ~0.03% [MEASURED earlier, not re-run].
- Bundle: main chunk ≈ 527 KB, lazy pdf ≈ 444 KB, `dist/assets` 4.7 MB (60 woff2) [MEASURED from existing `dist/`, possibly stale]. Package: `release/linux-unpacked` 271 MB, `.deb` 102 MB [MEASURED by an earlier judge].
- Techniques [CODE]: cork rasterised once; one transform for pan/zoom; time-based rAF glide that stops; physics rAF only while active; lazy PDF.js + worker destroyed; asset data URLs dropped after write; identical-save skip; no idle timers.
- Costs [CODE; perf impact UNVERIFIED]: two `drop-shadow` filters per item with filter transitions (region grows with size — matters for big frames); 120-point `clip-path`s; `multiply` grain on every paper; `drop-shadow` per yarn `<g>`; full yarn `innerHTML` + one `getBoundingClientRect` per endpoint per drag frame; `positionBar` layout reads; full `renderItem` rebuilds; `group()` ~O(N²) with layout reads per pointerdown; no culling; lowMemory moves filters/blending/translucency to CPU.

## 17. Bugs and fragile spots

| # | Severity | Finding | Evidence |
|---|---|---|---|
| B1 | Security (medium) | `renderItem`/`drawYarn` interpolate `it.asset`, `it.ar`, `f.id`, `f.x/y/r/l`, `y.id`, `y.c` **unescaped** into `innerHTML`; `api.reveal(dir)` opens any path. A crafted board opened via "Open folder…" could inject `<img onerror>` and call `desk.call('reveal', anyPath)` (Windows launches files with their handler). | [CODE] both halves; chain [UNVERIFIED] |
| B2 | Data loss (medium) | `drawYarn` filters `S.yarns`; any unrendered endpoint item (render exception, unknown type in an older app, future hide/virtualise) deletes its yarn at the next save. `display:none` gives zero rects → wrong drawing. | [CODE] |
| B3 | Robustness | No load normalisation: item missing `f`/`text` or board missing `S.yarns` throws in render; boot rejects, `__ready` never set, pointerdown then throws. **1.2.0 opening a new type without `text` crashes.** | [CODE] |
| B4 | Leak | Multi-PDF drop: picker returns before the user picks; the next overwrites `#modal`; first `task` never destroyed. | [CODE], not reproduced |
| B5 | UX | Undo `e.key==='z'` fails with Caps Lock; no redo; Delete/undo/Ctrl+D fire while `#modal` is open; undo mid-drag loses the move; welcome board can't undo to empty. | [CODE] |
| B6 | Layout | `fonts.ready` may resolve before unused families load; no redraw on `loadingdone`. | [UNVERIFIED] |
| B7 | Consistency | Paste vs drop text rules differ; binaries/`.excalidraw` → code reel; SVG → white-backed JPEG. | [CODE] |
| B8 | Minor | Rotated resize drifts centre; `zTop` grows forever; click-raise is uncommitted and not undoable. | [CODE] |
| B9 | Durability | No folder fsync [EXTERNAL rename durability]; Windows `Atomics.wait` blocks main ≤ ~500 ms; no read-only refusal; no stale-temp sweep. | [CODE] |
| B10 | Dev only | `CORK_DEV` loads `http://localhost:5173` while assets are `file://` (likely blocked); browser mode has no vault/`beforeunload` save. | [UNVERIFIED]/[CODE] |
| B11 | API trap | `addItem` ignores `props.f/x/y`. | [CODE] |
| B12 | Future trap | Tightening `vault.valid` (e.g. rejecting an unknown version) makes `load()` treat valid boards as damaged → rename, restore older `.bak`/snapshot, next save overwrites. **Never tighten `valid`.** | [CODE] `vault.js` `load` |

## 18. Extension points v2 plugs into [DESIGN, anchored to CODE]

| Need | Where today | Change the plan makes |
|---|---|---|
| Type behaviour | §3.5 scattered list | `src/types.js` registry |
| Explicit height | `offsetHeight` in `quad`/`contains`/`tapeLinks`/`stickyHome`/`carryStart` | `itemH(it, H) = it.h ?? H(it.id)` (`H` defaults to `offsetHeight`); grouping moved to pure `src/model.mjs` with injected height |
| Schema + tolerance | none (B3, B12) | `S.v` (inside `S`, because top-level keys are dropped), `normalize()`, placeholder renderer |
| Layers | single `#items`, global `raise` (I4) | `#frames` container before `#items`, per-layer z counters |
| Tool modes | `tool`/`setTool` = `'yarn'` only | `null`·`yarn`·`frame`·`roll` |
| Input capture | `editing` flag only | one `captured()` for keydown/paste/drop/wheel/pointerdown/`desk.onUi`, includes `#modal` |
| Non-JPEG files | `vault.asset` JPEG-only, write-once | content-addressed `vault.put/read/draft/saveNow`, dir-tagged like `saveTo` |
| Lazy heavy code | `pdfPicker` dynamic import + modal + destroy | drafting host, tear-out picker |
| Yarn safety | `drawYarn` mutates `S` (B2) | draw-only; delete explicitly |
| Escaping | B1 | numeric/regex/whitelist for HTML fields; `reveal` limited to `cfg.boards` |
| Product rules | brief: "no drawing / handwriting" | [OWNER-DECISION] D1 (J-1), [`README.md`](README.md) §7 |

Files referenced: `/home/kabramba/corkboard_app/{src/main.js, src/geo.mjs, src/desk.js, src/style.css, index.html, electron/main.js, electron/vault.js, electron/preload.js, vite.config.mjs, package.json, scripts/e2e.cjs, scripts/shots.cjs, scripts/smoke.sh, scripts/smoke-win.ps1, tests/geo.test.mjs, tests/vault.test.mjs, .github/workflows/ci.yml, .github/workflows/release.yml}`.
