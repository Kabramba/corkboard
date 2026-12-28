# Diagrams, butter paper and looks: design

Date: 28 Dec 2026. Status: **approved by the owner on 28 Dec 2026**, shape library after 2.0.

> **Changed after the owner's first try (28 Dec 2026): diagrams.** Drawing in place on the sheet felt "static and limiting". Section 9 replaces everything below about how a *diagram* is opened, drawn on and closed, and brings the shape library (icon packs) into 2.0. Butter paper stays as designed.

This design sits on top of `docs/plan/`. Where they disagree, the order is: this file, then `05`, then `01`–`04`. Section 8 lists every change. Owner decisions D1–D26 and L1–L4 stand.

Mockups (made in the real app from a throwaway test, not finished work): [board](2026-12-28-drawing-and-looks/mockup-1-board.jpg) · [drawing](2026-12-28-drawing-and-looks/mockup-2-drawing.jpg) · [looks](2026-12-28-drawing-and-looks/mockup-3-looks.jpg)

## 1. Why

Corkboard is where the owner thinks with paper. Today they leave it to sketch, to trace over a picture, and to present. This brings all three onto the board. An earlier build was lost with a laptop wipe; this restores the features on a base that later features can share.

**Goals**
- Sketch diagrams and trace over anything on the board, with Excalidraw's real tools.
- Present straight from the board.
- The board feels as light as 1.2.0 when none of this is in use.
- Later features plug in without rewriting the board.

**Not in this version:** the reusable shape library (D16, moved to after 2.0, see section 8), drawing on bare cork, exporting looks, board frames, live editing with other people, cleaning up old drawing versions.

**Must never happen:** a lost drawing or a lost string of yarn; two toolbars on screen; Excalidraw's own menus showing; a stutter because a drawing exists somewhere on the board.

**Fixed limits:** works offline; boards from older versions open unchanged; Linux and Windows; owner's screen is 2880×1800, 120 Hz, 1.75 scale; Excalidraw `0.18.1` (MIT), unmodified.

## 2. What the owner sees

**Board.** The bottom bar gains **Diagram** and **Butter paper** after Code reel. **Present** sits beside the board's name. Nothing else is added to the resting screen.

**Diagram.** Click it: a white sheet lands pinned in the middle of the view and opens, ready to draw. Double-click any sheet to reopen it. Stocks: white, graph, kraft.

**Butter paper.** Click it, then drag to roll out a sheet (a click gives a standard one). Two strips of drafting tape hold it. It never tilts, and has Lift to peek beneath (D10).
- **It belongs to the paper it covers most**, the way a sticky does: move that photo and the tracing goes with it. Dragging the butter paper itself moves only the butter paper, and it belongs to whatever it is dropped on. Over bare cork it belongs to nothing. The tape is for looks here; today's tape rule would miss a sheet larger than its photo.
- **A paper under butter paper cannot be rotated**, because the tracing would no longer match. Trying shows a short message: move the tracing off first. Tracing over a photo that is already tilted is fine.

**While a sheet is open.** The board dims slightly around it and stays where it is. The bottom bar becomes: Select, Box, Diamond, Circle, Arrow, Line, Pencil, Text, Eraser | Colour | Done. Colour opens one small panel above the bar: stroke colour, fill, thickness. Excalidraw's number and letter shortcuts work. Scrolling and zooming feel the same as on the board. Present is hidden.
- **At the edge:** a stroke must start on the sheet, but may run past it. The part outside shows faintly while drawing, is hidden after Done, and brings up an Enlarge tag (D4). Shapes that stick out can still be picked up by their visible part. Dragging the cork outside pans; clicking it does nothing.
- **Esc** first drops the current tool or selection; pressed again with nothing active, it means Done.
- **Done** swaps the bar back. The whole session is one undo step on the board.

**Looks.** Present opens set-up: the bottom bar goes away, 16:10 outlines with number tags appear, and a small list sits top right (name, reorder, delete, Add look, Play). Add look frames what is on screen now. Click Present again or press Esc to leave set-up. **Play** (or F5) goes fullscreen with no controls visible and glides from look to look. Keys: → Space PageDown or click for next; ← PageUp for back; Home, End, 1–9; Esc returns to where the owner was. On a screen that is not 16:10, cork shows at the sides under a soft vignette.

## 3. Approaches considered

| | What it means | Verdict |
|---|---|---|
| **A. On the board** | Excalidraw loads on demand into the board page | **Chosen.** Fewest parts, one keyboard focus, one mode in charge |
| B. Sealed frame | Same, inside an iframe removed on Done | Tied with A on every test. Kept as the fallback |
| C. Separate window | Little change to the board | Cannot trace over the board, cannot use the bottom bar |
| D. Own editor from smaller libraries | No React | Not real Excalidraw (breaks D1); risks dropping parts of files |

The owner handed over this choice ("conjure up a decent architecture") and may still overrule it. Two council rounds (five advisors each) informed it. In round 1 all five preferred B. In round 2 two still did, provisionally, fearing key leaks or lost input; two chose A, and one leaned to A. Testing both with real mouse and keyboard input showed no difference, so the simpler one won.

## 4. How it is built

Six parts. Existing board code moves only where one of these needs it.

1. **Mode.** One value: `board`, `drawing`, `presenting-setup` or `showing`. It alone decides who gets keys, paste, drop, wheel and pointer. Every global listener in `src/main.js` asks it first.
2. **Camera.** One function sets the view. It moves the board and, if a sheet is open, Excalidraw in the same call. Corkboard always leads: wheel events over an open sheet are caught before Excalidraw sees them. Hand zoom stays within 0.15–4; a show may go beyond, so every look fills the screen.
3. **Paper types.** A small table holding `drawing` and a fallback for unknown types. The fallback shows a plain "made by a newer Corkboard" paper and leaves its data alone. Existing types move into the table only when a feature touches them.
4. **Studio.** The only code that touches Excalidraw or React: `open(scene, view)`, `setTool`, `setStyle`, `setView`, `flush()`, `close()`, plus events `changed` and `toolChanged`. It loads on first use. It never reads or writes files. The B fallback would replace only this part.
5. **Drawing store.** Section 5.
6. **Bar.** The bottom bar draws whichever list of buttons the mode gives it. Its buttons never take keyboard focus.

**Adding a feature later** means adding one or more of: a paper type, a mode, a list of bar buttons. Rules for all of them: load on first use, cost nothing while unused, keep data that is not understood, and open no second toolbar.

## 5. Keeping drawings safe

- A finished drawing is a standard Excalidraw file in the board's `drawings/` folder, named by its content and never overwritten. The paper stores that name, the sheet's rectangle in drawing coordinates, and `format: 1`. It also stores the short fallback message in `text`, `f`, and the small JPEG for 1.2.0 (D22), all as in 03 §8.1; 1.2.0 fails on papers without `text` and `f`.
- Pictures inside drawings are stored once and shared between versions. Exporting puts them back in, so the exported file is complete.
- While a sheet is open, a draft is written 1 s after the last change, and at least every 4 s.
- **Done, in this order:** draft, then drawing file, then still and the 1.2.0 JPEG, then `board.json`, then delete the draft. If the still fails, the old one stays and is rebuilt later. If anything else fails, the sheet stays open and says so.
- **At start,** a leftover draft is recovered onto its paper and marked "unsaved work recovered". A missing or damaged file shows the last still and an explanation, never an empty sheet.
- **Before a board switch or quit,** including from the tray, an open sheet gets a full Done, with 3 s to finish. If only the still is late, the switch goes ahead and the still is made next time. If Done as a whole does not finish, the draft is kept and folded in quietly next time; the "recovered" mark is only for real crashes.
- **If nothing can be saved** (disk full, folder gone), Corkboard asks: "Couldn't save your last changes", with Stay and Quit anyway (or Switch anyway, or Close anyway). *Changed while building: a switch asks too, instead of only being cancelled.*
- Undo and board backups keep working, because old drawing files are never deleted in this version (D15).

**The still** is a picture, not live shapes. It must look as sharp as nearby text whenever the view is at rest, including a look that frames a quarter of a sheet.

## 6. Smoothness

Measured in the throwaway test: installed 1.2.0, hidden window, capped at 60 frames per second. Frame budget there is 16.7 ms.

| | Result |
|---|---|
| Alignment while tracing, 15 positions, zoom 0.31–3.1 | at most 0.59 px off, both placements |
| Drawing trails the board while moving | one frame by default; **none** once the update is forced in the same frame |
| Zooming an open sheet with 300 / 1,000 shapes | 50 / 117 ms a frame; **16.7 ms** when the picture is stretched, then redrawn on stopping (18–75 ms) |
| Gliding over 60 papers | slowest 5% took 33–50 ms today; **17 ms** when the board is its own layer during movement |
| Opening a sheet | 126–160 ms the first time, from unpackaged files |
| Memory after eight open-and-close rounds | +11 MB on the board, +1 MB in the frame; both inside the noise |

**Targets on the owner's screen, visible window, packaged app**
- Glides and shows on a board with 60 papers and 20 drawings: at most 5% of frames missed at 120 Hz.
- First opening of a sheet within 500 ms; tracing within 1 px.
- Memory within 30 MB of the starting point after 20 open-and-close rounds.
- With no drawing or looks on the board, startup and movement no slower than 1.2.0.

**Lessons to carry over:** load the hand font before Excalidraw measures text, or words are cut off. Promote the board to its own layer only while it moves. Prefer stretching to Excalidraw's internal zoom flag, which is not a public option.

## 7. Order of work

1. **1.3.0 safety release.** Unknown papers survive; yarn is deleted only when the owner deletes it; a board with looks but no papers opens; edits are saved before a switch. Nothing visible changes.
2. **Base.** Mode, camera, bar, type table. The board must look and feel identical.
3. **Looks.** First visible feature. It needs no Excalidraw and proves the mode and camera that drawing relies on.
4. **Diagrams.** Studio, store, tools bar, import. Starts with a check in a visible, packaged window: draw, scroll, zoom, Esc, undo, Delete, paste, click the bar. If styles or keys clash with the board, switch the Studio to approach B.
5. **Butter paper.**
6. **Polish, then trim Excalidraw** (D2), measured before and after.

Then 2.0, with all three features together (D21). Until then they sit in `dev` behind the hidden switch (D23).

**Tests that must pass before 2.0:** kill the app at 50 random moments while drawing and during Done, and every paper still has a readable drawing with at most 4 s lost; switch boards mid-drawing; open a 2.0 board in 1.2.0 and 1.3.0 and back; Delete, undo and paste in an open sheet never reach the board; everything works with the network off.

## 8. What this changes in the December plan

| Before | Now | Why |
|---|---|---|
| Excalidraw in an iframe by default (03 §6.1) | On the board; iframe is the fallback | Tied when tested; simpler |
| Excalidraw's own toolbar | Corkboard's bottom bar becomes the tools | Owner, 28 Dec |
| Present button in the bottom bar (05 §3.3) | Beside the board's name | Keeps the bar for things put on the board |
| Drawings shown as live vector pictures | Shown as a still picture that must be sharp at rest | 20 vector drawings took 50 ms a frame; pictures 17–33 ms |
| Every paper type moved into a registry first | Only new types and the fallback | Less change before the first feature |
| Looks limited by hand zoom | Shows ignore the hand zoom limits | Otherwise small and very large looks cannot fill the screen |
| Butter paper follows what its tape touches (03 §5) | Follows the paper it covers most | A sheet larger than its photo would be left behind |
| Shape library in 2.0 (D16) | After 2.0 | It needs its own panel. Owner agreed, 28 Dec |

Unchanged and in 2.0: pasting Mermaid text makes a diagram (D11); it needs no button.

## 9. Left to the builder

File and function names, icon drawing, animation timing, how the still stays sharp, the exact colour set (start from Excalidraw's), and how tests are organised.

**Not yet tested:** a visible window, 120 Hz, the packaged app, crash recovery, and low-memory mode, which turns graphics acceleration off and may lose the smoothness gains.

## 9. Diagrams, second design: the room (28 Dec 2026)

**The question.** One kind of sheet has to serve a tiny static sketch and a live 500-figure diagram, and stay smooth.

**Measured first** (plain Excalidraw, hidden window at 1.75x, median and slowest 5% of frames): 500 figures move in 2.9 / 5.9 ms with everything in view and 0.9 / 1.6 ms zoomed in; 2,000 figures in 20 / 29 ms and 3.1 / 5.7 ms. The engine was never the limit; the frame around it was.

**Council** (five advisors, one round): room 3, room with a chosen part 1, stretchy sheet with the room built first 1. Rejected: a porthole (two things compete for every scroll), zooming the board into a sheet (labels under 9 px at the largest zoom), every sheet live (cost grows with each).

**The design**
- A diagram opens to the full window: Excalidraw's own interface on endless paper. It owns the view, the menus and the keys. `src/room.js` is a second editor beside `src/studio.js`, not a mode of it; they share how scenes are read, kept and pictured.
- The sheet grows into the window and shrinks back as one finished layer, so opening and closing cost the same for 3 figures and 500. A new sheet opens at its own scale.
- Closed, it is a picture. `rect` still means "the part of the drawing the sheet shows". The first time it is cut to what was drawn; later it grows as needed, never beyond 900 board units unless the owner made it bigger, and is cut again only when most of it stands empty (`fitSheet`).
- `crop: true` on a sheet: the owner chose which part it shows. **Show all** on the sheet's bar undoes it.
- Drafts hold the shape the sheet *will* have, so a crash cannot crop what was drawn outside the old one.
- Esc first ends what is going on, then lets go of the selection, then asks once more. Excalidraw users press Esc a lot; one press too many must not throw them out.
- Where each diagram was last looked at, and the pens last used, are remembered until the app closes.
- Icon packs belong to the app, not to a board (`icons.json` beside the settings). Four packs are built in (`src/icons.mjs`, our own drawings); `.excalidrawlib` files can be added.

**Kept open:** drawing small things on the board itself. The saved format does not stand in the way.

**Material.** Everything that floats over the cork is one warm smoked glass (`--glass`, `--rim` in `style.css`), in the room the same idea in light. Paper has a faint tooth (`art/paper.py` draws the pictures once). Butter paper is smooth, a pale honey-coloured oiled film with only its edges a little dried out and nibbled (`flaky` in `sheet.mjs`), that softens what lies under it a little, and is perfectly clear while it is open for tracing.
