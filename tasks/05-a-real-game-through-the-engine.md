# A real game through the engine

## Context

Opened at the kickoff, 2026-12-19, by the developer. A try, not a feature: one official MLB play-by-play is converted by hand-written code into a Nine Bars log and folded. If it works, real games become engine tests. The import as something the scorer uses is not phase 1 (`docs/SPEC.md` §8).

**Promise** — The developer knows whether the engine agrees with the official record of a real game, and where it does not.

**Acceptance**

- [ ] The agent saves one finished regular-season game's official play-by-play, as MLB's API returns it, as a test fixture
- [ ] A conversion under `engine/test/` turns that play-by-play into a log, and the task record lists every kind of play it could not convert, with the play quoted
- [ ] The folded log's line score (runs by half inning, and the final score) equals the official one, or the record says which half inning differs and why
- [ ] The record says whether MLB's runner movements map onto an advance with a cause, and names the cases that do not
- [ ] The developer reads the record and writes, as a decision in this file, whether real games are kept as engine tests
