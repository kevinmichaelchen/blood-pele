# Architecture and plan

A private, from-scratch renderer in Blood, for one user. This replaces the earlier proposal to fork Pele. It may become public later.

## Goals

1. Match Pele's features as far as is useful.
2. Fix the bugs in [the Pele research](research/pele-issues.md).
3. Be faster.

Pele's 6,992 tests are not being ported. Its documented examples are used as sample inputs, and a checker looks for drawing faults in any diagram.

## Design

```mermaid
flowchart LR
  Text[Mermaid text] --> Read[Read<br/>front matter, settings, lines]
  Read --> Type[Diagram type<br/>parse and lay out]
  Graph[Layered layout] --> Type
  Measure[Text measuring] --> Type
  Type --> Scene[Scene]
  Scene --> SVG[SVG]
  Scene -.-> Check[Checker]
  SVG --> CLI[Command-line tool]
  SVG --> Browser[Browser viewer]
```

- **Scene:** a plain list of shapes, text and groups. Each type builds one, so SVG output and checks are written once. The fork plan made this optional, because Pele's renderers already worked without it. Starting fresh, it costs nothing extra.
- **Checker:** finds edges through boxes, edges that miss their target, overlapping boxes, text that overflows, and anything outside the drawing. It runs in tests and with `--check`.
- **Layered layout:** a separate package that takes box sizes and arrows and returns positions. Flowchart, class, state and entity diagrams share it. It also lays out lanes, where every lane follows the same steps.
- **Measuring:** a trait. A built-in width table is the default. Blood does not let a trait like this call out to JavaScript, so a browser will measure the characters in the text first and pass their widths in as data. How far that differs from real text, because of kerning, is not tested yet.
- **One package per type,** so types can be built and tested separately.

## How much can be Blood

- **Renderer and command-line tool:** all of it.
- **Browser:** not quite. Blood compiles to WebAssembly, which cannot touch a page by itself, so a small JavaScript loader is needed. Zoom, drag and resize logic can still live in Blood.
- **PNG:** needs text drawing, and Blood's SVG package does not draw text yet. This comes later.

## Speed

Measured on an M1 Pro on 2026-12-31, on the same input files. The Blood figures are from its official Mermaid package, not this project, and that package draws fewer features. They show what the language can do, not what we have achieved.

| | Pele 1.13.0 | Blood's package |
|---|---:|---:|
| 5-node flowchart, warmed up | 0.066 ms | 0.014 ms |
| 50-node flowchart, warmed up | 0.89 ms | 0.26 ms |
| Whole command | about 50 ms | about 4 ms |

Target: beat Pele on all three with our own renderer.

### In a browser

The same Blood package as WebAssembly, run in Node 26. Its SVG matches the native build byte for byte.

| | Pele 1.13.0 | Blood, fastest build | Blood, smallest build |
|---|---:|---:|---:|
| Download, gzipped | 270 kB for 33 types | 338 kB for 5 types | 264 kB for 5 types |
| First render | 6.0 ms | about 8.7 ms | about 7.0 ms |
| 5 nodes, warmed up | 0.066 ms | 0.043 ms | 0.067 ms |
| 50 nodes, warmed up | 0.89 ms | 0.33 ms | 0.85 ms |

So the browser version gains speed only once warm, and is likely to be a larger download than Pele. The command-line tool is where Blood clearly wins. Splitting the browser build by diagram type is the first thing to try.

Building it needs LLVM's `clang` and `wasm-ld`, because Apple's `clang` cannot target WebAssembly.

## Order of work

1. **Foundation.** Scene, SVG, checker, pie chart, command-line tool. *Done.*
2. **Layered layout and sequence diagrams.** The two hardest and most used parts. *Done.*
3. **Styled text in labels:** bold, italic, HTML tags and entities such as `&lt;`. Shared by every type. *Done.*
4. **Flowchart, state, class and entity diagrams.** *Done.*
5. **The remaining types,** simplest first (done: packet, radar, quadrant, XY chart, Gantt, timeline, journey, mindmap, kanban, tree view, ishikawa, info, git graph, sankey, treemap, venn, railroad, Wardley, Cynefin, event modeling, use case, agentflow, swimlane, requirement, architecture, block, C4), following [parity.md](parity.md).
6. **Browser viewer,** designed around the seven zoom bugs.
7. **PNG and extras:** folding, square corners, custom layouts.

## Risks

| Risk | Response |
|---|---|
| Blood is pre-alpha and changes without notice | The compiler version is pinned in `workspace.blood` |
| Pele has 33 types | Build by usefulness. Stop when the rest are not worth it |
| The browser download is larger than Pele's | Measure size as types are added, and split by type |
| Measured widths differ from drawn text | Compare against real browsers before flowchart is called done |
| Layout quality is hard to test | The checker catches faults. Looks still need a person to compare side by side |
