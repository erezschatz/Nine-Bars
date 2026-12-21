# pnpm, and the agent runs the engine's tests

## Context

Asked by the developer on 2026-12-21, in the session that closed task 04. The developer pointed out that the agent's session runs on the same Mac, so the developer running `npm test` again only repeats the agent's own run of the same tests; the rule should be that the developer approves the reported run, not that the developer runs it. The developer also asked that the project use pnpm, not npm. Where the developer is really needed is the phone.

**Promise** — The developer is asked to run something only where the agent cannot: the phone. The engine's tests are run by the agent with pnpm, and the developer approves what was reported.

**Acceptance**

- [x] The agent runs `pnpm install` and `pnpm test` and reports the output as it came; `package.json` names pnpm as its package manager and the repository holds `pnpm-lock.yaml` in place of `package-lock.json`
- [x] After `pnpm install`, `git config core.hooksPath` is `.githooks`, so the commit check is still on
- [x] `README.md`, `docs/SETUP.md`, `docs/working-on-a-task.md`, `docs/SPEC.md` and `CLAUDE.md` name pnpm wherever they named npm, and no script runs npm
- [x] `CLAUDE.md` and `docs/working-on-a-task.md` say that the agent runs the engine's tests and the developer approves the reported run, and that what only the phone can check is the developer's to run

## Decisions

### 2026-12-21 · pnpm in place of npm

**Decision** — The project uses pnpm, at the version `packageManager` in `package.json` names (12.28.0, the one on the developer's Mac). `pnpm-lock.yaml` replaces `package-lock.json`, imported from it with `pnpm import`, so the same versions are locked (`typescript` 7.1.2, `@types/node` 26.6.12). The `test` script calls `tsc --noEmit` itself where it called `npm run typecheck`, so no script runs npm. D16 and D17 hold as written, with `pnpm test` for `npm test`. The developer chose this on 2026-12-21.
**Rejected** — Keeping npm. Keeping both lockfiles.
**Why** — The developer's choice. pnpm runs the root `prepare` script on install, so the commit check is turned on as before.

### 2026-12-21 · The agent runs the engine's tests, and the developer approves the reported run

**Decision** — A box for the engine's tests is the agent's to tick from the output of `pnpm test` run in its session, reported as it came. The developer approves that run and does not run the same tests again. What only the phone can check stays the developer's to run. `CLAUDE.md` (*Division of labour*) and `docs/working-on-a-task.md` (§3) say so. `docs/SETUP.md` no longer lists a cloud workspace for the agent: its session runs on the developer's Mac.
**Rejected** — The developer running `npm test` on their machine as each engine task's last box, as tasks 02 to 04 did.
**Why** — The developer's ruling on 2026-12-21: the agent's session runs on the same Mac, so the developer's run was the same tests on the same machine, and checked nothing the agent's run had not. What is the developer's is to approve, and to run what needs the phone. Task files already written keep the boxes they had; no open task has such a box.

## Review · 2026-12-21

The cold reader found questions 2 to 5 to hold and all four acceptance boxes to hold; one finding on the record, answered by this change.

### The record leaves out that the lockfile also pins pnpm itself

**Found** — `pnpm-lock.yaml` has a first document that locks pnpm 12.28.0 and its platform binaries (`packageManagerDependencies`); the record said only that the same versions were locked.

**Done when**

- [x] The task file's `## What was done` is read against `pnpm-lock.yaml` → it names both documents: the development dependencies at the versions the old lockfile held, and pnpm 12.28.0 with its platform binaries, locked through `packageManager`
- [x] The record's other claims about the lockfile (that `package-lock.json` was removed and the same `typescript` and `@types/node` versions are locked) → unchanged and still true

**Not asked** — No change to the lockfile, to `packageManager` or to any decision text beyond what the record's description needs.

## Review · 2026-12-21 · second round

The cold reader found questions 2 to 5, both lines of the first round and all four boxes to hold; one finding on the record, answered by this change.

### The record says a grep finds no npm in docs/SPEC.md, but it finds one

**Found** — The record's last paragraph said a grep for `npm` that is not `pnpm` finds nothing in the five docs and `package.json`; the new *Stack* row in `docs/SPEC.md` names npm as what pnpm replaces. (The grep run filtered out every line holding `pnpm`, that row's included.)

**Done when**

- [x] The record's grep claim is read against the staged `docs/SPEC.md` → it matches what the grep prints: it names the one remaining `npm` in SPEC.md's *Stack* row as what pnpm replaces
- [x] The record's other claims about the grep (no `npm` command in `README.md`, `CLAUDE.md`, `docs/SETUP.md`, `docs/working-on-a-task.md` or `package.json`, and no script runs npm) → unchanged and still true

**Not asked** — No change to `docs/SPEC.md`'s *Stack* row, to any decision, or to the historical task files `tasks/00-*` and `tasks/01-*`.

## What was done

pnpm replaces npm, and the agent's run of the engine's tests is the one that counts.

- `package.json`: `packageManager: pnpm@12.28.0`; the `test` script runs `tsc --noEmit` directly. `package-lock.json` removed; `pnpm-lock.yaml` added by `pnpm import`. It holds two documents: the development dependencies at the versions the old lockfile held (`typescript` 7.1.2 with its platform packages, `@types/node` 26.6.12, `undici-types` 8.9.0), and, which `package-lock.json` never held, pnpm 12.28.0 itself with its platform binaries, locked through `packageManager`.
- `CLAUDE.md`: the commands say `pnpm`; *Division of labour* says the agent runs the engine's tests on the development machine and ticks their box, and the developer approves the reported run and runs what needs the phone.
- `docs/working-on-a-task.md`: `pnpm install`, `pnpm record`; who ticks a box, with the engine's tests the agent's.
- `README.md`, `docs/SETUP.md`: pnpm in the setup and the commands; pnpm in the tools table; the machines table has the Mac alone, where the agent's session runs.
- `docs/SPEC.md`: a pnpm row in the *Stack* table; `pnpm test` in the `typescript` row.

Run in this session on the Mac, with node_modules removed first: `pnpm install` installed the four packages and ran the root `prepare` script; `git config core.hooksPath` then read `.githooks`. `pnpm test`: the type check printed nothing, then 143 tests pass, 0 fail. `grep -w npm` in `README.md`, `CLAUDE.md`, `docs/SETUP.md`, `docs/working-on-a-task.md`, `docs/SPEC.md` and `package.json` finds one line: the pnpm row of SPEC's *Stack* table, whose *What it replaces* column names npm. No command or script names npm.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file, in each of three rounds; it had not seen the work. No source changed, so no design reader. This line was written after the last read, which found nothing.
