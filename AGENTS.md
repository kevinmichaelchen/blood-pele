# blood-pele

A Mermaid-to-SVG renderer written from scratch in Blood 0.0.28.

Read [docs/architecture.md](docs/architecture.md) first. [docs/parity.md](docs/parity.md) lists what each diagram type must do.

## Rules

- **Blood only.** The one exception is the small JavaScript loader a browser needs. Do not add others.
- **Write it, do not port it.** Pele is a reference for behaviour. Do not translate its source or Blood's `pkg/mermaid` line by line.
- **Do not repeat Pele's bugs.** They are listed in [docs/research/pele-issues.md](docs/research/pele-issues.md). Add a test for each one your type could have.
- Diagram text is untrusted. No input may trap, hang, or produce a script or unsafe link. Bound every loop by input size, and enforce `scene.Options` limits.
- Match text with `scene.matches_at`, never by cutting a slice of a fixed length: a slice that ends inside a wide character traps.
- The same input must give the same output. No clocks, randomness or unordered iteration.
- Comments explain why, briefly. No comments that restate code.

## Layout

| Package | Holds |
|---|---|
| `packages/scene` | Source reading, drawing model, text measuring, SVG output, checker |
| `packages/graph` | Layered layout for boxes and arrows. Knows nothing about Mermaid or SVG |
| `packages/<type>` | One diagram type: `parse(src, options)` and `draw(model, src, options, measure)` |
| `packages/pele` | Picks the type |
| `packages/cli` | Command-line tool |
| `packages/view` | Zoom and pan arithmetic. Knows nothing about browsers |
| `packages/web` | What the browser calls, built by `web/build.sh` |
| `examples` | One diagram of each type, shown in the README. `examples/draw.sh` draws them again after a change to the output |
| `web/pele.js` | The loader: fonts, elements and events only. Anything that can be worked out without the page belongs in `packages/view` |

`packages/pie` is the pattern to copy. Shared code goes in `scene` only when two types need it.

## Checks

```sh
export PATH="$HOME/.blood/bin:$PATH"
blood check && blood lint && blood test --engine native
blood build cli.main --release -o ./pele
```

- Keep `--engine native`: the same tests take about 15 seconds instead of two minutes. While working on one type, `blood test --engine native packages/<type>` takes about two.
- Every type needs a random-input test that runs `scene.check` on the result, like the last test in `packages/pie/pie_tests.blood`.
- Mark boxes, containers and edges with the right `Role`. The checker ignores what is not marked.
- A package that does not parse blocks every other package's tests. Develop in a scratch workspace and copy in only code that passes.

Language help: `blood guide`, `blood guide std`, `blood show --docs NAME`.
