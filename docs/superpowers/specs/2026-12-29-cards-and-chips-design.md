# Cards and Chips: the design

Status: **approved by the owner on 29 Dec 2026**, with the changes that are worked in below, and the order to build it. It covers steps 1 and 2 of `2026-12-29-research-board-roadmap.md` and the new cards, and would become Corkboard 2.1. Sections 1 to 9 are what it is like to use. Section 10 is for building it. Section 9 lists what the owner decided and the calls made for them.

## 1. What it is for

A board about one big topic should show everything that belongs to it: the thesis draft, the MATLAB code, the firmware project, the night run on the 9th, the lab that still has to be booked. Not what is inside them, only that they exist, what they are tied to, and a double-click to get there.

**It has failed if** adding something takes thought, if a full board gets slower, if there is anything on a timeline that is not a real card on the board, or if something is ever opened, changed or sent that the owner did not ask for.

## 2. Rules for everything in it

- **Paper on the cork, glass for the app.** The looks are chosen; see the roadmap.
- **Threads always run between two pins** (owner's rule). There is no other way to tie things. Every new kind of card and chiplet comes with a pin, and every point on a timeline has one of its own.
- **Double-click opens or edits. Right-click offers the rest**, in one small glass menu. A button in the bar that has more behind a right-click carries a small corner mark. Right-clicking a pin takes it out, as today.
- Moving, turning, pinning, taping, copying, undo, looks and presentations work as with every other paper.
- A board with these things on it can still be opened in Corkboard 2.0. It shows them as "Made by a newer Corkboard" and leaves them unharmed (tried on 29 Dec with a made-up board).

## 3. Files and folders

![The chiplets](2026-12-29-chiplets.jpg)

**Getting one on the board.** Drop it, paste it, or use *From file* in the bar. A right-click on *From file* offers *File as a chiplet*, *Folder* and *Project folder*.

| Dropped | Lands as |
|---|---|
| Word, PowerPoint, Excel, MATLAB, code, CAD, archives, anything else | A file chiplet |
| A folder | A folder chiplet; a project chiplet when it looks like a project |
| A picture, text or Markdown, an Excalidraw drawing | What it lands as today. The right-click menu has *Make it a chiplet* |
| A PDF | The page picker of today, which gets a button *Just a chiplet* |

**The chiplet** has an icon and two lines (owner, 29 Dec):
- **The name**, in **Plain** or **Mono**; Plain to begin with. It can be changed on the board without touching the file.
- **A note**, up to **40 characters**, in the hand font. Empty to begin with; then only the name shows.

Text on the board only ever uses the five fonts of Corkboard: Sans, Hand, Serif, Plain and Mono.

**Icons.** Every kind of file has an icon of our own, drawn as layered paper with a thin line: a page with a small drawing of what it is and a tag with its ending. Kinds: document, slides, table, PDF, text, TeX, picture, video, sound, archive, 3D and CAD, circuit, MATLAB, code, notebook, data, web page, drawing, book, mail, calendar, font, firmware, program, disk image. Anything unknown gets a plain page with its ending on the tag. No logos of other programs.

**Code files.** The right-click menu of a real code file has **Extract into a code reel**: the reel lands beside the chiplet, tied to it. Every other file is an ordinary chiplet without that entry. Pasted code still becomes a reel.

**Two kinds of folder chiplet** (owner, 29 Dec):
- **Folder**: opens in the file manager. The plain folder icon.
- **Project**: opens the folder in a code editor. The folder icon with `< >`. It has to be set up once: the first double-click asks which program, from the editors found on the computer or *Another program…*. The choice counts for this one or for all projects.

The right-click menu turns one into the other.

**Opening.** A double-click opens a file in whatever the computer uses for it. *Open with…* offers the programs found and *Another program…*, for this one or for all of its kind. *Show in folder* is always there.

**Link or copy.** A chiplet is a link: it opens the real, current file. *Keep a copy* puts a copy in the board's own folder, for boards that travel; the chiplet then opens that one.

**When a file has moved,** the chiplet turns pale. *Find it…* repairs the link, and any others that moved with it.

**Safety.**
- Programs are never started from the board. A double-click on one shows it in its folder. Scripts open in a code editor or are shown in their folder; they are never run.
- Which program opens what is kept on the computer, never in a board. A board from someone else cannot choose a program.
- A link that was not made on this computer is asked about the first time, showing where it leads. Until then Corkboard does not even look whether it is there.

## 4. To-dos

A chiplet with a box, a few words, a state and, if wanted, a day.

- Click the box: done. Click the state: to do, doing, done.
- **To-do** joins the bar. Type and press Enter.
- A day that has passed without the to-do being done turns red. That is all it does; nothing pops up.
- More room for words is under *Notes* in the right-click menu. A small mark shows that there are some.

## 5. The title card's family

![Board card with its menu, event card open and minimised, date card, and the title card menu](2026-12-29-new-cards.jpg)

A right-click on **Title card** offers title card, event card and date card.

**Event card.** Name, day, from and to, place, people, link, reminder, repeats, notes, colour. Only the name and the day are needed, and only what was filled in is shown. It is filled in on the card itself, by double-click. The button in the corner minimises it to date and name. Pins and threads stay attached. A calendar file (.ics) dropped on the board becomes event cards.

**Date card.** A day, with a note and a countdown if wanted. "12 days left", "today", "3 days ago". It has the look of a title card: the month on its band, two holes, one black line, no border, no day of the week. It can stand on a timeline like an event.

**Corkboard does not ring.** The reminder on an event goes along to Google Calendar, which does the reminding. A board that is closed could not remind anyone, and a reminder that cannot be trusted is worse than none.

## 6. The timeline

![The timeline with its points and pins](2026-12-29-timeline.jpg)

**A timeline is made out of cards** (owner, 29 Dec): event cards, date cards and to-do chiplets. A point is nothing by itself. It is there because its card is on the board and tied to the timeline, and it goes when the card or the thread goes. Undo brings both back.

**The points.**
- An event or date card is a circle, with a pin of the same colour on it.
- A to-do is a box, with a pin of the same colour **above or below it**, on the side its chiplet is on, never on the line itself: white for to do, yellow for doing, green for done. Clicking the box ticks it, here as well.
- Any other paper can be tied to these pins too. They move along when the day changes, take their colour from the card, and cannot be pulled out on their own.
- The timeline also has an ordinary pin of its own.

**Making one.** *Timeline* in the bar puts an empty one on the board. Tie a card's pin to the timeline's own pin: the card takes its place on its day, and the thread moves over to its new point. That is all there is to it. A to-do without a day is asked for one.
- *Put on the timeline* in the right-click menu of a card does the same.
- Right-click on the timeline: *New event*, *New to-do*, *New date card*. Each makes a real card on the cork, next to the timeline, already tied, on the day that was clicked.

**Moving in time.** Drag a point along the line and the day on its card changes. Change the day on the card and the point moves.

**What it shows.** Everything on it, from the first to the last, with room at the ends and a mark for today. The right-click menu can show *Everything* or *From today*; what lies outside is counted at the end of the line ("3 earlier"). Names stand on the side where no thread comes in, and move apart into rows when it gets crowded. After that they shorten, and show in full when pointed at. Something that repeats stands there once, on its next day.

A board can have several timelines, and a card can be on more than one.

## 7. Google Calendar

As the council advised, **Corkboard does not sign in to Google.** The reasons are in the roadmap.

**Sending.** *Add to Google Calendar* on an event or to-do opens Google's own page in the browser with everything filled in. The owner presses Save there. For any other calendar, *Save as a calendar file*. A to-do goes in as an all-day entry. The names of people go into the notes, since Google wants e-mail addresses; where there are addresses, they are filled in as guests, and Google asks before it invites anyone.

**Showing.** In the settings, *Calendars*, the owner pastes the private address of a calendar and gives it a name. From then on *From Google Calendar* lists what is coming up, and the owner picks what goes on the board. A calendar is never poured onto a board by itself.
- Each one that is picked becomes an event card. Corkboard looks again when a board is opened and every 15 minutes while it is in sight. Without internet the last known state stays.
- What came from Google is changed in Google. The card has a button that opens Google Calendar on that day. Its colour, its notes on the board, its place and its threads are the owner's.
- Gone from Google: the card stays, marked "no longer in the calendar". Nothing is ever deleted by itself, on either side.
- Something that was sent from the board is recognised when it comes back, by a short tag in its notes ("Corkboard k3f9x2ab"), and becomes "In Google Calendar". No doubles. From then on Google's version of the name, day, place and people counts. Whether a to-do is done stays with the board.

**Privacy.** The address is kept on the computer, never in a board, because whoever has it can read the calendar. This is the only thing Corkboard ever goes online for, and only after an address was pasted. Events that were picked for a board are in the board, and go along when it is shared.

**Claude** adds and changes events through its own Google connection once the Corkboard connector exists (step 5). The tags are made for that from the start.

## 8. The board card

Every board has one. It is the centrepiece.

- One line, one style: the biggest and boldest there is. It shrinks to fit when the name is long.
- **Right-click: the board's settings, and the only place for them.** *Change the name*, *Picture behind it* (at 30% strength, none to begin with), *Background*: cork, dark cork, white cork and felt. **The felt is fuzzy and full of fibres**, a warm spring green, after a photograph from the owner; made by Corkboard itself, not that picture.
- Its text is the name of the board. Change it on the card or in the list of boards, and both change. A folder cannot have every character in its name; the card shows the name as typed, the folder leaves out what it must.
- New boards start with it. A board from before gets one the first time it is opened, in the free space above everything else; nothing moves, and the view stays where it was.
- It can be moved, turned and resized, but not thrown away or copied.
- The background is part of the board. It is there in looks and presentations as well.

## 9. What was decided

By the owner on 29 Dec, after reading this design:
1. A point on a timeline cannot exist without its card. (It was "one list with cards and points as views" before.)
2. Date cards belong on the timeline as well.
3. The pin of a to-do is above or below its box, not on the line.
4. *Extract into a code reel* for real code files only.
5. File names in Plain or Mono, Plain to begin with; the second line is a note of up to 40 characters.
6. Every kind of file has an icon of our own.
7. Two kinds of folder chiplet: file manager, or a project that is set up for an editor.
8. Felt is fuzzy and full of fibres.
9. Everything else as written.

Calls made for the owner that stand: code files that are dropped become chiplets; Corkboard does not remind by itself; *To-do* and *Timeline* are buttons in the bar, files and folders stay behind *From file*; events and date cards take the pin colours red, yellow, blue, green and black.

**Not in this update:** previews of what is in a file; a Google login; Google's own to-do list; the map in the threads and smoother dragging (step 3); graphs (step 4); the Claude connector (step 5).

## 10. For building it

### Where the truth about a timeline lives

Council of 29 Dec, five advisors, one round, all answered.

| | How | Verdict |
|---|---|---|
| **1** | **The thread is the membership.** Cards own their data. A yarn between a card's pin and `[timelineId, cardId]` puts the card on the timeline; the point and its pin are computed from it | **Chosen** (four of five) |
| 2 | The timeline keeps a list of card ids | A second record beside the threads; a card deleted in 2.0 leaves a dead id behind |
| 3 | One central list, cards and points are views | Needs rules for creating, copying and orphans; allows a point without a card |
| 4 | The card names its timeline (the fifth advisor) | Good, but one card on several timelines needs a list again, and cutting the thread would not take the card off |

Strongest objection: the thread then has a meaning besides being a thread, and nothing can be on a timeline without a visible one. That is the owner's rule, so it stands. **Reverse this if** the owner wants cards on a timeline without a thread.

Rules that come with it:
- A card is a member when one end of a yarn is `[T, C]` and the other end is on card `C` itself. Any other yarn to `[T, C]` is an ordinary one. One membership per card and timeline.
- When a card leaves (thread cut, pin pulled, card or timeline removed), the other yarns to its point go in the same step. One pure function does this, on every commit.
- What a machine writes later (Google ids, a new board name) goes through `amend`, so that undo cannot take it back.

### What is stored

No new top-level keys. Everything is a paper in `S.items` with `format: 1`; `text` is always the name, so that anything that reads text finds it.

```
file     { text, note, to, font: 'plain' | 'mono', copy }
folder   { text, note, to, font, project }
task     { text, state: 'todo' | 'doing' | 'done', day, note, gcal }
event    { text, day, end, from, to, place, people, link, remind, repeat, note, c, small, gcal }
date     { text, day, count, c }
timeline { w, show: 'all' | 'today' }
board    { text, named, pic, back }
```

- Days are `YYYY-MM-DD`, times `HH:MM`, both as the owner's clock shows them.
- `to` starts with `~/` below the home folder, so that a board carries no user name; copies are `files/…` in the board folder.
- `named` is the folder name the title was given for. If the folder is called something else on opening, it was renamed elsewhere and its name wins.
- 2.0 keeps all of it unharmed (tried).

### Pieces

| Piece | Job |
|---|---|
| `src/model.mjs` | + who is on a timeline, and clearing dead yarn |
| `src/days.mjs` | Days: reading, writing, countdown, repeats |
| `src/line.mjs` | Layout of a timeline: days to places, rows of names, sides |
| `src/kinds.mjs` | Every kind of file: family, tag, colour, language |
| `src/chip-icons.mjs` | The drawn icons |
| `src/gcal.mjs` | Google's page as an address, calendar files |
| `src/menu.js` | The one glass menu |
| `src/month.js` | The glass month sheet for picking a day |
| `src/chips.js`, `src/cards.js`, `src/timeline.js`, `src/boardcard.js`, `src/backs.js` | The papers and the backgrounds |
| `electron/links.js` | Opening, finding programs, what was linked here |

The first six have no page and no Electron in them and are unit-tested.

### Safety

- A path enters only through a real drop, paste or file dialog: the preload turns the `File` into a path, on a channel the page's own `call` cannot reach.
- The main process keeps the list of links made or agreed to on this computer (`links.json` in the app's data). Anything else is asked about in a dialog of the main process, showing the full path, before it is opened or even looked at; on Windows, looking for `\\server\share` already hands out a login.
- `shell.openPath` is only for files that are neither program nor script, judged on the real path behind a link. The executable bit counts only for endings Corkboard does not know, because on some drives every file has it.
- Programs are started without a shell, with the path as an argument, and only from what was found on the computer or chosen in a dialog.
- Looking whether files are there: a few at a time, with a time limit, so a sleeping network drive holds up nothing.
- Names, notes and everything from a file are put on the page as plain text.

### Smooth

With 300 chiplets, 5 timelines of 40 points and the board of `scripts/big.mjs`: sliding stays at 60 frames a second, opening takes at most 10% longer than in 2.0, dragging is no slower than in 2.0.

### Google Calendar, the receiving half

Built on 30 December, after the owner's yes to `ical.js` 2.2.1 (MPL-2.0, no dependencies).

- **Fetching** (`electron/calendars.js`): by the main process, in a place of its own on the net without cookies; `https` only, also where an address leads on; 10 MB and 20 seconds at most. The address and the last known events are locked with the computer's own key (`safeStorage`). The page hands an address in once and never gets it back. What goes wrong is said in words that never name it.
- **Reading** (`src/ics.mjs`): in a worker that is stopped when a calendar takes longer than 20 seconds, so a big or a mean one never holds up the board. The same reader takes dropped `.ics` files. A series is one card on its next time, with whatever was changed about that one time.
- **Following** (`src/follow.mjs`, no page in it, unit-tested): a card carries `gcal: { uid, cal, name, gone }`, the event, a random number for the calendar and its nickname. Name, day, times, place, people, link and repeats are the calendar's; the rest is the board's. `gcal: null` is a card that was let go of (*Make it my own card*). It is marked as gone only when its calendar was really read just now, and only when it is not over. On another computer, or on someone else's board, the same event is still followed, but who comes and which calendar it is in are left as they are. When Google ends a series and goes on with another one ("this and following events"), the card goes along. All of it goes through `amend`, and waits while the owner is writing or dragging.
- **Choosing** (`src/google.js`): *From Google Calendar…* behind a right-click on **Title card** or on a timeline. Calls: cards land minimised; Google's description of an event is not copied, because the notes on the board are the owner's; a repeat that a card cannot say is shown as "Repeats".
- **How fast it is:** Google makes the answer fresh for every request (seen with its public holiday calendar). How long a change of the owner's own takes to show at the private address is still to be measured.

### Checks

Unit tests for the pieces without a page. `scripts/check-cards.mjs` drives the real app with mouse and keyboard through sections 3 to 8. All checks of 2.0 stay green. A review by a fresh reviewer after the build, and its findings fixed before the owner gets it.

## After the first try (30 December 2026)

The owner tried 2.1.0-beta.1 and asked for these changes:

- **The bar has ten buttons.** A click gives the plain one, a right-click its special kinds: Title card (event, date, Google), Chiplet (to-do, timeline), Paper (code reel), Diagram (butter paper), From file (file, folder, project).
- **Icons** follow the first four (sticky, mini, title card, paper): flat paper, one plain shape, no outlines, nothing that moves under the pointer. *From file* is the folder of the folder chiplets; *Diagram* is the owner's own drawing with smooth edges.
- **Plain chiplets** (`chiplet { text, note, font }`): a name and a note, with nothing behind them.
- **To-dos** come in six paper colours (`c`). Tick, state, pin and thread keep the colours of the state. The state is changed on the chiplet itself or by right-click, no longer from the bar above it.
- **No card can be made so narrow that a word or a month on it breaks** (`least` in `src/cards.js`); squashed ones are widened when a board is opened.
- **Touchpads on Wayland:** the app itself switches on `WaylandUnscaledTouchpadScrolling`, so it no longer depends on the launcher.

## Five families (30 December 2026)

After the second try the owner named what a board is made of: **sticky notes, title cards, paper, chiplets, diagrams**, families that share their paper, colours and behaviour, with more kinds to come. Chiplets have an icon, a name, a note and a double-click, and the same colours; code reels are a code page in Gray and Khaki; a mini can be a strip; butter paper opens the whole editor with three pens and a sheet that ends.

**Ways to build it**

| | How | Verdict |
|---|---|---|
| **1** | **One class per kind, one object of each, items stay plain data** | **Chosen**: behaviour is inherited in one place, and undo, saving and sharing stay as they were |
| 2 | Every item is an object of its class | Each undo and each save would have to take them apart and build them again |
| 3 | Plain tables of functions that copy from each other, as before | What a kind does not say itself is nowhere to be seen; that is how colours ended up on to-dos only |

For butter paper: its own small editor was taken out, and the drawing room got a see-through mode. One editor to look after instead of two.

What it became is described in `docs/ARCHITECTURE.md`, `docs/FEATURES.md` and `docs/DESIGN.md`. From here on those are kept up to date; this file is the record of how it was decided.
