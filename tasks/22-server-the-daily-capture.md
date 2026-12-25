# Server: the daily capture

## Context

From the server track of Build Spec v4 §11, put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It needs task `20`. `docs/SPEC.md` §9.2: MLB gives wRC+, wOBA and WAR only as they are today, so a day not saved is lost. The developer notes that the season is months away; it has to run by opening day, not before.

**Promise** — From opening day on, the numbers MLB does not keep are kept.

**Acceptance**

- [ ] The job runs once a day at the hour of §9.2 and stamps its rows with the US date that just finished
- [ ] Run twice on one day, or on a day when nothing changed, it adds no row
- [ ] Asked for a game's date, the server gives the latest row before it and never a later one
- [ ] A run that fails says so where the developer will see it, and the next one is not stopped by it
- [ ] The developer runs the job by hand and finds a known player's numbers in the table
