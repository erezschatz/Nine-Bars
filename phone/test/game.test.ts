// The game the board shows, played by the scorer's taps (task 07).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Gesture } from '../../engine/src/draft.ts';
import type { Runner } from '../../engine/src/entries.ts';
import { gesture, homeCallsUp, newGame, pitchRefusal, reopen, seal, standing, undo, viewOf, type Game } from '../src/game.ts';
import { practiceLineup } from '../src/practice-game.ts';

const start = () => newGame(practiceLineup);
const ball: Gesture = { kind: 'pitch', outcome: 'ball' };
const foulBall: Gesture = { kind: 'pitch', outcome: 'foul' };
const swing: Gesture = { kind: 'pitch', outcome: 'swing' };
const move = (chip: Runner, to: 1 | 2 | 3 | 4): Gesture => ({ kind: 'move', chip, to });
const out = (chip: Runner = 0): Gesture => ({ kind: 'out', chip });

const tap = (game: Game, ...gestures: Gesture[]) => gestures.reduce(gesture, game);
function play(game: Game, ...gestures: Gesture[]): Game {
  const sealed = seal(tap(game, ...gestures));
  assert.equal(sealed.refusal, null);
  return sealed.game;
}
const inPlay = (game: Game) => viewOf(game).chips.filter(chip => chip.chip !== null);
const onDeck = (game: Game) => viewOf(game).chips.filter(chip => chip.at === 'DECK').map(chip => chip.label);
// All of a game but the tap before it: "cancel" is a tap of its own where it dropped a correction.
const shown = (game: Game) => ({ ...game, before: null });
const board = (game: Game) => Object.fromEntries(inPlay(game).map(chip => [chip.label, chip.at]));

test('three half innings: a walk, a strikeout, a double with runners on, an out on the bases', () => {
  let game = play(start(), ball, ball, ball, ball);
  assert.deepEqual(board(game), { 12: 1, 27: 0 });
  game = play(game, move(0, 1));
  assert.deepEqual(board(game), { 12: 2, 27: 1, 45: 0 });
  assert.deepEqual(board(tap(game, move(0, 2))), { 12: 4, 27: 3, 45: 2 });
  game = play(game, move(0, 2));
  assert.deepEqual(board(game), { 27: 3, 45: 2, 8: 0 });
  game = play(game, swing, swing, swing);
  assert.equal(viewOf(game).outs, 1);
  game = play(game, out());
  const caught = tap(game, ball, out(2));
  assert.deepEqual([viewOf(caught).prompt, viewOf(caught).outs, viewOf(caught).batterStays], ['end-inning', 3, true]);
  game = play(game, ball, out(2));
  assert.deepEqual([viewOf(game).half, viewOf(game).prompt], [{ inning: 1, side: 'bottom' }, 'next-batter']);
  for (let i = 0; i < 3; i++) game = play(game, out());
  assert.deepEqual(viewOf(game).half, { inning: 2, side: 'top' });
  assert.deepEqual(board(game), { 19: 0 }, 'the batter at the plate when the runner was caught leads off');
  for (let i = 0; i < 3; i++) game = play(game, swing, swing, swing);
  assert.deepEqual([viewOf(game).half, viewOf(game).outs], [{ inning: 2, side: 'bottom' }, 0]);
});

test('undo takes back the last tap', () => {
  const sealed = play(start(), ball, ball, ball, ball);
  const landed = tap(sealed, ball, move(0, 1));
  assert.deepEqual(board(landed), { 12: 2, 27: 1 });
  assert.deepEqual(board(undo(landed)), { 12: 1, 27: 0 });
  assert.deepEqual(viewOf(undo(landed)).count, { balls: 1, strikes: 0 });
  assert.equal(undo(start()).log.length, 1, 'nothing before the first tap');
});

test('a draft that cannot stand is refused in one line and left open', () => {
  const game = tap(start(), ball);
  const { game: after, refusal } = seal(game);
  assert.equal(after, game);
  assert.match(refusal ?? '', /no result/);
});

test('a pitch that waits for the runners says who is in the way, until they are sorted out', () => {
  const two = play(play(start(), ball, ball, ball, ball), ball, ball, ball, ball);
  const crowded = tap(two, ball, move(1, 2));
  assert.equal(gesture(crowded, ball), crowded);
  assert.match(standing(crowded) ?? '', /runner from first .*runner from second .*both on second/);
  assert.match(standing(tap(two, ball, move(1, 3))) ?? '', /passed/);
  const sorted = tap(crowded, move(2, 3));
  assert.deepEqual(viewOf(tap(sorted, ball)).count, { balls: 2, strikes: 0 });
  const walked = tap(two, ball, ball, ball, ball);
  assert.equal(standing(walked), null, 'nothing to say when the turn is over');
});

test('a finished game says so and takes nothing more', () => {
  let game = start();
  for (let i = 0; i < 51; i++) game = play(game, out());
  game = play(game, move(0, 4));
  for (let i = 0; i < 3; i++) game = viewOf(game).over ? game : play(game, out());
  assert.equal(viewOf(game).over, true);
  assert.equal(gesture(game, ball), game);
  assert.deepEqual(seal(game), { game, refusal: null });
});

test('a pitch after the play is over seals it and goes to the next batter', () => {
  const walked = tap(start(), ball, ball, ball, ball);
  const next = gesture(walked, swing);
  assert.deepEqual([board(next), viewOf(next).count], [{ 12: 1, 27: 0 }, { balls: 0, strikes: 1 }]);
  const bare = (game: Game) => game.log.map(entry => ({ ...entry, id: '' }));
  assert.deepEqual(bare(next), bare(play(start(), ball, ball, ball, ball)), 'the same play as "next batter" seals');
  // Runners may still be moved until then.
  const thrown = tap(play(walked), move(0, 1), out(1), ball);
  assert.deepEqual([board(thrown), viewOf(thrown).outs, viewOf(thrown).count.balls], [{ 27: 1, 45: 0 }, 1, 1]);
});

test('a pitch after the third out opens the other side\'s half, also when it was made on the bases', () => {
  let game = start();
  for (let i = 0; i < 2; i++) game = play(game, out());
  const bottom = tap(game, out(), ball);
  assert.deepEqual([viewOf(bottom).half, board(bottom), viewOf(bottom).count.balls], [{ inning: 1, side: 'bottom' }, { 7: 0 }, 1]);
  const caught = tap(play(game, move(0, 1)), ball, out(1), ball);
  assert.deepEqual([viewOf(caught).half.side, viewOf(caught).count.balls], ['bottom', 1]);
});

test('a play that cannot stand is not sealed by a pitch', () => {
  const crowded = tap(play(play(start(), move(0, 1)), move(0, 1)), move(0, 1), move(1, 3));
  assert.notEqual(standing(crowded), null);
  assert.equal(gesture(crowded, ball), crowded);
});

test('undo goes back past a seal, one tap at a time, to the start of the game', () => {
  const walked = tap(start(), ball, ball, ball, ball);
  const byPitch = gesture(walked, ball);
  assert.equal(undo(byPitch), walked, 'the pitch and the seal it made were one tap');
  const byButton = play(walked);
  assert.equal(undo(byButton), walked);
  assert.equal(undo(gesture(byButton, ball)), byButton);
  // The play taken back can be changed and sealed again.
  const changed = tap(undo(undo(byPitch)), swing, move(0, 2), ball);
  assert.deepEqual(board(changed), { 12: 2, 27: 0 });
  let game = changed;
  for (let taps = 0; game.before !== null; taps++) {
    assert.ok(taps < 20);
    game = undo(game);
  }
  assert.deepEqual([game.log.length, game.draft], [1, []]);
});

test('the next batter waits on deck, and is the one who comes to the plate', () => {
  let game = start();
  assert.deepEqual(onDeck(game), ['27']);
  game = tap(game, ball, ball, ball, ball);
  assert.deepEqual([board(game), onDeck(game)], [{ 12: 1 }, ['27']], 'he waits until the play is sealed');
  const deck = viewOf(game).chips.at(-1);
  game = play(game);
  assert.deepEqual([board(game), onDeck(game)], [{ 12: 1, 27: 0 }, ['45']]);
  assert.equal(viewOf(game).chips.find(chip => chip.at === 0)?.key, deck?.key, 'one chip, that travels');
  assert.deepEqual(onDeck(undo(game)), ['27']);
});

test('after the third out the other side\'s batter is on deck; at the end of the game no one is', () => {
  let game = start();
  for (let i = 0; i < 2; i++) game = play(game, out());
  assert.deepEqual(onDeck(game), ['8']);
  assert.deepEqual(onDeck(tap(game, out())), ['7']);
  for (let i = 2; i < 51; i++) game = play(game, out());
  assert.equal(onDeck(game).length, 1);
  assert.deepEqual(onDeck(tap(game, move(0, 4))), [], 'the winning run is in');
});

test('a tap on home calls for what comes next once the play is over, and is the batter\'s before', () => {
  const calls = (game: Game) => homeCallsUp(viewOf(game));
  assert.equal(calls(start()), false);
  assert.equal(calls(tap(start(), ball)), false);
  for (const over of [[ball, ball, ball, ball], [move(0, 1)], [out()], [swing, swing, swing]]) assert.equal(calls(tap(start(), ...over)), true);
  let game = play(start(), move(0, 1));
  assert.equal(calls(tap(game, ball, out(1))), false, 'an out on the bases, and the batter is still up');
  for (let i = 0; i < 2; i++) game = play(game, out());
  assert.equal(calls(tap(game, ball, out(1))), true, 'the third out');
  let ninth = start();
  for (let i = 0; i < 51; i++) ninth = play(ninth, out());
  ninth = play(ninth, move(0, 3));
  assert.equal(calls(ninth), false);
  const won = tap(ninth, ball, move(3, 4));
  assert.deepEqual([viewOf(won).prompt, calls(won)], ['end-game', true]);
});

test('reopen opens the last play with one tap, and what was tapped since comes back at the seal', () => {
  const walked = tap(start(), ball, ball, ball, ball);
  const later = tap(walked, ball, swing, ball);
  const open = reopen(later);
  assert.deepEqual([board(open), viewOf(open).count.balls, open.log.length], [{ 12: 1 }, 4, 1]);
  const fixed = play(open, move(0, 2));
  assert.deepEqual([board(fixed), viewOf(fixed).count], [{ 12: 2, 27: 0 }, { balls: 2, strikes: 1 }]);
  assert.deepEqual([fixed.log.length, fixed.lost, fixed.reopened], [2, 0, null], 'the play is replaced, not added');
  // A pitch seals it too, and comes after those that waited.
  assert.deepEqual(viewOf(tap(open, move(0, 2), swing)).count, { balls: 2, strikes: 2 });
  assert.deepEqual(viewOf(undo(fixed)).chips, viewOf(tap(open, move(0, 2))).chips);
});

test('undo in a reopened play takes back its taps and stops at its first; reopen again puts it back', () => {
  const later = tap(play(start(), move(0, 1)), swing, swing, foulBall, ball, ball, ball, ball, swing);
  let open = reopen(later);
  assert.equal(viewOf(open).count.balls, 4);
  open = undo(open);
  assert.deepEqual([viewOf(open).count.balls, board(open)], [3, { 12: 1, 27: 0 }]);
  for (let i = 0; i < 20; i++) open = undo(open);
  assert.deepEqual([open.draft, open.log.length], [[], 2]);
  assert.deepEqual(shown(reopen(open)), shown(later));
  const struck = tap(open, swing, swing, swing);
  assert.deepEqual([board(play(struck)), viewOf(play(struck)).count.strikes], [{ 12: 1, 45: 0 }, 1]);
});

test('taps that no longer fit the reopened play are left out, and counted', () => {
  const later = tap(play(start(), move(0, 1)), ball, move(1, 2), ball);
  const out1 = play(undo(reopen(later)), out());
  assert.deepEqual([board(out1), viewOf(out1).count.balls, out1.lost], [{ 27: 0 }, 1, 2]);
  assert.equal(gesture(out1, ball).lost, 0);
  // Another batter is up: nothing of it was his.
  let game = start();
  for (let i = 0; i < 2; i++) game = play(game, out());
  const single = tap(play(game, move(0, 1)), ball, ball);
  const third = play(undo(reopen(single)), out());
  assert.deepEqual([board(third), third.draft, third.lost], [{ 7: 0 }, [], 2]);
});

test('reopen goes one play back, also once the game is over, and nowhere before the first', () => {
  assert.equal(reopen(start()).log.length, 1);
  const fresh = tap(start(), ball);
  assert.equal(reopen(fresh), fresh);
  const twice = play(reopen(play(play(start(), move(0, 1)), move(0, 1))));
  assert.deepEqual(board(reopen(twice)), { 12: 2, 27: 1 }, 'a play sealed again can be opened again');
  let game = start();
  for (let i = 0; i < 51; i++) game = play(game, out());
  game = play(game, move(0, 4));
  assert.equal(viewOf(game).over, true);
  assert.equal(viewOf(play(undo(reopen(game)), out())).over, false);
});

test('undo in a reopened play reaches its first tap, however its taps got there', () => {
  const taps = (game: Game) => game.draft.length;
  // The first pitch sealed the play before it.
  const byPitch = tap(start(), move(0, 1), ball, move(0, 1), swing);
  let open = reopen(byPitch);
  assert.deepEqual([taps(open), open.log.length], [2, 2]);
  open = undo(undo(open));
  assert.deepEqual([open.draft, open.log.length, viewOf(open).count.balls], [[], 2, 0]);
  assert.equal(undo(open), open);
  assert.deepEqual(shown(reopen(open)), shown(byPitch));
  // The taps were made again after the play before it was reopened.
  const again = reopen(play(play(reopen(tap(start(), move(0, 1), ball, ball, move(0, 1))))));
  assert.equal(taps(again), 3);
  assert.equal(taps(undo(again)), 2);
  assert.equal(taps(undo(undo(undo(again)))), 0);
});

test('a pitch that seals a reopened play and the one that waited: the later one is the last', () => {
  const two = tap(reopen(tap(play(start(), move(0, 1)), move(0, 1))), ball);
  assert.deepEqual([two.log.length, viewOf(two).count.balls], [3, 1]);
  const open = reopen(two);
  assert.deepEqual([open.log.length, board(open)], [2, { 12: 2, 27: 1 }]);
  assert.deepEqual([play(open).log.length, viewOf(play(open)).count.balls], [3, 1]);
  assert.equal(undo(two).log.length, 1, 'one tap');
});

test('a pitch refused by the taps that waited says why', () => {
  const crowded = tap(play(start(), move(0, 1)), move(0, 1), move(1, 1));
  const open = reopen(crowded);
  assert.equal(gesture(open, ball), open);
  assert.match(pitchRefusal(open) ?? '', /batter and the runner from first are both on first/);
  assert.deepEqual(board(play(open)), { 12: 1, 27: 1 });
});

test('undo after "cancel" brings the correction back, once', () => {
  const waiting = tap(play(tap(play(start(), move(0, 1)), ball), move(0, 1)), ball, ball);
  const corrected = tap(undo(reopen(waiting)), move(0, 2));
  const closed = reopen(corrected);
  assert.deepEqual([closed.log, closed.draft, closed.reopened], [waiting.log, waiting.draft, null]);
  const again = undo(closed);
  assert.deepEqual([board(again), again.reopened], [board(corrected), waiting]);
  assert.deepEqual(seal(again).game.draft, waiting.draft, 'the taps that waited are untouched');
  // Closed a second time, undo goes on back through the game, to its start.
  let game = reopen(again);
  assert.equal(game, waiting);
  for (let taps = 0; taps < 20; taps += 1) game = undo(game);
  assert.deepEqual([game.log.length, game.draft], [1, []]);
  // Corrected further, there is something to bring back again; with nothing corrected there never is.
  assert.deepEqual(board(undo(reopen(tap(again, move(0, 3))))), board(tap(again, move(0, 3))));
  assert.equal(reopen(reopen(waiting)), waiting);
});

test('taps left out where the ones kept end the half on the bases are still counted', () => {
  const on = play(play(play(start(), move(0, 3)), out()), move(0, 1));
  const waiting = tap(on, ball, ball, out(3), ball, ball);
  const sealed = seal(tap(undo(reopen(waiting)), out())).game;
  assert.deepEqual([sealed.lost, viewOf(sealed).batterStays], [2, true]);
});

test('undo inside a play opened again by undo is a tap like any other', () => {
  const waiting = tap(play(tap(play(start(), move(0, 1)), ball), move(0, 1)), ball, ball);
  const again = undo(reopen(tap(undo(reopen(waiting)), move(0, 2), out(1))));
  const less = undo(again);
  assert.deepEqual(shown(undo(reopen(less))), { ...shown(less), cancelUndone: true });
  assert.equal(reopen(undo(reopen(less))), waiting);
});

test('a pitch is not taken after taps that were left out', () => {
  const reopened = (...waiting: Gesture[]) => tap(undo(reopen(tap(play(start(), move(0, 1)), ...waiting))), move(0, 2));
  // The next batter's play lost its out: it stays open.
  const play27 = reopened(move(0, 1), out(1));
  const sealed = gesture(play27, ball);
  assert.deepEqual([sealed.log.length, sealed.lost, board(sealed), viewOf(sealed).count.balls], [2, 1, { 12: 2, 27: 1 }, 0]);
  assert.equal(undo(sealed), play27);
  // The ball after a single that was left out is not the single batter's.
  const stolen = gesture(reopened(ball, move(1, 2), ball, move(0, 1)), ball);
  assert.deepEqual([board(stolen), viewOf(stolen).count.balls, stolen.lost], [{ 12: 2, 27: 0 }, 1, 3]);
  // Tapped again in order, they give the count there was.
  const count = viewOf(tap(gesture(reopened(ball, move(1, 2), swing, swing), foulBall), swing, swing, foulBall)).count;
  assert.deepEqual([count.balls, count.strikes], [1, 2]);
  // Where everything fits, the pitch goes on from it, as before.
  assert.equal(viewOf(gesture(reopened(ball, ball, swing), swing)).count.strikes, 2);
  const both = gesture(reopened(ball, move(0, 1)), ball);
  assert.deepEqual([both.log.length, board(both), viewOf(both).count.balls], [3, { 12: 2, 27: 1, 45: 0 }, 1]);
});
