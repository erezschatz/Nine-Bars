import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOf, playsOf } from '../src/plays.ts';
import { emptyGame, foldLog } from '../src/fold.ts';
import { adv, br, lineup, logOf, pa, quietHalf, quietInnings, strikeout, team } from './build.ts';

test('each plate appearance of a log comes back with its batter and its result', () => {
  const log = logOf(
    lineup(),
    pa('ccs'),
    pa('bbbb'),
    br(1, true, adv(1, 1, 2, 'stolen')),
    pa('b', adv(0, 0, 2), adv(2, 2, 4, 'discretionary')),
    pa('fsc'),
  );
  assert.deepEqual(playsOf(log, emptyGame()), [
    { eventId: 'e2', seq: 2, batter: 'a1', pitcher: 'h1', result: 'strikeout' },
    { eventId: 'e3', seq: 3, batter: 'a2', pitcher: 'h1', result: 'walk' },
    { eventId: 'e5', seq: 5, batter: 'a3', pitcher: 'h1', result: 'double' },
    { eventId: 'e6', seq: 6, batter: 'a4', pitcher: 'h1', result: 'strikeout' },
  ]);
});

test('where no batter can be derived, the play has its result and no batter', () => {
  const short = { ...lineup(), away: { batting: team('a').slice(0, 8), pitcher: 'ap' } };
  const log = logOf(short, ...quietInnings(2), strikeout(), strikeout(), pa('', adv(0, 0, 2)));
  const last = playsOf(log, emptyGame()).at(-1);
  assert.deepEqual(last, { eventId: 'e16', seq: 16, batter: null, pitcher: 'h1', result: 'double' });
});

test('a plate appearance the fold does not apply is not listed', () => {
  const log = logOf(lineup(), ...quietHalf(), pa('', adv(0, 0, 4)), ...quietHalf(), ...quietInnings(7), ...quietHalf(), strikeout());
  const plays = playsOf(log, emptyGame());
  assert.equal(plays.length, 3 * 17 + 1);
  assert.notEqual(plays.at(-1)?.seq, log.length);
});

test('one plate appearance, sealed or a draft, reads its batter from the state before it', () => {
  const short = { ...lineup(), away: { batting: team('a').slice(0, 8), pitcher: 'ap' } };
  const before = foldLog(logOf(short, ...quietInnings(2), strikeout(), strikeout()), emptyGame()).state;
  // Slot 9 is empty: the draft has its result and no batter, as playsOf has it.
  assert.deepEqual(playOf(before, { ...pa('', adv(0, 0, 2)), id: 'd', seq: 99 }), { batter: null, pitcher: 'h1', result: 'double' });

  // Read against the state before it, a sealed double is a double, not the next batter's null.
  const sealed = { ...pa('b', adv(0, 0, 2)), id: 'e2', seq: 2 };
  const start = foldLog(logOf(lineup()), emptyGame()).state;
  assert.deepEqual(playOf(start, sealed), { batter: 'a1', pitcher: 'h1', result: 'double' });
});
