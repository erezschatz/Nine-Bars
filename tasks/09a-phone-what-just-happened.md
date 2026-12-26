# Phone: what just happened

## Context

From the developer's run of tasks `08` and `09` on their phone, 2026-12-26. Everything worked. Three things did not feel right:

- With the next batter in the on-deck circle, he cannot be moved to first or put out; "next batter" has to be pressed first. It was on purpose (D114), and nobody had asked for more then.
- With the bases loaded and the batter on first, everyone moves up, and the developer could not find how to say that the runner at home is home. Nothing has to be said, his run is in; but nothing tells the scorer so. They dragged him until he vanished.
- "Everything just walks around in space": nothing says what happened. The score is nowhere on the screen.

The developer chose, from what the agent proposed, that the batter on deck can be dragged straight into play, and that the board shows the runs, the score and, in a line, what the last play was. How it looks in the end is the design run's (`tasks/10a-phone-the-design-run.md`).

**Promise** — I see what every play came to and what the score is, and I never have to wonder whether a run is in or press a button only to get the next batter going.

**Acceptance**

- [x] The batter on deck dragged to a base or to OUT seals the play and makes the move, in one tap for undo; where the play cannot stand, it says why and nothing changes
- [x] A runner the machine brought home is marked as in while his run counts, and a run that does not count is not
- [x] The score is on the board with the teams' names, the open play's runs included, and covers no chip on the smallest screen
- [x] The line above the buttons says what the play comes to, and after the seal what the last one was
- [x] The developer plays a bases-loaded single on their phone and then drags the batter on deck straight to first, and says whether it is clear what happened

## Decisions

### 2026-12-26 · The batter on deck can be dragged straight into play

**Decision** — The batter who comes up next is a chip in a circle at the lower left of the board from the start of the at-bat, and goes to the plate at the seal. The engine says who he is (`onDeck` in `readDraft`). Tapping him, or dragging him to the plate, seals as "next batter" does. Dragging him to a base or to `OUT` seals the play and makes the move his, taken back by one undo; home is always the plate, so a home run on the first pitch is not made this way.
**Rejected** — Leaving the plate empty with no one in sight until the seal. Bringing him to the plate as soon as the play looks over. Only "next batter" before a move, as it was. Selecting him with a tap and then tapping the base: a tap on him already brings him up, and the base after it is his. A word beside the circle.
**Why** — The developer asked for the drag on 2026-12-26. A pitch already seals and goes to the next batter in one tap, and a first pitch put in play was the one case that took a tap more. The rest is as D114 had it: whether the play is over only the scorer knows, so he does not come up by himself.
Supersedes: D114

### 2026-12-26 · A run the machine brought in stays by the plate, and is said to be in

**Decision** — The chip still waits outlined beside the plate until the seal, with "in" beside it while the run counts.
**Rejected** — Taking the chip off the board at once, as for a runner the scorer sends home. Asking the scorer to confirm the run.
**Why** — A runner forced home can be thrown out at the plate, and the scorer has to have a chip to put out. The developer could not tell that nothing was left to do, so that is what is shown. The agent proposed it, and the developer chose it.

### 2026-12-26 · The score stands in the board's corner, not in the strip

**Decision** — The two teams and their runs are at the top left of the board, the visitors first, with the runs of the play still open.
**Rejected** — The score in the strip at the top, as two numbers. The score of the sealed plays only.
**Why** — "3-2" beside the count reads as a count. The strip's outs already are those of the open play, and a score that lagged behind them would leave the scorer wondering again whether the run is in. The agent's choice; the design run may move it.

## Review · 2026-12-26

A cold reader and a design reader read the change. Both found the first; the design reader the second.

### "Strikeout" hid an out that was another runner's

**Found** — `phone/src/words.ts`, `playWords`: the one out of a strikeout was taken to be the batter's. After a dropped third strike he can be safe and a runner out, and that is a rule the phone does not know.

**Done when**

- [x] A dropped third strike, the batter safe and a runner out on the play, or caught stealing earlier in the turn → the line says there was an out besides, before and after the seal
- [x] A plain strikeout, the batter out alone, the batter and a runner out → as before
- [x] Whether the batter himself is out → the engine's to say (`batterOut`)

**Not asked** — a result of its own for the dropped third strike; the names of those put out.

### The drag from a reopened play gave a batter a turn that was discarded

**Found** — `phone/src/game.ts`, `fromDeck`: where the taps that waited had ended the half on the bases, the move was added to them, and a runner caught stealing became a fielder's choice.

**Done when**

- [x] Reopened play, a ball and a caught stealing for the third out waiting, the batter on deck dragged to any base or OUT → the play is sealed, those taps are as they were, and he leads off next time
- [x] Reopened play, two balls or a steal waiting → he goes, with his count
- [x] The third out made on the bases with no play reopened, then the other side's batter dragged → he goes, in his own half

**Not asked** — a change to what the engine makes of a move after a third out on the bases.

## What was done

The board says what happened, and the next batter can go straight into play.

- **Engine.** `engine/src/draft.ts`: `readDraft` also gives the score with the draft's runs, what the play comes to (`play`: the batter, the result, the outs and whether the batter is one of them, who scored) and, for each chip, whether its run is in. All of it is the fold's and `deriveResult`'s; no rule is new.
- **Phone.** `phone/src/game.ts`: `fromDeck`, `lastPlay`, and one `forNext` for the pitch and the drag that seal. `phone/src/words.ts` is new and has the line above the buttons, moved out of `phone/src/Scorer.tsx`. `phone/src/Board.tsx` and `phone/src/motion.ts`: the score in its corner and the drop from the deck. `phone/src/Chip.tsx`: "in". `phone/src/App.tsx` hands the teams' names to the board.
- **Docs.** `docs/SPEC.md` §3.2, §3.4, §6.1, §6.3 and §6.4.
- **Tests.** `phone/test/deck.test.ts` (new), `engine/test/draft.test.ts`, `phone/test/motion.test.ts`.
- **Also here.** The developer's boxes of tasks `08` and `09` are ticked, with what they saw.
- **Runs, by the agent on the Mac.** `pnpm test`: 267 pass, 0 fail. On an Android 17 emulator: with the bases loaded by three walks, the batter tapped to first; 12 stood by the plate with "in", the score went to 1, and the line said "8 single, 12 scored". The batter on deck dragged to first made it "31 single, 27 scored" and 2, and one undo went back to the single before; dragged to OUT he was out, and dragged to the plate he stood there with the last play said. Dragged while another batted, he went back, and the line said who is still at bat. Seen in light and in dark.
- **On the phone, by the developer, 2026-12-26.** Tested on the build as committed: all of it works.

Reviewed by: two read-only subagents of the session that did the work, one after the other, each given `docs/reviewer.md`, the staged diff and this file, and two design readers, each given the staged diff and the *Context* above; none had seen the work. The second of each read the source as it is committed and found nothing that breaks.
