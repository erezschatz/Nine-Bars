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

## D19 · 2026-12-19 · The fold applies what the count gives the batter; forced runners are stored

**Decision** — A plate appearance with no advance from base `0` gets its batter's result from the count: three strikes put him out, four balls put him on first. The log holds no advance for a plain strikeout or walk. Runners forced by a walk are stored, as `origin: 'auto'` advances the draft added with `forceChain`, like the forces on a batted ball.
**Rejected** — The fold also working out the runners forced by a walk. The draft storing the batter's walk or strikeout as an advance too.
**Why** — §2.7 reads an explicit batter advance as overriding the count (the dropped third strike, the hit batter), which only works if a plain strikeout or walk stores none. Storing the forces of a walk keeps one rule for every force: it is an auto advance in the log, rolled back in the draft (§4.6), and a run forced home is in the log for a later RBI fold.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D20 · 2026-12-19 · An entry's advances are applied lead runner first

**Decision** — Each runner's advances keep the order they are written in; between runners, the one furthest round is applied first.
**Rejected** — Applying the advances in the order the entry lists them. Applying them in the order `forceChain` returns them, closest to the batter first.
**Why** — The draft writes the batter's advance before the runners'. A run has to be in before a trailing runner lands, so that a walk-off ends the play at the right runner and a forced runner does not land on a base whose runner has not left yet.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D21 · 2026-12-19 · Runs on the third out

**Decision** — In the entry that makes the third out, no run counts if any out in it is from base `0` (the batter before first, the strikeout included) or has cause `forced`. A batter tagged out after reaching first is written as `0 → 1` then `1 → OUT` and does not stop a run. An out on a force play has cause `forced`, whoever tapped it (§2.2).
**Rejected** — Counting every run the scorer moves home, which would leave rule 5.08(a) to the scorer. Storing an order between runners in the entry.
**Why** — It gets the common cases right (the inning-ending double play, the ground out with a runner crossing, the tag play after a single) from what the entry already holds. The cases it gets wrong are two time plays, both fenced in §4.8: a runner doubled off after a fly ball, and a force out followed by the batter tagged out past first, each with a run crossing before the third out.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D22 · 2026-12-19 · A dropped third strike is still a strikeout

**Decision** — `isStrikeout` and `deriveResult` call three strikes a strikeout whatever the batter's advance says. The advance overrides the out, not the strikeout. `isStrikeout` takes the pitches alone.
**Rejected** — Reading "an explicit batter advance overrides a count-derived strikeout" as making a dropped third strike something other than a strikeout; `isStrikeout(pitches, advances)` as §4.2 had it.
**Why** — Official scoring charges the batter and credits the pitcher with a strikeout on a dropped third strike, wherever the batter ends up.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D23 · 2026-12-19 · Who is pitching is null before the lineup entry

**Decision** — `GameState.pitcher` is `PlayerId | null` for each side; `emptyGame()` holds null.
**Rejected** — An empty string as the id until the lineup entry comes.
**Why** — `emptyGame()` takes no arguments (§4), so the state has no pitcher until the log names one; an empty string is an id that silently matches nobody.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D24 · 2026-12-19 · Every play before a lineup is an issue of its own

**Decision** — `applyEvent` gives an issue for each plate appearance or baserunning entry folded while no lineup is set, and still applies it.
**Rejected** — One issue for the log's first entry, checked in `foldLog`.
**Why** — `foldLog` also folds from a state that is not the start of a game (the draft over the sealed state, §3), where its first entry is rightly not a lineup. Each play without a lineup cannot derive its batter, so each is a problem in its own place in the reconciliation queue.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D25 · 2026-12-19 · The fielding credit is a string until the pad is built

**Decision** — `FieldingCredit` is a `string`, the position sequence as written on paper ("6-4-3").
**Rejected** — A structured type (positions with tag, force and error marks) now.
**Why** — The fielding-credit pad is not phase 1 (D3), nothing reads the credit yet, and its shape is better settled by the pad that fills it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D26 · 2026-12-19 · `batterUp(state)` in place of `batterFor(slot, lineups)`

**Decision** — Who is at bat is `batterUp(state)`: the batting side from the half, its slot, its lineup as it stands.
**Rejected** — `batterFor(slot, lineups)`, as §4.2 named it.
**Why** — All three things it needs are in the state, and a caller that passed a slot and lineups could pass the wrong side's; one argument cannot.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D27 · 2026-12-19 · Sacrifices are not derived in phase 1

**Decision** — `deriveResult` has no sacrifice; a sacrifice comes out as `'out'`. §2.7 says sac is derived once the fielding credit can tell a bunt or a fly.
**Rejected** — Deriving a sacrifice from an out with a runner advancing on the same play.
**Why** — That rule calls every ground out that moves a runner a sacrifice. A bunt or a fly is in the fielding credit, which is not phase 1.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D28 · 2026-12-19 · A hit is named by the first base the batted advance reached

**Decision** — `hitType` is the `to` of the batter's first advance, when its cause is `batted`. A base taken after it on the same play, written as a further advance, is not part of the hit. A dropped third strike is never a hit.
**Rejected** — The last base the batter reached in the entry.
**Why** — A single with the batter taking second on the throw is a single, as on paper; the throw is a separate advance with its own cause.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D29 · 2026-12-19 · The state after a third out is already in the next half

**Decision** — After the entry that makes the third out, the state is in the next half with no outs, and `prompt` reads `end-inning`. A game that is over rests on the last half played, with `prompt` `end-game`.
**Rejected** — Resting on the half that ended, with three outs, until the next entry.
**Why** — §4.1 has three outs as never a resting state, and the next entry needs the next half's batter and side whatever comes before it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D30 · 2026-12-19 · On a walk-off home run every runner scores

**Decision** — The walk-off stops the play's later advances, except on a home run by the batter, where every run counts. §3.3 and §4.8 both say so.
**Rejected** — Stopping at the winning run on a home run too.
**Why** — Rule 9.06(g): on a game-ending home run out of the park, the batter and every runner score. An inside-the-park home run cannot be told from one out of the park in the log; both are counted in full.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D31 · 2026-12-19 · A second lineup entry is ignored with an issue

**Decision** — A lineup entry after one has been folded gives an issue and changes nothing.
**Rejected** — The later lineup entry replacing the first.
**Why** — A lineup is corrected by amending the first entry in place (§2.5, D12), and a change of player during the game is a substitution (task `03`). A second lineup is a mistake, and the reconciliation queue should show it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D32 · 2026-12-19 · In a plate appearance only the batter leaves base 0

**Decision** — In a plate appearance, an advance from base `0` by anyone but the derived batter is an issue and is not applied; the count then decides for the batter. A runner placed by hand (§2.6) is a baserunning entry of its own. Where no batter can be derived, the first runner from base `0` is taken for him.
**Rejected** — Taking any advance from base `0` as the batter's, as the first version of this change did.
**Why** — The design reader's finding: a placed runner in a plate appearance then silently cancelled the strikeout or the walk, and named the hit. Holding the batter to the derived one makes the entry say one thing.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D33 · 2026-12-19 · A play whose batter cannot be derived is an issue, and the count's out stands

**Decision** — A lineup counts as set only when both sides have batters. A plate appearance whose slot has no one in the lineup gives an issue; a strikeout there still makes its out, and a walk places nobody.
**Rejected** — Folding such a play with no issue. Leaving the out uncounted.
**Why** — The design reader's finding. The out is in the pitches whoever was at bat, so the half still ends where it did; the missing batter is a lineup problem, and the issue puts it in the reconciliation queue.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D34 · 2026-12-19 · The derivations are given the batter

**Decision** — `batterAdvances`, `isHitByPitch`, `isWalk`, `hitType` and `deriveResult` take the batter's id, as `batterUp` derives it, and read only his advances. The fold calls `batterAdvances` too, so the fold and the derivations read the same advances.
**Rejected** — The derivations taking the first advance from base `0` as the batter's, beside a different rule in the fold (the first version of this change); `deriveResult(pa)` with one argument, as §4.2 had it.
**Why** — The second round of both readers: with a stray runner from base `0` listed first, the fold put the batter on first while `deriveResult` called the play a double, or a hit batter where the fold walked him. One function is one answer.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D35 · 2026-12-19 · The pitch outcomes are one list

**Decision** — `PITCH_OUTCOMES` in `count.ts` is the list, and `PitchOutcome` is read from it. The shape check uses the list; `countOf` and `strikeoutKind` name every outcome in a `switch`, so a new one is a type error in both.
**Rejected** — A hand-kept copy of the four outcomes in the fold.
**Why** — The design reader's finding: a fifth outcome added to the type would have type-checked and then been refused in every stored pitch, its out lost.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D36 · 2026-12-19 · A stored entry's shape is checked before it is folded

**Decision** — `engine/src/shape.ts` checks what the fold reads of a stored entry: a lineup's teams, pitchers and batting orders; a play's advances (runner, `from` and `to` among the bases or `OUT`); a plate appearance's pitches. An entry without that shape gives an issue and is not applied.
**Rejected** — Checking only the arrays inside the fold (the first answer to the design reader). A schema library, which would be a dependency.
**Why** — Both readers' second round: a lineup without a team, or an advance that is `null`, still threw, and an advance to base 5 put a runner on a base that does not exist, with no issue. The check is its own file so the fold stays under the size budget and reads as baseball.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D37 · 2026-12-19 · A lineup has been folded once a pitcher is named

**Decision** — A lineup entry counts as a second one when the state already names a pitcher for either side, whatever its batting orders hold.
**Rejected** — Counting a lineup as folded only when a batting order holds a batter.
**Why** — The cold reader's second round: after a first lineup with both batting orders empty, a second replaced it with no issue. Every lineup entry names both pitchers (the shape check sees to it), so a named pitcher is the mark one was folded, with no new field in the state.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D38 · 2026-12-19 · A steal of home on strike three for the third out is fenced

**Decision** — A run stolen home on the pitch that is strike three for the third out still counts in phase 1. §4.8 fences it.
**Rejected** — Holding back the runs of a baserunning entry on the pitch until the plate appearance it belongs to ends.
**Why** — The design reader's second round found it. The run does not count by rule 5.08(a), but the fold applies a baserunning entry before the plate appearance that follows it, and the walk-off or the run is in by then. Holding runs back across entries is a change to how the fold reads the log, for a play that is rare; it can be added when a game needs it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D39 · 2026-12-19 · An entry with no place in the log is reported with seq 0

**Decision** — `foldLog` sets aside an entry that is not an object or has no numeric `seq`, reports it, and folds the rest in `seq` order. Its issue has `seq` 0, and an `eventId` of `''` when it has no string id. `applyEvent` given such an entry reports it the same way and returns the state unchanged.
**Rejected** — Its position in the array as the issue's `seq`; dropping such an entry with no issue.
**Why** — The cold reader's third round: a `null` entry threw in the sort. An `Issue`'s `seq` is a place in the log; an entry without one has none, and 0 is a place no entry has (the log's first `seq` is 1). A position in the array would be a second numbering the reconciliation queue does not use.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D40 · 2026-12-19 · The shape check covers every field the fold reads, and every kind

**Decision** — The shape check also checks an advance's `cause`, `origin` and `flags`, a substitution's and a pitching change's side and player, and an entry's own id and `seq`. Its lists are the ones the types are read from: `ADVANCE_CAUSES`, `ADVANCE_FLAGS`, `ORIGINS` and `SIDES` in `entries.ts`, as `PITCH_OUTCOMES` in `count.ts`. `shapeProblem` names every kind of `GameEvent` in a `switch`, so a new kind is a type error there until its shape is checked.
**Rejected** — Leaving `cause` and `flags` unchecked because the types name them. Checking substitutions and pitching changes only when task `03` folds them.
**Why** — The design reader's third round: a stored force out with a misspelt cause let a run count on the third out with no issue, and `flags: 1` made `deriveResult` throw. A new kind compiled with no shape check, so task `03` could fold a substitution for side `'visitor'` and throw. The probe in the record below shows the type check failing on a new kind.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D41 · 2026-12-19 · On a walk-off, the batter's out before first still counts

**Decision** — After the winning run, the play's other advances are not applied, except the batter's out from base `0` (and every advance on a home run).
**Rejected** — Stopping at the winning run with no exception but the home run, as the second version of this change did.
**Why** — Found by the design reader's third round, which did not report it as a finding: on a walk-off fly ball the batter's out, applied after the run by the lead-runner order, was dropped, and the final state had one out too few. The batter's out before first always comes before the run it lets score.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D42 · 2026-12-19 · `forced` on an out is the scorer's force play, not `forceChain`'s

**Decision** — The fold reads cause `forced` on an out as a force out. An auto advance's `forced` means only that `forceChain` moved the runner; when the scorer changes that advance it becomes theirs, `origin: 'human'`, with their own cause, and a runner tagged out after an auto move is not `forced`. §2.2 says so; the draft that does it is task `08`'s.
**Rejected** — The fold working out a force out for itself from `forceChain`. Leaving the two meanings of `forced` as they were.
**Why** — The design reader's fourth round: a runner on first sent to third by `forceChain` on a double, then tagged out there for the third out after a run crossed, kept `forced`, and the fold cancelled a run that counts. The fold cannot tell the two from the entry: an out does not say at which base it was made, and the runner on first was forced only to second. Whether an out was a force is a fact of the play, like a hit against an error, and the scorer enters it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D43 · 2026-12-19 · An entry delivered twice is folded once

**Decision** — `logInOrder` reports a second entry with an id already seen and leaves it out, and reports two entries sharing a `seq` while folding both, in the order given.
**Rejected** — Folding every entry the log holds, as before.
**Why** — The design reader's fourth round: sync and a reopened play sealed again can deliver an entry twice, and a strikeout twice made two outs with no issue. A shared `seq` gives the fold no order between two entries, so the reconciliation queue should show it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D44 · 2026-12-19 · `playsOf` gives what each plate appearance was

**Decision** — `engine/src/plays.ts` has `playsOf(log, start)`: each plate appearance the fold applies, with its `seq`, the batter it was applied for and its result. The batter is `batterOf(state, pa)`, which the fold uses too.
**Rejected** — Leaving each caller (the phone, a batting fold, a derived-context check) to step `applyEvent` and call `batterUp` itself.
**Why** — The design reader's fourth round: the promise is that the log gives back what each plate appearance was, and only the final state came out. A caller's own loop could not get the batter the fold used where none can be derived, so its results would disagree with the fold's.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D45 · 2026-12-19 · The walk-off home run is `hitType`'s

**Decision** — The fold takes a play as a home run, for the walk-off, when `hitType` of the plate appearance for its batter is 4.
**Rejected** — The fold's own test for a batted advance from base `0` to home.
**Why** — The design reader's fourth round: the two differed, and on a dropped third strike that came round to score the fold scored every runner where `deriveResult` called it a strikeout. One function makes the next change in one place.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D46 · 2026-12-19 · Only a string id makes an entry a repeat

**Decision** — `logInOrder` takes an entry for one delivered twice only when its id is a string seen before. An entry with no string id goes on to the shape check, which reports it.
**Rejected** — Comparing whatever the id is, as the fourth round's version did.
**Why** — Both readers' fifth round: two stored entries with no id were reported as one entry in the log twice, named `"undefined"`, and the second never got its own shape issue.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D47 · 2026-12-19 · `foldLog` returns its issues in log order

**Decision** — `foldLog` sorts its issues by `seq`, keeping the order they were raised in at one `seq`; those with no place in the log (`seq` 0) come first.
**Rejected** — The issues of putting the log in order first, then the fold's, as the fourth round's version did. Leaving the sort to each caller.
**Why** — The design reader's fifth round: §5.2 has every issue collected in log order and the reconciliation queue opened at the first, and a repeated entry at seq 3 came before a play with no result at seq 2.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D48 · 2026-12-19 · `applyEvent` says whether it applied the entry

**Decision** — `applyEvent` returns an `EntryResult`: the `FoldResult` and `applied`, false for an entry refused. Every refusal goes through one place in `applyEvent`. `playsOf` lists a plate appearance only when `applied` is true. `foldLog` still returns a `FoldResult`.
**Rejected** — `playsOf` keeping its own copy of when the fold refuses an entry, as the fourth round's version did. Telling a refusal by whether the state object changed.
**Why** — The design reader's fifth round: the next refusal, in task `03` or `04`, would have gone into `applyEvent` and left `playsOf` listing a plate appearance the fold never applied, with nothing failing. One answer, read by both, makes the next refusal one change.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D49 · 2026-12-19 · A batting order of other than nine is applied, with an issue on the lineup entry

**Decision** — The fold applies a lineup entry whose side has other than nine batters and gives the issue `the <side> lineup has <n> batters, not nine` on that entry. A play comes before the lineup only when no lineup entry has been folded (a pitcher is named), not when a side's batting order is empty; an empty side's plays say no batter can be derived for its slot.
**Rejected** — Refusing such a lineup: every later play would then be "before the lineup" and the game could not be scored on while it is corrected. Leaving the count to task `04`'s validation at the seal: a stored lineup of ten folded with no word, and its tenth batter never came up.
**Why** — The design reader's final round: a lineup of ten folded silently, and one with empty batting orders made every later play say no lineup entry came before it, which was false. §2.1 says exactly nine; the rest of §5.1 (positions, one player in two slots) stays task `04`'s. This replaces the first sentence of *A play whose batter cannot be derived is an issue, and the count's out stands* (a lineup counted as set only when both sides had batters); the rest of that decision stands: a plate appearance whose slot has no one in the lineup gives an issue, a strikeout there still makes its out, and a walk places nobody.
Supersedes: D33

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D50 · 2026-12-19 · One id twice with different content is the store's to prevent, not the fold's to choose

**Decision** — When one string id comes twice, the fold folds the first in the log as it was read and reports the second as in the log twice, whether or not the copies differ. It does not compare them.
**Rejected** — Comparing the copies and saying which was kept, or refusing both: the design reader's finding, which the developer chose to leave.
**Why** — The design reader's final round found that with two different copies the array order picks the result. The store cannot hold them: §7 makes `events.id` the key of `events`, and a reopened play sealed again changes its row in place (§3.3). The case reaches the fold only from a store that has already broken its own key, and that is task `09`'s schema, whose first box is §7 created as written.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D51 · 2026-12-19 · Whether an entry's runs count reads only the outs that happen

**Decision** — Before any advance is applied, the fold works out which of the entry's advances can happen (each starts where its runner is at that point in the entry, and a runner out or home moves no more), reports the rest, and decides whether runs count from the outs among those alone.
**Rejected** — Counting every `OUT` written in the entry, as before: the design reader dropped it in the final round as reachable only on an entry that already has an issue, and found it again in the last read with the run lost and the runner on no base.
**Why** — The design reader's last read: two out, a runner on third and no one on second, an out recorded at second refused. The refused out made three, cancelled the run, and the outs stayed at two: the half went on with the run gone and its runner nowhere, and only the refused out was reported.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D52 · 2026-12-19 · What one plate appearance was is asked with the state before it

**Decision** — `plays.ts` exports `playOf(before, pa)`: the batter the fold applies the entry for (`batterOf`) and its `deriveResult`. `playsOf` is built on it, and code outside the engine (the phone's draft) asks it, never `deriveResult` with a batter of its own.
**Rejected** — Leaving `deriveResult(pa, batter)` as the only way to ask for one plate appearance. Making the derivations take the state, which would tie the pure helpers of `derive.ts` to the fold.
**Why** — The design reader's last read: with a short lineup, or with the state after the entry, a caller's batter differs from the fold's, and the result comes back `null` or the next batter's with no issue.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D53 · 2026-12-19 · A `seq` is a whole number from 1

**Decision** — The shape check and the fold's ordering share one test, `isPlace`: a `seq` is a whole number of 1 or more. An entry whose `seq` is 0, negative or a fraction has no place in the log: it is reported with `seq` 0 and not folded.
**Rejected** — Any finite number, as before. A separate issue for a `seq` of the wrong kind beside the one for no `seq`.
**Why** — The design reader's last read: an entry at `seq` 0 was folded ahead of the lineup with its issues reading as no place in the log, and one at `-3` was folded first with no issue. The log's first entry is 1, and 0 is what an issue reports for an entry with no place.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D54 · 2026-12-19 · The ground ball with a trailing runner tagged out is fenced, not fixed

**Decision** — §4.8 fences a third play where the fold drops a run that may count: the batter out at first, a run across, and a trailing runner tagged out going to third for the third out. A test pins the fold's answer, the run not counted and, in a tie in the bottom of the ninth, the walk-off missed.
**Rejected** — Counting the run, the design reader's other way to close it: the entry holds no order between runners, and the same advances make a 6-4-3 double play, where the batter's out is the third and the run does not count. Giving the entry an order between runners now: the spec names it as the later, additive fix, and it is not this task's.
**Why** — The design reader's read after the last read's fixes found the play unfenced; the developer chose to fence it.

Source: [tasks/02-engine-plays-and-the-fold.md](../tasks/02-engine-plays-and-the-fold.md)

## D55 · 2026-12-20 · An advance names its chip by the base it held, and stores no player

**Decision** — `Advance.runner` is `0`, `1`, `2` or `3`: the base the chip held when the entry began, `0` for a chip on no base (the batter, in a plate appearance). It keeps that name for the whole entry. No advance stores who the runner is, but for a placed runner (the next decision): the fold takes the runner from whoever holds the base and the batter from who is up. The developer chose this, asked on 2026-12-20 with both ways laid out.
**Rejected** — Keeping the player id in every advance, with a rewrite of the id through the later entries whenever a lineup entry is corrected or a substitution is added late; the engine would have had a function to do the rewrite. Naming the chip only by the `from` of each advance, with no `runner` at all: a single with the runner from first going to second, and a single with the batter taking second on the throw, would both read `0 → 1, 1 → 2`.
**Why** — The amend-the-lineup test, the judge §2.2 named. With the id stored, swapping one player for another in the lineup entry left every advance of his naming the old id: an issue on each, or a rewrite of many entries, which is the bookkeeping §2.1 removed for the inning, the slot, the batter and the pitcher. With no id, the amended lineup folds with no issue and every play of his is the other player's; so does a substitution the scorer missed and added where it happened. The id was never the scorer's fact: the scorer moves the chip on first, and the app read who that was from the lineup. Given up: after an amendment an advance follows whoever now holds its base, with no issue to say it is someone else. A log stored in the old shape is refused entry by entry (`an advance names no runner: "a1"`); no store exists yet to hold one. In a plate appearance runner `0` is the batter by construction, so the stray runner from base `0` of D32 cannot be written, and the derivations no longer need the batter's id that D34 gave them: `deriveResult(pa)`, `hitType(pa)`, `isWalk(pitches, advances)`, `isHitByPitch(advances)`, `batterAdvances(advances)`.
Supersedes: D32, D34

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D56 · 2026-12-20 · A runner placed by hand is the one advance that names a player

**Decision** — A placed runner's advances carry `player`, with `runner: 0`, in a baserunning entry. The shape check refuses a baserunning advance of runner `0` with no `player`, and a `player` anywhere else: on the batter in a plate appearance, or on a runner a base names. Two runners placed in one entry are told apart by their ids.
**Rejected** — A new entry kind for placing a runner. Ignoring a `player` where the fold does not need one.
**Why** — No base and no batting slot says who a placed runner is, so the id is the scorer's fact there and nowhere else. A `player` the fold does not read would be a second answer to what it derives, and one that goes stale; refusing it keeps the log saying one thing.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D57 · 2026-12-20 · A batter no one can name is put on no base; his out and his run stand

**Decision** — When the lineup has no one in the slot due up, the plate appearance still gets its issue, the batter's out still counts and his run still scores, and he is put on no base. `playOf` and `playsOf` give his `batter` as `null`; `EntryResult.scored` holds `null` for his run; neither tally credits him. This replaces the last sentence of D32 and the `batterOf` of D44 and D52, which took the first runner from base `0` for the batter: the entry no longer holds an id to take. The rest of D44 and D52 stands: `playsOf` lists what each plate appearance was, and `playOf` asks it with the state before the entry.
**Rejected** — A placeholder id on the base, which the tallies and every later fold would have to know to skip. Dropping the out or the run of a batter with no name.
**Why** — A base holds a player (`Bases` is an id or null), and D33 already has a walk there placing nobody. The out and the run are in the entry whoever batted, so the half ends and the score stands where the scorer saw them; the missing batter is a lineup problem, said on the lineup entry (D49) and on the play.
Supersedes: D44, D52

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D58 · 2026-12-20 · A substitution or pitching change needs a lineup, and a slot the lineup has

**Decision** — `applyEvent` refuses, with an issue, a `SUB` or `PITCHER` entry folded before any lineup entry, and a `SUB` whose slot is not one the side's lineup has as it stands (slot 9 of a lineup of eight is refused). A side that does not exist is the shape check's, as before. A `SUB` never changes who is pitching.
**Rejected** — Applying a pitching change before the lineup: D37 reads a named pitcher as a lineup folded, so the lineup entry after it would have been refused as a second one. Accepting any slot from 1 to 9 whatever the lineup holds.
**Why** — Before the lineup there is no slot to take and no pitcher to relieve. The slot test reads the lineup as it stands, so it needs no second rule for a short lineup.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D59 · 2026-12-20 · The tallies read one walk of the fold, which says what each play did

**Decision** — `foldEach(log, start)` gives each entry of the log with the state before it and its `EntryResult`; `foldLog`, `playsOf`, `battingTally` and `pitchingTally` all read it. `EntryResult` also carries `outs`, the outs the play made, and `scored`, who scored each run that counted. The two tallies are `engine/src/batting.ts` and `engine/src/pitching.ts`; neither imports the other.
**Rejected** — Each tally stepping `applyEvent` in a loop of its own. Working out a play's outs and runs from the difference between two states: a third out resets the outs, and the score does not say who scored. One function returning both tallies.
**Why** — The outs and runs a tally counts must be the ones the fold applied: a refused out, a run cancelled on the third out and the advances a walk-off stops are decided in one place. Two files with no import between them is the plainest way to keep §4.2's rule that neither tally reads the other.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D60 · 2026-12-20 · A run is charged to whoever is pitching when it scores

**Decision** — The pitching tally charges a run to the pitcher derived for the entry it scores in. §4.2 fences the inherited runner.
**Rejected** — Charging each run to the pitcher who put that runner on base, as rule 9.16(g) has it.
**Why** — That needs a record, kept across entries, of who is responsible for each runner, and the rule for how a fielder's choice hands the responsibility on. It is the same bookkeeping as earned runs, which D3 leaves out of phase 1; the task asks that what follows a pitching change goes to the new pitcher.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D61 · 2026-12-20 · The batting line has no at-bats and no runs batted in

**Decision** — `BattingLine` counts plate appearances, hits, doubles, triples, home runs, walks, strikeouts, times hit by a pitch, and runs scored. A plate appearance counts when `deriveResult` names its result.
**Rejected** — At-bats as plate appearances less walks and hit batters. Runs batted in from the runs of the batter's entry.
**Why** — Both need the sacrifice, which D27 does not derive until the fielding credit exists: an at-bat count that takes a sacrifice fly for an at-bat is a wrong number that looks right.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D62 · 2026-12-20 · The fold is three files

**Decision** — `engine/src/state.ts` holds `GameState` and what is asked of a state alone; `engine/src/apply.ts` holds applying one play (§4.8); `engine/src/fold.ts` holds `applyEvent`, the lineup, the substitution, the pitching change and the walk over the log. `fold.ts` still exports what it did.
**Rejected** — Adding substitutions and pitching changes to a `fold.ts` already at 402 lines.
**Why** — One file per unit, split at about 400 lines. Applying a play is the part with a section of the spec to itself.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D63 · 2026-12-20 · A placed runner's id is checked against the lineup as it stands

**Decision** — A runner placed by hand who is not in the batting side's lineup as it stands gives an issue on his entry, and is placed all the same. A placed runner who is already on a base gives an issue and is not placed: he stays on the base he holds.
**Rejected** — Leaving the placed runner's id unchecked, and recording the stale id as given up. Naming the placed runner by his batting slot. Refusing the entry of a placed runner who is in no lineup.
**Why** — The cold reader's finding: the one id a play still stores is the one that goes stale. With the lineup amended from `a1` to `z`, a runner placed as `a1` scored a run for a player in no lineup, with no issue. Checked against the lineup, the amendment puts that entry in the reconciliation queue. He is placed all the same because the run or the out that follows is in the log whoever he was. Both readers found that a player on first could be placed on second, on two bases at once; the entry was refused before this change, when chips were keyed by player.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D64 · 2026-12-20 · A substitution naming a player in another slot is refused

**Decision** — A `SUB` whose player already holds a different slot of that side's lineup gives an issue and is not applied. The same player into his own slot is still a change of position.
**Rejected** — Leaving it to task `04`'s validation, as the lineup's own duplicate check is. Checking that a player who left the game does not come back: the state does not hold who has left, and keeping that is a decision for the task that needs it.
**Why** — The design reader's finding: `sub('away', 1, 'a2')` put `a2` in slots 1 and 2 and, with both on base, on two bases; a later substitution for either slot then moved both chips, and no later entry could tell the two slots' plays apart. A substitution is applied by player id, so this one cannot be folded and corrected later the way a lineup of ten can.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D65 · 2026-12-20 · A plate appearance ended by an advance that names no result is an issue

**Decision** — When the batter's advance ends the plate appearance and `deriveResult` gives `null` (he reached base by a cause other than `batted`, `error` or `fielderschoice`, with no `hbp` flag, no third strike and no fourth ball), the fold applies the entry and gives an issue naming the cause. Neither tally credits it.
**Rejected** — Counting it as a plate appearance and a batter faced with no result. A new result for the intentional walk or catcher's interference.
**Why** — The design reader's finding: such an entry moved the batter and the slot with no issue and was in neither tally, so a batter could have a run and no plate appearance. A plate appearance with no name cannot be put in a line honestly (is it an at-bat? a walk?), so it goes to the reconciliation queue. An intentional walk is entered with its four balls until a result for it is decided.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D66 · 2026-12-20 · A change of position names no player

**Decision** — `SubstitutionEvent.player` is optional. A `SUB` with no `player` changes the position of whoever holds the slot and moves no chip. One that names the player who holds the slot still comes to the same.
**Rejected** — A change of position as a `SUB` naming the same player, the only way before. A new entry kind for a change of position. An issue when a `SUB` names the slot's own player.
**Why** — The design reader's second read: a change of position that names its player stores an id the scorer never entered, and it went stale like the runner's. With the lineup amended from `a1` to `z`, or a missed pinch hitter added before it, the old change of position put `a1` back in the slot with no issue. With no id it means the same whatever is corrected before it.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D67 · 2026-12-20 · No player is two chips

**Decision** — A batter who is already on a base when his plate appearance begins gives an issue, and is then treated as a batter no one can name: his out and run stand, and he is put on no second base. A `SUB` whose incoming player is already on a base is refused with an issue. A `SUB` looks for chips only when its side is at bat.
**Rejected** — Refusing the plate appearance of a batter already on base: its outs and pitches are in the log. Checking only the placing, as the first round's fix did.
**Why** — Both readers' second read: a runner placed on second who then singled stood on first and second, a substitution for him moved both chips, and a home run behind them gave one player two runs. The state before this task could not hold it, because chips were keyed by player. And a substitution for the side in the field moved a runner of the side at bat when the two shared an id.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D68 · 2026-12-21 · Who a play's batter is has one answer, `namedBatter`

**Decision** — `namedBatter(state)` in `engine/src/state.ts` gives the batter a plate appearance is credited to: who is up, or `null` when the lineup has no one in the slot or he is already a chip on the bases. `applyPlay`, `playOf` and `battingTally` all ask it. `batterUp` stays as who the lineup says is up, for the board and for the issue that names him.
**Rejected** — Each of the three asking `batterUp` and applying its own exceptions, as the second round's fix left it. The fold handing the batter it used to the tallies in `EntryResult`: a field that repeats what the state before the entry already says.
**Why** — Both readers' third read: the rule "a batter already on base is no one" was in the fold alone, so the plays and the batting tally still credited him, with a home run whose run was no one's and two tallies that disagreed on runs. One function makes the next rule about a play's batter one change.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D69 · 2026-12-21 · A substitution needs a position, and a change of position keeps the shirt number

**Decision** — The shape check refuses a `SUB` whose `position` is not one of `POSITIONS`, the list `Position` is now read from. A `SUB` that leaves the slot's player in it keeps the slot's `uniform` unless the entry gives one; a player coming in has the entry's `uniform` or none.
**Rejected** — Checking a lineup entry's positions in the same change: unchecked before this task, and task `04`'s. A player coming in inheriting the outgoing player's number.
**Why** — Both readers' third read: once a change of position names no player, the position is all the entry says, and nothing checked it; an entry with neither was applied and wiped the slot's position. The shirt number is the lineup's (§6.5), and a change of position that rebuilt the slot from the entry alone lost it.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D70 · 2026-12-21 · What a substitution may carry beyond its slot and position is task `04`'s

**Decision** — Three checks the design reader's fourth read asked for are left to task `04`, validation: that a `SUB`'s `uniform` is a number; that a `SUB` or `PITCHER` does not name a player the other side's lineup holds; and that a lineup entry's slots have a known position and a numeric uniform. Until then the fold applies such an entry as it stands, with no issue. The developer chose this, shown the findings on 2026-12-21.
**Rejected** — Fixing them in this task, with a fifth read.
**Why** — Each is a check on what a stored or mistyped entry may contain, which is what task `04` is for, and none touches what this task promised: who a play is credited to after a substitution or a pitching change. Nothing reads `uniform` yet (the notation is task `10`'s). The lineup entry's positions were unchecked before this task. Four reads had each found the next field over.

Source: [tasks/03-engine-substitutions-and-pitchers.md](../tasks/03-engine-substitutions-and-pitchers.md)

## D71 · 2026-12-21 · The seal check is `sealIssues`: the sealed log and the draft folded as one

**Decision** — `sealIssues(sealed, draft)` in `engine/src/fold.ts` folds the sealed log and the draft as one log and gives the issues that fold has beyond those of the sealed log alone; the draft seals only when there are none, and each is a rejection. The rules of §5.1 are made in the fold (`engine/src/apply.ts`), where an amended past entry that breaks one is reported with the same line.
**Rejected** — A `validateDraft` function with its own copy of the rules. Rejecting at the seal only the five rejections §5.1 lists, and sealing a draft with any other issue (a play with no result, a placed runner in no lineup). Folding the draft alone over the sealed state, `foldLog(draft, sealed)`, as the first version of this change wrote in the spec: it cannot see a `seq` or an id the sealed log has, and folds a draft placed before sealed entries at the end. Refusing a draft whenever the whole fold has any issue: a game already in the queue could not be scored on until it was reconciled.
**Why** — One set of rules, and one walk of the log, means the seal and the reconciliation queue cannot disagree about whether a play makes sense. The design reader's finding: with the recipe, a draft reusing seq 2 or the id `e3` sealed with no issue and left the game unreconciled at once.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D72 · 2026-12-21 · A rejection names the chip, not the player

**Decision** — Each §5.1 issue names the chips as `runnerName` does (the batter, the runner from the base he held when the entry began, a placed runner by his id) and the reason, in one line. Two chips on one base, which named two player ids, now names the two chips: `the batter and the runner from first are both on first`. An advance by a runner already gone says which: `is already out` or `has already scored`, where it said `is already out or home`. An out after the third names its chip: `the runner from first is put out after the third out of the half`, where it said `more than three outs in the half`.
**Rejected** — Naming player ids, as two-on-a-base did. One line for an out past the third with no chip named.
**Why** — The scorer sees chips on the board, and the entry names chips, not players (D55). A player id is the fold's reading of the lineup, which an amendment changes; the chip is what the scorer moved.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D73 · 2026-12-21 · A runner who passes another is an issue at the end of the entry, applied as written

**Decision** — After an entry's advances, a chip that began it on a base (or at the plate) and ends further round than a chip that began ahead of him and is still on the field (on a base, or home while the other is not) has passed him: an issue, and the entry is applied as written. A chip put out can be passed. A runner placed by hand is left out: he began on no base.
**Rejected** — Refusing the entry: its outs and runs are in the log, as with two chips on a base. Checking each advance as it is applied: between runners the fold already applies the lead runner first (D20), so a trailing runner's advance is always read after the lead runner's, and only where each ends says whether one passed the other.
**Why** — §5.1 lists it and nothing caught it: a single with the runner from first sent to third and the runner from second held folded with no issue.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D74 · 2026-12-21 · A player of the other side is refused in a substitution or pitching change, and said on a lineup entry

**Decision** — A `SUB` whose incoming player, or a `PITCHER` whose pitcher, is held by the other side's lineup as it stands, or is the other side's pitcher, is refused with an issue. A lineup entry naming one player for both sides (as a batter or as a pitcher), or one player in two slots of a side, is applied with an issue on the entry, as a batting order of other than nine is (D49).
**Rejected** — Refusing such a lineup entry: every later play would be before the lineup, and the game could not be scored on while it is corrected. Leaving the other side's players to the store: nothing outside the fold knows which side a player is on during a game.
**Why** — D70 left these to this task. A player in both lineups could bat for both sides, and a chip of the side at bat could be moved by a substitution for the side in the field. Task 03's test that a player of the other side was "no clash" is replaced by one that he is refused; its test that a substitution for the side in the field moves no chip now builds the shared id through a lineup entry, the one way left to make it.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D75 · 2026-12-21 · A lineup slot's position and shirt number are checked on the lineup entry; a substitution's shirt number by its shape

**Decision** — A lineup slot at a position not among `POSITIONS`, or with a `uniform` that is not a whole number from 0, is an issue on the lineup entry, which is applied. A `SUB` with a `uniform` that is not a whole number from 0 is refused by the shape check, as one with no position is (D69).
**Rejected** — Refusing a lineup entry by its shape for these, for the reason of D49. Allowing any number as a shirt number: a fraction or a negative number is no shirt.
**Why** — D70 left these to this task. A substitution writes its number into the lineup, so it is checked before it is applied; nothing in the fold reads a lineup slot's position or number, so the entry can be scored on while it is corrected.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D76 · 2026-12-21 · What is wrong with a lineup entry is a file of its own

**Decision** — `engine/src/lineup.ts` holds `lineupProblems(event)`: the batting order of other than nine (moved from `fold.ts`), the positions and shirt numbers, a player in two slots, a player on both sides. `applyEvent` says each on the lineup entry.
**Rejected** — Adding them to `fold.ts`, which D62 made three files. Adding them to `shape.ts`, whose problems refuse the entry.
**Why** — One file per unit. Every problem `shape.ts` finds refuses its entry; these are applied, so they do not belong beside them.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D77 · 2026-12-21 · A draft is sealed at the end of the log; one placed before sealed entries is refused

**Decision** — `sealIssues` refuses, with an issue on the draft entry, one at a free `seq` lower than the last sealed entry's, whether or not it breaks a later play: `the draft is placed at seq <n>, before sealed entries; an entry added in the past is an amendment`. Its issue comes before those it causes, in log order. A draft sharing a sealed `seq` is reported as before, with no second issue.
**Rejected** — Refusing such a draft only when it breaks a later sealed play, as the second version did. Keeping a stored "sealed up to" mark: it is derivable from the log (§2.7). Refusing an entry added in the past in the fold itself: an amendment is how a missed substitution is added where it happened (§4.7), and it must fold.
**Why** — The design reader's third read: a strikeout or a substitution at a free earlier seq sealed with no issue and re-credited every sealed play after it, with the queue empty and the game reconciled. That is the silent acceptance the Promise forbids. The draft is the play being entered now (§3); an entry in the past goes in by amendment, whose consequences the queue shows.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D78 · 2026-12-21 · A fourth out may still cancel the play's runs; the entry is in the queue for it

**Decision** — Whether an entry's runs count still reads every out the entry applies, a fourth included: a play whose third out is a runner tagged out past first, with a forced out written after it, scores no run. Left as it was before this task.
**Rejected** — Reading only the outs up to the third in `thirdOutStopsRuns`, in this change.
**Why** — The design reader's fourth read, which marked it as there before this change. An entry with a fourth out is already an issue and in the reconciliation queue, so its runs are provisional until the scorer corrects it; which of its outs was the third depends on an order between runners the entry does not hold (D51, D54). The tallies do not count the fourth out, so no line shows four.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D79 · 2026-12-21 · Of two chips on one base, the one that arrived last holds it

**Decision** — When an entry leaves two chips on one base, the fold says so once for each chip beyond the first, and the chip that reached the base last in the entry holds it: a runner who moved there is later than one who did not, and the batter is later than a runner who did not move.
**Rejected** — The order the fold happened to keep chips in, seeded by base, which the first version of this change called "the later" in the spec: a runner who stole onto an occupied second vanished and the runner who never moved kept the base. Removing both chips from the base.
**Why** — The design reader's second read. The board after the seal is the least-wrong state (§4), and the chip the scorer moved last is the one the scorer was looking at. Which one holds it is only the least-wrong state until the entry is fixed; the issue is the record.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D80 · 2026-12-21 · An out after the third is no out in the tallies

**Decision** — `applyPlay` gives the tallies at most the outs that bring the half to three; an out after the third is the issue, not an out. The pitcher's line has the half's three.
**Rejected** — Leaving it as it was before this task, with four outs in a pitcher's line for a half of three.
**Why** — The design reader's second read, which marked it as there before this change. The change names the fourth out as an issue; crediting it all the same would put an out the fold says did not happen into a pitcher's innings.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D81 · 2026-12-21 · A substitution naming the slot's own player, or a pitching change naming the side's own pitcher, is not refused for the other side

**Decision** — The refusal of a player of the other side is made only for a player who comes in: a `SUB` naming the player already in the slot, and a `PITCHER` naming the side's pitcher now, are not refused for it.
**Rejected** — Checking the other side first, as the first version of this change did: with a lineup entry that put `a9` on both sides, `sub('home', 9, 'a9', 3)` was refused while the same change of position with no player named was applied.
**Why** — The design reader's second read. §4.3 says a `SUB` naming the slot's own player comes to the same as one naming none. The player on both sides is the lineup entry's issue, which the queue already shows.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D82 · 2026-12-21 · Who plays for a side, and a whole number from n, are each written once

**Decision** — `sidePlayers(batting, pitcher)` in `engine/src/lineup.ts` is who plays for a side, read by the lineup check and by the refusal of a player of the other side in `fold.ts`. `isWholeFrom(value, least)` in `engine/src/shape.ts` checks a seq (from 1, `isPlace`) and a shirt number (from 0); `isUniform` is gone.
**Rejected** — The two copies the first version of this change had: `playersOf` beside `playsFor`, and `isUniform` beside `isPlace`. Moving the `SUB` slot check onto `isWholeFrom` in this change: its range is the lineup's, checked in `applyEvent`.
**Why** — The design reader's second read: a new kind of player for a side, or a new whole-number field, would have meant changing two places, and one left unchanged makes the lineup entry and the substitution disagree.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D83 · 2026-12-21 · Whether a game is reconciled is `reconciled(log)`

**Decision** — `reconciled(log)` in `engine/src/fold.ts` is true when `foldLog(log, emptyGame())` gives no issue. Every issue is in the reconciliation queue.
**Rejected** — A `reconciled` field on `FoldResult`: it would repeat what `issues` already says. Counting only some issues (those of plays) as the queue.
**Why** — §5.2: a game with a non-empty queue is unreconciled. An issue anywhere, a lineup of eight included, means some projection of the game is read from an entry that does not say what it should.

Source: [tasks/04-engine-validation-and-reconciliation.md](../tasks/04-engine-validation-and-reconciliation.md)

## D84 · 2026-12-21 · pnpm in place of npm

**Decision** — The project uses pnpm, at the version `packageManager` in `package.json` names (12.28.0, the one on the developer's Mac). `pnpm-lock.yaml` replaces `package-lock.json`, imported from it with `pnpm import`, so the same versions are locked (`typescript` 7.1.2, `@types/node` 26.6.12). The `test` script calls `tsc --noEmit` itself where it called `npm run typecheck`, so no script runs npm. D16 and D17 hold as written, with `pnpm test` for `npm test`. The developer chose this on 2026-12-21.
**Rejected** — Keeping npm. Keeping both lockfiles.
**Why** — The developer's choice. pnpm runs the root `prepare` script on install, so the commit check is turned on as before.

Source: [tasks/pnpm-and-the-agent-runs-the-tests.md](../tasks/pnpm-and-the-agent-runs-the-tests.md)

## D85 · 2026-12-21 · The agent runs the engine's tests, and the developer approves the reported run

**Decision** — A box for the engine's tests is the agent's to tick from the output of `pnpm test` run in its session, reported as it came. The developer approves that run and does not run the same tests again. What only the phone can check stays the developer's to run. `CLAUDE.md` (*Division of labour*) and `docs/working-on-a-task.md` (§3) say so. `docs/SETUP.md` no longer lists a cloud workspace for the agent: its session runs on the developer's Mac.
**Rejected** — The developer running `npm test` on their machine as each engine task's last box, as tasks 02 to 04 did.
**Why** — The developer's ruling on 2026-12-21: the agent's session runs on the same Mac, so the developer's run was the same tests on the same machine, and checked nothing the agent's run had not. What is the developer's is to approve, and to run what needs the phone. Task files already written keep the boxes they had; no open task has such a box.

Source: [tasks/pnpm-and-the-agent-runs-the-tests.md](../tasks/pnpm-and-the-agent-runs-the-tests.md)

## D86 · 2026-12-21 · The game: picked at random from one random 2026 date

**Decision** — Rays at Royals, 1 July 2026 (gamePk 824094, 4-0 to Tampa Bay in nine innings): a date drawn at random from the 2026 regular season, then one game drawn at random from its finished nine-inning games. The developer asked for a 2026 game, "as random as you want".
**Rejected** — the one game that day that went to extra innings (Tigers at Yankees, eleven); choosing a game for what it contains.
**Why** — An extra-innings game needs the placed runner, which is fenced (`docs/SPEC.md` §2.6). A game picked for its plays would show only the cases expected; a random one shows what an ordinary game holds.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D87 · 2026-12-21 · The fixture is MLB's whole game feed, saved byte for byte

**Decision** — `engine/test/mlb-824094.json` is the response of `api/v1.1/game/824094/feed/live` as MLB sent it, 725,641 bytes. It holds the plays, the box score (the lineups and each pitcher's line) and the line score. It sits in `engine/test/` itself.
**Rejected** — the three smaller calls (`playByPlay`, `boxscore`, `linescore`) as three files; a fixture trimmed to the fields read; a folder `engine/test/fixtures/`.
**Why** — The box asks for the play-by-play "as MLB's API returns it". One call gives everything the conversion and the comparison read, from one moment, so the official record and the plays cannot disagree by having been fetched apart. A trimmed file would be our reading of MLB, not MLB's. A new folder under `engine/` is a decision of its own, and one file does not need one.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D88 · 2026-12-21 · Runner movements: one advance each, and the force chain decides what is forced

**Decision** — Each of MLB's runner movements becomes one advance: `originBase` gives the runner (the batter when it has none), `start` the `from`, `end` (or `isOut`) the `to`. The batter's first step takes its cause from the play's result: a hit or an out `batted`, `field_error` `error`, `fielders_choice` and `force_out` `fielderschoice`, `hit_by_pitch` `forced` with the `hbp` flag. A strikeout or a walk writes no batter advance, since the count gives it. Every other step's cause is read from MLB's reason: `r_force_out` is `forced`, `r_caught_stealing_*` is `caught`, a move MLB marks as an error is `error`, and `r_adv_force`, `r_adv_play` and `r_adv_throw` are `discretionary` when the move is on a plate appearance's own result (a hit, an out, a walk). Where the force chain (`docs/SPEC.md` §4.4), run from where the batter lands, makes the same advance, a `discretionary` one is replaced by the chain's (`forced`, `origin: 'auto'`), as the draft would have it. Which bases have a runner is counted from MLB's own movements (who was there, and who came less who left), not read from the fold; who he is, the chain does not ask.
**Rejected** — taking `r_adv_force` as `forced`; reading the bases from `foldEach`.
**Why** — MLB writes `r_adv_force` for a runner who moved while the batter was out (a ground out with a runner going first to second). Nine Bars has no force there: with the batter out the chain makes none, and the scorer's tap is the cause. Reading the bases from the fold would make the engine choose the causes it is then tested on.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D89 · 2026-12-21 · A caught stealing is a baserunning entry, timed by the pitch MLB marks

**Decision** — A runner retired or moved by an event in the middle of a plate appearance is a `BR` entry, logged before that plate appearance. When the pitch before the event is marked `runnerGoing`, it happened on that pitch: `onPitch: true`, with `pitchesThrown` the pitches before it. Otherwise it happened between pitches.
**Rejected** — `onPitch: false` for every such event; counting the pitches up to the event.
**Why** — MLB puts the event after the pitch the runner went on. Counting to the event would place the steal one pitch late (`docs/SPEC.md` §2.4).

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D90 · 2026-12-21 · What the conversion does not convert, it lists, and it leaves the play out

**Decision** — A play holding anything the conversion has no rule for is left out of the log whole, and a line naming it, with MLB's description of the play, goes into `unconverted`. A starter at a position with no Nine Bars value is listed too, and the lineup kept. The lines are these, and no others:
- `an event of kind …`: an event between pitches of a kind it does not know.
- `a pitch with the call …`: a pitch call it does not know.
- `a foul bunt for the third strike`.
- `a runner moving on a pitch in the middle of a plate appearance`: a runner movement MLB attaches to a pitch that is not the last.
- `a runner moving on the event …`: a runner movement attached to a pitching change, a substitution or a defensive switch.
- `a pitching change in the middle of a plate appearance`, `a substitution in the middle of a plate appearance`: either after the first pitch.
- `a pitching change that names no pitcher`, `a … with no player, batting slot or position`: a change of player the conversion cannot place.
- `a play that does not end on a pitch`: such as a half inning ended by a caught stealing or a pickoff with the batter still up. The whole play is left out, the out with it.
- `a plate appearance ending in …`: a play result it does not know.
- `a … that the count alone does not give`: a strikeout or walk that ends anywhere but where the count puts the batter, such as a dropped third strike.
- `a runner's move for the reason …`: a runner's move it has no cause for. A steal comes here by its reason (`r_stolen_base_*`), and a wild pitch, a passed ball or a balk by its event: MLB gives those the reason `r_adv_play`, the same as a runner advancing on a hit.
- `the … lineup: … starts at position code …`.

The runners of a play left out are still moved on the conversion's bases, so the plays after it are read against the bases MLB has.

Pickoff throws that retire no one, mound visits, batter timeouts and game advisories are no entry (`docs/SPEC.md` §2.4).
**Rejected** — converting a change in the middle of a plate appearance as if it came before it (§2.1, fenced); guessing a cause for an unknown reason.
**Why** — Moving a change before the plate appearance would credit pitches thrown before it to the wrong pitcher with nothing said. A guess would make the comparison pass or fail for a reason no one wrote down. None of these happened in this game; the rules for them are the next game's to write.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D91 · 2026-12-21 · Beyond the line score, each plate appearance's batter and pitcher and each pitcher's line

**Decision** — The test also checks that every plate appearance has the batter and the pitcher MLB's `matchup` names, and that every pitcher's folded line (`pitchingTally`) is his line in the box score.
**Rejected** — comparing the line score alone.
**Why** — The promise is knowing where the engine does not agree with the official record. The line score tests runs and outs; the batter and pitcher test the lineup, the substitutions and the pitching changes, which the line score cannot see. Both are a few lines over the same fixture. They found the one disagreement: the pitch count.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D92 · 2026-12-21 · The pitch count gap is measured, not fixed

**Decision** — A pitch put in play, or one that hits the batter, has no outcome in Nine Bars, so it is in no entry and in no pitcher's count. The test asserts each pitcher's official count less those pitches (52 of 247 in this game), and `docs/SPEC.md` §2.3 says so.
**Rejected** — adding an outcome for a ball in play to `Pitch` in this task.
**Why** — That changes the entry schema (§2.3) and what the scorer taps. It is a choice for a task of its own, not something a trial import decides on the way.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D93 · 2026-12-21 · A pinch hitter or runner is given the DH's position

**Decision** — MLB's positions 11 (pinch hitter) and 12 (pinch runner) become `'DH'`, as the tests' `sub` does. When the player later takes the field, MLB's `defensive_switch` becomes a substitution that names no player, with his new position.
**Rejected** — leaving the substitution out; adding a position.
**Why** — `Position` has no value for either (`docs/SPEC.md` §2.1), and nothing in the fold reads a position.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D94 · 2026-12-23 · Real games are kept as engine tests

**Decision** — The developer's: real games stay as engine tests for as long as they are useful as tests. One that comes to differ, or that a change makes wrong to keep, is thrown away then.
**Rejected** — dropping the game now that the trial is over.
**Why** — It is only a test: keeping it costs nothing, and it can be removed whenever it stops being worth having.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D95 · 2026-12-23 · MLB's feed stays out of the repository

**Decision** — `engine/test/mlb-824094.json` is kept on the development machine and ignored by git. `pnpm fetch:game` (`scripts/fetch-mlb-game.mjs`) downloads it. Where it is missing, the eleven tests that read it are skipped, each saying how to get it. The developer's ruling, after the feed had been in a local commit that was never pushed; that commit was undone and made again without it.
**Rejected** — committing the feed as a fixture; downloading it from inside the tests.
**Why** — The feed is MLB's data and carries MLB Advanced Media's copyright notice; the repository is public and under the MIT licence, which cannot cover it. The project uses MLB's API and does not publish MLB's data. A test that goes to the network fails when the network does.

Source: [tasks/05-a-real-game-through-the-engine.md](../tasks/05-a-real-game-through-the-engine.md)

## D96 · 2026-12-19 · State changes are shown as motion, forced runners in a staggered cascade

**Decision** — The board shows every change as a chip moving, and forced runners advance one after another in a cascade of about 300ms, lead runner first (`docs/SPEC.md` §6.3a). First set down in the design spec of June 2026; restored to the spec on 2026-12-19 on the developer's word, after the build specs had left it out.
**Rejected** — Redrawing the board in its new state. Moving all forced runners at once.
**Why** — The motion is what keeps the scorer the author of the play: they see that the others moved because of the chip they moved, so no confirmation is needed. That a tap is taken during a cascade is the agent's addition, so that motion cannot slow scoring down.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D97 · 2026-12-23 · The phone is React Native, with Expo

**Decision** — The phone app is React Native (0.88) built with Expo (SDK 58), for Android. The developer's choice.
**Rejected** — Kotlin and Compose, with a second engine; Kotlin with a web view running the TypeScript engine; Kotlin with the TypeScript engine run by Android's own JavaScript library (`androidx.javascriptengine`).
**Why** — The board is the engine's fold running on every tap, and React Native calls the TypeScript engine as it is, in the language the server will also use. A second engine would be two sets of baseball rules to keep the same. Either way of running the engine beside Kotlin sends every tap across as JSON and gives the engine a build step it does not have. What is given up: the developer already has a Kotlin app and its tools, and React Native brings more packages and more frequent upgrades.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D98 · 2026-12-23 · The Android project is generated, not kept

**Decision** — `phone/app.json` is the source of the Android project; Expo generates `phone/android/` from it, and git ignores that folder.
**Rejected** — committing the generated project and editing it by hand.
**Why** — A hand-edited native project is merged by hand at every React Native upgrade. The app needs nothing `app.json` cannot say.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D99 · 2026-12-23 · The phone is a pnpm workspace package, and reads the engine by path

**Decision** — `phone/package.json` holds the phone's dependencies, `pnpm-workspace.yaml` joins it to the root, and there is one lockfile. The phone imports `../../engine/src/…` directly.
**Rejected** — the phone's packages in the root `package.json`; a separate install and lockfile in `phone/`; making `engine/` a package.
**Why** — The engine stays free of dependencies and of packaging, and one `pnpm install` and one `pnpm test` cover both parts.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D100 · 2026-12-23 · Expo is pinned to a release pnpm's age check accepts

**Decision** — `expo` is pinned to 58.1.4 exactly.
**Rejected** — 58.1.5, which Expo's own checker asks for.
**Why** — pnpm holds back packages published very recently, because a hijacked release is usually found within days. 58.1.5 was that recent, and installing it made pnpm write twelve exceptions into `pnpm-workspace.yaml`. One patch behind costs nothing.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D101 · 2026-12-23 · `pnpm phone` installs a release build

**Decision** — `pnpm phone` builds the release variant, with the JavaScript inside it, and starts no bundler.
**Rejected** — the debug variant, which is Expo's default.
**Why** — A debug build loads its JavaScript from the Mac each time it starts, and the scorer uses the app away from it. The release build is signed with the debug key of Expo's template, which is enough for one person's phone.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D102 · 2026-12-23 · `pnpm test` checks and tests the engine and the phone

**Decision** — `pnpm test` runs `pnpm typecheck` (`tsc --noEmit` for the engine, for `phone/src/` and for `phone/test/`, each with its own `tsconfig.json`), then the tests of `engine/test/` and `phone/test/`. What D17 decided besides stands: `typescript` and `@types/node` are development dependencies, the checker writes no files, and the gate's own tests stay out, as `pnpm test:gate`. pnpm in place of npm (D84) stands too; only its line on how `test` calls the checker is changed by this.
**Rejected** — a separate command for the phone's tests; one `tsconfig.json` for both parts; one for the phone's app and tests together.
**Why** — A change in the engine can break the phone, so one command has to show both. The phone's files are checked with React Native's settings, which the engine must not depend on. The app is checked without the globals of Node and of a browser, which the phone does not have: `crypto`, for one, would pass the check and the tests and fail on the phone. `process` and `require` are the exceptions: Expo's own types declare them, so their misuse still passes.
Supersedes: D17

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D103 · 2026-12-23 · Every Android build bundles the JavaScript again

**Decision** — `phone/always-bundle.cjs`, an Expo config plugin named in `phone/app.json`, tells Gradle never to treat the task that puts the JavaScript into the app as up to date.
**Rejected** — naming `engine/src/` as an input of that task, which was built first; a line added by hand in `phone/android/`; a clean build every time.
**Why** — Left alone, Gradle bundles again only when a code file in `phone/` has changed. After a change to the engine only, `pnpm phone` installed the app with the old engine and reported success. The same holds for a package's new version, an image and the bundler's configuration, and a list of inputs has to be kept right for each. A hand-made line is lost when the project is generated again, and a clean build costs far more than bundling.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D104 · 2026-12-23 · The phone's type check resolves imports as Node does

**Decision** — `phone/tsconfig.json` sets `nodenext` for modules, as the engine's does, over the `bundler` setting of Expo's base.
**Rejected** — Expo's setting, which accepts an import without its `.ts` ending.
**Why** — `CLAUDE.md` says `pnpm test` refuses such an import, and the phone's tests run in Node, where it fails.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D105 · 2026-12-23 · `pnpm phone` updates the generated project in place

**Decision** — `pnpm phone` runs `expo prebuild --no-clean` before the build, so what is added or changed in `phone/app.json` reaches the app. After something is removed from `app.json`, which this step leaves in the project, after a change to `phone/always-bundle.cjs`, or a new version of `expo` or `react-native`, the developer deletes `phone/android/`.
**Rejected** — `expo prebuild` as it comes, which deletes the project and makes it again each time; deleting the folder by hand after every change to `app.json`.
**Why** — Without this step an old configuration was installed and reported as a success. Making the project again each time takes the build from about four seconds to thirty when little has changed.

Source: [tasks/06-choose-the-phone-framework.md](../tasks/06-choose-the-phone-framework.md)

## D106 · 2026-12-23 · The draft is the scorer's gestures, and the engine reads them

**Decision** — The draft is a list of gestures (a pitch, a chip moved, a chip put out). `engine/src/draft.ts` reads it into entries, chips, outs, count and prompt, each time it is asked (`docs/SPEC.md` §3.4).
**Rejected** — The phone building the advances itself as the scorer taps. A draft that holds half-built entries and is edited in place.
**Why** — Which runner is forced and whether an out was a force are rules, and no rule lives in `phone/`. A list of gestures stores nothing derived, undo is dropping the last one, and the saved draft of task `09` is that list.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D107 · 2026-12-23 · What a gesture does not say is read by default, not asked

**Decision** — The causes the taps leave open are read as `docs/SPEC.md` §3.4 lists them: a runner moving alone stole or was caught stealing; a runner forced to go and put out from his base was out on a force, and the batter then reached on a fielder's choice; any other batter who lands has a hit.
**Rejected** — Asking the scorer for the cause. Leaving a force out as `discretionary`, which would count a run that scores on the third out and call the batter's fielder's choice a single.
**Why** — There is no "in play" button and no out menu (§6.6), so the board has to be read. The plays read wrongly are fenced in §3.4. Some have the cause alone wrong. Others can have the score wrong: a runner caught just before a ball in play; a run in just before a ball in play that made the third out; and, as in any entry, a run in before a third out by a tag when the entry holds another out by the batter or on a force (§4.8). A walk-off on an error the batter goes all the way round on counts too many runs if he is moved straight home. The first two need a ball in play to have a gesture, which §6.6 rules out; the third needs an order between runners in the entry, which §4.8 leaves until a game needs it.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D108 · 2026-12-23 · An out does not run the force chain again

**Decision** — The chain runs when the batter's chip lands, on the outs the draft has by then. An out put in later takes back that runner's automatic advance and no other. A runner sent to the base the chain gave him is confirmed there, and an out after that is not a force.
**Rejected** — Running the chain again at each out, so that both orders give one board.
**Why** — With the bases loaded and the runner from first forced at second, the runner from third has nearly always scored and the one from second is on third. Running the chain again would send both back in front of the scorer, who would have to move them again. The two orders differ on the board, before the seal. Confirming is the one way to say that a runner got there and was put out going on, which decides whether a run counts.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D109 · 2026-12-23 · A pitch waits for the runners before it

**Decision** — While two runners stand on one base, or one has passed another, a pitch is not taken, and the note says who is in the way with the seal's own line. Everything else about legality is still checked only at the seal (`docs/SPEC.md` §3.1).
**Rejected** — Taking the pitch and refusing the seal later. Keeping the runners' entry open across the pitch.
**Why** — A pitch closes the runners' entry, so no later move could put it right, and the only way out was to undo everything since. No pitch is thrown with the runners like that. An entry left open across a pitch would no longer say which moves came before it. A pitch dropped without a word would leave the count one short, so it is said.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D110 · 2026-12-23 · Undo and the refused seal come with the board

**Decision** — This task builds undo of the last gesture, and a seal that is refused with the first of `sealIssues` and leaves the draft open. Rolling back one automatic advance and reopening a sealed play stay in task `08`, with its boxes.
**Rejected** — An undo button that does nothing until task `08`. A seal that writes whatever the draft holds.
**Why** — The board has the button, and three half innings cannot be played without taking back a wrong tap. A seal with no check would put plays in the log that the engine calls impossible.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D111 · 2026-12-23 · A chip is dragged, or tapped and then its base

**Decision** — Both move a chip. With nothing selected a tap on a base is the batter's, as `OUT` is. `OUT` is on the board, in the corner on the thumb's side, and chips stand beside their bases.
**Rejected** — Dragging alone. Tapping alone. `OUT` as a fifth key of the keypad, next to `foul`.
**Why** — Dragging is what moving a chip looks like; tapping is one tap for a single, and `OUT` needs a selection by tap in any case. A chip on top of its base would hide the base from a tap.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D112 · 2026-12-23 · A tick from `expo-haptics`, one for each gesture

**Decision** — `expo-haptics` gives the light tick, and two of them 120ms apart are the automatic run. A gesture that brings both a landing and an automatic run gives the run's. `expo-keep-awake` keeps the screen on, as §6.2 has it.
**Rejected** — React Native's `Vibration`. A tick for every chip of a cascade.
**Why** — `Vibration` sets a length and not a strength. Four ticks in 300ms are a buzz, in which the double tick could not be told apart.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D113 · 2026-12-24 · The app is light or dark as the phone is set

**Decision** — The app has a light and a dark set of colours and follows the phone's own setting, also when it changes while the app is open. The developer decided this.
**Rejected** — Dark always, which the agent had built without asking or recording it. Light always. A switch in the app.
**Why** — Games are scored by day and by night, and a dark screen is hard to read in sunlight. The phone already has the setting.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D114 · 2026-12-24 · The next batter waits on deck, on the board

**Decision** — The batter who comes up next is a chip in a circle at the lower left of the board from the start of the at-bat, and goes to the plate at the seal. Tapping him, or dragging him to the plate, seals as "next batter" does. The engine says who he is (`onDeck` in `readDraft`).
**Rejected** — Leaving the plate empty with no one in sight until the seal, as it was. Bringing him to the plate as soon as the play looks over. Letting him be dragged straight to a base. A word beside the circle.
**Why** — The developer found that a batter who comes out of nowhere at a tap is not intuitive, and asked that he be seen waiting his turn. Whether the play is over only the scorer knows: the batter who landed on first may still go on. Two chips that could be the batter would leave a tap on a base with two meanings. A drag from the deck to a base would be a seal and a hit in one gesture, which no one asked for. Who is next depends on the third out and on the end of the game, which are rules.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D115 · 2026-12-24 · A tap on home can mean "come up", not only "home run"

**Decision** — With no chip selected, a tap on home while no one stands at the plate, or once the half or the game has ended on the bases, calls for what comes next, as a tap on the batter on deck does. The first tap on home right after a tap that called for him does not move the batter; the note says a second one is a home run (`docs/SPEC.md` §6.6).
**Rejected** — Every such tap moving the batter home, as elsewhere. A first tap that only selects the batter on deck. Ignoring taps for a time after he comes up. Asking again after "next batter" too: the button is not a chip that is then sent somewhere, and a home run on the first pitch is tapped right after it.
**Why** — A chip is moved by tapping it and then where it goes, so the scorer who wants the next batter at the plate may tap him and then the plate. That read as a home run, and a tap on the empty plate sent home the batter who had just walked. After a third out on the bases it gave the batter still standing there a home run in a half that was over. Selecting him first would make a second tap necessary where one is enough. The price: a batter who lands and then scores in the same play has to be tapped before home.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D116 · 2026-12-24 · The smallest screen is 360 by 740dp

**Decision** — The board is laid out, and tested, for a screen of at least 360 by 740dp.
**Rejected** — A layout that also keeps the chips apart on shorter phones.
**Why** — On a phone 640dp tall the chips on first and second would cover each other, and at 700dp they still would in some orders of tapping. The scorer's phone, a Pixel 10, is far taller, and the app has one user. A second layout would be built for no one.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D117 · 2026-12-24 · A pitch after the play is over is the next batter's, and undo goes back past a seal

**Decision** — Once a plate appearance or a half is over, a pitch seals the play and is the next batter's first. "Next batter" stays for when something else comes first. Undo takes back one tap, whatever it did, a seal among them, back to the start of the game. This supersedes the part of *Undo and the refused seal come with the board* that left taking back a sealed play to task `08`; its other parts stand, and so do that task's boxes. The developer asked for both after playing on the phone.
**Rejected** — A seal by the button alone, as built first. A seal by itself as soon as the batter is out or on base. An undo that stops at the seal.
**Why** — The button was one more tap for every batter, and said nothing the next pitch does not say. A play sealed by itself would close the time in which runners are moved. A pitch tapped by mistake now seals a play, so undo has to reach past it.

Source: [tasks/07-phone-the-board-and-the-keypad.md](../tasks/07-phone-the-board-and-the-keypad.md)

## D118 · 2026-12-24 · Reopen keeps what was tapped since, and makes it again

**Decision** — "Reopen" opens the last play with one tap, whatever has been tapped since. Those taps wait, and are made again when the play is sealed, each as long as it is about the same player. The rest are left out, and that is said (`docs/SPEC.md` §3.3).
**Rejected** — Leaving it to undo, which reaches the last play one tap at a time and takes the next batter's pitches with it. Dropping the pitches when the play is reopened. Keeping every tap, whoever it would now be about.
**Why** — The scorer notices a wrong play while the next batter is already up, and would have to remember his count. A chip is named by its base, so a tap kept for a base where another player now stands would move the wrong runner.

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D119 · 2026-12-24 · Reopen opens one play, and is its own way out

**Decision** — While a play is open again the button reads "cancel" and closes it as it was. Undo stops at the play's first tap. An older play is not reached this way.
**Rejected** — Reopening play after play, back through the game. Undo leaving the reopened play.
**Why** — The task asks for the play just sealed. Correcting any past entry needs the queue of `docs/SPEC.md` §5.2, since later plays may no longer make sense. If undo closed the play, the scorer could not take back its last tap, which is what reopening is for.

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D120 · 2026-12-24 · A runner is put back by sending him to the base he left

**Decision** — Rolling back an automatic advance is the gesture that exists already, a chip moved to a base. Tapping an outlined chip selects it, as before, and the line above the buttons becomes a button that does it. The chain is then read again for those ahead of him whom the same landing sent on, and for no one else.
**Rejected** — A gesture of its own. A menu on the chip. Rolling back at the tap alone. Running the chain again with him in it, which would send him straight off again.
**Why** — An outlined chip is also tapped to confirm it, to move it further and to put it out, so a tap can only offer. Dragging him back where he came from is what a scorer would try first.

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D121 · 2026-12-24 · Where the others stand does not matter after the third out

**Decision** — With the third out made, two runners on one base or one past another are no longer an issue, at the seal and in the queue alike. One who scored past another still is.
**Rejected** — Leaving it to the scorer to sort them out. Lifting it for the seal alone.
**Why** — The half is over and the bases are cleared, so nothing in the game depends on it. A run does. The seal and the queue are one check (§5.1).

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D122 · 2026-12-24 · An entry logged between plays is task 10's to carry through a reopened play

**Decision** — "Reopen" carries over the taps made since the last play, and no entry of another kind. Task `10`, which makes the first such entry, has it in its context.
**Rejected** — Building it now, against entries no one can make yet.
**Why** — Only sealing a play adds to the log today, so nothing can be lost, and whether a substitution waits, comes back or is said to be left out depends on how task `10` enters it.

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D123 · 2026-12-24 · Undo brings a cancelled correction back once

**Decision** — Undo right after "cancel" opens the play again with what was corrected in it. Closed again without another tap, it stays closed, and the next undo takes back a tap made before.
**Rejected** — Undo going straight to the tap before the play was opened. Undo opening the play after every "cancel".
**Why** — A mistaken tap on "cancel" lost the correction, and the undo that followed took away a good pitch as well. Opening it every time would leave no way back past it.

Source: [tasks/08-phone-draft-seal-and-reopen.md](../tasks/08-phone-draft-seal-and-reopen.md)

## D124 · 2026-12-24 · The server track runs alongside the phone

**Decision** — The server, the team table, the daily capture and pre-game stats (tasks `20` to `23`) are part of phase 1 and are built alongside the phone steps `09` to `11`, in either order, as Build Spec v4 §11 had it. The phone and the server meeting, the leaders and series pages and the diary (tasks `24` to `26`) follow once what they need is there. The developer decided this. The final run (`11`) keeps its terms and closes the phone track; phase 1 is over when it and `20` to `23` are done.
**Rejected** — The server and the stats after the final run. Leaving them out of the plan until phase 1 is over, as decided at the kickoff.
**Why** — The app will be used for real games with real stats, and the team table is useful for the podcast with no game scored. Nothing in steps `20` to `23` waits for the phone. The one part that cannot catch up is the daily capture, and the season is months away.
Supersedes: D3
Not in scope: a substitution or pitching change in the middle of a plate appearance
Not in scope: the fielding-credit pad
Not in scope: telling a wild pitch from a passed ball
Not in scope: earned runs
Not in scope: the box score, line score, play-by-play and traditional-card views
Not in scope: Retrosheet export and import
Not in scope: importing MLB play-by-play as a feature (task 05 only tries it once)
Not in scope: the e-ink board variant
Not in scope: support for the extra-innings placed runner, and any rule variant

Source: [tasks/the-server-track-is-back-in-the-plan.md](../tasks/the-server-track-is-back-in-the-plan.md)

## D125 · 2026-12-24 · The taps of every sealed play are kept, not only the draft's

**Decision** — The draft row holds, beside the draft, the taps each sealed play was made of, and those of a play that is open again. Taps that do not make what the log holds are not used.
**Rejected** — The log and the draft alone, as §7 had it. The game as it stood before every tap. A list of all taps as the truth, with the log worked out from it.
**Why** — With the log and the draft alone, "reopen" and undo would stop working whenever the app was killed, and a half-made correction would be lost. The game before every tap is many copies of the same thing. The log has to stay the truth, since entries are corrected in place and sent to the server. A full game's taps are about 17 kB. What this leaves out, and undo brings back only while the app runs: a correction closed by "cancel", and the taps left out when a play was sealed again, which the scorer was told to tap again.

Source: [tasks/09-phone-the-store.md](../tasks/09-phone-the-store.md)

## D126 · 2026-12-24 · expo-sqlite, called so that it is done when it returns

**Decision** — The phone's SQLite is `expo-sqlite`, by its synchronous calls, with each commit written through to the disk (`synchronous = FULL`).
**Rejected** — Its asynchronous calls. SQLite's own default for a write-ahead log, which can lose the last commits when the power goes.
**Why** — A tap that waits to be saved is one that a crash can lose, and saves in the air can overtake one another. At the end of a full game a save took less than 0.3 ms on the Mac.

Source: [tasks/09-phone-the-store.md](../tasks/09-phone-the-store.md)

## D127 · 2026-12-24 · A screen for the games and a new one's details

**Decision** — A plain screen with the date, the two teams and the games kept. At launch the game touched last is opened without it, unless that one is over or cannot be read. "games" on the board and the phone's "back" lead to it. "games" stands at the end of the status strip, which §6.1 had as never interactive; the inning, the outs and the count still are not.
**Rejected** — Starting a game with no details and asking later. A date filled in from the clock. Looking at launch for an older game that is not over.
**Why** — A game cannot be a row without its date and its teams, and games are scored a day or two late, so a date from the clock would often be wrong and look right. Whoever went to a later game did so on purpose, and the older one is in the list. How the screen looks is looked at with the rest in task `10a`.

Source: [tasks/09-phone-the-store.md](../tasks/09-phone-the-store.md)

## D128 · 2026-12-25 · A stats page shows its numbers plainly, and its look is settled in a design run

**Decision** — Tasks `21`, `25`, `26`, `27` and `28` build pages that show what they are to show, readable and no more. None waits for a layout or has one picked before it is built. The look is settled in a design run of its own (task `29`), once the pages hold real numbers, with what the developer brings from a design tool.
**Rejected** — Waiting for the layouts of earlier talks, as task `21` did. A layout picked from proposals in each page's own task.
**Why** — The developer decided it: the stats are fetched and kept first, and how they are presented is worked on afterwards. The earlier talks held no layout the developer wants found.

Source: [tasks/games-scored-and-notes-are-in-the-plan.md](../tasks/games-scored-and-notes-are-in-the-plan.md)

## D129 · 2026-12-25 · The games scored get a desktop page, and a play can carry a note

**Decision** — Two steps after the phone and the server meet: the games scored, listed and opened on the desktop (task `27`), and notes on a play (task `28`). Task `27` needs task `24` and may be built before `25` and `26`; task `28` needs `27`.
**Rejected** — Leaving the games to the diary, which sums them and shows none. Notes written on the phone during the game as the only way.
**Why** — The developer asked for both. Looking at their own games is a third of what the desktop is for, and the plays they mean to talk about are lost in the margin of a card today.

Source: [tasks/games-scored-and-notes-are-in-the-plan.md](../tasks/games-scored-and-notes-are-in-the-plan.md)

## D130 · 2026-12-25 · A note is not an entry of the log

**Decision** — A note is kept beside the log, tied to the play it is on. It is no kind of entry and no field of one, and no fold reads it: a game folds the same with its notes and without them.
**Rejected** — A note as a field of the play's entry. A note as an entry kind of its own.
**Why** — The agent's, from the law of the spec (§1): the log holds what happened on the field, and a note is what the scorer thinks of it. The developer has not ruled on it. Which table holds a note, how it finds its play after a correction, and how a play is marked on the phone stay task `28`'s.

Source: [tasks/games-scored-and-notes-are-in-the-plan.md](../tasks/games-scored-and-notes-are-in-the-plan.md)

## D131 · 2026-12-25 · A past date on the team table is answered as pre-game stats are

**Decision** — With a past date picked, the team table asks, for each player of the team, what §9 asks for one player before a game: MLB's line over a date range for the counting and rate stats, and the daily capture's row for wRC+, wOBA and WAR. Today's date is the live pull, as before.
**Rejected** — The live pull alone, as MlbApi has it, which shows today's numbers whatever date is meant. A second way of asking by date, kept for the table only.
**Why** — The developer asked for it on 2026-12-25: they talk about a team as of a date, and one lookup answers both the card and the table. The cost: wRC+, wOBA and WAR exist only for days the capture ran, so the table has them from the day task `22` is running, which the developer aims to have by opening day.

Source: [tasks/21-stats-page-the-team-table.md](../tasks/21-stats-page-the-team-table.md)

## D132 · 2026-12-25 · The server is a chamber of Atrium from its first step

**Decision** — `server/` is a package named `nine-bars` that Atrium imports and runs. Atrium has the web server, the login, the settings, the data folder, and the start and stop. One file speaks to Atrium; the rest is plain Node, and its tests run without Atrium. The server has no way to run by itself. The developer decided this.
**Rejected** — A standalone Node program mounted in Atrium later, as decided at the kickoff. A server that runs both ways, which is a second way of starting, logging in and finding its data to keep working.
**Why** — The kickoff's reason is gone: Atrium runs on Node now, its API for chambers is built, and one app of the developer's already runs as one. Written this way at the start, nothing is moved later. Atrium is still in its first phase, so what may change in it is kept to one file. What it does not have yet is not needed here: a login for the phone and a way for the phone to reach it (task `24`), and a machine that is always on (task `22`).
Supersedes: D8

Source: [tasks/20-server-the-skeleton.md](../tasks/20-server-the-skeleton.md)

## D133 · 2026-12-26 · The batter on deck can be dragged straight into play

**Decision** — The batter who comes up next is a chip in a circle at the lower left of the board from the start of the at-bat, and goes to the plate at the seal. The engine says who he is (`onDeck` in `readDraft`). Tapping him, or dragging him to the plate, seals as "next batter" does. Dragging him to a base or to `OUT` seals the play and makes the move his, taken back by one undo; home is always the plate, so a home run on the first pitch is not made this way.
**Rejected** — Leaving the plate empty with no one in sight until the seal. Bringing him to the plate as soon as the play looks over. Only "next batter" before a move, as it was. Selecting him with a tap and then tapping the base: a tap on him already brings him up, and the base after it is his. A word beside the circle.
**Why** — The developer asked for the drag on 2026-12-26. A pitch already seals and goes to the next batter in one tap, and a first pitch put in play was the one case that took a tap more. The rest is as D114 had it: whether the play is over only the scorer knows, so he does not come up by himself.
Supersedes: D114

Source: [tasks/09a-phone-what-just-happened.md](../tasks/09a-phone-what-just-happened.md)

## D134 · 2026-12-26 · A run the machine brought in stays by the plate, and is said to be in

**Decision** — The chip still waits outlined beside the plate until the seal, with "in" beside it while the run counts.
**Rejected** — Taking the chip off the board at once, as for a runner the scorer sends home. Asking the scorer to confirm the run.
**Why** — A runner forced home can be thrown out at the plate, and the scorer has to have a chip to put out. The developer could not tell that nothing was left to do, so that is what is shown. The agent proposed it, and the developer chose it.

Source: [tasks/09a-phone-what-just-happened.md](../tasks/09a-phone-what-just-happened.md)

## D135 · 2026-12-26 · The score stands in the board's corner, not in the strip

**Decision** — The two teams and their runs are at the top left of the board, the visitors first, with the runs of the play still open.
**Rejected** — The score in the strip at the top, as two numbers. The score of the sealed plays only.
**Why** — "3-2" beside the count reads as a count. The strip's outs already are those of the open play, and a score that lagged behind them would leave the scorer wondering again whether the run is in. The agent's choice; the design run may move it.

Source: [tasks/09a-phone-what-just-happened.md](../tasks/09a-phone-what-just-happened.md)
