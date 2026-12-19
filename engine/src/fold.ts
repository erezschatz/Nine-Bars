// The fold of docs/SPEC.md §4: the log read from the first entry to the last, giving the
// state of the game. A pure reducer. It never throws: an entry it cannot apply gives an
// Issue and the least-wrong state, so the fold always reaches the end of the log.

import { countOf } from './count.ts';
import { batterAdvances, hitType } from './derive.ts';
import { isPlace, shapeProblem } from './shape.ts';
import { SIDES } from './entries.ts';
import type {
  Advance,
  BaserunningEvent,
  EventId,
  GameEvent,
  LineupEvent,
  LineupSlot,
  PlateAppearanceEvent,
  PlayerId,
  Side,
} from './entries.ts';
import type { Bases } from './force.ts';

export const REGULATION_INNINGS = 9;

export interface HalfInning {
  inning: number;
  side: 'top' | 'bottom';
}

export interface GameState {
  half: HalfInning; // a finished game rests on the last half played
  outs: 0 | 1 | 2;
  count: { balls: number; strikes: number }; // 0-0 after every plate appearance that ended
  bases: Bases;
  score: { away: number; home: number };
  battingSlot: { away: number; home: number }; // 1–9: the slot due up next
  lineups: { away: LineupSlot[]; home: LineupSlot[] };
  pitcher: { away: PlayerId | null; home: PlayerId | null }; // null until the lineup entry
  prompt: 'next-batter' | 'end-inning' | 'end-game';
}

export interface Issue {
  eventId: EventId;
  seq: number;
  message: string;
}

export interface FoldResult {
  state: GameState;
  issues: Issue[];
}

// What applying one entry gives: the fold's result, and whether the entry was folded into
// the state. `applied` is false for an entry refused (wrong shape, after the end of the
// game, a second lineup, a kind not folded yet), true for one applied with an issue (a
// play before the lineup, a batter not derivable). A caller that asks whether an entry
// counted reads this, so a new refusal is made in one place.
export interface EntryResult extends FoldResult {
  applied: boolean;
}

export function emptyGame(): GameState {
  return {
    half: { inning: 1, side: 'top' },
    outs: 0,
    count: { balls: 0, strikes: 0 },
    bases: { 1: null, 2: null, 3: null },
    score: { away: 0, home: 0 },
    battingSlot: { away: 1, home: 1 },
    lineups: { away: [], home: [] },
    pitcher: { away: null, home: null },
    prompt: 'next-batter',
  };
}

export function foldLog(log: GameEvent[], start: GameState): FoldResult {
  const { entries, issues } = logInOrder(log);
  let state = start;
  for (const event of entries) {
    const result = applyEvent(state, event);
    state = result.state;
    issues.push(...result.issues);
  }
  // In log order (§5.2), whichever step found them. Issues at one seq keep the order
  // they were raised in, and those with no place in the log (seq 0) come first.
  issues.sort((a, b) => a.seq - b.seq);
  return { state, issues };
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

export function battingSide(half: HalfInning): Side {
  return half.side === 'top' ? 'away' : 'home';
}

export function batterUp(state: GameState): PlayerId | null {
  const side = battingSide(state.half);
  return state.lineups[side][state.battingSlot[side] - 1]?.player ?? null;
}

// The batter the fold applies a plate appearance for: who is up, or, when no one can be
// derived, the first runner the entry moves from base 0. '' when neither is known.
export function batterOf(state: GameState, pa: PlateAppearanceEvent): PlayerId {
  return batterUp(state) ?? pa.advances.find(advance => advance.from === 0)?.runner ?? '';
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
    return { state, issues, applied: false };
  };

  const problem = shapeProblem(event);
  if (problem !== null) return refused(problem);
  if (state.prompt === 'end-game') return refused('the game is already over');
  switch (event.kind) {
    case 'LINEUP':
      if (lineupFolded(state)) {
        return refused('a second lineup entry; a lineup is corrected by amending the first');
      }
      // A batting order of other than nine is applied as it stands, so the game can be
      // scored on, and said here, on the entry to correct (§2.1: exactly nine).
      for (const side of SIDES) {
        const count = event[side].batting.length;
        if (count !== 9) issue(`the ${side} lineup has ${count} batters, not nine`);
      }
      return { state: applyLineup(state, event), issues, applied: true };
    case 'PA':
    case 'BR':
      if (!lineupFolded(state)) issue('no lineup entry comes before this play');
      return { state: applyPlay(state, event, issue), issues, applied: true };
    case 'SUB':
      return refused('substitution entries are not folded yet');
    case 'PITCHER':
      return refused('pitching-change entries are not folded yet');
    default: {
      // Every kind is named above, so this is a type error the day a kind is added
      // without a case. At run time it is a stored entry of no known kind.
      const unknown: never = event;
      return refused(`an entry of unknown kind ${JSON.stringify((unknown as { kind?: unknown }).kind)}`);
    }
  }
}

type Report = (message: string) => void;

function hasPlace(entry: unknown): entry is GameEvent {
  return typeof entry === 'object' && entry !== null && isPlace((entry as { seq?: unknown }).seq);
}

// A lineup entry always names both pitchers, so a named pitcher means one was folded,
// whatever its batting orders held.
function lineupFolded(state: GameState): boolean {
  return state.pitcher.away !== null || state.pitcher.home !== null;
}

function applyLineup(state: GameState, event: LineupEvent): GameState {
  const next = copyState(state);
  next.lineups = { away: [...event.away.batting], home: [...event.home.batting] };
  next.pitcher = { away: event.away.pitcher, home: event.home.pitcher };
  return next;
}

// One play: a plate appearance or a baserunning entry. The steps, in order:
// what the count gives the batter, which runs count, the advances lead runner first,
// then the end of the plate appearance, the half and the game.
function applyPlay(before: GameState, event: PlateAppearanceEvent | BaserunningEvent, issue: Report): GameState {
  const state = copyState(before);
  const side = battingSide(state.half);
  let advances = [...event.advances];

  let appearanceEnded = false;
  let homeRun = false;
  if (event.kind === 'PA') {
    const { balls, strikes } = countOf(event.pitches);
    const batter = batterUp(state);
    if (batter === null && lineupFolded(state)) {
      issue(`no batter can be derived for ${side} slot ${state.battingSlot[side]}`);
    }
    // In a plate appearance only the batter leaves base 0 (§2.2). Any other runner
    // from base 0 is an issue and is not applied; the count then decides for the batter.
    // With no batter derivable, the first runner from base 0 is taken for him.
    const fromBench = [...new Set(advances.filter(advance => advance.from === 0).map(advance => advance.runner))];
    const batterRunner = batterOf(state, event);
    homeRun = hitType(event, batterRunner) === 4;
    const strays = fromBench.filter(runner => runner !== batterRunner);
    for (const runner of strays) issue(`${runner} leaves base 0, but ${batterRunner} is at bat`);
    advances = advances.filter(advance => !strays.includes(advance.runner));
    if (batterAdvances(advances, batterRunner).length > 0) {
      // An explicit batter advance overrides what the count would give (§2.7).
      appearanceEnded = true;
    } else if (strikes === 3) {
      // The out is the count's whether or not the batter's id can be derived.
      appearanceEnded = true;
      advances.push(countAward(batter ?? '', 'OUT'));
    } else if (balls === 4) {
      appearanceEnded = true;
      if (batter) advances.push(countAward(batter, 1));
    } else {
      issue('the plate appearance has no result: no batter advance, and the count ends nothing');
    }
  }

  const where = new Map<PlayerId, 1 | 2 | 3>();
  for (const base of [1, 2, 3] as const) {
    const runner = state.bases[base];
    if (runner) where.set(runner, base);
  }

  // Whether the entry's runs count reads only the outs that happen: an out refused
  // (its runner is not on its base) neither ends the half nor cancels a run.
  const playable = playableAdvances(leadRunnerFirst(advances), where, issue);
  const outsBefore: number = state.outs;
  const outsInEntry = playable.filter(advance => advance.to === 'OUT').length;
  const runsCount = outsBefore + outsInEntry < 3 || !thirdOutStopsRuns(playable);

  let outs = outsBefore;
  let walkOff = false;
  for (const advance of playable) {
    // After the winning run only the batter's out before first still happens: it came
    // before the run, as on a fly ball caught with the runner tagging from third.
    if (walkOff && !homeRun && !(advance.from === 0 && advance.to === 'OUT')) continue;
    if (advance.to === 'OUT') {
      where.delete(advance.runner);
      outs += 1;
    } else if (advance.to === 4) {
      where.delete(advance.runner);
      if (!runsCount) continue;
      state.score[side] += 1;
      // The winning run ends the game: later advances on the play do not happen,
      // except on a home run, where every runner scores (§4.8).
      if (isWalkOff(state)) walkOff = true;
    } else if (advance.to === 0) {
      issue(`${advance.runner} cannot be sent back to base 0`);
    } else {
      where.set(advance.runner, advance.to);
    }
  }

  state.bases = { 1: null, 2: null, 3: null };
  for (const [runner, base] of where) {
    const there = state.bases[base];
    if (there) issue(`${runner} and ${there} are both ${placeName(base)}`);
    state.bases[base] = runner;
  }

  if (event.kind === 'PA') {
    state.count = appearanceEnded ? { balls: 0, strikes: 0 } : countOf(event.pitches);
  }
  // Only the batter's own plate appearance ending moves the slot. A third out on the
  // bases in a baserunning entry leaves it, and the batter leads off next time (§4.5).
  if (appearanceEnded) state.battingSlot[side] = (state.battingSlot[side] % 9) + 1;

  if (outs > 3) issue('more than three outs in the half');
  if (walkOff) {
    if (outs >= 3) clearHalf(state);
    else state.outs = outs as 0 | 1 | 2;
    state.prompt = 'end-game';
    return state;
  }
  if (outs >= 3) {
    clearHalf(state);
    if (gameOverAfter(state.half, state.score)) {
      state.prompt = 'end-game';
    } else {
      state.half = nextHalf(state.half);
      state.prompt = 'end-inning';
    }
    return state;
  }
  state.outs = outs as 0 | 1 | 2;
  state.prompt = 'next-batter';
  return state;
}

// What the count gives a batter whose entry does not move him. Built inside the fold
// and never stored: the log holds no advance for a plain strikeout or walk.
function countAward(batter: PlayerId, to: 1 | 'OUT'): Advance {
  return { runner: batter, from: 0, to, cause: to === 'OUT' ? 'batted' : 'forced', origin: 'auto' };
}

// The advances that can happen, in the order given: each starts where its runner is at
// that point in the entry, and a runner out or home moves no more. The rest are issues.
function playableAdvances(advances: Advance[], start: Map<PlayerId, 1 | 2 | 3>, issue: Report): Advance[] {
  const where = new Map(start);
  const gone = new Set<PlayerId>();
  return advances.filter(advance => {
    const at = where.get(advance.runner) ?? 0;
    if (gone.has(advance.runner) || at !== advance.from) {
      issue(`${advance.runner} is not ${placeName(advance.from)}`);
      return false;
    }
    if (advance.to === 'OUT' || advance.to === 4) {
      where.delete(advance.runner);
      gone.add(advance.runner);
    } else if (advance.to !== 0) {
      where.set(advance.runner, advance.to);
    }
    return true;
  });
}

// A run does not count when the third out is the batter's before he reaches first, or a
// force out (rule 5.08(a)). An entry's advances carry no order between runners, so if
// any out of the third-out entry is one of those, none of its runs count (§4.8 fences
// the plays where that drops a run that counts).
function thirdOutStopsRuns(advances: Advance[]): boolean {
  return advances.some(advance => advance.to === 'OUT' && (advance.from === 0 || advance.cause === 'forced'));
}

// Each runner's advances keep the order they were written in; between runners, the one
// furthest round goes first, so a run is in before a trailing runner moves.
function leadRunnerFirst(advances: Advance[]): Advance[] {
  const runners: PlayerId[] = [];
  for (const advance of advances) {
    if (!runners.includes(advance.runner)) runners.push(advance.runner);
  }
  const startOf = (runner: PlayerId) => advances.find(advance => advance.runner === runner)?.from ?? 0;
  runners.sort((a, b) => startOf(b) - startOf(a));
  return runners.flatMap(runner => advances.filter(advance => advance.runner === runner));
}

function isWalkOff(state: GameState): boolean {
  return (
    state.half.side === 'bottom' &&
    state.half.inning >= REGULATION_INNINGS &&
    state.score.home > state.score.away
  );
}

// The home side ahead after the top of the ninth or later does not bat; after the bottom
// of the ninth or later, anything but a tie ends the game.
function gameOverAfter(half: HalfInning, score: GameState['score']): boolean {
  if (half.inning < REGULATION_INNINGS) return false;
  if (half.side === 'top') return score.home > score.away;
  return score.home !== score.away;
}

function nextHalf(half: HalfInning): HalfInning {
  return half.side === 'top' ? { inning: half.inning, side: 'bottom' } : { inning: half.inning + 1, side: 'top' };
}

function clearHalf(state: GameState): void {
  state.outs = 0;
  state.bases = { 1: null, 2: null, 3: null };
  state.count = { balls: 0, strikes: 0 };
}

function placeName(base: number): string {
  return ['at the plate', 'on first', 'on second', 'on third', 'home'][base] ?? `on base ${base}`;
}

function copyState(state: GameState): GameState {
  return {
    half: { ...state.half },
    outs: state.outs,
    count: { ...state.count },
    bases: { ...state.bases },
    score: { ...state.score },
    battingSlot: { ...state.battingSlot },
    lineups: { away: [...state.lineups.away], home: [...state.lineups.home] },
    pitcher: { ...state.pitcher },
    prompt: state.prompt,
  };
}
