# Phone: the store

## Context

Opened at the kickoff, 2026-12-19, by the developer. The tables of `docs/SPEC.md` §7 on the phone: teams, players, games with their keys, entries and the saved draft. Sync is not phase 1.

Left here by the review of task `08`: "reopen" needs the taps of the last play, and while a play is open again the taps made since it wait in memory only (`last` and `reopened` in `phone/src/game.ts`). A store that saves the log and the draft alone would lose both when the app is killed.

**Promise** — A game survives the app being closed, killed or crashing, at any moment, and nothing the scorer entered is lost.

**Acceptance**

- [ ] The schema of §7 is created on first launch, with the MLB id columns present and empty
- [ ] Every sealed entry is written as a row, and the draft is written on every change
- [ ] On launch, an unfinished game is restored by folding its saved entries and its saved draft
- [ ] Creating a player or a team looks it up first; a new name close to an existing one asks whether it is the same, and never merges by itself
- [ ] A game records its own date, entered by the scorer, apart from the time it was scored
- [ ] The developer kills the app in the middle of a plate appearance on their phone, opens it again, and sees the same count, bases and draft
