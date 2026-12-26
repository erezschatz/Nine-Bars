# Phone: draft, seal and reopen

## Context

Opened at the kickoff, 2026-12-19, by the developer. The draft of `docs/SPEC.md` §3: the play being entered is a scratch space that may be illegal until it is sealed, and a sealed play can be reopened.

Left here by the review of task `07`: a third out made while two other runners stand on one base is refused at the seal until they are sorted out, though the half is over and their bases no longer matter (`engine/src/apply.ts`).

**Promise** — The scorer can sort a play out in any order, is told plainly when it cannot stand, and can take back the play just sealed with one tap.

**Acceptance**

- [x] A draft may hold two chips on one base; sealing it is refused with one line naming the chip and the reason, and the draft stays open
- [x] Undo inside the draft takes back the last gesture; tapping an outlined chip offers to undo that automatic advance, and the force chain is run again
- [x] Sealing writes the play to the log, and the next batter derived by the fold comes to the plate
- [x] "Reopen" pulls the play just sealed back into the draft with one tap, and sealing again replaces it
- [x] The developer scores two full innings on their phone, reopens one play and rolls back one automatic advance, and sees the state right after each

## Decisions

### 2026-12-24 · Reopen keeps what was tapped since, and makes it again

**Decision** — "Reopen" opens the last play with one tap, whatever has been tapped since. Those taps wait, and are made again when the play is sealed, each as long as it is about the same player. The rest are left out, and that is said (`docs/SPEC.md` §3.3).
**Rejected** — Leaving it to undo, which reaches the last play one tap at a time and takes the next batter's pitches with it. Dropping the pitches when the play is reopened. Keeping every tap, whoever it would now be about.
**Why** — The scorer notices a wrong play while the next batter is already up, and would have to remember his count. A chip is named by its base, so a tap kept for a base where another player now stands would move the wrong runner.

### 2026-12-24 · Reopen opens one play, and is its own way out

**Decision** — While a play is open again the button reads "cancel" and closes it as it was. Undo stops at the play's first tap. An older play is not reached this way.
**Rejected** — Reopening play after play, back through the game. Undo leaving the reopened play.
**Why** — The task asks for the play just sealed. Correcting any past entry needs the queue of `docs/SPEC.md` §5.2, since later plays may no longer make sense. If undo closed the play, the scorer could not take back its last tap, which is what reopening is for.

### 2026-12-24 · A runner is put back by sending him to the base he left

**Decision** — Rolling back an automatic advance is the gesture that exists already, a chip moved to a base. Tapping an outlined chip selects it, as before, and the line above the buttons becomes a button that does it. The chain is then read again for those ahead of him whom the same landing sent on, and for no one else.
**Rejected** — A gesture of its own. A menu on the chip. Rolling back at the tap alone. Running the chain again with him in it, which would send him straight off again.
**Why** — An outlined chip is also tapped to confirm it, to move it further and to put it out, so a tap can only offer. Dragging him back where he came from is what a scorer would try first.

### 2026-12-24 · Where the others stand does not matter after the third out

**Decision** — With the third out made, two runners on one base or one past another are no longer an issue, at the seal and in the queue alike. One who scored past another still is.
**Rejected** — Leaving it to the scorer to sort them out. Lifting it for the seal alone.
**Why** — The half is over and the bases are cleared, so nothing in the game depends on it. A run does. The seal and the queue are one check (§5.1).

### 2026-12-24 · An entry logged between plays is task 10's to carry through a reopened play

**Decision** — "Reopen" carries over the taps made since the last play, and no entry of another kind. Task `10`, which makes the first such entry, has it in its context.
**Rejected** — Building it now, against entries no one can make yet.
**Why** — Only sealing a play adds to the log today, so nothing can be lost, and whether a substitution waits, comes back or is said to be left out depends on how task `10` enters it.

### 2026-12-24 · Undo brings a cancelled correction back once

**Decision** — Undo right after "cancel" opens the play again with what was corrected in it. Closed again without another tap, it stays closed, and the next undo takes back a tap made before.
**Rejected** — Undo going straight to the tap before the play was opened. Undo opening the play after every "cancel".
**Why** — A mistaken tap on "cancel" lost the correction, and the undo that followed took away a good pitch as well. Opening it every time would leave no way back past it.

## Review · 2026-12-24 · the first round

A cold reader and a design reader read the change. All six findings are answered by it.

### Undo in a reopened play stopped short, and a pitch could reopen the wrong play

**Found** — `phone/src/game.ts`: where a play began was looked for in the games kept for undo. The pitch that sealed the play before, taps made again all at once, and a pitch that sealed two plays each left no game there. Each play now holds its own taps (`last`).

**Done when**

- [x] A reopened play whose first pitch sealed the play before it, undo repeatedly → no taps, 0-0, and the play before still sealed
- [x] A reopened play whose taps were made again → undo takes them back one at a time
- [x] A pitch that seals a reopened play and the finished one that waited, then reopen → the later of the two opens, and sealed again both are in the log
- [x] Undo right after that pitch → the one tap taken back
- [x] Undo with no taps left → nothing changes, and "cancel" gives the game as it was

**Not asked** — undo leaving the reopened play, or an older play.

### Putting a second runner back sent the first one off again

**Found** — `engine/src/draft.ts`, `putBack`: the chain left out only the runner put back now.

**Done when**

- [x] The bases loaded, the batter to any base, two or three runners put back in any order → each stands where he was put
- [x] A runner put back and moved on by hand, then another put back → the first stays where the hand left him
- [x] The batter goes on → the chain takes them along again

**Not asked** — a new gesture.

### A runner was offered the base he stood on

**Found** — `engine/src/draft.ts`, `result`: a runner settled by the batter's going on kept his outline and the offer.

**Done when**

- [x] The batter to first, the runner from first out, the batter to second, the runner on third tapped → no offer
- [x] A runner taken along twice → offered the base he last left

**Not asked** — taking back several advances in one tap.

### A pitch refused by the taps that waited said nothing

**Found** — `phone/src/App.tsx`, `make`: it gave the reason of the reopened play, which could stand.

**Done when**

- [x] A reopened play that can stand, waiting taps that cannot, a pitch → not taken, and the line says who is in the way
- [x] The same with the button → sealed, and the waiting taps are back

**Not asked** — repairing those taps.

### The offer to put a runner back hid why a seal was refused

**Found** — `phone/src/App.tsx`: the offer took the line's place as long as an outlined chip was selected.

**Done when**

- [x] An outlined chip selected, then a seal or a pitch refused → the reason is seen
- [x] An outlined chip tapped after that → the offer

**Not asked** — a second line, or a dialog.

## Review · 2026-12-24 · the second round

A fresh cold reader and a fresh design reader. Both found the first item; the cold reader the second. What the design reader found of entries logged between plays is answered by the decision above.

### Putting a runner back also moved runners who had to go in any case

**Found** — `engine/src/draft.ts`, `putBack`: every automatic advance was taken back and the chain run once, from where the batter stands now. A run forced in by the batter's landing on first was lost when he had gone on to second; a runner confirmed on his base no longer pushed the one ahead; an outline was lost.

**Done when**

- [x] The bases loaded, the batter to first and on to second, the runner from first put back on second → the runner from third is still home, the runner from second on third, outlined
- [x] The bases loaded, the batter to first, the runner from first confirmed on second, the runner from third put back → the runner from second stays on third, outlined
- [x] The same, and the runner from second put back → the runner from third goes back with him
- [x] A runner who did not have to go again when the batter went on, and another put back → he stays, outlined
- [x] The bases loaded, the batter to first, the runner from first put back → the two ahead go back with him
- [x] Runners put back in any order, or put back and moved on by hand → each stays where the scorer left him

**Not asked** — a new gesture, or taking back several advances in one tap.

### After a refusal, a tap on the runner already chosen gave no offer

**Found** — `phone/src/App.tsx`, `pick`: the tap took the reason away and the selection with it.

**Done when**

- [x] An outlined chip chosen, a seal or a pitch refused, the same chip tapped once → still chosen, and the offer is seen
- [x] A chosen chip tapped with no refusal showing → no longer chosen, as before

**Not asked** — a second line, or a dialog.

## Review · 2026-12-24 · the third round

The cold reader found nothing that breaks. The design reader found these two.

### Undo after "cancel" took back a different tap, and the correction was gone

**Found** — `phone/src/game.ts`, `reopen`: the play closed by "cancel" was held nowhere, so undo went to the tap before it was opened.

**Done when**

- [x] A play opened, corrected, cancelled, then undo → open again with its correction, the taps that waited untouched
- [x] Opened and cancelled → as it was, with everything tapped since
- [x] Cancelled again after that, then undo after undo → the start of the game

**Not asked** — a question before "cancel", a redo.

### Taps left out were not mentioned where the half ended on the bases

**Found** — `phone/src/App.tsx`, `noteOf`: the line that the batter leads off next time was looked at first.

**Done when**

- [x] Taps left out, and the ones kept end the half on the bases → the line says that taps were left out
- [x] The half ends on the bases with nothing left out → the line that the batter leads off next time, as before

**Not asked** — a list of the taps left out.

## Review · 2026-12-24 · the fourth round

The cold reader found the first; the design reader the second.

### Undo inside a play opened again by undo did not count as a tap

**Found** — `phone/src/game.ts`, `undo`: after a cancelled correction was brought back and one tap of it taken away, a second "cancel" lost the rest.

**Done when**

- [x] Corrected, cancelled, undo, undo once more, cancelled, undo → open with what was left of the correction, the taps that waited untouched
- [x] Corrected, cancelled, undo, cancelled with nothing between → closed, and undo goes on back through the game

**Not asked** — a redo, a question before "cancel".

### A pitch that sealed a reopened play was counted where taps had been left out

**Found** — `phone/src/game.ts`, `pitchToNext`: the pitch was put after the taps that were kept. It could go to the batter before its own, or seal his play without the out he had made.

**Done when**

- [x] The next batter's play loses its out → it stays open, the pitch is not taken, and the line says what to do
- [x] The next batter's single is left out → the ball after it is not counted for him
- [x] The taps left out and the pitch made again in order → the count there was
- [x] Every tap fits → the pitch is taken after them, also where it seals a second play
- [x] Undo after it → one tap back

**Not asked** — a list of the taps left out, or any change to which are kept.

## Review · 2026-12-24 · the fifth round

The cold reader found nothing that breaks. The design reader found this one.

### Putting a runner back could send another one home

**Found** — `engine/src/draft.ts`, `putBack`: who was ahead went by the base each runner started from. Where the scorer had moved one past another before the batter landed, the wrong one was asked again, and a run came in that no one had tapped.

**Done when**

- [x] Runners on first and second, the one from first sent to third, the batter to second, and the runner from first put back on third → the runner from second stays on third too, and the seal is refused
- [x] The same, and the runner from second put back on second → the runner from first is back on third
- [x] The same with the batter to third, the runner from first put back → the runner from second stays home
- [x] Every sequence of up to four taps (three with the bases loaded), from every set of occupied bases → no put-back sends another runner further round than he was, and where no runner was moved by hand the outcome is what it was

**Not asked** — refusing crossed runners inside a draft, a new gesture.

## What was done

The scorer can open the play just sealed again with one tap and put back a runner the machine moved. A half that is over is no longer held up by where the other runners stand. The refused seal, undo and the next batter coming up at the seal were built in task `07` and are unchanged.

- **Engine.** `engine/src/draft.ts`: a chip the chain moved can be sent back to the base he left, and `from` in the chips says which it is. `engine/src/apply.ts`: the third out and the runners' bases.
- **Phone.** `phone/src/game.ts`: `reopen`, the taps that wait, and undo inside a reopened play. `phone/src/App.tsx`: the "reopen" button, the offer to put a runner back, and the lines that say a play is open again or that taps were left out.
- **Docs.** `docs/SPEC.md` §3.3, §3.4, §4.6, §5.1, §6.1 and §6.3.
- **Tests.** `engine/test/draft.test.ts` (a runner put back), `engine/test/seal.test.ts` (after the third out), `phone/test/game.test.ts` (reopen), and `phone/test/crowding.test.ts` now also puts runners back.
- **Runs, by the agent on the Mac.** `pnpm test`: 235 pass, 0 fail. On an Android 17 emulator: with nothing sealed "reopen" said so; after a walk and a single, a tap on the runner offered to put him back on first, and doing so stood both there; the seal was refused with one line, and undo sent him on again. With the next batter at 1-1 the single was opened again, the runner sent to third and the play sealed, and the count was 1-1 still; opened once more and cancelled, the board was as before. After the first round: with an outlined runner tapped, a refused seal showed its reason in place of the offer, and tapping him again brought the offer back; two runners put back one after the other both stayed; and undo in a reopened play whose first pitch had sealed the one before went down to 0-0. After the second round: with the bases loaded, the batter on first and then second and the runner from first put back on second, the run stayed in; and after a refusal one tap on the chosen runner brought the offer back. After the third round: a correction cancelled by mistake came back with undo, and where a half ended on the bases with taps left out, the line said so. After the fourth round: with the next batter's play short of its out, a pitch sealed the reopened play, was not counted, and the line said to tap again. After the fifth round: a runner sent past another and then put back left the other where he was, and the seal was refused with the two on third. The buttons and the offer fit a screen 360dp wide.
- **On the phone, by the developer, 2026-12-26.** Two innings, a play reopened and a runner put back, on the build with task `09` in it: all as it should be.

Reviewed by: six read-only subagents of the session that did the work, one after another, each given `docs/reviewer.md`, the staged diff and this file, and six design readers, each given the staged diff and the *Context* above; none had seen the work. The sixth of each read the source as it is committed and found nothing that breaks.
