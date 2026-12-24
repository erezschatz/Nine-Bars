// The state of a game as the fold has it after any entry (docs/SPEC.md §4.1), and the
// questions asked of it alone: who bats, who fields, who is up, who is pitching. None of
// it is stored; all of it is what the log gives when read to that point.

import type { EventId, LineupSlot, PlayerId, Side } from './entries.ts';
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
  lineups: { away: LineupSlot[]; home: LineupSlot[] }; // as they stand now, after substitutions
  pitcher: { away: PlayerId | null; home: PlayerId | null }; // null until the lineup entry
  prompt: 'next-batter' | 'end-inning' | 'end-game';
}

export interface Issue {
  eventId: EventId;
  seq: number;
  message: string;
}

export type Report = (message: string) => void;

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

export function battingSide(half: HalfInning): Side {
  return half.side === 'top' ? 'away' : 'home';
}

export function fieldingSide(half: HalfInning): Side {
  return half.side === 'top' ? 'home' : 'away';
}

// Who is at bat: the batting side's slot due up, in its lineup as it stands. Null when
// the lineup has no one there.
export function batterUp(state: GameState): PlayerId | null {
  const side = battingSide(state.half);
  return state.lineups[side][state.battingSlot[side] - 1]?.player ?? null;
}

// The slot that bats after this one.
export function slotAfter(slot: number): number {
  return (slot % 9) + 1;
}

// The batter a plate appearance is credited to: who is up, when he can be named. He
// cannot when the lineup has no one in the slot, and when he is already a chip on the
// bases (placed there by hand, then due up): a player is one chip, so the batter's chip
// is then no one's. The fold, `playOf` and the batting tally all ask this, so a play's
// batter has one answer.
export function namedBatter(state: GameState): PlayerId | null {
  const up = batterUp(state);
  if (up === null || basesOf(state).includes(up)) return null;
  return up;
}

function basesOf(state: GameState): (PlayerId | null)[] {
  return [state.bases[1], state.bases[2], state.bases[3]];
}

// Who is pitching to that batter: the last pitcher named for the side in the field
// (§2.1). Null before the lineup entry.
export function pitcherNow(state: GameState): PlayerId | null {
  return state.pitcher[fieldingSide(state.half)];
}

// A lineup entry always names both pitchers, and only a lineup entry can name the first,
// so a named pitcher means one was folded, whatever its batting orders held.
export function lineupFolded(state: GameState): boolean {
  return state.pitcher.away !== null || state.pitcher.home !== null;
}

export function copyState(state: GameState): GameState {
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
