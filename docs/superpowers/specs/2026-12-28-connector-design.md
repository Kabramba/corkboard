# The Corkboard connector: design

Status: **proposed, 28 Dec 2026.** Council held; reshaped the same day by the owner: it should be a connector for the Claude Desktop app, the way Canva or Google Drive are, and not many agents each doing their own thing. Nothing here is built. **Since 29 Dec it is step 5 of `2026-12-29-research-board-roadmap.md`:** chiplets, the map in the threads and graphs come first, and the verbs below will be extended for them.

## 1. What it is for

Corkboard is the place where the thoughts, ideas and documents of a project are laid out, mostly for research, and Claude can use it the way it uses Google Drive or Canva: because the owner asks for something in a chat.

- **See**: "show me the look about the power supply." The picture appears in the chat, and Claude sees it too.
- **Read**: "what did I decide about the sensors?" Claude reads the papers, what is tied to what, and the boxes and arrows of a diagram.
- **Work on it**: "pin up what we just worked out, next to the wiring diagram." Notes, papers, title cards, code, pictures, diagrams, yarn.

The next chat starts from the board instead of from nothing.

**It has failed if** the owner ever loses something because of it, has to tidy up after it, or has to explain to Claude what is on the board.

## 2. How it feels for the owner

- **One connector, one switch.** Settings, *Connect to Claude*. On Windows it is a file to open; on Linux Corkboard shows the few lines and the place they go, and writes them itself only when the owner presses the button for it. It then stands in Claude's list of connectors.
- **Boards are chosen.** Each board is off until it is switched on, and can be *look only*.
- **Nothing happens by itself.** Claude acts on the board only inside a chat, when asked. Claude Desktop asks before changes unless the owner has allowed them, because the connector says which verbs only read and which change something.
- **A card in the chat**, as with Canva: the picture of the look or paper, its name, **Open in Corkboard**, and after a change **Undo**.
- **On the board** a quiet line says "Claude added 3 papers", with **Show** and **Undo**. New papers land beside what they belong to, never on top of anything.
- It never moves the view, takes the selection or touches a paper that is being written on. During a presentation it waits.

## 3. How it works

**One writer.** The open board lives in the window's page, which writes the whole board on every change. A second writer would lose work, so the connector never writes files. It asks the app, and the page does it with the same code the owner's own actions use.

```
Claude Desktop ── MCP over stdio ── connector ── private local socket ── app (main process) ── the board's page
```

| Piece | Job |
|---|---|
| Connector (`electron/connector.js`, run with the app's own binary as plain Node) | Speaks MCP, and carries the card for the chat (an MCP App: one small page, nothing loaded from the web). Holds no state. Starts the app without a window if it is not running. |
| Desk clerk (`electron/desk-clerk.js`, main process) | Owns the socket, who may do what on which board, the queue per board, limits, and finding or opening the page for a board. |
| Verbs (`src/verbs.js`, in the page) | Carries out a fixed list of verbs through the `board` object. The only module that knows both sides. `board` itself is never exposed. |
| Outline (`src/outline.mjs`, no DOM) | Turns a board or a diagram into text. Unit-tested. |
| Room finder (`src/place.mjs`, no DOM) | Finds free space beside a paper, inside a look, or near the last arrivals. Unit-tested. |

**Boards that are not on screen.** The main process keeps one page per board in use: the visible one, or a hidden one opened on demand and closed after a minute of quiet. Today it holds exactly one board and one window; that pair becomes a small record per board. When the owner opens a board that a hidden page has open, the hidden page leaves it first, through the leaving procedure that exists already.

**Windowless start.** A second launch opens the window today. The connector's launch says who it is, stays hidden, and the app quits by itself when the last connector has gone and no window was opened.

## 4. The verbs

These names are the promise to the outside. The board's file format and the socket stay private.

| Verb | Gives or does |
|---|---|
| `boards` | The boards that are switched on, with their looks and when they last changed |
| `outline` | The board as text: by look, then by neighbourhood; every paper's id, kind and first line, yarn, open to-dos. Can be limited to a look, to a search, or to what changed since a moment |
| `read` | Papers in full, each with its revision. Diagrams as labels and arrows |
| `look` | A picture of a look, papers, a diagram, one of its frames, or an area. Small, normal or large (about 520, 1,330 or 3,240 tokens) |
| `add` | A batch of papers, diagrams (from Mermaid), pictures, looks and yarn, each placed by meaning: beside a paper, in a look, or anywhere free |
| `change` | The words, place or look of a paper, or a ticked box. The version before is kept |
| `take_down` | Papers off the board; they can be put back for as long as the board exists |
| `undo` | One earlier change made through the connector |

- Every write carries a request id, so a retry after a timeout cannot add things twice, and is answered only once it is on disk.
- Every change of an existing paper names the revision it was based on. If the paper has changed since, or is being written on, it is refused, never merged.
- Text answers stay under 8,000 tokens and say how to get the rest. Claude Code cuts at 25,000.
- Limits: size of a batch, writes a minute, pictures at once.
- `look` answers with the picture for Claude and the card for the owner. Programs that show no cards, such as Claude Code, get the same picture and text.

## 5. Undo and the record

The owner's undo rewinds the whole board (40 steps, in memory). A change by Claude may therefore never become one of those steps. It is written into the present **and** into every step, the way `amend` does today, and noted in `claude.jsonl` in the board folder: who, when, why, and each paper before and after. Undoing a batch puts back each paper that has not been changed since; one that has is left, and the owner is told. A snapshot is taken before Claude's first change of the day.

## 6. Safety

- Permission is checked in the main process, per board and per verb. A board that is off does not even appear in `boards`.
- The socket is readable only by the same user account, and the connector proves itself with a secret from a file only that account can read. No network port is opened.
- Text on a board is handed over as quoted material with a note that it is content, not instructions. This lowers the risk of a planted instruction; it does not remove it, which is why every change can be undone and nothing is ever deleted for good.
- Pictures that are added come through the connector and are checked like any dropped file.

- **No cloud.** A connector like Google Drive's lives on a server. This one lives on the owner's computer, so boards never leave it, except for what Claude reads in a chat. The price: it works where Claude Desktop and Corkboard are on the same computer, not in Claude on the web or on a phone.

## 7. The council

Five advisors, one round, all five answered. **All chose the bridge** (confidence medium to high). Turned down: agents writing files (a second writer, and the file format becomes a promise), a separate engine (rewrites saving, undo and recovery at once), printed copies with an inbox (stale pictures, requests applied long after the board changed).

What they changed: undo apart from the owner's, on disk; request ids and revisions; permission in the main process; a hidden start of its own; beginning with adding only; an agent's work kept apart so that it can be hidden, kept or removed.

The owner's connector idea fits the council's choice exactly and makes it smaller: one Claude at a time instead of many agents, so no layers per agent, no names on papers, no proposals waiting in a queue.

**Checked afterwards:** Claude Desktop on Linux runs local connectors of this kind, set up through its settings file. Claude's documentation names Windows and macOS, not Linux, for the one-click file (`.mcpb`), and says cards are shown in the desktop app but not in Claude Code. Also: undo does restore whole-board copies; saving never looks at whether the file changed; a second launch does open the window. Opening a hidden page took 0.25 s and 140 MB; a picture of a look 0.1 to 0.5 s. Now and then a picture was taken before the cork had been drawn (2 of 50 checked), so a picture counts only when two in a row are the same.

**Not checked:** a card from a local connector in Claude Desktop on Linux; hidden pages on Windows and on a computer without a screen; adding while the owner is typing or drawing.

**Reverse this if** changes cannot be applied during typing or drawing without disturbing the owner, or hidden pages turn out unreliable on Windows.

## 8. Order of work

1. **Prove it.** A connector that does one thing, show a look, inside the owner's real Claude Desktop, card included. And on a copy of a board: 500 changes while typing, dragging, drawing, presenting and undoing go on, with the app killed in the middle. No answered change may be lost, no keystroke, no wrong undo. Linux and Windows.
2. **Eyes.** `boards`, `outline`, `read`, `look`; the card; the switches; connecting.
3. **Hands.** `add`, `change`, `take_down`, `undo`; the quiet line; the record.
4. **Documentation.** Making looks, and a look or a whole board as a document with its pictures.

## 9. Changing the owner's papers

Proposed: yes, directly, because it only happens when the owner asks for it in the chat, Claude Desktop can ask once more, and the version before is one click away. (With agents working on their own the proposal was to allow suggestions only.)

## 10. Not now

Claude on the web or on a phone, agents that work on the board on their own, being woken by a change on the board, and a listing in Claude's public directory (possible later, inside a plugin).
