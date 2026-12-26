# Nine Bars — Spec

The *what* and the *how*. When this file and the code disagree, fix one of them in the same scene.

What was decided and rejected on the way is in `docs/DECISIONS.md`. What is built in which order, and what is done, is in `docs/PLAN.md`. Both are compiled from `tasks/`; this file repeats neither.

## Why this project exists

Scoring a baseball game on paper with a Reisner card works because the scorer writes one thing in one place: the play that just finished. Scoring apps break that. They ask for a category ("fielder's choice", "caught stealing") before the fact can be recorded, and they swap the screen under the scorer's hands. Nine Bars is a scorer that takes only physical facts — a chip moved to a base, a pitch, an out — and derives every name and number from them.

A scored game should not end as a document. The same person scores games and commentates on them, so Nine Bars is a suite with three parts:

- the **scorer**: the phone app that replaces the paper card;
- the **diary**: everything the scorer has scored, kept and queried ("4 HR in games of his I scored");
- the **official stats**: pulled from MLB for commentary, the job the MlbApi app does today (`docs/MLBAPI.md`).

One scorer, one phone, one server. No collaboration, no accounts, no live feed for anyone else.

## Scope

**Phase 1 has two tracks, built alongside each other.**

- **The engine and the phone scorer**: sections 1–7 of this file, except sync (§7.2) and Retrosheet (§7.3). Within them, phase 1 leaves out: a change in the middle of a plate appearance; the fielding-credit pad; the wild pitch / passed ball refinement; earned runs; the box, line, play-by-play and traditional-card views; the e-ink board variant.
- **The server and the stats**: the server, the team table on a desktop page, the daily capture and pre-game stats (§8–§10). It needs nothing from the phone, and is useful with no scored game.

**Once both are there:** sync (§7.2) and pre-game stats on the card; the leaders, player and series pages; the diary, the games scored and the notes on their plays (§8); and a design run over the desktop pages, which until then show their numbers plainly. Phase 1 stores what they need: the keys of §7 and the lineup, substitutions and pitching changes in the log.

Phase 1 is over when both tracks are: the final run (`tasks/11-final-run.md`) closes the phone's, and task `23` is the last of the server's.

There is no date this has to be ready by.

## Architecture

Five parts; §10 has the table. The first two are the phone track, the other three the server track.

| Part | Folder | What it is |
|---|---|---|
| Engine | `engine/` | The entry types, the fold, validation. Pure TypeScript, no dependencies. |
| Phone | `phone/` | The scorer: surface, draft, local store. |
| Server | `server/` | The store of all games, diary folds, official pulls. A chamber of Atrium. |
| Stat functions | `stats/` | dERA, RP/G, wEO+ and the column logic, moved in from MlbApi. |
| Stats pages | `server/` | Web pages served by the server: the team table, leaders, series, the diary, the games scored and their notes. |

## Stack

| Dependency | What it replaces | Why |
|---|---|---|
| Node 22.18 or later | a TypeScript build step | Node runs `.ts` files directly by stripping the types, so nothing is compiled or bundled before the engine runs, and the engine needs nothing installed to run. |
| `typescript` (development only) | the editor as the only place a type error shows | Node strips types without checking them. `tsc --noEmit` checks them, for the engine and the phone, as the first half of `pnpm test`. It writes no files. |
| pnpm (development only) | npm | Installs the development dependencies and the phone's packages, and runs the scripts, at the version `packageManager` in `package.json` names. The developer's choice. |
| `@types/node` (development only) | — | Node's own type definitions, so the checker can read the tests, which import `node:test`. |
| `node --test` | a test framework | Built into Node. |
| `expo` (phone) | a hand-kept Android project | Generates and builds the Android project from `phone/app.json`, and bundles the TypeScript, the engine's included, from source. Its device features (SQLite, haptics) are packages of their own, each added with its own row by the step that needs it. |
| `react-native` (phone) | an Android interface written in Kotlin | Draws native Android views from TypeScript, so the phone calls the engine as it is, with no second engine and no bridge. |
| `react` (phone) | — | What React Native components are written in. |
| `expo-haptics` (phone) | React Native's own `Vibration`, which gives a length and not a light tick | The ticks of §6.2. |
| `expo-keep-awake` (phone) | — | Keeps the screen on while a game is scored (§6.2). |
| `expo-sqlite` (phone) | a hand-written Android module | SQLite on the phone, with calls that are done when they return, so a tap is kept before the next one is taken (§7). |
| `@types/react` (development only) | — | React's type definitions, for the checker. |
| SQLite on the phone | a hand-kept file format | The same schema later runs on the server (§7). |

The phone is Android only. `phone/android/` is generated from `phone/app.json`, is ignored by git, and is never edited; `pnpm phone` carries what is added or changed in `app.json` into it before each build, and `docs/SETUP.md` says when it has to be deleted and made again. The phone imports the engine by its path, `../../engine/src/`; `phone/metro.config.cjs` tells the bundler to read that folder, and `phone/always-bundle.cjs` makes every Android build bundle the JavaScript again, so a change to the engine alone reaches the phone.

The engine's TypeScript uses only syntax Node can strip: no `enum`, no `namespace`, no parameter properties. Imports name the file with its `.ts` ending. The checker refuses anything else (`erasableSyntaxOnly` in `tsconfig.json`).

Rare cases stay fenced inside each section ("5% fenced") so they cannot bloat the common path.

---

## Words used in this document

| Word | Meaning |
|---|---|
| **Reisner card** | A paper scoring system in which each play is written once, in the batter's box, in the order it happened. The card this app replaces. |
| **Chip** | A player's marker on the diamond. |
| **Entry** | One record in a game's log: the lineup, a plate appearance, a baserunning play, a substitution or a pitching change. In code it is a `GameEvent`. |
| **Log** | A game's entries, in order. The log is the game; everything else is computed from it. |
| **Fold** | Reading the log from the first entry to the last and computing something from it: the current state, a box score, a player's totals. |
| **Draft** | The play being entered right now. Nothing in it is saved to the log yet. |
| **Gesture** | One thing the scorer does to the draft: a pitch, a chip moved to a base, a chip put out. The draft is the list of them (§3.4). |
| **Seal** | Saving the draft to the log. Happens when "next batter" ("end inning", "end game") is tapped, the batter on deck is called up, or a pitch follows the end of the play (§3.2). |
| **On deck** | The batter who comes to the plate next. His chip waits in the circle at the lower left of the board (§6.4). |
| **Diary** | The games the scorer has scored, and anything computed from them. |
| **Note** | The scorer's own words on one play of a game they scored: a play to talk about, or to come back to. Not part of the log, and read by no fold (§8). |
| **Pre-game stats** | A player's official numbers as they stood before the game being scored. Fetched from MLB, shown when hovering the player on the card. |
| **Daily capture** | The server saving, once a day, the stats MLB cannot give for a past date (wRC+, wOBA, WAR). |
| **Atrium** | The developer's own runtime for their server apps, on Node (`~/dev/Atrium`). It has the web server, the login, the settings and the data folders; the server part runs in it. |
| **Chamber** | An app that runs in Atrium: a package whose module Atrium imports, starts, hands requests to and stops. |
| **Cold reader** | A reader that did not write a change and reads its diff against the task record before it is committed (`docs/reviewer.md`). |
| **Live official stats** | Official numbers as they are right now, pulled from MLB when asked for. |

---

## 1. The law — what the human enters and what the machine derives

```
   GESTURES                 LOG                      DERIVED STATE
   (human enters            (the game,               (everything else,
    physical facts)          in order)                by folding the log)
   ───────────              ───────────              ──────────────────
   move chip → base    →    append an entry     →    inning / outs / count
   tap pitch                 (ordered, by seq)        bases / score
   tap chip → OUT                                     who's up, which slot
   confirm next batter                                who is pitching
   set lineup, swap player                            "single" vs "double"
                                                       box / line / PBP / card
```

**The law:** the human enters *physical facts in order*. The machine *derives the names*. Anything that classifies, counts, positions or projects is recomputed by folding the log and is never stored at entry time.

The software around the log (phone components, SQLite, the server) contains **no baseball rules**. All rules live in the fold engine (§4).

---

## 2. Entry schema

The unit of the log is the **entry**, not the plate appearance. A baserunning play with no batter outcome (a steal, a pickoff) is its own entry, which is what lets an inning end on the bases.

Retrosheet is an **export target**, not the storage format (§7).

### 2.1 The entries

```typescript
type EventId = string;            // ULID
type PlayerId = string;           // players.id (§7)
type Side = 'away' | 'home';
type Base = 0 | 1 | 2 | 3 | 4;    // 0 = not on the field yet; 4 = home as a destination (a run)
type OUT = 'OUT';

type GameEvent =
  | LineupEvent
  | PlateAppearanceEvent
  | BaserunningEvent
  | SubstitutionEvent
  | PitchingChangeEvent;

interface EventBase {
  id: EventId;
  seq: number;            // position in the log, a whole number from 1. The fold depends on it.
}

// ── who is playing ──────────────────────────────────────────────

interface LineupEvent extends EventBase {
  kind: 'LINEUP';         // always the first entry of the log
  away: TeamLineup;
  home: TeamLineup;
}

interface TeamLineup {
  batting: LineupSlot[];  // exactly nine, in batting order
  pitcher: PlayerId;      // the starting pitcher — recorded here whether or not he bats
}

interface LineupSlot {
  player: PlayerId;
  position: Position;
  uniform?: number;       // shirt number, for the 'uniform' notation (§6.5)
}

type Position = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 'DH';

interface SubstitutionEvent extends EventBase {
  kind: 'SUB';            // "X replaces whoever is in this batting slot"
  side: Side;
  slot: number;           // 1–9
  player?: PlayerId;      // the player coming in; absent when the slot's player only changes position
  position: Position;
  uniform?: number;
}

interface PitchingChangeEvent extends EventBase {
  kind: 'PITCHER';        // "X is now pitching for this side"
  side: Side;
  pitcher: PlayerId;
}

// ── what happened ───────────────────────────────────────────────

interface PlayEvent extends EventBase {
  advances: Advance[];    // every chip that moved
}

interface PlateAppearanceEvent extends PlayEvent {
  kind: 'PA';
  pitches: Pitch[];
}

interface BaserunningEvent extends PlayEvent {
  kind: 'BR';
  timing: BrTiming;       // where inside the current plate appearance this happened — §2.4
}
```

**The lineup is the first entry.** A log that does not start with a `LINEUP` entry is not a game; the fold reports it as an issue. Because the lineup is an entry, it is saved, synced and corrected exactly like a play.

**The DH needs no setting.** A team using a DH has nine batting slots, one of them with position `'DH'` and none with position `1`. A team whose pitcher bats has him in a batting slot with position `1`. In both cases the pitcher is also named in `pitcher`.

**The pitcher is his own track.** Who is pitching is never worked out from the batting order. It starts as `TeamLineup.pitcher` and changes only with a `PITCHER` entry. Pitchers are tallied separately from batters (§4.2).

**A substitution is one plain swap.** It covers a pinch hitter, a pinch runner, a defensive replacement and a player changing position. A change of position names no player: it is for whoever holds the slot, so it stores no id to go stale (§2.2). If the player going out is on base, the incoming player takes his chip.

**What is deliberately absent from a play.** No `half`. No `battingSlot`. No `batter`. No `pitcher`. No runner's id (§2.2). All are derived by the fold:

- `half` is a function of accumulated outs.
- `battingSlot` is a function of accumulated sealed plate appearances, minus the §4.5 suppression.
- `batter` is a function of `battingSlot` and the lineup as it stands at that point in the log.
- `pitcher` is the last pitcher named for the fielding side at that point in the log.
- who a runner is, is whoever holds his base at that point in the log.

Storing them is what made correcting an old play into bookkeeping: change inning 2's out into a run and every later play carries a stale inning and a stale slot that a human has to rewrite. With none of it stored, the correction is arithmetic the fold already does.

> **5% fenced.** A change made in the middle of a plate appearance (a pitcher pulled at 2-1). In phase 1 the change is logged before the current plate appearance, so that whole plate appearance goes to the new pitcher or batter. If that ever matters, `SUB` and `PITCHER` get the same optional `timing` that baserunning entries have (§2.4). Additive.

### 2.2 The advance — where causation lives

An advance is the atom of state change. An out is an advance whose destination is `OUT`. A run is an advance to base `4`. A placed runner is an advance *from* base `0`.

```typescript
type Runner = 0 | 1 | 2 | 3;  // the base the chip held when the entry began; 0 = on no base

interface Advance {
  runner: Runner;            // which chip: "the runner from first" is 1, the batter is 0
  player?: PlayerId;         // only for a runner placed by hand (§2.6)
  from: Base;
  to: Base | OUT;
  cause: AdvanceCause;
  origin: 'human' | 'auto';  // the scorer's tap, or the machine's force chain — §4.4, §6.3
  credit?: FieldingCredit;   // §6.7 — the "2-6" position sequence. 5% decoration.
  flags?: AdvanceFlag[];     // e.g. 'no-rbi', 'hbp'. 5% decoration.
}

type AdvanceCause =
  | 'forced'           // the only cause the app may create on its own
  | 'batted'           // the batter's own advance on a ball put in play
  | 'stolen'
  | 'caught'           // implies to: 'OUT'
  | 'error'
  | 'fielderschoice'
  | 'discretionary'    // took an extra base on his own; the scorer's tap
  | 'defensive-miscue' // common-path default for an uncharged WP/PB-type advance
  | 'wildpitch'        // 5% refinement
  | 'passedball';      // 5% refinement

type AdvanceFlag = 'hbp' | 'no-rbi';
type FieldingCredit = string;  // "6-4-3" as written on paper; its shape is settled with the pad (§6.7)
```

**An advance names its chip, not its player.** `runner` is the base the chip held when the entry began, as baseball names a runner: the runner from first is `1` for the whole entry, wherever he gets to. `0` is a chip that was on no base: in a plate appearance, the batter. A runner may have more than one advance in one entry (a single, then second on the throw: `runner: 0` from `0` to `1`, then `runner: 0` from `1` to `2`); they are applied in the order written. Who the chip is, is not stored: the fold knows who holds each base and who is at bat.

**One advance names a player: a runner placed by hand** (§2.6). No base and no batting slot says who he is, so his advances carry `player`, with `runner: 0`, in a baserunning entry. Anywhere else a `player` is refused (§4.8): it would be a second answer to what the fold derives. Being the one id a play stores, it is the one that can go stale, so the fold checks it: a placed runner who is not in the batting side's lineup as it stands is an issue, and he is placed all the same; one who is already on a base is an issue and is not placed. A batter who is already on a base (placed there, then due up) is an issue too, and is treated as a batter no one can name (§4.8), so no player is ever two chips.

**An out on a force play has cause `forced`**, whoever tapped it. The fold needs it to know whether a run scored on the third out (§4.8). On an advance to a base, `forced` with `origin: 'auto'` says only that `forceChain` moved the runner because he had to vacate his base. When the scorer changes such an advance (holds the runner, sends him further, puts him out), it becomes the scorer's, `origin: 'human'`, with the scorer's cause: a runner sent to third on a double and tagged out there is not `forced`. The draft must not carry the auto cause onto the scorer's out.

**Why `cause` is mandatory.** Two consumers, neither optional. (1) Conservative automation: `forced` is the only cause the machine may author, and it is what authorises moving a chip unasked. (2) The hit-vs-error distinction: `batted` vs `error` vs `fielderschoice` is the difference between a single, a reached-on-error and a fielder's choice landing the batter on the same base.

Earned-run reconstruction is a third consumer and gets **no vote on the schema**. It is another fold, addable any time or never.

**Why no id.** The scorer moves the chip standing on first; which player that chip is was the app's reading of the lineup at that moment, not something the scorer entered. Stored, it is the same stale context as an inning or a batting slot (§2.1): correct the lineup entry, or add a substitution the scorer missed two innings ago, and every later advance would name the wrong player until something rewrote it. With no id in the play, either correction is one entry, and the fold credits everything after it to the right player. What is given up is a cross-check: after an amendment, an advance follows whoever now holds its base, with no issue to say that it is someone else.

### 2.3 The pitch

```typescript
type PitchOutcome = 'ball' | 'called' | 'swing' | 'foul';   // 'called' and 'swing' are strikes
interface Pitch { outcome: PitchOutcome }
```

Walk, strikeout and K-vs-ꓘ are derived from this array. The scorer never taps "walk" or "strikeout".

A pitch the batter puts in play, and a pitch that hits him, have no outcome: the batter's advance says what happened, and neither pitch is in the array. A pitcher's pitch count from the fold (§4.2) is therefore short of the official one by one for each such pitch: 52 of 247 in the one real game folded so far (task `05`).

### 2.4 Baserunning timing

Two situations that must stay distinguishable afterwards:

- 2-1 count, throw to first **between pitches**, runner picked off.
- 2-1 count, runner goes **on the pitch**, which is called a strike, catcher throws, runner safe at second.

```typescript
interface BrTiming {
  pitchesThrown: number;  // pitches of the current plate appearance complete when this began
  onPitch: boolean;       // true  = during pitch number pitchesThrown + 1 (steal, D3K advance)
                          // false = between pitches (pickoff, balk, defensive indifference)
}
```

The fold does not need this, but play-by-play cannot reconstruct it afterwards, and it costs one small object now.

> **5% fenced.** A pickoff *attempt* that goes nowhere is not an entry. Only record baserunning entries that move or retire a chip.

### 2.5 Corrections are amendments

**A correction changes the entry in place, and the whole log is folded again.** Section 5 is what makes that safe. This applies to every kind of entry, the lineup included.

### 2.6 Out of scope, and why that costs nothing

> **5% fenced.** The **extra-innings placed runner** needs no support. `Base` includes `0`, so a chip appearing on 2nd is an ordinary advance from nowhere, `{ runner: 0, player, from: 0, to: 2 }`, placed by hand in a baserunning entry of its own (in a plate appearance runner `0` is the batter, §2.2). When an earned-run fold needs to know that run is unearned by rule, add `'placed'` to `AdvanceCause`; that is the whole change. **Rule variants** (seven-inning doubleheaders, mercy rules) get no configuration until one of them actually stops the scorer. Regulation is nine innings, written as a constant.
>
> The general test: does the rare case *degrade* the record or *block* it? Nothing here blocks.

### 2.7 What is never stored (derived only)

- the **result** of a plate appearance (single / double / triple / HR / walk / K / HBP / ROE / FC; sac once the fielding credit can tell a bunt or a fly, §4.2)
- **K vs ꓘ** (the last strike's `outcome`)
- **inning and half**, base **occupancy**, **outs**, **count**, **score**
- **batting slot**, **who is at bat**, **who is pitching**
- whether to prompt "next batter", "end inning" or "end game"
- whether the game is **finished**
- RBI, hits, errors, earned runs, pitcher tallies, every box-score and line-score number

**What the count gives the batter is not stored.** A plate appearance with no advance by the batter from base `0` and three strikes puts him out; with four balls it puts him on first. Runners forced by a walk are stored like any force, as `origin: 'auto'` advances the draft added with `forceChain` (§4.4). A plate appearance with no batter advance and a count that ends nothing is an issue.

> **5% fenced.** Dropped third strike: three strikes (which would derive a K) *plus* an explicit batter advance to 1st or OUT. Rule: **an explicit batter advance overrides a count-derived strikeout.** What it overrides is the out: the batter is still charged with a strikeout, as official scoring has it. No special entry kind. The same shape handles HBP: a `flags: ['hbp']` batter advance to 1st that suppresses an otherwise-derived ball-four walk.

---

## 3. Draft and seal

Live entry is a **draft**: a fully reversible scratch space holding the current batter's pitches, any baserunning during his plate appearance, the action that ends it, and the advances that follow. At the seal it becomes one or more log entries.

The board shows **the draft folded over the last sealed state**. Undo takes back one tap, whatever the tap did: a gesture, a seal, or a pitch that sealed the play before it. It goes back past seals, to the start of the game, since the phone keeps the game as it stood before each tap, in memory. In a game opened again from the store it goes on back through the taps kept there (§7), one by one, each play as it was last sealed.

Lineups, substitutions and pitching changes do not go through the draft. They are entered in their own panel and saved as entries at once.

### 3.1 The draft may be illegal

**The draft may hold states baseball does not allow**: two chips on third, the batter landing on an occupied base. Legality is checked only at the seal (§5.1), but for one thing: a pitch waits while the runners who moved before it could not be sealed as they stand (§3.4).

This matches how scoring happens: the scorer knows the batter pulled into second before sorting out where the runner from first ended up.

### 3.2 When the draft seals

A real baseball moment, not a UI invention:

- **"Next batter" pulled** ⇒ the draft is sealed into the log. Tapping the batter on deck, or dragging him to the plate, is the same.
- **The batter on deck dragged to a base or to `OUT`** ⇒ the same, and the move is his, as a pitch would be: the first pitch to him was put in play. Undo takes back both at once. A play that cannot stand is not sealed by it, and while another is still at bat he does not go; the line above the buttons says so. In a reopened play he goes with what was tapped for him since (§3.3); when that has taken him from the plate already, ended the half on the bases, or was left out, the play is sealed and he is not moved again.
- **A pitch after the play is over** ⇒ the same, and the pitch is the next batter's first: no one throws to a batter whose turn has ended. It opens the next half in the same way after a third out. A play that cannot stand is not sealed by it, and the line above the buttons says why. After the last play of the game it does nothing. The button is needed only when something other than a pitch comes first.
- The window between *batter landed* and *next batter pulled*, or the next pitch, matters: it is where a trail runner goes first-to-third, scores, or is thrown out on the throw. §6.4 protects it physically.
- When the fold reports the half is over, the prompt becomes **"end inning"**. Same mechanic, different label.

### 3.3 Reopen and amend

- **Reopen the play just sealed** is one tap: pull the last entry or entries back into the draft, fix, seal again.
  - What has been tapped since waits. When the play is sealed again it replaces the one it was, and those taps are made again on the board it leaves, in order, as long as each is still about the same player and can be taken: a count of 2-1 on the next batter survives the correction of the play before. Any that no longer fit are left out, with every tap after them, and the line above the buttons says so. A pitch that seals the play is then not taken either: it came after them, and has to be tapped again in its turn.
  - Undo in a reopened play takes back its taps one by one and stops at the first, also when that was the pitch that sealed the play before. A second tap on the button, which then reads "cancel", closes the play as it was, with what was tapped since. Undo right after that opens it again with what was corrected in it; closed a second time without another tap, it stays closed, and undo goes on back through the game. This holds while the app runs: after a restart undo goes back through the taps kept (§7), and those are not a cancelled correction nor taps that were left out.
  - It opens the last play only. The phone opens it from the taps it was made of, which are kept with the draft (§7).
- **Amend any past entry**: edit it in place, fold the whole log again, reconcile (§5.2).

Both are the same operation at different distances. Because entries carry no derived context (§2.1), folding again recomputes innings, slots, pitchers, outs, score and occupancy for everything after, with no manual bookkeeping.

> **5% fenced.** Walk-off: the fold detects the winning run during a plate appearance and stops further advancement, except on a home run (§4.8); "end game" replaces "end inning".

### 3.4 What the draft holds, and how it is read

The draft is the list of the scorer's **gestures** since the last seal, in order. Nothing read from them is kept beside them.

```typescript
type Gesture =
  | { kind: 'pitch'; outcome: PitchOutcome }
  | { kind: 'move'; chip: Runner; to: 1 | 2 | 3 | 4 }
  | { kind: 'out'; chip: Runner };

readDraft(sealed, gestures, idAt)        // the entries a seal would add, the chips, the outs, the count, the score with its runs, what the play comes to, the prompt, who is on deck
addGesture(sealed, gestures, gesture)    // the draft with it, or the same draft when it has nothing to act on
```

A `chip` is named by the base it held when the draft began, `0` for the batter, and keeps that name until the seal. Reading the gestures needs the rules, so it is the engine's (`engine/src/draft.ts`). Taking back a gesture is reading the list without it. A gesture with nothing to act on is not taken by the draft (the phone gives a pitch after the play to the next batter, §3.2): a pitch after the plate appearance or the half is over, a pitch while two runners stand on one base or one has passed another (no pitch is thrown then, and the entry it would close could never be sealed; the line above the buttons says who is in the way, as at the seal), a chip already out, a chip home on the scorer's own move, a chip sent to a base it is on or past, but for one the machine moved, sent back to the base he left (§4.6). A chip the machine brought home can still be put out.

What a gesture does not say, and how it is read:

- **The runners the batter forces.** The chain of §4.4 is run each time his chip lands, on the bases as they then stand; of two chips on one base, the lead runner's goes first and the other's after it. A runner it moved whom the scorer then moves further or puts out is the scorer's advance, from where he stood before (§2.2). One the scorer sends to the very base it moved him to is confirmed there: the forced advance stands, his chip is no longer outlined, and an out after it is made from that base. The batter going on to another base settles the runners in the same way: they had reached the bases he pushed them to, so only the advance he then causes is taken back.
- **An out and the other runners.** The chain is not run for an out. Put in before the batter lands, an out leaves the runners ahead of it unforced, and the scorer moves those who ran. Put in after, it takes back that runner alone: the others ran when the ball was hit, and stay where the board showed them go. With the bases loaded and the runner from first out at second, the first order leaves the runner from third on third, the second has him home. The board shows which before the seal.
- **A runner who moves while the batter is up.** If a pitch follows, he moved on his own: a baserunning entry, before the plate appearance. If the batter's chip moves with no pitch in between, or the count has ended his turn, it is one play with the batter's. If neither has happened at the seal, he moved on his own; when that was the third out, the batter's turn is discarded (§4.5).
- **His cause.** On his own, or on a walk or a strikeout, an advance is `stolen` and an out that is no force `caught`; on a batted ball both are `discretionary`. A move of his own is put on the pitch just entered (§2.4), or before the first pitch when there is none.
- **A force out.** On a batted ball or a dropped third strike, a runner put out from the base he began on is out on a force when he had to leave it for a batter who reached first, or who was put out after him; the force is off once a runner behind him is out. One moved to a base first, or confirmed on it, and then put out was not forced: a runner from second thrown out at home on a single is sent to third, then put out. No out on a walk is a force.
- **The batter's cause.** `batted`, or `fielderschoice` when he lands on first and a runner was out on a force. A later move of his in the same play is `discretionary`.

> **5% fenced.** Four things these readings get wrong. (3) and (4) are wrong in the cause alone, but for one play under (4); (1) and (2) can be wrong in the score. Apart from these, a draft that makes the third out can lose a run as any entry can (§4.8), since the gestures' order between runners is not written in it. (1) A runner caught stealing or picked off, and the very next pitch put in play: no pitch lies between the gestures, so with the batter on first it reads as a force and a fielder's choice. (2) A steal, a wild pitch or a balk, and the very next pitch put in play: the runner's advance reads as part of the play. If he came home on it, and that play makes the third out with any out in it the batter's or a force, his run is not counted, though it was in before the pitch. No gesture tells the two apart: a ball in play has none of its own. The entry has to be corrected (§3.3). (3) A wild pitch, a passed ball or a balk reads as a steal, and a pickoff as caught stealing. (4) An error, a hit batter, and a fielder's choice with no force out read as a hit. The one play: a winning run in the bottom of the ninth or later on an error the batter goes all the way round on. Moved straight home he reads as a home run, on which every run counts (§4.8); moved to the base he reached first, and home after the winning run, the game ends on that run as it should. The flags of §6.7 are where the scorer will say so.

---

## 4. The fold engine

A **pure reducer**: deterministic, no side effects, no database, no network, no `Date.now()`, no randomness.

```typescript
interface FoldResult { state: GameState; issues: Issue[] }   // issues in log order
interface EntryResult extends FoldResult {
  applied: boolean;              // false when the entry was refused
  outs: number;                  // the outs a play made
  scored: (PlayerId | null)[];   // one per run that counted: who scored it
}

function applyEvent(state: GameState, event: GameEvent): EntryResult;

const { state, issues } = foldLog(log, emptyGame());
const { folded, issues } = foldEach(log, emptyGame());   // each entry, the state before it, its EntryResult
```

`foldEach` is the fold, entry by entry. `foldLog` and every other fold over a log (what each plate appearance was, the two tallies of §4.2) read that one walk, so each reads an entry against the same state before it and the same answer to whether it was applied.

`emptyGame()` takes no arguments. Who is playing comes from the log's first entry.

**The reducer never throws.** An entry that cannot be applied yields an `Issue` and the least-wrong state, so the fold always completes and reconciliation (§5.2) can show every problem in order.

This is the **only** place baseball rules live. It imports nothing from SQLite, React Native or the server, which is why the same TypeScript runs on the phone and on the server.

Purity buys three things:

1. **Corrections.** Amend entry K, fold again, get the correct state.
2. **Projections are folds, not tables.** Box score, line score, play-by-play, pitcher lines, earned runs, the traditional card: different folds over the same log.
3. **Testability.** Feed entries, assert state. No UI, no storage.

**The constraint purity imposes:** anything the reducer derives must be derivable *from the log alone*. That is why `cause` is mandatory, why §2.4 exists, and why the lineup is in the log.

### 4.1 GameState

```typescript
interface GameState {
  half: HalfInning;                            // { inning: number; side: 'top' | 'bottom' }; a finished game rests on its last half
  outs: 0 | 1 | 2;                             // 3 ends the half; never a resting state
  count: { balls: number; strikes: number };   // meaningful only mid-draft; 0-0 after a plate appearance that ended
  bases: Record<1 | 2 | 3, PlayerId | null>;
  score: { away: number; home: number };
  battingSlot: { away: number; home: number }; // 1–9, the slot due up next; the §4.5 carryover lives here
  lineups: { away: LineupSlot[]; home: LineupSlot[] };  // as they stand now, after substitutions
  pitcher: { away: PlayerId | null; home: PlayerId | null };  // who is pitching for each side now; null before the lineup entry
  prompt: 'next-batter' | 'end-inning' | 'end-game';
}
```

`prompt` is `end-inning` when the entry just folded ended a half; the state has already moved to the next half. The fold reads entries in the order of `seq`.

**A game is finished when its fold ends at `end-game`.** Nothing is stored for it. A game the scorer stopped in the 6th is unfinished, and the diary does not count it as a result (§8).

> **5% fenced.** A game called early (rain) cannot be detected by the fold. When one comes up, `games` gets a nullable "called" mark. Additive; not needed from the start.

### 4.2 Derivation functions

Pure helpers over a single entry or the state: `deriveResult(pa)`, `isStrikeout(pitches)`, `strikeoutKind(pitches)` (K or ꓘ), `isWalk(pitches, advances)`, `hitType(pa)`, `batterUp(state)`, `namedBatter(state)`, `pitcherNow(state)`. The helpers over an entry read the batter's advances, those of runner `0`, through `batterAdvances`, as the fold does; none of them needs to know who he is. The UI and the projections call these. Never stored.

`playsOf(log, start)` gives each plate appearance the fold applies: its `seq`, the batter and the pitcher derived for it (`namedBatter` and `pitcherNow` of the state before it) and its `deriveResult`. `playOf(before, pa)` is the same for one plate appearance, sealed or a draft: the entry holds no player, so only the state before it says whose it was. `namedBatter` is the batter a plate appearance is credited to: who is up (`batterUp`), or `null` when no one can be named: the lineup has no one in the slot due up, or he is already a chip on the bases. The fold, `playOf` and the batting tally all ask it, so a play's batter has one answer.

`hitType` is the first base the batter's batted advance reached; a base taken after it on the same play is not part of the hit. `deriveResult` gives `null` when an entry names no result. Sacrifices are not derived in phase 1: telling a bunt or a fly from a ground out needs the fielding credit.

**Batter tallies and pitcher tallies are two separate folds.** The batting fold, `battingTally(log, start)`, credits each plate appearance to the batter derived for it, and each run to the player who scored it. The pitching fold, `pitchingTally(log, start)`, credits each pitch, out, strikeout, walk, hit and run to the pitcher derived for it: the one pitching before the entry it happened in. Neither reads the other; both read `foldEach`. Each gives one line per player, by his id. A plate appearance with no result (still open, or ended by a batter advance whose cause names none: each is an issue, §4.8), is in no batter's line and is no batter faced; one with a result and no batter derivable is in no batter's line, and is a batter faced; a play before the lineup is in no pitcher's. At-bats and runs batted in are not tallied in phase 1: both need the sacrifice.

> **5% fenced.** A run is charged to whoever is pitching when it scores. By rule it belongs to the pitcher who put that runner on base, so a reliever who lets an inherited runner score is charged a run that is the starter's. That bookkeeping (who is responsible for each runner, and how a fielder's choice hands it on) comes with earned runs, which are not phase 1.

### 4.3 Lineups, substitutions and pitching changes in the fold

- `LINEUP` sets `lineups` and `pitcher` for both sides.
- `SUB` replaces the occupant of one batting slot. If the outgoing player is on a base, the incoming player takes that base. A `SUB` with no `player` is a change of position for whoever holds the slot, and moves no chip; one that names the player who holds the slot comes to the same. A player who only changes position keeps the slot's `uniform` unless the entry gives one; a player coming in has the entry's or none. Only the side at bat has chips on the bases: a `SUB` for the side in the field moves none, whatever the ids. A `SUB` never changes who is pitching, even when the player going out is the pitcher.
- `PITCHER` sets `pitcher` for one side.
- A `SUB` or `PITCHER` naming a slot or side that does not exist yields an `Issue` and is not applied. A slot exists when the side's lineup, as it stands, has it.
- A `SUB` naming a player who already holds another slot of that side yields an `Issue` and is not applied: one player in two slots would bat twice round. So does a `SUB` whose incoming player is already a chip on the bases (placed there by hand), and a `SUB` or `PITCHER` naming a player of the other side: one its lineup, as it stands, holds, or its pitcher. A player plays for one side. A `SUB` naming the slot's own player, and a `PITCHER` naming the side's own pitcher, bring no one in and are not refused for it, even where the lineup entry put him on both sides; that is the lineup entry's issue. Whether a player who has left the game may come back is not checked; the state does not hold who has left.
- A `SUB` or `PITCHER` before the lineup entry yields an `Issue` and is not applied: there is no slot to take, and a pitcher named then would read as a lineup already folded.
- Everything after either entry is credited to the player it names, by derivation: no later play holds an id to go stale. That is as true of a `SUB` added to the log two innings late as of one entered on time.

### 4.4 Force chain — one rule for every landing base

```typescript
// L = the base the batter chip lands on (1 for a walk/HBP award; 1–4 for a batted ball).
// Runs against the base state AFTER any explicit outs already in the draft are applied.
// Batter out ⇒ no L ⇒ no forces at all.
function forceChain(bases: Bases, L: Base): Advance[] {
  const forced: Advance[] = [];
  let floor = L;                        // the highest base a trailing runner must clear
  for (const b of [1, 2, 3] as const) { // ascending: closest to the batter first
    if (!bases[b]) continue;
    if (b > floor) { floor = b; continue; }   // has a base to hold — NOT forced, do not touch
    const to = Math.min(floor + 1, 4) as Base;
    forced.push({ runner: b, from: b, to, cause: 'forced', origin: 'auto' });
    floor = to;
  }
  return forced;
}
```

| Situation | L | Result |
|---|---|---|
| 1st & 3rd, walk | 1 | R1→2nd. R3 not forced (gap at 2nd), untouched. |
| Bases loaded, walk | 1 | R1→2, R2→3, R3 scores. |
| Runner on 3rd, double | 2 | **Nothing.** R3 has a base to hold. Must never auto-score. |
| Runner on 2nd, double | 2 | R2→3rd. |
| 1st & 3rd, double | 2 | R1→3rd (can't hold 2nd), which forces R3 home. |
| Bases loaded, double | 2 | R1→3rd, R2 scores, R3 scores. |
| 2nd & 3rd, double | 2 | R2→3rd, forcing R3 home. |
| Any, triple / HR | 3 / 4 | All runners score. |

**The automation rule:** *resolve the chain against L for any L; auto-apply every forced advance including runs to home; never auto-move a runner who is not forced; every auto-applied advance is provisional and rolls back with one tap.*

The justification is the **cost of correcting**, not the reversibility of the gesture:

- Rolling back a *forced* runner who was somehow retired is rare, determinate and one chip.
- Rolling back a *non-forced* runner the app guessed home is frequent, and the scorer has to reconstruct what happened from memory.

Default aggressively on the 99%; make the 1% cheap. A runner held at third on a double is never auto-moved, so there is nothing to walk back.

The **only plate event ever tapped** is the rare force-out at home. Same chip-to-OUT mechanic as any out.

### 4.5 Slot suppression

On paper, Reisner breaks in two places, and both are a shortage of boxes: the third out on the bases, and the extra-innings placed runner. On a screen boxes are free, so neither needs machinery.

**One rule survives:** a third out that is not the batter's own must not advance the batting slot.

- A third out that is **not** the current batter's plate appearance ending (a caught stealing, a pickoff, a runner doubled off) ends the half, resets the count, and **leaves the slot where it is.** The current batter leads off the next inning with a fresh count. His draft is discarded; it was never a sealed plate appearance.

### 4.6 Rollback of auto-applied advances

Rollback is a **draft operation**, not a reducer concern. Tapping a provisional chip offers "undo this advance", which removes that `origin: 'auto'` advance from the draft and reads the force rule again for the runners ahead of him. In the draft it is one more gesture: his chip moved to the base he left (`from` in the chips of `readDraft`). The chain is then read again for the runners ahead of him whom the same landing of the batter's sent on: one who went only because he was coming goes back too, one who had to go in any case stays. Who is ahead goes by where they stood when the batter landed, since the scorer may have moved one runner past another before it, and no one is sent further than he was. No one else is touched: not a runner behind him, nor one the scorer has placed, nor one an earlier landing had forced, a run in on it included. That usually leaves two chips on a base, for the scorer to sort out before the seal. If the batter then goes on to another base, the chain takes him along again; a runner who then had no need to go on has nothing to take back. After the seal, use §3.3.

### 4.7 Test surface

The most-tested part of the build.

- `forceChain` across every base-occupancy × L combination (8 × 4; enumerate them all)
- the L=2 held-runner-on-third case, asserted explicitly as "no advance generated"
- walk / strikeout count resolution; K vs ꓘ; D3K override
- third-out-on-the-bases slot carryover, and that the abandoned draft leaves no trace
- walk-off truncation
- baserunning timing round-trip: a steal on the 2-1 pitch and a pickoff between pitches reconstruct distinctly
- a log with no leading `LINEUP` yields an issue and does not throw
- the draft (§3.4): each reading, and that the chips stand where the fold puts them, over every draft of three gestures on several boards
- a DH lineup and a pitcher-bats lineup both fold; the pitcher is right in both
- `SUB`: the batter derived after a pinch hitter is the pinch hitter; a pinch runner takes the base; a slot that does not exist is an issue
- `PITCHER`: outs and strikeouts before and after a change go to the right pitcher
- derived-context check: for any log, every play's derived half, slot, batter and pitcher are as expected
- **amend-and-refold:** amend an early entry and assert the whole game after it recomputes, with the expected `Issue` list
- amend the lineup (swap one player for another): the fold reports no issue, and every play of his is the other player's; a runner placed by hand under the old id is the one issue (§2.2)
- add a substitution the scorer missed, where it happened: every later play of that slot is the incoming player's, with no other change
- the reducer never throws, for any entry against any state

### 4.8 Applying a play

A plate appearance or a baserunning entry is applied in this order:

1. **What the count gives** (§2.7), if the entry has no advance by the batter from base `0`.
2. **Whether its runs count.** A run does not count when the third out is the batter's before he reaches first, or a force out (rule 5.08(a)). An entry's advances carry no order between runners, so in the entry that makes the third out, if any out is from base `0` or has cause `forced`, none of its runs count. A batter tagged out after reaching first is written as two advances, `0 → 1` then `1 → OUT`, and does not stop a run. Only the outs that happen are counted: an out refused (no one was on its runner's base, its runner is not on its `from` base, or is already out or home in the entry) neither ends the half nor stops a run.
3. **The advances, lead runner first.** Each runner's advances keep their written order; between runners, the one furthest round goes first, so a run is in before a trailing runner moves. Each advance moves the chip its `runner` names (§2.2). An advance for a runner from a base that was empty when the entry began, one from a base its runner is not on at that point in the entry, and one for a runner already out or home in the entry are issues and are not applied, and so is an advance that sends a runner back to base `0`: he stays where he was. Two chips left on one base is an issue, one for each chip beyond the first, and the chip that arrived there last in the entry holds it. A runner who ends the entry further round than one who began it ahead of him and is still on the field (on a base, or home while the other is not) has passed him: an issue, applied as written. A runner out can be passed, and a runner placed by hand began on no base, so no one is ahead of or behind him. An out after the third of the half is an issue, and the half ends as it would; it is no out in either tally.
4. **The end of the plate appearance.** A plate appearance that ended moves the batting slot; a baserunning entry never does (§4.5). Any advance by the batter from base `0` ends it. When that advance names no result (`deriveResult` gives `null`: he reached base by a cause other than `batted`, `error` or `fielderschoice`, with no `hbp` flag, three strikes or four balls), the entry is applied and is an issue, since no tally can credit it.
5. **The end of the half and of the game.** The third out clears the bases, resets the count and moves to the next half. After the top of the ninth or later with the home side ahead, or the bottom of the ninth or later not tied, the prompt is `end-game` and no half follows.

**Walk-off.** In the bottom of the ninth or later, the run that puts the home side ahead ends the game: the play's later advances are not applied, except on a home run by the batter (`hitType` 4), where every runner scores. The batter's out before first still counts: it came before the run, as on a fly ball caught with the runner tagging from third. Any entry after the end of the game is an issue.

**What the fold cannot use.** The log comes back from the store as JSON. Before an entry is folded its shape is checked (`engine/src/shape.ts`): its id and `seq`; a lineup's teams, pitchers and batting orders; a play's advances, each with a runner from `0` to `3`, its `from` and `to` among the bases or `OUT`, and a known cause, origin and flags; a `player` on the advance of a placed runner (runner `0` in a baserunning entry) and on no other; a plate appearance's pitches, each of a known outcome; a substitution's side and batting slot, its position among the ten a `Position` can be, its shirt number, where it gives one, a whole number from 0, and its player where it names one, and a pitching change's side and pitcher. An entry without that shape, or of no known kind, is an issue and is not applied. The same entry (the same string id) in the log twice is reported and folded once; an entry with no string id is never taken for a repeat, and the shape check reports it; two entries with string ids sharing a `seq` are both folded, in the order given, with an issue naming both. When one id comes twice with different content, the first in the log as it was read is folded; the store cannot hold both (§7, `events.id` is its key), so the fold does not choose between them. A `seq` is a whole number from 1. An entry with no such `seq` (none, 0, a negative number or a fraction) cannot be put in order: it is reported, with `seq` 0 (and an `eventId` of `''` when it has no id either), and the rest are folded. Each list a stored value is checked against (the outcomes, causes, flags, origins, sides) is the one its type is read from. A lineup entry with a batting order of other than nine is applied as it stands, with an issue on the entry, so the game can be scored on while it is corrected. So is one with a slot at no known position or a shirt number that is not a whole number from 0, a player in two slots of a side, or a player named for both sides, as a batter or a pitcher (`engine/src/lineup.ts`). A play whose batter cannot be derived (the lineup has no one in his slot) is an issue; his out still stands and his run still counts, as the entry says, and he is put on no base, since a base holds a player. A play comes before the lineup only when no lineup entry has been folded, whatever its batting orders held.

**Refused or applied.** `applyEvent` says whether it folded the entry (`applied`): an entry of the wrong shape or no known kind, one after the end of the game, a second lineup, and a substitution or pitching change before the lineup or for a slot the lineup does not have (§4.3) and a substitution naming a player in another slot or already on a base, and a substitution or pitching change naming a player of the other side are refused; a play before the lineup, with no batter derivable, ended with no result, whose batter is already on a base, or placing a runner who is not in the lineup is applied, with its issue. Every refusal is made in `applyEvent`, and `playsOf` lists only the plate appearances it applied. `foldLog` returns its issues in log order, whichever step found them; those with no place in the log (`seq` 0) come first.

> **5% fenced.** A run stolen home on the pitch that is strike three for the third out counts, though by rule it does not: the baserunning entry is folded before the plate appearance it belongs to. If it comes up, the fold holds back the runs of a baserunning entry on the pitch until that plate appearance ends.
>
> **5% fenced.** The fold drops a run that counts whenever it crossed before a third out made on a runner who was not forced, and another out of the same entry is the batter's before first or a force: an entry's advances carry no order between runners. Such plays are: (1) On a fly ball, a runner tags and scores, then another is doubled off for the third out: the batter's out is from base `0`. (2) A force out, then the batter tagged out past first for the third out, with a runner crossing before the tag: the force out is in the entry. (3) A ground ball with runners on first and third: the batter out at first, the runner from third across, and the runner from first tagged out going to third for the third out: the batter's out is from base `0`, so in a tie in the bottom of the ninth or later the walk-off is missed too. The fold cannot tell (3) from a 6-4-3 double play, where the batter's out is the third and the run does not count. (4) Strike three, a runner home, and another thrown out for the third out: the strikeout is the batter's out. If the runner is moved home before strike three is tapped, his run is an entry of its own and counts. (2) is the same with another runner tagged in place of the batter. If a game ever needs any of them, the entry gets an order between runners. Additive.

---

## 5. Validation and reconciliation

With corrections changing the log in place, this is the safety mechanism.

### 5.1 Validation at the seal

The draft must be legal before it is saved. Rejected: two chips on one base; a runner passing a runner ahead of him; more than three outs in a half; an advance from a base the runner does not occupy; a batter advance when the batter is already out.

A rejection says *which chip* and *why*, in one line, and leaves the draft open.

Once the third out is made, two chips on one base, or one past another, refuse nothing: no one holds a base in a half that is over. A runner who scored past another is still refused.

The check is the fold: `sealIssues(sealed, draft)` folds the sealed log and the draft's entries as one log and gives the issues the draft adds to the reconciliation queue; the draft seals only when there are none. Each is a rejection. Folded as one log, a draft is checked where the log will hold it: a `seq` or an id the sealed log already has is refused with the issue the queue would show. A draft is sealed at the end of the log: one at a free `seq` before a sealed entry is refused for its place, even when it fits, since it would re-credit sealed plays with nothing said; an entry added in the past is an amendment (§3.3). The sealed log's own issues do not refuse a draft, so a game in the queue can still be scored on. The rules are the fold's (§4.8), so a past entry amended into breaking one is in the reconciliation queue with the same line the seal would have refused it with:

| Rejected | The line, for example |
|---|---|
| two chips on one base | `the batter and the runner from first are both on first` |
| a runner passing a runner ahead of him | `the runner from first has passed the runner from second, who was ahead of him` |
| more than three outs in a half | `the runner from first is put out after the third out of the half` |
| an advance from a base the runner does not occupy | `no one was on second when the play began`; `the runner from first is not on second` |
| a batter advance when the batter is already out | `the batter is already out, and cannot move again` |

A chip is named as `runnerName` names it: the batter, the runner from the base he held when the entry began, or a placed runner by his id.

### 5.2 Reconciliation after an amendment

After a past entry is amended, the whole log is folded again. Innings, slots, outs, score and occupancy recompute for free. What is not free: later entries may no longer make sense. If inning 2's third out becomes a run, the half did not end, so runners recorded afterwards may advance from bases nobody now occupies.

```typescript
interface Issue {
  eventId: EventId;
  seq: number;
  message: string;   // what the reducer could not do, in a sentence
}
```

No taxonomy of failure kinds yet. Let the categories emerge from real amendments.

The loop:

1. Amend the entry.
2. Fold again. Every issue in the game is collected in log order.
3. Show the **reconciliation queue**, positioned at the first issue, with the board showing the state at that entry.
4. Fix, fold again, repeat until the queue is empty.

**Nothing is auto-dropped and nothing is auto-accepted.** A game with a non-empty queue is flagged as unreconciled and its projections are marked provisional. The queue is the issues of `foldLog(log, emptyGame())`, and `reconciled(log)` is whether it is empty: every issue is in the queue, whichever entry or step raised it.

---

## 6. The phone surface

Portrait, locked. One screen. The board never navigates away, never swaps, never repopulates.

Three elements on the surface: **pitch keypad**, **persistent diamond**, **chip-to-OUT**.

### 6.1 Vertical zones

```
┌─────────────────────────┐
│ inning·outs·count games │  status strip — glanceable; only "games" is tapped (§6.8)
├─────────────────────────┤
│                         │
│ score                   │  each side's runs, in the corner no chip stands in
│        DIAMOND          │  ~55% — chips, always the same board
│ (27)             (OUT)  │  the batter on deck; where a chip is put out
├─────────────────────────┤
│ [next batter] [⟲]  [↶]  │  seal, reopen, undo — deliberately OUT of the thumb arc (§6.4)
├─────────────────────────┤
│ [called] [swing] [foul] │
│ [        ball        ]  │  ~30% — keypad, in the thumb arc
└─────────────────────────┘
```

The score is on the board and not in the strip, where it would read as a count. It has the runs of the play still open, as the strip has its outs.

The line above the buttons says what the play comes to as it stands ("8 single, 12 scored"), and after the seal what the last one was, until something comes of the next. A refusal, an offer to put a runner back, and what is said of a play open again come before it. The words are in `phone/src/words.ts`; the result, the outs and the runs are the engine's.

`ball` is the most-pressed key and gets a full-width bar at the bottom of the reach arc. A foul cannot be the third strike; the keypad does not know that, the fold does. Most plate appearances need **zero** taps beyond pitches.

### 6.2 Targets and feedback

- The smallest screen the app is made for is 360dp wide and 740dp tall, which leaves the board about 330dp of height. On a shorter one chips can come closer than a touch target.
- Minimum 48dp touch targets. Chips are visually small and carry a tap area well beyond their drawn size.
- **Haptics carry state.** Light impact when a chip lands; a distinct double-tick when the machine auto-applies a run.
- One gesture is felt once, when its chips have landed. When it brings both a landing and an automatic run, the run is felt. An out is not felt.
- The screen stays awake for the whole session.
- The app is light or dark as the phone is set, and changes with it while it is open. On a phone with three system buttons, the bar they stand in keeps its old colour until the app is next started; the buttons can be read. In both (`phone/src/look.ts`), text, chips, bases and `OUT` have a contrast of at least 4.5 to 1 with what they are drawn on, and the thin lines (the diamond's, and the one round "next batter") at least 3 to 1. A selected chip has a ring round it, which is seen against the board, at 4.5 to 1.

### 6.3 Provisional rendering

Advances with `origin: 'auto'` render outlined, not filled, until the play seals. Tapping one offers rollback, in the line above the buttons ("put 12 back on first"), until a seal or a pitch is refused and the line says why; moving the chip to that base does the same. A run the machine brought in waits beside the plate, outlined, until the seal, so that he can still be put out there; nothing has to be done with him, and "in" stands beside his chip while his run counts. One the scorer brought in leaves at once. The batter who walks is filled: the count put him there, and no runner's advance is his.

### 6.3a Motion

Every change of state is shown as **motion on the same board**, never as the board redrawn in its new state. A chip travels from where it was to where it lands.

- **Motion is the causal thread.** The scorer moved one chip; the others moved because of it, and the scorer saw it happen. That is what lets the app act without asking for confirmation: the motion already said what happened, on the board the scorer was watching.
- **Stagger shows cause.** Forced runners advance one after another, the lead runner first and the batter arriving last, as a cascade of about 300ms in all. The eye reads "the line cleared forward because the batter came on", not "the chips jumped".
- A chip that leaves the board (a run, an out) is seen leaving.

Motion never blocks input: a tap during a cascade is taken, and the board ends in the state the fold gives.

### 6.4 Protecting the window after the batter lands

- **"Next batter" sits outside the thumb arc**, above the keypad. It requires a deliberate reach. A pitch seals a finished play too (§3.2), and the keypad is in the arc: a pitch tapped by mistake after ball four is taken back, with its seal, by one undo.
- Undo sits beside it, equally reachable.
- **The next batter is on the board all the while**, on deck: a chip in a circle at the lower left. When the play is over the plate is empty and he waits, since the runners may still move; at the seal he goes to the plate, or straight to where he was dragged (§3.2). Once the half is over it is the other side's batter who waits there. When the play ends the game no one does.

### 6.5 Notation

A progression is annotated by the player who caused it, in one of two conventions:

```typescript
type Notation = 'uniform' | 'position';
```

`uniform` writes his shirt number; `position` writes his fielding position. Both are legitimate, and uniform numbers fail outright on Jackie Robinson Day or in a local league with plain shirts. This is a **display setting**. Both come from the lineup in the log.

### 6.6 Out target

A chip is moved by dragging it to a base or to `OUT`, or by tapping it and then the base or `OUT`. With no chip selected, a tap on a base or on `OUT` is the batter's. Two taps on home are not: when no one stands at the plate, or the half or the game ended on the bases with the batter still there, it does what "next batter" does, so a batter who goes on to score after landing is tapped first; and the first one after a tap on the batter on deck, or on home, that called for the next batter is taken as the same call, and the line above the buttons says that home again is a home run. The button is not such a tap: after it, home is a home run at once. A chip sent where it cannot go stays selected, so the next tap is still for it. Tapping an outlined chip and then the base it stands by confirms it there (§3.4). A chip stands beside its base, so the base can still be tapped. Tapping first after a third strike is the dropped third strike (§2.7).

Tap a chip to select it (no selection ⇒ the batter), then `out`. There is no out menu, and no `single` / `double` / `in-play` buttons: moving the chip **is** the in-play declaration.

### 6.7 Summoned panels

Off the common path, opened when needed:

- **Lineup** — set both batting orders and starting pitchers before the first pitch. Phase 1.
- **Substitution** and **pitching change** — the plain swap. Phase 1.
- Fielding-credit pad; error / FC / sac / HBP flags; stats; full scorecard views; the reconciliation queue.

**Fielding credit is a separate dimension.** A runner's net result ("out between 2nd and 3rd") and the fielding credit ("2-4-5-6-5t") are independent; one gesture must not carry both. Chip movement gives the result; a position pad (1–9 plus tag/force/error modifiers) gives the credit and fills `Advance.credit`.

### 6.8 The games

The screen before a game, and the one "games" at the top of the board and the phone's own "back" lead to: the games kept on the phone, the one touched last first, and a new game's date and teams. The date is the scorer's to enter; "today" and "yesterday" fill it in when tapped, and nothing else does. A team is looked up by its name, and a name close to one already kept is asked about (§7.1), but not whether it is the team on the other side. The app opens on the board of the game touched last, and on this screen when that game is over or cannot be read.

---

## 7. Storage, ids and sync

**One store on the device: SQLite, WAL mode. The same schema on the phone and on the server.**

```sql
CREATE TABLE teams (
  id           TEXT PRIMARY KEY,        -- ULID
  mlb_team_id  INTEGER UNIQUE,          -- NULL for a local league
  name         TEXT NOT NULL
);

CREATE TABLE players (
  id             TEXT PRIMARY KEY,      -- ULID; this is the PlayerId used in entries
  mlb_person_id  INTEGER UNIQUE,        -- NULL for a local league
  name           TEXT NOT NULL
);

CREATE TABLE games (
  id            TEXT PRIMARY KEY,       -- ULID
  mlb_game_id   INTEGER UNIQUE,         -- NULL for a local league
  game_date     TEXT NOT NULL,          -- the game's official date, YYYY-MM-DD
  away_team_id  TEXT NOT NULL REFERENCES teams(id),
  home_team_id  TEXT NOT NULL REFERENCES teams(id),
  scored_at     INTEGER NOT NULL,       -- when it was scored
  reconciled    INTEGER NOT NULL DEFAULT 1,  -- 0 while the reconciliation queue is non-empty
  updated_at    INTEGER NOT NULL,       -- last change to the game or any of its entries
  synced_at     INTEGER                 -- NULL until first sent to the server
);

CREATE TABLE events (
  id          TEXT PRIMARY KEY,         -- ULID
  game_id     TEXT NOT NULL REFERENCES games(id),
  seq         INTEGER NOT NULL,
  kind        TEXT NOT NULL,            -- 'LINEUP' | 'PA' | 'BR' | 'SUB' | 'PITCHER'
  payload     TEXT NOT NULL,            -- JSON
  amended_at  INTEGER,                  -- NULL unless corrected after the fact
  UNIQUE (game_id, seq)
);

CREATE TABLE drafts (
  game_id     TEXT PRIMARY KEY,         -- exactly one open draft per game
  payload     TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
```

- `game_date` is the game's own date and is never worked out from `scored_at`. Games are scored a day or two late; the two are different facts.
- Own ids are primary; MLB ids are optional. A local-league game has all three MLB ids NULL and simply has no official stats.
- **Entries can be changed.** An amendment updates the row and stamps `amended_at`.
- **The draft is saved on every change**, so a crash mid-at-bat costs nothing. On launch, any draft for an unfinished game is restored.
- **What a draft row holds** is taps, since the log does not say them: those of the draft; those each sealed play was made of, for "reopen" and undo; those of a play that is open again, as corrected so far; and how many were left out when one was last sealed again (§3.3). The entries of a play that is open again stay in `events` as they were until it is sealed anew. On opening, taps that do not make the entries the log holds are not used, nor a row that cannot be read: the log is what counts, and the game opens. An entry that cannot be read, or that the engine finds is no entry (§4.8), stops its own game, which the list then says, and no other. Where the store itself cannot be opened, the app says so and why, and offers to try again; the file is left as it is. The row stays when the game is over, so that its last play can still be opened.
- **A tap is saved before the next one is taken**, the log and the draft together or neither. If it cannot be, the line above the buttons says so, "games" reads "not saved" for as long as it lasts, the next tap saves both, and the game is not left before they are saved.
- **An entry has its id from the seal.** A play sealed again keeps the ids of the entries it replaces.
- **Recovery is folding again**: sealed entries plus the restored draft.

### 7.1 Creating players, teams and games

1. **Look up by MLB id first.** If a row with that `mlb_person_id` (or `mlb_team_id`, `mlb_game_id`) exists, use it.
2. **Create only if missing.**
3. **Flag similar names.** When a new player's name is close to an existing player's (John Schmoo and Jim Schmoe, both seen with the same team), the app asks: same player or a different one? It never merges on its own.

### 7.2 Sync

- **The phone sends a whole game**: the `games` row, all of its entries, and the players and teams they refer to.
- **The server replaces its copy of that game** in one transaction. Sending a whole game is what carries removed entries across; a game is about a hundred small rows.
- A game is sent when `synced_at` is NULL or `updated_at > synced_at`.
- **The phone can pull a game** from the server the same way, replacing its local copy. Not while that game has an open draft.
- Offline is the normal case. The phone is the authority during a game; the server catches up afterwards.

### 7.3 Retrosheet

Export and import only. The log must convert to Retrosheet notation without loss, which is the discipline `cause` and `credit` enforce.

---

## 8. Three kinds of data, never summed

| Kind | Where it comes from | What it answers |
|---|---|---|
| **Diary** | The logs of scored games | "4 HR and 9 RBI in games of his I scored"; "Mets–Phillies 2-2 in my games this season, 7-8 overall" |
| **Pre-game stats** | MLB, as the numbers stood before the game | The hover on the card: what the player was when the scorer saw him |
| **Live official stats** | MLB, right now, on request | Podcast preparation: full lines, leaders per column, season series, current series |

**The law, extended:** the three are joined by key (§7) and shown side by side. They are never merged into one number. "X out of his Y" is the diary next to the live pull.

**A scored game holds keys, not official numbers.** Nothing from MLB is written into a game's log. Official numbers live in their own tables (§9) and are found through the game's date and the players' MLB ids.

**The diary** (folds over the logs of many games, run on the server):

- a player's batting line in games scored, per season and overall
- a pitcher's line in games scored, per season and overall
- the head-to-head record of two teams in games scored, from `away_team_id`, `home_team_id`, `game_date` and each game's folded final score

Only finished games (§4.1) count as results. Unfinished games are listed as unfinished.

**The games scored** (a desktop page, task `27`): every game on the server, listed, and each one opened to be read as it was scored.

**Notes** (task `28`): the scorer marks a play as one to talk about or to come back to, and writes a few words on it, as they do today in the margin of the paper card. The notes are listed and counted across games. A note is the scorer's words and not something that happened on the field, so it is no entry of the log and no fold reads it. It is kept beside the log, tied to its play. Which table holds it, how it stays with its play after a correction, and how a play is marked on the phone during a game, where writing is slow, are decided in task `28`.

**Live official stats** (pulled on request, nothing kept), shown on the stats pages (§10). For a past date the team table is answered as pre-game stats are (§9), for every player of the team:

- **the team table**: every player on a team with his stat columns, hitters and pitchers, two teams side by side, as MlbApi shows it today (`docs/MLBAPI.md`). Columns can be added and removed, calculated columns (dERA, RP/G, wEO+) are kept, and pitchers show games and innings, not only an innings-per-game average
- a player's full line, for "X out of his Y"
- season series and current series between two teams
- the leader in each column, calculated columns included

**Import** (tried once in phase 1, as task `05`, to get real games as engine tests; the import itself is not phase 1): MLB's play-by-play converted into a Nine Bars log. It gives any MLB game as a scorecard, a comparison of a scored card against the official scorer, and real games as tests for the engine. It is an import only, never a live fill of a game being scored.

Tried on one game, Rays at Royals on 1 July 2026: MLB's game feed (`api/v1.1/game/{gamePk}/feed/live`) is downloaded as it comes by `pnpm fetch:game`, to `engine/test/mlb-824094.json`, and `engine/test/mlb.ts` converts it, listing whatever it cannot convert. The feed is MLB's data and is not in the repository; where it is missing, the tests that read it are skipped. Folded, the game has the official line score, the batter and the pitcher MLB names for every plate appearance, and every pitcher's official line but his pitch count (§2.3).

---

## 9. Pre-game stats

A player's official numbers as they stood before the game being scored. Two halves, because MLB treats them differently.

### 9.1 Counting and rate stats — exact, fetched when needed

**Where from:** the server asks MLB's stats API for the player's line over a date range: season start through **the day before `game_date`**.

**The spoiler rule:** the range never includes `game_date` or anything after it. If Soto had 20 HR on Friday and Saturday's game is scored on Monday, the card shows 20.

**Where it goes:** the server saves what it fetched and sends it to the phone when the game is set up. The phone keeps its own copy for the hover.

```sql
CREATE TABLE pregame_stats (
  mlb_person_id  INTEGER NOT NULL,
  grp            TEXT NOT NULL,         -- 'hitting' | 'pitching'
  through_date   TEXT NOT NULL,         -- the last day the line includes
  payload        TEXT NOT NULL,         -- raw API stat object
  fetched_at     INTEGER NOT NULL,
  PRIMARY KEY (mlb_person_id, grp, through_date)
);
```

Once a row is saved it is the answer for that player and date; the server does not ask MLB again. Hovering a 2027 game in 2030 does not depend on MLB.

Nothing has to be captured in advance for this half. The call works whenever the game is scored.

Tested 10 December 2026 on one player (`people/{id}/stats?stats=byDateRange&startDate=…&endDate=…`): it returned an 11-game line for a range ending 24 April.

**Two special dates:**

- **Opening day** (no earlier game in the season): the card shows the player's full line from **last season**, labelled as last season.
- **A playoff game:** the card shows the player's **final regular-season line**. Playoff numbers are not added in.

### 9.2 wRC+, wOBA, WAR — saved daily, best effort

MLB cannot give these for a past date: the same date parameters returned the full-season line. They exist only on the day they are saved.

```sql
CREATE TABLE saber_capture (
  mlb_person_id  INTEGER NOT NULL,
  grp            TEXT NOT NULL,         -- 'hitting' | 'pitching'
  captured_on    TEXT NOT NULL,         -- the last completed game day the line reflects
  payload        TEXT NOT NULL,         -- raw API stat object
  PRIMARY KEY (mlb_person_id, grp, captured_on)
);
```

- A server job runs **once a day at a fixed hour** (12:00 UTC, after the last US game has ended) and stamps rows with the US date that just finished.
- It writes a row only when the line changed.
- Lookup for a game: the latest `captured_on` before `game_date`. **Never a later one.**
- A missed day falls back to the nearest earlier row. Accepted by decision: these numbers drift and are not interesting game by game.

### 9.3 Calculated stats stay calculated

The tables hold raw API payloads. dERA, RP/G and wEO+ are functions over them, as in MlbApi today. wEO+ mixes the two halves (its RPPA part from §9.1, its wRC+ part from §9.2), so its two inputs can be a day apart.

> **5% fenced.** Doubleheader: game two shows the same pre-game stats as game one. A player who changed teams during the season comes back as more than one line; the rule for picking is settled when the endpoint is built (MlbApi already filters on `numTeams`).

---

## 10. Where each part lives

| Part | Holds | Notes |
|---|---|---|
| **Engine** | The entry types, the fold, validation | Pure TypeScript. Used by both the phone and the server. |
| **Phone** | The scorer: surface, draft, local store, sync | Also keeps a copy of pre-game stats for the games on it. |
| **Server** | The store of all games; diary folds; pre-game stats; the daily capture; live official pulls | A chamber of Atrium. One file speaks to Atrium; the rest is plain Node and is tested without it. |
| **Stat functions** | dERA, RP/G, wEO+ and the column logic from MlbApi | Pure functions, moved in from MlbApi. Its per-player fetching from the browser does not move. |
| **Stats pages** | Web pages served by the server: the team table, leaders, series, and later the diary, the games scored and their notes | The team table, leaders and series replace MlbApi's screen. Opened in a browser, not in the scorer. |

The folders are in *Architecture*, at the top of this file.

---

## Not verified yet

These belong to the server and the stats. Each is checked when its part is built.

- Whether MLB's API returns all players in one call. The answer decides whether the daily capture (§9.2) is one request or about 1,500, and the leaders want it too.
- Whether the league totals behind the RPPA constant can be asked for by date range, or need their own daily capture.
- The schedule call for season series and current series.
- OPS+ does not appear in the API output seen so far. Dropped unless it turns up.
- How the phone logs in to the server. Atrium's login is a page and a browser's cookie (task `24`).
- How the phone reaches the server. Unless it is told otherwise, Atrium answers only the machine it runs on (task `24`).
- Which machine is on every day for the daily capture. Atrium runs on the developer's Mac; putting it on a server is its second phase (task `22`).

---

## Build stance

- Nail the model before building; the 95% common path before the rare cases.
- Pushback and architectural judgment are wanted over agreement.
- Hold the line between what the *human enters* (physical facts, in order) and what the *machine derives*.
- Default aggressively where correction is cheap; refuse to guess where correction is expensive.
- Where a paper system breaks, ask whether the constraint is the game or the page.
