# Phone: the board and the keypad

## Context

Opened at the kickoff, 2026-12-19, by the developer. The three-element surface of `docs/SPEC.md` §6: pitch keypad, persistent diamond, chip-to-OUT, with the live fold driving it. Nothing is saved yet; a game lives in memory with a lineup written in code.

**Promise** — The scorer taps pitches and moves chips on one board that never changes screens, and the count, the outs and the forced runners follow by themselves.

**Acceptance**

- [ ] Four balls put the batter on first and move the forced runners, with no outcome button; three strikes retire the batter; a foul with two strikes changes nothing
- [ ] Moving the batter's chip to a base applies the force chain, and each automatic advance is drawn outlined until the play is sealed
- [ ] Tapping a chip and then OUT retires that chip; OUT with no chip selected retires the batter
- [ ] "Next batter" and undo sit above the keypad, outside the thumb's reach arc, and the prompt reads "end inning" when the fold says the half is over
- [ ] A chip landing gives a light haptic; an automatic run gives a distinct double tick
- [ ] The developer plays three half innings on their phone, with a walk, a strikeout, a double with runners on and an out on the bases among them, and sees the board, count and outs right after each
