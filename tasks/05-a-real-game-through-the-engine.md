# A real game through the engine

## Context

Opened at the kickoff, 2026-12-19, by the developer. A try, not a feature: one official MLB play-by-play is converted by hand-written code into a Nine Bars log and folded. If it works, real games become engine tests. The import as something the scorer uses is not phase 1 (`docs/SPEC.md` §8).

**Promise** — The developer knows whether the engine agrees with the official record of a real game, and where it does not.

**Acceptance**

- [x] The agent saves one finished regular-season game's official play-by-play, as MLB's API returns it, as a test fixture
- [x] A conversion under `engine/test/` turns that play-by-play into a log, and the task record lists every kind of play it could not convert, with the play quoted
- [x] The folded log's line score (runs by half inning, and the final score) equals the official one, or the record says which half inning differs and why
- [x] The record says whether MLB's runner movements map onto an advance with a cause, and names the cases that do not
- [x] The developer reads the record and writes, as a decision in this file, whether real games are kept as engine tests

## Decisions

### 2026-12-21 · The game: picked at random from one random 2026 date

**Decision** — Rays at Royals, 1 July 2026 (gamePk 824094, 4-0 to Tampa Bay in nine innings): a date drawn at random from the 2026 regular season, then one game drawn at random from its finished nine-inning games. The developer asked for a 2026 game, "as random as you want".
**Rejected** — the one game that day that went to extra innings (Tigers at Yankees, eleven); choosing a game for what it contains.
**Why** — An extra-innings game needs the placed runner, which is fenced (`docs/SPEC.md` §2.6). A game picked for its plays would show only the cases expected; a random one shows what an ordinary game holds.

### 2026-12-21 · The fixture is MLB's whole game feed, saved byte for byte

**Decision** — `engine/test/mlb-824094.json` is the response of `api/v1.1/game/824094/feed/live` as MLB sent it, 725,641 bytes. It holds the plays, the box score (the lineups and each pitcher's line) and the line score. It sits in `engine/test/` itself.
**Rejected** — the three smaller calls (`playByPlay`, `boxscore`, `linescore`) as three files; a fixture trimmed to the fields read; a folder `engine/test/fixtures/`.
**Why** — The box asks for the play-by-play "as MLB's API returns it". One call gives everything the conversion and the comparison read, from one moment, so the official record and the plays cannot disagree by having been fetched apart. A trimmed file would be our reading of MLB, not MLB's. A new folder under `engine/` is a decision of its own, and one file does not need one.

### 2026-12-21 · Runner movements: one advance each, and the force chain decides what is forced

**Decision** — Each of MLB's runner movements becomes one advance: `originBase` gives the runner (the batter when it has none), `start` the `from`, `end` (or `isOut`) the `to`. The batter's first step takes its cause from the play's result: a hit or an out `batted`, `field_error` `error`, `fielders_choice` and `force_out` `fielderschoice`, `hit_by_pitch` `forced` with the `hbp` flag. A strikeout or a walk writes no batter advance, since the count gives it. Every other step's cause is read from MLB's reason: `r_force_out` is `forced`, `r_caught_stealing_*` is `caught`, a move MLB marks as an error is `error`, and `r_adv_force`, `r_adv_play` and `r_adv_throw` are `discretionary` when the move is on a plate appearance's own result (a hit, an out, a walk). Where the force chain (`docs/SPEC.md` §4.4), run from where the batter lands, makes the same advance, a `discretionary` one is replaced by the chain's (`forced`, `origin: 'auto'`), as the draft would have it. Which bases have a runner is counted from MLB's own movements (who was there, and who came less who left), not read from the fold; who he is, the chain does not ask.
**Rejected** — taking `r_adv_force` as `forced`; reading the bases from `foldEach`.
**Why** — MLB writes `r_adv_force` for a runner who moved while the batter was out (a ground out with a runner going first to second). Nine Bars has no force there: with the batter out the chain makes none, and the scorer's tap is the cause. Reading the bases from the fold would make the engine choose the causes it is then tested on.

### 2026-12-21 · A caught stealing is a baserunning entry, timed by the pitch MLB marks

**Decision** — A runner retired or moved by an event in the middle of a plate appearance is a `BR` entry, logged before that plate appearance. When the pitch before the event is marked `runnerGoing`, it happened on that pitch: `onPitch: true`, with `pitchesThrown` the pitches before it. Otherwise it happened between pitches.
**Rejected** — `onPitch: false` for every such event; counting the pitches up to the event.
**Why** — MLB puts the event after the pitch the runner went on. Counting to the event would place the steal one pitch late (`docs/SPEC.md` §2.4).

### 2026-12-21 · What the conversion does not convert, it lists, and it leaves the play out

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

### 2026-12-21 · Beyond the line score, each plate appearance's batter and pitcher and each pitcher's line

**Decision** — The test also checks that every plate appearance has the batter and the pitcher MLB's `matchup` names, and that every pitcher's folded line (`pitchingTally`) is his line in the box score.
**Rejected** — comparing the line score alone.
**Why** — The promise is knowing where the engine does not agree with the official record. The line score tests runs and outs; the batter and pitcher test the lineup, the substitutions and the pitching changes, which the line score cannot see. Both are a few lines over the same fixture. They found the one disagreement: the pitch count.

### 2026-12-21 · The pitch count gap is measured, not fixed

**Decision** — A pitch put in play, or one that hits the batter, has no outcome in Nine Bars, so it is in no entry and in no pitcher's count. The test asserts each pitcher's official count less those pitches (52 of 247 in this game), and `docs/SPEC.md` §2.3 says so.
**Rejected** — adding an outcome for a ball in play to `Pitch` in this task.
**Why** — That changes the entry schema (§2.3) and what the scorer taps. It is a choice for a task of its own, not something a trial import decides on the way.

### 2026-12-21 · A pinch hitter or runner is given the DH's position

**Decision** — MLB's positions 11 (pinch hitter) and 12 (pinch runner) become `'DH'`, as the tests' `sub` does. When the player later takes the field, MLB's `defensive_switch` becomes a substitution that names no player, with his new position.
**Rejected** — leaving the substitution out; adding a position.
**Why** — `Position` has no value for either (`docs/SPEC.md` §2.1), and nothing in the fold reads a position.

### 2026-12-23 · Real games are kept as engine tests

**Decision** — The developer's: real games stay as engine tests for as long as they are useful as tests. One that comes to differ, or that a change makes wrong to keep, is thrown away then.
**Rejected** — dropping the game now that the trial is over.
**Why** — It is only a test: keeping it costs nothing, and it can be removed whenever it stops being worth having.

### 2026-12-23 · MLB's feed stays out of the repository

**Decision** — `engine/test/mlb-824094.json` is kept on the development machine and ignored by git. `pnpm fetch:game` (`scripts/fetch-mlb-game.mjs`) downloads it. Where it is missing, the eleven tests that read it are skipped, each saying how to get it. The developer's ruling, after the feed had been in a local commit that was never pushed; that commit was undone and made again without it.
**Rejected** — committing the feed as a fixture; downloading it from inside the tests.
**Why** — The feed is MLB's data and carries MLB Advanced Media's copyright notice; the repository is public and under the MIT licence, which cannot cover it. The project uses MLB's API and does not publish MLB's data. A test that goes to the network fails when the network does.

## Review · 2026-12-21

The cold reader found questions 1, 3, 4 and 5 to hold, and boxes 1 to 4 to hold. It checked the record's numbers and quoted plays against the fixture and the converted log. Question 2 had no review item yet. It made one finding in the conversion, answered by this change.

### A runner movement on a substitution or pitching change is dropped unsaid

**Found** — `engine/test/mlb.ts`, `convertPlay`: the guard counted every movement attached to a non-pitch event as taken, but the branches for a pitching change and for a substitution or defensive switch never read it. Such a movement would be in no entry and in no line of `unconverted`. It does not happen in game 824094.

**Done when**

- [x] A play whose runner movement is attached to a pitching change → the play is out of the log and one line naming it, with MLB's description, is in `unconverted`
- [x] A play whose runner movement is attached to an offensive or defensive substitution or a defensive switch → the same
- [x] A movement attached to a pickoff, caught stealing or other non-pitch event → still a `BR` entry, or a line in `unconverted` when its reason is unknown, as now
- [x] A movement on a pitch in the middle of a plate appearance → still listed as now
- [x] Game 824094 → still 81 entries, `unconverted` empty, all five tests pass

**Not asked** — Do not add a rule that converts such movements. Make no change to the engine or to the entry types.

## Review · 2026-12-21 · second round

The cold reader found questions 2 to 5 to hold, all five lines of the first round to hold in the code path, and boxes 1 to 4 to hold. It made one finding, on the record, answered by this change.

### The decision listing what is not converted omits the new case, and puts steals under the wrong line

**Found** — The decision "What the conversion does not convert, it lists, and it leaves the play out" did not name a runner movement attached to a change of player. It put "a wild pitch, a steal" under the guard for a movement on a pitch in the middle of a plate appearance, though MLB records both as events between pitches, which are listed by their unknown reason.

**Done when**

- [x] The decision in the task file, and its compiled entry in `docs/DECISIONS.md` after `pnpm record` → names a runner movement attached to a pitching change, an offensive or defensive substitution, or a defensive switch among what is listed and left out
- [x] The same decision → says which line lists a steal or a wild pitch: the unknown reason's, as `baserunningOf` gives it through `runnerAdvance`
- [x] Every other case the decision lists → unchanged, and each matches the line the code produces

**Not asked** — No change to `mlb.ts`, to the engine or to the entry types. No rule that converts a steal, a wild pitch, or a movement on a change of player.

## Review · 2026-12-21 · third round

The cold reader found questions 2 to 5 to hold, the lines of both earlier rounds to hold, and boxes 1 to 4 to hold. It made one finding, on the record, answered by this change.

### The list of what is not converted omits three lines the code produces

**Found** — The decision's list read as complete. It did not name `a pitching change that names no pitcher`, `a … with no player, batting slot or position`, or `a play that does not end on a pitch`. The last is a case an ordinary game can hold: a half inning ended by a caught stealing.

**Done when**

- [x] The decision in the task file, and its compiled entry in `docs/DECISIONS.md` after `pnpm record` → names a play that does not end on a pitch (such as a half inning ended by a caught stealing or a pickoff) among what is listed and left out
- [x] The same decision → names a pitching change with no pitcher, and a substitution with no player, batting slot or position
- [x] Every case the decision already lists → unchanged, and each still matches the line the code produces
- [x] Every line `mlb.ts` can put into `unconverted` → named by the decision: the fourteen strings `convertPlay`, `pitchOf`, `substitutionOf`, `plateAppearanceAdvances`, `runnerAdvance` and `lineupOf` return or push, each named in the list

**Not asked** — No change to `mlb.ts`, to the engine or to the entry types. No rule that converts a play ending on a non-pitch event.

## Review · 2026-12-21 · fourth round

The cold reader found questions 1, 3, 4 and 5 to hold, the lines of the three earlier rounds to hold, and boxes 1 to 4 to hold. It made one finding in the conversion, answered by this change.

### A runner who moves twice in one play leaves a ghost on the base between

**Found** — `engine/test/mlb.ts`, `moveRunners`. The function cleared a start base only when the runner was already standing there, then set every end base. A runner whose move MLB splits in two was therefore left on the base in between as well. Play 56 (top 8, "Cedric Mullins singles … Cedric Mullins to 2nd.") left Mullins on both first and second. The half ended on the next play. Made into a single with Mullins going from second to third, the next play had his advance `forced`, `auto`.

**Done when**

- [x] A batter's hit split by MLB into two segments (null→1B, 1B→2B) → afterwards the conversion's bases hold him on 2B only, and 1B is empty
- [x] A runner already on base who moves in two segments within one play (1B→2B, 2B→3B) → afterwards he is on 3B only
- [x] The next play after either case is a single with a runner moving 2B→3B for `r_adv_play` → his advance is `discretionary`, `origin: 'human'`, not `forced`
- [x] A one-segment move, a runner put out, a run scoring, and a caught stealing on a `BR` entry → bases as now
- [x] Game 824094 → still 81 entries, `unconverted` empty, every test of `mlb.test.ts` passes, play 56's advances unchanged

**Not asked** — No change to the engine or to the entry types. No change to how causes are read from MLB's reasons. Do not read the bases from the fold.

## Review · 2026-12-23 · sixth round

The fifth round found nothing. After the feed was taken out, a sixth cold reader found the five acceptance boxes to hold and the Promise kept for this game. It made two findings in the conversion, neither touching this game, both answered by this change. It also found that the lines of the second and third rounds on where a wild pitch is listed did not hold; they do now.

### A wild pitch, passed ball or balk is converted as `discretionary`, not listed as the decision says

**Found** — `engine/test/mlb.ts`, `causeOf` read only MLB's reason. MLB gives a wild pitch, a passed ball and a balk the reason `r_adv_play`; the reader saw it in other games of the same day. They would have been given `discretionary` with nothing said, where `docs/SPEC.md` §2.2 has causes of their own for the first two, and a test asserted it.

**Done when**

- [x] A wild pitch or passed ball between pitches, reason `r_adv_play` → listed by the line for a runner's move, its play left out, as the decision and its compiled entry say
- [x] A wild pitch or passed ball on the last pitch of a plate appearance → the same
- [x] A balk, reason `r_adv_play` → the same, and named in the decision
- [x] A steal (`r_stolen_base_*`) → still listed by its reason, its play left out
- [x] `r_adv_play` on a ball in play (Mesa scoring, play 56) → still `discretionary`; on an `error` (play 67) → still `error`
- [x] A movement attached to a plain pickoff event → still a `BR` entry, `{ pitchesThrown: 3, onPitch: false }`, and its test uses an error on the throw
- [x] Game 824094 → still 81 entries, `unconverted` empty, every test passes

**Not asked** — No change to the engine or the entry types. No rule for steals. No earned runs or WP/PB charging.

### After a play is left out, the conversion's bases no longer follow MLB's

**Found** — `engine/test/mlb.ts`, `convertGame`: a play left out moved none of its runners, or only those of a baserunning event already read, so a later force in the same half could be given the scorer's cause.

**Done when**

- [x] A play left out that puts a runner on base → the next plays of that half get the causes they would have had with the play converted (play 58 left out: play 60's advance is still `forced`, `auto`)
- [x] A play left out that removes or moves a runner, including one left out after a baserunning event in it was already read → the bases afterwards are MLB's, each of the play's movements applied once
- [x] A play left out as the last of a half → the next half still starts with empty bases
- [x] A converted play → bases as now
- [x] Game 824094 → still 81 entries, `unconverted` empty, every test passes

**Not asked** — No change to the engine or the entry types. Do not read the bases from the fold. Do not try to make a log with a play missing fold to the official score.

## Review · 2026-12-23 · seventh round

The cold reader found all five acceptance boxes and every line of the earlier rounds to hold, and the Promise kept for this game. It made one finding in the conversion, on a play this game does not hold, answered by this change.

### A pinch runner leaves the man he ran for on the conversion's bases

**Found** — `engine/test/mlb.ts`, `moveRunners` followed each runner by his id. A pinch runner's id was on no base, so when he moved, the runner he replaced stayed behind, and a later advance could come out `forced`, `auto` with nothing said.

**Done when**

- [x] A pinch runner for a runner on 1B, who then goes 1B→2B on an out, and 2B→3B for `r_adv_play` on a single → the second advance is `discretionary`, `origin: 'human'`, as it is with no substitution
- [x] A pinch runner who is on 1B when the next batter walks or singles, and goes to 2B → `forced`, `origin: 'auto'`
- [x] A pinch runner in a play that is itself left out → the plays after it are read against MLB's bases, with no ghost of the replaced runner
- [x] A pinch hitter, a defensive substitution and a defensive switch → entries and bases as now
- [x] The decisions and the comment above `emptyBases` → true of a pinch runner, with `docs/DECISIONS.md` compiled again
- [x] Game 824094 → still 81 entries, `unconverted` empty, every test passes

**Not asked** — No change to the engine or the entry types. Do not read the bases from the fold. No rule for a change in the middle of a plate appearance or for the extra-innings placed runner.

## What was done

Task 05's trial. One real game is saved, converted by hand-written code into a Nine Bars log, folded, and compared with the official record. The engine agrees with it everywhere except the pitch count.

- **The game.** Rays at Royals, 1 July 2026, 4-0, drawn at random. MLB's game feed for it is saved byte for byte as `engine/test/mlb-824094.json`, on the development machine only: `.gitignore` keeps it out of the repository, and `pnpm fetch:game` (`scripts/fetch-mlb-game.mjs`, new) downloads it. A download on 2026-12-23 gave the same bytes as the one on 2026-12-21.
- **The conversion.** In `engine/test/mlb.ts`, about 430 lines.
  - The lineup comes from the box score's starters and first pitchers.
  - MLB's 70 plays become 80 entries after the lineup: 70 plate appearances, 2 baserunning entries (both caught stealing), 5 pitching changes and 3 substitutions (two pinch hitters, and one of them staying in to catch). With the lineup the log holds 81.
  - Runner movements and causes follow the decision above. Anything the conversion has no rule for is listed rather than converted. That includes a runner movement MLB attaches to a substitution or pitching change, which was added after the review below.
- **What could not be converted: nothing in this game.** The test asserts that the list is empty. The decision above names what the conversion would list if a later game holds it.
- **What was converted with a loss:**
  - A ball put in play and the pitch that hit a batter are in no entry.
  - MLB's fielding credits (`f_putout`, `f_assist`, …) are not converted: `credit` is optional, and its pad is not phase 1.
  - A pinch hitter gets the DH's position.
  - `force_out` and `fielders_choice` become the same cause. Both derive `fielders-choice`, though MLB's own stats keep them apart: "Starling Marte grounds into a force out … Jac Caglianone out at 2nd. Starling Marte to 1st." (bottom 7).
- **The line score.** The folded line score equals the official one in every half inning: 2 runs in the top of the 1st, 1 in the 6th, 1 in the 8th, and nothing else, through the bottom of the 9th. The final score is 4-0. The fold ends at `end-game` in the bottom of the 9th with no issue.
- **Who batted and pitched.** Every plate appearance's derived batter and pitcher are the ones MLB names, including after the pinch hitters and the five pitching changes.
- **Pitcher lines.** Each of the seven pitchers has his official batters faced, outs, strikeouts, walks, hits and runs.
  - The pitch count is the one disagreement. The fold counts 195 pitches where MLB counts 247.
  - The 52 missing are exactly the 51 balls put in play and the one hit batter, which have no Nine Bars outcome.
  - The test asserts that gap, and `docs/SPEC.md` §2.3 now says it. Fixing it is left to a task of its own (decision above).
- **Do MLB's runner movements map onto an advance with a cause? Yes, one movement to one advance.**
  - The runner, `from` and `to` come straight across.
  - The cause maps in every case this game holds, but three of them do not map one for one:
    1. **MLB's `r_adv_force` is wider than a Nine Bars force.** MLB uses it where the batter was out, as in "Chandler Simpson grounds out … Victor Mesa Jr. to 2nd." (top 8) and "Salvador Perez grounds into a double play … Jac Caglianone to 3rd." (bottom 9). Nine Bars has no force there, so each is the scorer's `discretionary`. Where it is a force ("Jonathan Aranda scores" on Caminero's home run, top 1; "Nick Loftin to 2nd" on Massey's single, bottom 8), the chain makes it `forced`, `auto`.
    2. **MLB tells "on the throw" (`r_adv_throw`) from "on the play" (`r_adv_play`), and Nine Bars does not.** Both are `discretionary`: "Cedric Mullins singles … Victor Mesa Jr. scores. Cedric Mullins to 2nd." (top 8).
    3. **A forced runner safe on an error has two causes and keeps one.** In "Kameron Misner reaches on a fielder's choice. Jac Caglianone to 2nd. Jac Caglianone advances to 2nd, on a fielding error …" (bottom 9), the runner was forced to second. MLB charges the error, and the advance keeps `error`, the cause the force chain would not give.
  - A caught stealing maps onto a baserunning entry, timed on the pitch the runner went on: "Taylor Walls caught stealing 2nd base" on the second pitch to Palacios (top 2), and "Chandler Simpson caught stealing 2nd base" on the first pitch to Walls (top 4).
- **Doc.** `docs/SPEC.md` §2.3 now says a pitch put in play or a hit batter has no outcome, so the fold's pitch count falls short. §8 records the trial, what it found, and where the feed is. `docs/SETUP.md` has the download, after cloning and in the commands.
- **The tests.** `engine/test/mlb.test.ts` has twelve tests.
  - Five are on the game as it is: nothing unconverted, the line score, the end of the game, batter and pitcher, and pitcher lines.
  - Two are on copies of its real plays, each with one runner movement added. On a pitching change, a pinch hitter, a defensive switch or a pitch in the middle of a plate appearance, the movement is listed and its play is left out. On a pickoff throw thrown away between pitches, it becomes a third baserunning entry, `{ pitchesThrown: 3, onPitch: false }`.
  - Two came from the sixth round, on copies again. A wild pitch, a passed ball, a balk and a steal are listed, between pitches and on the last pitch. A play left out still moves its runners, so the forces after it stay forces.
  - One came from the seventh round: a pinch runner leaves no one behind on the bases, in a play converted or left out.
  - Two are on the conversion's bases. A runner whose move MLB splits in two stands on the last base only, whether he is the batter or a runner already on (this fixed a runner left on the base between, found in review). On a copy of the game where play 57 is a single, Mullins, alone on second after play 56, goes to third as the scorer's `discretionary`, not as a force.
  - Eleven of the twelve read the feed and are skipped where it is missing. `pnpm test` gave 155 pass, 0 fail, 0 skipped with the feed, and 144 pass, 0 fail, 11 skipped without it.
- **Real games stay as engine tests.** The developer's decision, given in the session on 2026-12-23 and written here by the agent.

Reviewed by: a read-only subagent given `docs/reviewer.md`, the staged diff and this file, a fresh one in each of eight rounds; none had seen the work. No source changed, so no design reader. The eighth round found nothing; this line was written after it.

