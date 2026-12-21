// What each plate appearance of a log was (docs/SPEC.md §4.2): its place in the log, the
// batter and the pitcher derived for it, and its result. Worked out as the log is folded,
// so each is read against the state as it stood before that entry. Nothing here is stored.

import { deriveResult, type PlateAppearanceResult } from './derive.ts';
import type { EventId, GameEvent, PlateAppearanceEvent, PlayerId } from './entries.ts';
import { foldEach } from './fold.ts';
import { namedBatter, pitcherNow, type GameState } from './state.ts';

export interface PlayRead {
  batter: PlayerId | null; // null when no one can be named for it (`namedBatter`)
  pitcher: PlayerId | null; // null before the lineup entry
  result: PlateAppearanceResult | null;
}

export interface Play extends PlayRead {
  eventId: EventId;
  seq: number;
}

// What one plate appearance was, read against the state before it: who was at bat, who
// was pitching to him, and its result. The one way to ask, for a sealed entry or a draft
// over the sealed state alike: the entry holds no player, so only the state before it
// says whose it was, and the state after it would name the next batter.
export function playOf(before: GameState, pa: PlateAppearanceEvent): PlayRead {
  return { batter: namedBatter(before), pitcher: pitcherNow(before), result: deriveResult(pa) };
}

// Only the plate appearances the fold applies are listed. Whether it applied one is the
// fold's `applied`, not a rule kept here, so a refusal added to the fold drops the plate
// appearance from this list too.
export function playsOf(log: GameEvent[], start: GameState): Play[] {
  const plays: Play[] = [];
  for (const { entry, before, result } of foldEach(log, start).folded) {
    if (result.applied && entry.kind === 'PA') {
      plays.push({ eventId: entry.id, seq: entry.seq, ...playOf(before, entry) });
    }
  }
  return plays;
}
