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
- **Measuring:** a trait. A built-in width table is the default. Blood does not let a trait like this call out to JavaScript, so a browser will measure the characters in the text first and pass their widths in as data. Against 1,546 pieces of real text in Chromium and WebKit, the sum of the characters was never more than 0.03% short, and up to 6% long where letters are kerned, so text does not outgrow its box.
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

All 33 types, measured in headless Chromium and WebKit from a local server, over Pele's 522 documentation examples:

| | Pele 1.13.0 | Blood |
|---|---:|---:|
| Download, gzipped | 273 kB | 993 kB |
| Load and first drawing, Chromium | 28 ms | 30 ms |
| Load and first drawing, WebKit | 31 ms | 23 ms |
| Each drawing once warm, Chromium | 0.06 ms | 0.08 ms |
| Each drawing once warm, WebKit | 0.08 ms | 0.09 ms |
| 150-arrow flowchart, Chromium | 1.3 ms | 0.9 ms |

So in a browser the two are about level, and our download is nearly four times larger. A build without `--opt z` is 1.3 MB and barely faster. The code is spread evenly over the types, so splitting by type is the only large saving left. The command-line tool is where Blood clearly wins.

Building it needs LLVM's `clang` and `wasm-ld`, because Apple's `clang` cannot target WebAssembly.

## Order of work

1. **Foundation.** Scene, SVG, checker, pie chart, command-line tool. *Done.*
2. **Layered layout and sequence diagrams.** The two hardest and most used parts. *Done.*
3. **Styled text in labels:** bold, italic, HTML tags and entities such as `&lt;`. Shared by every type. *Done.*
4. **Flowchart, state, class and entity diagrams.** *Done.*
5. **The remaining types,** simplest first (done: packet, radar, quadrant, XY chart, Gantt, timeline, journey, mindmap, kanban, tree view, ishikawa, info, git graph, sankey, treemap, venn, railroad, Wardley, Cynefin, event modeling, use case, agentflow, swimlane, requirement, architecture, block, C4), following [parity.md](parity.md).
6. **Browser viewer,** designed around the seven zoom bugs. *Done.*
7. **PNG and extras:** folding, square corners, custom layouts.

## Risks

| Risk | Response |
|---|---|
| Blood is pre-alpha and changes without notice | The compiler version is pinned in `workspace.blood` |
| Pele has 33 types | Build by usefulness. Stop when the rest are not worth it |
| The browser download is larger than Pele's | Measure size as types are added, and split by type |
| Layout quality is hard to test | The checker catches faults. Looks still need a person to compare side by side |
