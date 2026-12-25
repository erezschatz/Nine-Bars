# Phone: lineups, substitutions and notation

## Context

Opened at the kickoff, 2026-12-19, by the developer. The summoned panels of `docs/SPEC.md` §6.7 that phase 1 needs: the lineup before the first pitch, the plain substitution, the pitching change; and the two notations of §6.5.

Left here by the review of task `08`: "reopen" (`phone/src/game.ts`) opens the last play on the log as it stood before it, and carries over only the taps made since. A substitution or a pitching change logged after that play would be dropped without a word when it is sealed again. It has to come back after the play, or be counted in what the scorer is told was left out.

**Promise** — The scorer sets who is playing before the game, swaps a player or a pitcher when it happens, and sees each progression marked by shirt number or by position, as they prefer.

**Acceptance**

- [ ] A new game starts with a lineup panel: nine batting slots and a starting pitcher for each side, with a DH allowed, and it is saved as the log's first entry
- [ ] A substitution panel replaces the player in one batting slot; a pitching-change panel names the new pitcher; each is saved as its own entry at once
- [ ] A substitution or pitching change entered while a plate appearance is open is logged before that plate appearance
- [ ] A setting switches the notation between shirt number and position, and the board redraws from the same log
- [ ] The developer scores an inning on their phone with a pinch hitter and a pitching change in it, and sees the right batter at the plate and the right names after each

