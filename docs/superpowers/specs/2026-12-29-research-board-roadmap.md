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
2. **Time.** To-dos (a job with a state and a day), the event and date cards below, and a timeline made of the events and to-dos.
3. **The map in the threads.** Everything tied together, directly or through something else, is one group. Groups are worked out from the threads whenever they are needed and never stored, so they cannot be out of date. For the owner: pick a paper and see what hangs together with it; jump from group to group. For Claude: a way through a board that is full to the brim. Includes keeping crammed boards smooth.
4. **Graphs.** Charts from a table or a CSV file, drawn by Corkboard itself, by hand like everything else on the board, and on every computer. For those who have Python: a figure made by a Matplotlib script, made again with one click. One clear way in for both, which the connector uses too.
5. **The Claude connector** (`2026-12-28-connector-design.md`). Last, so that Claude can use all of the above from the first day.

## The new cards (Cards and Chips)

A right-click on **Title card** in the bar opens a menu with three: title card, event card, date card. The board card is not in it.

![Board card with its menu, event card open and minimised, date card, and the title card menu](2026-12-29-new-cards.jpg)

(Drawn by `art/cards-look.mjs`.)

- **Event card.** Everything a calendar knows about an event: name, day, from and to, place, people, link, reminder, repeats, notes, colour. It shows only what was filled in. A small button in its corner minimises it to a title card with just the date and the name; the same button opens it again.
  - Proposed: pins and threads stay where they are when it is minimised, and it is remembered per card.
  - A calendar file dropped on the board becomes an event card.
- **Date card.** A title card that is a page of a calendar: same paper and lettering as the title card, the month on its red band with two punched holes and one black line under it, the day, and if wanted a note and a countdown ringed in red. No black border and no day of the week. It takes the place of the deadline chiplet.
- **Board card.** The centrepiece and identity of the board. One on every board. One line in one style, the biggest and boldest there is. Behind it, if wanted, a picture at 30% strength; none to begin with. **Every setting of the board is reached by right-clicking this card**, and nowhere else.
  - In that menu: the name, the picture, and room for what comes later. The owner's idea for that: other backgrounds for the board. The four in the picture (cork, dark cork, white cork, felt) are examples.
  - Proposed: every new board starts with its card already pinned up. A board from before gets one the first time it is opened, in the free space above everything else, and nothing on it moves. The card can be moved and resized but not thrown away. Its text is the board's name: change one and the other follows.

## The timeline, events and to-dos

The timeline is made of events and to-dos, and nothing else (owner, 29 Dec). They are real things that can be pointed at, by the owner and by Claude, not marks drawn on a line.

![The timeline with an event, a Google event and two to-dos tied to it](2026-12-29-timeline.jpg)

(Drawn by `art/timeline-look.mjs`.)

- **One thing, seen in several places.** An event or to-do has a name tag of its own that never changes. Its card on the cork, its dot on the timeline and its entry in Google Calendar are the same thing: change the day in one and it moves in the others.
- Events are round, to-dos are square and get their tick when done. A small calendar mark means it is in Google Calendar.
- Proposed: a right-click on the timeline makes a new event or to-do there; it is a real one at once, and dragging it off the line gives it a card on the cork. Tying a card to the timeline puts it on its day.

## Google Calendar and the login

Status: **council held on 29 Dec, waiting for the owner's yes.** The owner wants events and to-dos that they or Claude can add to Google Calendar, and real events from there on the board.

**Proposed: Corkboard never signs in to Google.**

| What | How |
|---|---|
| The owner adds an event | *Add to Google Calendar* opens Google's own page in the browser with everything filled in; the owner presses Save there |
| Claude adds or changes one | Through Claude's own Google Calendar connector, which the owner has already signed in to. Needs the Corkboard connector (step 5) to know the board |
| Real events on the board | The owner pastes the calendar's private address once. Read-only. Corkboard looks again by itself, and keeps the last known state for when there is no internet |

- **The address is kept on the computer, never in a board**, because whoever has it can read the calendar. The same goes for anything secret that may come later. A board holds only its own name tags and a link to the Google event, under a nickname for the calendar (the real name of a calendar can be an email address).
- **No doubles.** What Corkboard sends carries its name tag in the event's notes. When it comes back through the address, it is recognised as the card that is already there. Claude looks for the tag before it adds anything.
- **Google's version counts once an event is there.** The board follows it; changes are made in Google or by Claude. An event that disappears from Google is marked, never thrown away by itself.
- A copied board keeps its links but sends nothing by itself.
- **To-dos** go into the calendar as an all-day entry. Google's own to-do list is a separate thing that Claude's connector cannot reach.

**The council.** Five advisors, one round, all five answered; confidence medium, and higher on what was turned down. All chose: no login in Corkboard now, Claude's connector plus the filled-in page. All would think again for one reason: if Google events must keep themselves up to date without Claude. The private address answers that for reading. On the address they were split: two for it, two against or for later (it is a secret, and Google may be slow to refresh it), one did not say. It is in the proposal because without it no real Google event could stand on the board before step 5.

Turned down: **one login built into the app for everybody** (Google shows a warning and allows 100 people ever, until an inspection that needs a website and can take months; if Google blocks it, it stops for everybody at once) and **the accounts of the computer** (does not exist on Windows). Kept for later: **a login of your own.** Google has a "personal mode": one page to fill in, no warning, no inspection, works only for the person who made it. It is worth adding if the owner wants to change Google events straight from the board.

**Checked:** Google's pages on sign-in, personal mode, unverified apps and the private address; that Claude's connector can add, change and search events, with notes, and has nothing for to-dos. **Not checked:** how long Google takes to show a change at the private address, whether the notes come through there unchanged, and both connectors working together in one chat. The first two are measured before anything is built on them.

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
