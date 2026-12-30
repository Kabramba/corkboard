# Architecture

How Corkboard is put together: the parts, the five families, what is stored, and what happens between a click and a file on disk. Start with [AGENTS.md](../AGENTS.md) if you have not read it.

## 1. The parts

```
 electron/            the desktop side: files, windows, programs, the network        (Node)
   preload.js         the small fixed bridge: window.vault and window.desk
 ─────────────────────────────────────────────────────────────────────────────
 src/main.js          the board: state, undo, drawing, dragging, pins, threads       (page)
   src/families/      what the things on the board are
   src/<feature>.js   features: chips, cards, timeline, boardcard, drawing, looks, google
   src/*.mjs          rules without a page: days, geometry, layouts, kinds of files
 ─────────────────────────────────────────────────────────────────────────────
 src/room.js          Excalidraw and React, loaded when a sheet is first opened
 src/studio.js
```

Three rules keep it apart:

- **`.mjs` files have no page and no Electron in them** and are unit-tested in `tests/`. If a rule can be written without the DOM, it goes there.
- **Features reach the board only through the `board` object** (section 4). They do not import `main.js`, and `main.js` knows nothing about what a to-do or a butter paper is.
- **The page never names a path.** Files come in through a real drop, paste or dialog, and the desktop side decides what may be opened.

## 2. The five families

Everything on the board belongs to one of five families. A family is a class; a kind of thing is a class that extends it; there is **one object per kind**, kept in `TYPES` in `src/main.js`. The things themselves are plain data.

```
Item                                       src/families/item.js
├─ Sticky            sticky                src/families/sticky.js
│  └─ Mini           mini
├─ Card                                    src/families/card.js
│  ├─ TitleCard      card
│  ├─ DayCard                              src/cards.js
│  │  ├─ EventCard   event
│  │  └─ DateCard    date
│  └─ BoardCard      board                 src/boardcard.js
├─ Sheet (paper)                           src/families/paper.js
│  ├─ Paper          scrap                 Markdown
│  ├─ CodeReel       code
│  ├─ Photo          photo
│  └─ PdfPage        pdf
├─ Chiplet                                 src/families/chiplet.js
│  ├─ Plain          chiplet               src/chips.js
│  ├─ Linked         file, folder          src/chips.js
│  ├─ Todo           task                  src/cards.js
│  └─ Timeline       timeline              src/timeline.js
└─ Diagram           drawing               src/drawing.js
   └─ ButterPaper    drawing, stock: 'butter'
```

The lower-case word is the `type` in a board's file. Those words are older than the families and never change.

`kind(it)` gives the object for an item, or `undefined` when the item is *strange*: damaged, or made by a newer Corkboard. **Always go through `kind(it)`**, never `TYPES[it.type]`. Where one stored type stands for two kinds, the class says which one it is in `as(it)`: `drawing` is a `Diagram` or a `ButterPaper`.

### What a kind can say about itself

Fields, with their value in `Item`:

| Field | Meaning |
|---|---|
| `family` | goes on the element as the class `of-<family>` |
| `format = 1` | highest `it.format` this app understands; anything above is left alone |
| `def = {}` | what a new one starts with |
| `tilt = 6` | how crooked a new one lands, in degrees |
| `pinned = true` | a new one comes with a pin |
| `strews = false` | a copy lands at an angle of its own |
| `writes = false` | a double-click writes on it, in place |
| `grows = false` | its writing gets bigger when it is made bigger |
| `clings` / `sticksTo` | without a pin it sticks to what is beneath it / others stick to it |
| `fixed = false` | it cannot be removed or copied |

Methods. Each is handed the item; all have a default, so a kind only writes what is different:

| Method | When it is called |
|---|---|
| `mend(it)` | a board was read from disk: put right whatever is wrong |
| `body(it)`, `cls(it)`, `clip(it)` | drawing it: its HTML, extra class names, the shape of its edges |
| `drawn(el, it)` | after it was put on the page |
| `bar(it)`, `act(it, button)` | its own buttons over it, and what they do (`true`: it was one of mine) |
| `menu(it)` | right-click; entries are `{ label, act, on?, sub? }`, `null` is a line |
| `least(it)`, `resize(e, it, el)` | how narrow it may be; its own way of resizing (`true`: done) |
| `press(e, it, el, target)`, `tap(it, node)` | a press it uses itself; a click that was not a drag |
| `wrote(it, text)` | what is written on it changed: at every letter (`text` is what it says so far), at the end, and with a new font or size |
| `left(it)`, `copied(it)`, `tied(it, y, end)` | no longer chosen; a fresh copy; a thread was tied to it |
| `belongs(it)` | it travels with the paper it covers most |

Only where a kind has them: `open(it, e)` (a double-click does this instead of writing), `height(it)` (stored, not measured), `page(it, el)` returning `{ ta, fit, key }` (a page of its own to write on, as code reels have).

### Adding a kind

1. Extend the family it belongs to, in the feature's own file. Write `def`, `body`, and only the methods that differ.
2. Put one object of it into `board.types` in the feature's `init…(board)`.
3. Its look is `.<type>` in CSS; what the whole family shares is `.of-<family>`.
4. Offer it behind a right-click on the plain one: `board.addMenu(...)` in `initFeatures()`.
5. Check whatever it reads from the file in `mend`. Unit-test the rules, and add a line to `scripts/check-cards.mjs`.
6. Older versions show it as an unknown paper and keep it. If its stored shape changes later, raise `format`.

A sixth **family** is a decision of the owner, not of the code.

## 3. What is stored

A board is a folder:

```
board.json            { S, V }     and board.json.bak, backups/
assets/<id>.jpg       photos and PDF pages
drawings/             <hash>.excalidraw, <hash>.webp, <hash>.svg, files/, draft-<id>.json
```

`V = { x, y, s }` is where the owner was looking: board point `p` is on screen at `p * s + (x, y)`. `S` holds everything else:

```js
S = { items: [Item], yarns: [Yarn], looks: [Look] }
```

### Item

Every item has:

```js
{ id, type, x, y, w, rot, z, seed, text, f: [Fastener], format? }
```

`x, y` is its upper left corner before turning, in board pixels; `w` its width; the height is measured on the page unless the kind has `height()`. `seed` makes its torn edge always the same. `text` is the main text of every kind: the note, the code, the name.

| Type | What it has besides |
|---|---|
| `sticky`, `card`, `scrap` | `font`, `fs`, and `c` for the first two |
| `mini` | the same, `h` once it was given a shape of its own, and `full` when there is more on it than fits |
| `code` | `fs`, `lang` (empty: found out by itself), `theme: 'gray' \| 'khaki'`, `from`, `line` (the number of its first line in that file) |
| `photo`, `pdf` | `asset`, `ar` (height / width), `from`, `page` (of a PDF) |
| `chiplet` | `font: 'plain' \| 'mono'`, `note` (≤ 40), `c`, `icon`, `link` (an empty text: a web link that has no address yet) |
| `file`, `folder` | as `chiplet`, with `to` (the path), `copy`, `project` |
| `task` | `state: 'todo' \| 'doing' \| 'done'`, `day`, `note`, `c`, `gcal` |
| `event` | `day`, `end`, `from`, `to`, `place`, `people`, `link`, `remind`, `repeat`, `note`, `c`, `small` (folded up), `big` (its size before that), `gcal` |
| `date` | `day`, `count` (shows the days that are left), `note`, `c` |
| `timeline` | `show: 'all' \| 'today'`: from the first point, or from today. Never who is on it |
| `drawing` | `stock`, `src`, `still`, `rect: [x, y, w, h]`, `ar`, `over`, `crop`, `stale` |
| `board` | `named` (the folder it was named for), `pic`, `back` |

- A **fastener** is `{ id, k: 'pin' | 'tape', x, y, c }`, with `x, y` as parts of the paper (0 to 1), and `r`, `l` for tape.
- A **yarn** (thread) is `{ id, a: [itemId, pinId], b: [itemId, pinId], c, sl }`; `sl` is how slack it hangs.
- An **icon** is one text: `symbol:<name>`, `emoji:<…>` or `data:image/svg+xml;base64,…`. `iconOf` in `src/symbols.mjs` is the only judge of whether it is one.
- **Days** are `'YYYY-MM-DD'` everywhere, without time zones (`src/days.mjs`).

### Who is on a timeline

A yarn from a card's pin to `[timelineId, cardId]` puts that card on the timeline. The point and its pin are worked out from that yarn by `membersOf` (`src/model.mjs`) and `layout` (`src/line.mjs`). There is no list anywhere, so a point without its card cannot exist, and cutting the thread takes the card off.

### Older and newer boards

`normalize(S)` fills in only what drawing the board needs, and leaves unknown keys and unknown items exactly as they were. Then `mend` runs for every item, each in its own `try`. An item that cannot be drawn is shown as a plain damaged sheet (`drawDamaged`), and is saved unchanged.

## 4. The board object

`board` in `src/main.js` is all a feature gets, handed over in `initFeatures()`. The families have the same object as `B`, set once by `connect(board)`.

| For | Use |
|---|---|
| Reading | `S()`, `V()`, `byId(id)`, `kind(it)`, `strange(it)`, `els` (id → element), `itemH(it)`, `mode()` |
| Changing | `addItem(type, props, pos)`, `takeOff(id)`, `refresh(it)`, `commit()`, `batch(fn)` (one step of undo), `quietly(fn)` (you commit later), `amend(fits, patch)` (no step of undo), `rebase()` |
| Threads | `tie(a, b, end?, colour?)`, `moveYarn(from, to)`, `pinPos([item, pin])`, `drawYarn()` |
| Writing in place | `edit(it)`, `fill(it, node, html, read)` (several fields), `fillLine(...)` (one) |
| Menus and the bar | `addButtons`, `addMenu`, `onMenu(fn)`, `openMenu`, `buildBar`, `toast` |
| The view | `setView(v, { free })`, `size()`, `toWorld(x, y)`, `pan(e)`, `onView(fn)` |
| Being told | `onCommit`, `onSelect`, `onReset` (everything was drawn again), `onLeave` (the board is about to close), `onKey`, `onGrab`, `onRest`, `onMode` |
| Saving | `saveNow()`, `arriving(promise)` (leaving waits for it), `dir()`, `url()`, `vault` |

`mode` (`src/mode.js`) says who is in charge of keys, wheel, paste and pointer: `board`, `drawing`, `presenting-setup` or `showing`.

## 5. From a click to the disk

1. A handler changes the item, then calls `refresh(it)`: `drawItem` builds its HTML from `kind(it)`, and the threads and the bar follow.
2. `commit()` lets features react (`onCommit`), drops threads that lead nowhere (`withoutDead`), and pushes `JSON.stringify(S)` on the undo list (40 steps). The board is saved 300 ms later.
3. `vault:save` writes `board.json` and its copy through a temporary file and a rename (`electron/vault.js`), with snapshots in `backups/`.
4. Before a board is left, `leaveBoard` ends any writing, waits for whatever is `arriving`, asks every `onLeave`, and only then lets go. Nothing can be changed meanwhile (`freeze`).

`undo()` and `redo()` replace `S` as a whole and draw everything again. That is why nobody may hold on to an item.

## 6. Drawings

On the board a drawing is a picture (`still`), so a board full of diagrams costs nothing. Opening one:

```
Diagram.open ─► open(it) ─┬─ diagram ─► enter()   the sheet grows to the full window (flight)
                          └─ butter  ─► trace()   the board glides until the sheet fills the window
                                │
                                └─► furnish()  reads the scene, loads room.js, puts it over the window
done() ─► finish()   the scene is stored under its hash, the picture is made, the sheet gets both
```

- `ses` in `src/drawing.js` is the one open sheet. `ses.endless` tells the two kinds apart: a diagram hides the board and has no end; butter paper has the board showing through and only as much room as its sheet.
- **Butter paper and the board move as one.** Excalidraw owns the view and says so through `on.view`; `toBoard` turns that into a place for the board. When the board moves, `toStudio` goes the other way. The two are exact opposites, and tested as such.
- **In `src/room.js`, `film` is butter paper.** It takes away the paper, the pictures and the colours: `takePens` puts three pens (`src/inks.mjs`) in the place of Excalidraw's colour pickers, and `inked` turns whatever is pasted, dropped or taken from the icons into those pens.
- **Safety:** a draft is written one second after a change (`autosave`), and put back after a crash (`recover`). When Excalidraw itself crashes, `fell` puts the sheet away as it was. Finished drawings are never overwritten: their name is the hash of what is in them.

## 7. The desktop side

| File | Is the only one that |
|---|---|
| `electron/main.js` | opens windows, answers the page, knows the list of boards and the settings |
| `electron/vault.js` | writes a board |
| `electron/drawings.js` | writes drawings and drafts |
| `electron/links.js` | opens files, folders and programs, and reads a file something is taken out of (`read`). Links that were not made on this computer are asked about first |
| `electron/calendars.js` | knows a calendar's private address. It is locked with the computer's own key and never handed back |
| `electron/preload.js` | is seen by both sides |

What the page may do is listed in `preload.js`, and nothing else exists for it. New windows and leaving the page are blocked; web addresses open in the browser.

## 8. Tests

| | |
|---|---|
| `tests/*.test.mjs` | the `.mjs` rules and the desktop files, in a second |
| `scripts/e2e.cjs` | the whole app: saving, switching boards, resources |
| `scripts/check-v2.mjs` | diagrams and butter paper |
| `scripts/check-cards.mjs` | chiplets, cards, timelines, calendars |
| `scripts/check-looks.mjs` | presenting |
| `scripts/check-trouble.mjs` | crashes, damaged files, quitting at the worst moment |
| `scripts/check-smooth.mjs`, `check-memory.mjs`, `check-crash.mjs` | by hand, when it is about speed, memory or hard crashes |
| `scripts/drive.mjs` | what they are all driven with |
