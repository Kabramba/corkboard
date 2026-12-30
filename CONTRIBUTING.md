# Contributing to Corkboard

Thank you for wanting to help. Corkboard is a small codebase with no framework, so it is quick to find your way around.

## Getting set up

```bash
git clone https://github.com/<your-username>/corkboard.git   # your fork
cd corkboard
npm install
npm start
```

`npm start` builds the interface and opens the app. While you work on the interface, `npm run dev` serves it at http://localhost:5173 with live reload (boards are kept in the browser there, not on disk).

## Where things are

Start with [AGENTS.md](AGENTS.md): one page, written for people as much as for AI agents. Then:

| | |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | the parts, the five families, what is stored, how to add a new kind of thing |
| [docs/FEATURES.md](docs/FEATURES.md) | how each feature is made, with the functions to look for |
| [docs/DESIGN.md](docs/DESIGN.md) | how things look, feel and are worded |
| [docs/AGENDA.md](docs/AGENDA.md) | what is done, what is next, what was decided and why |

In short: `src/main.js` is the board, `src/families/` is what lies on it, every other `src/*.js` is a feature, `src/*.mjs` are rules without a page, and `electron/` is the desktop side.

## Making a change

1. Create a branch: `git checkout -b my-change`.
2. Make the change. Keep to the existing style: plain JavaScript, no new dependencies unless they earn their place.
3. Run `npm test`. It runs the unit tests and then a full end-to-end pass in a throwaway home folder, so your own boards are never touched.
4. If a name, a rule or a look changed, change it in `docs/` too, in the same commit. If something looks different, add a before and after screenshot to the pull request.
5. Open a pull request against `main` and describe what changed and why.

Every pull request is tested automatically. Tagging a version (`v1.2.3`) builds the `.deb` and `.rpm`, installs each on a fresh Ubuntu and Fedora machine, runs the app there, and only then attaches them to a release.

## Good first contributions

- Packages for other systems (AppImage, Flatpak, arm64)
- Multi-select and group move
- Picking a section of a Markdown file instead of the whole file
- Exporting a board as an image or PDF
- Translations

## Reporting bugs

Open an issue and say what you did, what you expected and what happened. The app version (Settings, bottom line) and your distribution help a lot. Never attach a board you would not want public.

## Conduct

Be kind and assume good intent. Harassment or personal attacks are not welcome here.
