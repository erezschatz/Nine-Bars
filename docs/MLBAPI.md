# MlbApi — the app the official-stats part replaces

MlbApi is the developer's existing web app for official MLB stats. It stays in use until
Nine Bars shows everything it shows. This file says how it works today, read from its
code (version 1.6.0, `~/dev/MlbApi` on the developer's machine) on 2026-12-19. Nothing
here is phase 1; it is the reference for the work after it (`docs/SPEC.md` §8–§10).

## What it shows

One page, opened in a browser.

- **Two team tables side by side.** Each has its own team picker (30 teams, searchable),
  so two teams can be compared.
- **A date picker**, one for the page. The date chooses whose roster is shown (the roster
  as of that day) and which season's stats are read (the date's year). It does not make
  the stats "as of" that date: the numbers are the season's, as they stand now.
- **"Show all players"**, one for the page. Off: the active roster, and only players with
  a shirt number. On: the full roster.
- For each team, a **hitting table** and a **pitching table**. Clicking a column heading
  sorts by it; clicking again reverses. A player's name links to his page on mlb.com.

Hitting columns: shirt number, name, bats, G, HR, BA, OBP, OPS, wOBA, RP/G, wRC+, wEO+,
WAR. Position players only (anyone whose roster position is not pitcher).

Pitching columns: shirt number, name, throws, IP/G, ERA, WHIP, K/9, K/BB, FIP, xFIP,
dERA, WAR.

## Where the numbers come from

All from `statsapi.mlb.com/api/v1`, fetched by the browser.

| What | Call |
|---|---|
| Roster | `teams/{id}/roster?language=en&date=YYYY-MM-DD&hydrate=person`, plus `&rosterType=fullRoster` when "show all" is on |
| A player's stats | `people/{id}/stats?stats=season&stats=sabermetrics&group=hitting` or `pitching`, `&season=YYYY`. One call per player. |
| League totals | `teams/stats?sportId=1&group=hitting`, once per page load |

The season line and the sabermetrics line come back as two lists and are merged into one
row per player. A player who changed teams during the season has several lines; the one
marked `numTeams` (his total) is taken.

## The calculated columns

These are the developer's own and are kept in Nine Bars as they are.

- **RP/G** = (runs + RBI − HR) ÷ games played.
- **RPPA** = (runs + RBI − HR) ÷ plate appearances. Not shown; an input to wEO+.
- **The league RPPA constant** = the same formula over the league totals: every team's
  runs, RBI, HR and plate appearances summed.
- **wEO+** = ((RPPA × 100 ÷ league RPPA constant) + wRC+) ÷ 2.
- **dERA** = defense-independent ERA, by the ten steps of the DIPS method
  (<https://en.wikipedia.org/wiki/Defense-independent_ERA>), from batters faced, HR,
  walks, intentional walks, strikeouts and hit batters, with the left-hander adjustment.
- **IP/G** = innings pitched ÷ games pitched.

The functions are in MlbApi's `src/utils.js` (`calcRpg`, `calcRppa`, `calcTofv`,
`calcdERA`) and `src/Store.js` (the league constant).

## What Nine Bars ports, changes and drops

| MlbApi | In Nine Bars |
|---|---|
| Two team tables side by side | Ported. |
| Team picker, date picker, "show all" | Ported. |
| Hitting and pitching columns, sortable | Ported; columns can also be added and removed. |
| RP/G, wEO+, dERA | Ported as they are. |
| IP/G only | Changed: pitchers also show games and innings. |
| Player name links to mlb.com | Ported. |
| The browser fetching each player | Dropped on purpose: the server fetches (`docs/SPEC.md` §10). |
| "All Teams" in the team picker | Not decided. It asks MLB for the roster of team `0`; whether that returns anything was not checked when this was written. |

MlbApi is retired when the team table in Nine Bars does everything in the *Ported* and
*Changed* rows.

## What it is built with

React 19, Vite, Jotai for state, `react-select` and `react-datepicker`. No server and no
store: every page load fetches everything again.
