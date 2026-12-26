// The game in memory: the sealed log and the draft, as the scorer's gestures. Every
// answer here is the engine's; this file only holds the two lists and asks. Each tap makes
// a new game that remembers the one before it, so undo takes back one tap, whatever it did.

import { addGesture, readDraft, type DraftChip, type DraftRead, type Gesture, type PlayRead } from '../../engine/src/draft.ts';
import type { GameEvent, PlayerId, Runner } from '../../engine/src/entries.ts';
import { emptyGame, foldLog, sealIssues, type GameState } from '../../engine/src/fold.ts';
import { newId } from './ids.ts';

// The play being entered, and the log it is entered on.
export interface Play {
  log: GameEvent[];
  draft: Gesture[];
  last: Play | null; // the play sealed before it, as it was entered
}

export interface Game extends Play {
  before: Game | null; // as it stood before the last tap
  reopened: Game | null; // while the last play is open again: the game it was reopened from
  cancelUndone: boolean; // and undo has opened it again after a "cancel"
  lost: number; // the taps made after a reopened play that no longer fitted when it was sealed again
}

export function newGame(lineup: GameEvent): Game {
  return { log: [lineup], draft: [], last: null, before: null, reopened: null, cancelUndone: false, lost: 0 };
}

export interface BoardChip extends Omit<DraftChip, 'chip' | 'at'> {
  chip: Runner | null; // null for the batter on deck: he is not in the play
  at: DraftChip['at'] | 'DECK';
  key: string; // the player, so a chip is the same one before and after a seal
  label: string; // his shirt number
}

// What a play came to, its players by their shirt numbers.
export interface PlayView extends Omit<PlayRead, 'batter' | 'scored'> {
  batter: string;
  scored: string[];
}

export interface BoardView extends Omit<DraftRead, 'chips' | 'onDeck' | 'play'> {
  play: PlayView;
  chips: BoardChip[]; // the play's, and last the batter on deck
  over: boolean; // the game's last play is sealed
}

// Stands in for an entry's id until the play is sealed, when it is given its own.
export const idAt = (seq: number) => `e${seq}`;

export function viewOf(game: Game): BoardView {
  const read = readDraft(game.log, game.draft, idAt);
  const { state } = foldLog(game.log, emptyGame());
  const labelOf = labelsIn(state);
  const chips: BoardChip[] = read.chips.map(chip => ({ ...chip, key: chip.player ?? `chip ${chip.chip}`, label: labelOf(chip.player) }));
  if (read.onDeck !== null) {
    chips.push({ chip: null, player: read.onDeck, at: 'DECK', auto: false, from: null, scored: false, key: read.onDeck, label: labelOf(read.onDeck) });
  }
  return { ...read, play: playIn(state, read.play), chips, over: state.prompt === 'end-game' };
}

// The play sealed last, from its own taps.
export function lastPlay({ last }: Play): PlayView | null {
  if (last === null) return null;
  const { play } = readDraft(last.log, last.draft, idAt);
  return playIn(foldLog(last.log, emptyGame()).state, play);
}

function playIn(state: GameState, play: PlayRead): PlayView {
  const labelOf = labelsIn(state);
  return { ...play, batter: labelOf(play.batter), scored: play.scored.map(labelOf) };
}

function labelsIn({ lineups }: GameState): (player: PlayerId | null) => string {
  const order = [...lineups.away, ...lineups.home];
  return player => String(order.find(slot => slot.player === player)?.uniform ?? '?');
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
  if (draft !== game.draft) return { ...game, draft, before: game, cancelUndone: false, lost: 0 };
  return made.kind === 'pitch' ? forNext(game, made) : game;
}

// The play sealed and the gesture made for the batter who then comes up: one tap, and one undo.
function forNext(game: Game, made: Gesture): Game {
  const sealed = seal(game).game;
  // Not sealed, or the game is over and there is no next batter.
  if (sealed === game) return game;
  // Taps before this one were left out: it would count in their place. It waits with them.
  if (sealed.lost > 0) return sealed;
  const next = gesture(sealed, made);
  return next === sealed ? game : { ...next, before: game };
}

// The batter on deck sent straight to a base or out: the play before is sealed first, or
// says why it cannot stand. In a reopened play he may have taps that waited for it; where
// they took him from the plate, or ended the half on the bases, they are what is shown.
export function fromDeck(game: Game, to: 1 | 2 | 3 | 4 | 'OUT'): { game: Game; refusal: string | null } {
  const view = viewOf(game);
  if (!homeCallsUp(view)) return { game, refusal: `${view.chips.find(chip => chip.at === 0)?.label} is still at bat` };
  const sealed = seal(game);
  if (sealed.game === game) return sealed;
  if (homeCallsUp(viewOf(sealed.game))) return sealed;
  return { game: forNext(game, to === 'OUT' ? { kind: 'out', chip: 0 } : { kind: 'move', chip: 0, to }), refusal: null };
}

// Why a pitch was not taken. The play it would seal may stand, and the taps that waited for
// it (`reopen`) not.
export function pitchRefusal(game: Game): string | null {
  return standing(game) ?? standing(seal(game).game);
}

// In a reopened play it takes back the play's own taps, however they got there, and stops
// at the first; `reopen` closes it.
export function undo(game: Game): Game {
  if (game.reopened === null) return game.before ?? stepBack(game);
  return game.draft.length === 0 ? game : { ...game, draft: game.draft.slice(0, -1), cancelUndone: false, lost: 0 };
}

// The game as it stood before, from the taps themselves: for one opened from the store,
// which keeps the taps and not the game before each.
function stepBack(game: Game): Game {
  if (game.draft.length > 0) return { ...game, draft: game.draft.slice(0, -1), lost: 0 };
  return game.last === null ? game : { ...game, ...game.last, lost: 0 };
}

// Opens the play sealed last again (§3.3). What was tapped since waits, and is made again
// when the play is sealed. With one open already, it is closed as it was; undo then brings
// back what was corrected in it, once, so that undo after undo still goes back in the game.
export function reopen(game: Game): Game {
  if (game.reopened !== null) {
    const corrected = game.draft !== game.reopened.last?.draft;
    if (!corrected || game.cancelUndone) return game.reopened;
    return { ...game.reopened, before: { ...game, cancelUndone: true } };
  }
  return game.last === null ? game : { ...game.last, before: game, reopened: game, cancelUndone: false, lost: 0 };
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
  if (refusal !== null) return { game, refusal };
  const waiting = game.reopened;
  // A play sealed anew replaces its entries, which keep their ids; one it has more is new.
  const replaced = waiting?.last ? readDraft(waiting.last.log, waiting.last.draft, idAt).entries.length : 0;
  const ids = waiting?.log.slice(game.log.length, game.log.length + replaced).map(entry => entry.id) ?? [];
  const log = [...game.log, ...entries.map((entry, i) => ({ ...entry, id: ids[i] ?? newId() }))];
  const draft = waiting === null ? [] : madeAgain(waiting, log);
  const last = { log: game.log, draft: game.draft, last: game.last };
  const lost = (waiting?.draft.length ?? 0) - draft.length;
  return { game: { log, draft, last, before: game, reopened: null, cancelUndone: false, lost }, refusal };
}

// The taps that waited for a reopened play, on the board it now leaves. A chip is named by
// its base (§3.4), so they are taken as long as each is still about the same player.
function madeAgain(waiting: Game, log: GameEvent[]): Gesture[] {
  const was = readDraft(waiting.log, [], idAt).chips;
  const is = readDraft(log, [], idAt).chips;
  let draft: Gesture[] = [];
  for (const made of waiting.draft) {
    const about = made.kind === 'pitch' ? 0 : made.chip;
    const player = is.find(({ chip }) => chip === about)?.player;
    if (player === undefined || player !== was.find(({ chip }) => chip === about)?.player) break;
    const next = addGesture(log, draft, made);
    if (next === draft) break;
    draft = next;
  }
  return draft;
}
