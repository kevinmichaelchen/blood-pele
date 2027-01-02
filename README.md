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

## Examples

One drawing of each type. The names link to the source, and `examples/draw.sh` draws them all again.

<table>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/agentflow.mmd"><b>Agent flow</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/agentflow-dark.svg"><img src="examples/agentflow.svg" alt="Agent flow example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/architecture.mmd"><b>Architecture</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/architecture-dark.svg"><img src="examples/architecture.svg" alt="Architecture example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/block.mmd"><b>Block</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/block-dark.svg"><img src="examples/block.svg" alt="Block example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/c4.mmd"><b>C4</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/c4-dark.svg"><img src="examples/c4.svg" alt="C4 example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/class.mmd"><b>Class</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/class-dark.svg"><img src="examples/class.svg" alt="Class example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/cynefin.mmd"><b>Cynefin</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/cynefin-dark.svg"><img src="examples/cynefin.svg" alt="Cynefin example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/er.mmd"><b>Entity relationship</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/er-dark.svg"><img src="examples/er.svg" alt="Entity relationship example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/eventmodeling.mmd"><b>Event modelling</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/eventmodeling-dark.svg"><img src="examples/eventmodeling.svg" alt="Event modelling example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/flowchart.mmd"><b>Flowchart</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/flowchart-dark.svg"><img src="examples/flowchart.svg" alt="Flowchart example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/gantt.mmd"><b>Gantt</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/gantt-dark.svg"><img src="examples/gantt.svg" alt="Gantt example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/git.mmd"><b>Git graph</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/git-dark.svg"><img src="examples/git.svg" alt="Git graph example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/info.mmd"><b>Info</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/info-dark.svg"><img src="examples/info.svg" alt="Info example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/ishikawa.mmd"><b>Ishikawa (fishbone)</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/ishikawa-dark.svg"><img src="examples/ishikawa.svg" alt="Ishikawa (fishbone) example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/journey.mmd"><b>User journey</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/journey-dark.svg"><img src="examples/journey.svg" alt="User journey example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/kanban.mmd"><b>Kanban</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/kanban-dark.svg"><img src="examples/kanban.svg" alt="Kanban example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/mindmap.mmd"><b>Mind map</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/mindmap-dark.svg"><img src="examples/mindmap.svg" alt="Mind map example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/packet.mmd"><b>Packet</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/packet-dark.svg"><img src="examples/packet.svg" alt="Packet example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/pie.mmd"><b>Pie</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/pie-dark.svg"><img src="examples/pie.svg" alt="Pie example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/quadrant.mmd"><b>Quadrant</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/quadrant-dark.svg"><img src="examples/quadrant.svg" alt="Quadrant example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/radar.mmd"><b>Radar</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/radar-dark.svg"><img src="examples/radar.svg" alt="Radar example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/railroad.mmd"><b>Railroad</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/railroad-dark.svg"><img src="examples/railroad.svg" alt="Railroad example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/requirement.mmd"><b>Requirement</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/requirement-dark.svg"><img src="examples/requirement.svg" alt="Requirement example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/sankey.mmd"><b>Sankey</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/sankey-dark.svg"><img src="examples/sankey.svg" alt="Sankey example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/sequence.mmd"><b>Sequence</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/sequence-dark.svg"><img src="examples/sequence.svg" alt="Sequence example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/state.mmd"><b>State</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/state-dark.svg"><img src="examples/state.svg" alt="State example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/swimlane.mmd"><b>Swimlane</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/swimlane-dark.svg"><img src="examples/swimlane.svg" alt="Swimlane example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/timeline.mmd"><b>Timeline</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/timeline-dark.svg"><img src="examples/timeline.svg" alt="Timeline example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/treemap.mmd"><b>Treemap</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/treemap-dark.svg"><img src="examples/treemap.svg" alt="Treemap example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/treeview.mmd"><b>Tree view</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/treeview-dark.svg"><img src="examples/treeview.svg" alt="Tree view example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/usecase.mmd"><b>Use case</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/usecase-dark.svg"><img src="examples/usecase.svg" alt="Use case example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/venn.mmd"><b>Venn</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/venn-dark.svg"><img src="examples/venn.svg" alt="Venn example"></picture>
</td>
<td width="50%" align="center" valign="top">
<a href="examples/wardley.mmd"><b>Wardley map</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/wardley-dark.svg"><img src="examples/wardley.svg" alt="Wardley map example"></picture>
</td>
</tr>
<tr>
<td width="50%" align="center" valign="top">
<a href="examples/xychart.mmd"><b>XY chart</b></a><br><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="examples/xychart-dark.svg"><img src="examples/xychart.svg" alt="XY chart example"></picture>
</td>
</tr>
</table>

## More

- [Architecture and plan](docs/architecture.md)
- [What each diagram type must do](docs/parity.md)
- [What people report about Pele](docs/research/pele-issues.md)

## Licence

[MIT](LICENSE). Parts based on other projects are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
