// The chips on the board stay a touch target apart (docs/SPEC.md §6.2), whatever order the
// scorer moves them in, on the smallest screen and on a usual one.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Gesture } from '../../engine/src/draft.ts';
import { gesture, newGame, seal, viewOf, type Game } from '../src/game.ts';
import { fieldOf, isOff, spotsOf } from '../src/motion.ts';
import { practiceLineup } from '../src/practice-game.ts';

const BOARDS = [fieldOf(360, 330), fieldOf(412, 460)];
const move = (chip: 0 | 1 | 2 | 3, to: 1 | 2 | 3 | 4): Gesture => ({ kind: 'move', chip, to });
const EVERY: Gesture[] = [
  move(1, 1), move(2, 2), move(3, 3), move(0, 1), move(0, 2), move(0, 3), move(0, 4), move(1, 2), move(1, 3), move(1, 4), move(2, 3), move(2, 4), move(3, 4),
  ...([0, 1, 2, 3] as const).map((chip): Gesture => ({ kind: 'out', chip })),
];

// The batters land on these bases, one after another.
function gameWith(...landings: (1 | 2 | 3)[]): Game {
  let game = newGame(practiceLineup);
  for (const landing of landings) {
    const sealed = seal(gesture(game, move(0, landing)));
    assert.equal(sealed.refusal, null);
    game = sealed.game;
  }
  return game;
}

function closest(game: Game): number {
  const { chips } = viewOf(game);
  const seen = chips.filter(chip => !isOff(chip));
  let least = Infinity;
  for (const field of BOARDS) {
    const spots = spotsOf(field, chips);
    seen.forEach((chip, i) => seen.slice(i + 1).forEach(other => {
      const [a, b] = [spots.get(chip.key)!, spots.get(other.key)!];
      least = Math.min(least, Math.hypot(a.x - b.x, a.y - b.y));
    }));
  }
  return least;
}

test('no two chips come closer than 48 in any draft of up to three moves and outs', () => {
  for (const start of [[1], [2], [3], [1, 1], [3, 1], [3, 2], [1, 1, 1]] as (1 | 2 | 3)[][]) {
    let drafts = [gameWith(...start)];
    for (let made = 0; made < 3; made++) {
      drafts = drafts.flatMap(game => EVERY.map(each => gesture(game, each)).filter(next => next !== game));
      for (const game of drafts) assert.ok(closest(game) >= 48, `${start}: ${JSON.stringify(game.draft)}`);
    }
  }
});
