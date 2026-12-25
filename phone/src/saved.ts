// What is kept of a game beside its log, so that it can be opened again after the app was
// killed just as it stood: the taps of the draft, and those each sealed play was made of,
// for "reopen" and undo (docs/SPEC.md §7). Pure: the store writes it and reads it.

import { readDraft, type Gesture } from '../../engine/src/draft.ts';
import type { GameEvent } from '../../engine/src/entries.ts';
import { isGesture } from '../../engine/src/shape.ts';
import { idAt, reopen, type Game, type Play } from './game.ts';

export interface SavedDraft {
  draft: Gesture[];
  plays: { from: number; draft: Gesture[] }[]; // the first first; `from` is the length of the log before it
  open: Gesture[] | null; // while the last play is open again: its taps as corrected so far
  cancelUndone: boolean;
  lost: number;
}

const NOTHING: SavedDraft = { draft: [], plays: [], open: null, cancelUndone: false, lost: 0 };

// The log to be kept with it. A play that is open again stands in it as it was sealed until
// it is sealed anew.
export function logToSave(game: Game): GameEvent[] {
  return (game.reopened ?? game).log;
}

export function draftToSave(game: Game): SavedDraft {
  const kept = game.reopened ?? game;
  const plays: SavedDraft['plays'] = [];
  for (let play = kept.last; play !== null; play = play.last) plays.push({ from: play.log.length, draft: play.draft });
  return { draft: kept.draft, plays: plays.reverse(), open: game.reopened === null ? null : game.draft, cancelUndone: game.cancelUndone, lost: kept.lost };
}

// What was kept, or nothing where it cannot be read or another version of the app wrote it
// otherwise: the log is what counts, and the game has to open.
export function draftFrom(payload: string | undefined): SavedDraft {
  let saved: Partial<SavedDraft> | null = null;
  try {
    saved = JSON.parse(payload ?? 'null');
  } catch {
    return NOTHING;
  }
  const taps = (list: unknown) => Array.isArray(list) && list.every(isGesture);
  if (!taps(saved?.draft) || !Array.isArray(saved?.plays) || !saved.plays.every(play => Number.isInteger(play?.from) && taps(play.draft))) return NOTHING;
  return { ...NOTHING, ...saved, open: taps(saved.open) ? saved.open as Gesture[] : null };
}

export function restore(log: GameEvent[], saved: SavedDraft): Game {
  let last: Play | null = null;
  for (const { from, draft } of saved.plays) {
    const play: Play = { log: log.slice(0, from), draft, last };
    // The log is what counts: taps that do not make what it holds are of no use.
    last = makes(play, log) ? play : null;
  }
  const game: Game = { log, draft: saved.draft, last, before: null, reopened: null, cancelUndone: false, lost: saved.lost };
  if (saved.open === null || last === null) return game;
  const same = JSON.stringify(saved.open) === JSON.stringify(last.draft);
  return { ...reopen(game), draft: same ? last.draft : saved.open, cancelUndone: saved.cancelUndone };
}

function makes(play: Play, log: GameEvent[]): boolean {
  const { entries } = readDraft(play.log, play.draft, idAt);
  const held = log.slice(play.log.length, play.log.length + entries.length);
  const bare = (list: GameEvent[]) => JSON.stringify(list.map(({ id: _, seq, kind, ...rest }) => [seq, kind, rest]));
  return entries.length > 0 && bare(entries) === bare(held);
}
