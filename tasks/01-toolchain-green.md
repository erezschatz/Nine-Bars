# Toolchain green

## Context

Opened at the kickoff, 2026-12-19, by the developer. Before any rule of baseball is written, the tools are proven on the developer's own machines: Node runs a TypeScript file as it is, the test runner finds a test, and the Unities gate answers.

The phone's tools are not part of this step; task `06` chooses the phone framework and proves its build.

**Promise** — The developer can clone the repository, run one command, and see a passing test, on each machine they work on.

**Acceptance**

- [x] The agent adds `engine/src/` and `engine/test/` with one real function and one test of it, and reports the output of `npm test` as it came
- [ ] The developer runs `npm run prepare` and `npm test` on macOS and sees the test pass
- [ ] The developer runs `npm run prepare` and `npm test` on WSL2 and sees the test pass
- [ ] The developer stages a file under `engine/src/` alone, tries to commit it from a shell, and sees the commit refused with the missing roles named
- [ ] `docs/SETUP.md` names the Node version each machine ran the tests with

## Decisions

### 2026-12-19 · `npm test` runs the engine's tests only

**Decision** — `npm test` is `node --test "engine/test/**/*.test.ts"`. The gate's own tests are a separate command, `npm run test:gate`.
**Rejected** — A bare `node --test`, which runs every test file in the repository.
**Why** — A bare run also picks up the gate's tests in `.claude/hooks/`, which build throwaway git repositories and took about five minutes here. The engine's tests are run before every commit and have to answer at once.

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
