# What people report about Pele

Snapshot: 2026-12-31, Pele 1.13.0 (`3a2f075`). Source: every issue (97), pull request (84) and conversation comment (116) on `obsidianmd/pele`. There were no inline review comments.

## Summary

People like Pele. The frustration is with three things:

1. **Fixes are not landing.** The last commit and release were on 30 October (US time), and the last maintainer comment was on 3 November. 36 issues and 33 pull requests are open. [#181](https://github.com/obsidianmd/pele/issues/181) asks whether the project is active.
2. **Obsidian 1.15 moved everyone from Mermaid to Pele.** Existing notes lost full-width Gantt charts, `theme:` settings, state-diagram links and edge animation.
3. **The same few faults recur across diagram types.** Text is measured differently from how it is drawn, width limits are honoured by some types only, and zoom and resizing interfere with each other.

Nobody complains that ordinary diagrams render slowly.

## Maintenance

| | Oct | Nov | Dec |
|---|---:|---:|---:|
| Commits | 424 | 0 | 0 |
| Issues opened | 62 | 25 | 10 |
| Pull requests opened | 52 | 27 | 5 |

- 25 of the 36 open issues already have at least one open pull request that addresses all or part of them.
- One contributor, `dhruv1220`, wrote 25 of the 33 open pull requests.
- Closed pull requests understate acceptance: 20 of 51 show as merged, and many others were applied by hand and credited in a comment.

## Open issues by cause

Each open issue appears once.

| Cause | Issues | Count |
|---|---|---:|
| Zoom | #105 #112 #113 #130 #131 #132 #154 | 7 |
| Links and folding | #141 #165 #178 | 3 |
| Layout and routing | #110 #119 #128 #138 #170 #175 | 6 |
| Text, fonts and measurement | #123 #124 #145 #148 #164 #166 | 6 |
| Mermaid visual parity and chart drawing | #28 #114 #147 #152 #153 #162 | 6 |
| Fitting the available width | #121 #142 #167 | 3 |
| Syntax | #157 #168 | 2 |
| Website and playground | #7 #169 | 2 |
| Project health | #181 | 1 |

### Most damaging

| Issue | What happens |
|---|---|
| #162 | A pie with many small slices leaves part of the circle blank, so the chart misstates the data |
| #154 | Zooming in is undone at once when a scrollbar appears (Obsidian and Chrome) |
| #121 | Gantt charts stay 800 px wide and ignore `theme:` |
| #128 | An edge to an enclosing subgraph is hidden or points at nothing |
| #138 | An unrelated service sits on the line between two others and looks connected |
| #124, #164 | Text overflows its box: emoji on servers, `system-ui` in Firefox on macOS |
| #148 | Emoji are corrupted on some JavaScriptCore builds, by the code that fixed #72 |
| #165 | Tapping a link crashes Obsidian on Android; the cause may be Obsidian, not Pele |

### Requests

- **Layout control:** registered layouts such as ELK (#163, the most-reacted item, with 2), square corners (#175), straight block edges (#117)
- **Interaction:** save and restore the view (#105), drag before zooming (#113), fold subgraphs (#178)
- **Styling:** `var()` in inline styles (#152), legend position (#28), system colour scheme (#126)
- **Output:** PNG export (#169). A CLI (#86) was left open to a separate request

Declined upstream: ASCII output (#86), bundled themes (#85), Rust (#94), edge-label padding (#125).

## What was checked here

Run against 1.13.0 in Node 26 on an M1 Pro, with `research/repro-open-issues.mjs`:

| Result | Issues |
|---|---|
| Reproduced | #119 #121 #123 #128 #141 #142 #145 #152 #153 #157 #162 #166 #167 #168 |
| Consistent with the report, not compared with a browser | #124 |
| Not reproduced | #148 on this Mac's JavaScriptCore; the report says it depends on the engine build. #147 item 1: a minimal `autonumber` diagram does draw its numbers |
| Not tested | #154, #164 and the other issues that need a browser or phone; the rest by reading only |

`rgb(1,2,3)` in a `style` line also fails to parse, the same fault as #152.

### Can the open pull requests be used?

Yes. Each of the 33 merges cleanly on `main` by itself. Merged one after another in number order, 27 go in and six conflict with earlier ones: #120, #133, #134, #146, #160 and #163.

With those 27 merged, the type check passes and so do all 7,065 tests (6,992 before). That shows they are compatible, not that each is right. #111 and #140 both fix the same issue, as do #120 and #158, and #117 and #160.

At least one is wrong. With #129 merged, the arrow in #128's first example ends on the subgraph's border but runs through the node it starts from (the node spans y 48 to 96, the line y 48 to 109). Its test checks only the tip.

### Speed

Median times in Node, with Pele's estimated text widths. Browser text measurement and page painting are not included.

| Diagram | Parse | Layout and SVG |
|---|---:|---:|
| Pele's 114 flowchart docs examples, all together | 3.6 ms total | |
| 50 nodes, 69 edges | 0.3 ms | 2.4 ms |
| 500 nodes, 699 edges | 1.0 ms | 12.9 ms |
| 2,000 nodes, 2,799 edges | 4.1 ms | 47.9 ms |
| 60 subgraphs × 20 nodes, 1,740 edges | 2.4 ms | 55.8 ms |

- A warmed-up five-node flowchart takes 0.044 ms.
- Loading the full bundle takes 16.6 ms and the first render another 6.0 ms, over 100 times the cost of a warm render.
- The full bundle is 270 kB gzipped. Core plus one type is 26 to 71 kB.
- `mount()` can render three times when a diagram does not fit: at natural size, at a trial width of 1 px, and at the real width (`src/mount.ts`, `fit`). For a left-to-right flowchart, the last two each make up to four layout passes (`turnToFit` and `tighten` in `src/diagrams/common/fit-width.ts`), so one mount can take nine.
- With 20 subgraphs, time falls from 32 ms at 330 edges to 14 ms at 430. Pele skips its repeated ordering passes above fixed sizes (`MAX_ORDERED_PORTS`, `MAX_ORDERED_EDGES`), which likely explains the drop. If so, layout quality changes abruptly there too.
