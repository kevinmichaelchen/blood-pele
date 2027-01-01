# Pele 1.13.0 parity checklist

Behaviour to match, read from Pele 1.13.0 source, its website docs, corpus and compat skips, and `docs/research/pele-issues.md`. Paths are relative to Pele's repository as `pele:...`. "Not checked" marks anything I could not establish from those sources. Code was not copied.

## Summary table

Counts are examples in `tests/corpus/<type>-docs.json` (agentflow also has 239 in `agentflow-reference.json`). Source lines are all `.ts` files in `src/diagrams/<type>/`. Layered layout means an import from `src/layout` (not a diagram's own `layout.ts`). maxWidth means the type reads `maxWidth` or calls a helper in `src/diagrams/common/fit-width.ts`.

Open issues lists those that name the type. Zoom issues (#105 #112 #113 #130 #131 #132 #154), measuring and font issues (#123 #124 #148 #164) and #114 (background colour used for text; type not checked) can affect any type.

| Type | Header keywords (`pele:src/detect.ts`) | Source lines | Corpus docs examples | Layered layout | Adapts to maxWidth | Open issues |
|---|---|---:|---:|---|---|---|
| agentflow | `agentflow-beta` | 3781 | 12 (+239 ref) | yes | yes (turn) | #152 #168 |
| architecture | `architecture` | 1369 | 6 | no | yes (tighten, title) | #138 |
| block | `block`, `block-beta` | 2149 | 30 | no | yes (tighten, title) | #152 |
| c4 | `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` | 2112 | 6 | no | yes (tighten, title) |  |
| class | `classDiagram` | 2317 | 38 | yes | yes (turn + tighten) | #152 |
| cynefin | `cynefin-beta` (boundary or `:`) | 614 | 3 | no | no | #167 |
| er | `erDiagram` | 1823 | 25 | yes | yes (turn) | #152 |
| eventmodeling | `eventmodeling` | 802 | 12 | no | yes (turn) |  |
| flowchart | `graph`, `flowchart`, `flowchart-elk` | 3050 | 114 | yes | yes (turn + tighten, title) | #110 #119 #128 #142 #145 #152 #153 #170 #175 #178 |
| gantt | `gantt` | 2159 | 11 | no | yes (capWidth) | #121 |
| git | `gitGraph` | 923 | 35 | no | yes (turn) |  |
| info | `info` | 121 | 2 | no | no |  |
| ishikawa | `ishikawa`, `ishikawa-beta` (case-insensitive) | 481 | 1 | no | yes (turn, title) |  |
| journey | `journey` | 521 | 1 | no | yes (turn) |  |
| kanban | `kanban` | 406 | 3 | no | yes (title, columns) |  |
| mindmap | `mindmap` | 398 | 13 | no | yes (turn, title) |  |
| packet | `packet`, `packet-beta` | 362 | 4 | no | yes (turn, title) |  |
| pie | `pie` | 360 | 2 | no | yes (fitWidth, title) | #162 |
| quadrant | `quadrantChart` | 974 | 3 | no | yes (capWidth) | #152 |
| radar | `radar-beta` | 568 | 3 | no | yes (fitWidth, title) |  |
| railroad | `railroad-beta`, `railroad-ebnf-beta`, `railroad-abnf-beta`, `railroad-peg-beta` (case-insensitive) | 1668 | 14 | no | yes (tighten, title) |  |
| requirement | `requirement`, `requirementDiagram` | 1406 | 9 | yes | yes (turn) | #152 |
| sankey | `sankey`, `sankey-beta` | 891 | 8 | no | yes (fitWidth, title) | #157 |
| sequence | `sequenceDiagram` | 2800 | 38 | no | yes (tighten) | #147 #166 |
| state | `stateDiagram` (prefix) | 2291 | 22 | yes | yes (turn) | #141 #152 |
| swimlane | `swimlane-beta` | 80 | 13 | yes (via flowchart) | yes (via flowchart) | #152, and flowchart's |
| timeline | `timeline` | 526 | 14 | no | yes (turn) |  |
| treemap | `treemap` | 578 | 8 | no | yes (capWidth, title) | #147 #152 |
| treeview | `treeView-beta` | 663 | 13 | no | yes (tighten) | #147 |
| usecase | `usecase-beta` | 3099 | 24 | yes | yes (turn) | #152 |
| venn | `venn-beta` | 1040 | 8 | no | no | #152 |
| wardley | `wardley-beta` (case-insensitive) | 1198 | 19 | no | yes (fitWidth) |  |
| xychart | `xychart`, `xychart-beta` | 1065 | 8 | no | yes (capWidth) | #28 |

## Per-type notes

### agentflow (`pele:src/diagrams/agentflow/`)
- Header `agentflow-beta`. Flowchart-style nodes/edges, shapes, `flow`/`global` blocks, `connector` nodes, YAML metadata `@{...}`, `direction`, `style`, `linkStyle`, `classDef`, `class`, `click` (`href` links; callbacks ignored).
- Vertex kinds include tool, action, input, refdoc, decision, connector, task; edge semantics sequence, reference, failure (types). Draws flow shapes, collapsed-connector dots, subgraphs, markers, kind palette slots.
- Internal links render `<a class="internal-link" data-href>` and are returned in `links`; host link rules apply.
- Config: `flowchart.curve`, `flowchart.inheritDir`; `agentflow.wrappingWidth`, `minNodeWidth`, `nodeSpacing`, `rankSpacing`. Math enabled.
- Comments (`%%` lines) are kept for source positions. Uses layered layout. `turnToFit` only, not `tighten`.

### architecture (`pele:src/diagrams/architecture/`)
- Header `architecture-beta`. `group` (icon/title/in), `service` (icon-or-icon-text/title/in), `junction` (in), edges with direction letters and `{group}` / `<` `>` markers, `align row|column`, labels, titles, accessibility text.
- Draws groups as rounded rectangles, services as icon squares with labels, junctions as dots, routed edges with marker heads and edge labels.
- Built-in icons: database, server, disk, internet, cloud; others come from the `icons` option. Here they come from Iconify packs, cleaned by `packages/scene/icons.blood`.
- Config: `architecture.iconSize`, `fontSize`, `padding`. Returns no links.
- `tighten` fits width; group titles wrap with `titleRoom`.

### block (`pele:src/diagrams/block/`)
- Header `block` or `block-beta`. Blocks with ids/labels and spans, `columns`, `space`, `end`, composite blocks, edges (arrows, labels, thickness, pattern), block arrows `(right,left,up,down,x,y)`, `classDef`, `class`, `style`, `linkStyle`.
- Draws Mermaid shape names via `drawShape`, block arrows, composite clusters, edges/markers, labels. Has its own layout.
- Config: `block.padding`. Math enabled. Returns no links.
- Accessibility tokens are lexed but the model note says no statement accepts them (`db.ts`).

### c4 (`pele:src/diagrams/c4/`)
- Headers `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment`. Person/system/container/component plus db/queue/external variants, boundaries (`enterprise_boundary`, `system_boundary`, `boundary`, `container_boundary`), deployment nodes (`node`, `nodeL`, `nodeR`), `rel`, `birel`, directional rels, `updateElementStyle`, `updateRelStyle`, `updateLayoutConfig`.
- Draws boxes/boundaries/persons by kind, labels/technology/description, routed relationship arrows with labels and markers.
- Links from `$link` attributes on shapes, boundaries and relationships are rendered and returned in `links`.
- `updateLayoutConfig` sets `shapeInRow`/`boundaryInRow`; render reads no `config.c4` section. `tighten` fits width. No layered import.

### class (`pele:src/diagrams/class/`)
- Header `classDiagram`. Classes with attributes/methods, annotations `<<...>>`, namespaces, notes, relations with markers/cardinalities/labels, `direction`, `classDef`, `class`, `style`, `cssClass`, `link`/`click` (callbacks ignored).
- Draws class boxes with title/member compartments, namespace clusters, folded-corner notes, interface/annotation text, relation lines with markers and cardinality labels.
- Links via `link`/`click` render and appear in `links`. Math enabled.
- Config (read in render): `class.hierarchicalNamespaces`, `hideEmptyMembersBox`, `nodeSpacing`, `rankSpacing`.
- Layered layout. `turnToFit` for across directions plus `tighten`.

### cynefin (`pele:src/diagrams/cynefin/`)
- Header `cynefin-beta` or `cynefin-beta:`. Title/accessibility text, domain blocks for complex/complicated/clear/chaotic/confusion with items, transitions `from --> to : label`.
- Draws four quadrants plus confusion oval, wavy boundaries and cliff, domain headings/subtitles, item badges, transition arrows with labels.
- Config: `cynefin.width`, `height`, `seed`, `boundaryAmplitude`, `showDomainDescriptions`. Seed falls back to `idPrefix`.
- No links, math, or maxWidth adaptation. Own boundaries code.

### er (`pele:src/diagrams/er/`)
- Header `erDiagram`. Entities with attribute blocks (type, name, keys, comment), relationship lines with cardinality/markers and labels, `direction`, subgraphs (`SUBGRAPH`/`END`), `classDef`, `class`, `style`, accessibility text.
- Draws entity boxes with header/attribute rows, stripes, subgraph clusters, relationship edges with markers and cardinality labels.
- Render wraps an entity name when a class named `internal-link` is present; no click/link statements are parsed.
- Config: `er.nodeSpacing`, `rankSpacing`. Math enabled. Layered layout. `turnToFit`.

### eventmodeling (`pele:src/diagrams/eventmodeling/`)
- Header `eventmodeling`. Title/accessibility text, `model` entities, `data` blocks, `tf`/`timeframe` and `rf`/`resetframe` frames (ui, pcr/processor, cmd/command, rmo/readmodel, evt/event), `->>` sources, `[[data]]`/inline data, `note`, `gwt` given/when/then, namespaced names (`ns.name`). `//` and `/* */` comments kept for positions.
- Draws lanes (UI/Automation, Command/Read Model, Events, namespaced), rounded boxes with series tint, mono data text, frame-to-frame arrows, note and Given/When/Then cards below.
- Config: none read. Uses series colors directly. No math, no links. `turnToFit`.

### flowchart (`pele:src/diagrams/flowchart/`)
- Header `graph`, `flowchart`, `flowchart-elk`. Nodes with Mermaid's documented and internal shape names (`pele:src/diagrams/flowchart/shapes.ts`), subgraphs, edge syntax with markers/labels, `&` groups, `direction`, `style`, `classDef`, `class`, `linkStyle`, `click` links (callbacks ignored), node images, accessibility text. Math enabled. Comments stripped. Beyond Pele: `animate` and `animation` on an edge move its dashes.
- Draws shapes, icons, images, subgraph clusters, edge casings/routes/markers/labels, loop edges.
- Links via `click` render and are returned in `links`; images pass `imageSchemes`.
- Config: `flowchart.curve`, `wrappingWidth`, `nodeSpacing`, `rankSpacing`, `inheritDir`. Layered layout. `turnToFit` and `tighten`, title wrapping.
- `maxEdges` limit applies (default 5000).

### gantt (`pele:src/diagrams/gantt/`)
- Header `gantt`. Title/accessibility text, `dateFormat`, `axisFormat`, `tickInterval`, `excludes`/`includes`, `todayMarker`, `weekend`, `weekday`, `inclusiveEndDates`, `topAxis`, `section`, tasks with date/duration/after/until and tags active/done/crit/milestone/vert, `click` (`href` links; callbacks ignored).
- Draws section bands/labels, task bars, milestones, critical/done/active styles, excluded shading, grid, axis ticks (top/bottom), vertical markers, today marker.
- Links via `click ... href` are returned in `links`. Uses `options.now` for today and undated tasks.
- Config: `gantt.fontSize`, `sectionFontSize`, `barHeight`, `barGap`, `numberSectionStyles`, `topAxis`, `axisFormat`, `tickInterval`, `weekday`, `leftPadding`, `rightPadding`, `useWidth`, `topPadding`, `gridLineStartPadding`; front matter `displayMode` is stored on the model.
- No layered layout. `capWidth` fits width. Task scheduling has a work budget (`db.ts`).

### git (`pele:src/diagrams/git/`)
- Header `gitGraph` (with optional `:` and direction `LR`/`TB`/`BT`). `commit` (msg, id, tag, type NORMAL/REVERSE/HIGHLIGHT), `branch`/`order`, `checkout`/`switch`, `merge` (id/type/tag), `cherry-pick`, title/accessibility text.
- Draws branch lanes with labels, commit dots and type symbols (square, cross, triangle), rotated/plain messages, tags, merge and cherry-pick curves.
- Config: `gitGraph.showBranches`, `showCommitLabel`, `rotateCommitLabel`, `parallelCommits`. Palette `themeVariables.git0..git7`.
- No links, math, or layered layout. `turnToFit` turns LR down when narrow.

### info (`pele:src/diagrams/info/`)
- Header `info` (optional `showInfo`). Only title, `accTitle`, `accDescr` lines are accepted.
- Draws the title and `Pele v<version>` text.
- No config keys, math, links, palette, or maxWidth adaptation. Cheapest type (121 source lines).

### ishikawa (`pele:src/diagrams/ishikawa/`)
- Header `ishikawa` or `ishikawa-beta` (case-insensitive). Statements are indented text lines: first is the effect, later lines are causes nested by indentation relative to the first cause.
- Draws fishbone: spine with arrow, head box, slanted category bones with boxes, nested cause rows/twigs, labels.
- No config keys, math, or links. `turnToFit` and `titleRoom`.

### journey (`pele:src/diagrams/journey/`)
- Header `journey`. Title/accessibility text, `section`, tasks `name: score: actor, actor`.
- Draws section bands, task cards, mood faces by score, actor dots, actor legend, vertical layout when narrow.
- No config keys, math, or links. `turnToFit`.

### kanban (`pele:src/diagrams/kanban/`)
- Header `kanban`. Indented outline: columns and cards. `@{ ... }` YAML metadata accepts `shape` (must be lowercase, no `_`), `label`, `icon`, `assigned`, `ticket`, `priority`; decorations `::icon(...)` and `:::class` via outline parser.
- Draws columns with title and card count, cards, priority stripe (very high/high/low/very low colors), icon, ticket, assignee.
- Ticket links use `kanban.ticketBaseUrl` replacing `#TICKET#`; rendered in `links`. Config: `kanban.sectionWidth`, `ticketBaseUrl`. Math enabled.
- No layered layout. Width handling wraps columns/titles using `maxWidth`.

### mindmap (`pele:src/diagrams/mindmap/`)
- Header `mindmap`. Indented outline with ids/descriptions, node shapes (`[ ]`, `( )`, `(( ))`, `))`, `{{ }}`, `)`), decorations `::icon(...)` and `:::class`, markdown labels.
- Draws branches left/right from root, root stadium, rounded/rect/circle/cloud/bang/hex shapes, pills for branching nodes, plain text leaves, curved/stepped branch edges, icon boxes.
- Config: `mindmap.maxNodeWidth`. Math enabled. Palette `cScale1..cScale8`.
- No links or layered layout. `turnToFit` switches to indented outline when narrow.

### packet (`pele:src/diagrams/packet/`)
- Header `packet` or `packet-beta`. Title/accessibility text and field lines `start-end: label`, `start: label`, `+bits: label`.
- Draws bit rows with bit numbers, field rectangles, labels; vertical layout when turned down.
- Config: `packet.bitsPerRow`, `bitWidth`, `rowHeight`, `paddingX`, `paddingY`, `showBits`, `bitOrder`.
- No math, links, or layered layout. `turnToFit`, `titleRoom`. Rejects non-contiguous/backward/zero-bit fields (`model.ts`).

### pie (`pele:src/diagrams/pie/`)
- Header `pie` (optional `showData`). Title/accessibility text and `"label" : value` slices; negative values rejected; duplicate labels keep first value.
- Draws pie or donut arcs, percentage labels inside or outside, legend with swatches and optional values, title.
- Config: `pie.textPosition`, `donutHole`, `legendPosition`. Palette `pie1..pie8`. `highlightSlice` is not read by the renderer (not checked whether intended).
- No math, links, or layered layout. `fitWidth`; legend moves bottom when tight. Issue #162 concerns many small slices.

### quadrant (`pele:src/diagrams/quadrant/`)
- Header `quadrantChart`. Title/accessibility text, x-axis/y-axis labels with delimiter, quadrant1-4 labels, points `label: [x, y]`, `classDef` and `:::` styles (radius, color, stroke-color, stroke-width; other keys are semantic errors).
- Draws 2×2 rounded tiles, quadrant labels, axis labels, points, point labels; markdown labels supported.
- Config: `quadrantChart.titleFontSize`, `quadrantLabelFontSize`, `xAxisLabelFontSize`, `yAxisLabelFontSize`, `pointLabelFontSize`, `chartWidth`, `chartHeight`, `quadrantPadding`, `xAxisLabelPadding`, `yAxisLabelPadding`, `titlePadding`, `xAxisPosition`, `yAxisPosition`, `quadrantTextTopPadding`, `pointRadius`, `pointTextPadding`.
- No links, math, or layered layout. `capWidth`.

### radar (`pele:src/diagrams/radar/`)
- Header `radar-beta`. Statements: title/accessibility text, `axis`, `curve` values, `showLegend`, `graticule` (circle/polygon), `ticks`, `min`, `max`.
- Draws graticule polygons/circles, spokes, axis labels, curves or polygons with fill/stroke, legend swatches.
- Config: `radar.width`, `height`, `axisScaleFactor`, `axisLabelFactor`, `curveTension`, `marginLeft`, `marginRight`, `marginTop`, `marginBottom`. Palette `cScale0..cScale7`.
- No math, links, or layered layout. `fitWidth`. Curves missing a value for every axis are skipped.

### railroad (`pele:src/diagrams/railroad/`)
- Headers `railroad-beta`, `railroad-ebnf-beta`, `railroad-abnf-beta`, `railroad-peg-beta` (case-insensitive). Four grammars (IR, EBNF, ABNF, PEG); title/accessibility text; repeated rule names are drawn again, lookup uses the later definition.
- Draws rules with name heading, track paths, tarmac/nonterminal boxes, rounded/dashed boxes, loops/repeats with counts, arrowheads, start/end markers.
- Config: `railroad.fontSize`, `padding`, `horizontalSeparation`, `verticalSeparation`, `arcRadius`, `markerRadius`, `strokeWidth`, `showMarkers`.
- No math, links, or layered layout. `tighten`, `titleRoom`.

### requirement (`pele:src/diagrams/requirement/`)
- Header `requirement` or `requirementDiagram`. Requirement and element definitions with type/name/id/text/risk/verification, relationships (contains/copies/derives/satisfies/verifies/refines/traces), `direction`, `style`, `classDef`, `class`, accessibility text.
- Draws requirement/element boxes with stereotype, name, divider and field rows; relationship edges with containment/arrow markers and labels.
- Config: none read. Math enabled. Layered layout. `turnToFit`. Style copying has a cap (`MAX_STYLE_COPIES` in `db.ts`).

### sankey (`pele:src/diagrams/sankey/`)
- Header `sankey` or `sankey-beta`. CSV rows `source,target,value` (quoted fields supported); title/accessibility text.
- Draws node bars, curved width-proportional links, labels with optional values/prefix/suffix; gradient links only when `idPrefix` is set.
- Config: `sankey.width`, `height`, `nodeWidth`, `nodePadding`, `showValues`, `prefix`, `suffix`, `labelStyle`, `nodeAlignment`, `linkColor`, `nodeColors`.
- No math, links, or layered layout. `fitWidth`. Non-numeric value start is a syntax error (documented difference).
- Unicode names are accepted in quoted and unquoted CSV fields (`website/src/content/docs/compatibility.md`).

### sequence (`pele:src/diagrams/sequence/`)
- Header `sequenceDiagram`. Participants/actors (alias, create/destroy), boxes, messages with many arrow/line types, notes, activations, loops/alt/opt/par/critical/break/rect, `autonumber`, `link`/`links`/`properties`/`details`, title/accessibility text, wrap config.
- Draws lifelines, actor figures/boxes, messages with markers, notes, frame boxes, activation bars, autonumber counters, rect fills. Math enabled.
- Links statements are parsed but render returns no `links` and draws no anchors.
- Config: `wrap` (top level), `sequence.wrap`, `hideUnusedParticipants`, `messageAlign`, `mirrorActors`, `rightAngles`, `showSequenceNumbers`.
- No layered layout. `tighten`/width passes. Issue #147 concerns autonumber (note says item 1 not reproduced).

### state (`pele:src/diagrams/state/`)
- Header `stateDiagram` (matches `stateDiagram-v2`). States/descriptions, composites and concurrent regions, `direction`, transitions, notes, fork/join/choice, `classDef`/`class`/`style`, `click` links (tooltip form supported), title/accessibility text.
- Draws state boxes, composite clusters/dividers, fork/join bars, choice circles, notes, transition markers/labels; math enabled.
- Links via `click` render with `target="_blank"` and appear in `links`; callbacks none.
- Config: `state.wrappingWidth`, `nodeSpacing`, `rankSpacing`; `flowchart.curve`. Layered layout. `turnToFit`.

### swimlane (`pele:src/diagrams/swimlane/`)
- Header `swimlane-beta`. Same syntax and model as flowchart (`parse: flowchart.parse`); top-level subgraphs become lanes; nodes outside lanes join a default unnamed lane; subgraph `direction` is ignored.
- Draws lanes as full-length outlines with a title band (rotated when sideways), plus flowchart shapes/edges/labels. Math enabled.
- Parse reads `flowchart.inheritDir`; render uses an object `swimlane` config in place of `flowchart` (`curve`, spacing, wrapping), otherwise `flowchart`. Links through flowchart `click`.
- Layered layout via flowchart/`src/layout/lanes.ts`. maxWidth behaviour is flowchart's.

### timeline (`pele:src/diagrams/timeline/`)
- Header `timeline`, `timeline lr`, `timeline td`. Title/accessibility text, `section`, period lines, `: event` lines.
- Draws section headers, period boxes, event boxes, axis arrow, horizontal or vertical layout.
- Config: `timeline.disableMulticolor`. Palette `cScale0..cScale7`. Math disabled.
- No links or layered layout. `turnToFit`; vertical width uses `maxWidth`. Period/event text widens to a cap then is cut.

### treemap (`pele:src/diagrams/treemap/`)
- Header `treemap` or `treemap-beta`. Indented sections/leaves, leaf `name: value` (commas allowed), `:::class`, `classDef`, title/accessibility text.
- Draws squarified nested rectangles, section headers, leaf values (with `valueFormat`), tooltips listing ancestor path, style overrides, series colors by top-level branch.
- Config: `treemap.nodeWidth`, `nodeHeight`, `padding`, `diagramPadding`, `showValues`, `valueFormat`. Palette `cScale0..cScale7`.
- No math, links, or layered layout. `capWidth`, `titleRoom`.

### treeview (`pele:src/diagrams/treeview/`)
- Header `treeView-beta`. Indented names (trailing `/` marks a directory), annotations `:::class`, `icon(...)`, `##description`, title/accessibility text; box-drawing input (`├──`, `└──`, `│`) is preprocessed into indentation.
- Draws tree rows with indentation guides, labels, file/folder icons; built-in glyphs folder and file, other icon names go to the `icons` resolver.
- Config: `treeView.paddingX`, `paddingY`, `rowIndent`, `lineThickness`, `showIcons`, `defaultIconPack`, `filenameIcons`, `extensionIcons`.
- No math, links, or layered layout. `tighten`. Errors remap to original lines after box-drawing preprocessing.

### usecase (`pele:src/diagrams/usecase/`)
- Header `usecase-beta`. Actors, use cases (ellipse/rect shapes), business use cases, system boundaries, notes, include/extend/association/other relationships, `direction`, `style`/`classDef`/`class`, stereotypes, JSON declarations, metadata, title/accessibility text.
- Draws actor figures, use case ellipses/rects, business arcs, boundary tabs, notes, JSON note tables, relationship markers/labels. Math enabled.
- No links are emitted (graph edges carry an internal flag, but render returns none).
- Config: `usecase.nodeSpacing`, `rankSpacing`. Layered layout. `turnToFit`.

### venn (`pele:src/diagrams/venn/`)
- Header `venn-beta`. `set`, `union`, `text` (including indented `text` under set/union), `style` statements, title/accessibility text; unknown set ids in union error.
- Draws set circles, overlap regions, region labels, style overrides; palette `venn1..venn8` (repeats configured colors).
- No config keys, math, links, layered layout, or maxWidth adaptation.

### wardley (`pele:src/diagrams/wardley/`)
- Header `wardley-beta` (case-insensitive). `title`/accessibility text, `size`, `evolution` stages/boundaries, `anchor`, `component` (label/inertia/strategy), `evolve`, `pipeline`, `note`, `annotations`/`annotation`, `accelerator`/`deaccelerator`, links/arrows.
- Draws axes/grid/stages, anchors (bold labels), components/strategies (circles), pipelines, notes, evolution dashed arrows with open circles, link arrows/labels, annotations and annotation list.
- Config: `wardley-beta.width`, `height`, `showGrid`. No math or links; no layered layout. `fitWidth`; tight mode wraps labels.

### xychart (`pele:src/diagrams/xychart/`)
- Header `xychart` or `xychart-beta`. Title/accessibility text, `x-axis`/`y-axis` titles with ranges or categories, `bar` and `line` series with optional names and point labels.
- Draws bars, lines, axes/ticks, category/value labels, legend, optional data labels, optional title; horizontal orientation supported.
- Config: `xyChart.width`, `height`, `chartOrientation`, `showDataLabel`, `showTitle`, `showLegend`, `xAxis.showLabel`, `yAxis.showLabel`. Palette `themeVariables.xyChart.plotColorPalette`.
- No math, links, or layered layout. `capWidth`. Empty plot is a semantic error.

## Shared features

### Front matter and directives (`pele:src/preprocess.ts`)
- Leading `---` fenced YAML, optionally indented, is removed before parsing; `title` becomes the diagram title; `config` is deep-merged into the config (unsafe keys `__proto__`, `constructor`, `prototype` skipped); `displayMode` sets `config.gantt.displayMode`. Invalid YAML is a syntax error. Custom YAML reader: no anchors/aliases (per `tests/compat/agentflow/SKIPPED.md`).
- `%%{wrap}%%` sets `config.wrap = true`; `%%{init: {...}}%%` and `initialize` parse JSON and deep-merge into config, ignoring bad JSON; quote characters are normalized to `"` before matching. Other directives are removed.
- `%%` comment lines are stripped, except `keepComments` types (agentflow, eventmodeling) keep them in the parsed text for source positions.
- `#name;` entity codes are encoded to placeholders before parsing and decoded in labels/ids/links.
- Line endings are normalized. Leading whitespace is trimmed. HTML tag attribute quotes are normalized to single quotes before parsing.
- Parse options: `limit` (default 50,000 chars), `outputLimit` (default 4,000,000 chars), `maxEdges` (default 5,000, passed to flowchart/agentflow). Deep nesting RangeErrors become limit errors.

### Themes and CSS variables (`pele:src/svg/theme.ts`, `pele:src/svg/palette.ts`, `website/src/content/docs/theming.md`)
- Root SVG has class `pele` and `pele-<type>`, `viewBox`, `width`/`height`, inline root variables mapping `--pele-*` to private aliases (`--_bg` etc.). `responsive !== false` adds `max-width:100%;height:auto`.
- Public variables: `--pele-bg`, `--pele-fg`, `--pele-fg-on-light`, `--pele-fg-on-dark`, `--pele-muted`, `--pele-line`, `--pele-surface`, `--pele-surface-alt`, `--pele-border`, `--pele-accent`, `--pele-critical`, `--pele-error`, `--pele-font`, `--pele-font-mono`, `--pele-title-weight`, `--pele-heading-weight`, `--pele-bold-weight`, `--pele-radius`, `--pele-series-1`…`--pele-series-8`.
- Mermaid themes do not apply. `themeVariables` only set series palettes: xychart `xyChart.plotColorPalette`; pie `pie1..8`; git `git0..7`; timeline/radar/treemap `cScale0..7`; mindmap `cScale1..8`; venn `venn1..8`. Colors are validated; only `--pele-*` vars allowed inside `var()`.
- Diagram styles (`style`, `classDef`) accept a filtered set of shape/text properties; `!important`, unsafe values (`url(`, `expression(`, `javascript:`, `<>{};\`, `@import`, etc.) are dropped. There is no stylesheet; colors are presentation attributes/inline style. Labels on explicit fills choose `--pele-fg-on-light`/`--pele-fg-on-dark`.
- `useMaxWidth: false` in a diagram's config section makes `responsive` default to false (`pele:src/core.ts`).

### Labels, markdown, HTML, icons, math (`pele:src/text/label.ts`, `icons.ts`, `math.ts`)
- Labels are SVG `<text>` with `<tspan>` lines/spans, measured via `TextMeasurer` (canvas in browsers, built-in width table elsewhere, or host `measurer`). Line breaks: `<br>`, literal `\n`, backslash-n. Wrapping: `wrappingWidth`/`maxNodeWidth`/config and width fitting; CJK breaks between characters.
- Inline HTML styling supported by label parser: bold (`b`/`strong`), italic (`i`/`em`/`cite`/`dfn`/`var`), mono (`code`/`kbd`/`samp`/`tt`), sub/sup, underline (`u`/`ins`). Markdown emphasis (`*`, `_`) in labels marked markdown (flowchart/markdown strings, quadrant, usecase, kanban, etc.); class members and titles stay text.
- Arbitrary HTML labels are not rendered as HTML; markup is parsed into text spans. Compatibility doc says "Arbitrary HTML labels are not supported."
- Icons: `fa:fa-*` (and `fab/fas/far/fak/fal/fad` pattern) are replaced by markup from the host `icons` resolver; unknown names are omitted. Built-in symbols: architecture (database, server, disk, internet, cloud), treeview (folder, file); treeview `icon(...)`, mindmap `::icon(...)`, kanban `icon` metadata and flowchart icon shapes all route through the resolver.
- Math `$$...$$` is enabled only where `math: true`: block, class, er, flowchart/swimlane, kanban, mindmap, requirement, sequence, state, usecase. Host `math(tex, size)` returns `{svg, width, height}` or `{html, width, height}`; without a resolver or markup the TeX source is shown. Titles and class members stay text. HTML math is placed in `<foreignObject>`.

### Links, images, security (`pele:src/util/url.ts`, `website/src/content/docs/security.md`)
- Link-producing types: flowchart/swimlane (`click`), agentflow (`click`), class (`link`/`click`), state (`click`), gantt (`click` href), kanban (`ticketBaseUrl`), c4 (`$link`). ER only wraps an entity with class `internal-link`. Sequence parses link statements without output.
- Each rendered link is added to `links` as `{id, href, internal}`; internal links carry raw note names in `href` and a `data-href`. Hosts must sanitize navigation.
- `links` and `images` options default true. Default link schemes `http`, `https`, `mailto`, `tel`; default image schemes `http`, `https`; `javascript:`, `data:`, `vbscript:` always blocked; relative URLs allowed. `linkSchemes`/`imageSchemes` replace defaults. `linkRel` defaults to `noopener`; empty string omits `rel`. `click` callbacks are ignored.
- URLs in source are sanitized; icons and math markup are inserted as supplied by the host and are not filtered by Pele.
- Output is escaped SVG text; no scripts or event handlers are emitted from diagram text. `sanitize` option on `mount()` passes each SVG through host sanitizer.

### Accessibility text (`pele:src/svg/root.ts`)
- `accTitle` and `accDescr` (line, `{}` block, `accDescr:` forms; per-type tokens) become `<title id="<prefix>-title">` and `<desc id="<prefix>-desc">`; root gets `aria-labelledby` / `aria-describedby`.
- Root has `role="graphics-document document"` and `aria-roledescription="<type>"`. Block does not accept accessibility statements via grammar (model note).
- Error messages include source snippets; `mount()` shows summaries.

### Render API options (`pele:src/types.ts`, `website/src/content/docs/api.md`)
- `render(source | model, options)` returns `{svg, width, height, type, mermaidType, links}`. `parse()` returns a model reusable across widths. `detectType()`, `supports()`, `register()`.
- Options: `measurer`, `fontFamily`, `fontFamilyMono`, `monospace` (`members`, `attributes`, `files`, `messages`), `fontSize` (default 16), `idPrefix`, `responsive` (default true unless `useMaxWidth: false`), `maxWidth`, `autoDirection` (default true), `directionBreakpoint` (default 640), `padding` (default 8), `limit`, `outputLimit`, `maxEdges`, `linkSchemes`, `imageSchemes`, `links`, `images`, `linkRel`, `icons`, `math`, `config`, `now`.
- Error class `PeleError` with `code` (`unsupported-diagram`, `syntax`, `semantic`, `limit`), `type`, `mermaidType`, `line`, `column`, `snippet`. Parse errors carry positions mapped through preprocessing; types with `keepComments` preserve source line mapping.
- Not all options affect every type: `now` only Gantt; `monospace` only listed text parts; `math` only math-enabled types; `config` only sections read by each type (above). `theme` config is not read.

### Mount and zoom (`pele:src/mount.ts`, `pele:src/zoom.ts`)
- `mount(element, text, options)` renders into an element; `update(text, options)`, `refresh()`, `destroy()`; members `result`, `source`, `error`, `zoom`. Errors show over the dimmed last drawing or alone; `onError`; `onRender` after each draw; `sanitize` before insertion.
- Reads fonts from `--pele-font`, `--pele-font-mono` or container computed styles; observes resize (rAF-coalesced ResizeObserver) and waits for pending document/global fonts, redrawing after load. Hidden elements wait; out-of-document elements draw a guess. `maxWidth` defaults to container width unless given.
- Width fitting: renders natural size; if container is narrower, tests `maxWidth: 1` to learn whether the type adapts (`adapts`), then renders at the available width. For an LR flowchart/swimlane, that can mean multiple layout passes (`turnToFit` + `tighten`).
- `zoom` defaults `'auto'`: enabled when the diagram shrinks to fit; `true` always, `false` off, or `ZoomOptions`. `enableZoom(element, options)` adds zoom to existing markup.
- Zoom controls: pinch, Ctrl/⌘+wheel, drag to pan when zoomed, double-click toggles zoom/reset, keys `+`/`=`/`-`/`0`/Escape/arrows. `maxScale` default 3, `controls` default true, `labels` for accessible names, `always` default false. Buttons positioned with `--pele-zoom-top/right/bottom/left`, cursor `--pele-zoom-cursor`. Zoom uses `viewBox` framing and restores styles; redraw/resize resets. `Zoom` exposes `scale`, `fit`, `zoomBy`, `zoomTo`, `reset`, `refresh`, `destroy`.
- Ergonomic limits: zoom only while drawing is larger than box or `always`; wheel without modifier scrolls page; buttons hidden when diagram fits; keyboard access when zoomable.

### Cross-type notes and limits
- Errors are per-type (`PeleError` codes above); source positions are mapped back through comment/front-matter/directive removal, and through treeview box-drawing preprocessing and sankey CSV trimming.
- Several types have semantic guards from Mermaid parity: pie negative values, packet contiguity, sankey non-numeric value, xychart empty plot, quadrant invalid style keys/values, kanban bad YAML/shape, mindmap multiple roots, eventmodeling duplicate frame ids, requirement style-copy cap, gantt work cap, `maxEdges` for flowchart/agentflow.
- `theme:` in front matter is not consumed by Pele (issues note #121 mentions Gantt ignoring `theme:`). Pele theming is CSS variables; Mermaid `themeVariables` only palette series.
- Not checked: exact syntax coverage beyond each parser's tokens and corpus examples; which issue numbers correspond to types not named in `pele-issues.md`; whether omitted Mermaid config keys are intentionally unsupported.

## Suggested build order

Cheap non-layered types first, using source size and shared primitives as the guide; defer the layered engine family.

1. **Shared kernel and smallest primitives:** `src/svg` (root, builder, shapes, markers, theme, palette), `src/text` (label, measurer, icons, math), `src/preprocess` (front matter, directives, entities), `src/core` detect/parse/render/limits, `mount`/`zoom`. Then `info`, `pie`, `packet`, `pie`-like `quadrant`? Start with `info` (121 lines), `packet` (362), `pie` (360). Reason: tiny models, exercise SVG root/CSS variables, text measurement, legends, fitWidth/turnToFit.
2. **Outline and list diagrams:** `mindmap` (398), `kanban` (406), `ishikawa` (481), `timeline` (526), `journey` (521), `treeview` (663). Reason: share outline/indentation and text layout; no layered layout; exercise icons, palette, and narrow-width turning. `treeview` also adds preprocessing and icon maps.
3. **Small chart/coordinate diagrams:** `radar` (568), `treemap` (578), `quadrant` (974), `xychart` (1065), `venn` (1040), `cynefin` (614). Reason: self-contained geometry/axes; each tests a different config/palette path; venn and cynefin are static (no maxWidth), radar/treemap/quadrant/xychart use fitWidth/capWidth.
4. **Data and notation formats:** `eventmodeling` (802), `sankey` (891), `git` (923), `gantt` (2159). Reason: text/CSV/structured models; `gantt` last of this group because dates, tasks, links, `now`, sections and axis formatting are the largest non-layered feature set. `sankey` depends on CSV lexer and gradient/idPrefix rules; `git` on lanes/branches.
5. **Box/diagram DSLs without layered layout:** `architecture` (1369), `block` (2149), `c4` (2112), `railroad` (1668), `sequence` (2800). Reason: architecture/block/c4 add boxes, icons, routing, boundaries and style checks; railroad adds four grammars and track rendering; sequence is large (actors, frames, wrap, math) but still no layered layout. `block` and `c4` exercise shape/boundary routing similar to later layered types.
6. **Layered layout family:** build `src/layout/compound.ts` (nodes, ports, edge routing, groups, direction, wrapping) first; then `flowchart` (3050, also drives `swimlane` wrapper 80), `state` (2291), `class` (2317), `er` (1823), `requirement` (1406), `usecase` (3099), `agentflow` (3781). Order within the family: `flowchart` first because it exercises the widest shape/edge/click/style surface and supplies swimlane; then `state`, `class`, `er` (simpler graph features over the same engine), then `requirement` and `usecase` (markers and boundaries), then `agentflow` (flowchart-like lexer plus metadata/connectors). All require compound layout, `turnToFit`/`tighten`, math, and layered routing; `maxEdges` applies to flowchart/swimlane/agentflow.
Fix each type's open issues while building it, with a test for each. They are not a later step.
