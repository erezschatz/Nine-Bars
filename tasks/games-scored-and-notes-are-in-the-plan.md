# The games scored and the notes are in the plan

## Context

Asked by the developer on 2026-12-25, in a talk with Claude outside this repository, after looking at steps 20 to 26. Three things.

The desktop pages wait for no drawing. Task `21` waited for layouts from earlier talks, which the developer never asked to have found, and tasks `21`, `25` and `26` each had the developer pick a layout before the page was built. The developer wants the stats fetched and kept first and shown plainly, and the look settled afterwards, drawn to their liking with a design tool.

The games scored were missing. The developer described Nine Bars as their own baseball desk: on the phone the scorer scores; on the desktop the developer has each player's stats as of the day of a game, a team's stats for any date they want to talk about, and the games they scored, to look at. The first two are tasks `21` to `24`. The third had no step.

Notes on a play were missing. The scorer marks a play to talk about or to come back to, in the margin of the paper card today, and wants those gathered and counted. Writing them on the phone is slow, and the way to do it is not settled.

**Promise** — The plan shows the games I scored and my notes on their plays as work to be done, and no stats page waits for a drawing.

**Acceptance**

- [x] The agent searches the Context and the boxes of every open task, and `docs/`, for a line that makes a stats page wait for a layout, and finds none; the merged record of `tasks/the-server-track-is-back-in-the-plan.md` still says task `21` waited, as it did then
- [x] The agent runs `node scripts/compile-record.mjs --check` and it exits 0
- [ ] The developer reads tasks `27`, `28` and `29` and finds in them what they asked for, or adds what is missing

## Decisions

### 2026-12-25 · A stats page shows its numbers plainly, and its look is settled in a design run

**Decision** — Tasks `21`, `25`, `26`, `27` and `28` build pages that show what they are to show, readable and no more. None waits for a layout or has one picked before it is built. The look is settled in a design run of its own (task `29`), once the pages hold real numbers, with what the developer brings from a design tool.
**Rejected** — Waiting for the layouts of earlier talks, as task `21` did. A layout picked from proposals in each page's own task.
**Why** — The developer decided it: the stats are fetched and kept first, and how they are presented is worked on afterwards. The earlier talks held no layout the developer wants found.

### 2026-12-25 · The games scored get a desktop page, and a play can carry a note

**Decision** — Two steps after the phone and the server meet: the games scored, listed and opened on the desktop (task `27`), and notes on a play (task `28`). Task `27` needs task `24` and may be built before `25` and `26`; task `28` needs `27`.
**Rejected** — Leaving the games to the diary, which sums them and shows none. Notes written on the phone during the game as the only way.
**Why** — The developer asked for both. Looking at their own games is a third of what the desktop is for, and the plays they mean to talk about are lost in the margin of a card today.

### 2026-12-25 · A note is not an entry of the log

**Decision** — A note is kept beside the log, tied to the play it is on. It is no kind of entry and no field of one, and no fold reads it: a game folds the same with its notes and without them.
**Rejected** — A note as a field of the play's entry. A note as an entry kind of its own.
**Why** — The agent's, from the law of the spec (§1): the log holds what happened on the field, and a note is what the scorer thinks of it. The developer has not ruled on it. Which table holds a note, how it finds its play after a correction, and how a play is marked on the phone stay task `28`'s.

## What was done

2026-12-25. Three steps written, three unblocked. No source changed.

- **Tasks.** `27` (the games scored), `28` (notes on a play) and `29` (the design run of the stats pages) are new. In `21`, `25` and `26` the box that had the developer pick a layout is gone, and `21` no longer waits for earlier talks; each says its look is settled in `29`.
- **Docs.** `docs/SPEC.md`: *Scope* and the two tables of parts name the games scored and the notes; §8 says what each is; *Words used* has *Note*.
- **Left to the tasks.** What of a game its page shows, and what becomes of the play-by-play line of D124 (task `27`). Which table holds a note, how it stays with its play, and how a play is marked on the phone (task `28`).
- **After the reading.** The three findings below were answered before the commit: the first box says what it searched; that a note is outside the log is a decision; task `27` says what superseding D124 takes; task `28` names the design run.

Reviewed by: a read-only subagent of the session that did the work, given `docs/reviewer.md`, the staged diff and this file; it had not seen the work. Its three findings are the review below.

## Review · 2026-12-25

### One line in `tasks/` still says task 21 waits for a layout

**Found** — `tasks/the-server-track-is-back-in-the-plan.md`, in its merged record: "Task `21` waits for what they find." The first box here said a search of `tasks/` and `docs/` finds none.

**Done when**

- [x] The first box of this task read against `tasks/` and `docs/` → it names the merged record it leaves as it is, and holds as worded
- [x] The Context and the open boxes of `21`, `25`, `26`, `27`, `28` → no layout box and no wait
- [x] `tasks/10a-phone-the-design-run.md` → unchanged

**Not asked** — Rewriting the earlier record. A new decision.

### That a note is outside the log was decided but was no decision

**Found** — `docs/SPEC.md` (*Words used*, §8 *Notes*) and task `28` said as settled that a note is no entry and that no fold reads it, while no entry under `## Decisions` recorded it and the same passages left "where it is kept" open.

**Done when**

- [x] Notes outside the log → a decision here, with what was rejected and why, compiled into `docs/DECISIONS.md`
- [x] `docs/SPEC.md` §8, *Words used* and task `28` → say the same of what is settled and of what task `28` decides
- [x] `node scripts/compile-record.mjs --check` → exits 0

**Not asked** — Deciding which table holds a note, or how a play is marked on the phone.

### Task 27 asked for a decision that supersedes one line, and a line cannot be superseded

**Found** — Task `27`, Context and first box. `Supersedes: D124` drops every *Not in scope* line of D124 from `docs/PLAN.md` and marks the server-track decision as reversed.

**Done when**

- [x] Task `27` read by whoever builds it → it says that superseding D124 means stating the server-track decision again, with every *Not in scope* line that still stands
- [x] `docs/PLAN.md`, *Not in scope*, after this change → as it was before it

**Not asked** — A change to `scripts/compile-record.mjs`. Making the play-by-play decision now.
