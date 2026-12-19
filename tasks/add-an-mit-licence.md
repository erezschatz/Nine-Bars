# Add an MIT licence

## Context

Asked by the developer on 2026-12-19, with the go-ahead for task 01: "add an MIT license while you're at it".

**Promise** — Anyone who finds the repository knows on what terms they may use it.

**Acceptance**

- [x] The agent adds a `LICENSE` file holding the MIT licence text, with the year and the copyright holder
- [x] `package.json` and the README name the licence

## What was done

`LICENSE` holds the MIT licence, copyright 2026 Erez Schatz, the same text as the Unities plugin's. `package.json` says `"license": "MIT"`, and the README has a *Licence* section pointing at the file.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file; it had not seen the work. It found both boxes to hold.
