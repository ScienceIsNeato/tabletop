# Tabletop

The virtual table that board-game prototypes stand on, shared as an npm package. Each game is its own repo and
installs a tagged version of this one:

```json
"dependencies": { "tabletop": "github:ScienceIsNeato/tabletop#v1.0.0" }
```

It's used by [Can't Save Them All](https://github.com/ScienceIsNeato/cant-save-them-all) and
[P(DOOM)](https://github.com/ScienceIsNeato/pdoom).

## What's in it

Plain browser scripts and stylesheets, no build step. A page loads them with `<script>` and `<link>` tags, and
a game's build copies them into its own folder (as `kit/`), so the built game stands alone.

| File              | What it is                                                                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tabletop.css`    | The table: a wooden slab in a plain room, in real millimetres (`--mm`), the board in the middle, a seat on each side and the shared pieces in the corners               |
| `kit.css`         | The page furniture every game shares: buttons, panels, dialogs                                                                                                          |
| `panzoom.js`      | The window onto the table: wheel or pinch to zoom, drag to pan, Fit, close-ups. Fingers too, for a game that asks (`touch: true`), with a `home` piece a phone opens on |
| `tilt.js`         | The dial that leans the table back                                                                                                                                      |
| `rng.js`          | Seeded dice, so a game replays exactly                                                                                                                                  |
| `runner.js`       | Runs the bots' moves at a watchable pace                                                                                                                                |
| `store.js`        | Autosave and undo                                                                                                                                                       |
| `dom.js`          | Small helpers for the page                                                                                                                                              |
| `art/`            | The table's oak                                                                                                                                                         |
| `testing/page.js` | Loads a game's real page into Jest's simulated browser for its screen tests                                                                                             |

## Changing it

```bash
npm install
```

```bash
npm test
```

```bash
npm run lint
```

A change goes out as a new version: bump `version` in `package.json`, tag it (`v1.1.0`), push the tag, then
move each game's dependency to the new tag when it's ready for it.
