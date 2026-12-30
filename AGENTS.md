# Start here

For anyone, person or AI agent, who is about to change Corkboard. Five minutes with this page saves an hour in the code.

**Corkboard** is a desktop corkboard (Electron, plain JavaScript, no framework) for one person who is deep in one big topic. Ideas, scraps and links to files are laid out on cork, and tied together with threads and tape, so that both the person and an AI can see how things belong together. Finished knowledge goes elsewhere (Obsidian, for one); Corkboard is where it is still being worked out.

## Read this before you change…

| …this | Read |
|---|---|
| anything at all | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): the five families, what is stored, who may call what |
| a feature that exists | [docs/FEATURES.md](docs/FEATURES.md): how each one works, with the functions to look for |
| anything that can be seen | [docs/DESIGN.md](docs/DESIGN.md): the look, the feel, the words. The owner's rules are marked as such |
| what to build next | [docs/AGENDA.md](docs/AGENDA.md): done, now, next, and what needs the owner's yes |
| why something is the way it is | `docs/superpowers/specs/`: the design of each release, with the ways that were not taken |

## The ten rules that are easy to break

1. **Everything on the board belongs to one of five families**: sticky notes, title cards, paper, chiplets, diagrams. A new kind of thing is a class that extends one of them (`src/families/`). Do not build a sixth way.
2. **Things are plain data, kinds are classes.** An item is JSON and goes through `JSON.stringify` at every commit. Never put a class, a function or a DOM node on an item. Methods get the item handed to them.
3. **Hold on to an `id`, not to an item.** Undo replaces every item. After an `await`, a dialog or a timer, get it again with `board.byId(id)`, and expect nothing.
4. **After a change: `refresh(it)`, then `commit()`.** What the machine writes by itself (a picture made again, a calendar that changed) goes through `amend()` instead, so it never becomes a step of undo.
5. **The names in a board's file never change** (`sticky, mini, card, scrap, code, photo, pdf, drawing, file, folder, chiplet, task, timeline, event, date, board`). Boards from 1.2 still open, and boards from a newer Corkboard are left as they are.
6. **A thread always runs between two pins**, and *the thread is the membership*: a card is on a timeline because a thread ties it there, and nothing else is stored about it.
7. **Smoked glass is for the app, paper is for the board.** Menus, the bar and buttons are glass. Nothing on the cork ever is.
8. **A board is a file from somewhere.** Whatever comes out of it is checked (`mend`) and escaped (`esc`, `colour`, `iconOf`) before it reaches the page. One damaged item must never stop the rest.
9. **Only `src/room.js` and `src/studio.js` know Excalidraw**, and they are loaded when first needed. Only `electron/links.js` opens files. Only `electron/calendars.js` knows a calendar's address, and it never gives it out.
10. **The bar at the bottom stays short.** A new special kind goes behind a right-click on the plain one.

## Working here

```bash
npm install
npm run try         # builds, and opens the app with boards of its own (~/Corkboards-preview)
npm run test:unit   # a second: everything without a page
npm test            # some minutes: the real app, driven by mouse and keyboard, in a throwaway home folder
```

- `npm run try` brings an open preview to the front instead of starting the new build. Quit the old one first (Ctrl+Q).
- To try one thing by hand from a script, use `app()` in `scripts/drive.mjs`: it starts the app with a board you give it, clicks, drags, types and takes pictures. `a.behind('chiplet', 'To-do')` is a right-click on a button of the bar and a choice from its menu.
- Test what you changed. Run the whole of `npm test` once, before the work is handed over.
- Never touch `~/Corkboards`: those are someone's real boards.
- `main` is what is released. Work happens on a branch; merging, tagging and releasing are the owner's to decide.
- **Change the documents in the same commit as the code.** A name in `docs/` that is no longer in `src/` is a bug.

## Style

Plain modern JavaScript. Lines are long and files are short; a function does one thing and is named after it. Comments say *why*, in plain English, and never repeat the code. No new dependency without asking the owner first.
