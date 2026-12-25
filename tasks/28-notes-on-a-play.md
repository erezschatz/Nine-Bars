# Notes on a play

## Context

Asked for by the developer on 2026-12-25 (`tasks/games-scored-and-notes-are-in-the-plan.md`). While scoring, the scorer sometimes wants to say "this is the play I want to talk about" or "this is one to come back to". Today that is a scribble in the margin of the paper card, and nothing counts or gathers the scribbles. Writing is slow on the phone, so the note is expected to be written on the desktop; how a play is marked during the game is not settled, and is settled here. It needs task `27`. `docs/SPEC.md` §8, *Notes*.

A note is kept beside the log and is no entry of it, and no fold reads it; that is decided (`tasks/games-scored-and-notes-are-in-the-plan.md`). Which table holds it, how it stays with its play when the game is corrected and sent again (§7.2), and how a play is marked on the phone are this task's decisions.

The pages show the notes plainly; how they look is settled in the design run (`tasks/29-stats-pages-the-design-run.md`).

**Promise** — The plays I wanted to talk about are all in one place after the game, with what I wrote on each, and I no longer look for them on a card.

**Acceptance**

- [ ] The developer chooses how a play is marked during a game on the phone, from what the agent proposes, and the choice is a decision here
- [ ] On a game's page on the desktop, a note is written on a play, changed and removed
- [ ] A note stays with its play after the game is corrected on the phone and sent again; when its play was removed, the note is kept and listed as having lost its play
- [ ] One page lists the noted plays of all games, each leading to its play, with how many there are in each game and in all
- [ ] A test folds a game with notes and one without and gets the same state and the same tallies
- [ ] The developer notes two plays of a game they scored and finds both in the list
