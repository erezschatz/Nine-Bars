// What each plate appearance of a log was (docs/SPEC.md §4.2): its place in the log, the
// batter the fold applied it for, and its result. Worked out as the log is folded, so
// each result is read with the batter as he stood at that entry. Nothing here is stored.

import { deriveResult, type PlateAppearanceResult } from './derive.ts';
import type { EventId, GameEvent, PlateAppearanceEvent, PlayerId } from './entries.ts';
import { applyEvent, batterOf, logInOrder, type GameState } from './fold.ts';

export interface Play {
  eventId: EventId;
  seq: number;
  batter: PlayerId; // '' when no batter can be derived and the entry moves no one from base 0
  result: PlateAppearanceResult | null;
}

// What one plate appearance was, read against the state before it: the batter the fold
// applies it for, and its result. The one way to ask, for a sealed entry or a draft over
// the sealed state alike: `deriveResult` with a batter of the caller's choosing can read
// the next batter's state, or no one, and give a different answer with no issue.
export function playOf(before: GameState, pa: PlateAppearanceEvent): { batter: PlayerId; result: PlateAppearanceResult | null } {
  const batter = batterOf(before, pa);
  return { batter, result: deriveResult(pa, batter) };
}

// Only the plate appearances the fold applies are listed. Whether it applied one is the
// fold's `applied`, not a rule kept here, so a refusal added to the fold drops the plate
// appearance from this list too.
export function playsOf(log: GameEvent[], start: GameState): Play[] {
  const plays: Play[] = [];
  let state = start;
  for (const entry of logInOrder(log).entries) {
    const result = applyEvent(state, entry);
    if (result.applied && entry.kind === 'PA') {
      plays.push({ eventId: entry.id, seq: entry.seq, ...playOf(state, entry) });
    }
    state = result.state;
  }
  return plays;
}
