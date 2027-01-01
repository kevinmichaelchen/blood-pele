# blood-pele

A Mermaid-to-SVG renderer written from scratch in [Blood](https://blood-lang.org). It aims to match [Pele](https://github.com/obsidianmd/pele)'s features, fix the bugs Pele never got to, and run faster.

**Status:** the command-line tool draws all 33 of Pele's diagram types. So does the browser viewer, which adds zoom and pan. PNG export and some extras are not built yet. See the [plan](docs/architecture.md).

```sh
mise use github:kevinmichaelchen/blood-pele   # or download from the releases page
pele diagram.mmd -o diagram.svg
```

To build it yourself: `blood build cli.main --release -o ./pele`. `./release.sh VERSION` builds the archives for every platform.

| Option | Effect |
|---|---|
| `-o FILE` | Write to a file instead of standard output |
| `--width PX` | Fit the drawing to this width |
| `--theme light\|dark\|css` | Fixed colours, or CSS variables the page can set (default) |
| `--icons PACK.json` | Draw icons from this [Iconify](https://iconify.design) pack. Can be given more than once |
| `--check` | Also report drawing faults such as overlaps and overflowing text |

Arrows can move, with Mermaid's own syntax, in flowcharts, swimlanes and use case diagrams:

```
flowchart LR
  A e1@--> B
  e1@{ animate: true }
```

`animation: fast` and `animation: slow` set the speed. The movement is CSS inside the SVG, so it needs no script, and it stops for readers who ask their system for less motion.

Flowcharts, swimlanes and architecture diagrams can show icons:

```
flowchart LR
  api@{ icon: "logos:go", label: "API" } --> db@{ icon: "logos:postgresql", form: "rounded", label: "Orders" }
```

```sh
npm pack @iconify-json/logos && tar xzf iconify-json-logos-*.tgz   # package/icons.json
./pele diagram.mmd --icons package/icons.json -o diagram.svg
```

No icons are built in, and nothing is downloaded while drawing. `form` is `square`, `rounded` or `circle`; `h` sets the height, and `pos: "t"` puts the label on top. An icon that is not in the packs is drawn as a crossed box and named on standard error. Packs have their own licences, and logos are often trademarks. The browser viewer cannot take packs yet.

## In a page

```sh
brew install llvm lld   # once
web/build.sh            # writes dist/: pele.js, pele.wasm and a demo page
python3 -m http.server -d dist
```

```js
import { mount } from './pele.js';

const viewer = await mount(element, text, { align: 'center' });
viewer.update(newText);
```

| Option of `mount` | Effect |
|---|---|
| `zoom` | `false` for none, or an object: `max` (3), `always`, `drag` (before zooming too), `wheel` (`'modifier'`, `'always'`, `'never'`), `controls`, `labels` |
| `view` | Where to start: a `viewer.view` saved earlier |
| `align` | `'left'`, `'center'` or `'right'`, when the drawing is narrower than the page |
| `width`, `fontSize`, `padding`, `colors`, `today` | As for `render(text, options)`, which returns SVG text |
| `onRender`, `onView`, `onError` | Called after a drawing, a move and a fault |

A viewer has `update`, `view`, `setView`, `zoomTo`, `zoomBy`, `reset`, `refresh`, `destroy`, `svg` and `error`. Pinch, Ctrl or ⌘ with the wheel, double click and `+` `-` `0` all zoom. The page sets colours and fonts with `--pele-*` variables; the demo page shows a dark theme.

- [Architecture and plan](docs/architecture.md)
- [What each diagram type must do](docs/parity.md)
- [What people report about Pele](docs/research/pele-issues.md)

## Licence

[MIT](LICENSE). Parts based on other projects are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
