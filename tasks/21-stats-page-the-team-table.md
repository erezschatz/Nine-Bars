# Stats page: the team table

## Context

From the server track of Build Spec v4 §11, put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It needs task `20` and none of the phone steps: it is useful for the podcast with no scored game.

The desktop page that replaces MlbApi (`docs/SPEC.md` §8, *Live official stats*; `docs/MLBAPI.md`, what is ported, changed and dropped). The calculated columns move to `stats/`.

The page shows its numbers plainly, readable and no more. How it looks is settled later, in the design run (`tasks/29-stats-pages-the-design-run.md`); nothing here waits for a layout (`tasks/games-scored-and-notes-are-in-the-plan.md`).

**Promise** — The commentator opens one page on the desktop and has both teams in front of them, with the columns they choose, and no longer needs MlbApi.

**Acceptance**

- [ ] Two teams side by side, each with its hitters and its pitchers, with the team and date pickers and "show all players"
- [ ] Every column of MlbApi, the calculated ones included; pitchers also show games and innings
- [ ] Any column sorts the table, and columns can be added and removed; the choice is still there the next day
- [ ] RP/G, wEO+ and dERA, in tests, give what MlbApi's own functions give for the same input
- [ ] The developer puts the page beside MlbApi for two teams and finds the same numbers
