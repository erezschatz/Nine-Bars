# Nine Bars

One person's baseball suite: a phone app to score games, a diary of what was scored, and
official stats pulled from MLB for commentary. Phase 1 builds the rules engine and the
phone scorer and, alongside them, the server and the first stats page.

- What it is and how it is built: `docs/SPEC.md`
- What was decided: `docs/DECISIONS.md`
- What comes next: `docs/PLAN.md`

## Setup

Node 22.18 or later, pnpm, and git. Then, once:

    pnpm install
    pnpm test

`pnpm install` brings the type-checker and turns on the repository's commit check. Tools and versions:
`docs/SETUP.md`. How to work on a task: `docs/working-on-a-task.md`.

This repository is run under [the Unities](https://github.com/erezschatz/Unities), in the
strict staging: every commit that changes source carries its test, its doc line and its
task record.

## Licence

MIT. See `LICENSE`.
