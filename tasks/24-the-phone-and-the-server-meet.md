# The phone and the server meet

## Context

Build Spec v4 §11: *once the scorer and the server both exist*. Put back in the plan by the developer on 2026-12-24 (`tasks/the-server-track-is-back-in-the-plan.md`). It needs tasks `09`, `10`, `20` and `23`. `docs/SPEC.md` §7.2 (sync) and §9 (the hover).

Left here by the review of task `09`: a team or a player kept by name has no MLB id, and `add` in `phone/src/store.ts` can only find a row by its id or make a new one. When the roster brings an id and the scorer says it is the one already kept, that row has to be given the id, or it is asked about every time.

**Promise** — A game scored on the phone is on the server, and the card shows who each player was that day.

**Acceptance**

- [ ] A finished game is sent whole, and sent again after a correction replaces the server's copy
- [ ] The phone pulls a game back from the server, but not while it has an open draft
- [ ] A game scored with no network is sent once there is one
- [ ] The lineup panel can be filled from MLB's roster for the game, and changed by hand
- [ ] The developer sees a player's pre-game stats on the phone during a game, with the network off
