# Agenda

What is done, what is being done, what comes next, and in which order. Updated with every piece of work; the date says when. **30 December 2026**

## What Corkboard is for

One person who is deep in one big topic, and the AI they work with. The board is where thoughts, scraps and links to documents are laid out and tied together while the thinking is going on. What is finished moves on to a place for finished knowledge. So Corkboard does **not** try to be an editor for documents, a file manager, a calendar or a note archive. It points at them.

## Where things stand

| Version | What it brought | State |
|---|---|---|
| 1.2 | notes, photos, PDF pages, code, threads, tape | released |
| 2.0 | diagrams with Excalidraw, butter paper, looks | **released**; this is what `main` is |
| 2.1, *Cards and Chips* | chiplets, to-dos, events, dates, timelines, Google Calendar, board card, the five families | being tried by the owner, on `feat/v2` |

### Cards and Chips: what is in it

- [x] Files, folders and projects as chiplets
- [x] To-dos, event cards, date cards, timelines made of real cards
- [x] Events from Google Calendar, and out to it
- [x] The board card with the board's settings; four backgrounds
- [x] After the first try: ten buttons in the bar, flat icons, plain chiplets, six colours, touchpads
- [x] The five families: one class for each, everything on the board belongs to one
- [x] Chiplets: the same colours for all, icons (symbols, emoji, SVG), web links
- [x] Code reels as a real code page, Gray and Khaki
- [x] Minis of any shape, down to one line, at most 80 % of a sticky, in livelier colours
- [x] One set of six colours for stickies, minis and chiplets
- [x] What is left blank stays on the board
- [x] Butter paper with the whole editor, three pens, clearer
- [x] Every file lands as a chiplet; pages, sections of code and text, pictures, drawings and events are taken out of it by right-click
- [ ] A database of about 350 kinds of files, each with an icon of its own (on a branch of its own)
- [ ] The owner has tried it and says it is good
- [ ] Release 2.1

## Next, in this order

Each one starts only when the one before is finished and the owner says so.

1. **The map in the threads.** Everything tied together, directly or through something else, is one group, worked out from the threads and never stored. Pick a paper and see what hangs together with it. Also: moving things on a very full board gets smoother.
2. **Graphs and data.** Charts from a table or a CSV file, drawn by Corkboard in the look of the board; a Matplotlib figure that is made again with one click. Decide first which family a graph belongs to.
3. **Claude and other AI agents.** A connector for the Claude desktop app, like the ones for Google Drive or Canva: look at a board, read it, add to it, always with undo. Designed in `superpowers/specs/2026-12-28-connector-design.md`. Last, so that it can use everything above.

More kinds will be added to the five families later. The families themselves stay five unless the owner decides otherwise.

## Needs the owner's yes, every time

- Merging into `main` or `dev`, tagging, releasing
- Adding a dependency, or downloading anything
- Touching real boards (`~/Corkboards`)
- Writing to anybody's calendar
- A new family, a new button in the bar, a new font
- Anything that changes how existing boards look or open

## Decided, and why

| Decision | Because |
|---|---|
| Things are plain data, kinds are classes | undo, saving and sharing are one `JSON.stringify`; behaviour is inherited in one place |
| The thread is the membership | a list beside the threads would sooner or later say something else than the threads |
| Butter paper uses the same editor as diagrams | the small one of its own held it back; its limits (room, pens, no pictures) are what make it butter paper |
| Chiplets never show what is inside a file | the board says what exists and how it belongs together; reading happens in the real program |
| Every file lands as a chiplet first | one thing to expect from every file; the board fills up with what was chosen, not with whole files |
| Corkboard only reads calendars | an address that can only read cannot break anything; writing goes through Google's own page |
| No Python inside | everything has to work on a computer that has nothing else installed |
| Our own small code page instead of Monaco or CodeMirror | a reel is a scrap of code, not a project; it costs nothing until it is written on |

## Known and open

- How fast a change in the owner's own Google calendar reaches the board has not been measured.
- Pages can be torn out of PDFs only. Word files are next; they need something that can draw their pages (`inside` in `src/unpack.mjs` is where they come in).
- Windows: the automatic tests run there, but nobody has used 2.1 on it by hand yet.
- Boards made in 2.1 open in 2.0; what 2.0 does not know is shown there as a plain sheet and kept.
