# Cards and Chips Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. The owner has said to build it; it is executed natively, with a fresh reviewer at the end.

**Goal:** File, folder and to-do chiplets, event and date cards, a timeline made out of those cards, a board card with the board's settings, and four backgrounds.

**Architecture:** Every new thing is a paper that registers in `TYPES` and lives in `S.items`. A yarn between a card's pin and `[timelineId, cardId]` is what puts a card on a timeline; points are computed. Files are opened by the main process only, from a list of links made on this computer.

**Tech Stack:** Electron 45, Vite 8, vanilla JS modules, `node --test`. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-29-cards-and-chips-design.md`

## Global Constraints

- No new dependency. Languages of highlight.js that are already installed may be added.
- Fonts on paper: `sans`, `hand`, `serif`, `plain`, `mono` only. Chiplet names: `plain` (default) or `mono`. Chiplet note: at most 40 characters, hand font.
- Glass only for menus and bars; everything on the cork is paper.
- Threads always run between two pins.
- Pin colours by index: 0 red, 1 yellow, 2 blue, 3 green, 4 white, 5 black. To-dos: todo 4, doing 1, done 3. Events and dates: 0, 1, 2, 3, 5.
- Plain words in the interface, no jargon. Works on Linux and Windows.
- Every commit leaves unit tests, `check-v2`, `check-looks` and `check-trouble` green.

## Review Focus

1. A dropped file whose name has quotes, `&`, `<`, emoji or 200 characters: shown as text, one line, nothing breaks. (Task 2)
2. A board from someone else whose link points at a program, a network share or outside `files/`: nothing opened or looked at without a question. (Task 2)
3. Undo in the middle of anything (menu open, form open, a day being picked): no crash, no write to a paper that is gone. (Tasks 1, 3)
4. Thirty cards on the same day, or cards ten years apart on one timeline: readable, no overlap past the paper, no hang. (Task 4)
5. The board folder renamed outside Corkboard, or a title that cannot be a folder name ("What? Why: how"). (Task 5)

---

### Task 1: Ground work: membership, menu, hooks

**Files:** Modify `src/model.mjs`, `src/main.js`, `src/style.css`; create `src/menu.js`; test `tests/model.test.mjs`, `scripts/check-cards.mjs`

**Interfaces, produces:**
- `membersOf(yarns, timelineId): string[]` card ids, each once, in yarn order
- `withoutDead(S): yarns` drops yarns to points whose card is no longer a member; leaves everything it does not know
- `openMenu(x, y, entries)`, entry `{ label, hint?, on?, act }`, `null` for a line, `{ title }` for a heading; `act` returning a list opens that list in its place; `closeMenu()`
- New hooks on a type: `menu(it, at)` entries; `press(e, it, el)` true when it used the press; `tied(it, yarn, other)`; `fixed: true` cannot be removed or copied
- `board.onCommit(fn)` before every snapshot; `board.addMenu(buttonId, entries)` right-click on a bar button; `board.editLine(it, node, { value, max, hint, done })`; `board.remove(id)`

- [x] Tests: `membersOf` ignores a photo's yarn to a point, counts a double once, works in both directions; `withoutDead` drops a note's yarn when the membership is cut, when the card is gone and keeps yarns to papers of an unknown kind
- [x] Implement; run `npm run test:unit`
- [x] In the app: right-click on paper with a menu, arrows, Enter, Escape, click outside; undo while it is open
- [x] Commit

### Task 2: File and folder chiplets

**Files:** Create `src/kinds.mjs`, `src/chip-icons.mjs`, `src/chips.js`, `electron/links.js`, `src/chips.css`; modify `electron/main.js`, `electron/preload.js`, `src/main.js`, `electron/vault.js`; test `tests/kinds.test.mjs`, `tests/links.test.mjs`

**Interfaces, produces:**
- `kindOf(name): { family, tag, c, word, lang?, runs? }`; `FAMILIES`; `isProject(names: string[]): string | null`
- `chipIcon(it): string` SVG 52 × 56, reused per kind
- `openLinks({ home, dataDir, boardDir, ask, shell, spawn, platform })` → `{ add(paths), check(tos), open(to, how), reveal(to), programs(), setProgram(to, scope, id), keep(to), find(to), code(to) }`
- `desk.links.dropped(files)`, `.pick(kind)`, `.call(name, …)` in the preload

- [x] Tests for `kindOf`: `a.DOCX`, `fit.m`, `x.tar.gz`, `Makefile`, `noext`, `.gitignore`, `virus.pdf.exe` (a program), 5-letter ending on the tag cut to 4
- [x] Tests for links: `~` in and out; `files/../../x` refused; a program is revealed, not opened; a script goes to an editor or is revealed; a symbolic link to a program counts as one; unknown links ask and are not touched before; a link that hangs does not hold up `check`; `Exec=` lines with quotes, `%F` and none
- [x] Implement; the look as in `art/chiplets-look.mjs`
- [x] In the app: drop a docx, a folder, a project, a code file; name in Plain and Mono; note stops at 40; extract into a code reel, tied; a moved file turns pale and can be found again
- [x] Commit

### Task 3: To-dos, event cards, date cards

**Files:** Create `src/days.mjs`, `src/month.js`, `src/cards.js`, `src/gcal.mjs`; modify `src/main.js`, `src/logos.mjs`, `src/chips.css`; test `tests/days.test.mjs`, `tests/gcal.test.mjs`

**Interfaces, produces:**
- `today(now?): day`; `num(day): integer`; `addDays(day, n)`; `long(day)` "9 January", with the year when it is another one; `short(day)` "9 Jan"; `countdown(day, today)` "12 days left", "1 day left", "today", "1 day ago"; `nextTime({ day, repeat }, today): day`
- `pickDay(rect, day): Promise<day | null | undefined>` null: no day, undefined: closed
- `pinOf(card): index`, `dayOf(card, today): day | undefined`, `DATED = ['task', 'event', 'date']`
- `googleUrl(card): string`, `icsFile(cards): string`

- [x] Tests for days: 29 February, end of the year, summer time change, a repeat on the 31st, two weeks, a repeat that has not begun
- [x] Tests for Google: all-day end is the day after, past midnight ends the next day, `&`, newlines, a tag in the notes; `.ics` folds lines at 75 bytes and escapes `,;\`
- [x] Implement; the look as in `art/cards-look.mjs`
- [x] In the app: type a to-do and Enter; states; overdue is red; right-click menu on Title card; event form; minimise keeps pins; countdown
- [x] Commit

### Task 4: The timeline

**Files:** Create `src/line.mjs`, `src/timeline.js`; modify `src/main.js`, `src/logos.mjs`, `src/chips.css`; test `tests/line.test.mjs`

**Interfaces, produces:**
- `layout({ points: [{ id, day, name, box, side }], w, today, show }): { h, y, x0, x1, now, points: [{ id, x, row, up, name }], before, after }`; `dayAt(layout, x): day`

- [x] Tests: order by day; one point sits in the middle; same day side by side; names never overlap within a row and never leave the paper; ten years; 30 on a day; `dayAt` is the inverse; nothing on it
- [x] Implement: tie to its own pin moves the thread to the point; undated asks; cut, unpin, remove; drag a point; tick a box; pin above or below the box on the card's side; new cards from the right-click
- [x] In the app: all of the above, with undo after each
- [x] Commit

### Task 5: The board card and backgrounds

**Files:** Create `src/boardcard.js`, `src/backs.js`; modify `src/main.js`, `src/desk.js`, `electron/main.js`, `src/chips.css`

- [x] `api.retitle(dir, name)` renames the folder without a reload and answers with the new place; the page saves first and takes over the new folder
- [x] One card on every board: new ones start with it, older ones get it in the free space above, not as a step of undo; not removable, not copyable; a second one becomes a title card
- [x] Right-click: name, picture (30%), background; the felt is made of fibres, seamless at the edges of its tile
- [x] In the app: rename from the card and from the list; a title with `?` and `:`; folder renamed outside; undo afterwards; background kept after a restart
- [x] Commit

### Task 6: Whole

- [x] Speed with 300 chiplets and 5 timelines of 40 points, against 2.0
- [x] A 2.0 board opened and saved; a new board opened in 2.0
- [x] All checks; README and hints; version 2.1.0-beta.1
- [x] Review by a fresh reviewer over the whole difference; fix; commit; push to `feat/v2`

## Results (29 December 2026)

- Checks: 182 unit tests; in the real app 45 (whole walk), 53 (2.0), 155 (cards and chips), 17 (looks), 36 (trouble). All pass.
- Speed, same 60-paper board: as smooth as 2.0, and it opens as fast. On a very full board (300 chiplets, 5 timelines of 40 tied cards) dragging a timeline went from 47% missed frames to none, a point from 64% to 3%, a tied to-do from 59% to 18% (one hitch at the very start). Only the threads that move are drawn again.
- A new board opened and changed in 2.0 came back unharmed, threads and points included.
- Review by a fresh reviewer: 2 critical, 9 important and 13 minor findings. All of them are fixed, each serious one with a check that failed before. The fixes themselves had no second reviewer.
- Not tried: Windows, a real Google sign-in on the filled-in page, files pasted from the file manager, pen and touch.

## Task 7: Events from Google Calendar (30 December 2026)

- [x] `ical.js` 2.2.1 pinned, fingerprint checked against the registry, in the list of licences
- [x] Tests, then `readIcs`/`readCalendar` in `src/ics.mjs`: series, exceptions, times taken out, zones with other names, one broken event; the old parser removed
- [x] Tests, then `openCalendars({ dir, fetch, box })` in `electron/calendars.js`: wrong addresses in words, limits, last known state, nothing readable on disk
- [x] Tests, then `changes(items, calendars, now)` and `patch` in `src/follow.mjs`
- [x] The list, the set-up, the mark on the cards; driven in the real app against a calendar of its own
- [x] Tried: Google's public holiday calendar over the internet, and a real keyring, both away from the owner's
- [x] Review by a second fresh reviewer, over this and over the fixes of the first review: nothing critical, 7 important and 5 minor findings, all fixed with a check for each important one. Among them: a series whose last known day had passed was not marked when it was called off, a night shift always showed yesterday, a damaged thread could still stop a board from opening.
- Checks afterwards: 227 unit tests; in the real app 45, 197, 53, 17 and 36. All pass.
- Not tried: a private address of the owner's own (how fast changes arrive, how Google writes "this and following events"), Windows.
