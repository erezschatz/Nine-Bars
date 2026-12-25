# Server: pre-game stats

## Context

From the server track of Build Spec v4 §11, put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It needs tasks `20` and `22`. `docs/SPEC.md` §9: a player's official numbers as they stood before the game being scored.

**Promise** — For any game the scorer sets up, the server knows what each player was before it, and never gives away what happened in it.

**Acceptance**

- [ ] For a player and a game date, the server gives his line through the day before, never that day or later
- [ ] On opening day it gives last season's line, labelled so; for a playoff game, the final regular-season line
- [ ] Asked again for the same player and date, it answers from its own table with MLB out of reach
- [ ] The saved wRC+, wOBA and WAR of task `22` come with it, where there are any
- [ ] The developer asks for a player they know on a date in the 2026 season and finds the line right
