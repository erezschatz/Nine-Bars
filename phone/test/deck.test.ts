// The batter on deck sent straight into play, and what the board says of a play (task 09a).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Gesture } from '../../engine/src/draft.ts';
import type { Runner } from '../../engine/src/entries.ts';
import { fromDeck, gesture, newGame, reopen, seal, undo, viewOf, type Game } from '../src/game.ts';
import { practiceLineup } from '../src/practice-game.ts';
import { noteOf } from '../src/words.ts';

const start = () => newGame(practiceLineup);
const ball: Gesture = { kind: 'pitch', outcome: 'ball' };
const swing: Gesture = { kind: 'pitch', outcome: 'swing' };
const move = (chip: Runner, to: 1 | 2 | 3 | 4): Gesture => ({ kind: 'move', chip, to });
const out = (chip: Runner = 0): Gesture => ({ kind: 'out', chip });
const tap = (game: Game, ...gestures: Gesture[]) => gestures.reduce(gesture, game);
const sealed = (game: Game) => seal(game).game;
const board = (game: Game) => Object.fromEntries(viewOf(game).chips.map(chip => [chip.label, chip.at]));
const note = (game: Game) => noteOf(game, viewOf(game));
function sent(game: Game, to: Parameters<typeof fromDeck>[1]): Game {
  const { game: next, refusal } = fromDeck(game, to);
  assert.equal(refusal, null);
  return next;
}
// The bases loaded by three walks, 8 at bat.
const loaded = () => [0, 1, 2].reduce(game => sealed(tap(game, ball, ball, ball, ball)), start());

test('the batter on deck goes straight to a base or out, and one undo takes it all back', () => {
  const walked = tap(start(), ball, ball, ball, ball);
  const single = sent(walked, 1);
  assert.deepEqual(board(single), { 12: 2, 27: 1, 45: 'DECK' });
  assert.equal(single.log.length, 2, 'the walk is sealed');
  assert.equal(undo(single), walked);
  assert.deepEqual([viewOf(sent(walked, 'OUT')).outs, board(sent(walked, 'OUT'))], [1, { 12: 1, 27: 'OUT', 45: 'DECK' }]);
  assert.deepEqual(board(sent(walked, 2)), { 12: 3, 27: 2, 45: 'DECK' });
});

test('after the third out it is the other side\'s batter who goes, in his own half', () => {
  const third = tap(sealed(tap(sealed(tap(start(), out())), out())), out());
  const next = sent(third, 1);
  assert.deepEqual([viewOf(next).half.side, viewOf(next).outs, board(next)], ['bottom', 0, { 7: 1, 14: 'DECK' }]);
});

test('he does not go while another bats, or while the play before cannot stand', () => {
  const batting = tap(start(), ball);
  assert.equal(fromDeck(batting, 1).game, batting);
  assert.equal(fromDeck(batting, 1).refusal, '12 is still at bat');
  const stealing = tap(sealed(tap(start(), move(0, 1))), ball, move(1, 2));
  assert.equal(fromDeck(stealing, 1).game, stealing);
  assert.equal(fromDeck(stealing, 1).refusal, '27 is still at bat');
  const crowded = tap(sealed(tap(start(), move(0, 1))), move(0, 1), move(1, 1));
  assert.equal(crowded.draft.length, 2);
  assert.match(fromDeck(crowded, 1).refusal ?? '', /first/);
});

test('from a reopened play he goes with the count he had, and not over taps already his', () => {
  const single = tap(start(), move(0, 1));
  const counted = reopen(tap(sealed(single), ball, ball));
  const on = sent(counted, 1);
  assert.deepEqual([board(on), viewOf(on).count.balls], [{ 12: 2, 27: 1, 45: 'DECK' }, 2]);
  const stole = reopen(tap(sealed(single), ball, move(1, 2)));
  assert.deepEqual(board(sent(stole, 1)), { 12: 2, 27: 1, 45: 'DECK' });
  // They ended the half on the bases: he leads off next time, and has not batted.
  const third = tap(sealed(tap(sealed(tap(sealed(tap(start(), out())), out())), move(0, 1))), ball, out(1));
  for (const to of [1, 2, 3, 'OUT'] as const) {
    const closed = sent(reopen(third), to);
    assert.deepEqual(closed.draft, third.draft);
    assert.equal(note(closed), '8 is still at bat, and leads off next time (1 out on the play)');
  }
  assert.deepEqual([viewOf(sent(third, 1)).half.side, board(sent(third, 1))], ['bottom', { 7: 1, 14: 'DECK' }], 'with none reopened, the other side bats');
  const landed = reopen(tap(sealed(single), move(0, 1)));
  assert.deepEqual(board(sent(landed, 3)), { 12: 2, 27: 1, 45: 'DECK' }, 'he was on first already');
  // His tap waited for a play that is another now: it is left out, and that is said.
  const lost = tap(reopen(tap(sealed(tap(start(), move(0, 1))), out(1), ball)), move(0, 2));
  const next = sent(lost, 1);
  assert.deepEqual([next.lost > 0, viewOf(next).chips.find(chip => chip.chip === 0)?.at], [true, 0]);
});

test('the note says what the play is, and after the seal what the last one was', () => {
  assert.equal(note(start()), '');
  assert.equal(note(tap(start(), ball)), '');
  const single = tap(loaded(), move(0, 1));
  assert.equal(note(single), '8 single, 12 scored');
  assert.deepEqual(viewOf(single).score, { away: 1, home: 0 });
  assert.deepEqual(viewOf(single).chips.filter(chip => chip.scored).map(chip => chip.label), ['12']);
  assert.equal(note(sealed(single)), 'last play: 8 single, 12 scored');
  assert.equal(note(tap(sealed(single), ball)), 'last play: 8 single, 12 scored');
  assert.equal(note(tap(loaded(), move(0, 4))), '8 home run, 12, 27, 45 and 8 scored');
  assert.equal(note(tap(loaded(), out())), '8 out');
  assert.equal(note(tap(loaded(), out(1), out())), '8 out, 2 outs on the play');
  assert.equal(note(tap(loaded(), swing, swing, swing)), '8 strikeout');
  const dropped = tap(sealed(tap(start(), move(0, 1))), swing, swing, swing, move(0, 1), out(1));
  assert.equal(note(dropped), '27 strikeout, 1 out on the play');
  assert.equal(note(sealed(dropped)), 'last play: 27 strikeout, 1 out on the play');
  assert.equal(note(tap(loaded(), swing, swing, swing, out(1))), '8 strikeout, 2 outs on the play');
  assert.equal(note(tap(start(), swing, swing, swing, move(0, 1))), '12 strikeout');
  assert.equal(note(tap(start(), move(0, 1), out())), '12 single, 1 out on the play');
  assert.equal(note(tap(loaded(), move(0, 1), out(3))), "8 fielder's choice, 1 out on the play");
});

test('the note on a play open again, and on a half that ended on the bases', () => {
  const again = reopen(sealed(tap(start(), move(0, 1))));
  assert.equal(note(again), "12's play is open again (12 single)");
  const two = sealed(tap(sealed(tap(sealed(tap(start(), out())), out())), move(0, 1)));
  const caught = tap(two, ball, out(1));
  assert.equal(note(caught), '8 is still at bat, and leads off next time (1 out on the play)');
  assert.equal(note(sealed(caught)), 'last play: 1 out on the play');
});
