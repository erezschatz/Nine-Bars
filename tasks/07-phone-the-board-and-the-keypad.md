# Phone: the board and the keypad

## Context

Opened at the kickoff, 2026-12-19, by the developer. The three-element surface of `docs/SPEC.md` §6: pitch keypad, persistent diamond, chip-to-OUT, with the live fold driving it. Nothing is saved yet; a game lives in memory with a lineup written in code.

**Promise** — The scorer taps pitches and moves chips on one board that never changes screens, and the count, the outs and the forced runners follow by themselves.

**Acceptance**

- [x] Four balls put the batter on first and move the forced runners, with no outcome button; three strikes retire the batter; a foul with two strikes changes nothing
- [x] Moving the batter's chip to a base applies the force chain, and each automatic advance is drawn outlined until the play is sealed
- [x] Tapping a chip and then OUT retires that chip; OUT with no chip selected retires the batter
- [x] "Next batter" and undo sit above the keypad, outside the thumb's reach arc, and the prompt reads "end inning" when the fold says the half is over
- [x] A chip landing gives a light haptic; an automatic run gives a distinct double tick
- [x] Every change is drawn as a chip moving on the same board; forced runners move one after another, lead runner first and batter last, in about 300ms in all; a tap during the cascade is taken
- [x] The developer plays three half innings on their phone, with a walk, a strikeout, a double with runners on and an out on the bases among them, and sees the board, count and outs right after each

## Decisions

### 2026-12-19 · State changes are shown as motion, forced runners in a staggered cascade

**Decision** — The board shows every change as a chip moving, and forced runners advance one after another in a cascade of about 300ms, lead runner first (`docs/SPEC.md` §6.3a). First set down in the design spec of June 2026; restored to the spec on 2026-12-19 on the developer's word, after the build specs had left it out.
**Rejected** — Redrawing the board in its new state. Moving all forced runners at once.
**Why** — The motion is what keeps the scorer the author of the play: they see that the others moved because of the chip they moved, so no confirmation is needed. That a tap is taken during a cascade is the agent's addition, so that motion cannot slow scoring down.

### 2026-12-23 · The draft is the scorer's gestures, and the engine reads them

**Decision** — The draft is a list of gestures (a pitch, a chip moved, a chip put out). `engine/src/draft.ts` reads it into entries, chips, outs, count and prompt, each time it is asked (`docs/SPEC.md` §3.4).
**Rejected** — The phone building the advances itself as the scorer taps. A draft that holds half-built entries and is edited in place.
**Why** — Which runner is forced and whether an out was a force are rules, and no rule lives in `phone/`. A list of gestures stores nothing derived, undo is dropping the last one, and the saved draft of task `09` is that list.

### 2026-12-23 · What a gesture does not say is read by default, not asked

**Decision** — The causes the taps leave open are read as `docs/SPEC.md` §3.4 lists them: a runner moving alone stole or was caught stealing; a runner forced to go and put out from his base was out on a force, and the batter then reached on a fielder's choice; any other batter who lands has a hit.
**Rejected** — Asking the scorer for the cause. Leaving a force out as `discretionary`, which would count a run that scores on the third out and call the batter's fielder's choice a single.
**Why** — There is no "in play" button and no out menu (§6.6), so the board has to be read. The plays read wrongly are fenced in §3.4. Some have the cause alone wrong. Others can have the score wrong: a runner caught just before a ball in play; a run in just before a ball in play that made the third out; and, as in any entry, a run in before a third out by a tag when the entry holds another out by the batter or on a force (§4.8). A walk-off on an error the batter goes all the way round on counts too many runs if he is moved straight home. The first two need a ball in play to have a gesture, which §6.6 rules out; the third needs an order between runners in the entry, which §4.8 leaves until a game needs it.

### 2026-12-23 · An out does not run the force chain again

**Decision** — The chain runs when the batter's chip lands, on the outs the draft has by then. An out put in later takes back that runner's automatic advance and no other. A runner sent to the base the chain gave him is confirmed there, and an out after that is not a force.
**Rejected** — Running the chain again at each out, so that both orders give one board.
**Why** — With the bases loaded and the runner from first forced at second, the runner from third has nearly always scored and the one from second is on third. Running the chain again would send both back in front of the scorer, who would have to move them again. The two orders differ on the board, before the seal. Confirming is the one way to say that a runner got there and was put out going on, which decides whether a run counts.

### 2026-12-23 · A pitch waits for the runners before it

**Decision** — While two runners stand on one base, or one has passed another, a pitch is not taken, and the note says who is in the way with the seal's own line. Everything else about legality is still checked only at the seal (`docs/SPEC.md` §3.1).
**Rejected** — Taking the pitch and refusing the seal later. Keeping the runners' entry open across the pitch.
**Why** — A pitch closes the runners' entry, so no later move could put it right, and the only way out was to undo everything since. No pitch is thrown with the runners like that. An entry left open across a pitch would no longer say which moves came before it. A pitch dropped without a word would leave the count one short, so it is said.

### 2026-12-24 · The app is light or dark as the phone is set

**Decision** — The app has a light and a dark set of colours and follows the phone's own setting, also when it changes while the app is open. The developer decided this.
**Rejected** — Dark always, which the agent had built without asking or recording it. Light always. A switch in the app.
**Why** — Games are scored by day and by night, and a dark screen is hard to read in sunlight. The phone already has the setting.

### 2026-12-24 · The next batter waits on deck, on the board

**Decision** — The batter who comes up next is a chip in a circle at the lower left of the board from the start of the at-bat, and goes to the plate at the seal. Tapping him, or dragging him to the plate, seals as "next batter" does. The engine says who he is (`onDeck` in `readDraft`).
**Rejected** — Leaving the plate empty with no one in sight until the seal, as it was. Bringing him to the plate as soon as the play looks over. Letting him be dragged straight to a base. A word beside the circle.
**Why** — The developer found that a batter who comes out of nowhere at a tap is not intuitive, and asked that he be seen waiting his turn. Whether the play is over only the scorer knows: the batter who landed on first may still go on. Two chips that could be the batter would leave a tap on a base with two meanings. A drag from the deck to a base would be a seal and a hit in one gesture, which no one asked for. Who is next depends on the third out and on the end of the game, which are rules.

### 2026-12-24 · A tap on home can mean "come up", not only "home run"

**Decision** — With no chip selected, a tap on home while no one stands at the plate, or once the half or the game has ended on the bases, calls for what comes next, as a tap on the batter on deck does. The first tap on home right after a tap that called for him does not move the batter; the note says a second one is a home run (`docs/SPEC.md` §6.6).
**Rejected** — Every such tap moving the batter home, as elsewhere. A first tap that only selects the batter on deck. Ignoring taps for a time after he comes up. Asking again after "next batter" too: the button is not a chip that is then sent somewhere, and a home run on the first pitch is tapped right after it.
**Why** — A chip is moved by tapping it and then where it goes, so the scorer who wants the next batter at the plate may tap him and then the plate. That read as a home run, and a tap on the empty plate sent home the batter who had just walked. After a third out on the bases it gave the batter still standing there a home run in a half that was over. Selecting him first would make a second tap necessary where one is enough. The price: a batter who lands and then scores in the same play has to be tapped before home.

### 2026-12-24 · The smallest screen is 360 by 740dp

**Decision** — The board is laid out, and tested, for a screen of at least 360 by 740dp.
**Rejected** — A layout that also keeps the chips apart on shorter phones.
**Why** — On a phone 640dp tall the chips on first and second would cover each other, and at 700dp they still would in some orders of tapping. The scorer's phone, a Pixel 10, is far taller, and the app has one user. A second layout would be built for no one.

### 2026-12-24 · A pitch after the play is over is the next batter's, and undo goes back past a seal

**Decision** — Once a plate appearance or a half is over, a pitch seals the play and is the next batter's first. "Next batter" stays for when something else comes first. Undo takes back one tap, whatever it did, a seal among them, back to the start of the game. This supersedes the part of *Undo and the refused seal come with the board* that left taking back a sealed play to task `08`; its other parts stand, and so do that task's boxes. The developer asked for both after playing on the phone.
**Rejected** — A seal by the button alone, as built first. A seal by itself as soon as the batter is out or on base. An undo that stops at the seal.
**Why** — The button was one more tap for every batter, and said nothing the next pitch does not say. A play sealed by itself would close the time in which runners are moved. A pitch tapped by mistake now seals a play, so undo has to reach past it.

### 2026-12-23 · Undo and the refused seal come with the board

**Decision** — This task builds undo of the last gesture, and a seal that is refused with the first of `sealIssues` and leaves the draft open. Rolling back one automatic advance and reopening a sealed play stay in task `08`, with its boxes.
**Rejected** — An undo button that does nothing until task `08`. A seal that writes whatever the draft holds.
**Why** — The board has the button, and three half innings cannot be played without taking back a wrong tap. A seal with no check would put plays in the log that the engine calls impossible.

### 2026-12-23 · A chip is dragged, or tapped and then its base

**Decision** — Both move a chip. With nothing selected a tap on a base is the batter's, as `OUT` is. `OUT` is on the board, in the corner on the thumb's side, and chips stand beside their bases.
**Rejected** — Dragging alone. Tapping alone. `OUT` as a fifth key of the keypad, next to `foul`.
**Why** — Dragging is what moving a chip looks like; tapping is one tap for a single, and `OUT` needs a selection by tap in any case. A chip on top of its base would hide the base from a tap.

### 2026-12-23 · A tick from `expo-haptics`, one for each gesture

**Decision** — `expo-haptics` gives the light tick, and two of them 120ms apart are the automatic run. A gesture that brings both a landing and an automatic run gives the run's. `expo-keep-awake` keeps the screen on, as §6.2 has it.
**Rejected** — React Native's `Vibration`. A tick for every chip of a cascade.
**Why** — `Vibration` sets a length and not a strength. Four ticks in 300ms are a buzz, in which the double tick could not be told apart.

## Review · 2026-12-23

The cold reader and the design reader read the change apart. Three findings are both readers', and are written once; the fourth and fifth are the cold reader's. Each is answered by this change. A chip dragged out and brought back, which the design reader named without a finding, now goes back to its spot.

### A run the force chain brought in cannot be put out

**Found** — `engine/src/draft.ts`, `putOut`: a chip at home was refused before an automatic advance was put back. With the bases loaded and the batter on first, the runner from third could not be put out; tapped the other way round, he could.

**Done when**

- [x] Bases loaded, batter to first, then the runner from third out → one out, no run, out from third with cause `forced`, a fielder's choice; the same as with the out tapped first
- [x] Bases loaded, batter to second, then the runner from second out → he is out from second with cause `discretionary`, his run is gone, the run from third stays, a double
- [x] Runner on second, batter to third, then the runner out → out, no run, a triple
- [x] Bases loaded, four balls, then the runner from third out → he is out, no run, a walk
- [x] A runner the scorer himself moved home, or a batter on a home run, then `OUT` → still not taken
- [x] A chip already out, then `OUT` → still not taken

**Not asked** — Rolling back an automatic advance by tapping it, or running the chain again (task `08`); a message for every gesture not taken.

### A force out after a dropped third strike lets a run count

**Found** — `engine/src/draft.ts`, `advances`: no out was read as a force once the count had ended the plate appearance, so with two out a run scored on a force out counted.

**Done when**

- [x] Two out, first and third, dropped third strike, batter to first, runner from third home, runner from first out from his base, in either order → third out, no run, a strikeout
- [x] Strike three with the batter out and a runner put out → still `caught`, two outs
- [x] Four balls, then a runner put out for the third out with a run forced in → the run still counts, and the out is no force
- [x] `docs/SPEC.md` §3.4 → its two lines agree on this case

**Not asked** — A check of when a dropped third strike is allowed; a cause picker.

### The board says the batter leads off next time when the game is over

**Found** — `batterStays` was set for `end-game` as well as for `end-inning`.

**Done when**

- [x] A winning run on the bases with the batter up → "end game", and no line about leading off
- [x] The last out of the game made on the bases with the batter up → the same
- [x] A third out on the bases with another half to come → "end inning" and the line, as before
- [x] In each case, the seal → writes the baserunning entry alone

**Not asked** — A final score or an end-of-game screen.

### A small drag of the batter's chip is a home run

**Found** — `phone/src/motion.ts`, `dropAt`: the batter's chip stands within reach of home, so a slip of the finger scored him.

**Done when**

- [x] The batter's chip at the plate let go 12 up, down, left or right of its resting place → he stays at the plate, and the draft is unchanged
- [x] The batter's chip let go over the home base itself → still a home run
- [x] A runner's chip from any base let go over home → still scores
- [x] The batter's chip let go over first, second, third or `OUT` → as before
- [x] A runner's chip let go near its own base → still goes back

**Not asked** — A confirmation for a home run; a different resting place for every chip.

### A chip put out vanishes when the seal follows quickly

**Found** — `phone/src/Board.tsx`: a chip out, or home on the scorer's own move, was dropped from the board at the seal, also in the middle of its way.

**Done when**

- [x] An out, or a strikeout, then the seal 80ms later → the chip is still seen travelling to `OUT` and fading, and the next batter comes up meanwhile
- [x] A run on the scorer's own move, then the seal 80ms later → the chip is still seen reaching home and fading
- [x] The same, sealed after the chip has gone → it does not appear again
- [x] A walk with the bases loaded sealed in mid-cascade → as before

**Not asked** — Holding the seal back until the motion ends.

## Review · 2026-12-23 · the second round

A fresh cold reader found the round above to hold, and made two findings; a fresh design reader made four. Each is answered by this change.

### A runner who came home before the next pitch loses his run when that pitch makes the third out

**Found** — `engine/src/draft.ts`: with no pitch between them, a run on a wild pitch and the ground out after it read as one play. §3.4 and a decision said the score was right.

**Done when**

- [x] Two out, runner on third, ball, runner home, and the next pitch is grounded out → §3.4 and a decision say that this score comes out wrong
- [x] Two out, first and third, ball, runner from third home, and the next pitch is a force out at second → the same
- [x] The same two plays with a pitch entered between → the run counts
- [x] Two out, runner on third, a ground ball with the runner crossing and the batter out at first, all one play → no run
- [x] Fewer than two out, batter out, runner from third home → the run counts
- [x] §3.4's fence and the decision → neither says the score is right in a play where it is not

**Not asked** — A cause picker; a "ball in play" button; an order between runners in the entry.

### A runner from second thrown out at home on a single is read as a force out, and a run can be lost

**Found** — `engine/src/draft.ts`: a runner the chain moved could not be sent to the base he was on, so an out on him was always read from where he began.

**Done when**

- [x] First and second, single, runner from second out at home, with the batter's chip moved first → sent to third and then put out, one out, not forced, and a single
- [x] Bases loaded, two out, the same play with the runner from third in → one run and a single
- [x] First and third, two out, single, runner from third in, runner from first tagged past second → one run and a single
- [x] First and third, two out, single, runner from third home, runner from first to third and then `OUT` → one run and a single, as before
- [x] Batter to first, then `OUT` for a runner put out at the base he was forced to → still `forced` and a fielder's choice, in either order
- [x] Bases loaded, batter to first, then the runner from third `OUT` → still a force, no run

**Not asked** — A cause picker or an out menu; rolling back an automatic advance by tapping it (task `08`).

### With two runs waiting at the plate, a tap on one chip selects another

**Found** — `phone/src/motion.ts`: chips at one place stood 24 or 28 apart, under tap areas 56 wide.

**Done when**

- [x] Bases loaded, batter to second, tap the middle of the runner from third's chip → that runner is selected, and `OUT` retires him
- [x] Bases loaded, batter to third → a tap on the middle of each of the three waiting chips selects that chip
- [x] Two chips on first, second or third → a tap on the middle of either selects it
- [x] One chip on each base → positions and tap areas as before

**Not asked** — a picker, a zoom, or a change to how a lone chip stands.

### The same force out gives a different score depending on tap order

**Found** — `engine/src/draft.ts`: an out put in after the batter lands leaves the other runners' automatic advances.

**Done when**

- [x] Bases loaded, a runner out and the batter to first, in either order → the spec states that the order matters and what each order means
- [x] Bases loaded, runner from third out and batter to first, either order → score 0, a fielder's choice
- [x] Bases loaded walk, then `OUT` on a runner → the runs the walk forced in still count
- [x] An advance the scorer made himself → never taken back by the chain

**Not asked** — an order between runners in the entry, or a question to the scorer.

### One stored entry without a good `seq` stops the game being scored

**Found** — `engine/src/draft.ts` read the last `seq` of the log with no check, where `sealIssues` had one.

**Done when**

- [x] A sealed log holding `null`, an entry with no `seq`, or one with `seq` 2.5 → `readDraft` does not throw, and the draft's entries get the whole number after the last good place
- [x] The same logs → a legal draft seals, and the bad entry stays the queue's one issue
- [x] The last place in a log → worked out once (`lastSeq` in `engine/src/fold.ts`), and used by both
- [x] A sound log → the same ids and seqs as before

**Not asked** — repairing or dropping the bad entry, or a shape check inside `phone/`.

### With two chips on one base, the chain moves only the trailing one

**Found** — `engine/src/draft.ts`, `pushForced`: the second chip on a base took the first one's place in the chain.

**Done when**

- [x] Runners on first and third, first moved to third, batter to third or home → both runners go home, lead runner first
- [x] Runners on first and second, first moved to second, batter to second → neither is left on second with the batter, and the runner from second ends no less far round than the runner from first
- [x] Two chips on a base the batter's landing does not reach → neither moves, and the seal still refuses with its line
- [x] One chip to a base → every row of the §4.4 table as before

**Not asked** — refusing the scorer's first move, or changing what the fold does with two chips on a base.

## Review · 2026-12-23 · the third round

A fresh cold reader and a fresh design reader found the rounds above to hold, and made the same two findings. Both are answered by this change.

### A confirmed runner loses his confirmation when the batter goes on to second

**Found** — `engine/src/draft.ts`, `startOf`: every automatic advance of a runner was taken back at an out, also one confirmed, or one made before the batter's last move. The out then read as a force, and a run could be lost.

**Done when**

- [x] First and third, two out: batter to 1, runner from third home, runner from first confirmed on second, batter to 2, runner from first `OUT` → third out, one run, a single, the out not `forced`
- [x] The same with no confirming tap → one run and a single
- [x] Bases loaded, two out: batter to 1, runner from second confirmed on third, batter to 2, runner from second `OUT` → he keeps `2→3 forced`, his out is from third and `discretionary`, and the run from third counts
- [x] The first case after a dropped third strike → one run, a strikeout
- [x] Runner from first `OUT` before the batter goes on to second, not confirmed → still `forced`, a fielder's choice, no run
- [x] Batter to 1 only, then an outlined runner `OUT` → still `forced`, in either order; sent to 3 instead → one advance, `1→3 discretionary`
- [x] Batter straight to 2, then an outlined runner `OUT` → still `discretionary`, a double
- [x] Undo of the confirming gesture → the runner is outlined again, and an out is again from where he stood before the chain

**Not asked** — A cause picker; an order between runners in the entry; a new gesture kind; rollback by tapping an outlined chip (task `08`).

### An outlined chip dragged onto its own base stays there, over the base

**Found** — `phone/src/Chip.tsx`, `phone/src/Board.tsx`: a drop that was taken was expected to give the chip a new place, and a confirmation gives none.

**Done when**

- [x] Outlined chip on first, second or third dragged onto its own base → filled, back at its resting place, and the base can be tapped
- [x] The same chip then moved on by a tap → goes round the bases
- [x] An outlined run at the plate dragged onto home → confirmed, and fades
- [x] A chip dragged to another base or to `OUT`, or a drag that is not taken → as before

**Not asked** — A new way to confirm; a change to resting places or drop distances.

## Review · 2026-12-23 · the fourth round

A fresh design reader and a fresh cold reader made one finding each. Both are answered by this change.

### A runner the chain brought home cannot be put out once the batter has gone on another base

**Found** — `engine/src/draft.ts`, `pushForced`: the third round's fix settled a runner at home too, so an out on him was written from home, which the fold refuses.

**Done when**

- [x] Bases loaded, none out: batter to first, batter to second, `OUT` on the runner from third → one out and the draft seals; his run does not count, the runner from second scores and the runner from first is on third, the same as with the out put in before the batter goes on
- [x] Bases loaded: four balls, batter to second, `OUT` on the runner from third → a walk with one out, and his run does not count
- [x] Runners on first and third: batter to second, batter to third, `OUT` on the runner from third → a double with one out, and his run does not count
- [x] Every draft of four moves and outs with the bases loaded → no advance from home
- [x] Runners on first and third: batter to first, batter to second, `OUT` on the runner from first → still an out from second, not a force
- [x] A runner home on the scorer's own move, or confirmed there, then `OUT` → still not taken

**Not asked** — a new gesture, a stored flag beside the gestures, a check in `phone/`, or a relaxed fold that accepts an advance from home.

### A run that crossed before a tag for the third out is lost in plays no fence names

**Found** — `docs/SPEC.md` §3.4 and §4.8, and a decision: each counted the plays with a wrong score, and left some out. The rule in `engine/src/apply.ts` is task `03`'s and is not changed.

**Done when**

- [x] One out, first and third, strike three, runner from third home, runner from first out → §4.8 says the run is lost, and that moving the runner home before strike three keeps it
- [x] One out, bases loaded, force out at second, runner from third in, runner from second tagged out → §4.8 says the run is lost
- [x] One out, first and third, ball, runner from third home, next pitch a fly out and the runner from first doubled off → fence (2) of §3.4 covers it
- [x] The same play with a pitch entered between the run and the fly ball → the run counts, as before
- [x] The strikeout play with none out → the run counts, as before
- [x] §3.4, §4.8 and the decision → each gives the rule, and none a number of plays that leaves these out

**Not asked** — An order between runners in the entry; a cause picker; a change to `thirdOutStopsRuns`.

## Review · 2026-12-23 · the fifth round

A fresh design reader and a fresh cold reader made one finding each. Both are answered by this change.

### A pitch closes a baserunning entry with two runners on one base, and the draft can never seal

**Found** — `engine/src/draft.ts`, `pitch`: the entry before the pitch was closed whatever the fold said of it, so no later move could put it right. The pitch is now not taken until the runners are sorted out.

**Done when**

- [x] Runners on first and second: ball, runner from first to second, a pitch → not taken, and the draft is unchanged
- [x] The same, then the runner from second to third, the pitch, the batter to first → it seals, with all three bases held
- [x] The same, but the runner from first put out, then the pitch, and later the runner from second put out → two outs, each its own chip's, and it seals
- [x] Runner from first moved past the runner on second, then a pitch → not taken
- [x] Two runners left on one base → the seal is still refused, naming both
- [x] Runner on first: ball, to second, called strike, batter to first → a baserunning entry with the steal, then the plate appearance, as before

**Not asked** — a baseball check in `phone/`, a new gesture kind, a general legality check before the seal.

### An error read as a home run can put a run too many on a walk-off

**Found** — `docs/SPEC.md` §3.4 and a decision said an error read as a hit is wrong in the cause alone.

**Done when**

- [x] Bottom of the ninth, tied, a runner on, the batter all the way round on an error and moved straight home → §3.4 and the decision say the score can come out wrong, and §3.4 how to enter it right
- [x] The same, the batter moved to first, the runner home, the batter home → one run
- [x] A real home run that ends the game → every runner scores, as before

**Not asked** — an error flag or a cause picker (§6.7), a change to the walk-off rule in `engine/src/apply.ts`, a question to the scorer.

## Review · 2026-12-23 · the sixth round

A fresh cold reader found nothing in the running program that breaks, and one disagreement in the spec; a fresh design reader made one finding. Both are answered by this change.

### A pitch the engine will not take is lost with nothing said

**Found** — `phone/src/App.tsx`: the pitch that waits for the runners, from the fifth round, gave no sign, so the count could end one short.

**Done when**

- [x] Runners on first and second, ball, the runner from first moved to second, ball → the count stays 1-0 and the note says which runners are in the way
- [x] The same with one runner moved past another → the note says who passed whom
- [x] The runner from second is then moved to third → the note clears, and the next ball is taken and makes it 2-0
- [x] A pitch after the plate appearance is over, or after a third out on the bases → still not taken, draft unchanged, and nothing said
- [x] A chip sent back, or a chip already out → still not taken, draft unchanged

**Not asked** — taking the pitch anyway, queueing it, a dialog, or a rule in `phone/` that works out why.

### §3.1 still says legality is checked only at the seal

**Found** — `docs/SPEC.md` §3.1 and §3.4 disagreed since the fifth round, and no decision recorded the change.

**Done when**

- [x] §3.1 and §3.4 read together → they agree that a pitch waits while the runners before it could not be sealed, and that everything else about legality is checked at the seal; a decision records it
- [x] Runners on first and second, ball, runner from first to second → the draft still holds both on second, and only a pitch is not taken
- [x] The same, then the seal → still refused, naming both
- [x] The batter landing where a runner stands, or two chips on third in the batter's own play → still held in the draft, and refused only at the seal

**Not asked** — any other check before the seal.

## Review · 2026-12-24 · the eighth round

The seventh round, by fresh readers, found nothing. After the light and dark looks were added, a fresh cold reader and a fresh design reader made the same finding, answered by this change.

### The spec says every mark has a contrast of 4.5, and the lines and the selected ring have not

**Found** — `phone/src/look.ts`, `docs/SPEC.md` §6.2: the diamond's lines and the outline of "next batter" were between 2.3 and 4.1, the ring of a selected chip under 2 against the chip it lay on, and `phone/test/look.test.ts` checked neither under a name that said it did.

**Done when**

- [x] The diamond's lines on the board, light and dark → at least 3 to 1, and §6.2 gives that number for thin lines
- [x] The outline of "next batter", against the button and round it, light and dark → the same
- [x] A filled chip that is selected → its ring is round the chip, not on it, and §6.2 says it is seen against the board
- [x] `line` set back to what it was → `phone/test/look.test.ts` fails
- [x] The name of the test → claims no more than the pairs it checks
- [x] Text, chip numbers, bases, `OUT`, the note and the ring against the board → still at least 4.5 to 1 in both looks

**Not asked** — A high-contrast look, a switch in the app, or a contrast check at run time.

## Review · 2026-12-24 · the ninth round

A fresh cold reader found nothing; a fresh design reader made one finding, answered by this change.

### On a phone about 640dp tall, two runners' chips cover each other

**Found** — `phone/src/motion.ts`: the diamond shrinks with the board, and the chips' distances from their bases do not. No smallest screen was written down.

**Done when**

- [x] The smallest supported screen → written in `docs/SPEC.md` §6.2 and decided, and the tests use the board it leaves
- [x] Boards of 412 by 460 and 360 by 330 → spots as before

**Not asked** — a second layout, scrolling, landscape, or a per-device setting.

## Review · 2026-12-24 · the tenth round

A fresh cold reader and a fresh design reader made the same finding, answered by this change.

### On the smallest supported screen, chips can still cover each other

**Found** — `docs/SPEC.md` §6.2 and the ninth round's decision: the size first named, 360 by 700dp, leaves a board 290dp high, where two chips on second and one on first stood 35dp apart. The tests looked at one place at a time.

**Done when**

- [x] The smallest board §6.2 names; every draft of up to three moves and outs, from every set of runners → no two visible chips closer than 48dp
- [x] A board of 412 by 460 → the same
- [x] §6.2, the decision and the tests → agree on one size, 360 by 740dp, a board 330dp high

**Not asked** — a second layout, scrolling, landscape, a per-device setting, or refusing the scorer's order of moves.

## Review · 2026-12-24 · the eleventh round

A fresh cold reader found the program to hold and the record's list of spec sections two short; a fresh design reader made four findings. All are answered by this change.

### The selected chip is read from the last redraw, the game is not

**Found** — `phone/src/App.tsx`: the game was held in a ref so that two taps before a redraw both count, and the selected chip was not.

**Done when**

- [x] Runner on first; tap his chip, then `OUT`, before a redraw → the gesture is his out, not the batter's
- [x] A chip selected; tap a pitch, then a base, before a redraw → the base is the batter's
- [x] No chip selected, tap `OUT` or a base → still the batter's
- [x] A dragged chip → still the chip that was dragged, whatever is selected

**Not asked** — a queue of taps, a state library, or blocking input until the redraw.

### Which count ends the turn is written again in the draft

**Found** — `engine/src/draft.ts` read three strikes and four balls out of the count in two places.

**Done when**

- [x] What a count ends → one function, `countEnds` in `engine/src/count.ts`, which the draft asks
- [x] Four balls, three strikes, a foul with two strikes, a dropped third strike → chips, outs and entries as before

**Not asked** — folding the older copies in `engine/src/apply.ts` and `engine/src/derive.ts` into it.

### "Off the board" is written in the board and again in its test

**Found** — `phone/test/crowding.test.ts` had its own copy of the rule in `phone/src/Board.tsx`.

**Done when**

- [x] The rule → one function, `isOff` in `phone/src/motion.ts`, which the board and the test both ask
- [x] A chip out, or home on the scorer's own move, and a run waiting at the plate → as before

**Not asked** — tests that render components.

### A chip dragged while it is fading in can stay half transparent

**Found** — `phone/src/Chip.tsx`: a drag stops the fade, and going back finished only the way.

**Done when**

- [x] A chip dragged during its fade and let go over nothing, or taken away by the system → goes back to its spot and to full view
- [x] A chip dragged to a base or to `OUT` → as before

**Not asked** — refusing touches during the fade.

### The record's list of changed spec sections leaves out §3.1 and §4.8

**Found** — the **Docs** line of *What was done*.

**Done when**

- [x] The Docs line, read against the diff of `docs/SPEC.md` → names every section the diff changes

**Not asked** — any change to the spec, the code or the tests.

## Review · 2026-12-24 · the twelfth round

A fresh cold reader found nothing; a fresh design reader made one finding, answered by this change.

### `countEnds` repeats what the fold and the derivations already ask of the count

**Found** — `engine/src/apply.ts` and `engine/src/derive.ts` each had their own test for three strikes and four balls, beside the new `countEnds`.

**Done when**

- [x] What a count ends a plate appearance with → written in `countEnds` alone; the draft, the fold's award, `isStrikeout`, `strikeoutKind` and `isWalk` ask it
- [x] A dropped third strike, and four balls with an `hbp` flag → the same results as before
- [x] A count that ends nothing, with no batter advance → still the "no result" issue

**Not asked** — a new result type, or any change to `countOf`.

## Review · 2026-12-24 · the developer's phone

The developer played on their phone and found the plays asked for in order, on a build from before this round's changes. They found two things in the way, answered by this change.

### "Next batter" has to be tapped for every batter

**Found** — `phone/src/game.ts`: a pitch after the plate appearance was over was not taken.

**Done when**

- [x] Four balls, then a pitch → the walk is sealed as "next batter" would seal it, and the pitch is the next batter's
- [x] A runner moved after the batter landed, then a pitch → the runner's move is in the play sealed
- [x] A third out, by the batter or on the bases, then a pitch → the other side's half opens with that pitch
- [x] A play that cannot stand, then a pitch → not sealed, the draft unchanged, and the note says why
- [x] The last play of the game, then a pitch → nothing happens

**Not asked** — a seal with no tap at all, or taking the button away.

### Undo stops at "next batter"

**Found** — `phone/src/game.ts`, `undo`: it emptied the draft and went no further.

**Done when**

- [x] "Next batter", then undo → the play is open again as it was
- [x] A pitch that sealed a play, then one undo → the pitch and the seal are both taken back
- [x] Undo again → the last gesture of that play is taken back, and it can be changed and sealed again
- [x] Undo, over and over → stops at the start of the game

**Not asked** — a redo; "reopen" of an earlier play and rolling back one automatic advance (task `08`); keeping the taps when the app is closed (task `09`).

## Review · 2026-12-24 · the fourteenth round

A fresh cold reader found the program to hold and two lines of the documents behind it; a fresh design reader made one finding of this change. All are answered by this change. The design reader made another of what was there before, in `engine/src/apply.ts`: a third out made while two other runners stand on one base cannot be sealed until they are sorted out, though the half is over. The line says so and the scorer can go on, so it is left for task `08`, whose subject is the draft that cannot stand.

### A refused move drops the selection, so the next tap moves the batter

**Found** — `phone/src/App.tsx`, `make`: the selection was cleared whether or not the gesture was taken.

**Done when**

- [x] Runner on second selected, first tapped (refused), then third tapped → the runner goes to third and the batter stays at the plate
- [x] A move or out that is taken → the selection is cleared, as before
- [x] A chip dragged somewhere it cannot go → it returns to its place, as before
- [x] A refused pitch → its line is shown, as before

**Not asked** — a second legality check in `phone/`, or a dialog.

### The documents do not name what the last round changed

**Found** — the **Docs** line of *What was done*, and the row for *Seal* in `docs/SPEC.md`.

**Done when**

- [x] The Docs line, read against the diff of `docs/SPEC.md` → names the opening of §3, §3.2 and §6.4 as well
- [x] The row for *Seal* and §3.2, read together → they agree on what seals a draft

**Not asked** — a new term, or a change to when the draft seals.

## Review · 2026-12-24 · the developer's phone, again

The developer ran the build with the pitch that seals, undo past a seal and the chip that stays selected, and found all three to work. They found one thing in the way, answered by this change.

### The next batter comes out of nowhere

**Found** — `phone/src/Board.tsx`: with the play over the plate was empty, and the next batter was drawn only once the play was sealed.

**Done when**

- [x] Any at-bat → the batter who comes up next stands in the circle at the lower left
- [x] The play is over and not sealed → he still waits there, and the runners can be moved
- [x] "Next batter", a pitch, a tap on him, or dragging him to the plate → he goes from the circle to the plate, and the one after him takes his place
- [x] He is tapped before the at-bat has a result → not sealed, and the line above the buttons says why
- [x] He is dragged to a base → he goes back to the circle
- [x] A third out, by the batter or on the bases → the other side's batter waits there
- [x] A play that ends the game → no one waits there
- [x] The smallest screen → he covers no base, chip or `OUT`

**Not asked** — a list of the batters after him, his name, or a play that seals itself.

## Review · 2026-12-24 · the sixteenth round

A fresh cold reader and a fresh design reader read the batter on deck. Both found the first item, the design reader the second. Both are answered by this change.

### The batter on deck, dragged to where a batter stands, went back to the circle

**Found** — `phone/src/motion.ts`, `dropAt`: at home only the base was a target, not the place beside it.

**Done when**

- [x] Let go where the batter stands, or up to 20 from there in any direction, on both boards → he comes to the plate; over home too
- [x] Let go near his circle → he goes back
- [x] The batter's own chip let go near where it stood → no home run, as before

**Not asked** — other distances for the bases.

### Tapping the batter on deck and then the plate was a home run

**Found** — `phone/src/App.tsx`, `sendTo`: a tap on home with no chip selected was always the batter's.

**Done when**

- [x] After ball four, the batter on deck and then home tapped → he is at the plate at 0-0, the runner on first, no run in, and the note says what home again would do
- [x] After ball four, the empty plate tapped → the same, and the batter who walked stays on first
- [x] The batter on deck tapped too early and refused, then home → no home run, and the note
- [x] Home tapped again, or tapped with the batter up and no call before it → a home run
- [x] A runner selected, then home → he scores

**Not asked** — a timer, a dialog or a new button.

## Review · 2026-12-24 · the seventeenth round

A fresh cold reader found nothing. A fresh design reader found one case, answered by this change.

### A tap on home was a home run after the half, or the game, ended on the bases

**Found** — `phone/src/App.tsx`, `tapTarget`: it asked only whether the plate was empty, and after an out or a run on the bases the batter still stands there.

**Done when**

- [x] The third out made on the bases, nothing selected, home tapped → sealed as "end inning" seals it, and no run is in
- [x] The winning run in on the bases, home tapped → sealed as "end game" seals it, with the score as it was
- [x] A third out on a runner, then first tapped → still the batter's
- [x] The batter's chip selected and then home → still his move
- [x] "Next batter", then home → a home run at once, and `docs/SPEC.md` §6.6 says so

**Not asked** — a refusal in the engine, or a dialog.

## What was done

The scorer has the board: the pitch keypad, the diamond with its chips, `OUT`, "next batter", undo and the next batter waiting on deck, all driven by the fold. The game lives in memory, with a lineup written in code.

- **Engine.** `engine/src/draft.ts` is new: `readDraft` and `addGesture`. `lastSeq` in `engine/src/fold.ts` is the last place in a log, which `sealIssues` worked out for itself before. `countEnds` in `engine/src/count.ts` says what a count ends, and `engine/src/apply.ts` and `engine/src/derive.ts` now ask it too. `slotAfter` in `engine/src/state.ts` is the slot that bats next, for the fold and for who is on deck.
- **Phone, no drawing.** `phone/src/game.ts` holds the sealed log, the draft and the game as it stood before each tap, and asks the engine. `phone/src/motion.ts` has where chips stand, the way they travel, the cascade's times, what is felt and where a dragged chip was dropped. `phone/src/practice-game.ts` is the lineup in code. `phone/src/look.ts` has the colours, light and dark, and `phone/src/useLook.ts` asks the phone which.
- **Phone, drawn.** `App.tsx` (the screen), `Board.tsx`, `Chip.tsx`, `Keypad.tsx`. The placeholder of task `06`, `first-fold.ts` and its test, is gone.
- **Dependencies.** `expo-haptics` and `expo-keep-awake`, each with its row in the *Stack* table.
- **Docs.** `docs/SPEC.md`: §3.4 (new), the opening of §3 and §3.2 on undo and the pitch that seals, §3.1 where a pitch waits for the runners, the words *Gesture*, *Seal* and *On deck*, §4.7, the fence of §4.8 on runs lost at the third out, and §6.1, §6.2 (with light and dark), §6.3, §6.4 and §6.6 where the board settles what they left open.
- **Tests.** `engine/test/draft-outs.test.ts` for the outs and the runs they stop, and `engine/test/draft.test.ts` for the rest, both on the helpers in `engine/test/gestures.ts`; the second has a sweep of every draft of three gestures over several boards that compares the chips with the fold. `phone/test/game.test.ts`, which plays three half innings; `phone/test/motion.test.ts`; `phone/test/look.test.ts`, the contrast of both sets of colours; `phone/test/crowding.test.ts`, that no draft brings two chips too close.
- **Runs, by the agent on the Mac.** `pnpm test`: 217 pass, 0 fail. On an Android 17 emulator, by taps and drags: a walk, a single by drag, a double with two on, undo, a strikeout with a foul at two strikes, a refused seal, an out with no chip selected, a runner put out for the third out with the prompt "end inning", and a walk with the bases loaded. A recording of that walk showed the lead runner going first and the batter last, over nine or ten frames at 30 a second. "Next batter" tapped 80ms after ball four was taken, and the board ended where the fold has it. After the review: with the bases loaded, the batter to first and then the runner from third put out gave one out; the batter's chip slipped 14dp or dragged out and back stayed at the plate; and a recording of an out sealed 80ms later showed the chip reach `OUT` and fade. A strikeout and a run sealed that quickly take the same path in the code and were not recorded. After the second round: with three runs waiting at the plate, a tap on the first or the middle one and then `OUT` retired that one; and with two out and the bases loaded, a single, the runner from second confirmed on third and then put out gave the third out with the run from third still in on the board. After the third round: an outlined runner dragged onto second, his own base, came to rest beside it, filled; a tap on second then moved the batter there; and, after an undo, the runner sent home by a tap went round by third. An outlined run dragged onto home left the board. After the fourth round: with the bases loaded, the batter to first and then second and the runner from third put out at home gave one out, and the seal was taken. After the fifth round: with two runners put on second, a pitch left the count as it was; with the lead runner moved to third it counted, and the seal was taken. After the sixth round: the pitch that waited put "the runner from first and the runner from second are both on second" above the buttons, and the line went when the lead runner was moved. With light and dark: the app started light; the phone switched to dark and back in the middle of a play, with a chip selected, changed the colours alone, the status bar's among them; and in light the system's three buttons could be read. After the eighth round, installed from a build of its own: a selected chip wore its ring outside, in both looks. With three system buttons, their bar kept its colour after a switch until the app was started again; with gestures there was nothing to keep. After the eleventh round: a runner's chip and then `OUT`, sent 20 to 60ms apart, put out the runner in eight tries of eight; with a chip selected, a pitch and then first moved the batter; and the next batter's chip, grabbed as it came in and let go over nothing, stood at the plate in full view. After the developer's phone round: a swing after ball four sealed the walk and stood as strike one on the next batter; undo opened the walk again, and did so after "next batter" too; a pitch after the third out opened the bottom half; and four undos went back from there, one tap each, to the at-bat of two batters before. After the fourteenth round: a runner on second, sent to first and then to third, went to third, and the batter stayed at the plate. With the batter on deck: he stood in his circle while the runner who walked was on first; a tap on him, a drag to the plate and a pitch each brought him up with the next one behind him; dragged to second he went back; a tap on him at 0-0 put the reason above the buttons; undo sent him back; and at the third out the other side's first batter stood there, and came up with the next pitch. After the sixteenth round: after a walk, a tap on the plate brought the next batter up, and so did a tap on him and then on the plate, with the runner still on first; home again was a home run; let go 17dp to the left of where a batter stands he came up; and a runner selected first still scored. After the seventeenth round: a runner out for the third out with the batter at the plate, and a tap on home opened the bottom half with no home run; "next batter" and then home was a home run. The emulator's vibration log showed one tick for a landing and two, about 115ms apart, for an automatic run; how they feel is not known.
- **On the phone, by the developer.** The plays of the last box looked right after each, on a build from before the last changes. On a later one the pitch that seals, undo past a seal and the chip that stays selected worked. On the build as committed, the developer found that the batter on deck makes "next batter" more obvious, and the rest right.

Reviewed by: a cold reader and a design reader, both read-only Claude subagents, new ones in each of eighteen rounds. The findings are answered above; the last round found nothing of this change's.
