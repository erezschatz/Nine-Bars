# Engine: plays and the fold

## Context

Opened at the kickoff, 2026-12-19, by the developer. The heart of the project: the entry types and the fold of `docs/SPEC.md` §2 and §4, for a game with a fixed lineup. Substitutions and pitching changes are task `03`; validation at the seal and reconciliation are task `04`.

**Promise** — A game written down as a list of physical facts — the lineup, pitches, chips moved, outs — gives back the inning, the outs, the count, the bases, the score, who is at bat and what each plate appearance was, with nothing of that stored.

**Acceptance**

- [x] The entry types of §2.1–§2.4 exist in `engine/src/` as written in the spec, or the spec is changed in the same commit
- [x] A log that does not start with a lineup entry yields an issue and does not throw; a test shows it
- [x] Walk, strikeout, K against ꓘ, and the dropped-third-strike and hit-by-pitch overrides of §2.7 are each derived by a test from pitches and advances alone
- [x] `forceChain` is tested for all 8 base states against all 4 landing bases, and the runner held on third on a double is asserted as no advance
- [x] A third out on the bases leaves the batting slot where it is, and the same batter leads off the next half with a fresh count; a test shows it
- [x] A walk-off stops further advances and the prompt reads `end-game`; a nine-inning game with the home side ahead ends without a bottom of the ninth; tests show both
- [x] A lineup with a DH and a lineup whose pitcher bats both fold, and the pitcher is right in both; a test shows it
- [x] A baserunning entry on the pitch and one between pitches come back out of the log distinct; a test shows it
- [x] The developer runs `npm test` on their machine and sees every engine test pass

The developer ran `npm test` on the Mac on 2026-12-19 and saw 76 tests pass. The box was reopened after the second review round changed the engine and brought the tests to 79; it waits for a run of the code as it now stands. The developer ran `npm test` on the Mac again on 2026-12-19, on the code as committed, and reported 97 passing.

## Decisions

### 2026-12-19 · The fold applies what the count gives the batter; forced runners are stored

**Decision** — A plate appearance with no advance from base `0` gets its batter's result from the count: three strikes put him out, four balls put him on first. The log holds no advance for a plain strikeout or walk. Runners forced by a walk are stored, as `origin: 'auto'` advances the draft added with `forceChain`, like the forces on a batted ball.
**Rejected** — The fold also working out the runners forced by a walk. The draft storing the batter's walk or strikeout as an advance too.
**Why** — §2.7 reads an explicit batter advance as overriding the count (the dropped third strike, the hit batter), which only works if a plain strikeout or walk stores none. Storing the forces of a walk keeps one rule for every force: it is an auto advance in the log, rolled back in the draft (§4.6), and a run forced home is in the log for a later RBI fold.

### 2026-12-19 · An entry's advances are applied lead runner first

**Decision** — Each runner's advances keep the order they are written in; between runners, the one furthest round is applied first.
**Rejected** — Applying the advances in the order the entry lists them. Applying them in the order `forceChain` returns them, closest to the batter first.
**Why** — The draft writes the batter's advance before the runners'. A run has to be in before a trailing runner lands, so that a walk-off ends the play at the right runner and a forced runner does not land on a base whose runner has not left yet.

### 2026-12-19 · Runs on the third out

**Decision** — In the entry that makes the third out, no run counts if any out in it is from base `0` (the batter before first, the strikeout included) or has cause `forced`. A batter tagged out after reaching first is written as `0 → 1` then `1 → OUT` and does not stop a run. An out on a force play has cause `forced`, whoever tapped it (§2.2).
**Rejected** — Counting every run the scorer moves home, which would leave rule 5.08(a) to the scorer. Storing an order between runners in the entry.
**Why** — It gets the common cases right (the inning-ending double play, the ground out with a runner crossing, the tag play after a single) from what the entry already holds. The cases it gets wrong are two time plays, both fenced in §4.8: a runner doubled off after a fly ball, and a force out followed by the batter tagged out past first, each with a run crossing before the third out.

### 2026-12-19 · A dropped third strike is still a strikeout

**Decision** — `isStrikeout` and `deriveResult` call three strikes a strikeout whatever the batter's advance says. The advance overrides the out, not the strikeout. `isStrikeout` takes the pitches alone.
**Rejected** — Reading "an explicit batter advance overrides a count-derived strikeout" as making a dropped third strike something other than a strikeout; `isStrikeout(pitches, advances)` as §4.2 had it.
**Why** — Official scoring charges the batter and credits the pitcher with a strikeout on a dropped third strike, wherever the batter ends up.

### 2026-12-19 · Who is pitching is null before the lineup entry

**Decision** — `GameState.pitcher` is `PlayerId | null` for each side; `emptyGame()` holds null.
**Rejected** — An empty string as the id until the lineup entry comes.
**Why** — `emptyGame()` takes no arguments (§4), so the state has no pitcher until the log names one; an empty string is an id that silently matches nobody.

### 2026-12-19 · Every play before a lineup is an issue of its own

**Decision** — `applyEvent` gives an issue for each plate appearance or baserunning entry folded while no lineup is set, and still applies it.
**Rejected** — One issue for the log's first entry, checked in `foldLog`.
**Why** — `foldLog` also folds from a state that is not the start of a game (the draft over the sealed state, §3), where its first entry is rightly not a lineup. Each play without a lineup cannot derive its batter, so each is a problem in its own place in the reconciliation queue.

### 2026-12-19 · The fielding credit is a string until the pad is built

**Decision** — `FieldingCredit` is a `string`, the position sequence as written on paper ("6-4-3").
**Rejected** — A structured type (positions with tag, force and error marks) now.
**Why** — The fielding-credit pad is not phase 1 (D3), nothing reads the credit yet, and its shape is better settled by the pad that fills it.

### 2026-12-19 · `batterUp(state)` in place of `batterFor(slot, lineups)`

**Decision** — Who is at bat is `batterUp(state)`: the batting side from the half, its slot, its lineup as it stands.
**Rejected** — `batterFor(slot, lineups)`, as §4.2 named it.
**Why** — All three things it needs are in the state, and a caller that passed a slot and lineups could pass the wrong side's; one argument cannot.

### 2026-12-19 · Sacrifices are not derived in phase 1

**Decision** — `deriveResult` has no sacrifice; a sacrifice comes out as `'out'`. §2.7 says sac is derived once the fielding credit can tell a bunt or a fly.
**Rejected** — Deriving a sacrifice from an out with a runner advancing on the same play.
**Why** — That rule calls every ground out that moves a runner a sacrifice. A bunt or a fly is in the fielding credit, which is not phase 1.

### 2026-12-19 · A hit is named by the first base the batted advance reached

**Decision** — `hitType` is the `to` of the batter's first advance, when its cause is `batted`. A base taken after it on the same play, written as a further advance, is not part of the hit. A dropped third strike is never a hit.
**Rejected** — The last base the batter reached in the entry.
**Why** — A single with the batter taking second on the throw is a single, as on paper; the throw is a separate advance with its own cause.

### 2026-12-19 · The state after a third out is already in the next half

**Decision** — After the entry that makes the third out, the state is in the next half with no outs, and `prompt` reads `end-inning`. A game that is over rests on the last half played, with `prompt` `end-game`.
**Rejected** — Resting on the half that ended, with three outs, until the next entry.
**Why** — §4.1 has three outs as never a resting state, and the next entry needs the next half's batter and side whatever comes before it.

### 2026-12-19 · On a walk-off home run every runner scores

**Decision** — The walk-off stops the play's later advances, except on a home run by the batter, where every run counts. §3.3 and §4.8 both say so.
**Rejected** — Stopping at the winning run on a home run too.
**Why** — Rule 9.06(g): on a game-ending home run out of the park, the batter and every runner score. An inside-the-park home run cannot be told from one out of the park in the log; both are counted in full.

### 2026-12-19 · A second lineup entry is ignored with an issue

**Decision** — A lineup entry after one has been folded gives an issue and changes nothing.
**Rejected** — The later lineup entry replacing the first.
**Why** — A lineup is corrected by amending the first entry in place (§2.5, D12), and a change of player during the game is a substitution (task `03`). A second lineup is a mistake, and the reconciliation queue should show it.

### 2026-12-19 · The derivations are given the batter

**Decision** — `batterAdvances`, `isHitByPitch`, `isWalk`, `hitType` and `deriveResult` take the batter's id, as `batterUp` derives it, and read only his advances. The fold calls `batterAdvances` too, so the fold and the derivations read the same advances.
**Rejected** — The derivations taking the first advance from base `0` as the batter's, beside a different rule in the fold (the first version of this change); `deriveResult(pa)` with one argument, as §4.2 had it.
**Why** — The second round of both readers: with a stray runner from base `0` listed first, the fold put the batter on first while `deriveResult` called the play a double, or a hit batter where the fold walked him. One function is one answer.

### 2026-12-19 · The pitch outcomes are one list

**Decision** — `PITCH_OUTCOMES` in `count.ts` is the list, and `PitchOutcome` is read from it. The shape check uses the list; `countOf` and `strikeoutKind` name every outcome in a `switch`, so a new one is a type error in both.
**Rejected** — A hand-kept copy of the four outcomes in the fold.
**Why** — The design reader's finding: a fifth outcome added to the type would have type-checked and then been refused in every stored pitch, its out lost.

### 2026-12-19 · A stored entry's shape is checked before it is folded

**Decision** — `engine/src/shape.ts` checks what the fold reads of a stored entry: a lineup's teams, pitchers and batting orders; a play's advances (runner, `from` and `to` among the bases or `OUT`); a plate appearance's pitches. An entry without that shape gives an issue and is not applied.
**Rejected** — Checking only the arrays inside the fold (the first answer to the design reader). A schema library, which would be a dependency.
**Why** — Both readers' second round: a lineup without a team, or an advance that is `null`, still threw, and an advance to base 5 put a runner on a base that does not exist, with no issue. The check is its own file so the fold stays under the size budget and reads as baseball.

### 2026-12-19 · A lineup has been folded once a pitcher is named

**Decision** — A lineup entry counts as a second one when the state already names a pitcher for either side, whatever its batting orders hold.
**Rejected** — Counting a lineup as folded only when a batting order holds a batter.
**Why** — The cold reader's second round: after a first lineup with both batting orders empty, a second replaced it with no issue. Every lineup entry names both pitchers (the shape check sees to it), so a named pitcher is the mark one was folded, with no new field in the state.

### 2026-12-19 · A steal of home on strike three for the third out is fenced

**Decision** — A run stolen home on the pitch that is strike three for the third out still counts in phase 1. §4.8 fences it.
**Rejected** — Holding back the runs of a baserunning entry on the pitch until the plate appearance it belongs to ends.
**Why** — The design reader's second round found it. The run does not count by rule 5.08(a), but the fold applies a baserunning entry before the plate appearance that follows it, and the walk-off or the run is in by then. Holding runs back across entries is a change to how the fold reads the log, for a play that is rare; it can be added when a game needs it.

### 2026-12-19 · An entry with no place in the log is reported with seq 0

**Decision** — `foldLog` sets aside an entry that is not an object or has no numeric `seq`, reports it, and folds the rest in `seq` order. Its issue has `seq` 0, and an `eventId` of `''` when it has no string id. `applyEvent` given such an entry reports it the same way and returns the state unchanged.
**Rejected** — Its position in the array as the issue's `seq`; dropping such an entry with no issue.
**Why** — The cold reader's third round: a `null` entry threw in the sort. An `Issue`'s `seq` is a place in the log; an entry without one has none, and 0 is a place no entry has (the log's first `seq` is 1). A position in the array would be a second numbering the reconciliation queue does not use.

### 2026-12-19 · The shape check covers every field the fold reads, and every kind

**Decision** — The shape check also checks an advance's `cause`, `origin` and `flags`, a substitution's and a pitching change's side and player, and an entry's own id and `seq`. Its lists are the ones the types are read from: `ADVANCE_CAUSES`, `ADVANCE_FLAGS`, `ORIGINS` and `SIDES` in `entries.ts`, as `PITCH_OUTCOMES` in `count.ts`. `shapeProblem` names every kind of `GameEvent` in a `switch`, so a new kind is a type error there until its shape is checked.
**Rejected** — Leaving `cause` and `flags` unchecked because the types name them. Checking substitutions and pitching changes only when task `03` folds them.
**Why** — The design reader's third round: a stored force out with a misspelt cause let a run count on the third out with no issue, and `flags: 1` made `deriveResult` throw. A new kind compiled with no shape check, so task `03` could fold a substitution for side `'visitor'` and throw. The probe in the record below shows the type check failing on a new kind.

### 2026-12-19 · On a walk-off, the batter's out before first still counts

**Decision** — After the winning run, the play's other advances are not applied, except the batter's out from base `0` (and every advance on a home run).
**Rejected** — Stopping at the winning run with no exception but the home run, as the second version of this change did.
**Why** — Found by the design reader's third round, which did not report it as a finding: on a walk-off fly ball the batter's out, applied after the run by the lead-runner order, was dropped, and the final state had one out too few. The batter's out before first always comes before the run it lets score.

### 2026-12-19 · `forced` on an out is the scorer's force play, not `forceChain`'s

**Decision** — The fold reads cause `forced` on an out as a force out. An auto advance's `forced` means only that `forceChain` moved the runner; when the scorer changes that advance it becomes theirs, `origin: 'human'`, with their own cause, and a runner tagged out after an auto move is not `forced`. §2.2 says so; the draft that does it is task `08`'s.
**Rejected** — The fold working out a force out for itself from `forceChain`. Leaving the two meanings of `forced` as they were.
**Why** — The design reader's fourth round: a runner on first sent to third by `forceChain` on a double, then tagged out there for the third out after a run crossed, kept `forced`, and the fold cancelled a run that counts. The fold cannot tell the two from the entry: an out does not say at which base it was made, and the runner on first was forced only to second. Whether an out was a force is a fact of the play, like a hit against an error, and the scorer enters it.

### 2026-12-19 · An entry delivered twice is folded once

**Decision** — `logInOrder` reports a second entry with an id already seen and leaves it out, and reports two entries sharing a `seq` while folding both, in the order given.
**Rejected** — Folding every entry the log holds, as before.
**Why** — The design reader's fourth round: sync and a reopened play sealed again can deliver an entry twice, and a strikeout twice made two outs with no issue. A shared `seq` gives the fold no order between two entries, so the reconciliation queue should show it.

### 2026-12-19 · `playsOf` gives what each plate appearance was

**Decision** — `engine/src/plays.ts` has `playsOf(log, start)`: each plate appearance the fold applies, with its `seq`, the batter it was applied for and its result. The batter is `batterOf(state, pa)`, which the fold uses too.
**Rejected** — Leaving each caller (the phone, a batting fold, a derived-context check) to step `applyEvent` and call `batterUp` itself.
**Why** — The design reader's fourth round: the promise is that the log gives back what each plate appearance was, and only the final state came out. A caller's own loop could not get the batter the fold used where none can be derived, so its results would disagree with the fold's.

### 2026-12-19 · The walk-off home run is `hitType`'s

**Decision** — The fold takes a play as a home run, for the walk-off, when `hitType` of the plate appearance for its batter is 4.
**Rejected** — The fold's own test for a batted advance from base `0` to home.
**Why** — The design reader's fourth round: the two differed, and on a dropped third strike that came round to score the fold scored every runner where `deriveResult` called it a strikeout. One function makes the next change in one place.

### 2026-12-19 · The ground ball with a trailing runner tagged out is fenced, not fixed

**Decision** — §4.8 fences a third play where the fold drops a run that may count: the batter out at first, a run across, and a trailing runner tagged out going to third for the third out. A test pins the fold's answer, the run not counted and, in a tie in the bottom of the ninth, the walk-off missed.
**Rejected** — Counting the run, the design reader's other way to close it: the entry holds no order between runners, and the same advances make a 6-4-3 double play, where the batter's out is the third and the run does not count. Giving the entry an order between runners now: the spec names it as the later, additive fix, and it is not this task's.
**Why** — The design reader's read after the last read's fixes found the play unfenced; the developer chose to fence it.

### 2026-12-19 · Whether an entry's runs count reads only the outs that happen

**Decision** — Before any advance is applied, the fold works out which of the entry's advances can happen (each starts where its runner is at that point in the entry, and a runner out or home moves no more), reports the rest, and decides whether runs count from the outs among those alone.
**Rejected** — Counting every `OUT` written in the entry, as before: the design reader dropped it in the final round as reachable only on an entry that already has an issue, and found it again in the last read with the run lost and the runner on no base.
**Why** — The design reader's last read: two out, a runner on third and no one on second, an out recorded at second refused. The refused out made three, cancelled the run, and the outs stayed at two: the half went on with the run gone and its runner nowhere, and only the refused out was reported.

### 2026-12-19 · What one plate appearance was is asked with the state before it

**Decision** — `plays.ts` exports `playOf(before, pa)`: the batter the fold applies the entry for (`batterOf`) and its `deriveResult`. `playsOf` is built on it, and code outside the engine (the phone's draft) asks it, never `deriveResult` with a batter of its own.
**Rejected** — Leaving `deriveResult(pa, batter)` as the only way to ask for one plate appearance. Making the derivations take the state, which would tie the pure helpers of `derive.ts` to the fold.
**Why** — The design reader's last read: with a short lineup, or with the state after the entry, a caller's batter differs from the fold's, and the result comes back `null` or the next batter's with no issue.

### 2026-12-19 · A `seq` is a whole number from 1

**Decision** — The shape check and the fold's ordering share one test, `isPlace`: a `seq` is a whole number of 1 or more. An entry whose `seq` is 0, negative or a fraction has no place in the log: it is reported with `seq` 0 and not folded.
**Rejected** — Any finite number, as before. A separate issue for a `seq` of the wrong kind beside the one for no `seq`.
**Why** — The design reader's last read: an entry at `seq` 0 was folded ahead of the lineup with its issues reading as no place in the log, and one at `-3` was folded first with no issue. The log's first entry is 1, and 0 is what an issue reports for an entry with no place.

### 2026-12-19 · A batting order of other than nine is applied, with an issue on the lineup entry

**Decision** — The fold applies a lineup entry whose side has other than nine batters and gives the issue `the <side> lineup has <n> batters, not nine` on that entry. A play comes before the lineup only when no lineup entry has been folded (a pitcher is named), not when a side's batting order is empty; an empty side's plays say no batter can be derived for its slot.
**Rejected** — Refusing such a lineup: every later play would then be "before the lineup" and the game could not be scored on while it is corrected. Leaving the count to task `04`'s validation at the seal: a stored lineup of ten folded with no word, and its tenth batter never came up.
**Why** — The design reader's final round: a lineup of ten folded silently, and one with empty batting orders made every later play say no lineup entry came before it, which was false. §2.1 says exactly nine; the rest of §5.1 (positions, one player in two slots) stays task `04`'s. This replaces the first sentence of *A play whose batter cannot be derived is an issue, and the count's out stands* (a lineup counted as set only when both sides had batters); the rest of that decision stands: a plate appearance whose slot has no one in the lineup gives an issue, a strikeout there still makes its out, and a walk places nobody.
Supersedes: D33

### 2026-12-19 · One id twice with different content is the store's to prevent, not the fold's to choose

**Decision** — When one string id comes twice, the fold folds the first in the log as it was read and reports the second as in the log twice, whether or not the copies differ. It does not compare them.
**Rejected** — Comparing the copies and saying which was kept, or refusing both: the design reader's finding, which the developer chose to leave.
**Why** — The design reader's final round found that with two different copies the array order picks the result. The store cannot hold them: §7 makes `events.id` the key of `events`, and a reopened play sealed again changes its row in place (§3.3). The case reaches the fold only from a store that has already broken its own key, and that is task `09`'s schema, whose first box is §7 created as written.

### 2026-12-19 · Only a string id makes an entry a repeat

**Decision** — `logInOrder` takes an entry for one delivered twice only when its id is a string seen before. An entry with no string id goes on to the shape check, which reports it.
**Rejected** — Comparing whatever the id is, as the fourth round's version did.
**Why** — Both readers' fifth round: two stored entries with no id were reported as one entry in the log twice, named `"undefined"`, and the second never got its own shape issue.

### 2026-12-19 · `foldLog` returns its issues in log order

**Decision** — `foldLog` sorts its issues by `seq`, keeping the order they were raised in at one `seq`; those with no place in the log (`seq` 0) come first.
**Rejected** — The issues of putting the log in order first, then the fold's, as the fourth round's version did. Leaving the sort to each caller.
**Why** — The design reader's fifth round: §5.2 has every issue collected in log order and the reconciliation queue opened at the first, and a repeated entry at seq 3 came before a play with no result at seq 2.

### 2026-12-19 · `applyEvent` says whether it applied the entry

**Decision** — `applyEvent` returns an `EntryResult`: the `FoldResult` and `applied`, false for an entry refused. Every refusal goes through one place in `applyEvent`. `playsOf` lists a plate appearance only when `applied` is true. `foldLog` still returns a `FoldResult`.
**Rejected** — `playsOf` keeping its own copy of when the fold refuses an entry, as the fourth round's version did. Telling a refusal by whether the state object changed.
**Why** — The design reader's fifth round: the next refusal, in task `03` or `04`, would have gone into `applyEvent` and left `playsOf` listing a plate appearance the fold never applied, with nothing failing. One answer, read by both, makes the next refusal one change.

### 2026-12-19 · In a plate appearance only the batter leaves base 0

**Decision** — In a plate appearance, an advance from base `0` by anyone but the derived batter is an issue and is not applied; the count then decides for the batter. A runner placed by hand (§2.6) is a baserunning entry of its own. Where no batter can be derived, the first runner from base `0` is taken for him.
**Rejected** — Taking any advance from base `0` as the batter's, as the first version of this change did.
**Why** — The design reader's finding: a placed runner in a plate appearance then silently cancelled the strikeout or the walk, and named the hit. Holding the batter to the derived one makes the entry say one thing.

### 2026-12-19 · A play whose batter cannot be derived is an issue, and the count's out stands

**Decision** — A lineup counts as set only when both sides have batters. A plate appearance whose slot has no one in the lineup gives an issue; a strikeout there still makes its out, and a walk places nobody.
**Rejected** — Folding such a play with no issue. Leaving the out uncounted.
**Why** — The design reader's finding. The out is in the pitches whoever was at bat, so the half still ends where it did; the missing batter is a lineup problem, and the issue puts it in the reconciliation queue.

## Review · 2026-12-19

Two readers, on the staged diff of this scene: the cold reader with `docs/reviewer.md`, the diff and this file; the design reader with the diff and this task's Context.

### The fold throws on an entry of unknown kind or missing fields

By the design reader.

**Found** — `engine/src/fold.ts`, `applyEvent`: the `default` branch returned the entry itself as its result, so a stored entry of no known kind made `foldLog` throw; a play without `advances` or `pitches` threw too. `countOf` returned an unknown pitch outcome as the count (there before this change).

**Done when**

- [x] a log holding an entry of unknown `kind` → one issue naming that entry, and the fold goes on to the last entry
- [x] a `PA` or `BR` entry without `advances`, or a `PA` without `pitches` → an issue for that entry, no throw, and later entries still folded
- [x] a pitch with an outcome outside `PitchOutcome` → an issue naming the outcome, and `state.count` a real `{balls, strikes}`
- [x] every entry of the five known kinds with every field present → folded exactly as before, with no new issue

**Not asked** — a schema validator or a new dependency, or the legality checks of §5.1 (task 04).

### Any advance from base 0 counted as the batter's

By the design reader.

**Found** — `engine/src/fold.ts` and `engine/src/derive.ts`: any advance from base `0` in a plate appearance overrode the count, whoever it named, so a placed runner cancelled a strikeout or a walk with no issue.

**Done when**

- [x] a plate appearance with `ccc` and a placed-runner advance `0 → 2` → one out and an issue naming both players
- [x] the same with `bbbb` → the batter on first, the stray advance not applied, and an issue
- [x] a plate appearance whose only from-0 advance names someone other than the batter → an issue naming both players
- [x] a placed runner in a `BR` entry, and every plate appearance whose from-0 advance names the batter → folded as before, with no issue

**Not asked** — deciding the open `runner` question of §2.2 (task 03), or adding `'placed'` to `AdvanceCause` now.

### A play whose batter cannot be derived was folded with no issue

By the design reader.

**Found** — `engine/src/fold.ts`: with a short lineup, or one side's batting empty, a strikeout made an out for the id `''`, a walk placed nobody, and no issue was given.

**Done when**

- [x] a lineup of eight away slots, then slot 9's strikeout → an issue on that plate appearance that no batter can be derived, with the out still counted (the decision above)
- [x] a lineup entry with one side's `batting` empty → the issue for a play with no lineup, on that side's first play (changed in the final round, by the decision *A batting order of other than nine is applied, with an issue on the lineup entry*: the issue is now on the lineup entry, and that side's first play says no batter can be derived for its slot)
- [x] a full nine-slot lineup on both sides → no new issue

**Not asked** — the full lineup validation of §5.1 (task 04), or refusing the lineup entry.

### `deriveResult` and `hitType` disagreed on a dropped third strike

By the design reader.

**Found** — `engine/src/derive.ts`: for three strikes and a `batted` advance `0 → 1`, `deriveResult` gave `'strikeout'` and `hitType` gave `1`.

**Done when**

- [x] three strikes and a `batted` advance `0 → 1` → `hitType` null and `deriveResult` `'strikeout'`
- [x] three strikes and a `defensive-miscue` advance `0 → 1` → `'strikeout'` and null, as before
- [x] no third strike and a `batted` advance `0 → 2` → `'double'` and `2`, as before

**Not asked** — deriving sacrifices, or a new result kind for a dropped third strike.

### The record said every acceptance box is tested in `fold.test.ts`

By the cold reader.

**Found** — `## What was done` said `fold.test.ts` has tests "for each acceptance box"; the `forceChain` box is tested in `force.test.ts`, and the types box and the developer's run have no test.

**Done when**

- [x] the record's sentence about `fold.test.ts` → names only the boxes its tests cover
- [x] the record's sentences about `force.test.ts` and `derive.test.ts` → unchanged but for the test added this round

**Not asked** — no new tests and no change to any code.

### A second case of the run-on-the-third-out rule was not fenced

By the cold reader.

**Found** — `thirdOutStopsRuns`, the decision *Runs on the third out* and §4.8 named one case the rule gets wrong; a force out followed by the batter tagged out past first for the third out, with a run crossing before the tag, is a second.

**Done when**

- [x] that case → named in the §4.8 fence and in the decision as one the fold gets wrong
- [x] the fly-ball time play → still fenced in §4.8
- [x] the inning-ending double play with a runner crossing → no run (the existing test)
- [x] the batter tagged out past first after a run crossed → the run counts (the existing test)

**Not asked** — no order between runners in the entry, and no schema change to `Advance`.

### Choices that rewrite the spec had no decision

By the cold reader.

**Found** — `batterUp` in place of `batterFor`, sacrifices not derived, `hitType` as the first base reached, the state after a third out, every runner scoring on a walk-off home run, and a second lineup entry ignored had no `## Decisions` entry; §2.7 still listed sac as derived, and §3.3 did not name the home run.

**Done when**

- [x] each of the six → a `## Decisions` entry naming what it rejected
- [x] §2.7's list of derived results → agrees with §4.2 on sacrifices
- [x] §3.3 and §4.8 → agree on the walk-off home run
- [x] the decisions written before this round → unchanged but for the third-out entry above

**Not asked** — no change to the fold's behaviour for any of these, and no other spec rewrites.

The cold reader found acceptance boxes 1 to 8 to hold, checked against the code path, and ran `npm test` (72 passing) and the record compiler's check (exit 0). The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again; neither reader read the fixes a second time.

## Review · 2026-12-19 · second round

Both readers again, on the staged diff with the first round's fixes: the cold reader with `docs/reviewer.md`, the diff and this file; the design reader with the diff and this task's Context. The cold reader found acceptance boxes 1 to 9 to hold, and the first round's items to hold but for what the items below say; it ran `npm test` (76 passing) and the record compiler's check (exit 0).

### The fold still threw or misplaced a runner on a stored entry of the wrong shape

By both readers.

**Found** — `engine/src/fold.ts`: a lineup entry without a team, or with `batting` not an array, threw; an advance that is `null` threw; an advance to base 5, or with no `to`, put the runner on a base outside 1–3 with no issue.

**Done when**

- [x] a stored `LINEUP` without `away` or `home`, or with `batting` not an array → an issue for that entry, no throw, later entries still folded
- [x] a `PA` or `BR` whose `advances` holds `null` or an advance with no `runner`, `from` or `to` → an issue for that entry, no throw
- [x] an advance whose `to` is not `0`–`4` or `'OUT'`, or whose `from` is not `0`–`4` → an issue, the advance not applied, and `state.bases` with exactly the keys `1`, `2`, `3`
- [x] a play without `advances`, a plate appearance without `pitches`, a pitch of unknown outcome, an entry of unknown kind → an issue, as before
- [x] every well-formed entry of the five kinds → folded as before, with no new issue

**Not asked** — a schema library or new dependency, or the legality checks of §5.1 (task 04).

### The fold and the derivations had two rules for which advances are the batter's

By both readers.

**Found** — `engine/src/derive.ts`, `batterAdvances`: it took the first advance from base `0`, whoever it named, while the fold took the batter from `batterUp`. With a stray runner from base `0` listed first, `deriveResult` named a double where the fold applied a single, and a hit batter where the fold walked him.

**Done when**

- [x] a plate appearance holding the batter's advance from base `0` and a stray one by another runner, the stray first → `deriveResult` and `hitType` name the batter's result, the one the fold applies
- [x] a plate appearance whose only advance from base `0` is a stray's → `deriveResult` gives the count's result or null, not a hit
- [x] a stray hit-batter advance with four balls → `'walk'` from `deriveResult`, as the fold applies it
- [x] the fold and the derivations → read the batter's advances through one function, `batterAdvances`
- [x] every plate appearance whose only advance from base `0` is the batter's → results as before
- [x] the comment on `batterAdvances` → says what the function does

**Not asked** — adding `'placed'` to `AdvanceCause`, or deciding the open `runner` question of §2.2 (task 03).

### The pitch outcomes were copied by hand into the fold

By the design reader.

**Found** — `engine/src/fold.ts` held its own list of the four outcomes, which a new member of `PitchOutcome` would not have changed, and `strikeoutKind` named only `'called'`.

**Done when**

- [x] a new member added to `PitchOutcome` → the list it is read from changes with it, and `countOf` and `strikeoutKind` fail to type-check until it has a case
- [x] a stored pitch whose outcome is not in the list → an issue, not applied
- [x] the four current outcomes → counted as before

**Not asked** — a runtime enum, or restructuring `Pitch`.

### A second lineup was accepted after a first with empty batting orders

By the cold reader.

**Found** — `engine/src/fold.ts`, `applyLineup`: after a first lineup with both batting orders empty, a second replaced it and both pitchers, with no issue.

**Done when**

- [x] a `LINEUP` entry after any `LINEUP` entry has been folded, one with empty batting orders included → an issue, and the lineups and pitchers as the first left them
- [x] the first `LINEUP` entry of a log → folded with no issue, as before

**Not asked** — refusing or validating the first lineup (§5.1, task 04).

### A run stolen home on strike three for the third out counted

By the design reader.

**Found** — `engine/src/fold.ts`: a baserunning entry on the pitch that scores a run, followed by the plate appearance whose last pitch is strike three for the third out, counts the run, and in the bottom of the ninth or later ends the game.

**Done when**

- [x] that play → fenced in §4.8 and recorded by the decision above as one the fold gets wrong
- [x] a steal of home that is not on a third-out strikeout → the run counts, as before

**Not asked** — an order between runners within one entry, or a schema change to `Advance`.

### The record had a stale line and three wrong details

By the cold reader.

**Found** — `## What was done` still had the developer's run as open after the box was ticked, called the test lines `ok` lines where the run prints `✔`, said `fold.test.ts` covers the derivations (K against ꓘ is in `derive.test.ts`), and pointed to the review items as below it.

**Done when**

- [x] the "Still open" line → says what is open now
- [x] the sentence introducing the test output → names what the run printed
- [x] the sentence about `fold.test.ts` → names only what its tests cover
- [x] the pointer to the review items → points the right way
- [x] the file names, the test counts and the list of issues the fold gives → match the code

**Not asked** — no new tests and no change to any code.

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again.

## Review · 2026-12-19 · third round

Both readers again, on the staged diff with the second round's fixes. The cold reader found acceptance boxes 1 to 8 to hold, and every item of the first two rounds to hold in the code path but for what the first item below says, checking each by probe; it ran `npm test` (79 passing) and the record compiler's check (exit 0).

### A null entry in the log made the fold throw

By the cold reader.

**Found** — `engine/src/fold.ts`: `foldLog` read the `seq` of a `null` entry in its sort, and `applyEvent` read its `id` to report it, so the shape check's "not an object" could never be given. An entry without a numeric `seq` sorted by `NaN`.

**Done when**

- [x] a log holding `null` or `undefined` among well-formed entries → an issue for it, no throw, and the other entries folded
- [x] `applyEvent(state, null)` → an issue `'the entry is not an object'`, the state unchanged, no throw
- [x] a log entry that is a number → an issue, no throw
- [x] an entry whose `seq` is not a number → an issue naming its id, and the other entries folded in `seq` order
- [x] every well-formed entry of the five kinds → folded as before, with no new issue

**Not asked** — a schema library or a new dependency, or the legality checks of §5.1 (task 04).

### The record pointed to findings below that were not there

By the cold reader.

**Found** — The second round closed with "what they found is below", and nothing followed.

**Done when**

- [x] the closing line of the second round → describes only reads that had happened, and this section follows it
- [x] the second round's opening and its items → unchanged

**Not asked** — no change to any code or test.

### §2.7 and §4.8 said the count decides only when nothing leaves base 0

By the cold reader.

**Found** — `docs/SPEC.md`: both said the count decides if the entry has no advance from base `0`; the fold lets it decide when the batter has none, a stray runner's not counting.

**Done when**

- [x] §2.7 and §4.8 step 1 → say the count decides when the entry has no advance by the batter from base `0`
- [x] `ccc` with a stray `0 → 2` → one out and an issue naming both players, as before
- [x] `bbbb` with a stray `0 → 2` → the batter on first, the stray not applied, an issue, as before

**Not asked** — no change to the fold's behaviour.

### The shape check did not check cause, flags or origin

By the design reader.

**Found** — `engine/src/shape.ts`: an advance's `cause`, which decides whether runs count on the third out and whether a walk-off is a home run, was not checked, nor its `flags` (`flags: 1` threw in `deriveResult`) or `origin`.

**Done when**

- [x] a stored advance whose `cause` is missing or not in `AdvanceCause` → an issue naming the runner and the value, and the entry not applied
- [x] a stored advance whose `flags` is present but not an array of `AdvanceFlag` → an issue, and no throw
- [x] a stored advance whose `origin` is not `'human'` or `'auto'` → an issue
- [x] the lists the shape check uses → the ones `AdvanceCause`, `AdvanceFlag` and `Origin` are read from
- [x] every well-formed entry in the tests → folded as before, with no new issue

**Not asked** — a schema library or any dependency; checking `credit`; the legality rules of §5.1.

### A new or newly folded kind compiled with no shape check

By the design reader.

**Found** — `engine/src/shape.ts`: `shapeProblem` passed any kind it did not name, `SUB` and `PITCHER` included, and nothing failed to type-check when a kind was added.

**Done when**

- [x] a member added to `GameEvent` → the type check fails in `shapeProblem` (and in `applyEvent`) until it names the kind
- [x] a stored `SUB` or `PITCHER` whose `side` is not `'away'` or `'home'`, or whose player or pitcher is not a string → an issue from the shape check, and no throw
- [x] a stored entry of no known kind → reported once, by the fold, as an unknown kind
- [x] `LINEUP`, `PA` and `BR` entries → checked as before, with `cause`, `origin` and `flags` added

**Not asked** — folding `SUB` or `PITCHER` in this task.

The boxes of this round were ticked by the agent from the changed code and text, from `npm test` run again, and from the type-check probe in the record below.

## Review · 2026-12-19 · fourth round

Both readers again, on the staged diff with the third round's fixes. The cold reader found all five questions to hold: the record describes the diff, every item of the three rounds holds in the code path (each checked by probe), acceptance boxes 1 to 8 hold, and box 9 is open as the file says. It ran `npm test` (83 passing) and the record compiler's check (exit 0); it did not repeat the type-check probe, which needs a file edit. The design reader found the four items below.

### `forced` meant two things, and the fold cancelled a run that counts

By the design reader.

**Found** — `engine/src/force.ts` gives `forced` to every runner it moves, the runner from first sent to third on a double included; `thirdOutStopsRuns` read any `forced` out as a force out. A runner tagged out at third after such a move, for the third out, cancelled a run that had crossed.

**Done when**

- [x] the double, the runner from first tagged out at third for the third out after a run crossed, written as the scorer's out (`origin: 'human'`, cause not `forced`) → the run counts
- [x] a runner forced out at second on a ground ball for the third out, with a runner crossing → no run, as before
- [x] the inning-ending double play test → no run, as before
- [x] the `forceChain` table → the same moves as before

**Not asked** — an order between runners in the entry, or a new entry kind.

### The same entry delivered twice was folded twice

By the design reader.

**Found** — `engine/src/fold.ts`, `foldLog`: neither ids nor shared `seq`s were looked at, so a strikeout delivered twice made two outs with no issue.

**Done when**

- [x] a log holding the same id twice → one issue naming that id, and the entry applied once
- [x] two entries with different ids and the same `seq` → an issue naming both
- [x] every log in the tests, where ids and `seq`s are distinct → folded as before, with no new issue

**Not asked** — a store-side constraint, or the rest of §5.1 (task 04).

### What each plate appearance was had no entry point

By the design reader.

**Found** — `foldLog` returned only the final state; a caller listing results had to step the fold itself and could not get the batter the fold used where none can be derived.

**Done when**

- [x] one exported call over a log → for each plate appearance, its `seq`, the batter the fold used and its result
- [x] an eight-slot lineup, slot 9's plate appearance moving `x` from base `0` to second → batter `x` and result `'double'`
- [x] the logs of the tests → the same results `deriveResult` gives

**Not asked** — storing any result, or a per-pitcher tally (task 03).

### The fold's home-run test was a second `hitType`

By the design reader.

**Found** — `engine/src/fold.ts` took any batted advance from base `0` to home as a home run, where `hitType` rules out a third strike and reads only the batter's advance.

**Done when**

- [x] a dropped third strike in the bottom of the ninth, tied, the batter coming round to score behind a runner → the fold stops at the winning run
- [x] the walk-off home run test → every runner scores, as before
- [x] the fold's home-run test → `hitType`, the function `deriveResult` uses

**Not asked** — telling an inside-the-park home run from one out of the park.

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again. The first item's first box holds because the scorer's out carries the scorer's cause (the decision above), and a test in `fold.test.ts` shows the run counting; the fold was not changed for it, and the case with `forced` kept on that out still cancels the run.

## Review · 2026-12-19 · fifth round

Both readers again, on the staged diff with the fourth round's fixes. The cold reader found questions 1, 3, 4 and 5 to hold, every item of the four rounds to hold in the code path but for the first item below (each checked by probe), acceptance boxes 1 to 8 to hold, and box 9 open as the file says; it ran `npm test` (89 passing) and the record compiler's check (exit 0). The design reader found the three items below, the first the same as the cold reader's. The developer was shown the findings before they were fixed, and chose to fix all three and have one final round.

### Entries with no id were taken for one entry delivered twice

By both readers.

**Found** — `engine/src/fold.ts`, `logInOrder`: the check for a repeat compared raw ids before the shape check, so two entries with no id were reported as one entry `"undefined"` in the log twice, and the second never got its shape issue.

**Done when**

- [x] two entries with a numeric `seq` and no id → each gets the shape issue `'the entry has no id'` with `eventId` `''`, and neither is called a repeat
- [x] two entries whose id is `null` → the same
- [x] the same string id twice → one issue naming that id, and the entry applied once, as before
- [x] two different string ids sharing a `seq` → one issue naming both, both folded in the order given, as before
- [x] every log in the tests → folded as before, with no new issue

**Not asked** — a store-side uniqueness constraint, a new field on `Issue`, or any other rule of §5.1 (task 04).

### The issues `foldLog` returned were not in log order

By the design reader.

**Found** — `engine/src/fold.ts`, `foldLog`: the issues of putting the log in order came first, then the fold's, so a repeat at seq 3 came before a play with no result at seq 2.

**Done when**

- [x] a repeat or shared-`seq` issue at seq N and a fold issue at seq M < N → the issue at M comes first
- [x] two issues at one `seq` → in the order they were raised
- [x] entries with no place (seq 0) → first, and the tests' expectations as before

**Not asked** — any issue categories or taxonomy (§5.2 rejects one).

### `playsOf` kept its own copy of when the fold applies a plate appearance

By the design reader.

**Found** — `engine/src/plays.ts` decided which plate appearances to list by repeating `applyEvent`'s refusals, so a refusal added to the fold would have left `playsOf` listing a plate appearance the fold never applied.

**Done when**

- [x] a plate appearance `applyEvent` returns without applying (wrong shape, after the end of the game, or any refusal added later) → not in `playsOf`, decided by `applied`, which both read
- [x] a plate appearance applied with an issue (before the lineup, no batter derivable) → still listed, with the batter the fold used
- [x] the three `playsOf` tests → unchanged, and passing

**Not asked** — a second fold over the log beside `foldLog`, or a stored result.

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again.

## Review · 2026-12-19 · final round

Both readers again, on the staged diff with the fifth round's fixes. The cold reader found every item of the five rounds to hold in the code path (each checked by probe), acceptance boxes 1 to 8 to hold, box 9 open as the file says, and one item, the first below; it ran `npm test` (92 passing) and the record compiler's check (exit 0). The design reader found three items and dropped four with no case that breaks now. The developer was shown the findings before they were fixed, and chose to fix three and leave the fourth (one id twice with different content) as the decision above says.

### Entries with no id sharing a `seq` were named `undefined`

By the cold reader.

**Found** — `engine/src/fold.ts`, `logInOrder`: the shared-`seq` check built its issue from raw ids, so two entries with no id at one `seq` gave `undefined and undefined share seq 2`, with no `eventId`.

**Done when**

- [x] two entries with no id and the same numeric `seq` → each gets `'the entry has no id'` with `eventId` `''`, and no issue carries a non-string `eventId` or names `undefined`
- [x] an entry whose id is `null` or a number, sharing a `seq` with another entry → the same
- [x] an id-less entry sharing a `seq` with an entry with string id `e3` → no issue has `eventId` `undefined`; `e3` is folded
- [x] two different string ids sharing a `seq` → one issue naming both, both folded in the order given, as before
- [x] the same string id twice → one issue naming that id, the entry applied once, as before
- [x] every log in the tests → folded as before, with no new issue

**Not asked** — a new field on `Issue`, a store-side uniqueness constraint, or any other rule of §5.1 (task 04).

### The shape check never checked how many batters a lineup has

By the design reader.

**Found** — `engine/src/shape.ts` and `fold.ts`: a lineup of ten folded with no issue and its tenth batter never came up; one with empty batting orders was applied, and every later play then said no lineup entry came before it.

**Done when**

- [x] a LINEUP with 10 batters on one side → an issue naming that side and the count
- [x] a LINEUP with an empty batting order on a side → an issue on the LINEUP entry; later plays do not say there is no lineup entry
- [x] a LINEUP with 8 batters → an issue on the LINEUP, and the per-play "no batter can be derived for … slot 9" as before
- [x] a LINEUP of nine on each side, with a DH or with the pitcher batting → unchanged, no issue
- [x] a log with no LINEUP at all → still "no lineup entry comes before this play", and no throw

**Not asked** — checks on positions, uniforms or one player in two slots (task 04).

### When one id comes twice with different content, array order picks the copy

By the design reader. Left, by the developer's choice: the decision *One id twice with different content is the store's to prevent, not the fold's to choose* says why.

**Found** — `engine/src/fold.ts`, `logInOrder`: of two copies of one id with different content, the first in array order is folded and the second dropped, and the issue does not say they differ; swapping them flips the result.

**Done when**

- [x] the same id twice, identical or different → the first in the log as read is folded and the second reported as in the log twice; the fold is unchanged for this item
- [x] §4.8 → says that the first is folded and that the store cannot hold both (§7, `events.id` is its key)
- [x] the decision → names the case, what was rejected, and why it is the store's (task `09`)

**Not asked** — comparing the copies, merging them, or reconciliation (task 04).

### `fold.test.ts` was over the split size

By the design reader.

**Found** — `engine/test/fold.test.ts` had 515 lines; the rule is one file per unit, split at about 400.

**Done when**

- [x] `engine/test/fold.test.ts` → split by subject: the game in `fold.test.ts` (362 lines), the log as the fold reads it (its order, refusals, shapes, `applied`) in `log.test.ts` (190 lines)
- [x] every test in it before the split → still present and passing after it: the names before and after differ only by the one test renamed for the lineup item above and the one added for the first item

**Not asked** — no change to what the tests assert beyond the items above, and no new test helpers.

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again.

## Review · 2026-12-19 · last read

Both readers again, on the staged diff with the final round's fixes. The cold reader found every item of the six rounds to hold in the code path (the final round's by probe), acceptance boxes 1 to 8 to hold, box 9 open as the file says, and two items of the record, the first two below; it ran `npm test` (93 passing) and the record compiler's check (exit 0). The design reader found three items, the last three below, and dropped two with no case that breaks now. The developer was shown the findings before they were fixed, and chose to fix all five.

### The record said the fold does not check a lineup's nine

By the cold reader.

**Found** — `## What was done`, the `fold.ts` bullet: its list of issues named a lineup of other than nine, and its last sentence said the fold does not check that a lineup has nine slots.

**Done when**

- [x] the bullet's closing sentence → no longer says the fold does not check the count of batters, and names what of §5.1 stays task `04`'s (positions, uniforms, one player in two slots)
- [x] the bullet's list of issues → still names the lineup of other than nine, applied as it stands
- [x] §4.8 and the decision → unchanged on this; they already agreed with the code

**Not asked** — any change to code, tests or spec for this item.

### A substitution's batting slot was checked but named nowhere

By the cold reader.

**Found** — `engine/src/shape.ts` refuses a substitution with no whole-number `slot`; the record and §4.8 named only side and player.

**Done when**

- [x] the record's list of wrong-shape issues → names a substitution with no batting slot
- [x] §4.8's list of what the shape check checks → names the substitution's slot (and the pitching change's pitcher, which is what it checks)
- [x] every other check `shapeProblem` makes → named in both, as before

**Not asked** — any change to `shape.ts` for this item, or an edit to a decision already written.

### A refused out still cancelled the entry's runs, and the runner disappeared

By the design reader.

**Found** — `engine/src/fold.ts`, `applyPlay`: whether runs count was decided from every `OUT` written in the entry, before any was applied; an out refused later still made the third.

**Done when**

- [x] an entry where an out is refused (runner not on its `from`) and a run crosses → the run counts, outs stay at 2, and the only issue is the refused advance
- [x] one runner with two `OUT` advances in an entry → the second counts toward neither the outs nor the third-out rule, and is reported
- [x] an inning-ending double play with a run crossing → the run still does not count
- [x] a batter tagged out past first after a run crosses, and a runner sent by the force chain and tagged out at third → the run still counts
- [x] a run cancelled under the third-out rule → only in an entry whose applied outs reach three

**Not asked** — any order between runners in the entry (fenced in §4.8), or new issue text.

### What a plate appearance was was asked with a batter the caller supplies

By the design reader.

**Found** — `engine/src/derive.ts`: `deriveResult(pa, batter)` takes any batter, and only `batterOf` with the state before the entry gives the fold's; a caller with a short lineup or the state after the entry got `null` or the next batter's reading with no issue.

**Done when**

- [x] a draft over the sealed state, with a short lineup and `adv('x', 0, 2)` → `{ batter: 'x', result: 'double' }`, as `playsOf` gives, through `playOf(before, pa)`
- [x] every existing `deriveResult` and `playsOf` test → unchanged results
- [x] `playsOf` → reads each plate appearance through `playOf`; the fold reads its batter through `batterOf`, which `playOf` is built on

**Not asked** — any change to the fold's batter rules, or a second `playsOf`.

### An entry with `seq` 0 or a negative `seq` was folded

By the design reader.

**Found** — `engine/src/fold.ts`, `hasPlace`, and `engine/src/shape.ts` accepted any finite `seq`: an entry at 0 was folded ahead of the lineup with its issues reading as no place, and one at `-3` was folded first with no issue.

**Done when**

- [x] a stored entry whose `seq` is 0, -3 or 1.5 → reported, with `seq` 0, and not folded
- [x] entries with `seq` 1…n → folded as before
- [x] entries with no numeric `seq` → still reported with `seq` 0, as before

**Not asked** — any check that `seq` values are consecutive (task `04`).

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again.

## Review · 2026-12-19 · read after the last read's fixes

Both readers again, on the staged diff with the last read's fixes. The cold reader found every *Done when* line of the seven rounds to hold in the code path (the last read's by probe), acceptance boxes 1 to 8 to hold, box 9 open as the file says, and three items of wording, the first three below; it ran `npm test` (96 passing) and the record compiler's check (exit 0). The design reader found one item, the last below, and no case that breaks in the last read's fixes. The developer was shown the findings, chose to fix the wording and fence the play, and to commit after their own `npm test` without a further read.

### The fold's "sent back to base 0" issue was named nowhere

By the cold reader.

**Found** — `engine/src/fold.ts`, `applyPlay`, gives `<runner> cannot be sent back to base 0` and leaves the runner where he was; the record's list of issues and §4.8 left it out.

**Done when**

- [x] the `fold.ts` bullet's list of issues → names an advance sent back to base `0` (not applied; the runner stays where he was)
- [x] §4.8 → names that case among the advances the fold does not apply
- [x] every other issue on the list → named as before
- [x] the fold's behaviour for an advance to `0` → unchanged

**Not asked** — any change to `fold.ts` or `shape.ts` for this, or a new test.

### Two comments in `fold.ts` no longer described the code below them

By the cold reader.

**Found** — the rule 5.08(a) comment sat above `playableAdvances`, merged into its comment, and `logInOrder`'s comment still said an entry with no numeric `seq` has no place.

**Done when**

- [x] the comment above `playableAdvances` → says only what `playableAdvances` does
- [x] the comment above `thirdOutStopsRuns` → states the rule 5.08(a) reading, and points to §4.8's fence
- [x] the comment on `logInOrder` → an entry has no place when it is not an object or its `seq` is not a whole number from 1
- [x] the code → unchanged

**Not asked** — any change to behaviour or tests.

### §4.2 and `derive.ts` said the helpers' batter is `batterUp`'s

By the cold reader.

**Found** — §4.2 and the header of `engine/src/derive.ts` named `batterUp`; the fold and `playOf` give the batter by `batterOf`.

**Done when**

- [x] §4.2 → `batter` is `batterOf`'s (who is up, or the first runner from base `0` when no one can be derived), as `playOf` gives it
- [x] the header comment of `derive.ts` → says the same
- [x] `playOf`, `playsOf` and `deriveResult` → unchanged, with the same results in every test

**Not asked** — any change to the batter rules.

### A run across before a trailing runner's tag-out on a ground ball was dropped, unfenced

By the design reader.

**Found** — `engine/src/fold.ts`, `thirdOutStopsRuns`: one out, runners on first and third, the batter out at first, the run across, the runner from first tagged out at third for the third out. By rule the run counts; the fold drops it, and in a tie in the bottom of the ninth misses the walk-off. §4.8 fenced only two other plays.

**Done when**

- [x] one out, runners on 1 and 3, `[b 0→OUT, r3 3→4, r1 1→2, r1 2→OUT]` → §4.8's fence names the case, and a test asserts the fold's answer: no run, the half over (the decision above)
- [x] the same entry in a tie in the bottom of the ninth → the game goes on to the tenth, as the fence says, and the test asserts it
- [x] the inning-ending double play with a run crossing → still no run
- [x] two outs, a runner on third, the batter grounds out with the runner crossing → still no run
- [x] two outs, a runner forced out at second with a run crossing → still no run
- [x] the batter tagged out past first after a run crossed → still counts

**Not asked** — an order between runners stored in the entry.

The boxes of this round were ticked by the agent from the changed code and text and from `npm test` run again.

## What was done

The engine's entries and its fold, for a game with a fixed lineup.

In `engine/src/`:

- `entries.ts` holds the entry types of `docs/SPEC.md` §2.1–§2.4 as written there, the pitch types re-exported from `count.ts`, and two types the spec named but did not define: `AdvanceFlag` (`'hbp' | 'no-rbi'`) and `FieldingCredit` (a string; the decision above). The spec now lists both. `Side`, `AdvanceCause`, `AdvanceFlag` and the advance's origin (`Origin`) are read from the lists `SIDES`, `ADVANCE_CAUSES`, `ADVANCE_FLAGS` and `ORIGINS`, which the shape check also uses; the types are the same as the spec's.
- `count.ts`: `PITCH_OUTCOMES` is now the one list of outcomes and `PitchOutcome` is read from it. A pitch of no known outcome moves nothing at run time, where `countOf` gave the outcome back as the count; the type check on a new outcome is as it was.
- `force.ts` holds `forceChain` (§4.4) and the `Bases` type.
- `derive.ts` holds what a plate appearance was, from its pitches and advances alone, each function that reads the batter's advances given the batter: `deriveResult`, `isStrikeout`, `strikeoutKind` (K or ꓘ, from the pitch that made the third strike), `isWalk`, `isHitByPitch`, `hitType` and `batterAdvances`. Sacrifices are not derived (the spec says why).
- `plays.ts` holds `playOf(before, pa)`, what one plate appearance was against the state before it (its batter by `batterOf`, and its result), and `playsOf`: each plate appearance the fold applies (its `applied`), with its `seq` and its `playOf`.
- `shape.ts` holds `shapeProblem`: what the fold and the derivations read of a stored entry, checked before it is folded, for every kind; a new kind is a type error there until its shape is checked.
- `fold.ts` holds `GameState`, `Issue`, `FoldResult`, `EntryResult` (with `applied`), `emptyGame`, `applyEvent`, `foldLog`, `logInOrder`, `battingSide`, `batterUp` and `batterOf`. The fold reports any entry with no place in the log (`seq` 0) and an entry with a string id delivered twice (folded once), sorts the rest by `seq`, returns its issues in log order, never changes the state it is given, and applies a play in the order §4.8 gives: the count's award, whether the entry's runs count, the advances lead runner first, then the end of the plate appearance, the half and the game. On a walk-off the batter's out before first still counts, and the home run that scores every runner is `hitType`'s. It gives an issue for: an entry of the wrong shape (one that is not an object, has no id, or has no `seq` that is a whole number from 1; a lineup without its teams, pitchers or batting orders; a play without its advances or pitches; an advance with no runner, from or to no base, or with no known cause, origin or flags; a pitch of no known outcome; a substitution for no side, no batting slot or naming no player; a pitching change for no side or naming no pitcher), two entries with string ids sharing a `seq`, an entry of no known kind, a lineup with other than nine batters on a side (applied as it stands), a play with no lineup entry folded before it, a play whose batter cannot be derived, a runner other than the batter leaving base 0 in a plate appearance, a second lineup entry, a plate appearance with no result, an advance from a base the runner is not on (refused, and counted toward neither the outs nor whether the entry's runs count), an advance sending a runner back to base `0` (not applied; he stays where he was), two runners left on one base, more than three outs, any entry after the end of the game, and the substitution and pitching-change entries, which it does not fold yet (task `03`). Of §5.1 it checks only the count of batters; positions, uniforms, one player in two slots and the rest are task `04`'s.

In `engine/test/`: `build.ts` writes logs in a few words (it is not a test file). `force.test.ts` has the 32 cases of `forceChain` as a table written out by hand, and the runner held on third on a double as no advance. `derive.test.ts` has eleven tests of the derivations, among them K against ꓘ. `plays.test.ts` has four tests of `playsOf` and `playOf`. `fold.test.ts` has twenty-eight tests of the game through the fold: the lineup boxes, walk, strikeout, dropped third strike and hit batter through the fold, the third out on the bases, the end of the game, baserunning timing, and the plays the review turned up. `log.test.ts` has fifteen tests of the log as the fold reads it: its order, the entries it refuses, the shape of a stored entry, issues in log order, and `applied`. The types box is checked by reading and by the type check; the last box is the developer's.

In `docs/SPEC.md`: §2.2 has the two new types, says that `forced` with `origin: 'auto'` is only `forceChain`'s and that a scorer's out after it has the scorer's cause, says the batter's advance is the one from base `0`, that only the batter leaves base `0` in a plate appearance, that a runner may have more than one advance in an entry, and that a force out has cause `forced`. §2.6 puts a runner placed by hand in a baserunning entry of its own. §2.7 says what the count gives the batter when the entry has no advance by him from base `0`, that runners forced by a walk are stored, that a dropped third strike is still a strikeout, and that sac is derived only once the fielding credit exists. The §3.3 walk-off fence names the home run. §2.1 says a `seq` is a whole number from 1. §4.1 makes `pitcher` nullable and says what `prompt`, `count` and `battingSlot` hold. §4.2 lists the helpers by the names and arguments the code has, says their batter is `batterOf`'s, `playOf` and `playsOf`, and that code outside the engine asks `playOf`. §4 has `EntryResult` and `applyEvent` returning it. A new §4.8 says how a play is applied (the count decides when the batter has no advance from base `0`), with the walk-off, its home run and the batter's out before first, that only the outs that happen decide whether runs count, what the fold cannot use (a lineup of other than nine is applied with an issue), how it reports an entry with no `seq`, one delivered twice (by string id) and two sharing a `seq`, which entries are refused and which applied, issues in log order, and four fenced plays (a run stolen home on strike three, and three where the fold drops a run that may count).

Run in the session that did this work, on Node v26.15.0, `npm test`: the type check printed nothing, then 97 `✔` lines, one per test, and a closing block (an excerpt; the duration differs on every run):

    ℹ tests 97
    ℹ suites 0
    ℹ pass 97
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0
    ℹ duration_ms 96.522458

With a sixth kind, `NOTE`, added to `GameEvent` and no case for it, `npx tsc --noEmit` printed, exit 2:

    engine/src/fold.ts(126,13): error TS2322: Type 'NoteEvent' is not assignable to type 'never'.
    engine/src/shape.ts(44,13): error TS2322: Type '"NOTE"' is not assignable to type 'never'.

The change was then undone and the type check printed nothing.

Acceptance boxes 1 to 8 are ticked: the cold reader found each to hold in the code path, and the agent checked them against the tests above.

On the Mac, the developer ran `npm test` on this code on 2026-12-19 and reported 97 passing; the last box is ticked from that report. Nothing is left open.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file, and the plugin's design reader given the staged diff and this task's Context, in each round; neither had seen the work.
