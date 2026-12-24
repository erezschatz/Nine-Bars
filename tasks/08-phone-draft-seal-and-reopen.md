# Phone: draft, seal and reopen

## Context

Opened at the kickoff, 2026-12-19, by the developer. The draft of `docs/SPEC.md` §3: the play being entered is a scratch space that may be illegal until it is sealed, and a sealed play can be reopened.

Left here by the review of task `07`: a third out made while two other runners stand on one base is refused at the seal until they are sorted out, though the half is over and their bases no longer matter (`engine/src/apply.ts`).

**Promise** — The scorer can sort a play out in any order, is told plainly when it cannot stand, and can take back the play just sealed with one tap.

**Acceptance**

- [ ] A draft may hold two chips on one base; sealing it is refused with one line naming the chip and the reason, and the draft stays open
- [ ] Undo inside the draft takes back the last gesture; tapping an outlined chip offers to undo that automatic advance, and the force chain is run again
- [ ] Sealing writes the play to the log, and the next batter derived by the fold comes to the plate
- [ ] "Reopen" pulls the play just sealed back into the draft with one tap, and sealing again replaces it
- [ ] The developer scores two full innings on their phone, reopens one play and rolls back one automatic advance, and sees the state right after each
