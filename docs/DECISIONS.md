# Decisions

Dated, append-only. A decision is reversed only by a new entry naming the one it supersedes.
Written in the task file of the work that made it (`## Decisions`); compiled here after each merge.

<!-- Compiled from tasks/ by scripts/compile-record.mjs. Do not edit below this line by hand. -->

## D1 · 2026-12-19 · The staging is strict

**Decision** — The commit is the scene. Every commit that changes source carries its test, its doc line and its task record, and `git commit` refuses anything less.
**Rejected** — The adapted staging, where the pull request is the scene.
**Why** — One developer works here, with Claude Code and no other agent, and commits straight to `main`. There is no pull request to hang a gate on.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D2 · 2026-12-19 · A design reader reads each commit that changes source

**Decision** — Beside the cold reader, a design reader reads the staged diff of every commit that changes source.
**Rejected** — The cold reader alone.
**Why** — The developer chose it at the kickoff, told that it costs a second reading before each such commit.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D3 · 2026-12-19 · Phase 1 is the engine and the phone scorer

**Decision** — Phase 1 builds the rules engine and the scoring app on the phone, and nothing that needs the server.
**Rejected** — The engine alone as phase 1. The engine, the scorer and the official stats together as phase 1.
**Why** — The engine alone is not something to score a game with, and the stats work is useful without the scorer and can follow it. What phase 1 stores (the keys, the lineup, substitutions and pitching changes) is what the later parts need, so they do not reach back into it.
Not in scope: sync between the phone and the server
Not in scope: the server, the diary and its folds across games
Not in scope: pre-game stats, the hover on the card and the daily capture
Not in scope: live official stats and the stats pages that replace MlbApi
Not in scope: a substitution or pitching change in the middle of a plate appearance
Not in scope: the fielding-credit pad
Not in scope: telling a wild pitch from a passed ball
Not in scope: earned runs
Not in scope: the box score, line score, play-by-play and traditional-card views
Not in scope: Retrosheet export and import
Not in scope: importing MLB play-by-play as a feature (task 05 only tries it once)
Not in scope: the e-ink board variant
Not in scope: support for the extra-innings placed runner, and any rule variant

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D4 · 2026-12-19 · The proof is a real game scored on the phone

**Decision** — The step that proves or disproves the project is the scorer scoring a full real game on the phone and keeping up with it.
**Rejected** — An official play-by-play folding to the right line score in the engine, as the proof.
**Why** — The engine can be right and the project still fail if scoring by moving chips and tapping outs is too slow for a live game. Nothing later is worth building if this fails.
Milestone: After 10: a full real game is scored on the phone at the speed of the broadcast

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D5 · 2026-12-19 · The final run is three full games

**Decision** — Phase 1 closes with the developer scoring three full games on the phone, a report after each, then one tally (`tasks/11-final-run.md`).
**Rejected** — Five full games. A week of regular scoring.
**Why** — The developer's choice at the kickoff.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D6 · 2026-12-19 · No date

**Decision** — Nothing here has to be ready by a date, and steps are sized without one.
**Rejected** — Opening day 2027 as a deadline.
**Why** — The developer's choice at the kickoff.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D7 · 2026-12-19 · Nine Bars is one system and MlbApi merges into it

**Decision** — The scorer, the diary and the official stats are one system named Nine Bars. MlbApi stays in use until Nine Bars shows what it shows. First decided 2026-12-12; recorded 2026-12-19.
**Rejected** — A scoring app with MlbApi kept beside it as a separate app.
**Why** — The same person scores games and commentates on them, and a scored game should not end as a document.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D8 · 2026-12-19 · The server is standalone Node

**Decision** — The server part, when it is built, is a standalone Node program, mounted in Atrium later.
**Rejected** — A Deno API inside Atrium, as Build Spec v3 had it.
**Why** — Atrium is being rewritten and its way of hosting apps is not settled.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D9 · 2026-12-19 · The lineup is the first entry of the log

**Decision** — Who is playing is saved as the first entry of every game's log, and corrected like any play.
**Rejected** — A separate lineup table. Passing the lineup to the fold from outside the log.
**Why** — Build Spec v3 saved plays and never said where the lineup is saved. In the log it is saved, folded and corrected by the machinery that already exists.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D10 · 2026-12-19 · The pitcher is recorded on his own

**Decision** — Who is pitching starts as a field of the lineup entry and changes only by a pitching-change entry. Pitchers are tallied separately from batters.
**Rejected** — Working the pitcher out from the batting order (whoever holds position 1).
**Why** — With a DH the pitcher is not among the nine batters, and the developer ruled that he is not to be read off the batting order even where he bats.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D11 · 2026-12-19 · Substitutions and pitching changes are in phase 1

**Decision** — The plain swap and the pitching change are entries, built in phase 1.
**Rejected** — Leaving substitutions to a later phase, as Build Spec v3 did.
**Why** — Every real game has them, so the app cannot score one without them; and each play stores player ids, so a game scored without them would store wrong ids to be fixed by hand later.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D12 · 2026-12-19 · Corrections change the entry in place

**Decision** — A correction edits the entry and the whole log is folded again. First decided in September 2026; recorded 2026-12-19.
**Rejected** — An append-only log with correction entries.
**Why** — There is one scorer and one device, so nothing needs the append-only discipline, and it could annotate the past but not change it.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D13 · 2026-12-19 · Sync sends a whole game

**Decision** — When sync is built, the phone sends a game with all its entries, the server replaces its copy, and the phone can pull a game back.
**Rejected** — Sending changed rows one by one.
**Why** — Row by row never tells the server about an entry that was removed.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D14 · 2026-12-19 · Pre-game stats are kept once fetched

**Decision** — When pre-game stats are built, the server saves what it fetched from MLB and does not ask again for that player and date. On opening day the card shows last season's line; for a playoff game, the final regular-season line.
**Rejected** — Storing only keys and asking MLB each time. An empty card on opening day. Playoff numbers added in.
**Why** — Hovering an old game must not depend on MLB still answering for that date.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D15 · 2026-12-19 · The engine has no build step

**Decision** — The engine's TypeScript is run by Node as it is, with the types stripped, and tested with `node --test`. Its files load as ES modules: `package.json` says `"type": "module"`. Proposed by the agent at the kickoff; task 01 proves it on the developer's machines.
**Rejected** — Compiling with `tsc` or a bundler before running. CommonJS modules.
**Why** — It keeps the engine without dependencies. The cost is that syntax Node cannot strip (`enum`, `namespace`, parameter properties) is not used.

Source: [tasks/00-skeleton-and-documentation.md](../tasks/00-skeleton-and-documentation.md)

## D16 · 2026-12-19 · `npm test` runs the engine's tests only

**Decision** — `npm test` is `node --test "engine/test/**/*.test.ts"`. The gate's own tests are a separate command, `npm run test:gate`.
**Rejected** — A bare `node --test`, which runs every test file in the repository.
**Why** — A bare run also picks up the gate's tests in `.claude/hooks/`, which build throwaway git repositories and took about five minutes here. The engine's tests are run before every commit and have to answer at once.

Source: [tasks/01-toolchain-green.md](../tasks/01-toolchain-green.md)

## D17 · 2026-12-19 · A type-checker is a development dependency

**Decision** — `typescript` and `@types/node` are development dependencies. `npm test` is now the type check (`tsc --noEmit`) and then the engine's tests, `node --test "engine/test/**/*.test.ts"`; the gate's own tests stay out of it, as `npm run test:gate`. Ruled by the developer on 2026-12-19, asked whether the editor was enough. The decision *The engine has no build step* stands: the checker writes no files, and the engine still needs nothing installed to run.
**Rejected** — The editor as the only place a type error shows. Checking `engine/src/` alone, which would need no `@types/node` and would leave the tests unchecked.
**Why** — Node strips types without checking them, so a rule held by a type, such as every pitch outcome having its case in `countOf`, was held nowhere a command could see. The cost is that a clone now runs `npm install` before `npm test`, and that `npm test` takes a second or two where it took under one.
Supersedes: D16

Source: [tasks/01-toolchain-green.md](../tasks/01-toolchain-green.md)

## D18 · 2026-12-19 · This project is developed on macOS only

**Decision** — The developer's machine for Nine Bars is the Mac. The acceptance box that asked for the tests to be run on WSL2 is taken out of this task.
**Rejected** — Proving the toolchain on WSL2 as well, as the kickoff's task had it.
**Why** — The developer's ruling on 2026-12-19: little development of this project will be done on WSL2. If that changes, running `npm install` and `npm test` there is a task of its own.

Source: [tasks/01-toolchain-green.md](../tasks/01-toolchain-green.md)

## D19 · 2026-12-19 · State changes are shown as motion, forced runners in a staggered cascade

**Decision** — The board shows every change as a chip moving, and forced runners advance one after another in a cascade of about 300ms, lead runner first (`docs/SPEC.md` §6.3a). First set down in the design spec of June 2026; restored to the spec on 2026-12-19 on the developer's word, after the build specs had left it out.
**Rejected** — Redrawing the board in its new state. Moving all forced runners at once.
**Why** — The motion is what keeps the scorer the author of the play: they see that the others moved because of the chip they moved, so no confirmation is needed. That a tap is taken during a cascade is the agent's addition, so that motion cannot slow scoring down.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)
