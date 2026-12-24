// The fold of docs/SPEC.md §4: the log read from the first entry to the last, giving the
// state of the game. A pure reducer. It never throws: an entry it cannot apply gives an
// Issue and the least-wrong state, so the fold always reaches the end of the log.

import { applyPlay } from './apply.ts';
import { lineupProblems, sidePlayers } from './lineup.ts';
import type { GameEvent, LineupEvent, PitchingChangeEvent, PlayerId, Side, SubstitutionEvent } from './entries.ts';
import { isPlace, shapeProblem } from './shape.ts';
import { battingSide, copyState, emptyGame, lineupFolded } from './state.ts';
import type { GameState, Issue } from './state.ts';

export { REGULATION_INNINGS, battingSide, batterUp, emptyGame, fieldingSide, namedBatter, pitcherNow } from './state.ts';
export type { GameState, HalfInning, Issue } from './state.ts';

export interface FoldResult {
  state: GameState;
  issues: Issue[];
}

// What applying one entry gives: the fold's result, whether the entry was folded into
// the state, and what a play did. `applied` is false for an entry refused (wrong shape,
// after the end of the game, a second lineup, a substitution for a slot the lineup does
// not have), true for one applied with an issue (a play before the lineup, a batter not
// derivable). A caller that asks whether an entry counted reads this, so a new refusal is
// made in one place. `outs` and `scored` are the outs a play made and who scored each run
// that counted; an entry that is not a play, or was refused, made none.
export interface EntryResult extends FoldResult {
  applied: boolean;
  outs: number;
  scored: (PlayerId | null)[];
}

// One entry as it was folded: the state before it, and what applying it gave.
export interface FoldedEntry {
  entry: GameEvent;
  before: GameState;
  result: EntryResult;
}

export function foldLog(log: GameEvent[], start: GameState): FoldResult {
  const { folded, issues } = foldEach(log, start);
  const state = folded.at(-1)?.result.state ?? start;
  return { state, issues };
}

// The fold, entry by entry: every fold over a log (the state, what each plate appearance
// was, the batting tally, the pitching tally) reads this one walk, so each reads an entry
// against the same state before it and the same answer to whether it was applied. The
// issues are the whole log's, in log order (§5.2), whichever step found them: issues at
// one seq keep the order they were raised in, and those with no place in the log (seq 0)
// come first.
export function foldEach(log: GameEvent[], start: GameState): { folded: FoldedEntry[]; issues: Issue[] } {
  const { entries, issues } = logInOrder(log);
  const folded: FoldedEntry[] = [];
  let state = start;
  for (const entry of entries) {
    const result = applyEvent(state, entry);
    folded.push({ entry, before: state, result });
    issues.push(...result.issues);
    state = result.state;
  }
  issues.sort((a, b) => a.seq - b.seq);
  return { folded, issues };
}

// The entries the fold reads, in the order of their seq, and the issues of putting them
// in order. An entry with no place in the log (not an object, or a seq that is not a
// whole number from 1) is
// reported and left out. A string id seen before is the same entry delivered twice (a
// sync, a reopened play sealed again): it is reported and folded once. An entry with no
// string id is never taken for a repeat; the shape check reports it. Two entries sharing
// a seq are both folded, in the order given, with an issue naming both.
export function logInOrder(log: GameEvent[]): { entries: GameEvent[]; issues: Issue[] } {
  const issues: Issue[] = [];
  const placed: GameEvent[] = [];
  const ids = new Set<string>();
  for (const entry of log) {
    if (!hasPlace(entry)) {
      issues.push(...applyEvent(emptyGame(), entry).issues);
    } else if (typeof entry.id === 'string' && ids.has(entry.id)) {
      issues.push({ eventId: entry.id, seq: entry.seq, message: `the entry ${entry.id} is in the log twice` });
    } else {
      if (typeof entry.id === 'string') ids.add(entry.id);
      placed.push(entry);
    }
  }
  const entries = placed.sort((a, b) => a.seq - b.seq);
  for (let i = 1; i < entries.length; i++) {
    const [before, entry] = [entries[i - 1], entries[i]];
    // An entry with no string id is the shape check's to report; it names no one here.
    if (before.seq === entry.seq && typeof before.id === 'string' && typeof entry.id === 'string') {
      issues.push({ eventId: entry.id, seq: entry.seq, message: `${before.id} and ${entry.id} share seq ${entry.seq}` });
    }
  }
  return { entries, issues };
}

export function applyEvent(state: GameState, event: GameEvent): EntryResult {
  const issues: Issue[] = [];
  // An entry with no id or seq of its own is reported with '' and 0 (§4.8).
  const id = typeof event === 'object' && event !== null ? (event as { id?: unknown }).id : undefined;
  const eventId = typeof id === 'string' ? id : '';
  const seq = hasPlace(event) ? event.seq : 0;
  const issue = (message: string) => issues.push({ eventId, seq, message });

  // Every refusal is made here, so `applied` is decided in one place.
  const refused = (message: string): EntryResult => {
    issue(message);
    return { state, issues, applied: false, outs: 0, scored: [] };
  };
  const applied = (next: GameState): EntryResult => ({ state: next, issues, applied: true, outs: 0, scored: [] });

  const problem = shapeProblem(event);
  if (problem !== null) return refused(problem);
  if (state.prompt === 'end-game') return refused('the game is already over');
  switch (event.kind) {
    case 'LINEUP':
      if (lineupFolded(state)) {
        return refused('a second lineup entry; a lineup is corrected by amending the first');
      }
      // What is wrong with a lineup the fold can read is applied as it stands, so the
      // game can be scored on, and said here, on the entry to correct.
      lineupProblems(event).forEach(issue);
      return applied(applyLineup(state, event));
    case 'PA':
    case 'BR': {
      if (!lineupFolded(state)) issue('no lineup entry comes before this play');
      return { ...applyPlay(state, event, issue), issues, applied: true };
    }
    case 'SUB':
      // Before the lineup there is no slot to take, and the lineup entry that follows
      // would be refused as a second one if this were applied.
      if (!lineupFolded(state)) return refused('no lineup entry comes before this substitution');
      if (event.slot < 1 || event.slot > state.lineups[event.side].length) {
        return refused(`the ${event.side} lineup has no slot ${event.slot}`);
      }
      // A substitution naming the slot's own player is a change of position (§4.3), even
      // for a player a lineup entry put on both sides: that is the lineup's issue.
      if (event.player !== undefined && event.player !== state.lineups[event.side][event.slot - 1].player) {
        if (playsFor(state, otherSide(event.side), event.player)) {
          return refused(`${event.player} comes in for ${event.side} slot ${event.slot}, but plays for the ${otherSide(event.side)} side`);
        }
        // One player in two slots would bat twice round and could stand on two bases.
        const held = state.lineups[event.side].findIndex(slot => slot.player === event.player);
        if (held !== -1 && held !== event.slot - 1) {
          return refused(`${event.player} already holds ${event.side} slot ${held + 1}`);
        }
        // Nor can he come in while he is a chip on the bases (placed there by hand).
        const on = runnersBase(state, event.side, event.player);
        if (on !== null) {
          return refused(`${event.player} comes in for ${event.side} slot ${event.slot}, but is already on base ${on}`);
        }
      }
      return applied(applySubstitution(state, event));
    case 'PITCHER':
      // A pitcher named before the lineup would read as a lineup already folded.
      if (!lineupFolded(state)) return refused('no lineup entry comes before this pitching change');
      // Naming the side's own pitcher again changes nothing, whatever the lineup entry said.
      if (event.pitcher !== state.pitcher[event.side] && playsFor(state, otherSide(event.side), event.pitcher)) {
        return refused(`${event.pitcher} comes in to pitch for the ${event.side} side, but plays for the ${otherSide(event.side)} side`);
      }
      return applied(applyPitchingChange(state, event));
    default: {
      // Every kind is named above, so this is a type error the day a kind is added
      // without a case. At run time it is a stored entry of no known kind.
      const unknown: never = event;
      return refused(`an entry of unknown kind ${JSON.stringify((unknown as { kind?: unknown }).kind)}`);
    }
  }
}

// A game is reconciled when its fold gives no issue: every issue is an entry in the
// reconciliation queue, and a game with any is unreconciled and its projections are
// provisional (§5.2). Folded from the start of the game, since that is what a game is.
export function reconciled(log: GameEvent[]): boolean {
  return foldLog(log, emptyGame()).issues.length === 0;
}

// What sealing the draft would add to the reconciliation queue (§5.1): the issues of the
// sealed log and the draft folded as one log, less those the sealed log already has. The
// draft seals only when this is empty. Folded as one log, the draft is checked where the
// log will hold it: a seq or an id the sealed log already has gives the issue the queue
// would show after the seal. A draft is sealed at the end of the log, so one at a free
// seq before a sealed entry is refused on its own account, even when it fits: it would
// re-credit sealed plays with nothing said. An entry added in the past is an amendment
// (§3.3), and its consequences are the queue's. A game already in the queue can still be
// scored on: its own issues do not refuse the draft.
export function sealIssues(sealed: GameEvent[], draft: GameEvent[]): Issue[] {
  const sealedSeqs = new Set(sealed.filter(hasPlace).map(entry => entry.seq));
  const last = lastSeq(sealed);
  const early: Issue[] = draft
    .filter(entry => hasPlace(entry) && entry.seq < last && !sealedSeqs.has(entry.seq))
    .map(entry => ({
      eventId: typeof entry.id === 'string' ? entry.id : '',
      seq: entry.seq,
      message: `the draft is placed at seq ${entry.seq}, before sealed entries; an entry added in the past is an amendment`,
    }));
  const already = new Map<string, number>();
  for (const issue of foldLog(sealed, emptyGame()).issues) {
    const key = issueKey(issue);
    already.set(key, (already.get(key) ?? 0) + 1);
  }
  const added = foldLog([...sealed, ...draft], emptyGame()).issues.filter(issue => {
    const left = already.get(issueKey(issue)) ?? 0;
    if (left === 0) return true;
    already.set(issueKey(issue), left - 1);
    return false;
  });
  // In log order, as the queue has them; at one seq the placement comes first.
  return [...early, ...added].sort((a, b) => a.seq - b.seq);
}

// The last place taken in the log, 0 when there is none. Entries with no place in it are
// passed over: the fold has reported them, and they do not stop the game being scored.
export function lastSeq(log: GameEvent[]): number {
  return Math.max(0, ...log.filter(hasPlace).map(entry => entry.seq));
}

function issueKey(issue: Issue): string {
  return JSON.stringify([issue.eventId, issue.seq, issue.message]);
}

function hasPlace(entry: unknown): entry is GameEvent {
  return typeof entry === 'object' && entry !== null && isPlace((entry as { seq?: unknown }).seq);
}

function applyLineup(state: GameState, event: LineupEvent): GameState {
  const next = copyState(state);
  next.lineups = { away: [...event.away.batting], home: [...event.home.batting] };
  next.pitcher = { away: event.away.pitcher, home: event.home.pitcher };
  return next;
}

// The base a player of this side stands on, or null. Only the side at bat has chips on
// the bases, so a player of the side in the field is on none, whatever his id.
function runnersBase(state: GameState, side: Side, player: PlayerId): 1 | 2 | 3 | null {
  if (side !== battingSide(state.half)) return null;
  return ([1, 2, 3] as const).find(base => state.bases[base] === player) ?? null;
}

function otherSide(side: Side): Side {
  return side === 'away' ? 'home' : 'away';
}

// Whether a side's lineup, as it stands, holds the player, or he is pitching for it. A
// player plays for one side (§5.1), so a substitution or pitching change bringing in the
// other side's player is refused: he would be in both lineups, and could bat for both.
function playsFor(state: GameState, side: Side, player: PlayerId): boolean {
  return sidePlayers(state.lineups[side], state.pitcher[side]).has(player);
}

// One plain swap (§2.1): the incoming player takes the slot, and the outgoing player's
// base if he is on one. An entry that names no player is a change of position for
// whoever holds the slot now, and moves no chip; it stores no id, so it means the same
// after the lineup before it is amended. Who is pitching is not touched: that changes
// only with a pitching-change entry.
function applySubstitution(state: GameState, event: SubstitutionEvent): GameState {
  const next = copyState(state);
  const order = next.lineups[event.side];
  const outgoing = order[event.slot - 1].player;
  const incoming = event.player ?? outgoing;
  // A player who only changes position keeps his shirt number unless the entry gives
  // one; a player coming in has the entry's number or none, never the outgoing player's.
  const uniform = event.uniform ?? (incoming === outgoing ? order[event.slot - 1].uniform : undefined);
  order[event.slot - 1] = {
    player: incoming,
    position: event.position,
    ...(uniform === undefined ? {} : { uniform }),
  };
  const on = runnersBase(next, event.side, outgoing);
  if (on !== null) next.bases[on] = incoming;
  return next;
}

function applyPitchingChange(state: GameState, event: PitchingChangeEvent): GameState {
  const next = copyState(state);
  next.pitcher[event.side] = event.pitcher;
  return next;
}
