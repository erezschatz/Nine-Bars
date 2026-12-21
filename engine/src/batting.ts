// The batting tally (docs/SPEC.md §4.2): a fold over the log that credits each plate
// appearance to the batter derived for it, and each run to the player who scored it. It
// reads the log and nothing of the pitching tally. Nothing here is stored.

import { deriveResult } from './derive.ts';
import type { GameEvent, PlayerId } from './entries.ts';
import { foldEach } from './fold.ts';
import { namedBatter, type GameState } from './state.ts';

export interface BattingLine {
  plateAppearances: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  walks: number;
  strikeouts: number;
  hitByPitch: number;
  runs: number;
}

// One line per player who came to bat or scored, by his id. A plate appearance the fold
// did not apply, one whose batter cannot be derived, and one with no result (still open,
// or ended by an advance whose cause names none) are credited to no one; the fold has
// given each its issue. At-bats and runs batted in are not here: both need the
// sacrifice, which is not derived until the fielding credit is.
export function battingTally(log: GameEvent[], start: GameState): Record<PlayerId, BattingLine> {
  // Kept in a Map while counting: a player id is any stored string, and a plain object
  // would take one such as 'constructor' for a key it already has.
  const lines = new Map<PlayerId, BattingLine>();
  const lineOf = (player: PlayerId): BattingLine => {
    let line = lines.get(player);
    if (line === undefined) {
      line = {
        plateAppearances: 0, hits: 0, doubles: 0, triples: 0, homeRuns: 0,
        walks: 0, strikeouts: 0, hitByPitch: 0, runs: 0,
      };
      lines.set(player, line);
    }
    return line;
  };

  for (const { entry, before, result } of foldEach(log, start).folded) {
    if (!result.applied) continue;
    for (const player of result.scored) {
      if (player !== null) lineOf(player).runs += 1;
    }
    if (entry.kind !== 'PA') continue;
    const batter = namedBatter(before);
    const was = deriveResult(entry);
    if (batter === null || was === null) continue;
    const line = lineOf(batter);
    line.plateAppearances += 1;
    switch (was) {
      case 'single':
        line.hits += 1;
        break;
      case 'double':
        line.hits += 1;
        line.doubles += 1;
        break;
      case 'triple':
        line.hits += 1;
        line.triples += 1;
        break;
      case 'home-run':
        line.hits += 1;
        line.homeRuns += 1;
        break;
      case 'walk':
        line.walks += 1;
        break;
      case 'strikeout':
        line.strikeouts += 1;
        break;
      case 'hit-by-pitch':
        line.hitByPitch += 1;
        break;
      case 'reached-on-error':
      case 'fielders-choice':
      case 'out':
        break; // a plate appearance, and nothing else this tally counts
      default: {
        // A new result is a type error here, where its place in the line is decided.
        const unhandled: never = was;
        void unhandled;
      }
    }
  }
  return Object.fromEntries(lines);
}
