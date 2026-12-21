# Engine: substitutions and pitchers

## Context

Opened at the kickoff, 2026-12-19, by the developer. Every real game has pitching changes and usually a pinch hitter, and each play stores player ids, so a game scored without them stores wrong ids (`docs/SPEC.md` §2.1, §4.3). This step adds the plain swap and the pitching change to the fold, and the two separate tallies of §4.2.

It also settles the open question at the end of §2.2: whether an advance stores the runner's id.

**Promise** — When a player comes in for another, or a new pitcher takes over, everything after it is credited to the right player, and batters and pitchers are tallied separately.

**Acceptance**

- [x] After a substitution entry, the batter derived for that slot is the incoming player; a test shows it
- [x] A substitution for a player who is on base puts the incoming player on that base; a test shows it
- [x] After a pitching-change entry, outs, strikeouts, walks, hits and runs go to the new pitcher, and those before it stay with the old one; a test shows it
- [x] The batting tally and the pitching tally are two folds, and neither reads the other's result
- [x] A substitution or pitching change naming a slot or side that does not exist yields an issue and does not throw; a test shows it
- [x] A test amends the lineup entry of a folded game, one player swapped for another, and asserts what the fold then reports
- [x] The open question in §2.2 is answered by a decision in this file, and the paragraph in the spec is replaced by the answer
- [x] The developer runs `npm test` on their machine and sees every engine test pass

The developer ran `npm test` on the Mac on 2026-12-21, on the code as staged, and reported 122 passing.

## Decisions

### 2026-12-20 · An advance names its chip by the base it held, and stores no player

**Decision** — `Advance.runner` is `0`, `1`, `2` or `3`: the base the chip held when the entry began, `0` for a chip on no base (the batter, in a plate appearance). It keeps that name for the whole entry. No advance stores who the runner is, but for a placed runner (the next decision): the fold takes the runner from whoever holds the base and the batter from who is up. The developer chose this, asked on 2026-12-20 with both ways laid out.
**Rejected** — Keeping the player id in every advance, with a rewrite of the id through the later entries whenever a lineup entry is corrected or a substitution is added late; the engine would have had a function to do the rewrite. Naming the chip only by the `from` of each advance, with no `runner` at all: a single with the runner from first going to second, and a single with the batter taking second on the throw, would both read `0 → 1, 1 → 2`.
**Why** — The amend-the-lineup test, the judge §2.2 named. With the id stored, swapping one player for another in the lineup entry left every advance of his naming the old id: an issue on each, or a rewrite of many entries, which is the bookkeeping §2.1 removed for the inning, the slot, the batter and the pitcher. With no id, the amended lineup folds with no issue and every play of his is the other player's; so does a substitution the scorer missed and added where it happened. The id was never the scorer's fact: the scorer moves the chip on first, and the app read who that was from the lineup. Given up: after an amendment an advance follows whoever now holds its base, with no issue to say it is someone else. A log stored in the old shape is refused entry by entry (`an advance names no runner: "a1"`); no store exists yet to hold one. In a plate appearance runner `0` is the batter by construction, so the stray runner from base `0` of D32 cannot be written, and the derivations no longer need the batter's id that D34 gave them: `deriveResult(pa)`, `hitType(pa)`, `isWalk(pitches, advances)`, `isHitByPitch(advances)`, `batterAdvances(advances)`.
Supersedes: D32, D34

### 2026-12-20 · A runner placed by hand is the one advance that names a player

**Decision** — A placed runner's advances carry `player`, with `runner: 0`, in a baserunning entry. The shape check refuses a baserunning advance of runner `0` with no `player`, and a `player` anywhere else: on the batter in a plate appearance, or on a runner a base names. Two runners placed in one entry are told apart by their ids.
**Rejected** — A new entry kind for placing a runner. Ignoring a `player` where the fold does not need one.
**Why** — No base and no batting slot says who a placed runner is, so the id is the scorer's fact there and nowhere else. A `player` the fold does not read would be a second answer to what it derives, and one that goes stale; refusing it keeps the log saying one thing.

### 2026-12-20 · A batter no one can name is put on no base; his out and his run stand

**Decision** — When the lineup has no one in the slot due up, the plate appearance still gets its issue, the batter's out still counts and his run still scores, and he is put on no base. `playOf` and `playsOf` give his `batter` as `null`; `EntryResult.scored` holds `null` for his run; neither tally credits him. This replaces the last sentence of D32 and the `batterOf` of D44 and D52, which took the first runner from base `0` for the batter: the entry no longer holds an id to take. The rest of D44 and D52 stands: `playsOf` lists what each plate appearance was, and `playOf` asks it with the state before the entry.
**Rejected** — A placeholder id on the base, which the tallies and every later fold would have to know to skip. Dropping the out or the run of a batter with no name.
**Why** — A base holds a player (`Bases` is an id or null), and D33 already has a walk there placing nobody. The out and the run are in the entry whoever batted, so the half ends and the score stands where the scorer saw them; the missing batter is a lineup problem, said on the lineup entry (D49) and on the play.
Supersedes: D44, D52

### 2026-12-20 · A substitution or pitching change needs a lineup, and a slot the lineup has

**Decision** — `applyEvent` refuses, with an issue, a `SUB` or `PITCHER` entry folded before any lineup entry, and a `SUB` whose slot is not one the side's lineup has as it stands (slot 9 of a lineup of eight is refused). A side that does not exist is the shape check's, as before. A `SUB` never changes who is pitching.
**Rejected** — Applying a pitching change before the lineup: D37 reads a named pitcher as a lineup folded, so the lineup entry after it would have been refused as a second one. Accepting any slot from 1 to 9 whatever the lineup holds.
**Why** — Before the lineup there is no slot to take and no pitcher to relieve. The slot test reads the lineup as it stands, so it needs no second rule for a short lineup.

### 2026-12-20 · The tallies read one walk of the fold, which says what each play did

**Decision** — `foldEach(log, start)` gives each entry of the log with the state before it and its `EntryResult`; `foldLog`, `playsOf`, `battingTally` and `pitchingTally` all read it. `EntryResult` also carries `outs`, the outs the play made, and `scored`, who scored each run that counted. The two tallies are `engine/src/batting.ts` and `engine/src/pitching.ts`; neither imports the other.
**Rejected** — Each tally stepping `applyEvent` in a loop of its own. Working out a play's outs and runs from the difference between two states: a third out resets the outs, and the score does not say who scored. One function returning both tallies.
**Why** — The outs and runs a tally counts must be the ones the fold applied: a refused out, a run cancelled on the third out and the advances a walk-off stops are decided in one place. Two files with no import between them is the plainest way to keep §4.2's rule that neither tally reads the other.

### 2026-12-20 · A run is charged to whoever is pitching when it scores

**Decision** — The pitching tally charges a run to the pitcher derived for the entry it scores in. §4.2 fences the inherited runner.
**Rejected** — Charging each run to the pitcher who put that runner on base, as rule 9.16(g) has it.
**Why** — That needs a record, kept across entries, of who is responsible for each runner, and the rule for how a fielder's choice hands the responsibility on. It is the same bookkeeping as earned runs, which D3 leaves out of phase 1; the task asks that what follows a pitching change goes to the new pitcher.

### 2026-12-20 · The batting line has no at-bats and no runs batted in

**Decision** — `BattingLine` counts plate appearances, hits, doubles, triples, home runs, walks, strikeouts, times hit by a pitch, and runs scored. A plate appearance counts when `deriveResult` names its result.
**Rejected** — At-bats as plate appearances less walks and hit batters. Runs batted in from the runs of the batter's entry.
**Why** — Both need the sacrifice, which D27 does not derive until the fielding credit exists: an at-bat count that takes a sacrifice fly for an at-bat is a wrong number that looks right.

### 2026-12-20 · The fold is three files

**Decision** — `engine/src/state.ts` holds `GameState` and what is asked of a state alone; `engine/src/apply.ts` holds applying one play (§4.8); `engine/src/fold.ts` holds `applyEvent`, the lineup, the substitution, the pitching change and the walk over the log. `fold.ts` still exports what it did.
**Rejected** — Adding substitutions and pitching changes to a `fold.ts` already at 402 lines.
**Why** — One file per unit, split at about 400 lines. Applying a play is the part with a section of the spec to itself.

### 2026-12-20 · A placed runner's id is checked against the lineup as it stands

**Decision** — A runner placed by hand who is not in the batting side's lineup as it stands gives an issue on his entry, and is placed all the same. A placed runner who is already on a base gives an issue and is not placed: he stays on the base he holds.
**Rejected** — Leaving the placed runner's id unchecked, and recording the stale id as given up. Naming the placed runner by his batting slot. Refusing the entry of a placed runner who is in no lineup.
**Why** — The cold reader's finding: the one id a play still stores is the one that goes stale. With the lineup amended from `a1` to `z`, a runner placed as `a1` scored a run for a player in no lineup, with no issue. Checked against the lineup, the amendment puts that entry in the reconciliation queue. He is placed all the same because the run or the out that follows is in the log whoever he was. Both readers found that a player on first could be placed on second, on two bases at once; the entry was refused before this change, when chips were keyed by player.

### 2026-12-20 · A substitution naming a player in another slot is refused

**Decision** — A `SUB` whose player already holds a different slot of that side's lineup gives an issue and is not applied. The same player into his own slot is still a change of position.
**Rejected** — Leaving it to task `04`'s validation, as the lineup's own duplicate check is. Checking that a player who left the game does not come back: the state does not hold who has left, and keeping that is a decision for the task that needs it.
**Why** — The design reader's finding: `sub('away', 1, 'a2')` put `a2` in slots 1 and 2 and, with both on base, on two bases; a later substitution for either slot then moved both chips, and no later entry could tell the two slots' plays apart. A substitution is applied by player id, so this one cannot be folded and corrected later the way a lineup of ten can.

### 2026-12-20 · A plate appearance ended by an advance that names no result is an issue

**Decision** — When the batter's advance ends the plate appearance and `deriveResult` gives `null` (he reached base by a cause other than `batted`, `error` or `fielderschoice`, with no `hbp` flag, no third strike and no fourth ball), the fold applies the entry and gives an issue naming the cause. Neither tally credits it.
**Rejected** — Counting it as a plate appearance and a batter faced with no result. A new result for the intentional walk or catcher's interference.
**Why** — The design reader's finding: such an entry moved the batter and the slot with no issue and was in neither tally, so a batter could have a run and no plate appearance. A plate appearance with no name cannot be put in a line honestly (is it an at-bat? a walk?), so it goes to the reconciliation queue. An intentional walk is entered with its four balls until a result for it is decided.

### 2026-12-20 · A change of position names no player

**Decision** — `SubstitutionEvent.player` is optional. A `SUB` with no `player` changes the position of whoever holds the slot and moves no chip. One that names the player who holds the slot still comes to the same.
**Rejected** — A change of position as a `SUB` naming the same player, the only way before. A new entry kind for a change of position. An issue when a `SUB` names the slot's own player.
**Why** — The design reader's second read: a change of position that names its player stores an id the scorer never entered, and it went stale like the runner's. With the lineup amended from `a1` to `z`, or a missed pinch hitter added before it, the old change of position put `a1` back in the slot with no issue. With no id it means the same whatever is corrected before it.

### 2026-12-20 · No player is two chips

**Decision** — A batter who is already on a base when his plate appearance begins gives an issue, and is then treated as a batter no one can name: his out and run stand, and he is put on no second base. A `SUB` whose incoming player is already on a base is refused with an issue. A `SUB` looks for chips only when its side is at bat.
**Rejected** — Refusing the plate appearance of a batter already on base: its outs and pitches are in the log. Checking only the placing, as the first round's fix did.
**Why** — Both readers' second read: a runner placed on second who then singled stood on first and second, a substitution for him moved both chips, and a home run behind them gave one player two runs. The state before this task could not hold it, because chips were keyed by player. And a substitution for the side in the field moved a runner of the side at bat when the two shared an id.

### 2026-12-21 · Who a play's batter is has one answer, `namedBatter`

**Decision** — `namedBatter(state)` in `engine/src/state.ts` gives the batter a plate appearance is credited to: who is up, or `null` when the lineup has no one in the slot or he is already a chip on the bases. `applyPlay`, `playOf` and `battingTally` all ask it. `batterUp` stays as who the lineup says is up, for the board and for the issue that names him.
**Rejected** — Each of the three asking `batterUp` and applying its own exceptions, as the second round's fix left it. The fold handing the batter it used to the tallies in `EntryResult`: a field that repeats what the state before the entry already says.
**Why** — Both readers' third read: the rule "a batter already on base is no one" was in the fold alone, so the plays and the batting tally still credited him, with a home run whose run was no one's and two tallies that disagreed on runs. One function makes the next rule about a play's batter one change.

### 2026-12-21 · A substitution needs a position, and a change of position keeps the shirt number

**Decision** — The shape check refuses a `SUB` whose `position` is not one of `POSITIONS`, the list `Position` is now read from. A `SUB` that leaves the slot's player in it keeps the slot's `uniform` unless the entry gives one; a player coming in has the entry's `uniform` or none.
**Rejected** — Checking a lineup entry's positions in the same change: unchecked before this task, and task `04`'s. A player coming in inheriting the outgoing player's number.
**Why** — Both readers' third read: once a change of position names no player, the position is all the entry says, and nothing checked it; an entry with neither was applied and wiped the slot's position. The shirt number is the lineup's (§6.5), and a change of position that rebuilt the slot from the entry alone lost it.

### 2026-12-21 · What a substitution may carry beyond its slot and position is task `04`'s

**Decision** — Three checks the design reader's fourth read asked for are left to task `04`, validation: that a `SUB`'s `uniform` is a number; that a `SUB` or `PITCHER` does not name a player the other side's lineup holds; and that a lineup entry's slots have a known position and a numeric uniform. Until then the fold applies such an entry as it stands, with no issue. The developer chose this, shown the findings on 2026-12-21.
**Rejected** — Fixing them in this task, with a fifth read.
**Why** — Each is a check on what a stored or mistyped entry may contain, which is what task `04` is for, and none touches what this task promised: who a play is credited to after a substitution or a pitching change. Nothing reads `uniform` yet (the notation is task `10`'s). The lineup entry's positions were unchecked before this task. Four reads had each found the next field over.

## Review · 2026-12-20

Two readers, on the staged diff of this scene: the cold reader, a read-only subagent given `docs/reviewer.md`, the diff and this file; the design reader given the diff and this task's Context. The cold reader found acceptance boxes 1 to 7 to hold, each read in the code path and probed, and ran `npm test` (112 passing). The design reader dropped nine things with no case that breaks now.

### A placed runner's id went stale when the lineup was amended, with no issue

By the cold reader.

**Found** — `engine/src/apply.ts`, `applyPlay`: a placed runner was whoever his `player` said, checked against nothing. With slot 1 amended from `a1` to `z`, a runner placed as `a1` and singled home gave `a1`, now in no lineup, a run, and no issue; `place('nobody', 2)` and a fielding-side player folded with no issue too.

**Done when**

- [x] lineup amended `a1` → `z`, a later baserunning entry places `a1` → an issue on that entry naming `a1` as not in the batting side's lineup
- [x] a placed runner who is in no lineup, or only in the fielding side's → the same issue
- [x] a placed runner who is in the batting side's lineup as it stands (`place('a9', 2)`) → placed, no issue, as before
- [x] the amended-lineup test's game (no placed runner) → no issue, `z`'s line equals `a1`'s old line, as before

**Not asked** — rewriting ids in later entries; a new entry kind for placing a runner; naming the placed runner by batting slot.

### A runner already on base could be placed on a second base

By both readers.

**Found** — `engine/src/apply.ts`: a placed runner's chip is keyed apart from the base chips. With `a1` on first, `br(0, false, place('a1', 2))` gave bases `{1: 'a1', 2: 'a1'}` and no issue. Before this change the same entry was refused.

**Done when**

- [x] `a1` on first, a baserunning entry places `a1` on second → an issue on that entry naming `a1` and the base he holds, and `a1` is on first only
- [x] two different players placed in one entry → both placed, no issue, as before
- [x] one player placed and moved on in the same entry (`0 → 2`, then `2 → 3`) → on third, no issue, as before
- [x] a placed runner on no base (`place('a9', 2)`) → on second, no issue, as before
- [x] a substitution for a player on one base → the incoming player on that base only, as before

**Not asked** — any id on an advance other than the placed runner's.

### The record's account of the rewritten tests left two things out

By the cold reader.

**Found** — `## What was done`, the `engine/test/` paragraph: the stray-runner test of `derive.test.ts` was replaced by a different test the record did not name, and the case added to `fold.test.ts` for an advance written from the wrong base was not named.

**Done when**

- [x] the record's test paragraph read against `engine/test/derive.test.ts` → the replacing test is named
- [x] the same paragraph read against `engine/test/fold.test.ts` → the wrong-base case is named
- [x] `npm test` → every test passes

**Not asked** — any change to those tests.

### A batter who reached by a cause that names no result was in neither tally, with no issue

By the design reader.

**Found** — `engine/src/batting.ts` and `engine/src/pitching.ts` skip a plate appearance whose `deriveResult` is `null`. That is not only one still open: `pa('b', adv(0, 0, 1, 'forced'))` puts the batter on first and moves the slot with no issue, and was in no line; a batter who then scored had `plateAppearances: 0, runs: 1`.

**Done when**

- [x] `lineup(), pa('b', adv(0, 0, 1, 'forced'))` → the fold's issues name the entry as a plate appearance that ended with no result
- [x] the same with cause `discretionary`, `stolen`, `defensive-miscue`, `wildpitch`, `passedball` on the batter's first advance → the same issue, by the one rule
- [x] `lineup(), pa('bc')` (still open) → in no batter's line, `battersFaced: 0`, `pitches: 2`, with the issue it had
- [x] `pa('ccs', adv(0, 0, 1, 'defensive-miscue'))` → a strikeout in both tallies, no issue, as before
- [x] `pa('bbbb', adv(0, 0, 1, 'forced', { flags: ['hbp'] }))` → hit by pitch, not a walk, no issue, as before

**Not asked** — a new `PlateAppearanceResult` for the intentional walk or interference, or at-bats.

### A substitution naming a player already in another slot put him in two slots

By the design reader.

**Found** — `engine/src/fold.ts`, the `SUB` case: the incoming player was never looked for in the side's lineup. `sub('away', 1, 'a2')` left `a2` in slots 1 and 2 with no issue, and with both on base, on two bases.

**Done when**

- [x] `sub('away', 1, 'a2')` while `a2` holds slot 2 → an issue naming the player and the slot he holds; the entry is not applied, and §4.3 says so
- [x] `sub('away', 1, 'a1', 7)` (same player, same slot, new position) → applied, no issue, no chip moved, as before
- [x] `sub('away', 1, 'ph')` for a player in no slot → applied, no issue, as before
- [x] `sub('home', 1, 'hph')` where `h1` is the pitcher → the pitcher is still `h1`, as before

**Not asked** — tracking who has left the game, or checking the two sides against each other.

### A tally keyed by a player id that every object has as a name lost the line

By the design reader; the cold reader noted it too.

**Found** — `engine/src/batting.ts` and `engine/src/pitching.ts` kept their lines in a plain object. A batter whose id is `constructor` got no line, and the counting landed on a built-in.

**Done when**

- [x] a batter or pitcher whose id is `constructor`, `toString` or `__proto__` → has his own line with the right numbers, and nothing outside the returned value is written
- [x] every id in the existing tally tests → the same lines as before

**Not asked** — validating what a player id may look like in `shape.ts`.

The boxes of this round were ticked from the cold reader's second read, which found every *Done when* line of the six items to hold, each read in the code path and probed.

## Review · 2026-12-20 · second round

Both readers again, on the staged diff with the first round's fixes. The cold reader found every *Done when* line of the first round to hold and acceptance boxes 1 to 7 to hold, ran `npm test` (117 passing), and found the second and fourth items below. The design reader found the first three, the second the same as the cold reader's, and dropped six things with no case that breaks now.

### A change of position stored a player id, and an amended lineup made it a silent swap

By the design reader.

**Found** — `engine/src/fold.ts`, the `SUB` case: a change of position was a `SUB` naming the player already in the slot. With the lineup amended from `a1` to `z`, `sub('away', 1, 'a1', 7)` put `a1` back in the slot with no issue, the chip on first passed from `z` to `a1`, and the later plays of the slot were `a1`'s again. A missed pinch hitter added before it did the same.

**Done when**

- [x] lineup amended `a1` → `z`, with a later change of position scored for slot 1 → `z` keeps the slot with the new position, and no issue
- [x] a missed `sub('away', 1, 'ph')` added before an existing change of position for slot 1 → `ph` keeps the slot with the new position; his later plays are his
- [x] `sub('away', 1, 'a1', 7)` with `a1` in slot 1 → no issue, position 7, no chip moved, as before
- [x] `sub('away', 1, 'ph')` and `sub('away', 1, 'pr')` with `a1` on base → as before
- [x] a `SUB` naming a player in another slot of that side → still refused

**Not asked** — tracking who has left the game or a re-entry rule; a rewrite of stored `SUB` entries on amendment; a new entry kind.

### A placed runner who then came to bat, or came in for another runner, was on two bases

By both readers.

**Found** — `engine/src/apply.ts`, `applyPlay`: the batter was never compared with the bases. `br(0, false, place('a1', 2)), pa('', adv(0, 0, 1))` gave bases `{1: 'a1', 2: 'a1'}` and no issue; the same by a walk. `engine/src/fold.ts`: with `a1` on first and `pr` placed on second, `sub('away', 1, 'pr')` gave `{1: 'pr', 2: 'pr'}` with no issue on the substitution.

**Done when**

- [x] `lineup(), br(0, false, place('a1', 2)), pa('', adv(0, 0, 1))` → an issue on the plate appearance saying `a1` is at bat and already on second; `a1` on second only
- [x] the same with `pa('bbbb', adv(1, 1, 2, 'forced', { origin: 'auto' }))` and `place('a1', 1)` → the same issue; `a1` on one base
- [x] `a1` on first, `pr` placed on second, then `sub('away', 1, 'pr')` → an issue on the substitution; `pr` on second only
- [x] `place('a9', 2)` then `a1` singles → bases `{1: 'a1', 2: 'a9'}`, no issue, as before
- [x] `a1` on first, `br(0, false, place('a1', 2))` → `a1 is placed, but is already on first`, as before
- [x] `pa('', adv(0, 0, 1)), sub('away', 1, 'pr')` → `pr` on first only, no issue, as before
- [x] the batter's out and run in such an entry → still counted, as for a batter no one can name

**Not asked** — a rule about which player may be the placed runner; a guard for a lineup that lists one id twice; tracking who has left the game.

### A substitution for the side in the field moved a chip of the side at bat

By the design reader.

**Found** — `engine/src/fold.ts`, `applySubstitution`: the outgoing player's id was looked for on the bases whichever side the `SUB` was for. With away's `a2` on first and a home player also named `a2` going out, the incoming home player was put on first.

**Done when**

- [x] a `SUB` for the fielding side whose outgoing id equals a runner's id → the slot changes, no base changes
- [x] a `SUB` for the batting side whose outgoing player is on base → the incoming player takes that base, as before
- [x] a `SUB` for the batting side whose outgoing player is on no base → no base changes, as before

**Not asked** — refusing one id in both lineups; any check of ids across sides elsewhere.

### The record's test paragraph left out tests and changed expectations

By the cold reader.

**Found** — `## What was done`, the `engine/test/` paragraph: one test of `changes.test.ts` and one of `tally.test.ts` were not named, and the changed expectations of `plays.test.ts` (`pitcher`, `batter: null`, a test renamed) and the old-shape case added to `log.test.ts` were not among the exceptions.

**Done when**

- [x] the test paragraph read against `engine/test/changes.test.ts` → each of its tests is named
- [x] the same against `engine/test/tally.test.ts` → each of its tests is named
- [x] the same against `engine/test/plays.test.ts` and `engine/test/log.test.ts` → the changed expectations and the old-shape case are among the exceptions named
- [x] `npm test` → every test passes

**Not asked** — any change to those tests or to source.

The boxes of this round were ticked from the cold reader's third read, which found every *Done when* line of the four items to hold, each probed in the code path.

## Review · 2026-12-21 · third round

Both readers again, on the staged diff with the second round's fixes. The cold reader found every *Done when* line of the second round to hold, spot-checked the first round's, found acceptance boxes 1 to 7 to hold, and ran `npm test` (120 passing). Both readers found the two items below, in what the second round's fixes added. The design reader ran 4,000 random logs with no throw, no player on two bases or in two slots, and no run missing from `scored` or the pitching tally, and dropped five things with no case that breaks now. The developer was shown the two findings before they were fixed, and chose to fix both and have one more read.

### The fold called a batter already on base nameless; the plays and the batting tally still named him

By both readers.

**Found** — `engine/src/apply.ts` gave the batter's chip to no one when he already held a base; `engine/src/plays.ts` and `engine/src/batting.ts` each asked `batterUp` again. With `a1` placed on second and then homering, `playsOf` gave `batter: 'a1'`, the batting tally gave him a home run with no run of his own, and the two tallies disagreed on runs.

**Done when**

- [x] `a1` placed on second, then `a1` homers → `battingTally` has no plate appearance for `a1` from that play, `playsOf` gives `batter: null`, and the run still counts for the side, with `null` in `scored`
- [x] the same with a single, a count walk and a strikeout → in no batter's line; one batter faced in the pitcher's line
- [x] a lineup with one id in two slots, the first on base when the second comes up → the second plate appearance is in no batter's line
- [x] a placed runner who is not the batter (`a9` on second, `a1` singles) → `a1` has the hit and `playsOf` names `a1`, as before
- [x] an empty batting order, a home run → `{}` and `batter: null`, as before
- [x] the issue `a1 is at bat, but is already on second`, and `a1` on one base only → as before
- [x] who a play's batter is → one function, read by `applyPlay`, `playOf` and `battingTally`

**Not asked** — refusing the plate appearance; a stored batter on the entry; a field on `EntryResult` that repeats the state; one tally reading the other.

### A substitution that said nothing was applied, and a change of position dropped the shirt number

By both readers.

**Found** — `engine/src/shape.ts` checked nothing of a `SUB`'s `position`, and `engine/src/fold.ts`, `applySubstitution`, rebuilt the slot from the entry alone. `{ kind: 'SUB', side: 'away', slot: 1 }` was applied with no issue and left the slot with no position; `position: 'QB'` was applied too. A change of position for a slot with `uniform: 12` left it with none.

**Done when**

- [x] a `SUB` with neither `player` nor `position` → an issue, not applied, the slot as it was
- [x] a `SUB` with a `player` and no `position`, or one that is not a position → the same refusal
- [x] the slot's holder has `uniform: 12`, a `SUB` with no player and position 7 → the same player, position 7, uniform 12
- [x] the same change of position written with the holder's own id and no uniform → the same
- [x] a `SUB` with no player that carries a uniform → that uniform is the slot's
- [x] a `SUB` naming a new player with no uniform → the slot has no uniform, as before
- [x] `move('away', 1, 7)` and `sub('away', 1, 'ph', 7)` with no uniform in the lineup → no issue, as before

**Not asked** — validating uniform numbers; checking the positions of a lineup entry; that a position is free or that all nine are covered; a new entry kind.

The boxes of this round were ticked from the cold reader's fourth read, which found every *Done when* line of the two items to hold, each probed in the code path.

## Review · 2026-12-21 · fourth round

Both readers again, on the staged diff with the third round's fixes. The cold reader found all five of its questions to hold: the record describes the diff, every *Done when* line of the third round holds, the earlier rounds' lines it spot-checked still hold, acceptance boxes 1 to 7 hold, and nothing in the diff is unasked. It ran `npm test` (122 passing) and 5,000 random logs, with no throw, no player on two bases, and the score, both tallies and the plays in agreement. The design reader found the third round's fixes to hold, ran 4,000 random logs with the same result, dropped seven things with no case that breaks now, and found two gaps in what a `SUB` may carry, and a third that was there before this task: a `SUB`'s `uniform` is not checked; a `SUB` or `PITCHER` may name a player the other side's lineup holds; a lineup entry's own positions and uniforms are not checked. The developer was shown them and chose to leave all three to task `04`; the decision *What a substitution may carry beyond its slot and position is task `04`'s* says so. No source was changed after this read.


## What was done

The fold now takes substitutions and pitching changes, tallies batters and pitchers apart, and no longer stores who a runner is.

In `engine/src/`:

- `entries.ts`: `SubstitutionEvent.player` is optional. `Position` is read from the list `POSITIONS`. `Advance.runner` is a `Runner` (`0`–`3`, read from the list `RUNNERS`): the base the chip held when the entry began. `Advance.player` is new and optional, for a placed runner only.
- `force.ts`: `forceChain` names each runner it moves by his base.
- `derive.ts`: `batterAdvances`, `isHitByPitch`, `isWalk`, `hitType` and `deriveResult` no longer take the batter's id; the batter's advances are those of runner `0`.
- `shape.ts`: an advance's `runner` must be `0`–`3`; a baserunning advance of runner `0` must have a `player`, and no other advance may. A substitution's `player` may be absent, and its `position` must be one of `POSITIONS`. `runnerName` is how an issue names a chip: the placed runner's id, `the batter`, or `the runner from first`.
- `state.ts` (new): `GameState`, `Issue`, `emptyGame`, `battingSide`, `batterUp`, moved from `fold.ts` unchanged, with `fieldingSide`, `pitcherNow` (who is pitching to the batter now) and `namedBatter` (the batter a plate appearance is credited to, or `null`) added.
- `apply.ts` (new): `applyPlay`, moved from `fold.ts`. It now takes who each chip is from the state (the runners from the bases, the batter from who is up, a placed runner from his `player`), and returns the outs the play made and who scored. An advance for a runner whose base was empty when the entry began gives `no one was on first when the play began`; one for a runner already out or home in the entry gives `… is already out or home`. A batter no one can name is put on no base. A placed runner not in the batting side's lineup gives an issue and is placed; one already on a base gives an issue and is not. A plate appearance ended by a batter advance that names no result gives an issue. A batter already on a base gives an issue and is no one's (`namedBatter`).
- `fold.ts`: `applyEvent` folds a `SUB` (the incoming player takes the slot, and the outgoing player's base if he is on one) and a `PITCHER` (sets the side's pitcher), and refuses either before the lineup, a `SUB` for a slot the lineup does not have, and a `SUB` naming a player who holds another slot or is already on a base. A `SUB` with no player is a change of position, and keeps the slot's shirt number; one for the side in the field moves no chip. `EntryResult` has `outs` and `scored`. `foldEach` is new; `foldLog` is built on it. `batterOf` is gone.
- `plays.ts`: a play has its `pitcher` beside its `batter`, and the batter is `namedBatter`'s, `null` where no one can be named.
- `batting.ts` and `pitching.ts` (new): `battingTally` and `pitchingTally`, each a fold over `foldEach` giving one line per player; a player id that is a name every object has (`constructor`) gets its own line.

In `engine/test/`: `build.ts` writes an advance by its runner's base, and has `place`, `sub`, `move` and `pitcher`. Every advance in the existing tests is rewritten to the new shape with the same plays and the same expected states, but for these:

- `fold.test.ts`: the play with no lineup, whose batter is now put on no base; the refused advances, whose issues now name the chip; a case added to the test of an advance from a base the runner is not on, for one written from the wrong base (`the runner from first is not on second`); the test of a stray runner from base `0`, replaced by one of the placed runner's `player`, which is in `log.test.ts`.
- `derive.test.ts`: the derivations are called without a batter; the test of a stray runner is replaced by `only the advances of runner 0 are the batter's: a runner's advance names no result`.
- `plays.test.ts`: every expected play has its `pitcher`; the two expectations with no batter derivable have `batter: null` where they had the runner's id, and the first of those tests is renamed.
- `log.test.ts`: the issues of a wrong-shaped advance name the chip; the wrong-shape test has a case for an advance in the shape the log had before this task (`an advance names no runner: "a1"`); the test that `SUB` and `PITCHER` are not folded yet is removed.
- `force.test.ts`: each forced advance is checked to name its runner by his base.

`changes.test.ts` is new, with nineteen tests: the pinch hitter; the pinch runner taking the base; a change of position, with and without a player named; a change of position following an amended lineup and a substitution added before it; a change of position keeping the shirt number; a substitution with no position; a substitution for the side in the field moving no chip; the pitcher unchanged by a substitution; the pitching change with the tally before and after; a pitching change for one side only; the slot and side that do not exist; a substitution naming a player in another slot; the entries before a lineup; the amended lineup; a placed runner amended out of the lineup; a player on base placed again; a player on base who bats or comes in for another runner, with what the plays and both tallies then say; the amended starting pitcher; and a missed substitution added where it happened. `tally.test.ts` is new, with seven tests: the batting tally over one half with one of each result; the pitching tally over the same half; both sides over three innings; the plays credited to no one; a plate appearance ended with no result; a player whose id is `constructor`; and a placed runner's run with an out on the bases.

In `docs/SPEC.md`: §2.1 lists the runner's id among what a play does not hold, and makes a substitution's `player` optional: a change of position names none. §2.2 has the new `Advance`, says an advance names its chip and not its player, that only a placed runner is named and how his id is checked, and why; the open question is replaced by that answer. §2.6 writes the placed runner in the new shape. §4 has `EntryResult` with `outs` and `scored`, and `foldEach`. §4.2 lists the helpers without the batter, `pitcherNow`, `namedBatter`, `playOf` and `playsOf` with the pitcher and a batter that may be `null`, the two tallies by name with what each credits and to whom, and a fence for the inherited runner. §4.3 says what a `SUB` does not change, when a `SUB` or `PITCHER` is refused (a player in another slot among them), and that everything after either is credited by derivation. §4.4's `forceChain` names the runner by his base. §4.7 says what the amended lineup must show, and adds the missed substitution. §4.8 names the advances that are refused in the new terms, the `runner` and `player` checks of the shape check, what happens to a batter no one can name, that a plate appearance ended with no result is an issue, and which substitutions and pitching changes are refused.

Run in the session that did this work, on Node v26.15.0, `npm test`: the type check printed nothing, then 122 `✔` lines, one per test, and a closing block (an excerpt; the duration differs on every run):

    ℹ tests 122
    ℹ suites 0
    ℹ pass 122
    ℹ fail 0
    ℹ cancelled 0
    ℹ skipped 0
    ℹ todo 0

Acceptance boxes 1 to 3 and 5 to 6 are ticked from the tests of `changes.test.ts` named for them, run as above. Box 4 is ticked by reading: `batting.ts` and `pitching.ts` import `derive.ts`, `entries.ts`, `fold.ts` and `state.ts`, and neither imports the other. Box 7 is ticked from the first decision above and §2.2 as it now reads.

Left for task `04`, by the last decision above: a `SUB`'s `uniform`, a `SUB` or `PITCHER` naming a player of the other side, and a lineup entry's positions and uniforms are not checked.

On the Mac, the developer ran `npm test` on this code on 2026-12-21 and reported 122 passing; the last box is ticked from that report. Nothing is left open.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file, and the plugin's design reader given the staged diff and this task's Context, in each of four rounds; neither had seen the work. The fourth round's section, the last decision and this line were written after the last read.
