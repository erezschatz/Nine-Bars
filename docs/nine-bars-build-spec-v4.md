# Nine Bars — Build Spec v4

One document. It replaces Build Spec v3 and the v3.1 patch, and carries the decisions of 19 December 2026. Where this document and an older one disagree, this one is right.

Nine Bars is one system with three parts: the **scorer** (the phone app that replaces a paper Reisner card), the **diary** (everything the scorer has scored, kept and queried), and the **official stats** (pulled from MLB, the job MlbApi does today). MlbApi merges into Nine Bars and stays in use until its replacement is stable.

Sections 1–5 are the scoring machine and its laws. Sections 6–7 are the phone surface and storage. Sections 8–10 are the system around the scorer. Section 11 is the phase plan. Rare cases stay fenced inside each section ("5% fenced") so they cannot bloat the common path.

**Stack**

- **Engine:** plain TypeScript, no dependencies, tested with `node --test`.
- **Phone:** React Native (Expo), phone-first, portrait. SQLite on the device (`expo-sqlite`). The React Native vs Kotlin question is still open and is settled before phase 1 starts; phase 0 does not depend on it (see Open items).
- **Server:** standalone Node, TypeScript, SQLite. It is mounted in Atrium later, once Atrium's API for hosted apps is settled.
- Single scorer, single device, no collaboration.

---

## Words used in this document

| Word | Meaning |
|---|---|
| **Chip** | A player's marker on the diamond. |
| **Entry** | One record in a game's log: the lineup, a plate appearance, a baserunning play, a substitution or a pitching change. In code it is a `GameEvent`. |
| **Log** | A game's entries, in order. The log is the game; everything else is computed from it. |
| **Fold** | Reading the log from the first entry to the last and computing something from it: the current state, a box score, a player's totals. |
| **Draft** | The play being entered right now. Nothing in it is saved to the log yet. |
| **Seal** | Saving the draft to the log. Happens when the next batter is pulled or the inning ends. |
| **Diary** | The games the scorer has scored, and anything computed from them. |
| **Pre-game stats** | A player's official numbers as they stood before the game being scored. Fetched from MLB, shown when hovering the player on the card. |
| **Daily capture** | The server saving, once a day, the stats MLB cannot give for a past date (wRC+, wOBA, WAR). |
| **Live official stats** | Official numbers as they are right now, pulled from MLB when asked for. |

---

## What changed from v3 and the v3.1 patch

| § | Change | Why |
|---|---|---|
| — | One document; the system is named Nine Bars and includes MlbApi | Decided 12 and 19 December |
| Stack | Server is standalone Node, not a Deno API inside Atrium | Atrium is being rewritten; its API for hosted apps is not settled |
| 2.1 | The lineup is the first entry of every game's log | v3 saved plays but never said where the list of who is playing is saved |
| 2.1 | The pitcher is recorded separately from the batting order | With the DH he is not one of the nine batters, and he is tallied on his own in any case |
| 2.1, 11 | Substitutions and pitching changes are entries, and are in phase 1 | Every real game has them; a game scored without them stores wrong player ids |
| 4 | `emptyGame()` takes no arguments | The lineup now comes from the log |
| 7 | Sync sends a whole game and the server replaces its copy; the phone can pull a game back | Row-by-row sync never tells the server about a removed entry |
| 7 | Rule for creating players, teams and games: look up by MLB id first, flag similar names | Without it the same player gets two ids |
| 9 | Pre-game stats are saved on the server once fetched | Hovering an old game must not depend on MLB still answering for that date |
| 9 | Rules for opening day and playoff games | The date range was empty or undefined in both cases |
| 9 | Daily capture runs at a fixed hour | "After the last game ends" is hard to detect |
| 11 | Two small experiments get a fixed place in the order | One decides the size of the daily capture; the other gives real games to test the engine |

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
  seq: number;            // position in the log. The fold depends on it.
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
  player: PlayerId;       // the player coming in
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

**A substitution is one plain swap.** It covers a pinch hitter, a pinch runner, a defensive replacement and a player changing position (same player, new position). If the player going out is on base, the incoming player takes his chip.

**What is deliberately absent from a play.** No `half`. No `battingSlot`. No `batter`. No `pitcher`. All are derived by the fold:

- `half` is a function of accumulated outs.
- `battingSlot` is a function of accumulated sealed plate appearances, minus the §4.5 suppression.
- `batter` is a function of `battingSlot` and the lineup as it stands at that point in the log.
- `pitcher` is the last pitcher named for the fielding side at that point in the log.

Storing them is what made correcting an old play into bookkeeping: change inning 2's out into a run and every later play carries a stale inning and a stale slot that a human has to rewrite. With none of it stored, the correction is arithmetic the fold already does.

> **5% fenced.** A change made in the middle of a plate appearance (a pitcher pulled at 2-1). In phase 1 the change is logged before the current plate appearance, so that whole plate appearance goes to the new pitcher or batter. If that ever matters, `SUB` and `PITCHER` get the same optional `timing` that baserunning entries have (§2.4). Additive.

### 2.2 The advance — where causation lives

An advance is the atom of state change. An out is an advance whose destination is `OUT`. A run is an advance to base `4`. A placed runner is an advance *from* base `0`.

```typescript
interface Advance {
  runner: PlayerId;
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
```

**Why `cause` is mandatory.** Two consumers, neither optional. (1) Conservative automation: `forced` is the only cause the machine may author, and it is what authorises moving a chip unasked. (2) The hit-vs-error distinction: `batted` vs `error` vs `fielderschoice` is the difference between a single, a reached-on-error and a fielder's choice landing the batter on the same base.

Earned-run reconstruction is a third consumer and gets **no vote on the schema**. It is another fold, addable any time or never.

### 2.3 The pitch

```typescript
type PitchOutcome = 'ball' | 'called' | 'swing' | 'foul';   // 'called' and 'swing' are strikes
interface Pitch { outcome: PitchOutcome }
```

Walk, strikeout and K-vs-ꓘ are derived from this array. The scorer never taps "walk" or "strikeout".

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

> **5% fenced.** The **extra-innings placed runner** needs no support. `Base` includes `0`, so a chip appearing on 2nd is an ordinary advance from nowhere, `{ from: 0, to: 2 }`, placed by hand. When an earned-run fold needs to know that run is unearned by rule, add `'placed'` to `AdvanceCause`; that is the whole change. **Rule variants** (seven-inning doubleheaders, mercy rules) get no configuration until one of them actually stops the scorer. Regulation is nine innings, written as a constant.
>
> The general test: does the rare case *degrade* the record or *block* it? Nothing here blocks.

### 2.7 What is never stored (derived only)

- the **result** of a plate appearance (single / double / triple / HR / walk / K / HBP / ROE / FC / sac)
- **K vs ꓘ** (the last strike's `outcome`)
- **inning and half**, base **occupancy**, **outs**, **count**, **score**
- **batting slot**, **who is at bat**, **who is pitching**
- whether to prompt "next batter", "end inning" or "end game"
- whether the game is **finished**
- RBI, hits, errors, earned runs, pitcher tallies, every box-score and line-score number

> **5% fenced.** Dropped third strike: three strikes (which would derive a K) *plus* an explicit batter advance to 1st or OUT. Rule: **an explicit batter advance overrides a count-derived strikeout.** No special entry kind. The same shape handles HBP: a `flags: ['hbp']` batter advance to 1st that suppresses an otherwise-derived ball-four walk.

---

## 3. Draft and seal

Live entry is a **draft**: a fully reversible scratch space holding the current batter's pitches, any baserunning during his plate appearance, the action that ends it, and the advances that follow. At the seal it becomes one or more log entries.

The board shows **the draft folded over the last sealed state**. Undo within the current play is just editing the draft; nothing is saved, so it is free.

Lineups, substitutions and pitching changes do not go through the draft. They are entered in their own panel and saved as entries at once.

### 3.1 The draft may be illegal

**The draft may hold states baseball does not allow**: two chips on third, the batter landing on an occupied base. Legality is checked only at the seal (§5.1).

This matches how scoring happens: the scorer knows the batter pulled into second before sorting out where the runner from first ended up.

### 3.2 When the draft seals

A real baseball moment, not a UI invention:

- **"Next batter" pulled** ⇒ the draft is sealed into the log.
- The window between *batter landed* and *next batter pulled* matters: it is where a trail runner goes first-to-third, scores, or is thrown out on the throw. §6.4 protects it physically.
- When the fold reports the half is over, the prompt becomes **"end inning"**. Same mechanic, different label.

### 3.3 Reopen and amend

- **Reopen the play just sealed** is one tap: pull the last entry or entries back into the draft, fix, seal again.
- **Amend any past entry**: edit it in place, fold the whole log again, reconcile (§5.2).

Both are the same operation at different distances. Because entries carry no derived context (§2.1), folding again recomputes innings, slots, pitchers, outs, score and occupancy for everything after, with no manual bookkeeping.

> **5% fenced.** Walk-off: the fold detects the winning run during a plate appearance and stops further advancement; "end game" replaces "end inning".

---

## 4. The fold engine

A **pure reducer**: deterministic, no side effects, no database, no network, no `Date.now()`, no randomness.

```typescript
interface FoldResult { state: GameState; issues: Issue[] }

function applyEvent(state: GameState, event: GameEvent): FoldResult;

const { state, issues } = foldLog(log, emptyGame());
```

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
  half: HalfInning;                            // { inning: number; side: 'top' | 'bottom' }
  outs: 0 | 1 | 2;                             // 3 ends the half; never a resting state
  count: { balls: number; strikes: number };   // meaningful only mid-draft
  bases: Record<1 | 2 | 3, PlayerId | null>;
  score: { away: number; home: number };
  battingSlot: { away: number; home: number }; // derived; the §4.5 carryover lives here
  lineups: { away: LineupSlot[]; home: LineupSlot[] };  // as they stand now, after substitutions
  pitcher: { away: PlayerId; home: PlayerId };          // who is pitching for each side now
  prompt: 'next-batter' | 'end-inning' | 'end-game';
}
```

**A game is finished when its fold ends at `end-game`.** Nothing is stored for it. A game the scorer stopped in the 6th is unfinished, and the diary does not count it as a result (§8).

> **5% fenced.** A game called early (rain) cannot be detected by the fold. When one comes up, `games` gets a nullable "called" mark. Additive; not needed from the start.

### 4.2 Derivation functions

Pure helpers over a single entry or the state: `deriveResult(pa)`, `isStrikeout(pitches, advances)`, `hitType(pa)`, `batterFor(slot, lineups)`. The UI and the projections call these. Never stored.

**Batter tallies and pitcher tallies are two separate folds.** The batting fold credits each plate appearance to the batter derived for it. The pitching fold credits each pitch, out, strikeout, walk, hit and run to the pitcher derived for it. Neither reads the other.

### 4.3 Lineups, substitutions and pitching changes in the fold

- `LINEUP` sets `lineups` and `pitcher` for both sides.
- `SUB` replaces the occupant of one batting slot. If the outgoing player is on a base, the incoming player takes that base.
- `PITCHER` sets `pitcher` for one side.
- A `SUB` or `PITCHER` naming a slot or side that does not exist yields an `Issue`.

### 4.4 Force chain — one rule for every landing base

```typescript
// L = the base the batter chip lands on (1 for a walk/HBP award; 1–4 for a batted ball).
// Runs against the base state AFTER any explicit outs already in the draft are applied.
// Batter out ⇒ no L ⇒ no forces at all.
function forceChain(bases: Bases, L: Base): Advance[] {
  const forced: Advance[] = [];
  let floor = L;                        // the highest base a trailing runner must clear
  for (const b of [1, 2, 3] as const) { // ascending: closest to the batter first
    const runner = bases[b];
    if (!runner) continue;
    if (b > floor) { floor = b; continue; }   // has a base to hold — NOT forced, do not touch
    const to = Math.min(floor + 1, 4) as Base;
    forced.push({ runner, from: b, to, cause: 'forced', origin: 'auto' });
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

Rollback is a **draft operation**, not a reducer concern. Tapping a provisional chip offers "undo this advance", which removes that `origin: 'auto'` advance from the draft and re-runs `forceChain`. After the seal, use §3.3.

### 4.7 Test surface

The most-tested part of the build.

- `forceChain` across every base-occupancy × L combination (8 × 4; enumerate them all)
- the L=2 held-runner-on-third case, asserted explicitly as "no advance generated"
- walk / strikeout count resolution; K vs ꓘ; D3K override
- third-out-on-the-bases slot carryover, and that the abandoned draft leaves no trace
- walk-off truncation
- baserunning timing round-trip: a steal on the 2-1 pitch and a pickoff between pitches reconstruct distinctly
- a log with no leading `LINEUP` yields an issue and does not throw
- a DH lineup and a pitcher-bats lineup both fold; the pitcher is right in both
- `SUB`: the batter derived after a pinch hitter is the pinch hitter; a pinch runner takes the base
- `PITCHER`: outs and strikeouts before and after a change go to the right pitcher
- derived-context check: for any log, every play's derived half, slot, batter and pitcher are as expected
- **amend-and-refold:** amend an early entry and assert the whole game after it recomputes, with the expected `Issue` list
- amend the lineup (swap one player for another) and assert what the fold reports (see Open items, first entry)
- the reducer never throws, for any entry against any state

---

## 5. Validation and reconciliation

With corrections changing the log in place, this is the safety mechanism.

### 5.1 Validation at the seal

The draft must be legal before it is saved. Rejected: two chips on one base; a runner passing a runner ahead of him; more than three outs in a half; an advance from a base the runner does not occupy; a batter advance when the batter is already out.

A rejection says *which chip* and *why*, in one line, and leaves the draft open.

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

**Nothing is auto-dropped and nothing is auto-accepted.** A game with a non-empty queue is flagged as unreconciled and its projections are marked provisional.

---

## 6. The phone surface

Portrait, locked. One screen. The board never navigates away, never swaps, never repopulates.

Three elements on the surface: **pitch keypad**, **persistent diamond**, **chip-to-OUT**.

### 6.1 Vertical zones

```
┌─────────────────────────┐
│  inning · outs · count  │  status strip — glanceable, never interactive
├─────────────────────────┤
│                         │
│        DIAMOND          │  ~55% — chips, always the same board
│                         │
├─────────────────────────┤
│  [ next batter ]  [↶]   │  seal + undo — deliberately OUT of the thumb arc (§6.4)
├─────────────────────────┤
│ [called] [swing] [foul] │
│ [        ball        ]  │  ~30% — keypad, in the thumb arc
└─────────────────────────┘
```

`ball` is the most-pressed key and gets a full-width bar at the bottom of the reach arc. A foul cannot be the third strike; the keypad does not know that, the fold does. Most plate appearances need **zero** taps beyond pitches.

### 6.2 Targets and feedback

- Minimum 48dp touch targets. Chips are visually small and carry a tap area well beyond their drawn size.
- **Haptics carry state.** Light impact when a chip lands; a distinct double-tick when the machine auto-applies a run.
- The screen stays awake for the whole session.

### 6.3 Provisional rendering

Advances with `origin: 'auto'` render outlined, not filled, until the play seals. Tapping one offers rollback.

### 6.4 Protecting the window after the batter lands

- **"Next batter" sits outside the thumb arc**, above the keypad. It requires a deliberate reach.
- Undo sits beside it, equally reachable.

### 6.5 Notation

A progression is annotated by the player who caused it, in one of two conventions:

```typescript
type Notation = 'uniform' | 'position';
```

`uniform` writes his shirt number; `position` writes his fielding position. Both are legitimate, and uniform numbers fail outright on Jackie Robinson Day or in a local league with plain shirts. This is a **display setting**. Both come from the lineup in the log.

### 6.6 Out target

Tap a chip to select it (no selection ⇒ the batter), then `out`. There is no out menu, and no `single` / `double` / `in-play` buttons: moving the chip **is** the in-play declaration.

### 6.7 Summoned panels

Off the common path, opened when needed:

- **Lineup** — set both batting orders and starting pitchers before the first pitch. Phase 1.
- **Substitution** and **pitching change** — the plain swap. Phase 1.
- Fielding-credit pad; error / FC / sac / HBP flags; stats; full scorecard views; the reconciliation queue.

**Fielding credit is a separate dimension.** A runner's net result ("out between 2nd and 3rd") and the fielding credit ("2-4-5-6-5t") are independent; one gesture must not carry both. Chip movement gives the result; a position pad (1–9 plus tag/force/error modifiers) gives the credit and fills `Advance.credit`.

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

**Live official stats** (pulled on request, nothing kept), shown on the stats pages (§10):

- **the team table**: every player on a team with his stat columns, hitters and pitchers, as MlbApi shows it today. Columns can be added and removed, calculated columns (dERA, RP/G, wEO+) are kept, and pitchers show games and innings, not only an innings-per-game average
- a player's full line, for "X out of his Y"
- season series and current series between two teams
- the leader in each column, calculated columns included

**Import** (an experiment first, §11): MLB's play-by-play converted into a Nine Bars log. It gives any MLB game as a scorecard, a comparison of a scored card against the official scorer, and real games as tests for the engine. It is an import only, never a live fill of a game being scored.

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
| **Server** | The store of all games; diary folds; pre-game stats; the daily capture; live official pulls | Standalone Node. Mounted in Atrium later. |
| **Stat functions** | dERA, RP/G, wEO+ and the column logic from MlbApi | Pure functions, moved in from MlbApi. Its per-player fetching from the browser does not move. |
| **Stats pages** | Web pages served by the server: the team table, leaders, series, and later the diary | This is the part that replaces MlbApi's screen. Opened in a browser, not in the scorer. |

Repository layout follows the same five parts. It is fixed during scaffolding.

---

## 11. Phase plan

**Phase 0 — the engine. No UI, no storage.** The entry schema (§2) including lineup, substitution and pitching-change entries; the fold (§4) with `forceChain`, derived inning / slot / batter / pitcher, slot suppression, the never-throwing reducer; validation and reconciliation (§5). Plain TypeScript, `node --test`. This is most of the thinking and it is where the design either holds or does not.

**Experiment A — any time, independent of the scorer.** Check whether MLB's API returns all players in one call. The answer decides whether the daily capture is one request or about 1,500.

**Experiment B — right after phase 0.** Convert one official MLB play-by-play into a Nine Bars log and fold it. If it works, real games become engine tests.

**Phase 1 — the 95% path.** The three-element surface (§6); the draft / seal / reopen loop (§3) with illegal-draft tolerance and seal validation; the store with its keys (§7); the lineup panel; the plain substitution and the pitching change; the live fold driving the board and the prompt.

**Phase 1 excludes:** changes in the middle of a plate appearance; the fielding-credit pad; WP/PB refinement; earned runs; box / line / play-by-play / traditional-card views; Retrosheet; sync; the e-ink board variant.

**Server track — alongside, independent of the scorer.** The server skeleton, the team table on a stats page (§8, the screen MlbApi has today), the daily capture (§9.2) and the pre-game stats endpoint (§9.1). MlbApi is retired only when the team table here does everything it does. Useful for the podcast with zero scored games. The daily capture cannot fill in days it missed, so it is worth having running before opening day; a late start costs only those days.

**Once the scorer and the server both exist:** sync (§7.2); lineup pre-filled from MLB's roster for the game; the hover showing pre-game stats.

**Later, each additive:** diary folds, live official pulls, leaders, column configuration, play-by-play import, projections, fielding credit, Retrosheet. A new view is a new fold with no schema change. Nothing here reaches back and reshapes phase 1.

---

## Open items

1. **`Advance.runner` stores a player id the fold could work out.** A play stores who the runner is, although the fold already knows who occupies the base he leaves from. If a lineup entry is corrected (wrong player picked), every advance of that player still names the old id. Either the correction rewrites those ids, or advances stop storing the id except for a placed runner. To be decided in phase 0, with the amend-the-lineup test (§4.7) as the judge.
2. **React Native or Kotlin for the phone.** Settled before phase 1. The board is the fold running live on the draft, so a Kotlin phone means a second engine or a web view running the TypeScript one.
3. **Experiment A:** the all-players call (leaders and the daily capture want it).
4. Whether the league totals behind the RPPA constant can be asked for by date range, or need their own daily capture.
5. The schedule call for season series and current series.
6. **Experiment B:** whether play-by-play runner movements map cleanly onto `Advance` with a `cause`.
7. OPS+ does not appear in the API output seen so far. Dropped unless it turns up.
8. How the server is mounted in Atrium, once Atrium's API exists.

---

## Build stance

- Nail the model before building; the 95% common path before the rare cases.
- Pushback and architectural judgment are wanted over agreement.
- Hold the line between what the *human enters* (physical facts, in order) and what the *machine derives*.
- Default aggressively where correction is cheap; refuse to guess where correction is expensive.
- Where a paper system breaks, ask whether the constraint is the game or the page.
