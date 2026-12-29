# Corkboard as a research board: what it is for, and the steps

Status: **ideas collected 29 Dec 2026, order proposed, waiting for the owner.** New ideas go under "Not placed yet" until they have a step. Each step gets its own short design and its own yes.

## What it is for

The place where the ideas and thoughts of a project are laid out while someone is deep in one big topic. Mostly research, for people and for Claude alike. Scraps, not finished knowledge: a tool like Obsidian is for that. It holds copies of documents, or links to them, next to the thoughts about them.

**It has failed if** putting something on the board takes thought, if a crammed board gets slow or impossible to find your way in, or if it starts to feel like an office program.

## One rule for the look

**Glass is the app. Paper is the board.** Smoked glass is only for menus, the bar and buttons. Everything that lies on the cork is paper, drawn by hand the way Excalidraw draws: pencil lines, hatching, the hand font. Chiplets are therefore things one would find on a real corkboard: a slip of paper for a file, a kraft folder for a project, an index card for a task, a page torn off a calendar for a deadline, a taped-up strip for a timeline, graph paper for a graph. They take pins, tape and threads like every other paper.

![The chiplets, drawn on a throwaway board](2026-12-29-chiplets-look.jpg)

(Drawn by `art/chiplets-look.mjs`. A first version with glass chiplets was turned down by the owner.)

## The steps

1. **Files and projects.** A small chiplet that says "this exists", tied with threads, opened with a double-click in the program the owner uses. No preview of what is inside. Word, PowerPoint, Excel, MATLAB, CAD, archives, anything. A project folder opens in the file manager, or in a code editor when that is chosen.
2. **Time.** Tasks (a job with a state and a day), deadlines (a countdown) and a timeline. They know each other: tie a task or a deadline to a timeline and it stands there on its day.
3. **The map in the threads.** Everything tied together, directly or through something else, is one group. Groups are worked out from the threads whenever they are needed and never stored, so they cannot be out of date. For the owner: pick a paper and see what hangs together with it; jump from group to group. For Claude: a way through a board that is full to the brim. Includes keeping crammed boards smooth.
4. **Graphs.** Charts from a table or a CSV file, drawn by Corkboard itself, by hand like everything else on the board, and on every computer. For those who have Python: a figure made by a Matplotlib script, made again with one click. One clear way in for both, which the connector uses too.
5. **The Claude connector** (`2026-12-28-connector-design.md`). Last, so that Claude can use all of the above from the first day.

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
