# Cards and Chips: the design

Status: **written 29 Dec 2026, waiting for the owner's yes.** Nothing here is built. It covers steps 1 and 2 of `2026-12-29-research-board-roadmap.md` and the new cards, and would become Corkboard 2.1. Sections 1 to 9 are what it is like to use. Section 10 is for building it. **Section 9 lists the calls that were made for the owner.**

## 1. What it is for

A board about one big topic should show everything that belongs to it: the thesis draft, the MATLAB code, the firmware project, the night run on the 9th, the lab that still has to be booked. Not what is inside them, only that they exist, what they are tied to, and a double-click to get there.

**It has failed if** adding something takes thought, if a full board gets slower, if a thing on the timeline is only a drawing of an event and not the event, or if something is ever opened, changed or sent that the owner did not ask for.

## 2. Rules for everything in it

- **Paper on the cork, glass for the app.** The looks are chosen; see the roadmap.
- **Threads always run between two pins** (owner's rule). There is no other way to tie things. Every new kind of card and chiplet comes with a pin, and every point on a timeline has one of its own.
- **Double-click opens or edits. Right-click offers the rest**, in one small glass menu. A button in the bar that has more behind a right-click carries a small corner mark. Right-clicking a pin takes it out, as today.
- Moving, turning, pinning, taping, copying, undo, looks and presentations work as with every other paper.
- A board with these things on it can still be opened in Corkboard 2.0. It shows them as "Made by a newer Corkboard" and leaves them unharmed (tried on 29 Dec with a made-up board).

## 3. Files and folders

![The chiplets](2026-12-29-chiplets.jpg)

**Getting one on the board.** Drop it, paste it, or use *From file* in the bar. A right-click on *From file* offers *File as a chiplet* and *Folder*.

| Dropped | Lands as |
|---|---|
| Word, PowerPoint, Excel, MATLAB, code, CAD, archives, anything else | A file chiplet |
| A folder | A folder chiplet. If it is a project, it says so: "CMake", "MATLAB", "Python" |
| A picture, text or Markdown, an Excalidraw drawing | What it lands as today. The paper bar has *Make it a chiplet* |
| A PDF | The page picker of today, which gets a button *Just a chiplet* |

Code files become code reels today. Now they become chiplets, with *Show the code* in the right-click menu for those who want the reel. Pasted code still becomes a reel.

**The chiplet** shows the kind, the name and one quiet line. Its name can be changed on the board without touching the file.

**Opening.** A double-click opens a file in whatever the computer uses for it, and a folder in the file manager. *Open with* in the right-click menu lists the code editors and similar programs found on the computer, plus *Another program…*. The choice counts for this one, or for all of its kind. *Show in folder* is always there.

**Link or copy.** A chiplet is a link: it opens the real, current file. *Keep a copy* puts a copy in the board's own folder, for boards that travel; the chiplet then says "copy" and opens that one.

**When a file has moved,** the chiplet turns pale and says so. *Find it…* repairs the link, and any others that moved with it.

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

**Date card.** A day, with a note and a countdown if wanted. "12 days left", "today", "3 days ago". It has the look of a title card: the month on its band, two holes, one black line, no border, no day of the week. It is for looking at. It does not stand on the timeline, which is made of events and to-dos only.

**Corkboard does not ring.** The reminder on an event goes along to Google Calendar, which does the reminding. A board that is closed could not remind anyone, and a reminder that cannot be trusted is worse than none.

## 6. The timeline

![The timeline with its points and pins](2026-12-29-timeline.jpg)

**An event or a to-do is one thing, seen in several places.** Its card on the cork, its point on a timeline and its entry in Google Calendar belong together. Change the name or the day on the card, and the point follows, and the other way round. Once it is in Google Calendar it is changed there, and the board follows.

**The points.**
- An event is a circle, with a pin of the same colour on it.
- A to-do is a box, with a pin of the same colour beside it: white for to do, yellow for doing, green for done. Clicking the box ticks it, here as well.
- These pins belong to their point. Any thread can be tied to them, from any paper. They move along when the day changes, take their colour from the point, and cannot be pulled out on their own.
- The timeline also has an ordinary pin of its own, for tying something to the timeline as a whole.

**Getting something on it.**
- Tie an event or to-do to the timeline's own pin: it takes its place on its day, and the thread moves over to its new pin. A to-do without a day is asked for one.
- *Put on the timeline* in the right-click menu of the card does the same without a thread.
- Right-click on the timeline: *New event*, *New to-do*, *From Google Calendar*. New ones land on the day that was clicked.

**Getting it off.** *Take off the timeline*. If it has a card, the card stays. If it has none, it is gone, and undo brings it back. Pulling a point down off the paper gives it a card on the cork, tied to its point.

**Moving in time.** Drag a point along the line to change its day. One that is in Google Calendar is moved there instead.

**What it shows.** Everything on it, from the first to the last, with room at the ends and a mark for today. The right-click menu can show *Everything*, *From today* or *From… to…*; what lies outside is counted at the end of the line ("3 earlier"). Names stand on the side where no thread comes in, and move apart into up to three rows when it gets crowded. After that they shorten, and show in full when pointed at. Something that repeats stands there once, on its next day.

A board can have several timelines, and one event can be on more than one.

## 7. Google Calendar

As the council advised, **Corkboard does not sign in to Google.** The reasons are in the roadmap.

**Sending.** *Add to Google Calendar* on an event or to-do opens Google's own page in the browser with everything filled in. The owner presses Save there. For any other calendar, *Save as a calendar file*. A to-do goes in as an all-day entry. The names of people go into the notes, since Google wants e-mail addresses; where there are addresses, they are filled in as guests, and Google asks before it invites anyone.

**Showing.** In the settings, *Calendars*, the owner pastes the private address of a calendar and gives it a name. From then on *From Google Calendar* lists what is coming up, and the owner picks what goes on the board. A calendar is never poured onto a board by itself.
- Corkboard looks again when a board is opened and every 15 minutes while it is in sight. Without internet the last known state stays.
- What came from Google is changed in Google. The card has a button that opens Google Calendar on that day. Its colour, its notes on the board, its place and its threads are the owner's.
- Gone from Google: the card stays, marked "no longer in the calendar". Nothing is ever deleted by itself, on either side.
- Something that was sent from the board is recognised when it comes back, by a short tag in its notes ("Corkboard k3f9x2ab"), and becomes "In Google Calendar". No doubles. From then on Google's version of the name, day, place and people counts. Whether a to-do is done stays with the board.

**Privacy.** The address is kept on the computer, never in a board, because whoever has it can read the calendar. This is the only thing Corkboard ever goes online for, and only after an address was pasted. Events that were picked for a board are in the board, and go along when it is shared.

**Claude** adds and changes events through its own Google connection once the Corkboard connector exists (step 5). The tags are made for that from the start.

## 8. The board card

Every board has one. It is the centrepiece.

- One line, one style: the biggest and boldest there is. It shrinks to fit when the name is long.
- **Right-click: the board's settings, and the only place for them.** *Change the name*, *Picture behind it* (at 30% strength, none to begin with), *Background* (cork, dark cork, white cork, felt).
- Its text is the name of the board. Change it on the card or in the list of boards, and both change. A folder cannot have every character in its name; the card shows the name as typed, the folder leaves out what it must.
- New boards start with it. A board from before gets one the first time it is opened, in the free space above everything else; nothing moves, and the view stays where it was.
- It can be moved, turned and resized, but not thrown away or copied.
- The background is part of the board. It is there in looks and presentations as well.

## 9. Calls made for the owner, to check

1. **Dropped code files become chiplets**, no longer code reels.
2. **Four backgrounds are included.** The owner said "maybe".
3. **The date card stays off the timeline.** For a date that should be on it, make an event or a to-do.
4. **A thread to the timeline's own pin** is how a card gets on the timeline.
5. **Corkboard does not remind** by itself.
6. **To-do** and **Timeline** become buttons in the bar; files and folders stay behind *From file*.
7. Colours of events are the five pin colours: red, yellow, blue, green, black.
8. The private address of the calendar is in this update, although the council was split on it.

**Not in this update:** previews of what is in a file; a Google login; Google's own to-do list; the map in the threads and smoother dragging (step 3); graphs (step 4); the Claude connector (step 5).

## 10. For building it

### Ways that were considered

| | How | Why not, or why |
|---|---|---|
| A | An event exists only as its card; the timeline finds its events by following threads | Nothing can be on the timeline without a card. Cutting a thread would silently change the timeline |
| B | The timeline keeps marks of its own | They are drawings of events. The owner asked for the real thing |
| **C** | **One list of events and to-dos per board; cards and points are views of it** | **Chosen.** One id for the board, the timeline, Google and Claude |

### What is stored

```
S.plan  = { <id>: { kind: 'event' | 'todo', name, c, state, notes,
                    day | start + end + tz,          // all-day: dates only. Otherwise wall time and an IANA zone
                    place, people: [], link, remind, repeat,   // repeat is an RRULE
                    links: [{ via: 'ical', cal, uid, rid, seen, state: 'sent' | 'there' | 'gone' }] } }
S.board = { title, named, picture, back }            // named: the folder name the title was given for
items   : { type: 'event' | 'todo', of: <plan id>, small }
          { type: 'date', day, text, count }
          { type: 'timeline', on: [<plan id>], show }
          { type: 'file' | 'folder', name, to, kind, copy }
          { type: 'board' }
```

- All types register through the existing hooks (`TYPES`, with `format: 1`). `normalize` keeps `S.plan` and `S.board` already, as it keeps every key it does not know. `mend` repairs a view whose entry is missing.
- An entry nobody looks at any more (no card, no point) is dropped on commit. Undo holds whole boards, so it comes back with its view.
- *Duplicate* on an event or to-do makes a new entry with a new id and without `links`. On a file it copies the link. It is off for the board card. A second `board` item in a file becomes an ordinary title card.
- `to` is stored with `~` for the home folder, so that a board carries no user name and works on a second computer with the same layout. Copies are in `files/` in the board folder, and `to` is then relative.
- `S.board.named` differs from the folder's name on opening: the folder was renamed elsewhere, and its name wins. Renaming from the card must not reload the page, because undo lives in memory; the page gets the new folder from the main process instead. A new name, and the card that an older board is given, are written into every undo step with `amend`, so that undo can neither split the card from the folder nor take the card away.

### Pins on points

`it.f` of a timeline holds its own pins only. The pins of the points are worked out from `on` when it is drawn, with the plan id as pin id. A yarn end is then `[timelineId, planId]`, in the same form as every other. `pinPos`, `hasPin`, the contextmenu and `dragFastener` learn that a type can give pins of its own (a hook, `pins(it)`), and leave those alone. `startYarn` already accepts pins only. Taking a point off removes its yarn with `withoutYarn`. A yarn that is dropped on the timeline's own pin, from an item with `of`, is put on the new point instead.

### Pieces

| Piece | Job |
|---|---|
| `src/plan.mjs` (no DOM) | Entries: make, change, sort, next time of a repeat, countdown, what is overdue |
| `src/line.mjs` (no DOM) | Layout of a timeline: days to places, rows, shortening, what lies outside |
| `src/ics.mjs` (no DOM) | Calendar files in and out, Google's page as an address, the tag |
| `src/cards.js`, `src/chips.js`, `src/timeline.js`, `src/boardcard.js` | The types and how they are used |
| `src/menu.js` | The one glass menu, for keyboard as well |
| `electron/links.js` | Paths, opening, finding programs, what was linked on this computer |
| `electron/calendars.js` | Addresses, fetching, the last known state |

- `ical.js` 2.2.1 (MPL-2.0, no dependencies) reads calendar files and repeats. **To be approved by the owner before it is installed**, and added to the licence texts.
- Dropped files give their path through `webUtils.getPathForFile` in the preload. The page hands over the file and gets back a link; it never sends a path of its own making to be opened. To open one, the page saves first and then names the item; the main process reads the path from the board on disk. Pictures, text and PDF pages remember where they were dropped from (`from`), which is what *Make it a chiplet* uses.

### Safety

- `shell.openPath` only for files that are neither programs nor scripts: a list of endings for both systems (with `.lnk`, `.url`, `.desktop`, `.jar`, `.hta`, `.js`, `.vbs`, `.ps1`, `.py`), the executable bit on Linux, and the real path behind a symbolic link.
- Chosen programs are started without a shell, with the path as the only argument, from a list in `config.json`. Nothing from a board file gets into it.
- Links made here are remembered in the app's own data. Others are not touched until the owner agrees; on Windows even looking for `\\server\share` hands out a login.
- Looking whether files are there happens in the main process, a few at a time, with a time limit, so that a sleeping network drive holds up nothing.
- Calendar addresses: `https` only, 10 MB at most, 20 seconds, fetched by the main process without cookies. Encrypted with `safeStorage`; where the computer has no keyring, in a file only this user can read, and the settings say so. Never in a log, an error message or the page.
- Text from a calendar is shown as plain text, never as Markdown or HTML.

### Smooth

Icons and outlines are drawn once per kind and size and reused. A chiplet is lighter than a sticky note. With 300 chiplets, 5 timelines of 40 points and the board of `scripts/big.mjs`: sliding stays at 60 frames a second, opening takes at most 10% longer than in 2.0. Dragging is no slower than in 2.0, and becomes faster in step 3.

### Measured before it is built on

1. How long Google takes to show a change at the private address, and whether notes come through with the tag in them. On a calendar made for the test, by the owner, with a small script that prints times only. More than an hour: the settings say so, and the login of one's own comes back to the table.
2. Pasting a file from the file manager, on Linux and Windows.
3. Google's page with a repeat, a reminder and a time zone. Its fill-in fields are not officially described by Google.

### Order of building

Each part ends with something the owner can try.

1. The glass menu; file and folder chiplets
2. To-dos, event card, date card
3. The timeline
4. The board card and backgrounds
5. Google Calendar

### Checks

Unit tests for the three pieces without DOM, among them the change to summer time, midnight, the end of February, and repeats. A new `scripts/check-cards.mjs` drives the real app with mouse and keyboard through sections 3 to 8. All checks of 2.0 stay green on Ubuntu, Fedora and Windows. A board from 2.0 opened in 2.1 loses nothing, and one from 2.1 comes back unharmed from 2.0.
