# blood-pele

A Mermaid-to-SVG renderer written from scratch in [Blood](https://blood-lang.org). It aims to match [Pele](https://github.com/obsidianmd/pele)'s features, fix the bugs Pele never got to, and run faster.

**Status:** the command-line tool draws all 33 of Pele's diagram types. The browser viewer, PNG export and some extras are not built yet. See the [plan](docs/architecture.md).

```sh
blood build pele.main --release -o ./pele
./pele diagram.mmd -o diagram.svg
```

| Option | Effect |
|---|---|
| `-o FILE` | Write to a file instead of standard output |
| `--width PX` | Fit the drawing to this width |
| `--theme light\|dark\|css` | Fixed colours, or CSS variables the page can set (default) |
| `--check` | Also report drawing faults such as overlaps and overflowing text |

- [Architecture and plan](docs/architecture.md)
- [What each diagram type must do](docs/parity.md)
- [What people report about Pele](docs/research/pele-issues.md)
