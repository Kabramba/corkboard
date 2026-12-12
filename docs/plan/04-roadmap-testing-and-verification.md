# 04 · Roadmap, testing and verification (Corkboard v2)

This document covers branches, phases, spikes, tests, packaging and CI impact, risks, and a verification report on how the plan was made and what is still unproven. The specs live in `03-feature-design.md`; section references written as §n point there unless marked otherwise.

**Labels**

| Label | Meaning |
|---|---|
| [CODE] | Path › symbol in `/home/kabramba/corkboard_app` |
| [LIB] | `@excalidraw/excalidraw@0.18.1` or a sibling package under `/home/kabramba/Applications/excalidraw-workspace/node_modules` |
| [WS] | Excalidraw Workspace at `origin/claude/cool-bell-dtvg4j` |
| [MEASURED] | Measured directly |
| [EXTERNAL] | Taken from outside sources, not checked here |
| [DESIGN] | A design choice |
| [OWNER-DECISION] | Waiting on the owner |
| [UNVERIFIED] | Not yet proven |

Facts checked against the files while writing [CODE]:
- `.github/workflows/ci.yml`: push builds only `branches: [main]` plus `pull_request`. The Windows e2e job has `timeout-minutes: 10`.
- `scripts/e2e.cjs` contains 33 `check(` calls.
- `tests/` holds only `geo.test.mjs` and `vault.test.mjs`.
- `package.json`: `build.files` is `dist/**`, `electron/**`, `package.json`, and every dependency is a devDependency.
- `scripts/` holds `e2e.cjs`, `render.cjs`, `shots.cjs`, `smoke.sh` and `smoke-win.ps1`.

---

## 1. Branch strategy

Project practice: work on `dev`; release from `main` only when the owner asks; release tags are kept forever. `release.yml` builds on `v*` tags [CODE].

```
spike/drafting-host (throwaway, from dev)        ─► results in docs/v2-spike.md on plan/v2-diagrams-frames-butter-paper
feat/v2-compat      (from dev) ─PR─► dev ─owner OK─► main, tag v1.3.0
feat/v2-groundwork  (from dev after v1.3.0) ─PR─► dev   (not released alone)
feat/frames         (from dev after groundwork) ─PR─► dev
feat/drawing-paper  (from dev after groundwork + P1) ─PR─► dev
feat/butter-paper   (from dev after drawing-paper) ─PR─► dev
feat/v2-polish      ─PR─► dev ─owner OK─► main, tag v2.0.0
later: feat/hardening, feat/workspace-roundtrip, feat/compact
```

- There is no long-lived `release/v2` branch [OWNER-DECISION J-21, default].
- v2 features reach `dev` only after `v1.3.0` is tagged, behind a hidden `settings.v2` flag. The flag is off by default, hides the dock buttons, and is removed in P5.
- Every merge into `dev` goes through a PR. Today CI runs on `pull_request` and on pushes to `main` only, so a direct push to `dev` is never tested [CODE `ci.yml`]. Alternative: add `dev` to the push branches.
- The plan branch `plan/v2-diagrams-frames-butter-paper` holds only `docs/plan/*` and is never merged as code.

## 2. Phases

| Phase | Branch | Deliverables | Exit criteria |
|---|---|---|---|
| **P1 · Spikes (start now, in parallel with P0a)** | `spike/drafting-host` | S1–S10 (§3). A throwaway build with the `excalidrawOffline` and `subsetWorkerDeps` Vite plugins, host variants (a) iframe, (b) in-page, (c) `WebContentsView`, and a refusing proxy. | **Go/no-go.** The host is chosen by the numbers, J-2 is approved, registration is ≤ 1 px, there are 0 network attempts, and the print is faithful. If registration fails, butter paper uses the perfect-freehand fallback. **The drawing schema (03 §8.1) and the vault `put/draft` API are frozen only after P1.** |
| **P0a → 1.3.0** | `feat/v2-compat` | `normalize` + `S.v` write rule + placeholder renderer (03 §8.3). B2 yarn safety (G6). B3 (`f`/`text`/`yarns` defaults). B1 escaping + `reveal` limited to `cfg.boards` (G7). `licenses/` + licence-collector plugin (run on the 1.2.0 graph first) + About entry + README sentence fix. Optional log-only `webRequest` filter. No CSP. | The existing 13 unit tests (`geo` and `vault` test cases) and 33 e2e checks pass. `model.test`, `escape.test` and `visual.unchanged` pass. The forward-compat job passes. Full release matrix and smoke pass. Then dev → main, tag `v1.3.0`. |
| **P0b · groundwork** | `feat/v2-groundwork` | Registry with identical behaviour (G1). `itemH` (G2). `model.mjs` grouping with unit tests (G3). Layer containers + per-layer raise (G4). `captured()` + `desk.onUi` guard (G5). B4 queue, B5 keys/modal guard/no mid-drag undo, B6, B7 (G8–G10). After P1: vault `put/read/draft/draftSync/saveNow/recover`, dir tags, `prepareUnload`, hardened `atomicWrite`, shrink guard. J-10 stays off. | Unit + e2e green. `visual.unchanged`. Owner feel check. |
| **P2** (SUPERSEDED by 05 §4: crkbrd-looks) | `feat/frames` | Frame type: all styles, computed membership, carry, F tool, resize, rename, delete/Shift+Delete, duplicate, Frames list + glide + `[`/`]`, Photograph. | `frames.*`. `perf.drag` with a 30-member frame. Owner trial. Can start once P0b's registry and layers have merged; it does **not** need P1. |
| **P3** | `feat/drawing-paper` | `drawing` type. Vite plugins: offline patch, worker chunking, `copyExcalidrawAssets` in `buildStart` that fails on missing fonts, licence collector, entry-graph guard, `sourcemap:false`. Drafting host + lifecycle, Enlarge, autosave/recovery/handshake, import/sniff/paste/tear-out, export, library, compat JPEG (J-20), files split, **enforcing** network allowlist, `--hand` switched to Excalidraw's 7 Excalifont subsets with `unicode-range` (then delete `src/fonts/Excalifont.woff2`). | `drawings.*`, `drafting.*`, `offline.*`, `print.size`, `lazy.*`, `perf.*`, `fonts.hand`. Smoke including fonts inside asar. Owner trial. |
| **P4** | `feat/butter-paper` | Butter stock, roll tool, drafting tapes, sway constants, Lift/peek, registration, Mount on white. Fallback pen only if P1 said so. | `butter.*`, `drafting.registration`. lowMemory perf. Owner trial. |
| **P5** | `feat/v2-polish` | Optional frame → `.excalidraw` export. Mount style (J-15). Size levers (drop locales, Mermaid stub if needed). Docs. Remove `settings.v2`. | Full CI + smoke + forward-compat. Owner sign-off → **v2.0.0**. |
| later | `feat/hardening` | `app://` protocol + CSP (`'unsafe-eval'` only for `subset-worker.chunk*.js`, regex `[\\/]`) + navigation guards + `electronFuses` [LIB `app-builder-lib` 26.18.0 `configuration.d.ts`]; ports [WS `url-policy.ts`, `protocol.ts`]. | [WS] spec ports. Smoke after fuses. |

Which owner decisions gate which phase:

| Phase | Gated by |
|---|---|
| P0a | none |
| P1 | J-2 (the limit it measures against) |
| P2 | J-6, J-7b, J-16, J-17 |
| P3 | J-1, J-3, J-4, J-5, J-9, J-11, J-20, J-25 |
| P4 | J-7, J-8, J-23 |

## 3. Spikes first (P1)

| # | Question | Pass condition | Retires |
|---|---|---|---|
| S1 | Memory per host variant over 5 open/Done cycles; Excalidraw CSS leaks (about 57 unscoped selectors [MEASURED]) | After Done: iframe/WCV ≤ +15 MB, in-page ≤ +40 MB; < 10 MB growth per cycle; screenshots unchanged | R1, R14 |
| S2 | `file://` iframe: same-origin? can it reach `parent.vault`? can it fetch `file://` fonts? | Documented answer. If it can reach the parent, accept that or move to `app://draft` | R2 |
| S3 | Editor containers transparent; restore override takes effect; `setActiveTool({type:'freedraw'})`; Excalidraw's screen convention `(Q+scroll)·zoom` | Pixel probe shows the board through the canvas | R3 |
| S4 | Registration accuracy (k ∈ {0.5, 1, 2}, several V, DPR 1/2, clamp feedback); iframe postMessage lag | ≤ 1 px drift; drafting pan p95 within budget | R4 |
| S5 | `fetch()` of fonts from inside `app.asar` | Fonts load. Otherwise use `asarUnpack: ["dist/excalidraw-assets/**"]`, then `app://` | R5 |
| S6 | Embedded-font SVG rendered as `<img>` | Glyphs render in Excalifont. Otherwise inline the SVG after DOMPurify with `skipInliningFonts:true` | R6 |
| S7 | Font subsetting at 500 elements: worker vs main thread | No long task > 50 ms on the board; print ≤ 60 KB | R7 |
| S8 | CSP pre-test (pdf.js, KaTeX, inline styles, remote images) | List of required directives for `feat/hardening` | R11 |
| S9 | Excalidraw/Workspace clipboard format | Arrives as `text/plain` JSON (or document the alternative) | R12 |
| S10 | Window-manager conflicts for the optional hold-Space peek | No WM grab on GNOME/KDE/Windows | R13 |

## 4. Testing plan

### 4.1 Unit (`node --test tests/*.test.mjs`)

| File | Cases |
|---|---|
| `model.test.mjs` | v1 fixtures unchanged apart from `v`. Missing `f`/`text`/`yarns`. Unknown type round-trips byte-identical. Bad hashes. A v3 board saved by v2 keeps `v:3`; v1 becomes `v:2` on write. Idempotence. Yarn to a missing id is dropped; yarn to a present but unrendered item is kept. A 1.2.0-resized drawing rescales `k`/`h`. A positive-z frame is re-banded with order kept. Frame tape is inert. A stale `draft` is cleared. |
| `grouping.test.mjs` | Today's behaviour preserved (tape both ways, sticky one way, 20% threshold, blockers). A frame carries members, taped outsiders and homed stickies. A member never drags its frame. No tape links to frames. Frames are never homes or blockers. Butter paper is a home. Butter tape links to a photo. Per-layer raise. Topmost frame wins. |
| `sheetmath.test.mjs` | Registration round trip for k ∈ {0.5, 1, 2} and several V, to 1e-9. Clamp feedback. `grow`/`rescale` keep every pin's and tape's world position. `grow` keeps element screen positions. |
| `sniff.test.mjs` | Excalidraw SVG/PNG fixtures are detected. Plain PNG/SVG are not. A truncated PNG is handled safely. |
| `scene.test.mjs` | A file with `viewBackgroundColor:'#ffffff'` gives a transparent editor appState, and serializing restores `#ffffff`. Files strip/inject round trip. |
| `vault.test.mjs` (extended) | `put`: naming, write-once, idempotent; a corrupt file is repaired by the same put. Whitelist, traversal refused, size cap, dir mismatch refused. `draft` overwrite/delete/list. `draftSync`. `recover` moves the file. `saveNow` resolves only after both writes. Hash-mismatch flag. Exclusive temp file, stale-temp sweep, read-only refusal, folder fsync (injected fs). Windows retry via an injected platform. Shrink guard. `valid()` unchanged (B12 regression). |
| `recovery.test.mjs` | Duplicating an item with a draft clears the flag. Deleting it moves the draft. An orphan draft is converted exactly once. |
| `keys.test.mjs` | Ctrl+Z with Caps Lock (`'Z'`), AZERTY (`key:'z', code:'KeyW'`), non-Latin (`key:'я', code:'KeyZ'`). |
| `scenekey.test.mjs`, `excalidraw-file.test.mjs` | Ports of [WS] `scene-key.test.ts` and the `excalidraw-file.ts` checks. |
| `escape.test.mjs` | A crafted `f.id`/`y.c`/`asset` renders inert. |
| `notices.test.mjs` (post-build) | Notices include `@excalidraw/excalidraw`, `react`, `@radix-ui/*`, `roughjs`, `highlight.js`, `pdfjs-dist`, `dompurify`, `idb-keyval`, `browser-fs-access`, `fractional-indexing`. `fonts.txt` lists every shipped family with its reserved font names (Lora, Lilita One, Source/Assistant). |

### 4.2 e2e
- `scripts/e2e.cjs` keeps the fast checks.
- New heavy checks go in **`scripts/e2e-v2.cjs`**, which runs as a separate CI job with a 30-minute timeout. The Windows e2e job's 10-minute cap is the reason.
- Memory assertions run on Linux only.

| Group | Checks |
|---|---|
| compat | `compat.load-1.2` (rects match the 1.2.0 baseline, yarn kept), `compat.unknown-type` (`__ready`, placeholder, yarn unchanged) |
| frames | `frames.create-join`, `frames.drag-carry`, `frames.backing-pans`, `frames.delete`, `frames.glide`, `frames.photograph` |
| drawings | `drawings.import` (`.excalidraw`; `.excalidraw.svg` and `.excalidraw.png` become a drawing with `src`, not a photo), `drawings.tearout`, `drawings.paste`, `lazy.no-editor-on-photo`, `lazy.no-editor-at-boot` |
| drafting | `drafting.isolation` (Delete, Ctrl+Z, Ctrl+D, paste, drop, Ctrl+O and Ctrl+, leave `S`/`hist` unchanged and open no panel), `drafting.autosave` (one change; 20 changes at 100 ms with the draft present before they stop), `drafting.done-undo`, `drafting.noop`, `drafting.crash` (SIGKILL after the draft write, then recovered), `drafting.done-kill` (kill between `commit` and draft deletion, content present on relaunch), `drafting.tray-switch` (draft lands in board A, nothing in B), `drafting.registration` (≤ 1 px) |
| butter | `butter.roll`, `butter.tape-carry`, `butter.cling`, `butter.peek` (Lift button; menu bar does not appear), `butter.alpha` |
| offline / size / perf | `offline.filter` (= 0), `offline.proxy` (refusing proxy from [WS `tests/e2e/helpers/proxy.ts`], Electron launched with `--proxy-server`; **negative control** build without `excalidrawOffline` must fail), `print.size`, `perf.memory`, `perf.drag`, `perf.drafting-pan`, `perf.zoom-prints`, `licenses.present`, `fonts.hand` (`document.fonts.check('16px Excalifont')`), `visual.unchanged` (also after a drafting cycle) |

### 4.3 Fixtures (`tests/fixtures/`)

| Fixture | Contents |
|---|---|
| `v1-board/` | A 1.2.0 board with every type, pins, tape and yarn |
| `v2-board/` | Drawings (each stock), frames, drafts, compat JPEG |
| `v2-heavy/` | 30 drawings + 5 frames + 100 pieces + 10 yarns |
| `excalidraw/` | `plain.excalidraw`, `frames.excalidraw` (3 frames), `embedded.excalidraw.svg`, `embedded.excalidraw.png`, `plain.png`, `plain.svg`, `truncated.png`, `clipboard.json`, `flow.mermaid.md` |
| `unknown-type/` | A board containing a `type:'future'` item |
| `newer/` | `S.v: 3` |

### 4.4 Package smoke (.deb, .rpm, NSIS)
Extend `scripts/smoke.sh` and `scripts/smoke-win.ps1`:
- Open `fixtures/v2-board`.
- Run one drafting cycle through the `CORK_TEST` hook. It must write to `drawings/`, fetch fonts from inside `app.asar`, and produce 0 blocked requests.
- `resources/licenses/*` is present.
- The string `esm.sh` appears nowhere in `dist`.
- Linux runs under `unshare -n`.
- Windows kills the whole process tree (W5).
- Uninstall keeps `drawings/`.

### 4.5 Forward-compat CI job
- `actions/checkout@v4` with `fetch-depth: 0`, so `gold-v2` exists. Today the checkout uses the default shallow depth [CODE `ci.yml`].
- Build 1.2.0 in a `git worktree` and open `fixtures/v2-board`.
- Assert: no exception, `__ready` set, yarn count unchanged, every v2 field byte-preserved after a no-op save.
- Scripted 1.2.0 edits: resize a drawing, tape a frame, click a frame, duplicate a drawing.
- Reopen in v2 and assert the normalize repairs (03 §8.3).
- Repeat everything with 1.3.0.

## 5. Packaging and CI impact

| Area | Today [CODE] | v2 change [DESIGN] |
|---|---|---|
| `package.json` deps | All devDependencies; Vite bundles everything | Add `react`, `react-dom` 19.x, `@excalidraw/excalidraw` pinned **exactly** `0.18.1`, `roughjs`; `perfect-freehand` only if the fallback ships. All stay devDependencies. |
| `build.files` | `dist/**`, `electron/**`, `package.json` | Unchanged. Add `build.extraResources: [{from:'licenses', to:'licenses'}]`, which lands in `resources/licenses/`. |
| `vite.config.mjs` | Sets only `base`, `build.target` and `server.port` | Plugins: `excalidrawOffline` (fails the build if it patched nothing), `subsetWorkerDeps` + `codeSplitting.groups`, `copyExcalidrawAssets` (fails if fonts are missing), licence collector (fails on a package with no licence file except allow-listed `@excalidraw/excalidraw`, `@radix-ui/*`; file regex `/^(licen[cs]e\|copying\|notice)/i`, which catches idb-keyval's `LICENCE`), entry-graph guard, `sourcemap:false`. Module-id regexes accept `[\\/]`. A second input `draft.html` only if the iframe host wins. |
| Asset copy timing | n/a | Runs as a `buildStart` plugin, not a `prebuild` hook, because `dist`, `dist:deb`, `dist:win`, `start` and `test` call `vite build` directly [CODE scripts]. |
| Package size | `.deb` about 102 MB, `linux-unpacked` about 271 MB [MEASURED] | +0.44 MB fonts without Xiaolai (+12.7 MB with it, J-11); about +7.5 MB JS (mostly lazy chunks); CI fails at > +10 MB unpacked |
| deb/rpm | Install, start, save 5 pieces (`smoke.sh`) | §4.4 additions; `unshare -n` offline run |
| NSIS | `smoke-win.ps1` | §4.4 additions; process-tree kill; asar font fetch |
| `ci.yml` | Unit + e2e on Ubuntu and Windows, 10-minute Windows timeout | Add an `e2e-v2` job (30 min), a forward-compat job (`fetch-depth:0`), a `size` job, and post-build `notices.test` |
| `release.yml` | Builds .deb/.rpm/NSIS, installs and tests on Ubuntu/Fedora/Windows, publishes | Unchanged flow; the smoke additions run inside it. 1.3.0 uses the full matrix. |
| File association | none | None for `.excalidraw` (the Workspace owns it) |

## 6. Risks and mitigations

| # | Risk | Mitigation | Retired by |
|---|---|---|---|
| R1 | Memory not returned after Done | Host chosen by numbers; WCV fallback | S1 |
| R2 | iframe origin (reaches `parent.vault`, or can't fetch fonts) | Accept, or `app://draft` | S2 |
| R3 | Containers paint a background; restore override missed | Scoped CSS; `scene.test`; pixel probe | S3 |
| R4 | Registration drift (clamps, DPR, iframe lag) | Pure formula + tests; clamp feedback; fallback pen | S4, `perf.drafting-pan` |
| R5 | Fonts fail inside asar | `asarUnpack`, then `app://` | S5 |
| R6 | Embedded-font SVG fails as `<img>` | Inline sanitised SVG | S6 |
| R7 | Subset jank or whole-font embedding (Q2/Q3) | Worker chunking; `print.size` | S7 |
| R8 | Dragging a big frame drops frames | `box-shadow`; model pin positions; transform carry | `perf.drag` |
| R9 | Silent CDN fetch (Q1: `ASSETS_FALLBACK_URL` esm.sh [LIB `chunk-K2UTITRG.js`]) | Plugin fails the build; allowlist; proxy with negative control | `offline.*` |
| R10 | Keys, paste, drop, wheel or accelerators cross over | iframe or `captured()`; `desk.onUi` guard | `drafting.isolation` |
| R11 | A future CSP breaks pdf.js/KaTeX | Deferred to `feat/hardening` | S8 |
| R12 | Clipboard format is not `text/plain` | Files and drag-drop still work | S9 |
| R13 | Peek key conflicts | Alt dropped ([CODE] `autoHideMenuBar` + app menu); Lift + torn end; Space optional | S10 |
| R14 | Excalidraw CSS leaks | Scope under `#drafting`; `visual.unchanged` | S1 |
| R15 | Excalidraw upgrade breaks the patches | Exact version pin; plugin fails loudly | — |
| R16 | 1.2.0 edits of v2 items | normalize repairs; CI edit cases; 1.3.0 first | forward-compat |
| R17 | Disk growth | Files split from scenes; dedupe; 5 MB toast; later `feat/compact` | — |
| R18 | Weak licence evidence (Excalifont, Xiaolai, Liberation 1.05) | Cite upstream; Xiaolai off; check before 2.0 | pre-release |
| R19 | Photograph at screen resolution, flicker | Flash; tiled capture later | P2 |
| R20 | Font picker can't be trimmed [LIB `UIOptions`] | Excalifont default; CSS hide only if J-3(b) | — |
| R21 | Switch, rename or quit mid-draft writes to the wrong board | Dir-tagged IPC; `prepareUnload`; re-issue `app.quit()` | `drafting.tray-switch` |
| R22 | Crash between commit and draft deletion | `saveNow` before deletion | `drafting.done-kill` |
| R23 | Licence collector fails falsely | Case-insensitive regex; Radix allow-list; run on 1.2.0 first | P0a |
| R24 | Assets not copied in `dist` builds | `buildStart` plugin fails the build | `fonts.hand`, smoke |
| R25 | Heavy e2e exceeds the Windows 10-minute timeout | Separate `e2e-v2` job | CI |

---

## 7. Verification report

### 7.1 How the plan was made
1. **Four readers** each wrote an evidence-tagged map; none changed any repo file:
   - **corkboard**: full architecture map of `6092bcb`, bugs B1–B12, invariants I1–I7. It ran the 13 unit tests, all passing [MEASURED].
   - **excalidraw**: licences, runtime needs and bundle sizes, measured with three Vite 8 test bundles run in Corkboard's Electron 45 under `file://` with network cancelled.
   - **workspace**: what transfers from Excalidraw Workspace. The local clone is 9 commits behind origin, so it read origin. It found 42/42 briefing facts verified by the briefing's own tool [MEASURED].
   - **intent**: product readings of "diagrams", "frames" and "butter paper", and owner decisions.
2. **Three competing designs**: *feel-first* (richest choreography, in-page editor), *lean-first* (iframe host, native pen for butter paper, 1.3.0 first, computed membership), *reuse-first* (one `drawing` type with `stock`, Excalidraw-aligned frames, frame → `.excalidraw` export).
3. **Three judges** scored each design 1–10 on feel, feasibility, resources, data safety, reuse and licence, cohesion, and correctness of claims, and spot-checked claims in code and library:

| Design | Judge 1 | Judge 2 | Judge 3 | Total |
|---|---|---|---|---|
| reuse-first | 57 | 57 | 57 | **171** |
| lean-first | 56 | 52 | 57 | 165 |
| feel-first | 54 | 54 | 53 | 161 |

   The final plan starts from reuse-first and grafts in: lean-first's 1.3.0-first release, iframe candidate, computed membership, allowlist, proxy negative control, entry-graph guard and fallback pen; feel-first's library-verified transparent canvas (`clearRect`), choreography, prewarm and draft recovery.
4. **Three adversarial reviewers** (facts, data safety, roadmap) raised 35 issues. All were checked against the files, and none was dismissed; duplicates were merged. The key fixes:

| Issue | Fix |
|---|---|
| Wrong `restore()` argument order | `restore(d, null, null, {repairBindings})`, then override |
| Done not crash-safe (`commit` debounced, `save` is `send`) | `vault:saveNow` invoke |
| Switch paths in main bypass the renderer | `prepareUnload` + dir-tagged IPC |
| Licence regex missed `LICENCE`; Radix ships no licence files | Fixed regex + allow-list |
| `handleFiles` checks images first | `sniff.mjs` runs first |
| `decodeSvgBase64Payload` not exported | `loadFromBlob` |
| Alt pops the menu bar | Lift button |
| `flush()` claimed synchronous | Corrected |
| Fontsource does ship OFL text, Lora has an RFN | Noted |
| `v` never written | `max(v0, SCHEMA)` rule |
| Loss bound with trailing-only debounce | Added `maxWait` |
| Images duplicated per revision | Split into `drawings/files/` |
| `prebuild` hook never runs | `buildStart` plugin |
| 1.2.0 edits | normalize repairs |
| `putAsset` not awaited | `putAssetAsync` |
| Draft id consistency | Recovery rules |
| Perf budget gaps | Rows added |
| Grow moved pins | Re-fraction |
| `e.code` breaks AZERTY | `toLowerCase` |
| P1 waiting behind P0 | P1 starts now |
| 1.3.0 too big | Split into P0a/P0b |
| CI capacity, shallow checkout, push-only-main | `e2e-v2` job, `fetch-depth:0`, PR-only merges |

   The full table is in the final technical plan §K (not in this folder); every fix above is folded into 03 and this file.
5. **This pass** spot-checked existing-code facts again (listed at the top of this file and of `03-feature-design.md`). It found no contradiction of the final plan. One clarification is noted as a PLAN CORRECTION in 03 §3.4; 03 §6.5 restates an earlier correction (`flush()` is not synchronous) that the final plan had already absorbed.

### 7.2 What remains UNVERIFIED (must be proven before relying on it)

| Claim | Status | Proven by |
|---|---|---|
| Memory comes back after Done (any host) | [UNVERIFIED] | S1 |
| `file://` iframe origin, `parent.vault` reach, font fetch | [UNVERIFIED] | S2 |
| Editor containers are transparent; `setActiveTool('freedraw')`; Excalidraw screen convention | [UNVERIFIED] (`clearRect` path is [LIB]) | S3 |
| Registration ≤ 1 px; iframe postMessage lag acceptable | [UNVERIFIED] | S4 |
| Font `fetch()` inside `app.asar` (works unpacked [MEASURED]) | [UNVERIFIED] | S5, smoke |
| Embedded-font SVG renders in `<img>` | [UNVERIFIED] | S6 |
| Subset worker works after chunking (crashed in a plain build [MEASURED]) | [UNVERIFIED] | S7 |
| Excalidraw clipboard arrives as `text/plain` | [EXTERNAL] | S9 |
| `backdrop-filter` blocked by the `.item` filter (backdrop root) | [EXTERNAL] | not needed (no blur used) |
| `webContents.capturePage(rect)` quality for Photograph | [UNVERIFIED] | P2 |
| "A print costs about a photo" during zoom | [UNVERIFIED] | `perf.zoom-prints` |
| 1.2.0 behaviour on v2 boards (reasoned from code) | [UNVERIFIED] | forward-compat job |
| Memory figures are working sets, not PSS; the ~370/250 MB baseline may be stale | [MEASURED, not comparable] | `scripts/mem.cjs` |
| Excalifont OFL-1.1 (no licence record in the file [MEASURED]); Liberation Sans 1.05 GPLv2 + font exception; Xiaolai OFL; Cascadia OFL | [EXTERNAL] | pre-2.0 licence check |
| Excalidraw upstream MIT text "Copyright (c) 2020 Excalidraw" (copied from [WS] `packaging/licenses/`) | [EXTERNAL] | pre-2.0 licence check |
| Electron 45 defaults: sandbox and contextIsolation on | [EXTERNAL] | `feat/hardening` |
| Bundle sizes are from a minimal Vite config | [MEASURED, config differs] | `scripts/size.mjs` in P3 |
| Owner choices J-1…J-25 (D1–D26 in `README.md` §7) | [OWNER-DECISION] | owner |

### 7.3 Known existing-code issues this roadmap fixes (from the corkboard reader, all [CODE])

| Bug | Fixed in |
|---|---|
| B1 innerHTML injection + open `reveal` | P0a |
| B2 `drawYarn` deletes yarn | P0a |
| B3 missing `f`/`text` crash | P0a |
| B4 multi-PDF picker leak | P0b |
| B5 key guard/Caps Lock/modal | P0b |
| B6 font timing | P0b |
| B7 paste/drop rules, binary as code | P0b |
| B8 uncommitted raise | J-10, optional |
| B9 `atomicWrite` durability/blocking | P0b |
| B10 dev-mode quirks | not addressed |
| B11 `addItem` ignores `props.f/x/y` | registry rewrite in P0b |
| B12 never tighten `valid` | regression test in P0a |
