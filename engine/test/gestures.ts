// Gestures and drafts for the draft's tests, written short.

import assert from 'node:assert/strict';
import { addGesture, readDraft, type Gesture } from '../src/draft.ts';
import type { GameEvent, Runner } from '../src/entries.ts';
import { emptyGame, foldLog, sealIssues } from '../src/fold.ts';
import { playsOf } from '../src/plays.ts';
import { adv, lineup, logOf, pa, pitches, type Unplaced } from './build.ts';

export const idAt = (seq: number) => `e${seq}`;
export const pitch = (letters: string): Gesture[] => pitches(letters).map(({ outcome }) => ({ kind: 'pitch', outcome }));
export const to = (chip: Runner, base: 1 | 2 | 3 | 4): Gesture => ({ kind: 'move', chip, to: base });
export const out = (chip: Runner = 0): Gesture => ({ kind: 'out', chip });

export const single = pa('', adv(0, 0, 1));
export const double = pa('', adv(0, 0, 2));
export const triple = pa('', adv(0, 0, 3));
export const walk = (...forced: Parameters<typeof pa>[1][]) => pa('bbbb', ...forced);
export const auto = (runner: 1 | 2 | 3, base: 2 | 3 | 4) => adv(runner, runner, base, 'forced', { origin: 'auto' });
export const loaded = [triple, pa('', adv(0, 0, 2)), walk()];

export const gameOf = (...entries: Unplaced<GameEvent>[]) => logOf(lineup(), ...entries);

// Reads a draft whose every gesture is taken.
export function read(sealed: GameEvent[], ...gestures: (Gesture | Gesture[])[]) {
  let draft: Gesture[] = [];
  for (const gesture of gestures.flat()) {
    const next = addGesture(sealed, draft, gesture);
    assert.notEqual(next, draft, `not taken: ${JSON.stringify(gesture)}`);
    draft = next;
  }
  const result = readDraft(sealed, draft, idAt);
  const at = Object.fromEntries(result.chips.map(chip => [chip.chip, chip.at]));
  const autos = result.chips.filter(chip => chip.auto).map(chip => chip.chip);
  const advances = result.entries.map(entry => ('advances' in entry ? entry.advances : []));
  const seal = () => {
    assert.deepEqual(sealIssues(sealed, result.entries), []);
    const log = [...sealed, ...result.entries];
    return { log, state: foldLog(log, emptyGame()).state, last: playsOf(log, emptyGame()).at(-1)?.result };
  };
  return { ...result, at, autos, advances, seal };
}
