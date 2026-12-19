# Engine: validation and reconciliation

## Context

Opened at the kickoff, 2026-12-19, by the developer. Corrections change an entry in place and the whole log is folded again, so validation is the safety mechanism (`docs/SPEC.md` §5).

**Promise** — The scorer can change an out in inning 2 into a run while sitting in inning 7, and is shown, in order, every later play that no longer makes sense, with nothing dropped or accepted silently.

**Acceptance**

- [ ] Each rejection of §5.1 (two chips on a base, a runner passing a runner, a fourth out, an advance from an empty base, an advance by a batter already out) names the chip and the reason in one line; a test for each
- [ ] The reducer returns `{ state, issues }` and never throws: a test feeds it entries that fit no state and asserts a result every time
- [ ] A test amends an early entry of a full game and asserts that innings, slots, pitchers and score after it are recomputed, with the expected list of issues in log order
- [ ] A game with issues reports itself as unreconciled; one whose issues are fixed reports itself as reconciled; a test shows both
- [ ] The developer runs `npm test` on their machine and sees every engine test pass
