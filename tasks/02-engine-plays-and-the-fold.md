# Engine: plays and the fold

## Context

Opened at the kickoff, 2026-12-19, by the developer. The heart of the project: the entry types and the fold of `docs/SPEC.md` §2 and §4, for a game with a fixed lineup. Substitutions and pitching changes are task `03`; validation at the seal and reconciliation are task `04`.

**Promise** — A game written down as a list of physical facts — the lineup, pitches, chips moved, outs — gives back the inning, the outs, the count, the bases, the score, who is at bat and what each plate appearance was, with nothing of that stored.

**Acceptance**

- [ ] The entry types of §2.1–§2.4 exist in `engine/src/` as written in the spec, or the spec is changed in the same commit
- [ ] A log that does not start with a lineup entry yields an issue and does not throw; a test shows it
- [ ] Walk, strikeout, K against ꓘ, and the dropped-third-strike and hit-by-pitch overrides of §2.7 are each derived by a test from pitches and advances alone
- [ ] `forceChain` is tested for all 8 base states against all 4 landing bases, and the runner held on third on a double is asserted as no advance
- [ ] A third out on the bases leaves the batting slot where it is, and the same batter leads off the next half with a fresh count; a test shows it
- [ ] A walk-off stops further advances and the prompt reads `end-game`; a nine-inning game with the home side ahead ends without a bottom of the ninth; tests show both
- [ ] A lineup with a DH and a lineup whose pitcher bats both fold, and the pitcher is right in both; a test shows it
- [ ] A baserunning entry on the pitch and one between pitches come back out of the log distinct; a test shows it
- [ ] The developer runs `npm test` on their machine and sees every engine test pass
