# 05 · Decisions round 2 and the implementation plan

> This document is the latest word. Where it disagrees with documents 01 to 04, follow this one. Nothing is built yet.

The previous round ended with 26 open decisions. This round:
- answered **6** of them (D1, D2, D3, D4, D6, D8);
- made **4** obsolete (D5, D7, D18, D19), because "frames" were redefined;
- simplified **1** (D24);
- added and answered **4** new questions about crkbrd-looks.

The remaining **16** keep their defaults (Part 2 of README §7) unless you object.

---

## 1. What changed

### 1.1 "Frames" are now **crkbrd-looks** [OWNER]

The board frames of rounds 1–3 (named zones under the papers that carry their contents) are **dropped**. In their place:

| Aspect | Crkbrd-look [OWNER + DESIGN] |
|---|---|
| What it is | A **camera window** on the cork, locked to **16:10**. It is the slide of a presentation. It is not a paper and does not group, carry or clip anything. |
| When you see it | **Only in Presentation mode**, both while you build a presentation and while you show it. In normal use it is invisible and cannot be clicked. |
| Making one | The dock's **Present** button opens Presentation mode. The board dims slightly, numbered 16:10 outlines appear, and a side list shows the looks in order. **+ Add look** places one that matches your current view. You can drag, resize from the corners (the ratio stays 16:10), rename, reorder in the list, and delete. |
| Showing | **▶ Play** (or F5) goes fullscreen with all toolbars hidden, and the view lands exactly on look 1. Next look: → / Space / PageDown / click, which also covers presenter clickers. Previous look: ← / PageUp. Home and End go to the first and last look, and 1–9 jump to that look. **Esc** returns to where you were before you pressed Play. |
| Transition | A **smooth glide**: zoom out a little, pan across the cork, zoom in. It uses the same feel as the wheel-zoom glide. If the OS asks for reduced motion, it cuts instead. |
| During the show | **Locked.** Nothing on the board can be moved or edited. Sway still breathes, so the board feels alive. |
| Export | **Never.** Presenting happens in the app only. |
| Relation to papers | None. If you move papers, the looks stay where they are on the cork. |
| Excalidraw frames | Not affected. Frames *inside* a drawing are Excalidraw's own and work as they do in Excalidraw. On import, the picker still tears them out as sheets (D24, minus the old "put them in a board frame" option). |

### 1.2 All decisions so far

| # | Decision | Answer |
|---|---|---|
| D1 | Drawing | Only on diagram and butter paper, only while that sheet is open, and **only with Excalidraw's own toolkit**. Never drawing on bare cork, and never a free ink layer in the style of OneNote. |
| D2 | Memory while drawing | Build it first, measure it, then **trim the Excalidraw runtime** (§4, P6). |
| D3 | Fonts in drawings | Keep Excalidraw's fonts. New text uses the hand font, and imported drawings keep their own fonts. |
| D4 | Drawing past the edge | The sheet keeps its size, and an **Enlarge** tag grows it in one click without moving its pins. |
| D5, D7, D18, D19 | Frame look, frame pins, deleting a frame, frame photograph | **Obsolete** (frames are gone). |
| D6 | Butter paper fixing | Two strips of drafting tape. The "everything spawns pinned" rule is retired for butter paper. |
| D8 | Butter paper tilt | Never tilted. |
| L1 | How looks are made | Presentation mode, with outlines and a side list |
| L2 | Transition | Smooth glide |
| L3 | During the show | Locked, fullscreen |
| L4 | Export | Never |
| D9–D17, D20–D23, D25, D26 | (see README §7 Part 2) | Defaults accepted |
| D24 | Importing a drawing that has frames | The picker tears frames out as sheets. There is no board-frame option any more. |

### 1.3 Consequences of D1 for the earlier plan

- The **native-pen fallback for butter paper is removed** (03 §5 "Fallback", using perfect-freehand). It was a pen outside Excalidraw's toolkit.
- If spike S4 shows that Excalidraw's canvas cannot stay lined up with the board while you trace, the fallback is a *still* underlay instead. The photo or diagram under the sheet is copied into the drafting view as a locked background image, and the drawing itself is still done with Excalidraw's tools.
- The butter-paper default tool changes from Excalidraw's freedraw (03 §5 "Ink") to **whatever tool you used last** on butter paper. Excalidraw's own pencil stays available as one of its tools.

---

## 2. What the groundwork loses and keeps

Frames drove a large share of the groundwork in 03 §2. Without them:

| Item | Change |
|---|---|
| G1 registry | Kept. The `layer:'frame'` and `spawn:'pin2'` values are dropped. |
| G2 `itemH` | Kept (drawings store `h`). |
| G3 `model.mjs` | Kept for `normalize`, `tapeLinks`, `stickyHome` and `group`, because butter paper still travels with what it is taped to. **`frameAt` and `membersOf` are dropped.** |
| G4 layer containers | Reduced to `#world > (#items, svg#yarn, #looks)`. `#looks` is an overlay above everything, `display:none` outside Presentation mode. |
| G5–G10 | Kept unchanged. G5 `captured()` also returns true during a show. |

Net effect: P0b gets smaller, and the old P2 (frames, the riskiest grouping work) becomes the **lowest-risk visible feature**. It needs no Excalidraw at all.

---

## 3. Crkbrd-looks: technical spec

### 3.1 Data (`board.json`)

```js
S.looks = [ { id, x, y, w, name } ]   // board coordinates; h is derived as w * 10 / 16; array order = show order
```

- `normalize` sets missing `looks` to `[]`, drops entries whose numbers are not finite, and clamps `w` to `[80, 40000]`.
- Older apps: 1.2.0 already keeps unknown top-level keys, because it loads `S = b.S` whole and saves `JSON.stringify({S, V})` [CODE `src/main.js` load and save]. 1.3.0's new `normalize` must keep that behaviour (D25 "never touch unknown pieces"), which is tested by `compat.keepsUnknown`.
- No assets and no change to the files.

### 3.2 Pure maths (`src/looks.mjs`, unit-tested)

| Function | Does |
|---|---|
| `lookRect(l)` | `{x, y, w, h: w*0.625}` |
| `fitView(rect, screenW, screenH)` | The view `{s, x, y}` that places the 16:10 rect centred and as large as possible. On a 16:9 screen, cork shows at the sides under a soft vignette mask. |
| `fromView(V, screenW, screenH)` | The look that matches the current view, used by + Add look. |
| `resizeLocked(l, corner, dx, dy)` | A corner drag that keeps 16:10, with the opposite corner fixed. |
| `glidePath(a, b, t)` | A smooth zoom-and-pan path from view a to view b (van Wijk–Nuij "optimal" zoom path). Its duration grows with the distance travelled, clamped to 0.6–1.6 s. |

### 3.3 UI

| Piece | Built from |
|---|---|
| Present button | New dock button. Disabled while drafting. |
| Presentation mode | The `body.presenting` class. Items get `pointer-events:none`, and the board dims (`#items { filter: brightness(.92) }`, toggled only on mode change, never per frame). Pan and zoom still work so you can find places on the board. |
| Outlines | A `<div class="look">` per look in `#looks`, with a 2 px ink border, a number tag in the hand font, and 4 corner handles. A drag uses the existing pointer-capture pattern from `dragItem`, without the sway physics. |
| Side list | The `#modal` side-panel style: number, name (editable inline), drag handle and delete. Reordering only rewrites `S.looks` order. |
| Play | `api.fullscreen(true)` (new IPC calling `win.setFullScreen`). Toolbars are hidden with `body.showing`, the current view is remembered, and the view goes to `fitView(look[0])`. On Esc: leave fullscreen, then glide back to the remembered view. |
| Undo | Every look edit is one undo step (existing undo stack). Playing a show is not an undo step. |
| Save | Through the normal `saveSoon`. A show never writes. |

### 3.4 Rendering risk (to measure in P2)

A glide re-renders the whole board at many zoom levels. Two known risks:
- Text and prints going **blurry** after zooming in, if a layer stays promoted with `will-change: transform`. Mitigation: promote only during a glide and drop the hint on arrival, so the browser re-rasterises sharp.
- **Dropped frames** on boards with many PDFs or photos. Mitigation: reuse the time-based easing from the wheel glide, which skips rather than slows. Budget: a median frame under 16 ms on the owner's machine with a 60-piece board (`perf.lookGlide`).

---

## 4. Implementation plan (phases)

Branches follow 04 §1, with `feat/frames` renamed to `feat/crkbrd-looks`. Every phase merges into `dev` through a pull request. Features stay behind the hidden `settings.v2` switch until P7.

| Phase | Branch | Builds | Done when |
|---|---|---|---|
| **P1 · Spike** | `spike/drafting-host` (throwaway) | Excalidraw 0.18.1 loaded only on demand, fully offline. The three host variants (iframe, in-page, separate view) compared. Tracing alignment (S4) checked. Memory measured before, during and after Done. | A written go/no-go with numbers. The host is chosen, and the D2 memory is measured. |
| **P0a · 1.3.0** | `feat/v2-compat` | Schema version `S.v` and `normalize`, which keeps unknown keys. Two data-safety fixes (yarn deleting itself, missing defaults). Escaping. Licence files plus an About entry. | All existing tests pass, along with the new `model`, `escape` and `compat` tests. Released on Ubuntu, Fedora and Windows, then tagged v1.3.0. |
| **P0b · Groundwork** | `feat/v2-groundwork` | Type registry (same behaviour), `itemH`, `model.mjs`, layer containers, `captured()`, key and picker fixes, vault drafts and recovery. | The `visual.unchanged` check shows the board looks identical. You do a quick feel check. |
| **P2 · Crkbrd-looks** | `feat/crkbrd-looks` | Everything in §3. | `looks.*` unit and e2e tests pass, and `perf.lookGlide` is within budget. You try a real presentation. |
| **P3 · Diagrams** | `feat/drawing-paper` | The drawing-paper type (white, graph, kraft), drafting mode, the still print, Enlarge, autosave and crash recovery, `.excalidraw` import and tear-out, a fully offline bundle, and fonts. | `drawings.*`, `drafting.*`, `offline.*` and `perf.*` pass, and so does a package smoke test on all three OSes. You draw real diagrams in it. |
| **P4 · Butter paper** | `feat/butter-paper` | The see-through stock, the roll tool, drafting tape, Lift/peek, tracing alignment, never tilted, and Mount on white. | `butter.*` and `drafting.registration` (≤ 1 px) pass. You trace over a photo. |
| **P5 · Polish** | `feat/v2-polish` | Picture "mount" (D17), the docs, and removing the switch. | The full release matrix passes, then you sign off. |
| **P6 · Trim Excalidraw** (D2) | `feat/v2-trim` | Measure first, then cut what is not used. Candidates: extra languages, the AI "text to diagram" dialog, collaboration and live-share UI, the online library browser, embeds, and Mermaid if unused. Each cut is a Vite alias to an empty stub, so Excalidraw's own code is never edited. | Each cut shows a measured saving and passes the `drafting.*` tests. |
| **P7 · 2.0** | `dev` → `main` | — | Tag v2.0.0 and release on all three OSes. |

P6 can run before P7 or after 2.0. That is your call when the numbers are in.

Order logic:
- P1 and P0a run at the same time.
- P2 needs only P0b, so crkbrd-looks are the first new thing you can try.
- P3 needs P1's verdict, and P4 needs P3.

---

## 5. Testing plan (additions to 04 §4)

| Name | Kind | Checks |
|---|---|---|
| `looks.test.mjs` | unit | 16:10 is held by `lookRect` and `resizeLocked`. `fitView` and `fromView` round-trip within 0.5 px. The glide starts and ends exactly on the two views, and its zoom has no wobble. `normalize` repairs bad looks. |
| `compat.keepsUnknown` | unit + e2e | A board with `looks` and unknown keys keeps them after a 1.3.0 load, edit and save. |
| `looks.hidden` | e2e | Outside Presentation mode, `#looks` is `display:none` and clicks on the cork hit papers as before. |
| `looks.edit` | e2e | Add, drag, resize from a corner (ratio held), rename, reorder and delete, then reload: everything is persisted. Undo works. |
| `looks.play` | e2e | Play enters fullscreen and the view equals `fitView(look[0])` within 1 px. → goes to look 2, Esc leaves fullscreen and restores the old view, and `board.json` is byte-identical before and after the show. |
| `looks.locked` | e2e | During a show, drag, Delete, paste and drop change nothing. |
| `perf.lookGlide` | perf | The median and 95th-percentile frame time while gliding across a 60-piece fixture board. |
| Earlier tests | — | `frames.*` is removed. All diagram and butter tests in 04 §4 stay, except that the "fallback pen" path is removed. |

Testing on real machines:
- Every release continues through the existing Ubuntu, Fedora and Windows install tests.
- Owner trials happen at the end of P2, P3 and P4.
- A real Windows desktop and fullscreen across several monitors remain [UNVERIFIED] until you try them.

---

## 6. Still assumed (say if any is wrong)

1. Excalidraw's own pencil (freedraw) tool stays available inside diagrams and butter paper, because it is part of Excalidraw's toolkit. What is ruled out is an always-on ink layer.
2. A board has **one** presentation, the ordered list of its looks.
3. Looks are never rotated.
4. Presentation mode is reached only through the dock button, with no keyboard shortcut except F5 for Play.
