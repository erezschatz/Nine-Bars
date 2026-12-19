# Engine: substitutions and pitchers

## Context

Opened at the kickoff, 2026-12-19, by the developer. Every real game has pitching changes and usually a pinch hitter, and each play stores player ids, so a game scored without them stores wrong ids (`docs/SPEC.md` §2.1, §4.3). This step adds the plain swap and the pitching change to the fold, and the two separate tallies of §4.2.

It also settles the open question at the end of §2.2: whether an advance stores the runner's id.

**Promise** — When a player comes in for another, or a new pitcher takes over, everything after it is credited to the right player, and batters and pitchers are tallied separately.

**Acceptance**

- [ ] After a substitution entry, the batter derived for that slot is the incoming player; a test shows it
- [ ] A substitution for a player who is on base puts the incoming player on that base; a test shows it
- [ ] After a pitching-change entry, outs, strikeouts, walks, hits and runs go to the new pitcher, and those before it stay with the old one; a test shows it
- [ ] The batting tally and the pitching tally are two folds, and neither reads the other's result
- [ ] A substitution or pitching change naming a slot or side that does not exist yields an issue and does not throw; a test shows it
- [ ] A test amends the lineup entry of a folded game, one player swapped for another, and asserts what the fold then reports
- [ ] The open question in §2.2 is answered by a decision in this file, and the paragraph in the spec is replaced by the answer
- [ ] The developer runs `npm test` on their machine and sees every engine test pass
