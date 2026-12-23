# Setup

Read this for toolchain problems. For how to work on a task, read
`docs/working-on-a-task.md`.

## What is needed

| Tool | Version | For |
|---|---|---|
| Node | 22.18 or later | Runs the engine's TypeScript directly and its tests; runs the Unities gate and compilers. |
| pnpm | the one `packageManager` in `package.json` names | Installs the development dependencies and runs the scripts. |
| git | any recent | The gate and the changelog compiler call it. |

The engine needs nothing installed to run. `pnpm install` brings the two development
dependencies: `typescript`, which checks the types, and `@types/node`.

The phone's toolchain is not listed yet. Task `06` chooses the phone framework and adds
its tools and versions here.

## Once, after cloning

    pnpm install

This installs the type-checker and also points git at the repository's own hook folder
(`.githooks/`), so that a commit made from a shell is checked like one made through an
agent. `pnpm prepare` does the second part alone.

    pnpm fetch:game

This downloads the MLB game feed that `engine/test/mlb.test.ts` reads. The feed is MLB's
data, so git ignores it. Without it `pnpm test` still passes, and reports the tests that
need it as skipped.

## Commands

| Command | What it does |
|---|---|
| `pnpm test` | Checks the types, then runs the engine's tests (`engine/test/**/*.test.ts`) with `node --test`. Takes a second or two. |
| `pnpm typecheck` | Checks the types alone (`tsc --noEmit`). Writes no files. |
| `pnpm test:gate` | Runs the Unities gate's own tests. They build throwaway git repositories and take about five minutes; run them after the gate's files are replaced by a newer version of the plugin, not for daily work. |
| `pnpm fetch:game` | Downloads the MLB game feed the real-game tests read, into `engine/test/`. |
| `pnpm record` | Compiles `docs/DECISIONS.md` and `docs/PLAN.md` from `tasks/`. Run before each commit. |
| `pnpm changelog <version>` | Compiles `CHANGELOG.md` from the task records, at a release. |
| `node .claude/hooks/check-unit.mjs --staged` | Says what the staged commit still lacks. Prints nothing when it is complete. |

## Machines

| Machine | Node |
|---|---|
| The developer's Mac, where the agent's session also runs | v26.15.0 |

The project is developed on the Mac only (a decision in task `01`).
