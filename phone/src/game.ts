// The game in memory: the sealed log and the draft, as the scorer's gestures. Every
// answer here is the engine's; this file only holds the two lists and asks. Each tap makes
// a new game that remembers the one before it, so undo takes back one tap, whatever it did.

import { addGesture, readDraft, type DraftChip, type DraftRead, type Gesture } from '../../engine/src/draft.ts';
import type { GameEvent, PlayerId, Runner } from '../../engine/src/entries.ts';
import { emptyGame, foldLog, sealIssues } from '../../engine/src/fold.ts';

export interface Game {
  log: GameEvent[];
  draft: Gesture[];
  before: Game | null; // as it stood before the last tap
}

export function newGame(lineup: GameEvent): Game {
  return { log: [lineup], draft: [], before: null };
}

export interface BoardChip extends Omit<DraftChip, 'chip' | 'at'> {
  chip: Runner | null; // null for the batter on deck: he is not in the play
  at: DraftChip['at'] | 'DECK';
  key: string; // the player, so a chip is the same one before and after a seal
  label: string; // his shirt number
}

export interface BoardView extends Omit<DraftRead, 'chips' | 'onDeck'> {
  chips: BoardChip[]; // the play's, and last the batter on deck
  over: boolean; // the game's last play is sealed
}

// Good for one log in memory. The store needs ids no other game has (task 09).
const idAt = (seq: number) => `e${seq}`;

export function viewOf(game: Game): BoardView {
  const read = readDraft(game.log, game.draft, idAt);
  const { state } = foldLog(game.log, emptyGame());
  const order = [...state.lineups.away, ...state.lineups.home];
  const labelOf = (player: PlayerId | null) => String(order.find(slot => slot.player === player)?.uniform ?? '?');
  const chips: BoardChip[] = read.chips.map(chip => ({ ...chip, key: chip.player ?? `chip ${chip.chip}`, label: labelOf(chip.player) }));
  if (read.onDeck !== null) {
    chips.push({ chip: null, player: read.onDeck, at: 'DECK', auto: false, key: read.onDeck, label: labelOf(read.onDeck) });
  }
  return { ...read, chips, over: state.prompt === 'end-game' };
}

// Whether a tap on home, with no chip selected, calls for what comes next and is not the
// batter's: no one stands at the plate, or the half or the game ended on the bases (§6.6).
export function homeCallsUp({ chips, prompt }: BoardView): boolean {
  return prompt !== 'next-batter' || !chips.some(chip => chip.at === 0);
}

// The same game when the gesture has nothing to act on. A pitch the draft has no place for
// is the next batter's: the play is sealed first, where it can be (§3.2).
export function gesture(game: Game, made: Gesture): Game {
  const draft = addGesture(game.log, game.draft, made);
  if (draft !== game.draft) return { log: game.log, draft, before: game };
  return made.kind === 'pitch' ? pitchToNext(game, made) : game;
}

function pitchToNext(game: Game, pitch: Gesture): Game {
  const { log } = seal(game).game;
  const draft = addGesture(log, [], pitch);
  // Not sealed, or the game is over and there is no next batter.
  return log === game.log || draft.length === 0 ? game : { log, draft, before: game };
}

export function undo(game: Game): Game {
  return game.before ?? game;
}

// Why the draft cannot stand as it is, in one line, or null when it can. The seal is
// refused with it, and a pitch that has to wait for the runners says it too (§3.4).
export function standing(game: Game): string | null {
  const { entries } = readDraft(game.log, game.draft, idAt);
  return entries.length === 0 ? null : sealIssues(game.log, entries)[0]?.message ?? null;
}

// Seals the draft, or says why it cannot stand and leaves it open.
export function seal(game: Game): { game: Game; refusal: string | null } {
  const { entries } = readDraft(game.log, game.draft, idAt);
  if (entries.length === 0) return { game, refusal: null };
  const refusal = standing(game);
  return refusal === null ? { game: { log: [...game.log, ...entries], draft: [], before: game }, refusal } : { game, refusal };
}
