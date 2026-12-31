# blood-pele

A planned successor to [Pele](https://github.com/obsidianmd/pele), the Mermaid-to-SVG renderer.

**Status: proposal.** There is no renderer code here yet.

- [What people report about Pele](docs/research/pele-issues.md): all 97 issues and 84 pull requests, grouped by cause
- [Architecture proposal](docs/architecture.md): what to keep, what to change, and in what order

`research/` holds the scripts behind the numbers. Each takes the path of a built Pele checkout:

```sh
node research/repro-open-issues.mjs /path/to/pele
node research/stress.mjs /path/to/pele
```

Pele is MIT licensed, © 2026 kepano. Any code taken from it keeps that notice, and the notices of the Mermaid specs and Lucide icon it includes.
