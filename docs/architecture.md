# Architecture proposal

Evidence and issue numbers come from [the Pele research](research/pele-issues.md).

## Recommendation

**Fork Pele 1.13.0 and replace its middle, one diagram type at a time.** Keep its parsers, tests and public API. Put a shared drawing model, the *scene*, between layout and SVG, and check every scene against rules that catch the faults people keep reporting.

Do not start again, and do not move to Rust or WebAssembly:

- The parsers carry about 7,000 tests, many ported from Mermaid. They are the costliest part to rebuild and not where most complaints lie.
- A typical render takes 0.044 ms. WebAssembly would add download size and startup time, which are the larger costs.

## The problem in the current design

Each of the 33 diagram types measures text, lays itself out and writes SVG strings in its own renderer. Anything shared has to be right 33 times. The issues show where it is not:

| Behaviour | Works in | Missing or wrong in |
|---|---|---|
| Internal links | flowchart, agentflow, ER | state (#141) |
| `maxWidth` | swimlane labels, sequence, others | flowchart labels (#142), Cynefin (#167) |
| Text drawn on a coloured shape | author-set fills | Gantt, git, timeline, sequence (#114) |
| Mermaid font-size settings | quadrant | sequence (#166) |

An SVG string is also hard to check. Tests can compare it with a snapshot, but cannot easily ask "does this line cross an unrelated box?"

## Design

```mermaid
flowchart LR
  Text[Mermaid text] --> Parse[Parsers<br/>kept from Pele]
  Parse --> Layout[Layout<br/>per type]
  Measure[Text engine] --> Layout
  Layout --> Scene[Scene]
  Scene --> SVG[SVG string]
  Scene --> Viewer[Browser viewer]
  Scene --> CLI[CLI: SVG and PNG]
  Scene -.-> Check[Scene rules<br/>tests and CI]
```

### Scene

A plain, serialisable list of what will be drawn: boxes, paths, text runs, groups and links. Each item has its position, its source id, and a colour *role* such as `surface` or `on-accent`, not a colour value.

Links, inline styles, text decoration, accessibility labels and SVG escaping are then written once, in the SVG writer. Adding strikethrough (#123) becomes one change for all types.

### Scene rules

These run on the test corpus and on generated diagrams, not in production:

| Rule | Would have caught |
|---|---|
| Text fits inside its box | #164, #124 (needs real browser widths) |
| Each edge ends on the border of the thing it names | #128 |
| No edge passes through an unrelated node | #138 |
| The drawing's bounds hug its contents | #119 |
| Width stays within `maxWidth`, or the type declares a minimum | #142, #167 |
| Pie wedges add up to a full circle | #162 |
| Every link in the model is in the scene | #141 |
| Text and the shape behind it use a contrasting pair of roles | #114 |

Dense graphs cannot always satisfy the edge rule, so it needs a counted allowance that may not grow.

### Text engine

One module owns line breaking, widths and font settings.

- Break by grapheme and by word, using `Intl.Segmenter` where available, so CJK words (#145) and emoji stay whole.
- In a browser, measure with a canvas made by the page, not an `OffscreenCanvas` (#164).
- On a server, use width tables for named fonts, including emoji. Report which source was used, so a host can redraw in the browser when it needs exact widths.

### Layout

Keep Pele's layered layout and improve it behind a small interface: sized nodes and edges in, positions and routes out. That is also the extension point for ELK and others (#163).

- Replace fixed size cut-offs with a work budget counted in steps, not time, so results stay repeatable and quality falls off gradually.
- Have each layout report whether width can change its result. `mount()` then no longer needs its 1 px trial layout.

### Viewer

Zoom causes more open issues than any other area, so it becomes a separate package with one owner for size, position and gestures.

- The view (scale and position) survives redraws and resizes (#105, #154).
- Controls sit outside the scrolling area, so they cannot create a scrollbar (#154) or cover the drawing.
- A press becomes a drag only after it moves, so links work when zoomed (#130).
- Redraws keep keyboard focus (#131).
- Diagrams above a measured size can be laid out in a worker. `render()` stays synchronous.

### Packages

| Package | Contents |
|---|---|
| `core` | Parsers, text, layout, scene, SVG writer. No runtime dependencies, no DOM |
| `viewer` | `mount()`, zoom, folding, worker support |
| `cli` | Files in, SVG or PNG out (#86, #169). May have dependencies |

### Compatibility

- Keep `render()`, `parse()`, `mount()`, `--pele-*` variables, `pele-*` classes and `data-id`. Tools such as `pele-animate` select on them (#78).
- Target a named Mermaid version. A weekly job runs the newest Mermaid's parser specs and docs examples and opens an issue on any difference, which would have flagged #168.
- Support Mermaid's `theme:` names by mapping them to `--pele-*` values (#121). This departs from upstream, which declined bundled themes (#85).

## Targets

| Measure | Pele 1.13.0 | Target |
|---|---:|---:|
| Open bugs with a regression test | n/a | All that reproduce |
| Core plus flowchart, gzipped | 66 kB | 50 kB |
| Full bundle, gzipped | 270 kB | No larger |
| First render after load, Node | 6.0 ms | 3 ms |
| 60 subgraphs × 20 nodes | 55.8 ms | 30 ms |
| Typical small flowchart | 0.044 ms | No slower than 0.06 ms |
| Layouts per `mount()` that does not fit | 3 | 2 |

The scene adds an allocation step, so small diagrams may get slightly slower. The size and speed targets are goals, not forecasts. The first flowchart port tests them.

## Order of work

Each step ends in something usable.

1. **Import and rescue.** Bring in Pele with its history and authorship. Review the 33 open pull requests, choose between the duplicates, and add a regression test for each fix. *Done when all 25 issues with a pull request are fixed or rejected with a reason.*
2. **Set up the checks.** CI in Chromium, Firefox and WebKit, screenshots of the corpus, and speed and size limits. *Done when #154 and #164 have been tested in the browsers they were reported in.*
3. **Port flowcharts to the scene.** This is the test of the whole idea. *Done when output matches or each difference is approved, the scene rules run, and the small-diagram and bundle targets hold.* If they do not, keep the current renderers and run the rules on parsed SVG instead.
4. **Rebuild the viewer.** This does not depend on step 3 and can run alongside it.
5. **Port the other types**, starting with those that share flowchart layout: state, class, ER, requirement, use case and agentflow.
6. **Add features:** registered layouts, CLI and PNG, `theme:` names, folding.

## Risks

| Risk | Response |
|---|---|
| Upstream becomes active again | Keep rescued fixes as separate commits, so they can be offered back |
| 33 types is a lot to maintain | Port by use. Unported types keep working through the old renderer |
| Rescued pull requests contain mistakes | Review each one; passing tests is not enough |
| Same fault as upstream: one person merging | Automate checks and releases from the first step |

## Decisions needed

1. **Who is it for?** This plan assumes a public drop-in replacement, kept private for now. A personal tool could stop after step 2 plus the features you want.
2. **Is a fork acceptable?** Starting clean would mean rebuilding the parsers first.
3. **Should fixes go back to Pele?** The plan keeps that possible but does not do it.
