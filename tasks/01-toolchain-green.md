# Toolchain green

## Context

Opened at the kickoff, 2026-12-19, by the developer. Before any rule of baseball is written, the tools are proven on the developer's own machines: Node runs a TypeScript file as it is, the test runner finds a test, and the Unities gate answers.

The phone's tools are not part of this step; task `06` chooses the phone framework and proves its build.

**Promise** — The developer can clone the repository, run one command, and see a passing test, on each machine they work on.

**Acceptance**

- [x] The agent adds `engine/src/` and `engine/test/` with one real function and one test of it, and reports the output of `npm test` as it came
- [x] The developer runs `npm install` and `npm test` on macOS and sees the test pass
- [x] The developer stages a file under `engine/src/` alone, tries to commit it from a shell, and sees the commit refused with the missing roles named
- [x] `docs/SETUP.md` names the Node version each machine ran the tests with

The macOS box was checked by the developer on 2026-12-19, on Node v26.15.0: the type check printed nothing, and the run ended with `tests 6`, `pass 6`, `fail 0`.

The shell-commit box was checked by the developer the same day, on the Mac: the commit was refused with "Incomplete scene: no test change; no doc change; no task change."

## Decisions

### 2026-12-19 · `npm test` runs the engine's tests only

**Decision** — `npm test` is `node --test "engine/test/**/*.test.ts"`. The gate's own tests are a separate command, `npm run test:gate`.
**Rejected** — A bare `node --test`, which runs every test file in the repository.
**Why** — A bare run also picks up the gate's tests in `.claude/hooks/`, which build throwaway git repositories and took about five minutes here. The engine's tests are run before every commit and have to answer at once.

### 2026-12-19 · A type-checker is a development dependency

**Decision** — `typescript` and `@types/node` are development dependencies. `npm test` is now the type check (`tsc --noEmit`) and then the engine's tests, `node --test "engine/test/**/*.test.ts"`; the gate's own tests stay out of it, as `npm run test:gate`. Ruled by the developer on 2026-12-19, asked whether the editor was enough. The decision *The engine has no build step* stands: the checker writes no files, and the engine still needs nothing installed to run.
**Rejected** — The editor as the only place a type error shows. Checking `engine/src/` alone, which would need no `@types/node` and would leave the tests unchecked.
**Why** — Node strips types without checking them, so a rule held by a type, such as every pitch outcome having its case in `countOf`, was held nowhere a command could see. The cost is that a clone now runs `npm install` before `npm test`, and that `npm test` takes a second or two where it took under one.
Supersedes: D16

### 2026-12-19 · This project is developed on macOS only

**Decision** — The developer's machine for Nine Bars is the Mac. The acceptance box that asked for the tests to be run on WSL2 is taken out of this task.
**Rejected** — Proving the toolchain on WSL2 as well, as the kickoff's task had it.
**Why** — The developer's ruling on 2026-12-19: little development of this project will be done on WSL2. If that changes, running `npm install` and `npm test` there is a task of its own.

## Review · 2026-12-19

Two readers, on the staged diff of this scene.

### The quoted `npm test` output is cut short

By the cold reader.

**Found** — The record quoted eight closing lines of `npm test` as its end, though the run prints a `# duration_ms` line after them, and told the developer to expect "the eight lines above".

**Done when**

- [x] the record's quote of `npm test` → a quote of the closing lines that includes `# duration_ms` and is described as an excerpt
- [x] the developer's macOS and WSL2 checklist lines → describe the lines the developer will actually see
- [x] the Node version, the test count and "no build step and nothing installed" → unchanged

**Not asked** — no change to the tests, `package.json` or `docs/SETUP.md`.

### The next case: a new pitch outcome is counted as a strike without a word

By the design reader.

**Found** — In `engine/src/count.ts`, `countOf` checked for `'ball'` and `'foul'` and sent everything else to a bare `else` that added a strike, so a fifth member of `PitchOutcome` would have been counted as a strike with nothing naming the place to change.

**Done when**

- [x] a fifth member is added to `PitchOutcome` and `countOf` does not handle it → `countOf` fails to type-check, at the line that must decide what the new outcome does to the count
- [x] `'called'` and `'swing'` → each is named where it adds a strike, and the existing tests still pass
- [x] `'ball'`, and `'foul'` with fewer than two strikes and with two strikes → the count is unchanged from what the staged tests expect

**Not asked** — no run-time check of the pitch's shape inside `countOf`, and no separate "unknown outcome" path.

The first box of this item was ticked by reading the code: the `default` branch assigns the outcome to `never`. No type-checker was run on it, because the repository has none. The cold reader found the first acceptance box of this task and both boxes of the licence task to hold; the boxes of this round were ticked by the agent from the corrected text and from `npm test` run again after the change, which the readers did not read a second time.

## What was done

The first piece of the engine, to prove the tools rather than to build the game: `engine/src/count.ts` holds the pitch types of the spec's §2.3 and one function, `countOf`, which works the count out from a plate appearance's pitches. A foul is a strike only before two strikes. The count stops at four balls or three strikes, and a pitch after that does not move it. `countOf` names each of the four outcomes in a `switch`, so that a fifth outcome added to the type without a case is a type error at that line (the design reader's finding, below). `engine/test/count.test.ts` has six tests of it.

Nothing in this repository runs a type-checker: Node strips the types without checking them. A type error is seen in an editor, and nowhere else, until the developer rules whether one is added.

Run in the session that did this work, on Node 22.23.5, `npm test` printed six `ok` lines, one per test, and then closed with these lines (an excerpt; the duration differs on every run):

    1..6
    # tests 6
    # suites 0
    # pass 6
    # fail 0
    # cancelled 0
    # skipped 0
    # todo 0
    # duration_ms 87.875123

So Node ran the TypeScript files as they are, with no build step and nothing installed.

`package.json`: the `test` command now names the engine's tests, and `test:gate` was added (the decision above). `docs/SETUP.md` lists both.

The two last boxes of task 00 were ticked in this commit, on the developer's word that both checks were good.

Still open, for the developer:

- On macOS: `npm run prepare`, then `npm test`. Expect six `ok` lines and a closing block with `# pass 6` and `# fail 0`, then a duration line.
- On WSL2: the same.
- On either: `echo "// x" >> engine/src/count.ts`, `git add engine/src/count.ts`, `git commit -m probe` from a shell. Expect the commit refused with "Incomplete scene: no test change; no doc change; no task change." Then `git restore --staged engine/src/count.ts` and `git restore engine/src/count.ts`.
- `docs/SETUP.md` gets the Node version of each machine (`node --version`) once the two runs are done.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and the task files, and a second one given the plugin's design reader's brief, the staged diff and this task's Context; neither had seen the work.

## Review · 2026-12-19 · the type-checker

By the cold reader, on the staged diff of the scene that added the type-checker.

### Acceptance boxes still say `npm run prepare`

**Found** — The acceptance boxes for macOS and WSL2 said "`npm run prepare` and `npm test`", though after this change `npm run prepare` installs no type-checker and `npm test` would fail on a fresh clone.

**Done when**

- [x] acceptance box 2 (macOS) → names `npm install`, then `npm test`
- [x] acceptance box 3 (WSL2) → the same
- [x] the older `## What was done` list "Still open, for the developer" → left as history, with the new section clearly replacing it
- [x] README, `docs/SETUP.md`, `docs/working-on-a-task.md`, the new decision → still say `npm install`
- [x] box 4 (commit refused from a shell) and box 5 (Node version in SETUP) → unchanged

**Not asked** — no change to the Promise, no new box, no change to the `prepare` script.

### D16 no longer describes `npm test`, and the new decision does not amend it

**Found** — D16 says `npm test` is the engine's tests alone; `package.json` now runs the type check first, and the new decision said nothing of D16.

**Done when**

- [x] the compiled `npm test` decisions → describe the `test` script `package.json` actually has: type check, then the engine's tests only
- [x] the point that the gate's tests stay out of `npm test` → unchanged, restated in the new decision
- [x] D15 *The engine has no build step* → unchanged, and the new decision still says it stands
- [x] `node scripts/compile-record.mjs --check` → exit 0 after the change

**Not asked** — no change to the `test` script itself, and no splitting of the type check out of `npm test`.

### The record says CLAUDE.md changed in a way it did not

**Found** — The record said `CLAUDE.md` now says `npm install` where it said `npm run prepare`; it never named either. Its real changes, and four smaller ones elsewhere, were not named.

**Done when**

- [x] the record's line on CLAUDE.md → describes the rule change on dependencies and the type-check note
- [x] the record's line on README, `docs/SETUP.md`, `docs/working-on-a-task.md` → still says they now name `npm install`
- [x] `docs/SETUP.md`'s new `npm run typecheck` row and changed `npm test` timing → named in the record
- [x] the rest of the record → unchanged

**Not asked** — no change to CLAUDE.md's text, and no re-listing of the lockfile's contents.

The reader ran `npm run typecheck`, `npm test` and the record compiler's check, and each exited 0. The boxes of this round were ticked by the agent from the corrected text and the compiler's check run again; the reader did not read the corrections a second time.

## What was done

A type-checker was added, on the developer's ruling. `package.json` now has `typescript` and `@types/node` as development dependencies, a `typecheck` command (`tsc --noEmit`), and a `test` command that runs it before the tests; `package-lock.json` pins what was installed (TypeScript 7.1.2). `tsconfig.json` checks `engine/src/` and `engine/test/`, strictly, and refuses syntax Node cannot strip. `.gitignore` leaves `node_modules/` out. The scripts in `package.json` were also put in a new order.

In the docs: the spec's stack table has a row for each of the two, its Node row no longer says there is no `node_modules`, and a sentence says the checker refuses syntax Node cannot strip. `CLAUDE.md` changes its rule on dependencies from "the engine has none" to "the engine needs nothing installed to run", with the checker and Node's type definitions named as development dependencies; says that `npm test` checks the types first; and says the same in *Division of labour*. The README, `docs/SETUP.md` and `docs/working-on-a-task.md` say `npm install` where they said `npm run prepare`. `docs/SETUP.md` also has a row for `npm run typecheck`, and gives `npm test` as taking a second or two.

In this task file, the two acceptance boxes for macOS and WSL2 now say `npm install` in place of `npm run prepare`, since `npm run prepare` alone no longer brings what `npm test` needs. The check they ask for is the same.

Run in the session that did this work, on Node 22.23.5, output as it came:

- `npm run typecheck` on the code as committed: exit 0, nothing reported.
- With a fifth outcome, `'tip'`, added to `PitchOutcome` and no case for it: `engine/src/count.ts(37,15): error TS2322: Type '"tip"' is not assignable to type 'never'.`, exit 2. The change was then discarded. This is the first box of the design reader's item above, now shown by a command and not only by reading.
- With a file holding an `enum`: `error TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.`, exit 2. The file was then removed.
- `npm test`: the type check, then six `ok` lines and a closing block with `# pass 6` and `# fail 0`.

For the developer: the list "Still open" in the first record above is left as it was written, and its first two lines are replaced by this: on macOS and on WSL2, `npm install`, then `npm test`; expect the type check to print nothing, then six `ok` lines and `# pass 6`, `# fail 0`. The other two checks are as they were.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file; it had not seen the work.
