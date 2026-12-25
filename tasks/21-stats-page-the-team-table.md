# Stats page: the team table

## Context

From the server track of Build Spec v4 §11, put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It needs task `20` and none of the phone steps: it is useful for the podcast with no scored game.

The desktop page that replaces MlbApi (`docs/SPEC.md` §8, *Live official stats*; `docs/MLBAPI.md`, what is ported, changed and dropped). The calculated columns move to `stats/`.

The page shows its numbers plainly, readable and no more. How it looks is settled later, in the design run (`tasks/29-stats-pages-the-design-run.md`); nothing here waits for a layout (`tasks/games-scored-and-notes-are-in-the-plan.md`).

Asked by the developer on 2026-12-25: the table is for whatever date they are talking about, not only for today. A team's numbers for a past date are the same question as a player's numbers before a game (`docs/SPEC.md` §9), asked for every player of the team.

**Promise** — The commentator opens one page on the desktop and has both teams in front of them, with the columns they choose, and no longer needs MlbApi.

**Acceptance**

- [ ] Two teams side by side, each with its hitters and its pitchers, with the team and date pickers and "show all players"
- [ ] With a past date picked, each player's line is as it stood through that date, by the lookup of §9; wRC+, wOBA and WAR are those saved for that date where the daily capture (task `22`) has them, and are shown as missing where it has none
- [ ] Every column of MlbApi, the calculated ones included; pitchers also show games and innings
- [ ] Any column sorts the table, and columns can be added and removed; the choice is still there the next day
- [ ] RP/G, wEO+ and dERA, in tests, give what MlbApi's own functions give for the same input
- [ ] The developer puts the page beside MlbApi for two teams and finds the same numbers

## Decisions

### 2026-12-25 · A past date on the team table is answered as pre-game stats are

**Decision** — With a past date picked, the team table asks, for each player of the team, what §9 asks for one player before a game: MLB's line over a date range for the counting and rate stats, and the daily capture's row for wRC+, wOBA and WAR. Today's date is the live pull, as before.
**Rejected** — The live pull alone, as MlbApi has it, which shows today's numbers whatever date is meant. A second way of asking by date, kept for the table only.
**Why** — The developer asked for it on 2026-12-25: they talk about a team as of a date, and one lookup answers both the card and the table. The cost: wRC+, wOBA and WAR exist only for days the capture ran, so the table has them from the day task `22` is running, which the developer aims to have by opening day.
