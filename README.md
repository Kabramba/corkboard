<p align="center"><img src="docs/banner.png" alt="Corkboard: a pinboard for your desktop that feels like the real thing" width="100%"></p>

<p align="center">
  <a href="https://github.com/Kabramba/corkboard/releases/latest"><img src="https://img.shields.io/github/v/release/Kabramba/corkboard?color=c9493b&label=download" alt="Latest release"></a>
  <a href="https://github.com/Kabramba/corkboard/actions/workflows/ci.yml"><img src="https://github.com/Kabramba/corkboard/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2e8b57" alt="MIT licence"></a>
  <img src="https://img.shields.io/badge/packages-.deb%20%7C%20.rpm%20%7C%20.exe-3f3aa8" alt="deb, rpm and Windows packages">
</p>

**Corkboard** is an endless cork surface for your desktop. Stick notes on it, pin up photos, tear pages out of PDFs, hang a reel of code, and tie things together with yarn. Sketch diagrams, trace over photos, and present it all from the board. Papers tilt, lift and sway when you move them, the way they would on a real board.

It is free, open source, works offline, and keeps your boards as plain folders on your own disk. The only thing it ever goes online for is a calendar, if you add one: Corkboard reads it, never changes it, and keeps its address locked away on your computer, never in a board.

<p align="center"><img src="docs/screenshot.png" alt="A Corkboard with notes, a diagram, a tracing on butter paper over a photo, a PDF page, a code reel and yarn" width="100%"></p>

<p align="center">
  <img src="docs/diagram.jpg" alt="A diagram open in the full window, with the icon packs beside it" width="49%">
  <img src="docs/looks.jpg" alt="Setting up looks: numbered frames on the board and a list with Play" width="49%">
</p>

<p align="center"><img src="docs/cards.jpg" alt="The board card, an event, a date with its countdown, a timeline with to-dos tied to it, and chiplets of files and a project" width="100%"></p>

## Install

**Debian, Ubuntu, Mint, Pop!_OS** (64-bit Intel/AMD):

```bash
wget -O corkboard_amd64.deb https://github.com/Kabramba/corkboard/releases/latest/download/corkboard_amd64.deb
sudo apt install ./corkboard_amd64.deb
```

**Fedora** (64-bit Intel/AMD). RHEL and Rocky should work the same way, but are not tested:

```bash
wget -O corkboard_x86_64.rpm https://github.com/Kabramba/corkboard/releases/latest/download/corkboard_x86_64.rpm
sudo dnf install ./corkboard_x86_64.rpm
```

Corkboard then appears in your applications menu. To remove it: `sudo apt remove corkboard` or `sudo dnf remove corkboard` (your boards are left untouched).

**Windows 10 and 11** (64-bit): download [Corkboard-Setup.exe](https://github.com/Kabramba/corkboard/releases/latest/download/Corkboard-Setup.exe) and open it. It installs for your user only (no administrator needed) and adds Corkboard to the Start menu and desktop. The installer is not code-signed yet, so Windows may show "Windows protected your PC": choose **More info → Run anyway**. Windows 11 with Smart App Control switched on may refuse it altogether. To remove it: Settings → Apps → Installed apps → Corkboard → Uninstall (your boards in `C:\Users\<you>\Corkboards` are left untouched).

**Updating.** Corkboard does not update itself. Quit it (Ctrl+Q, even if it usually waits in the tray), then run the same two commands again, or open the new Windows installer. Your boards and settings stay as they are.

Every release is installed and started on fresh Ubuntu, Fedora and Windows machines before it is published. You can also pick a specific version from the [Releases page](https://github.com/Kabramba/corkboard/releases).

## What you can put on a board

| | |
|---|---|
| **Sticky notes** | Six colours, slightly wavy. They cling to the page they sit on and travel with it. The big one is square; a **mini** is smaller and livelier, and takes any shape, down to a strip with one line on it. |
| **The board card** | Every board's name, in the biggest letters there are. Right-click it for the board's settings: a picture behind the name, and a background of cork, dark cork, white cork or felt. |
| **Title cards** | Index cards with a coloured top edge. |
| **Event and date cards** | Right-click **Title card**. An event holds a time, a place, people, a link and notes, and folds up to its day and name. A date counts down. |
| **Chiplets** | A small label with an icon, a name and a short note, in six colours. A double-click opens what is behind it: a web page, a file, a folder or a project. Icons are symbols, emoji or your own SVG. Right-click **Chiplet** for a web link, a to-do or a timeline. |
| **To-dos** | A box to tick, a state, and a day if you want one. |
| **Timelines** | Tie an event, a date or a to-do to a timeline and it takes its place on its day. Drag a point and the day on its card changes. |
| **Files, folders and projects** | Drop any file: it becomes a small chiplet with an icon for its kind, and a double-click opens the real thing. A project folder opens in your code editor. Right-click a file to take something out of it: pages of a PDF, a function out of your code, a chapter of your notes, a picture. It lands beside the chiplet, tied to it with a thread. |
| **Paper scraps** | Torn-edge paper that renders Markdown the way Obsidian does: headings, lists, checkboxes, tables, callouts, `==highlights==`, `[[links]]`, code blocks. |
| **Equations** | LaTeX, inline with `$…$` and as blocks with `$$`. |
| **Photos** | Paste a screenshot or pick an image with **Photo** and it lands as a glossy print. |
| **PDF pages** | Drop a PDF, right-click it and choose **Tear out pages**, or start from **PDF pages** in the dock. Click the pages you want and they are torn out onto the board. |
| **Code reels** | The page of a code editor, on gray or khaki paper: line numbers, colours while you type, indents and brackets that look after themselves. Right-click **Paper** to get one, or right-click a code file on the board and choose **Add a section to a code reel**: pick a function, or drag over the lines you want. |
| **Diagrams** | Open one and it fills the window: endless paper with [Excalidraw](https://github.com/excalidraw/excalidraw)'s own drawing tools and frames. Close it and it is a sheet on the board again, whether it holds three shapes or five hundred. White, graph or kraft paper. Paste a Mermaid block and it becomes a sheet; drop an `.excalidraw` file, right-click it, and put its drawing on the board. **Save a copy** as a picture or an Excalidraw file. |
| **Icon packs** | 69 hand-drawn icons for systems, flow charts, electronics and structures. Add any `.excalidrawlib` pack, or keep your own shapes as icons. |
| **Butter paper** | See-through tracing paper with the same drawing tools as a diagram, and three pens: black, red and blue. Roll it out over a photo or a page, trace, and the tracing travels along. When it gets too small, **Enlarge** it. |
| **Pins, tape and yarn** | Pin things up, tape papers together so they move as one, and run thread from pin to pin. |
| **Looks** | Frame parts of the board, then play them full screen. The view glides from one to the next. |

Notes come in five typefaces: Inter, Excalifont (hand), Lora (serif), Courier Prime (plain) and JetBrains Mono (code).

## Using it

| To do this | Do this |
|---|---|
| Move around | Drag the cork, or scroll |
| Zoom | Ctrl + scroll, or pinch on a touchpad. Ctrl+0 goes back to 100% |
| Add something | Use the dock at the bottom, paste (Ctrl+V), or drop files onto the board |
| Write | Double-click a paper |
| Draw | Double-click a diagram or butter paper. **Done**, Ctrl+Enter or Esc (press it again if asked) puts it away |
| Use an icon | Open a diagram, press **Icons**, then click one or drag it in |
| Show part of a diagram | Open it, select that part, then choose **Show only what's selected** in the menu at the top left. **Show all** on the board undoes it |
| Trace something | Right-click **Diagram**, pick **Butter paper**, then drag across what you want to trace. **Lift** shows what is underneath |
| Present | **Present**, frame your views with **Add look**, then **Play** (F5). Right and Left move on and back, Esc ends |
| Move a paper | Drag it. Drag the corner handles to resize or rotate |
| Change a pin | Click to recolour, drag to move, right-click to pull it out |
| Tape | Drag the middle to move, drag an end to stretch and turn |
| Join two papers | Stretch a piece of tape from one onto the other |
| Yarn | Pick **Yarn**, then drag from one pin to another. Drag a thread up to tighten it, down to slacken it |
| Shape a mini | Drag its corner. Hold Shift to make its words bigger with it |
| Take something out of a file | Right-click its chiplet: pages, a section of code or text, the picture, the drawing or the events in it |
| Give a chiplet an icon | Click it and choose **Icon**, or right-click it |
| Get more choices | Right-click a paper. A button in the dock with a small corner mark has more behind a right-click too |
| Put something on a timeline | Pick **Yarn** and drag from the card's pin to the timeline's own pin, or right-click the card |
| Add to a timeline | Right-click the line at the day you want |
| Send an event to your calendar | Right-click it: **Add to Google Calendar** opens Google's page, filled in, for you to save. **Save as a calendar file** is for any other calendar. Drop an `.ics` file, right-click it, and put its events on the board |
| Put events from Google Calendar on a board | Right-click **Title card** (or a timeline), **From Google Calendar…**. The first time it shows you where to find your calendar's secret address |
| Pick a day | Click one, or type it: `9 jan`, `friday`, `tomorrow` |
| Rename a board | Double-click its card |
| Undo, redo, duplicate, delete | Ctrl+Z, Ctrl+Shift+Z, Ctrl+D, Delete |
| Switch boards | Click the board name in the top-left corner (Ctrl+O) |
| Settings | Ctrl+, |

## Your boards are just folders

Like an Obsidian vault, every board is an ordinary folder. New ones are created in `~/Corkboards`, and you can open a folder from anywhere, including a synced drive.

```
~/Corkboards/My Corkboard/
├── board.json        every note, position, pin and thread, as readable text
├── board.json.bak    a second copy of the latest save
├── assets/           your photos and PDF pages as .jpg files, and a small picture of each drawing
├── drawings/         diagrams and butter paper as .excalidraw files, with their pictures
├── files/            copies of files, only where you chose to keep one
└── backups/          timestamped snapshots
```

Corkboard is careful with this data:

- **Auto-save.** Every change is saved a moment later, and again when the window closes. What you type in a note is saved while you type.
- **Files stay where they are.** A chiplet is a link. Corkboard never changes, moves or deletes the file behind it, never starts a program, and asks before it opens a link that was not made on your computer.
- **Drawings are saved while you draw,** every few seconds. After a crash, unfinished work is put back on its sheet.
- **It asks before losing anything.** If a board cannot be saved, Corkboard says so before it closes or switches.
- **Crash-proof writes.** Each save goes to a temporary file and is swapped in only once complete.
- **Self-repair.** If `board.json` is ever unreadable, the board is restored from the `.bak` copy or the newest snapshot, and the damaged file is kept.
- **Snapshots.** One at every launch and at most every ten minutes while you work. The newest 60 are kept, plus one per day beyond that.

To back a board up or move it to another computer, copy its folder. Icon packs you add are kept with the app, not in a board.

## Settings

- **Keep running in the system tray.** Closing the window unloads the board and leaves Corkboard waiting in the tray.
- **Start when I log in.**
- **Scroll wheel zooms** instead of moving the board.
- **Use less memory.** Draws without the graphics card: lighter, but less smooth. Takes effect after a restart.
- **New boards are created in** a folder you choose.

Corkboard is built on Electron, so it is not tiny. Measured on a fresh Fedora machine: roughly 350 MB of memory with a new board, 470 MB with photos and a PDF page on it, and 250 MB while waiting in the tray. The first drawing you open adds up to about 100 MB until the board is loaded again. The low-memory mode saves roughly 120 MB. While idle it uses next to no CPU.

## Build it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/Kabramba/corkboard.git
cd corkboard
npm install
npm start        # build and run
npm test         # unit tests, then an end-to-end run of the real app
npm run dist     # build the .deb and .rpm into release/ (the .rpm needs rpmbuild: sudo apt install rpm)
npm run dist:win # on Windows: build the installer into release/
```

## Contributing

Bug reports, ideas and pull requests are all welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to get a change merged, [docs/](docs/ARCHITECTURE.md) how Corkboard is built and how it should look, and [AGENTS.md](AGENTS.md) is where AI agents start. Forks are welcome too: the licence is MIT, so you can take Corkboard in your own direction.

## Built with

[Electron](https://www.electronjs.org), [Vite](https://vite.dev), [marked](https://marked.js.org), [KaTeX](https://katex.org), [highlight.js](https://highlightjs.org), [PDF.js](https://mozilla.github.io/pdf.js/) and [DOMPurify](https://github.com/cure53/DOMPurify). The drawing tools are [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT). The hand font is [Excalifont](https://plus.excalidraw.com/excalifont) from the Excalidraw project; Inter, Lora, Courier Prime and JetBrains Mono come from [Fontsource](https://fontsource.org). The licences are listed in the app under Settings, Licences; those of Electron and Chromium are in the folder Corkboard is installed in.

## Licence

[MIT](LICENSE) © Kabir Raval
