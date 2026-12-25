# CLAUDE.md

Nine Bars is one person's baseball suite: a phone app to score games, a diary of what was
scored, and official stats pulled from MLB for commentary. Phase 1 builds the rules engine
and the phone scorer and, alongside them, the server and the first stats page.

## Read first, in this order

1. `docs/SPEC.md`: what Nine Bars is and how it is built. Its *Words used* table explains
   every term.
2. `docs/DECISIONS.md`: what was decided and rejected. Compiled; read it, never write it.
3. `docs/PLAN.md`: the steps and their status. Compiled; read it, never write it.
4. `tasks/README.md`: what a task file is.

`docs/MLBAPI.md` describes the app the official-stats part will replace. Read it only for
that part. `docs/SETUP.md` is for toolchain problems. `docs/UNITIES.md` is the procedure
that set this repository up; it is not a standing rule and is not read for daily work.

## The Unities

The work, its record and its location are the same thing at the same time. Every commit
that changes source also carries its test, its doc line and a `## What was done` section
appended to the task file in `tasks/`, read cold against the diff by a reader that did not
write it: code, test, document, review are one unit. This is enforced, not requested:
`git commit` refuses an incomplete scene, and a Stop hook says what a half-recorded change
still lacks (`.claude/hooks/check-unit.mjs`). `CHANGELOG.md` is compiled from task records
at release (`pnpm changelog <version>`) and is never edited by hand. A scene ends at
its commit, not at the end of a turn: if you are unsure, stop and ask, and leave the
change uncommitted until it is finished. If it is abandoned, revert it; do not leave it
for later.
Any choice with a rejected alternative gets a dated entry under `## Decisions` in the task
file of the work that made it; a listed decision is not reopened quietly but by a new
entry that supersedes it. `docs/DECISIONS.md` and `docs/PLAN.md` are read, never written:
they are compiled from the task files (`pnpm record`), the commit carries the
compiler's output, and the gate refuses one where they are out of date. A review item
(`## Review` in the task file) is done when every *Done when* line holds for the running
program, not when its wording is satisfied; whatever a fix needs beyond its item is
recorded as a decision before it is built. Before committing, give the staged diff and
the task file to a reader that has not seen the work — a read-only subagent, never
yourself — to carry out `docs/reviewer.md`; write what it finds into the task file and
its name on the record's `Reviewed by:` line. Where the commit changes source, also give
the staged diff and the task's `## Context`, and nothing else of the task file, to a
design reader where your agent has one; each of its findings that is this change's is
answered before the commit: by the change, by a decision that says why it is left, or by
a decision the task file already holds. The agent does not
claim a build is green or a feature works where it runs; the developer does. A box you
checked by reading the code or by a command whose output you report, or a review box the
reader found to hold, you tick; do not ask anyone to tick it for you. A box that can only
be checked by running the program you leave open and hand to the developer, those boxes
alone, each with what to do and what should be seen. In a task file, a box, a comment or
a commit message, refer to a person by the role they hold in the case (the developer, the
reviewer, the scorer), as this repository calls that role; if you cannot tell which role
someone holds here, ask. The developer's side of all this is `docs/working-on-a-task.md`.

Two roles are used here. **The developer** keeps the project, builds it and says whether
it works. **The scorer** is whoever scores a game with the app. They are one person, and
a record says which of the two is meant.

## Code rules

- **The law of the spec is a code boundary.** Baseball rules live in `engine/` and nowhere
  else. Nothing in `phone/` decides what a play was, counts anything, or knows a rule.
  Nothing that can be derived from the log is stored (`docs/SPEC.md` §1, §2.7).
- **The engine is pure.** No file, database, network, clock or random number in
  `engine/src/`. It imports nothing outside itself.
- **Folder budget.** `engine/src/`, `engine/test/`, `phone/src/`, `phone/test/`. A new
  top-level folder, or a new folder under `engine/`, is a decision in the task that needs
  it. `server/` and `stats/` are named in the spec; task `20` makes them.
- **No new dependency without a row in the spec's stack table** (`docs/SPEC.md`,
  *Stack*), in the same commit. The engine needs nothing installed to run and stays that
  way; the type-checker and Node's type definitions are development dependencies.
- **TypeScript that Node can run as it is.** No `enum`, no `namespace`, no parameter
  properties; imports name the file with its `.ts` ending. There is no build step for
  the engine. `pnpm test` checks the types first (`tsc --noEmit`) and refuses these.
- **Readable in week one.** If a construct would be unreadable to a strong TypeScript
  developer who does not know this code, write it the plain way.
- **One file per unit**, split at about 400 lines. Comments explain why, not what.
- **Words.** Use the spec's words (*entry*, *log*, *fold*, *draft*, *seal*) and no
  others for the same things. A new term gets a row in the spec's *Words used* table.

## Division of labour

- **Claude** writes the code, the tests, the docs and the task records; runs the engine's
  tests (`pnpm test`, which checks the types and then runs the tests) on the development
  machine and reports the output as it came, not as a verdict. A box for the engine's
  tests is Claude's to tick from that output.
- **The developer** approves the reported test run rather than running the same tests
  again: Claude's session runs on the same Mac. The developer builds and installs the
  phone app, runs it on the phone, and says whether it works. Nothing is called working
  on the phone until the developer has run it there.
- **The final run** that closes phase 1's phone track is the developer's: three full games scored on the
  phone, a report after each (`tasks/11-final-run.md`).
