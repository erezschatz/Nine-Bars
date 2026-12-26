# Phone: the store

## Context

Opened at the kickoff, 2026-12-19, by the developer. The tables of `docs/SPEC.md` §7 on the phone: teams, players, games with their keys, entries and the saved draft. Sync is not phase 1.

Left here by the review of task `08`: "reopen" needs the taps of the last play, and while a play is open again the taps made since it wait in memory only (`last` and `reopened` in `phone/src/game.ts`). A store that saves the log and the draft alone would lose both when the app is killed.

**Promise** — A game survives the app being closed, killed or crashing, at any moment, and nothing the scorer entered is lost.

**Acceptance**

- [x] The schema of §7 is created on first launch, with the MLB id columns present and empty
- [x] Every sealed entry is written as a row, and the draft is written on every change
- [x] On launch, an unfinished game is restored by folding its saved entries and its saved draft
- [x] Creating a player or a team looks it up first; a new name close to an existing one asks whether it is the same, and never merges by itself
- [x] A game records its own date, entered by the scorer, apart from the time it was scored
- [x] The developer kills the app in the middle of a plate appearance on their phone, opens it again, and sees the same count, bases and draft

The box on players and teams: for a team it is what the app does; for a player it is what the store does, tested, and the panel that asks the scorer is task `10`'s, which makes the first player.

## Decisions

### 2026-12-24 · The taps of every sealed play are kept, not only the draft's

**Decision** — The draft row holds, beside the draft, the taps each sealed play was made of, and those of a play that is open again. Taps that do not make what the log holds are not used.
**Rejected** — The log and the draft alone, as §7 had it. The game as it stood before every tap. A list of all taps as the truth, with the log worked out from it.
**Why** — With the log and the draft alone, "reopen" and undo would stop working whenever the app was killed, and a half-made correction would be lost. The game before every tap is many copies of the same thing. The log has to stay the truth, since entries are corrected in place and sent to the server. A full game's taps are about 17 kB. What this leaves out, and undo brings back only while the app runs: a correction closed by "cancel", and the taps left out when a play was sealed again, which the scorer was told to tap again.

### 2026-12-24 · expo-sqlite, called so that it is done when it returns

**Decision** — The phone's SQLite is `expo-sqlite`, by its synchronous calls, with each commit written through to the disk (`synchronous = FULL`).
**Rejected** — Its asynchronous calls. SQLite's own default for a write-ahead log, which can lose the last commits when the power goes.
**Why** — A tap that waits to be saved is one that a crash can lose, and saves in the air can overtake one another. At the end of a full game a save took less than 0.3 ms on the Mac.

### 2026-12-24 · A screen for the games and a new one's details

**Decision** — A plain screen with the date, the two teams and the games kept. At launch the game touched last is opened without it, unless that one is over or cannot be read. "games" on the board and the phone's "back" lead to it. "games" stands at the end of the status strip, which §6.1 had as never interactive; the inning, the outs and the count still are not.
**Rejected** — Starting a game with no details and asking later. A date filled in from the clock. Looking at launch for an older game that is not over.
**Why** — A game cannot be a row without its date and its teams, and games are scored a day or two late, so a date from the clock would often be wrong and look right. Whoever went to a later game did so on purpose, and the older one is in the list. How the screen looks is looked at with the rest in task `10a`.

## Review · 2026-12-24 · the first round

By a cold reader and a design reader. Both found the first item; the design reader the second and third; the cold reader the fourth and fifth.

### Leaving the board after a failed save dropped the taps not saved

**Found** — `phone/src/Scorer.tsx`: "games" and "back" let the game in memory go without trying again.

**Done when**

- [x] A save fails, then "games" or "back" once saving works again → the game has every tap
- [x] Saving still fails → the board stays, and says that it is not saved, also after a chip was tapped
- [x] No save has failed → the list at once

**Not asked** — a queue, a timer, a question on every leave.

### One row that could not be read stopped the app from opening

**Found** — `phone/src/store.ts`, `App.tsx`: the draft row was taken to have the shape of today, and nothing caught a throw at launch.

**Done when**

- [x] The draft row is empty, cut short or of another shape → the game opens from its log with an empty draft
- [x] An entry is not JSON → the app opens on the list, the other games open, this one says why it does not, and its rows are as they were

**Not asked** — a migration, a repair screen.

### The count of taps left out was lost when the app was killed with the play open again

**Found** — `phone/src/saved.ts`: the count kept was that of the open play, which has none.

**Done when**

- [x] Taps left out, the play opened again, the app killed, then "cancel" → the line about them, as without the kill

**Not asked** — keeping the taps themselves.

### After a restart undo does not bring back a cancelled correction

**Found** — §3.3 promised it without exception, and the taps kept do not hold it.

**Done when**

- [x] §3.3 and the decision on the taps kept, read for a correction cancelled or taps left out before a restart → both say that the restart ends it
- [x] Brought back by undo before the kill, then "cancel" → closed, and undo goes on back through the game

**Not asked** — keeping the game as it stood before every tap, a redo.

### The spec had the strip as never interactive

**Found** — `docs/SPEC.md` §6.1 said so, and §6.8 and the board have "games" in it.

**Done when**

- [x] §6.1 read beside the board → both have "games" as the one thing tapped there

**Not asked** — a redesign of the strip.

## Review · 2026-12-24 · the second round

By a fresh cold reader and a fresh design reader. Both found the first item; the cold reader the second; the design reader the rest. That the app opens on the game touched last only, and that a name already kept cannot yet be given an MLB id, are answered by the decision above and in task `24`'s context.

### On a full disk the reason given was "cannot rollback"

**Found** — `phone/src/store.ts`, `together`: SQLite undoes the transaction by itself when the disk is full, and the second undoing failed in place of the first error.

**Done when**

- [x] The disk is full while saving → SQLite's own reason, and once there is room every tap is saved
- [x] A failure with the transaction still open → rolled back, with its own reason

**Not asked** — a check of free space, a retry on a timer.

### "Not saved" could be hidden by an offer or a refusal

**Found** — `phone/src/Scorer.tsx`, `leave`: the board stayed, and the line went on saying something else.

**Done when**

- [x] A save failed, an outlined runner tapped or a seal refused, then "games" while saving still fails → the line says that the game is not saved
- [x] No save failed → the offer or the refusal, as before

**Not asked** — a second line, a dialog.

### An entry that is JSON but no entry was opened without a word

**Found** — `phone/src/store.ts`, `open`: only what was not JSON stopped the game.

**Done when**

- [x] A payload `{}` or `null`, or a kind the engine does not know → the game does not open, and its rows are as they were
- [x] A sound game → opens as before

**Not asked** — a second shape check: the engine's is asked. It now names an unknown kind itself, which the fold did after it.

### An entry logged between others could not be saved, or lost its id to a play

**Found** — `phone/src/store.ts`, `writeLog`, and `phone/src/game.ts`, `seal`: both took an entry's place as fixed. Nothing makes such an entry before task `10`.

**Done when**

- [x] An entry put in before others, or taken out → saved, the others with their ids and new places
- [x] A play sealed again with one entry more, another entry logged after it → the added one has an id of its own

**Not asked** — substitutions.

## Review · 2026-12-24 · the third round

The cold reader found nothing that breaks. The design reader found these two.

### A close name was not asked about where two small differences met

**Found** — `phone/src/names.ts`, `close`: a word could be missing or misspelt, but not both, and "Jr." was taken for the last name.

**Done when**

- [x] "New York Yankees" kept, "Yankes" entered → asked about
- [x] "Vladimir Guerrero Jr." kept, "Vlad Guerrero", "V. Guerrero" or "Vladimir Guerero" looked up → found
- [x] Mets and Reds, Red Sox and White Sox, the two New York teams → not asked about, as before

**Not asked** — nicknames, a matching library, any merging.

### "Not saved" gave way to a refusal or an offer

**Found** — `phone/src/Scorer.tsx`: while the scorer went on tapping, the line above the buttons could say something else, and nothing on the screen said that the game was not saved.

**Done when**

- [x] A save failed, then a seal refused or an outlined runner tapped → both can be read: the refusal or the offer on the line, and "not saved" where "games" stood
- [x] A tap is saved → "games" again

**Not asked** — a timer, a dialog.

## Review · 2026-12-24 · the fourth round

The cold reader found the first; the design reader the other two.

### Two letters swapped made a new team without a question

**Found** — `phone/src/names.ts`, `distance`: a swap counted as two slips, and a word of four to seven letters is allowed one.

**Done when**

- [x] "New York Yankees" kept, "Yankese" or "Yanekes" entered; "Boston Braves" kept, "Barves" entered → asked about
- [x] "Aaron Judge" kept, "Jugde" or "A. Jugde" looked up → found
- [x] The names that are not to be asked about → not asked about, as before

**Not asked** — a matching library, looser matching of short words.

### A saved tap that is no gesture was let through, and the board could not be drawn

**Found** — `phone/src/saved.ts`, `draftFrom`: a tap was looked at for its `kind` alone.

**Done when**

- [x] A draft with a move to no base, an unknown kind, a chip that is no runner or an unknown pitch → the game opens from its log, with none of it
- [x] The same in a play that is open again → the play stands as it was sealed

**Not asked** — a repair of the row, a version in it.

### An entry that only moved was stamped as corrected

**Found** — `phone/src/store.ts`, `writeLog`.

**Done when**

- [x] An entry put in before others → they move, and `amended_at` stays empty
- [x] An entry whose payload changes → `amended_at` is set, as before

**Not asked** — a history of corrections.

## Review · 2026-12-24 · the fifth round

The cold reader found the first; the design reader the others.

### A name written as one word was not asked about where more was left out

**Found** — `phone/src/names.ts`, `close`: words were compared one to one.

**Done when**

- [x] "Toronto Blue Jays" kept, "Bluejays" entered; the same with "Redsox" and "Whitesox" → asked about
- [x] "Elly De La Cruz" kept, "Delacruz" or "E. Delacruz" looked up → found
- [x] The thirty teams, by their whole names → no two asked about; by their nicknames → only where a letter apart: "Rays" and the Blue Jays, "Angels" and the Los Angeles Dodgers

**Not asked** — nicknames, a matching library.

### "Yes" tapped by mistake for the second team was a dead end

**Found** — `phone/src/new-game.ts`: the answer made the two teams the same, and the question did not come back.

**Done when**

- [x] A name close only to the team on the other side → not asked about, and the game starts, whichever side it is
- [x] The same name on both sides → "the two teams are the same", as before

**Not asked** — changing the teams of a game that has started.

### A store that could not be opened took the app down without a word

**Found** — `phone/src/App.tsx`: nothing caught it.

**Done when**

- [x] The file is no database, or the tables cannot be made → a line that says so and why, with "try again", and the file as it was

**Not asked** — a repair, a backup.

### A new kind of gesture could be left out of the check on stored taps

**Found** — `engine/src/shape.ts`, `isGesture`: it named the kinds by itself.

**Done when**

- [x] A kind added to `Gesture` and not to the check → the type check fails there

**Not asked** — a version in the draft row.

## Review · 2026-12-24 · the sixth round

The design reader found nothing that breaks. The cold reader found these two.

### Whether a close name was asked about depended on which was kept first

**Found** — `phone/src/names.ts`, `close`: of two names with as many words, only the first was looked for in the second.

**Done when**

- [x] "Arizona Diamondbacks" kept, "Diamond Backs" entered; "Pete Crow-Armstrong" kept, "Crow Armstrong" looked up → asked about, or found
- [x] Any two names of the tests → the same answer either way round

**Not asked** — nicknames, a matching library.

### The decision on the games screen had what was chosen under "Rejected"

**Found** — in this file: opening on the game touched last stood after what was rejected.

**Done when**

- [x] The decision read here and compiled → the choice is under **Decision**, an older game under **Rejected**

**Not asked** — a change to how the app opens.

## What was done

A game is kept on the phone as it is scored, and opened again as it stood.

- **The store** (`phone/src/store.ts`): the five tables of §7, and saving, listing and opening games. It is handed its database, so the tests run it on Node's SQLite and the app on `expo-sqlite` (`database.ts`).
- **A game that could not be saved** is held, tried again, and not left before it is saved (`keeper.ts`).
- **What is kept beside the log** (`saved.ts`), and undo from it (`stepBack` in `game.ts`). Entries get their ids at the seal (`ids.ts`), and keep them when a play is sealed again.
- **The engine** (`shape.ts`, `fold.ts`): the shape check, which the store asks before a game opens, reports an entry of no known kind itself. What the fold says of one is the same. It also says whether a stored tap is a gesture.
- **Names, dates and starting a game** (`names.ts`, `dates.ts`, `new-game.ts`).
- **The app.** `App.tsx` picks the screen; what it held is now `Scorer.tsx`; `Games.tsx` is new.
- **Docs.** Spec: the stack table, §3, §3.3, §6.1, §6.8 (new) and §7. The contexts of tasks `10` and `24` have what is left to them.
- **Not built:** choosing from the teams already kept, deleting a game, changing a game's date or teams once it is started. None was asked for.
- **Runs, by the agent on the Mac.** `pnpm test`: 257 pass, 0 fail. On an Android 17 emulator: with no date "start" said what was missing; a game was started, the app killed at 2-1 with a runner who had just stolen second, and opened again at the same count, bases and draft; killed again with the last play open and half corrected, it opened with the correction, and "cancel" and undo worked on from there; "back" led to the list, with the game in it. After the first round, with a throwaway build whose database was made to fail: a tap that could not be saved was said to be so, "games" did not leave the board, and once saving worked again it did, with the tap kept; and with the game touched last made unreadable the app opened on the list, that game said why it does not open, and the other one opened. After the second round, with such a build again: after a failed save, "games" with the offer up, and "back" with a refusal up, both kept the board and said that the game was not saved. After the third round, once more: "not saved" stood at the top through an offer and a refusal, and gave way to "games" with the next tap that was saved. After the fifth round, with a build whose store would not open twice: the app said so, and the third try opened the game as it stood. After the sixth: two taps on "start" at once made one game.
- **On the phone, by the developer, 2026-12-26.** The app killed in the middle of a plate appearance and opened again, in the same run as task `08`'s two innings: it works.

Reviewed by: seven read-only subagents of the session that did the work, one after another, each given `docs/reviewer.md`, the staged diff and this file, and seven design readers, each given the staged diff and the *Context* above; none had seen the work. The seventh of each read the source as it is committed and found nothing that breaks.
