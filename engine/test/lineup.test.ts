// What a lineup entry, a substitution or a pitching change may name (docs/SPEC.md §4.3,
// §4.8): the checks D70 left to validation.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyGame, foldLog } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { lineup, logOf, move, pitcher, sub, type Unplaced } from './build.ts';

const fold = (...entries: Unplaced<GameEvent>[]) => foldLog(logOf(...entries), emptyGame());
const messages = (...entries: Unplaced<GameEvent>[]) => fold(...entries).issues.map(issue => issue.message);

test('a lineup slot at no position, or with a shirt number that is not one, is said on the entry, which is applied', () => {
  const odd = lineup();
  odd.away.batting[2] = { player: 'a3', position: 'QB' as never, uniform: 7 };
  odd.home.batting[0] = { player: 'h1', position: 1, uniform: -2 };
  odd.home.batting[1] = { player: 'h2', position: 2, uniform: '12' as never };
  const { state, issues } = fold(odd);
  assert.deepEqual(issues.map(issue => issue.message), [
    'away slot 3 is at no position: "QB"',
    'home slot 1 has a shirt number that is not a whole number from 0: -2',
    'home slot 2 has a shirt number that is not a whole number from 0: "12"',
  ]);
  assert.deepEqual(issues.map(issue => issue.seq), [1, 1, 1]);
  assert.equal(state.lineups.away[2].player, 'a3');
  // Shirt number 0 is a shirt number.
  const zero = lineup();
  zero.away.batting[0] = { player: 'a1', position: 'DH', uniform: 0 };
  assert.deepEqual(messages(zero), []);
});

test('a player in two slots of a side, or on both sides, is said on the lineup entry', () => {
  const twice = lineup();
  twice.away.batting[4] = { player: 'a1', position: 5 };
  assert.deepEqual(messages(twice), ['a1 is in away slots 1 and 5']);

  const both = lineup();
  both.home.batting[8] = { player: 'a9', position: 9 };
  assert.deepEqual(messages(both), ['a9 is in both the away and the home lineup']);

  // A pitcher who does not bat is his side's all the same.
  const pitchers = lineup();
  pitchers.home.pitcher = 'ap';
  assert.deepEqual(messages(pitchers), ['ap is in both the away and the home lineup']);
});

test('a substitution whose shirt number is not one is refused', () => {
  const { state, issues } = fold(lineup(), { ...sub('away', 1, 'x'), uniform: 4.5 });
  assert.deepEqual(issues.map(issue => issue.message), ['the substitution\'s shirt number is not a whole number from 0: 4.5']);
  assert.equal(state.lineups.away[0].player, 'a1');
  assert.deepEqual(messages(lineup(), { ...sub('away', 1, 'x'), uniform: 0 }), []);
});

test('a substitution or pitching change bringing in a player of the other side is refused', () => {
  assert.deepEqual(messages(lineup(), sub('away', 2, 'h5')), ['h5 comes in for away slot 2, but plays for the home side']);
  // The other side's pitcher, though he does not bat.
  assert.deepEqual(messages(lineup(), sub('home', 3, 'ap')), ['ap comes in for home slot 3, but plays for the away side']);
  const { state, issues } = fold(lineup(), pitcher('home', 'a4'));
  assert.deepEqual(issues.map(issue => issue.message), ['a4 comes in to pitch for the home side, but plays for the away side']);
  assert.equal(state.pitcher.home, 'h1');
  // A player of the side itself may pitch: the home side's h5 takes over from h1.
  assert.deepEqual(messages(lineup(), pitcher('home', 'h5')), []);
});

test('a lineup that put one player on both sides still lets his own slot change position, and his side name him pitching', () => {
  const both = lineup();
  both.home.batting[8] = { player: 'a9', position: 9 };
  const lineupIssue = 'a9 is in both the away and the home lineup';
  // Naming the slot's own player is a change of position, as with no player named.
  const named = fold(both, sub('home', 9, 'a9', 3));
  assert.deepEqual(named.issues.map(issue => issue.message), [lineupIssue]);
  assert.equal(named.state.lineups.home[8].position, 3);
  assert.deepEqual(messages(both, move('home', 9, 3)), [lineupIssue]);
  // His side's pitcher named again changes nothing and is not refused.
  const pitching = lineup();
  pitching.home.pitcher = 'a2';
  assert.deepEqual(messages(pitching, pitcher('home', 'a2')), ['a2 is in both the away and the home lineup']);
  // Bringing him into another slot is still refused.
  assert.deepEqual(messages(both, sub('home', 8, 'a9')), [lineupIssue, 'a9 comes in for home slot 8, but plays for the away side']);
});
