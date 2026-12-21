// The pitching tally (docs/SPEC.md §4.2): a fold over the log that credits each pitch,
// out, strikeout, walk, hit and run to the pitcher derived for the entry it happened in:
// the last pitcher named for the side in the field before that entry. It reads the log
// and nothing of the batting tally. Nothing here is stored.

import { deriveResult } from './derive.ts';
import type { GameEvent, PlayerId } from './entries.ts';
import { foldEach } from './fold.ts';
import { pitcherNow, type GameState } from './state.ts';

export interface PitchingLine {
  pitches: number;
  battersFaced: number;
  outs: number; // innings pitched, in outs
  strikeouts: number;
  walks: number;
  hits: number;
  runs: number;
}

// One line per pitcher who was pitching when a play was folded, by his id. A play before
// the lineup entry has no pitcher and is credited to no one; the fold has given it its
// issue, as it has a plate appearance with no result, which is no batter faced. A run is charged to whoever is pitching when it scores: charging it to the
// pitcher who put the runner on base is fenced with earned runs (§4.2).
export function pitchingTally(log: GameEvent[], start: GameState): Record<PlayerId, PitchingLine> {
  // Kept in a Map while counting: a player id is any stored string, and a plain object
  // would take one such as 'constructor' for a key it already has.
  const lines = new Map<PlayerId, PitchingLine>();
  const lineOf = (player: PlayerId): PitchingLine => {
    let line = lines.get(player);
    if (line === undefined) {
      line = { pitches: 0, battersFaced: 0, outs: 0, strikeouts: 0, walks: 0, hits: 0, runs: 0 };
      lines.set(player, line);
    }
    return line;
  };

  for (const { entry, before, result } of foldEach(log, start).folded) {
    if (!result.applied || (entry.kind !== 'PA' && entry.kind !== 'BR')) continue;
    const pitcher = pitcherNow(before);
    if (pitcher === null) continue;
    const line = lineOf(pitcher);
    line.outs += result.outs;
    line.runs += result.scored.length;
    if (entry.kind !== 'PA') continue;
    line.pitches += entry.pitches.length;
    const was = deriveResult(entry);
    if (was === null) continue;
    line.battersFaced += 1;
    switch (was) {
      case 'single':
      case 'double':
      case 'triple':
      case 'home-run':
        line.hits += 1;
        break;
      case 'walk':
        line.walks += 1;
        break;
      case 'strikeout':
        line.strikeouts += 1;
        break;
      case 'hit-by-pitch':
      case 'reached-on-error':
      case 'fielders-choice':
      case 'out':
        break; // a batter faced, and nothing else this tally counts
      default: {
        // A new result is a type error here, where its place in the line is decided.
        const unhandled: never = was;
        void unhandled;
      }
    }
  }
  return Object.fromEntries(lines);
}
