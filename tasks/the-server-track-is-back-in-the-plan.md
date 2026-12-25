# The server track is back in the plan

## Context

Asked by the developer on 2026-12-24. They looked for the stats and the desktop pages in the plan, which they had asked for several times, and found them only under *Not in scope*. Build Spec v4 §11 had a server track running alongside the phone; the phase plan was taken out when the spec became `docs/SPEC.md` (task `00`), and no step took its place.

**Promise** — The plan shows the stats, the desktop pages and the diary as work to be done, and when.

**Acceptance**

- [x] The agent compares §8 to §11 of Build Spec v4 with `docs/SPEC.md` and the plan, and every part of the server track and what follows it has a step
- [x] The agent runs `node scripts/compile-record.mjs --check` and it exits 0
- [ ] The developer reads steps 20 to 26 in `docs/PLAN.md` and finds in them what they asked for, or adds what is missing

## Decisions

### 2026-12-24 · The server track runs alongside the phone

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

## What was done

Seven steps, `tasks/20` to `26`, written from Build Spec v4 §11 and `docs/SPEC.md` §7.2 and §8 to §10. No source changed.

- **Docs.** `docs/SPEC.md`: *Scope*, *Architecture* and the head of *Not verified yet* say what is in phase 1 now. `CLAUDE.md`, `README.md` and `docs/MLBAPI.md`: the lines that said the server and the stats are not. `CLAUDE.md` and `tasks/11` also say that the final run closes the phone track, which the cold reader found they did not.
- **Not found.** How the desktop pages were to look. The repository, its history and the Claude Code sessions kept on the developer's Mac hold no layout for them; the talks the developer remembers were held elsewhere. Task `21` waits for what they find.

Reviewed by: four read-only subagents of the session that did the work, one after another, each given `docs/reviewer.md`, the staged diff and this file; none had seen the work. The last three found nothing in it.
