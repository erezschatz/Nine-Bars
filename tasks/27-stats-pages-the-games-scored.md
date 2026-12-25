# Stats pages: the games scored

## Context

Asked for by the developer on 2026-12-25 (`tasks/games-scored-and-notes-are-in-the-plan.md`): on the desktop, the games they scored, to look at. The diary (task `26`) sums the games; no step showed the games themselves. It needs task `24`, which puts the games on the server, and neither `25` nor `26`. `docs/SPEC.md` §8, *The games scored*.

The page shows the game plainly; how it looks is settled in the design run (`tasks/29-stats-pages-the-design-run.md`).

A game's plays in order are the play-by-play view, which the plan lists as not in scope (D124). Whether this page takes that view into scope, and how much of it, is decided here before anything is built. A decision cannot supersede one line of another: superseding D124 drops all its *Not in scope* lines and reverses it, so the new decision states the server track again, with every line of D124 that still stands.

**Promise** — I open the desktop and find every game I scored, and can read any one of them again as I scored it.

**Acceptance**

- [ ] The agent writes, as a decision here, what of a game the page shows and what becomes of the play-by-play line of D124, the other lines of D124 kept
- [ ] Every game on the server is listed with its date, its teams and its final score, the newest first; an unfinished game is listed as unfinished
- [ ] A game opened from the list shows what was decided above, computed by the engine from the game's log; a test shows that nothing in `server/` decides what a play was
- [ ] A game corrected on the phone and sent again shows as corrected
- [ ] The developer opens a game they scored and finds it as they scored it
