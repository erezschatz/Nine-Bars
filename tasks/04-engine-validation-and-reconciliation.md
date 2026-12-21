# Engine: validation and reconciliation

## Context

Opened at the kickoff, 2026-12-19, by the developer. Corrections change an entry in place and the whole log is folded again, so validation is the safety mechanism (`docs/SPEC.md` §5).

**Promise** — The scorer can change an out in inning 2 into a run while sitting in inning 7, and is shown, in order, every later play that no longer makes sense, with nothing dropped or accepted silently.

**Acceptance**

- [x] Each rejection of §5.1 (two chips on a base, a runner passing a runner, a fourth out, an advance from an empty base, an advance by a batter already out) names the chip and the reason in one line; a test for each
- [x] The reducer returns `{ state, issues }` and never throws: a test feeds it entries that fit no state and asserts a result every time
- [x] A test amends an early entry of a full game and asserts that innings, slots, pitchers and score after it are recomputed, with the expected list of issues in log order
- [x] A game with issues reports itself as unreconciled; one whose issues are fixed reports itself as reconciled; a test shows both
- [x] The developer runs `npm test` on their machine and sees every engine test pass

The developer ran `npm test` on their machine on 2026-12-21, on the code as staged, and reported every test passing.

## Decisions

### 2026-12-21 · The seal check is `sealIssues`: the sealed log and the draft folded as one

**Decision** — `sealIssues(sealed, draft)` in `engine/src/fold.ts` folds the sealed log and the draft as one log and gives the issues that fold has beyond those of the sealed log alone; the draft seals only when there are none, and each is a rejection. The rules of §5.1 are made in the fold (`engine/src/apply.ts`), where an amended past entry that breaks one is reported with the same line.
**Rejected** — A `validateDraft` function with its own copy of the rules. Rejecting at the seal only the five rejections §5.1 lists, and sealing a draft with any other issue (a play with no result, a placed runner in no lineup). Folding the draft alone over the sealed state, `foldLog(draft, sealed)`, as the first version of this change wrote in the spec: it cannot see a `seq` or an id the sealed log has, and folds a draft placed before sealed entries at the end. Refusing a draft whenever the whole fold has any issue: a game already in the queue could not be scored on until it was reconciled.
**Why** — One set of rules, and one walk of the log, means the seal and the reconciliation queue cannot disagree about whether a play makes sense. The design reader's finding: with the recipe, a draft reusing seq 2 or the id `e3` sealed with no issue and left the game unreconciled at once.

### 2026-12-21 · A rejection names the chip, not the player

**Decision** — Each §5.1 issue names the chips as `runnerName` does (the batter, the runner from the base he held when the entry began, a placed runner by his id) and the reason, in one line. Two chips on one base, which named two player ids, now names the two chips: `the batter and the runner from first are both on first`. An advance by a runner already gone says which: `is already out` or `has already scored`, where it said `is already out or home`. An out after the third names its chip: `the runner from first is put out after the third out of the half`, where it said `more than three outs in the half`.
**Rejected** — Naming player ids, as two-on-a-base did. One line for an out past the third with no chip named.
**Why** — The scorer sees chips on the board, and the entry names chips, not players (D55). A player id is the fold's reading of the lineup, which an amendment changes; the chip is what the scorer moved.

### 2026-12-21 · A runner who passes another is an issue at the end of the entry, applied as written

**Decision** — After an entry's advances, a chip that began it on a base (or at the plate) and ends further round than a chip that began ahead of him and is still on the field (on a base, or home while the other is not) has passed him: an issue, and the entry is applied as written. A chip put out can be passed. A runner placed by hand is left out: he began on no base.
**Rejected** — Refusing the entry: its outs and runs are in the log, as with two chips on a base. Checking each advance as it is applied: between runners the fold already applies the lead runner first (D20), so a trailing runner's advance is always read after the lead runner's, and only where each ends says whether one passed the other.
**Why** — §5.1 lists it and nothing caught it: a single with the runner from first sent to third and the runner from second held folded with no issue.

### 2026-12-21 · A player of the other side is refused in a substitution or pitching change, and said on a lineup entry

**Decision** — A `SUB` whose incoming player, or a `PITCHER` whose pitcher, is held by the other side's lineup as it stands, or is the other side's pitcher, is refused with an issue. A lineup entry naming one player for both sides (as a batter or as a pitcher), or one player in two slots of a side, is applied with an issue on the entry, as a batting order of other than nine is (D49).
**Rejected** — Refusing such a lineup entry: every later play would be before the lineup, and the game could not be scored on while it is corrected. Leaving the other side's players to the store: nothing outside the fold knows which side a player is on during a game.
**Why** — D70 left these to this task. A player in both lineups could bat for both sides, and a chip of the side at bat could be moved by a substitution for the side in the field. Task 03's test that a player of the other side was "no clash" is replaced by one that he is refused; its test that a substitution for the side in the field moves no chip now builds the shared id through a lineup entry, the one way left to make it.

### 2026-12-21 · A lineup slot's position and shirt number are checked on the lineup entry; a substitution's shirt number by its shape

**Decision** — A lineup slot at a position not among `POSITIONS`, or with a `uniform` that is not a whole number from 0, is an issue on the lineup entry, which is applied. A `SUB` with a `uniform` that is not a whole number from 0 is refused by the shape check, as one with no position is (D69).
**Rejected** — Refusing a lineup entry by its shape for these, for the reason of D49. Allowing any number as a shirt number: a fraction or a negative number is no shirt.
**Why** — D70 left these to this task. A substitution writes its number into the lineup, so it is checked before it is applied; nothing in the fold reads a lineup slot's position or number, so the entry can be scored on while it is corrected.

### 2026-12-21 · What is wrong with a lineup entry is a file of its own

**Decision** — `engine/src/lineup.ts` holds `lineupProblems(event)`: the batting order of other than nine (moved from `fold.ts`), the positions and shirt numbers, a player in two slots, a player on both sides. `applyEvent` says each on the lineup entry.
**Rejected** — Adding them to `fold.ts`, which D62 made three files. Adding them to `shape.ts`, whose problems refuse the entry.
**Why** — One file per unit. Every problem `shape.ts` finds refuses its entry; these are applied, so they do not belong beside them.

### 2026-12-21 · A draft is sealed at the end of the log; one placed before sealed entries is refused

**Decision** — `sealIssues` refuses, with an issue on the draft entry, one at a free `seq` lower than the last sealed entry's, whether or not it breaks a later play: `the draft is placed at seq <n>, before sealed entries; an entry added in the past is an amendment`. Its issue comes before those it causes, in log order. A draft sharing a sealed `seq` is reported as before, with no second issue.
**Rejected** — Refusing such a draft only when it breaks a later sealed play, as the second version did. Keeping a stored "sealed up to" mark: it is derivable from the log (§2.7). Refusing an entry added in the past in the fold itself: an amendment is how a missed substitution is added where it happened (§4.7), and it must fold.
**Why** — The design reader's third read: a strikeout or a substitution at a free earlier seq sealed with no issue and re-credited every sealed play after it, with the queue empty and the game reconciled. That is the silent acceptance the Promise forbids. The draft is the play being entered now (§3); an entry in the past goes in by amendment, whose consequences the queue shows.

### 2026-12-21 · A fourth out may still cancel the play's runs; the entry is in the queue for it

**Decision** — Whether an entry's runs count still reads every out the entry applies, a fourth included: a play whose third out is a runner tagged out past first, with a forced out written after it, scores no run. Left as it was before this task.
**Rejected** — Reading only the outs up to the third in `thirdOutStopsRuns`, in this change.
**Why** — The design reader's fourth read, which marked it as there before this change. An entry with a fourth out is already an issue and in the reconciliation queue, so its runs are provisional until the scorer corrects it; which of its outs was the third depends on an order between runners the entry does not hold (D51, D54). The tallies do not count the fourth out, so no line shows four.

### 2026-12-21 · Of two chips on one base, the one that arrived last holds it

**Decision** — When an entry leaves two chips on one base, the fold says so once for each chip beyond the first, and the chip that reached the base last in the entry holds it: a runner who moved there is later than one who did not, and the batter is later than a runner who did not move.
**Rejected** — The order the fold happened to keep chips in, seeded by base, which the first version of this change called "the later" in the spec: a runner who stole onto an occupied second vanished and the runner who never moved kept the base. Removing both chips from the base.
**Why** — The design reader's second read. The board after the seal is the least-wrong state (§4), and the chip the scorer moved last is the one the scorer was looking at. Which one holds it is only the least-wrong state until the entry is fixed; the issue is the record.

### 2026-12-21 · An out after the third is no out in the tallies

**Decision** — `applyPlay` gives the tallies at most the outs that bring the half to three; an out after the third is the issue, not an out. The pitcher's line has the half's three.
**Rejected** — Leaving it as it was before this task, with four outs in a pitcher's line for a half of three.
**Why** — The design reader's second read, which marked it as there before this change. The change names the fourth out as an issue; crediting it all the same would put an out the fold says did not happen into a pitcher's innings.

### 2026-12-21 · A substitution naming the slot's own player, or a pitching change naming the side's own pitcher, is not refused for the other side

**Decision** — The refusal of a player of the other side is made only for a player who comes in: a `SUB` naming the player already in the slot, and a `PITCHER` naming the side's pitcher now, are not refused for it.
**Rejected** — Checking the other side first, as the first version of this change did: with a lineup entry that put `a9` on both sides, `sub('home', 9, 'a9', 3)` was refused while the same change of position with no player named was applied.
**Why** — The design reader's second read. §4.3 says a `SUB` naming the slot's own player comes to the same as one naming none. The player on both sides is the lineup entry's issue, which the queue already shows.

### 2026-12-21 · Who plays for a side, and a whole number from n, are each written once

**Decision** — `sidePlayers(batting, pitcher)` in `engine/src/lineup.ts` is who plays for a side, read by the lineup check and by the refusal of a player of the other side in `fold.ts`. `isWholeFrom(value, least)` in `engine/src/shape.ts` checks a seq (from 1, `isPlace`) and a shirt number (from 0); `isUniform` is gone.
**Rejected** — The two copies the first version of this change had: `playersOf` beside `playsFor`, and `isUniform` beside `isPlace`. Moving the `SUB` slot check onto `isWholeFrom` in this change: its range is the lineup's, checked in `applyEvent`.
**Why** — The design reader's second read: a new kind of player for a side, or a new whole-number field, would have meant changing two places, and one left unchanged makes the lineup entry and the substitution disagree.

### 2026-12-21 · Whether a game is reconciled is `reconciled(log)`

**Decision** — `reconciled(log)` in `engine/src/fold.ts` is true when `foldLog(log, emptyGame())` gives no issue. Every issue is in the reconciliation queue.
**Rejected** — A `reconciled` field on `FoldResult`: it would repeat what `issues` already says. Counting only some issues (those of plays) as the queue.
**Why** — §5.2: a game with a non-empty queue is unreconciled. An issue anywhere, a lineup of eight included, means some projection of the game is read from an entry that does not say what it should.

## Review · 2026-12-21

The cold reader's one finding and the design reader's one finding, both answered by this change.

### The never-throws sweep's "bases loaded, two out" state has one runner on first

**Found** — `engine/test/never-throws.test.ts`: the state was built with three singles that moved only the batter, so it held one runner on first, with two issues; no state in the sweep had a runner on second or third.

**Done when**

- [x] The sweep's state named "bases loaded, two out" → has runners on first, second and third and two out, with no issue in the fold that builds it
- [x] Each of the other four states (before the lineup, after it, a lineup with no batters, the game over) → is the state its name says; "the game over" already folds to `end-game`, bottom of the ninth, 0-1, and stays so
- [x] Every entry of the sweep against that state → gives a result, and a state with 0–2 outs, bases of ids or nothing, whole-number scores and a known prompt
- [x] The `## What was done` line on `never-throws.test.ts` → names the states the test actually builds

**Not asked** — No change to `engine/src/`. No new states beyond the five named, and no change to the advances or malformed entries swept.

### The seal check had no entry point, and the call the spec gave disagreed with `reconciled`

**Found** — `docs/SPEC.md` §5.1 gave the seal check as `foldLog(draft, sealed)`, which folds the draft alone: a draft reusing seq 2 or the id `e3` sealed with no issue and left the game unreconciled, and a draft at seq 1 was folded at the end.

**Done when**

- [x] A draft entry whose seq is already in the sealed log → the seal check refuses it, with the same line `reconciled`'s queue would show
- [x] A draft entry whose id is already in the sealed log → the seal check refuses it
- [x] A draft entry with a seq lower than the last sealed one → the seal check folds it where the whole-log fold would
- [x] A draft that breaks none of the §5.1 rules → it still seals with no issue, and `reconciled(sealed + draft)` is true
- [x] The five §5.1 rejections → each keeps its current one-line message

**Not asked** — No second copy of the §5.1 rules for the seal, and no store or id generation in `engine/src/`.

## Review · 2026-12-21 · second round

The cold reader found all five questions to hold and the nine boxes of the first round to hold. The design reader's second read found the four items below in this change and one already there; all five are answered by this change.

### Of two chips on one base, the holder followed the fold's order of chips, not which arrived last

**Found** — `engine/src/apply.ts`: with a1 on second and a2 on first, a2's steal of second left `{ 2: 'a1' }` and a2 off the board, though the spec said "the later holds it".

**Done when**

- [x] runner from first moved onto second, runner from second not moved → the runner from first holds second, and a test asserts it
- [x] batter onto first, runner from first not moved → the batter holds first, as now
- [x] three chips on one base → one issue per extra chip, and the holder is chosen by the same rule

**Not asked** — a new way to keep both chips on the board; a change to the issue's wording.

### A change of position naming a player the lineup put on both sides was refused, while one naming no player was applied

**Found** — `engine/src/fold.ts`: the other side was checked before whether the player named already held the slot; `sub('home', 9, 'a9', 3)` and `pitcher('home', 'a2')` were refused for a lineup that put `a9`, or `a2`, on both sides.

**Done when**

- [x] SUB naming the player who already holds that slot, when the lineup also put him on the other side → applied as a change of position, like the same SUB with no player
- [x] PITCHER naming the side's current pitcher, when he is also in the other lineup → applied, as a PITCHER naming anyone already pitching for that side
- [x] SUB or PITCHER bringing in a player who holds no slot on this side and plays for the other → still refused (lineup.test.ts cases unchanged)

**Not asked** — tracking players who have left the game.

### `isUniform` was `isPlace` with a different lower bound

**Found** — `engine/src/shape.ts`: two functions, each a whole number from a constant.

**Done when**

- [x] a shirt number and a seq are each checked by one "whole number from n" check, with n passed in → each keeps its own message and the tests in lineup.test.ts and fold.test.ts still pass
- [x] the next whole-number field → it uses the same check with its own n, and no third function is written

**Not asked** — changing what counts as a valid seq or shirt number; folding the slot check in as part of this fix.

### Who plays for a side was written twice

**Found** — `engine/src/lineup.ts` `playersOf` and `engine/src/fold.ts` `playsFor` each defined a side's players.

**Done when**

- [x] who a side's players are is defined once, and the lineup check and the SUB/PITCHER refusal both use it → the existing lineup.test.ts and changes.test.ts messages are unchanged
- [x] a new kind of player for a side → one place changes

**Not asked** — new player categories.

### An out after the third was still credited to the pitcher

**Found** — `engine/src/apply.ts`: the outs given to the tallies counted every out of the entry, so a half of three gave a pitcher four. There before this change.

**Done when**

- [x] an entry with an out beyond the third → the issue is raised and the pitcher's line counts only the outs up to the third
- [x] an entry whose last out is the third → credited in full, as now

**Not asked** — changing how the half ends.

## Review · 2026-12-21 · third round

The cold reader found all five questions and every box of both earlier rounds to hold. The design reader's third read found one item in this change, answered by it.

### A draft placed before sealed entries sealed with no issue and silently changed them

**Found** — `engine/src/fold.ts` `sealIssues`: a draft at a free earlier seq that broke nothing later (a strikeout, or `sub('away', 2, 'x9')`, at seq 2 of a log sealed at 1, 3, 4) gave `[]`, and the sealed plays after it were credited to other players, with `reconciled` true.

**Done when**

- [x] Draft at a free seq lower than a sealed entry's seq, which breaks nothing downstream (the strikeout at seq 2) → `sealIssues` returns an issue on the draft, in one line, saying it is placed before sealed entries, and the draft does not seal
- [x] Same for a draft `SUB` or `PITCHER` at an earlier free seq → refused with the same issue
- [x] Draft at an earlier free seq that also breaks a later sealed play (the gap test) → still refused; the downstream issue on `e4` is listed after the placement issue
- [x] Draft at a seq after every sealed entry → unchanged: `[]` when nothing is wrong (the `d5` case), and `reconciled` true
- [x] Draft sharing a seq or an id with a sealed entry → unchanged (`share seq`, `in the log twice`)
- [x] An amendment of a past entry (a correction in place, folded again, §5.2) → unchanged: it does not go through this check, and its consequences still appear in the queue

**Not asked** — No new store field or draft flag. No change to the fold's own ordering or to `foldLog`'s issues: the check belongs to the seal alone.

## What was done

The five rejections of §5.1 are made in the fold, each naming its chip and its reason in one line; the reducer is swept for throws with every single advance and a set of malformed entries against five states; an early out of a full game is amended into a home run and the game folded again; `reconciled(log)` says whether a game's queue is empty. The checks D70 left to this task are made.

- `engine/src/apply.ts`: two chips on one base now name the chips (by chip, so a batter no one can name who lands on a held base is said too, though he is put on no base), once for each chip beyond the first, and the chip that arrived last holds the base. The tallies are given at most the outs up to the third. New `passed`: a runner who ended an entry further round than a runner who began it ahead of him and is still on the field. An out after the third of the half names its chip, raised as the out is applied, in place of one line after the entry. An advance by a runner already gone says whether he is out or has scored.
- `engine/src/fold.ts`: the lineup's problems come from `lineupProblems`; a `SUB` or `PITCHER` bringing in a player of the other side (in its lineup as it stands, or its pitcher) is refused, and one naming the slot's own player or the side's own pitcher is not; new `reconciled(log)`; new `sealIssues(sealed, draft)`, the seal check: the issues of the two folded as one log, less those the sealed log already has, counted one for one, and an issue on any draft entry at a free seq before the last sealed one.
- `engine/src/lineup.ts` (new): `lineupProblems`, with the nine-batters check moved from `fold.ts`; `sidePlayers`, who plays for a side, also read by `fold.ts`.
- `engine/src/shape.ts`: a `SUB`'s `uniform`, where given, must be a whole number from 0. `isWholeFrom(value, least)`, read by `isPlace` and by `lineup.ts`.
- Tests. `seal.test.ts` (new): one test per §5.1 rejection, each sealing the last entry as the draft with `sealIssues` and asserting the exact line and that it has no line break; passing a runner put out is no issue; a legal draft gives none. A draft reusing a sealed `seq`, reusing a sealed id, at a `seq` shared with a sealed entry (two issues: the shared seq, and the sealed single after it that now lands on a held base), at a free `seq` before sealed entries (refused for its place, then the sealed entry it no longer fits with), and a strikeout, a substitution and a pitching change at that free earlier `seq` that break nothing later (refused for their place alone), each with its exact issues; a legal draft seals and the game is reconciled; a game with a lineup of eight still seals a legal strikeout. Of two chips on second, the runner who stole there holds it; the batter onto a held first holds it; three chips on second give two issues, in the order they arrived, and the batter holds it. A fourth out is not in the pitcher's line, and an entry whose last out is the third is credited in full. `never-throws.test.ts` (new): 17 malformed values and every advance runner × from × to (120) in a plate appearance with no pitches, with three strikes, with four balls, and in a baserunning entry, plus placings, substitutions and pitching changes, against five states (before the lineup, after it, bases loaded with two out, built with stored forces and asserted to have a runner on every base and no issue, a lineup with no batters, the game over); each gives a result whose state has 0–2 outs, bases of ids or nothing, whole-number scores and a known prompt; and the same entries as one log fold to the end. `reconcile.test.ts` (new): a nine-inning game won 1-0 folds with no issue and is reconciled; a7's ground out, the third out of the top of the second, amended into a two-run home run: the half, batter and pitcher derived for later entries move (what was h4's strikeout off `ap` in the bottom of the second is a8's off `h1` in the top; a8's single is h6's off `ap`), the two plays of the third that need a runner the amended game does not have are the issues, in log order, the game ends the fold in the bottom of the ninth, two out, 2-0, not over, and is unreconciled; with the steal removed and the single amended to score no one it is reconciled again; a lineup of eight is unreconciled. `lineup.test.ts` (new): a slot at no position or with a shirt number that is not one, a player in two slots, on both sides, the other side's pitcher; a substitution with a fractional shirt number; a substitution and a pitching change bringing in a player of the other side; with a lineup that put a player on both sides, a change of position naming him and his side naming him pitching again are applied, and bringing him into another slot is refused. `fold.test.ts`: two expected messages changed to the new wording (two chips on first; a runner from third already out). `changes.test.ts`: the test that a substitution for the side in the field moves no chip now makes the shared id with a lineup entry, and asserts that entry's issue; the assertion that a player of the other side is no clash is now that he is refused.
- `docs/SPEC.md`: §4.3 (the other side's player, and the slot's own player or the side's own pitcher named again), §4.8 (two chips and which holds the base, passing, the out after the third and the tallies; a substitution's shirt number; the lineup problems; the refusals), §5.1 (the check is `sealIssues`, the sealed log and the draft folded as one, with the line of each rejection), §5.2 (the queue and `reconciled`).

`npm test` here: the types check, and 143 tests pass, 0 fail. The last box, the developer's run of `npm test` on their machine, was ticked on the developer's report.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file, and the plugin's design reader given the staged diff and this task's Context, in each of four rounds; neither had seen the work. The fourth round found nothing in the change; the design reader's one finding then, older than this task, is answered by the last decision. That decision and this line were written after the last read.

