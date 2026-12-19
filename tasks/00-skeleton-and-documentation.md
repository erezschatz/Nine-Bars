# Skeleton and documentation

## Context

Asked by the developer at the kickoff, 2026-12-19: set Nine Bars up under the Unities,
from the build spec agreed the same day and the kickoff's answers.

**Promise** — A repository that a fresh session — human or Claude — can open and understand without this conversation.

**Acceptance**

- [x] The agent runs `node scripts/compile-record.mjs --check` and it exits 0
- [x] The agent runs `node --test .claude/hooks/check-unit.test.mjs` and reports the output as it came
- [x] The agent stages a probe file under `engine/src/` alone and the gate refuses it, naming the missing roles
- [x] A reader given nothing but the repository says what the project is, what was decided and what comes next, and its answers agree with the kickoff
- [x] The developer reads `docs/DECISIONS.md` and `docs/PLAN.md` and finds the kickoff's answers in them as given
- [x] The developer opens the repository in Claude Code on their machine, runs `/hooks`, and sees the `Stop` entry and the `PreToolUse` entry on `git commit`

The last two boxes were checked by the developer, who reported both as good on 2026-12-19.

## Decisions

### 2026-12-19 · The staging is strict

**Decision** — The commit is the scene. Every commit that changes source carries its test, its doc line and its task record, and `git commit` refuses anything less.
**Rejected** — The adapted staging, where the pull request is the scene.
**Why** — One developer works here, with Claude Code and no other agent, and commits straight to `main`. There is no pull request to hang a gate on.

### 2026-12-19 · A design reader reads each commit that changes source

**Decision** — Beside the cold reader, a design reader reads the staged diff of every commit that changes source.
**Rejected** — The cold reader alone.
**Why** — The developer chose it at the kickoff, told that it costs a second reading before each such commit.

### 2026-12-19 · Phase 1 is the engine and the phone scorer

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

### 2026-12-19 · The proof is a real game scored on the phone

**Decision** — The step that proves or disproves the project is the scorer scoring a full real game on the phone and keeping up with it.
**Rejected** — An official play-by-play folding to the right line score in the engine, as the proof.
**Why** — The engine can be right and the project still fail if scoring by moving chips and tapping outs is too slow for a live game. Nothing later is worth building if this fails.
Milestone: After 10: a full real game is scored on the phone at the speed of the broadcast

### 2026-12-19 · The final run is three full games

**Decision** — Phase 1 closes with the developer scoring three full games on the phone, a report after each, then one tally (`tasks/11-final-run.md`).
**Rejected** — Five full games. A week of regular scoring.
**Why** — The developer's choice at the kickoff.

### 2026-12-19 · No date

**Decision** — Nothing here has to be ready by a date, and steps are sized without one.
**Rejected** — Opening day 2027 as a deadline.
**Why** — The developer's choice at the kickoff.

### 2026-12-19 · Nine Bars is one system and MlbApi merges into it

**Decision** — The scorer, the diary and the official stats are one system named Nine Bars. MlbApi stays in use until Nine Bars shows what it shows. First decided 2026-12-12; recorded 2026-12-19.
**Rejected** — A scoring app with MlbApi kept beside it as a separate app.
**Why** — The same person scores games and commentates on them, and a scored game should not end as a document.

### 2026-12-19 · The server is standalone Node

**Decision** — The server part, when it is built, is a standalone Node program, mounted in Atrium later.
**Rejected** — A Deno API inside Atrium, as Build Spec v3 had it.
**Why** — Atrium is being rewritten and its way of hosting apps is not settled.

### 2026-12-19 · The lineup is the first entry of the log

**Decision** — Who is playing is saved as the first entry of every game's log, and corrected like any play.
**Rejected** — A separate lineup table. Passing the lineup to the fold from outside the log.
**Why** — Build Spec v3 saved plays and never said where the lineup is saved. In the log it is saved, folded and corrected by the machinery that already exists.

### 2026-12-19 · The pitcher is recorded on his own

**Decision** — Who is pitching starts as a field of the lineup entry and changes only by a pitching-change entry. Pitchers are tallied separately from batters.
**Rejected** — Working the pitcher out from the batting order (whoever holds position 1).
**Why** — With a DH the pitcher is not among the nine batters, and the developer ruled that he is not to be read off the batting order even where he bats.

### 2026-12-19 · Substitutions and pitching changes are in phase 1

**Decision** — The plain swap and the pitching change are entries, built in phase 1.
**Rejected** — Leaving substitutions to a later phase, as Build Spec v3 did.
**Why** — Every real game has them, so the app cannot score one without them; and each play stores player ids, so a game scored without them would store wrong ids to be fixed by hand later.

### 2026-12-19 · Corrections change the entry in place

**Decision** — A correction edits the entry and the whole log is folded again. First decided in September 2026; recorded 2026-12-19.
**Rejected** — An append-only log with correction entries.
**Why** — There is one scorer and one device, so nothing needs the append-only discipline, and it could annotate the past but not change it.

### 2026-12-19 · Sync sends a whole game

**Decision** — When sync is built, the phone sends a game with all its entries, the server replaces its copy, and the phone can pull a game back.
**Rejected** — Sending changed rows one by one.
**Why** — Row by row never tells the server about an entry that was removed.

### 2026-12-19 · Pre-game stats are kept once fetched

**Decision** — When pre-game stats are built, the server saves what it fetched from MLB and does not ask again for that player and date. On opening day the card shows last season's line; for a playoff game, the final regular-season line.
**Rejected** — Storing only keys and asking MLB each time. An empty card on opening day. Playoff numbers added in.
**Why** — Hovering an old game must not depend on MLB still answering for that date.

### 2026-12-19 · The engine has no build step

**Decision** — The engine's TypeScript is run by Node as it is, with the types stripped, and tested with `node --test`. Its files load as ES modules: `package.json` says `"type": "module"`. Proposed by the agent at the kickoff; task 01 proves it on the developer's machines.
**Rejected** — Compiling with `tsc` or a bundler before running. CommonJS modules.
**Why** — It keeps the engine without dependencies. The cost is that syntax Node cannot strip (`enum`, `namespace`, parameter properties) is not used.

## Review · 2026-12-19

By the cold reader, on the staged diff of this scene.

### The probe's quoted refusal is not what the gate prints for a probe staged alone

**Found** — The record's verification said a probe staged alone under `engine/src/` was refused with "no test change; no task change". A lone source file is refused with "no test change; no doc change; no task change", so either the probe was not alone or the quote was wrong; and the record did not say when `--branch` ran.

**Done when**

- [x] a file under `engine/src/` staged alone, `check-unit.mjs --staged` → exits 2 and its line names test, doc and task, and the record quotes that line
- [x] the same probe committed from a shell through `.githooks/pre-commit` → refused with the same three roles, as the record quotes it
- [x] a file under `phone/src/` staged alone → refused naming the same three roles
- [x] `check-unit.mjs --branch` as quoted in the record → the record says whether it ran before or after the record was added, and its quoted output matches that state

**Not asked** — no change to the gate, its configuration or the plugin's copies; no new test.

### package.json sets the module type, and neither the record nor a decision says so

**Found** — `package.json` holds `"type": "module"` as well as the four commands; the record said it exists only to hold the commands, and no decision covered the module type.

**Done when**

- [x] the record's description of `package.json` → names everything the file holds, the module type included
- [x] the module type the engine's `.ts` files load as → covered by the wording of the decision *The engine has no build step*
- [x] `name`, `private`, `version` and the four scripts → unchanged

**Not asked** — no new script, no dependency, no `tsconfig`.

### The record leaves out spec edits outside the head and the open items

**Found** — Four edits to `docs/SPEC.md` were not named in the record: the *Import* paragraph of §8, the test bullet of §4.7, the last line of §10, and three new rows in *Words used*.

**Done when**

- [x] each of those four edits to `docs/SPEC.md` → named in *What was done*
- [x] the edits the record already names (the new head, the removed tables and plan, the §2.2 question, two teams in §8) → described as they are now

**Not asked** — no further change to `docs/SPEC.md`.

The reader found the other claims of the record to hold: the planted files equal the plugin's, there are fifteen decisions, the configuration and bindings are as described, and every task and section number in `CLAUDE.md`, the spec and tasks 01 to 11 points at the right place. Of the acceptance boxes it found the first, second and fourth to hold, and the third not shown by the record as it then stood; the third was ticked again after the probe was re-run. The boxes of this round were ticked by the agent from the commands' output and from the corrected text; the reader did not read the corrections a second time.

## What was done

Nine Bars was set up under the Unities, plugin 0.8.3, in the strict staging, from the kickoff of 2026-12-19. The repository held one commit, the build spec.

- **The spec.** `docs/nine-bars-build-spec-v4.md` became `docs/SPEC.md`. Its head was rewritten to open with why the project exists, the scope of phase 1 and what is not phase 1, the folders and the stack table. Its table of changes from earlier specs, its phase plan and its list of open items were taken out: the plan is the task files, and the open items became tasks 03, 05 and 06, a *Not verified yet* list for the work after phase 1, and an open question written into §2.2. Four smaller edits follow from that: the test bullet in §4.7 on amending the lineup now points at the question in §2.2; the *Import* paragraph of §8 says the import is tried once in phase 1 as task 05 and is itself not phase 1; the last line of §10 points to *Architecture* for the folders; and the *Words used* table gained three rows (Reisner card, Atrium, Cold reader). The team table of §8 now says two teams side by side, as MlbApi has it.
- **The kickoff's answers** are the fifteen decisions above, with what is not in scope and the proving milestone as lines in them.
- **The steps** are task files 01 to 11: the toolchain, three engine steps, one real game through the engine, the choice of phone framework, four phone steps, and the final run.
- **New docs.** `CLAUDE.md` (what to read, the standing paragraph for the strict staging with the design reader's sentence, code rules, division of labour); `docs/MLBAPI.md`, written from MlbApi's code as read on the developer's machine; `docs/SETUP.md`; `docs/working-on-a-task.md`; `docs/reviewer.md`; `README.md`; `tasks/README.md` and `tasks/_template.md`. `tasks/README.md` carries one paragraph the plugin's text does not have, on how task files are named here without a tracker.
- **Planted from the plugin, byte for byte:** `docs/UNITIES.md`, the gate and its tests in `.claude/hooks/`, the manifest, and the two compilers in `scripts/`. The configuration `.claude/hooks/unities.json` holds this repository's values: source is `engine/src/` and `phone/src/`, tests are `engine/test/` and `phone/test/`, nothing is retired, and the design reader is on.
- **Bindings.** `.claude/settings.json` has the `Stop` entry and the `PreToolUse` entry on `git commit`. The git binding was installed as `.githooks/pre-commit`, turned on by `npm run prepare`, because commits can also be made from a shell here. `package.json` holds a name, `private`, version `0.0.0`, the module type (`"type": "module"`, the last decision above) and the four commands (`test`, `record`, `changelog`, `prepare`); it names no dependency.
- **Not installed:** the bindings for another agent (runbook 4.10), since only Claude Code works here. `CHANGELOG.md` is not created; the compiler creates it at the first release.
- **Compiled:** `docs/DECISIONS.md` and `docs/PLAN.md`, by `npm run record`.

Verification, run in the session that did this work, on Node 22.23.5, output as it came:

- `check-unit.mjs --branch HEAD`, run before this record was written, printed nothing and exited 0. Run again after the record was written and before its reader was named, it exited 2 with "record in tasks/00-skeleton-and-documentation.md has no "Reviewed by:" line".
- A probe file staged alone, in an index that held nothing else, under `engine/src/` and then under `phone/src/`: each time `--staged` exited 2 with "Incomplete scene: no test change; no doc change; no task change.", and a real commit of the same probe from the shell, through `.githooks/pre-commit`, was refused with the same line. An earlier run of this probe had the renamed spec staged beside it and so did not name the doc; the cold reader caught that, and the probe was run again as written here.
- `compile-record.mjs --check` exited 0. `compile-changelog.mjs --dry-run` printed "(no task records since ca290be…)".
- `node --test .claude/hooks/check-unit.test.mjs`: 125 tests, 123 passed, 0 failed, 2 skipped.
- The manifest probe (a line appended to `scripts/compile-record.mjs`, in a temporary index) exited 2 naming the file as edited; the file was restored from the plugin.
- The fresh-session reading: a reader given only the repository answered what the project is, what was decided and what comes next, in agreement with the kickoff. It found a term in a decision that the spec does not use, since reworded, and words missing from the spec's table, since added. It also found three places where text that comes from the plugin does not fit this staging: `tasks/README.md` cites "4.7" without saying of which file, and it and the heads of the two compiled files speak of merges and branches where this repository commits to `main`. Those are left as the plugin has them.

Left open, for the developer: reading the compiled decisions and plan against the kickoff, and `/hooks` on their own machine, since the session that did this work cannot show that Claude Code there loads the two entries.

Reviewed by: a read-only subagent of the session that did the work, given `docs/reviewer.md`, the staged diff and this file; it had not seen the work.
