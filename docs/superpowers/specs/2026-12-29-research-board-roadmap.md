# Corkboard as a research board: what it is for, and the steps

Status: **order approved by the owner, 29 Dec 2026.** Steps 1 and 2 and the new cards come out together as one update, named by the owner: **Cards and Chips**. New ideas go under "Not placed yet" until they have a step. Each step gets its own short design and its own yes.

## What it is for

The place where the ideas and thoughts of a project are laid out while someone is deep in one big topic. Mostly research, for people and for Claude alike. Scraps, not finished knowledge: a tool like Obsidian is for that. It holds copies of documents, or links to them, next to the thoughts about them.

**It has failed if** putting something on the board takes thought, if a crammed board gets slow or impossible to find your way in, or if it starts to feel like an office program.

## One rule for the look

**Glass is the app. Paper is the board.** Smoked glass is only for menus, the bar and buttons. Everything that lies on the cork is paper, somewhere between Excalidraw and real paper: warm and half flat like the logos in the bar, with the hand font, but not as sketchy as Excalidraw itself. Chiplets still look like chiplets: small, rounded, all of one family, the timeline included. They take pins, tape and threads like every other paper.

Chosen by the owner on 29 Dec from three looks: A cut paper (layers with a soft shadow, no lines), B sticker (smooth ink line, flat colour, white cut-out edge), C print (pencil line, colour slightly off).

| Chiplet | Look |
|---|---|
| Files | between A and B: layered paper with a thin brown line and a thin white edge |
| Folders and projects | A, exactly |
| To-dos | B, exactly |
| Timeline | between B and C: white edge, pencil line, colour a touch off |

![The chiplets in the chosen looks](2026-12-29-chiplets.jpg)

(Drawn by `art/chiplets-look.mjs`.) Turned down: glass chiplets; chiplets as full Excalidraw sketches with hatching.

## The steps

1. **Files and projects.** A small chiplet that says "this exists", tied with threads, opened with a double-click in the program the owner uses. No preview of what is inside. Word, PowerPoint, Excel, MATLAB, CAD, archives, anything. A project folder opens in the file manager, or in a code editor when that is chosen.
2. **Time.** Tasks (a job with a state and a day), the event and date cards below, and a timeline. They know each other: tie one of them to a timeline and it stands there on its day.
3. **The map in the threads.** Everything tied together, directly or through something else, is one group. Groups are worked out from the threads whenever they are needed and never stored, so they cannot be out of date. For the owner: pick a paper and see what hangs together with it; jump from group to group. For Claude: a way through a board that is full to the brim. Includes keeping crammed boards smooth.
4. **Graphs.** Charts from a table or a CSV file, drawn by Corkboard itself, by hand like everything else on the board, and on every computer. For those who have Python: a figure made by a Matplotlib script, made again with one click. One clear way in for both, which the connector uses too.
5. **The Claude connector** (`2026-12-28-connector-design.md`). Last, so that Claude can use all of the above from the first day.

## The new cards (Cards and Chips)

A right-click on **Title card** in the bar opens a menu with three: title card, event card, date card. The board card is not in it.

![Board card with its menu, event card open and minimised, date card, and the title card menu](2026-12-29-new-cards.jpg)

(Drawn by `art/cards-look.mjs`.)

- **Event card.** Everything a calendar knows about an event: name, day, from and to, place, people, link, reminder, repeats, notes, colour. It shows only what was filled in. A small button in its corner minimises it to a title card with just the date and the name; the same button opens it again.
  - Proposed: pins and threads stay where they are when it is minimised, and it is remembered per card.
  - Proposed: a calendar file dropped on the board becomes an event card, and a card can be sent to a calendar: Google Calendar opens with everything filled in, any other gets a calendar file. No account and no sign-in. Keeping both sides the same by itself would need a sign-in and is not part of this.
- **Date card.** A page of a calendar, in the hand font: month on red, two punched holes, black border, the day, and if wanted a note and a countdown ringed in red. No day of the week. It takes the place of the deadline chiplet.
- **Board card.** The centrepiece and identity of the board. One on every board. One line in one style, the biggest and boldest there is. Behind it, if wanted, a picture at 30% strength; none to begin with. **Every setting of the board is reached by right-clicking this card**, and nowhere else.
  - In that menu: the name, the picture, and room for what comes later. The owner's idea for that: other backgrounds for the board. The four in the picture (cork, dark cork, white cork, felt) are examples.
  - Proposed: every new board starts with its card already pinned up. A board from before gets one the first time it is opened, in the free space above everything else, and nothing on it moves. The card can be moved and resized but not thrown away. Its text is the board's name: change one and the other follows.

## Found while looking

- A Word file dropped on the board today becomes a code reel full of gibberish. The same goes for every file that is not text, a picture or a PDF.
- Sliding over a board stays at 60 frames a second with 1,000 papers and 600 threads. Dragging a paper does not: about 12 frames a second with 400 papers and 240 threads in sight. Every thread is drawn again on every movement, also those that did not move.
- Corkboard 2.0 keeps kinds of papers it does not know and shows "Made by a newer Corkboard", so boards with chiplets can be opened in 2.0 without losing them.

## Step 1 in short

- **Link or copy.** A dropped file is linked: the chiplet always opens the real, current file. *Keep a copy* puts one in the board's own folder, so that it travels with the board. A link that no longer leads anywhere says so and offers *Find it*.
- **How it gets there.** Drop it, paste it, or **File** in the bar. A folder that is dropped becomes a project chiplet. Pictures, PDFs and text land as they do today; for those the paper bar gets *Turn into a chiplet*.
- **Opening.** Double-click opens the file in the computer's own choice of program; *Open with…* changes that for this chiplet or for all of its kind. A folder opens in the file manager; Corkboard offers the code editors it finds on the computer.
- **Safety.** A program or script is never started by a double-click, only shown in its folder. On a board from someone else, links are asked about the first time.
- **Ways to build it that were considered:** always copying (safe, but the board then holds yesterday's draft), only linking (breaks when a board moves to another computer), and both with linking first (proposed).

## Not placed yet

Nothing at the moment.
