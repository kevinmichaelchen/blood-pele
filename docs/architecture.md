# Architecture proposal

Evidence and issue numbers come from [the Pele research](research/pele-issues.md). A GPT architect reviewed the first draft against Pele's source. [What changed](#what-the-review-changed) is at the end.

## Recommendation

**Fork Pele 1.13.0, keep its renderers, and add three things: a checker that reads the finished drawing, a layout step that runs separately from drawing, and a viewer that keeps its state.**

Do not start again, and do not move to Rust or WebAssembly:

- Pele has 6,992 passing tests, and many of its parser tests are ported from Mermaid. Rebuilding that is the largest cost and would not address most complaints.
- A typical render takes 0.044 ms. WebAssembly would add download size and startup time, which are the larger costs.

## Why these three

| Complaint | Cause in the code | Change |
|---|---|---|
| Lines through boxes, text outside boxes, missing slices | Some tests check geometry, but only for chosen cases. No rule covers every diagram type | Checker |
| Slow on large diagrams and resizing | Fitting a width lays the diagram out again and builds its SVG each time | Separate layout |
| Zoom resets, dead links, lost focus | Redrawing, resizing and zoom each change the same state | Viewer |
| Fixes stuck for two months | One person merges | Automated checks and releases |

Most renderers already share text and SVG helpers, so shared fixes such as strikethrough do not need a new drawing model.

## Design

```mermaid
flowchart LR
  Text[Mermaid text] --> Parse[Parsers<br/>kept]
  Parse --> Layout[Layout<br/>once per candidate]
  Measure[Text measurement] --> Layout
  Layout --> Draw[Draw the winner<br/>existing SVG helpers]
  Draw --> SVG[SVG]
  SVG --> Viewer[Browser viewer]
  SVG --> CLI[CLI: SVG and PNG]
  SVG -.-> Check[Checker<br/>tests and CI only]
  Layout -.-> Check
```

### Checker

A test tool that reads the final SVG, plus the node and edge positions the layouts already keep. It runs on the test corpus and on generated diagrams, and is not shipped.

| Rule | Issue it covers |
|---|---|
| An edge leaves its source outward, ends on its target's border, and is visible between them | #128 |
| An edge does not pass through a node, including its own | #128, #138 |
| Text fits inside its box, measured in a real browser | #124, #164 |
| The drawing's bounds hug its contents | #119 |
| Width stays within `maxWidth`, or the type declares a minimum | #142, #167 |
| Pie wedges add up to a full circle | #162 |
| Every *permitted* link in the source is in the SVG, and no other | #141 |

It is needed before any pull request is merged. Pull request #129 fixes #128 and passes its tests, but its arrow runs through the node it starts from. The test looks only at the arrow's tip.

Dense graphs cannot always avoid nodes, so that rule needs a counted allowance that may not grow.

### Layout separate from drawing

When a left-to-right flowchart does not fit, Pele tries it across and down, each loose and tight. Every try does the full layout and builds the full SVG, then all but one are thrown away. `mount()` adds a natural-size render and a trial at 1 px, so one mount can cost nine passes.

- Split each renderer's `draw` into *place* and *draw*. Compare placed widths, then draw only the winner.
- Reuse measured labels and placed candidates while the text, fonts and options are unchanged. A resize then usually only picks another candidate.
- Have each type report whether width can change it, which removes the 1 px trial.
- Replace fixed size cut-offs with a budget counted in steps, not time, so results stay repeatable.

Start with flowchart. Convert other types only where measurement shows a gain.

### Text measurement

- Keep the existing `TextMeasurer` as the only way in. The browser version moves to the viewer, so core no longer reaches for `document`.
- Measure with a canvas made by the page (#164), break lines by word (#145), and add emoji widths for servers (#124).

### Viewer

Seven open issues are about zoom. The fix is one owner for view, size and gestures. Start from the pull requests that already exist: #161 adds saving and restoring the view and keeping it on resize.

- The view survives redraws as well as resizes (#154 needs both).
- Controls sit outside the scrolling area, so they cannot create a scrollbar.
- A press becomes a drag only after it moves, so links work when zoomed (#130), and redraws keep keyboard focus (#131).
- Any worker receives source text and plain options. Parsed models cannot be sent to one, because Pele only accepts the exact object that `parse()` returned.

### Security

Diagram text is untrusted. These stay as they are, with tests:

- URL and style filtering, and XML escaping
- Limits on source size, edges and output
- The host's `sanitize` hook. Icon and math resolvers are trusted host code, and diagram text must not be able to reach past them

`var()` in styles (#152) needs a decision on which variables a diagram may read. Pele currently allows only `--pele-*` in palettes.

### Compatibility

- Keep the entry points (`pele`, `/core`, `/lazy`, `/diagrams/*`), `register()`, `render()`, `parse()`, `mount()`, `--pele-*`, `pele-*` classes and `data-id`. Tools such as `pele-animate` select on them (#78).
- Extend Pele's existing check of the packed npm files to cover all of these.
- Run the newest Mermaid's parser specs weekly and open an issue on any difference. That would have flagged #168.

### Packages

Keep one package with separate entry points. Add a second for the CLI, because PNG output needs dependencies that the renderer must not have.

## An option, not a commitment: a shared scene model

A scene is a structured list of everything drawn, sitting between layout and SVG. It would make checks and alternative outputs easier. It would also duplicate positions the layouts already hold, allocate more, and still need checks on the final SVG.

Try it only if the checker proves hard to write against SVG. Prototype it on two unlike types, flowchart and sequence. Adopt it only if it finds real faults the checker missed, or removes a clear amount of duplicate code.

## Targets

| Measure | Pele 1.13.0 | Target |
|---|---:|---:|
| Layout passes for one `mount()` that does not fit (LR flowchart) | up to 9 | up to 4 |
| SVG strings built for that `mount()` | up to 9 | 1 |
| 60 subgraphs × 20 nodes, one render | 55.8 ms | 30 ms |
| First render after load | 6.0 ms | 3 ms |
| Core plus flowchart, gzipped | 66 kB | No larger |
| Typical small flowchart | 0.044 ms | No slower than 0.05 ms |

The pass counts follow from the design. The times are goals. Before they gate anything, take a new baseline after step 2 with fixed inputs, Node version, fonts and machine: the median of repeated fresh processes for startup, and the distribution of warm runs for the rest.

## Order of work

1. **Import and check.** Bring in Pele with its history, licence notices and authorship. Build the checker and run CI in Chromium, Firefox and WebKit. *Done when the checker fails on 1.13.0 for #119, #128, #138, #141, #142, #162 and #167, and browser tests reproduce #130, #131 and #154.*
2. **Rescue.** Review the 33 open pull requests against the checker, choose between duplicates, and repair or reject the rest. *Done when each has a decision, every accepted fix has a test that failed before it, and the first release is out.*
3. **Separate layout from drawing** for flowcharts. *Done when pass counts meet the target and output is identical or each difference is approved.*
4. **Fix the viewer.** Independent of step 3. *Done when browser tests show the view kept across redraw and resize, links opening while zoomed, and focus kept.*
5. **Add features:** Gantt width and `theme:` names (#121), registered layouts (#163), square corners (#175), CLI and PNG (#169), folding (#178).

## Risks

| Risk | Response |
|---|---|
| Upstream becomes active again | Keep each rescued fix as its own commit, so it can be offered back |
| Rescued pull requests contain mistakes | #129 shows they do. Passing its own tests is not enough |
| 33 diagram types is a lot to maintain | Leave types alone unless an issue or measurement calls for it |
| One person merging, as upstream | Automate checks and releases in step 1 |

## Decisions needed

1. **Who is it for?** This plan assumes a public drop-in replacement, private for now. For personal use, stop after step 2 and add only the features you want.
2. **Is a fork acceptable?** Starting clean would mean rebuilding the parsers first.
3. **Should fixes go back to Pele?** The plan keeps that possible but does not do it.

## What the review changed

The first draft replaced every renderer's output with a scene model. The review showed that most renderers already share the relevant code, that a scene would still need checks on the final SVG, and that repeated layouts were undercounted. The scene is now optional, the checker comes first, and the security and worker limits were added. Its main code claims were checked again before being accepted.
