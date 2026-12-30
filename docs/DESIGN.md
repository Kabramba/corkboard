# Look, feel and words

The design language of Corkboard. Lines marked **●** are the owner's own rules: they are not up for discussion while building something else.

## The idea

**● The app is smoked glass. The board is paper.** Whatever belongs to the app (the bar, menus, buttons) is dark, warm, slightly see-through glass that floats above. Whatever lies on the cork is paper: something between Excalidraw's hand-drawn calm and real stationery. Nothing on the cork is ever glass, and no menu is ever paper. The one light thing of the app is the big sheet in the middle of the window, with the pages of a PDF, the lines of a file or the settings on it: that is for reading, and the board is dark behind it.

**● Clean, minimal, calm.** When in doubt, leave it out. One line instead of two, one shape instead of a pattern, no movement for its own sake.

Everything on the cork should look as if it came out of the same drawer. A new kind of thing that needs its own palette, its own shadow or its own font is not finished.

## The board

| | |
|---|---|
| Cork | warm brown, fine grain. Also dark cork, white cork and felt; **●** the felt is fuzzy and full of fibres |
| Light | from the upper left. Shadows are short, warm brown, never black |
| Angle | new things land slightly crooked (`tilt`): notes up to 3°, chiplets and cards about 1.5°, butter paper not at all |
| Movement | things lift, sway a little and settle. Under a tenth of a second for anything that answers a click |
| Edges | torn paper is torn by `torn()`, cut paper waves a little, chiplets are round, cards are straight |

## The colours

Two sets of six do most of the work: soft ones for paper, strong ones for what holds it together.

### Six for paper: stickies, minis, chiplets

**● Sticky notes, minis and chiplets share six colours: yellow, pink, blue, green, orange and purple.** Each of the three has its own shade of them, so a board looks like one set and every kind is still told apart at a glance: minis are the liveliest, stickies in the middle, chiplets the palest.

| | Yellow | Pink | Blue | Green | Orange | Purple |
|---|---|---|---|---|---|---|
| **Mini** | `#fbe633` | `#ff9bb7` | `#7adaf9` | `#96ea88` | `#ffb556` | `#cba9ff` |
| **Sticky** | `#fdf08a` | `#ffb3c7` | `#a9e2f5` | `#b9eeb0` | `#ffc98a` | `#d9c2ff` |
| **Chiplet** | `#fff6e3` | `#ffdde5` | `#dbecfc` | `#dcf2d4` | `#ffdfbd` | `#e8dcff` |

They are kept in one place, `HUES` in `src/hues.mjs`. A new kind that should belong to this set gets a column there, in the same order, not colours of its own. **● Title cards have a set of their own**, and so do the three pens of butter paper.

### Six for pins and threads

**● Pins and threads share six colours: red, yellow, blue, green, white and black.** They are strong and solid, like plastic pins and wool, so that they stand out on every paper and on every background.

| | Red | Yellow | Blue | Green | White | Black |
|---|---|---|---|---|---|---|
| **Pin** | `#d7352a` | `#f2b01e` | `#2f7de1` | `#1f9d57` | `#f4f1ea` | `#2a2a2e` |
| **Thread** | `#d7352a` | `#f2b01e` | `#2f6fd1` | `#1f9d57` | `#f4f1ea` | `#2a2a2e` |

Only the blue differs: a thread is thin, so its blue is a little deeper.

- **Where they come from.** A new pin on a paper has any of the six, and a click on it goes to the next. A thread that is pulled by hand starts red and gets another colour from the bar.
- **Where they mean something.** A to-do's pin says how far it is: white is to do, yellow is doing, green is done. An event or date card is coloured in five of them (green, blue, red, yellow, black), and its pin matches. A thread to a timeline takes the colour of its card's pin, and follows when the card gets another colour or state.
- **In the code** they are `PINS` and `YARNS` in `src/main.js`. A board stores a pin's colour as its *place in the list*, and a thread's as the colour itself. So the order of `PINS` must never change, and a new one goes at the end. `YARNS` has another order (red, blue, green, yellow, white, black); `THREAD` in `src/cards.js` leads from one to the other.

## The families

### Sticky notes
One flat colour, hand font, right and lower edge slightly wavy. **●** The big sticky stays as it is: always square, as big as wanted, and only taller when a long text needs it. **●** A mini may have any shape, down to one line of text, but is never wider or higher than 80 % of a new sticky (176 of 220). What does not fit gets smaller letters, not a bigger mini.

### Title cards
**●** Firm white card with dark, bold serif. A coloured band on top. **● A date card has one black line, not two**, and two punched holes. **●** It never squashes or breaks a word. The board card has the biggest and boldest letters there are; a picture behind it is at 30 % strength.

### Paper
Cream, torn on all sides, *Inter* for reading. **●** Papers are fine as they are.

**Code reels** are the page of a code editor and nothing around it: **●** no files, no tabs, no side panels. **●** Two themes, both light and paper-like: **Gray** and **Khaki**. **●** No stripes.

| | Gray | Khaki | Used for |
|---|---|---|---|
| page | `#f2f2f0` | `#f4ead0` | one flat colour, no separate column for the numbers |
| `--ink` | `#4b585f` | `#47545a` | everything else |
| `--store`, bold | `#3c4b50` | `#39464c` | words that build: `class`, `def`, `const`, `float` |
| `--flow` | `#657400` | `#606e00` | words that steer: `return`, `if`, `import`, `#include` |
| `--str` | `#1f7972` | `#1e746d` | strings |
| `--num` | `#c72c77` | `#bf2a72` | numbers |
| `--fun` | `#1f72ac` | `#1e6da5` | names of functions and properties |
| `--typ` | `#bc4614` | `#b54314` | names of classes |
| `--com`, slanted | `#637171` | `#5e6c6c` | comments |
| `--dim` | `#237791` | `#21738c` | line numbers |

They come from *Solarized Light*, which the owner uses, darkened until each reads at 4.5 : 1 or better on its page. Keep that when one is changed.

### Chiplets
**●** Icon, small name, note of at most 40 letters. A rounded sticker with a thin white rim; how thick is `--rim`: 2.5 px on files and plain ones, 4 on timelines, 5 on to-dos, none on folders. **●** All of them have the six colours, in their palest shade; yellow, almost cream, to begin with.

- The name is in **Plain** (*Courier Prime*, bold; to begin with) or **Mono** (*JetBrains Mono*). The note is in the hand font, one shade lighter.
- **●** Chiplets never show what is inside a file. They say that it exists.
- Symbols are 24 × 24, one line of about 1.5, round ends, no fill, brown `#6a5746`.
- State colours are the same everywhere: to do white, doing yellow, done green. Pin, thread and point of a to-do carry them too.

#### File icons

**● The normal, well-known icon of each program or format, redrawn by hand.** Not a clever new idea in its place. **● Close relatives share one**: 190 icons for about 360 endings.

- **The figure is large and does the work.** Two to four flat colours, up to about ten shapes, no outlines, no gradients. `wonk` in `src/emblems/kit.mjs` cuts every line a little crooked, so all of them come from one hand.
- **● What it lies on says which of the ten types it is**, quietly, in as few colours as possible:

| Type | Lies on |
|---|---|
| Source code | a plain page |
| Text | the same page with a folded corner |
| Images | a print with a wide white border |
| Page-renders | a loose, slightly wavy pile of pages |
| Creative | nothing: the icon stands by itself, larger |
| Block | a soft, light grey square |
| Data | a white square with a faint dark line of shadow |
| Diagram | a white square; **●** this type is for Excalidraw only |
| Binaries | a white square with faint machine code, its corners hardly round |
| Unknown | a dashed square with a question mark |

- What would fill its whole square is drawn a little smaller (`less`), so that there is white around it. Not on creative files.
- The tag with the ending covers the lower left. Nothing that matters is drawn there.
- **● Turned down:** clever pictures instead of the known icon, a paper sheet behind everything, colourful or detailed backgrounds, thick black borders.

### Diagrams
A diagram is a sheet of white, graph or kraft paper. **● Butter paper is see-through: what lies under it must be clearly readable.** A breath of warm colour, slightly uneven edges, smooth in the middle, **●** no wrinkles, no texture. Its pens are Black `#1e1e1e`, Red `#e03131`, Blue `#1971c2`.

## The app

- **The bar has ten buttons and stays that way.** **●** Special kinds are behind a right-click on the plain one, which then has a small mark in its corner.
- **Icons in the bar** follow the first four (sticky, mini, title card, paper): **●** flat paper, one plain shape, a soft shadow. No outlines, nothing playful, nothing that moves under the pointer.
- **The bar over a chosen thing** has at most: font, size, one or two buttons of its own, colours, + Pin, + Tape, Copy, Remove. Its words never wrap. What does not fit goes into the right-click menu.
- **Glass** is `--glass`, `--frost` and `--rim` in `src/style.css`, with cream writing `#f3ece2`. In low-memory mode it is solid. Red (`--red`) is for *Done* and *Enlarge* only.
- **In the drawing room** Excalidraw keeps its own layout; only its colours are ours (`src/room.css`).

## How it behaves

- **Double-click opens or writes. Right-click offers the rest. Dragging moves.** The same for everything.
- **● Threads always run between two pins.** A thread can end nowhere else.
- What is written is kept when the cursor leaves it. Escape never throws writing away without a trace.
- **● Nothing disappears by itself.** A chiplet, to-do or event that is left blank stays where it is and says faintly what goes there (`said` in `src/families/item.js`), so that its owner can fetch the words from somewhere else. What is missing or gone is marked and stays. Only Delete, *Remove* and Ctrl+Z take something off the board.
- One thing the owner did is one step of undo.
- A question is asked only before something is lost or opened that was not made here. Everything else just happens, with a short line at the top when it needs saying.
- Touchpads scroll the way they do everywhere else on the computer.

## Letters

**● Five fonts, and no other on the board:**

| Name in the app | Font | For |
|---|---|---|
| Sans | Inter | reading, papers, the app itself |
| Hand | Excalifont | stickies, notes on chiplets, to-dos |
| Serif | Lora | title cards, events, dates |
| Plain | Courier Prime | names of chiplets |
| Mono | JetBrains Mono | code, names of code files |

## Words

Plain English for someone who uses the app and does not build it. Short. Say what happens, not how: *"This file is not where it was"*, never *"ENOENT"*. Buttons are verbs or names, menus start with a capital and end in `…` when they ask something more. No exclamation marks, no "please", no "oops". Say what is safe: *"Nothing was changed."*

## Before showing something new

- [ ] Would it look at home beside a sticky, a title card, a chiplet and a torn scrap?
- [ ] Is it readable at 60 % zoom, and on dark cork, white cork and felt?
- [ ] Does it survive its longest word, no word at all, and being made as small as it goes?
- [ ] Has the bar stayed as short as it was?
- [ ] Is there one line, shadow or colour that could go?
