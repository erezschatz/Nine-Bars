# Setup

Read this for toolchain problems. For how to work on a task, read
`docs/working-on-a-task.md`.

## What is needed

| Tool | Version | For |
|---|---|---|
| Node | 22.18 or later | Runs the engine's TypeScript directly and its tests; runs the Unities gate and compilers. |
| git | any recent | The gate and the changelog compiler call it. |

Nothing is installed with `npm install` for the engine: it has no dependencies.

The phone's toolchain is not listed yet. Task `06` chooses the phone framework and adds
its tools and versions here.

## Once, after cloning

    npm run prepare

This points git at the repository's own hook folder (`.githooks/`), so that a commit made
from a shell is checked like one made through an agent. `npm install` runs it too.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Runs the engine's tests (`engine/test/**/*.test.ts`) with `node --test`. Takes well under a second. |
| `npm run test:gate` | Runs the Unities gate's own tests. They build throwaway git repositories and take about five minutes; run them after the gate's files are replaced by a newer version of the plugin, not for daily work. |
| `npm run record` | Compiles `docs/DECISIONS.md` and `docs/PLAN.md` from `tasks/`. Run before each commit. |
| `npm run changelog -- <version>` | Compiles `CHANGELOG.md` from the task records, at a release. |
| `node .claude/hooks/check-unit.mjs --staged` | Says what the staged commit still lacks. Prints nothing when it is complete. |

## Machines

The developer works on macOS and on WSL2 under Windows. Task `01` records the Node
version each machine ran the tests with.
