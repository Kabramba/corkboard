# Corkboard v2 plan: Diagrams, Frames and Butter Paper

> **Update (round 2): "Frames" were replaced by *crkbrd-looks*, 16:10 presentation windows. Decisions D1–D8 are answered, and the implementation plan is in `05-decisions-and-implementation-plan.md`, which overrides this page where they differ.**

> **This folder is a plan. Nothing in it is built yet.** It describes what Corkboard 2.0 could become, how it would work, what it costs, and which choices are yours. The app you use today (1.2.0, tag `gold-v2`, commit `6092bcb`) is unchanged. The plan lives on branch `plan/v2-diagrams-frames-butter-paper`.

This page is the owner's overview. The four documents listed at the end hold the dense technical detail, the evidence and the test plan.

---

## 1. The idea in one paragraph

Corkboard stays a corkboard: papers tilt, lift and sway. Version 2 adds **paper you can draw on** using the Excalidraw tools you already like, and **frames** that divide the cork into named zones. Drawing happens on one sheet at a time, in a focused "drafting" mode. The rest of the time each drawing sits on the board as a still "print" that behaves like any other paper and costs about as much as a photo. Excalidraw's code loads only while you are drawing. [DESIGN]

A typical use: four site photos inside a frame called "Site", a sheet of butter paper taped over them, arrows and notes traced on top, and the whole frame saved as one picture.

---

## 2. What the three features look and feel like

### 2.1 Diagrams (drawing paper)

| | How it works [DESIGN] |
|---|---|
| What it is | A new stiff sheet of paper: white, graph or kraft. |
| On the board | Spawns with one pin at the top (your standing rule), tilts about ±1° like a PDF page, sways when dragged, takes pins, tape and yarn. Stickies cling to it. |
| Drawing on it | Double-click. The board glides to the sheet, the sheet straightens and lifts, everything else dims. Excalidraw's toolbar appears and you draw right on the sheet. |
| Finishing | Click **Done**, press Ctrl+Enter, or press Esc when nothing is selected. The print "develops" in place and the sheet settles back with the usual bounce. A whole drawing session is **one** undo step on the board. Clicking the dimmed board does nothing, so you cannot leave by accident. |
| Bringing drawings in | Drop or paste `.excalidraw` files, Excalidraw-made `.svg`/`.png` files, or copies from Excalidraw/Excalidraw Workspace. A file that contains Excalidraw frames opens a picker (like today's PDF page picker) so you can tear frames out as separate sheets. |
| Taking drawings out | Each sheet exports as `.excalidraw` (opens in Excalidraw Workspace), SVG or PNG. |
| Resizing | Scales like a photo; the drawing never reflows. |

### 2.2 Butter paper (tracing paper)

| | How it works [DESIGN] |
|---|---|
| What it is | The same drawing paper in a warm, see-through stock. |
| Making it | Arm the roll in the dock, then drag on the cork to pull out any length. A plain click gives a standard sheet. |
| How it is fixed | Lands square with two strips of beige drafting tape at the top corners. If the tape reaches the photo or diagram underneath, the sheet travels with it. Today's tape rule already does this ([CODE] `src/main.js` `tapeLinks`). |
| Tracing | Double-click to draw. The drawing stays lined up with whatever is underneath while you pan and zoom. |
| Peeking | A **Lift** button in the item bar, or press-and-hold the torn end, flips it up so you can see underneath. |
| Feel | Flutters more when dragged and settles more slowly (light paper). Overlapping sheets get milkier, like real trace. |
| Mount on white | One button turns a tracing into an opaque diagram sheet and back. Same paper, same drawing. |

### 2.3 Frames (named zones on the cork): REPLACED by crkbrd-looks, see 05 §1.1

| | How it works [DESIGN] |
|---|---|
| What it is | A slim picture frame, washi-tape border or hand-drawn outline lying on the cork, with a paper name tag. |
| Making it | A Frame button in the dock, or press **F** and drag a rectangle on the cork. |
| Belonging | A paper whose **centre** is inside the frame belongs to it. This is worked out from position every time, never stored, so it can never go out of date. |
| Moving | Drag the frame by its edge or name tag and everything inside comes along. Empty space inside the frame still pans the board, as bare cork does. |
| Layering | Frames always sit under papers. Papers may hang over the edge and are never cut off on the board. |
| Deleting | Delete removes only the frame; the papers stay. Shift+Delete removes the frame and its papers. |
| Getting around | A Frames list in the board-name popover, and `[` `]` to glide between frames. |
| Saving a picture | "Photograph" saves the zone as a PNG, at screen resolution in the first version. |

**Board frames and Excalidraw frames are related, not identical.** A board frame groups papers on the cork and never clips anything. Frames *inside* a drawing work exactly as in Excalidraw. When you import a drawing that has frames, you can tear each one out as its own sheet. [DESIGN]

### 2.4 How they fit together

| Shared idea | On the board | Inside a drawing |
|---|---|---|
| **Drawing paper** | Diagram sheet (opaque) and butter paper (see-through) are **one kind of paper** with a different stock | One Excalidraw drawing format for both |
| **Drafting mode** | The only place drawing happens: one sheet at a time | Excalidraw's own tools and shortcuts |
| **Crkbrd-look** | A 16:10 presentation window, visible only in Presentation mode (05 §1.1) | Excalidraw frames, tear-out on import |
| **Connectors** | Yarn stays the only link between board pieces | Arrows live on paper. A butter sheet laid across two photos lets you draw arrows between them. |
| **Hand font** | Excalifont, one of your five | Excalifont is the default for new text |

---

## 3. What stays the same

- Everything already on your boards opens unchanged. Old boards need no conversion. [DESIGN, checked against [CODE] `src/main.js` `save` (`JSON.stringify({ S, V })`)]
- Tilt, lift, sway, pins, tape, yarn, sticky cling (at least 20% overlap) and tape grouping all behave as today. [CODE] `src/main.js` `dragItem`, `stickyHome`, `tapeLinks`, `group`
- Stickies spawn without pins; other pieces spawn pinned. Butter paper (taped) is the one proposed exception, for you to confirm (D6). [CODE] `addItem`
- Five fonts on the board; no dark mode; light theme inside drafting too.
- Saving still writes `board.json` plus a `.bak` copy, atomically, with backups in `backups/`. [CODE] `electron/vault.js`
- Excalidraw never runs on a board that has no drawing open. A photo you paste never loads it. [DESIGN, enforced by a test]
- No drawing ever happens on bare cork.

---

## 4. Costs in simple terms

| Cost | Estimate | Evidence |
|---|---|---|
| Memory with no drawing open | About the same as today (budget: at most +5 MB) | [DESIGN] budget; today ≈370 MB fresh, ≈250 MB with "Use less memory" [MEASURED, earlier] |
| Memory while drawing | Up to about +150 MB, which should go away after Done | [DESIGN] budget (D2). Whether it really comes back is **not yet measured** [UNVERIFIED]; the first experiment (P1) measures it. |
| 30 drawings on a board | Budget +40 MB, about what 30 photos cost | [DESIGN] |
| Opening a drawing | First time ≤1.8 s, after that ≤0.6 s, hidden behind the glide animation | [MEASURED] editor mounted in 1,653 ms cold in a test bundle; budgets [DESIGN] |
| Install size | About +7.5 MB of program code, +0.44 MB of drawing fonts. The Chinese/Japanese/Korean drawing font would add 12.7 MB and is left out by default (D13). | [MEASURED] in a Vite 8 test build and `du` of `@excalidraw/excalidraw@0.18.1` `dist/prod/fonts` |
| Disk per drawing | Each save keeps a small new copy of the drawing; pictures inside it are stored once | [DESIGN] (D15) |
| Idle CPU | Unchanged (under 2% in tests; ≈0.03% today) | [MEASURED, earlier]; test kept |
| Engineering | Largest piece is drawing paper; frames are smallest and need no new libraries | [DESIGN] see `04-roadmap-testing-and-verification.md` |

---

## 5. "Is Excalidraw open source, and can we use its code?"

**Yes.** Short version:

- `@excalidraw/excalidraw` 0.18.1 is published under the **MIT licence**. [LIB] `@excalidraw/excalidraw@0.18.1` `package.json` `"license": "MIT"`. So are its drawing engines `roughjs` 4.6.4 and `perfect-freehand` 1.2.0. [LIB] their `package.json` and `LICENSE`
- MIT lets us **use, copy, change and ship** the code, including parts of it, in a free or paid app. The one condition: the copyright line and licence text must ship with every copy of the app. [LIB] MIT wording in `roughjs/LICENSE`
- The npm package itself contains **no LICENSE file** [MEASURED], so we supply the text ("Copyright (c) 2020 Excalidraw") ourselves, copied from the upstream project. [EXTERNAL] upstream repository; a copy exists in your Excalidraw Workspace at `packaging/licenses/excalidraw.LICENSE.txt` [WS]
- **Fonts have separate licences.** Most are the SIL Open Font License (OFL), which also requires its text to travel with the font, but not all: Comic Shanns is MIT [MEASURED], Liberation Sans 1.05 is GPLv2 with a font exception [EXTERNAL], and Excalifont's own file carries only "Copyright (c) 2024 by Excalidraw. All rights reserved." with no licence record [MEASURED]; Excalidraw's website says it is OFL-1.1 [EXTERNAL].
- **A gap exists today, independent of v2.** Corkboard ships none of the licence texts for its five fonts or its libraries (marked, KaTeX, highlight.js, PDF.js, DOMPurify, idb-keyval). [MEASURED] packaged `app.asar` and `.deb` contents; [CODE] `package.json` `build.files` is `dist/**`, `electron/**`, `package.json`. `README.md` says "All fonts are under the SIL Open Font License", which nothing in the repo backs up. The safety release 1.3.0 fixes this with a `licenses/` folder and an "About & licences" entry. [DESIGN]
- **Names and logos are not covered by MIT.** We will not call the feature "Excalidraw" or use its logo; we say "opens `.excalidraw` files". We will not register Corkboard as the handler for `.excalidraw` files (your Workspace owns that). [DESIGN]
- Your own Excalidraw Workspace is also MIT, so its code can be reused freely too. [WS] `LICENSE`

Detail: `02-excalidraw-and-licensing.md`.

---

## 6. Architecture picture

```mermaid
flowchart TB
  subgraph Main["Main process (electron/main.js, electron/vault.js)"]
    V["Board folder<br/>board.json + .bak + backups/<br/>assets/ (photos)<br/>NEW drawings/ (write-once files)"]
    G["NEW: switch/close handshake<br/>(saves an open drawing first)"]
    N["NEW: network filter<br/>(offline by fact)"]
  end
  subgraph Board["Board page (src/main.js), always loaded"]
    I["Papers, stickies, photos, PDFs, code<br/>NEW: drawing sheets shown as still prints"]
    F["NEW: frames layer (under papers)"]
    Y["Yarn layer (above everything)"]
  end
  subgraph Draft["NEW: drafting host, loaded only while drawing"]
    E["React + Excalidraw 0.18.1<br/>one sheet at a time"]
  end
  Board <-- "IPC: load/save, files" --> Main
  I -- "double-click a sheet" --> Draft
  Draft -- "Done: drawing file + print" --> Main
  Draft -- "print appears on the sheet" --> I
```

Plain-text version:

```
Board page (always)            Drafting host (only while drawing)
  frames layer   (bottom)        Excalidraw editor, registered over the sheet
  papers layer   (prints)  ───►  ──── Done ────► drawing file + print (write-once)
  yarn layer     (top)                                  │
          ▲                                             ▼
          └──────────── main process: board folder, backups, offline filter
```

Whether the drafting host is an iframe, part of the board page, or a separate view is decided by measurement in the first experiment (P1). [DESIGN] Detail: `03-feature-design.md`.

---

## 7. Your decisions (answered: see 05 §1.2)

Tagged [OWNER-DECISION]. The **bold** option is the recommendation. Part 1 needs an answer from you; Part 2 has a default you can simply accept. The `J-` numbers match the final technical plan used to write these docs.

### Part 1: please answer

| # | Question | Options (recommendation in bold) |
|---|---|---|
| **D1** (J-1) | Drawing on the board. Your original brief said "no drawing". | **(a) Allow drawing only on diagram and butter paper, only while that sheet is open.** (b) Imports only, no drawing inside Corkboard. (c) Drawing anywhere on the cork. |
| **D2** (J-2) | Memory while drawing | **(a) Accept a temporary rise (target up to +150 MB) that goes away after Done, measured before release.** (b) If it does not go away, drawings open in a separate window (frees memory fully, feels less "on the board"). |
| **D3** (J-3) | Fonts inside drawings. Prints show whatever fonts a drawing uses. | **(a) New text uses the hand font; imported drawings keep their own fonts, so some prints show fonts beyond your five.** (b) Also hide Excalidraw's other fonts from its picker (fragile tweak; Excalidraw has no setting for it [LIB] `types.d.ts` `UIOptions`; imported drawings still keep theirs). |
| **D4** (J-5) | Drawing past the sheet's edge | **(a) The sheet is a window: it keeps its size, anything outside is hidden on the print, and an "Enlarge" tag appears; one click grows the sheet without moving its pins.** (b) The sheet grows automatically on Done. |
| **D5** (J-6) | Frame default look (all styles ship) | Border: **Wood** / Black / Washi tape / Sketch (hand-drawn) / None. Inside: **bare cork** / linen / kraft / graph / white. |
| **D6** (J-7) | How butter paper is fixed when it appears | **(a) Two strips of drafting tape (an exception to "everything spawns pinned").** (b) One pin. (c) Nothing, like stickies. |
| **D7** (J-7b) | How frames are fixed when they appear | **(a) Two small pins on the top edge (keeps your rule, gives yarn anchors).** (b) Lie loose. |
| **D8** (J-23) | Can butter paper be tilted? | **(a) No: it always lies square, like taped-down trace (simpler, more reliable tracing).** (b) Yes (costly; the cork cannot turn with it while you trace). |

### Part 2: defaults are fine unless you object

| # | Question | Default (recommended) | Alternative |
|---|---|---|---|
| **D9** (J-4) | Pictures inside drawings | **Off for new drawings; pictures in imported files kept** | On |
| **D10** (J-8) | Peek under butter paper | **Item-bar Lift + press-and-hold the torn end.** Alt is not used: it pops up the menu bar ([CODE] `electron/main.js` `autoHideMenuBar: true` plus an app menu) | Also hold Space over a sheet |
| **D11** (J-9) | Mermaid text → diagram | **On** (loads only when used; about 3 MB on disk) | Off |
| **D12** (J-10) | Bring-to-front | **Keep today's click-to-front until you have tried "front when you pick it up"** | Switch after trying |
| **D13** (J-11) | Chinese/Japanese/Korean drawing font (+12.7 MB) | **Leave out** | Include |
| **D14** (J-12) | Internet images inside notes | **Allowed (images only)** | Block all network |
| **D15** (J-13) | Old drawing versions on disk | **Keep everything for now** (pictures stored once, so it grows slowly) | Cleanup later |
| **D16** (J-14) | Shape library | **Corkboard's own, with a one-time read-only copy from Excalidraw Workspace** | Separate, no import |
| **D17** (J-15) | Picture-frame "mount" around one photo | **Later (final polish phase)** | Skip |
| **D18** (J-16) | Deleting a frame | **Keeps papers; Shift+Delete removes all** | Removes all |
| **D19** (J-17) | Frame photograph quality | **Screen resolution first** | Wait for high resolution |
| **D20** (J-18) | Editing a board drawing in Excalidraw Workspace | **Export and drop back in for now** | Live round-trip in v2 |
| **D21** (J-19) | Release shape | **Small invisible 1.3.0 safety release first, then all three features together as 2.0** | Ship each feature when ready |
| **D22** (J-20) | Picture for people still on 1.2.0 | **On: each drawing also saves a small JPEG so 1.2.0 shows a picture** (about 30–80 KB per edit) | Off once every machine has 1.3.0 |
| **D23** (J-21) | Branches | **Features merge into `dev` behind a hidden switch after 1.3.0 is tagged; no extra release branch; every merge through a pull request** | A separate `release/v2` branch |
| **D24** (J-22) | Importing a drawing that has frames | **Picker tears frames out as sheets; optional "put them in a board frame named after the file"** | Always one sheet |
| **D25** (J-24) | Boards made by a newer Corkboard | **Open and edit with a warning; never touch unknown pieces; never lower the version number** | Open read-only |
| **D26** (J-25) | Background stored in drawing files | **Keep the drawing's own background in the file (looks normal in Workspace); transparent only while drafting** | Store transparent |

**No decision needed (must-dos):** add licence files and an About screen; no Excalidraw name or logo on the feature; light theme only; old boards open unchanged; no `.excalidraw` file association.

---

## 8. Order of work (overview)

| Step | What | Visible to you? |
|---|---|---|
| P1 | Throwaway experiment: prove memory, tracing alignment, offline fonts, editor isolation. Go/no-go. | No (results written up) |
| P0a → **1.3.0** | Safety release: newer boards open safely in older apps, two data-safety fixes, licence files | Only an About entry |
| P0b | Groundwork inside the app, not released alone | No |
| P2 | Crkbrd-looks (presentations) | Yes, behind a hidden switch |
| P3 | Drawing paper (diagrams) | Yes, behind a hidden switch |
| P4 | Butter paper | Yes, behind a hidden switch |
| P5 | Polish, remove the switch → **2.0** | Yes |

If P1 shows Excalidraw cannot stay lined up for tracing, the paper underneath is shown inside the drafting view as a locked background, and drawing still uses only Excalidraw's tools (D1; 05 §1.3). [DESIGN] Detail: `04-roadmap-testing-and-verification.md`.

---

## 9. The other documents

| File | Contents |
|---|---|
| [`01-architecture-today.md`](01-architecture-today.md) | How Corkboard 1.2.0 is built: processes, DOM layers, data model, drag physics, sticking/tape/carry, saving, assets, tests, and the bugs found (B1–B12). |
| [`02-excalidraw-and-licensing.md`](02-excalidraw-and-licensing.md) | What Excalidraw 0.18.1 offers, what it needs to run offline under `file://`, measured sizes, frames API, the `.excalidraw` format, and every licence obligation (code and fonts). |
| [`03-feature-design.md`](03-feature-design.md) | Full specs for diagrams, frames and butter paper; new modules; data model and compatibility rules; drafting host and registration maths; interaction with existing behaviour. |
| [`04-roadmap-testing-and-verification.md`](04-roadmap-testing-and-verification.md) | Phases and branches, performance budgets, data-safety rules, unit/e2e/package tests, risks, and the verification log of review issues. |

---

## 10. Evidence labels used in these documents

| Label | Meaning |
|---|---|
| [CODE] | Checked in the Corkboard source at `6092bcb`, cited as file path + symbol (no line numbers). |
| [LIB] | Checked in a library's own files in `node_modules`, at the stated package and version (mostly `@excalidraw/excalidraw@0.18.1` in `/home/kabramba/Applications/excalidraw-workspace/node_modules`). |
| [WS] | Checked in the Excalidraw Workspace code at `origin/claude/cool-bell-dtvg4j` (`569fb6b`). The local working tree is 9 commits behind, so origin is the reference. |
| [MEASURED] | Actually run or measured while preparing this plan (test bundles, file hashes, sizes, font tables). |
| [EXTERNAL] | A third-party claim not verified here. |
| [DESIGN] | A proposal, not yet built. |
| [OWNER-DECISION] | A choice for you (section 7). |
| [UNVERIFIED] | Expected but not yet confirmed; scheduled for the P1 experiment or a test. |

Spot-checked for this page [CODE]: `src/main.js` `STICKS_TO = ['pdf','code','scrap']`, `FONTS` (five entries), `flush()` = blur + `save()`, undo key `e.key === 'z'`, `setTool`; `electron/main.js` `autoHideMenuBar: true` and `Boards…` on `CmdOrCtrl+O`; `README.md` "All fonts are under the SIL Open Font License"; `src/fonts/` contains only `Excalifont.woff2`.
