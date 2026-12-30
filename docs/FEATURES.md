# Features, and how each one is made

What every feature is for, how it works, and the functions to look for. How the parts fit together is in [ARCHITECTURE.md](ARCHITECTURE.md), how things should look in [DESIGN.md](DESIGN.md).

What belongs where, in the owner's words: files and links are inside **chiplets**; the scraps and important notes out of them are in **papers**, **code reels** and **sticky notes**; **threads and tape** tie them together.

## Sticky notes · `src/families/sticky.js`

- **Sticky** is the big one: square, in the six colours (`src/hues.mjs`). Without a pin it *clings* to the paper beneath it and travels along (`stickyHome` and `group` in `main.js`). Making it bigger makes its writing bigger (`grows`).
- **Mini** is the one that changes its shape. Until its corner is dragged it is square. `it.h` is there only once it has a shape of its own. Low enough for one line, it is a **strip** (`strip()`), with its words in the middle, and grows longer with what is written on it. Shift while dragging keeps the shape and makes the words bigger with it. *Strip* / *Square* in the bar does it in one click.
  - It is never wider or higher than `MOST`, 80 % of a new sticky. When words need more room, `wrote` makes it higher, then wider, and at last `squeeze` makes the letters smaller. If even the smallest do not fit, `it.full` lets the end fade out; nothing that was written is lost.
  - Minis on older boards get their livelier shade when the board is opened (`mend`). Square ones that were bigger than the limit stay as they are until they are resized.

Everything written on notes, scraps and title cards is Markdown: `writing(it)` in `src/markdown.js` (marked, KaTeX, cleaned by DOMPurify).

## Title cards · `src/families/card.js`, `src/cards.js`, `src/boardcard.js`

- **Title card**: Markdown in serif, with a coloured top edge in eight colours.
- **Event card**: everything a calendar knows, showing only what was filled in. `fold` makes it small. `writeEvent` is its form.
- **Date card**: a page of a calendar with a countdown. `writeDate`.
- **Board card**: exactly one per board, made by `ensure()` in `boardcard.js`. Its text is the board's name and renames the folder. A right-click on it is the only place for the board's settings: a picture behind the name, and the background (`src/backs.js`).

Events and dates share `DayCard`. None of them can be made narrower than its longest word (`least`). Days are asked for with the month sheet (`src/month.js`), where one can also be typed: `9 jan`, `friday` (`parseDay` in `src/days.mjs`).

## Paper · `src/families/paper.js`

- **Paper**: a torn scrap with Markdown.
- **Photo** and **PDF page**: a picture on its paper. PDF pages are chosen in `pdfPicker` (`main.js`), from the chiplet of a PDF or with the bar's **PDF pages**.
- **Code reel**: the page of a code editor, on paper, in **Gray** or **Khaki**.
  - *Colours*: `highlight(text, lang)` in `src/code.js` (highlight.js, remembered for the last 60 texts). `flowing` gives words that steer (`return`, `if`, `import`) another colour than words that build (`class`, `def`). `rows` cuts the coloured HTML into lines, so that numbers and lines always belong together, also when a long line wraps.
  - *Writing*: `page()` lays a see-through text area exactly over the coloured lines. Only its cursor and selection are seen; the lines beneath are coloured again at every letter. If you touch its CSS, **both layers must keep the same font, line height, padding and wrapping**, or the cursor drifts away from the letters.
  - *Keys*: `typed()` in `src/code.mjs` is a pure function: indents after an opening, closing brackets, Tab and Shift+Tab on whole lines, Ctrl+/ for comments. What it returns is put in through the browser, so its undo works.
  - *Language*: found out by itself unless it was chosen by right-click (`it.lang`).
  - *From a file*: a section of it, taken out of its chiplet (see below). `it.line` is the number its first line has in the file, and the reel counts from there.

## Chiplets · `src/families/chiplet.js`

A chiplet is four things: **an icon, a short name, a note of at most 40 letters (`NOTE_MAX`), and what a double-click does.** All chiplets share one paper and the six colours in their palest shade.

- **Plain chiplet**: nothing behind it, or a **web page** (`it.link`, `http` and `https` only, opened in the browser). Right-click, *A double-click opens*, turns it into a chiplet of a file, a folder or a project: only `type` and `to` change, everything else stays (`Plain.leads`). *Web link* in the bar's menu makes one that asks for the address first; until it has one, `it.link` is an empty text, and the form asks for it again.
- **Icon**: offered in the bar and by right-click, never while it is being made. `pickIcon` (`src/icon-picker.js`) offers our own symbols (`SYMBOLS` in `src/symbols.mjs`), emoji, or an SVG file. An SVG is cleaned by `readSvg` and only ever shown through `<img>`, where nothing inside it can run. `icon(it)` shows the chosen icon, or a globe for a link, or `ownIcon()`: the kind of file, or the folder.
- **Files, folders, projects** · `src/chips.js`: **● every file that is dropped, pasted or added with *From file* becomes one**, whatever is in it (`landFiles` in `main.js`; several at once stand in columns of eight). What has no place on this computer, like a screenshot, has nothing to lead to and lands as what it is; so do the bar's **Photo** and **PDF pages**, because that is what was asked for. What a file is, is worked out from its name by `kindOf(name)` in `src/kinds.mjs`; see *File types* below. **● Its icon is only ever on a chiplet of a file**, and every one of them can be shown in its folder by right-click. Everything about paths happens in `electron/links.js`: opening, *Open with*, finding a file that was moved, keeping a copy in the board. A file that is gone is crossed out.
- **Taking something out of a file** · `takeOut` in `src/chips.js`: a right-click on a file chiplet offers one thing, and which one is decided by `inside(name)` in `src/unpack.mjs`:

  | In the file | The menu says | What lands |
  |---|---|---|
  | pages (PDF; Word later) | *Tear out pages…* | the pages picked in `pdfPicker` |
  | code | *Add a section to a code reel…* | a code reel |
  | text, Markdown | *Add a section to a paper…* | a paper |
  | a picture, a drawing, events | *Put … on the board* | a photo, a diagram, event cards (`unpack` in `main.js`) |

  The section is chosen in `pickSection` (`src/section.js`): the file on the right, to drag over, and its functions, classes or headings on the left, found by `partsOf` (`src/parts.mjs`, pure; rules for each language in `RULES`). It finds them by how they are written and is not a compiler: when it finds none, there are still the lines. What was taken lies beside the chiplet where there is room (`beside`), hangs on a thread from it, knows the file (`it.from`), and is one step of undo together with its thread. It is a copy: a change in the file does not reach it.
- **To-do** · `Todo` in `src/cards.js`: a box, three states, a day, notes. The tick and the state keep their own colours on every paper, so they always say the same.
- **Timeline** · `src/timeline.js`: borrows the paper and the colours only. See below.

### File types · `src/filetypes.mjs`

A table of about 360 endings and some whole names (`Makefile`, `.gitignore`), written out in [FILETYPES.md](FILETYPES.md). Each has one of **ten types** (`TYPES`: source, text, image, page, creative, block, data, diagram, binary, unknown), an icon, a tag of at most four letters, and for code its language. The type decides what a right-click offers and what the icon lies on; `lang` alone decides whether a file can become a code reel.

- **Only `src/kinds.mjs` reads the table.** `kindOf(name)` never looks into a file. `electron/links.js` asks it too, before it opens anything: what belongs to the family `program` is never started. `STARTS` lists what counts as a program without having a line of its own.
- **Icons** · `src/chip-icons.mjs` puts three things together: what the type lies on (`BACKS` in `src/emblems/backs.mjs`), the figure (`src/emblems/`, one file for each theme), and the tag.
- **To add an ending:** one line in the table, an icon that exists or a new one, then `node scripts/filetypes.mjs` for the document. `art/icon-sheet.mjs` makes a picture of all icons.

## Timelines · `src/timeline.js`, `src/line.mjs`

Made of real cards. Tie an event, a date or a to-do to the timeline (`tied` → `join`) and its point appears on its day, with a pin of its own. Drag the point and the card's day changes (`along`). `layout` is pure: days to places along the line, names into rows above and below, days that are far apart pushed together. `pointsOf` reads who is on it from the threads. A right-click on the line makes a new card for that day (`fresh`).

## Google Calendar

- **Out** · `src/gcal.mjs`: `googleUrl` opens Google's own page filled in; `icsFile` makes a file for any calendar. Corkboard never writes to a calendar.
- **In** · `src/google.js`: the owner pastes the calendar's secret address once, into the app and nowhere else. `electron/calendars.js` fetches it and keeps it locked away; `src/ics.mjs` reads it in a worker, which `src/reading.js` stops when it gets stuck.
- **Following** · `src/follow.mjs`: once a card is in the calendar, the calendar decides on name, day, time, place and people. The board decides on colour, notes and place. `changes` finds what differs, `patch` writes it, and it goes on the board with `amend`, so it is never a step of undo. An event that is gone is marked, never removed.

## Diagrams and butter paper · `src/drawing.js`, `src/room.js`, `src/studio.js`

Both open Excalidraw's own editor over the full window. How a sheet is opened, kept and closed is in [ARCHITECTURE.md](ARCHITECTURE.md#6-drawings).

| | Diagram | Butter paper |
|---|---|---|
| Room | endless, the sheet adapts when it is closed (`fitSheet`) | only its sheet; **Enlarge** adds more when a drawing reaches past the edge (`checkEdge`, `enlarge`) |
| Behind it | nothing: its own paper | the board, sharp and readable, moving along (`toBoard`, `toStudio`) |
| Colours | all of them | black, red and blue (`src/inks.mjs`, `Pens` in `room.js`) |
| Pictures | yes | no: they belong on the board, with the butter paper over them (`nopics`) |
| Paper | white, graph, kraft | see-through |
| On the board | hangs a little crooked, can be turned | lies straight, travels with what it covers (`belongs`), *Lift* shows what is underneath |

- **Making one**: a diagram opens at once; butter paper is rolled out over what is to be traced (`roll`).
- **A press beside the butter sheet** with a pen in hand moves everything along instead of drawing where there is no paper (`beside`, `on.slide`). What sticks out of the sheet is faint until it is enlarged (`edge`).
- **Icon packs** · `src/icons.mjs`: 69 of our own, `.excalidrawlib` packs, and shapes the owner keeps.
- **In and out**: `importFile`, `exportAs`, `fromMermaid` in `studio.js`. `src/sniff.mjs` recognises Excalidraw files, pictures with a drawing inside, and Mermaid.
- **Older tracings** in other colours stay as they are. Only what is new is in the three pens.

## Threads, pins and tape · `src/main.js`, `src/geo.mjs`

A thread runs from pin to pin (`startYarn`, `tie`, `yarnGeo`); drag it down to slacken it. Tape that reaches from one paper onto another makes them move as one (`tapeLinks`, `group`). `carryStart` and `carryMove` move everything that travels along, with the swing. Pins and tape are recoloured with a click, and taken out by right-click.

## Looks · `src/looks-ui.js`, `src/looks.mjs`

Presenting: 16 : 10 windows on the board, played one after another. `glide` and `blend` are the movement between two of them. A show never writes anything.

## Boards, saving, the window · `src/desk.js`, `electron/`

Switching boards and settings are in `desk.js`. A board is a plain folder; saving, snapshots and self-repair are in `electron/vault.js`. On Wayland the app switches on Chromium's `WaylandUnscaledTouchpadScrolling` itself (`electron/main.js`), because without it a touchpad scrolls about twelve times too far.
