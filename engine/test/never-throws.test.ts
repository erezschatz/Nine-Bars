// The reducer never throws (docs/SPEC.md §4): every entry against every state gives a
// result, and the state it gives is one a game can be in.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, emptyGame, foldLog } from '../src/fold.ts';
import type { GameState } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, pa, place, quietInnings, sub, pitcher, type Unplaced } from './build.ts';

const stateAfter = (...entries: Unplaced<GameEvent>[]) => foldLog(logOf(...entries), emptyGame()).state;
const single = () => pa('', adv(0, 0, 1));

const forced = { origin: 'auto' } as const;

// Two out and a runner on every base, built with the forces the draft would store.
function loaded(): GameState {
  const { state, issues } = foldLog(logOf(
    lineup(), pa('ccc'), pa('ccc'), single(),
    pa('', adv(0, 0, 1), adv(1, 1, 2, 'forced', forced)),
    pa('', adv(0, 0, 1), adv(1, 1, 2, 'forced', forced), adv(2, 2, 3, 'forced', forced)),
  ), emptyGame());
  assert.deepEqual(issues, []);
  assert.deepEqual([state.outs, state.bases], [2, { 1: 'a5', 2: 'a4', 3: 'a3' }]);
  return state;
}

const states: [string, GameState][] = [
  ['before the lineup', emptyGame()],
  ['after the lineup', stateAfter(lineup())],
  ['bases loaded, two out', loaded()],
  ['a lineup with no batters', stateAfter({ ...lineup(), away: { batting: [], pitcher: 'ap' } })],
  ['the game over', stateAfter(lineup(), ...quietInnings(8), pa('ccc'), pa('ccc'), pa('ccc'), pa('', adv(0, 0, 4)))],
];

// Every single advance a stored entry can hold, and some it cannot, in both kinds of play.
const bases = [0, 1, 2, 3, 4] as const;
const advances = ([0, 1, 2, 3] as const).flatMap(runner =>
  bases.flatMap(from => [...bases, 'OUT' as const].map(to => adv(runner, from, to))),
);
const odd: unknown[] = [
  null, undefined, 0, 'PA', [], {}, { id: 'x' }, { id: 'x', seq: 1 }, { id: 'x', seq: 1, kind: 'NOPE' },
  { id: 'x', seq: 1, kind: 'PA' }, { id: 'x', seq: 1, kind: 'PA', pitches: [null], advances: [] },
  { id: 'x', seq: 1, kind: 'BR', advances: [{ runner: 9 }] },
  { id: 'x', seq: 1, kind: 'LINEUP', away: { batting: [{ player: 'a' }], pitcher: 'p' }, home: null },
  { id: 'x', seq: 1, kind: 'LINEUP', away: { batting: [{ player: 'z', position: 'QB', uniform: -1 }], pitcher: 'z' }, home: { batting: [{ player: 'z' }], pitcher: 'z' } },
  { id: 'x', seq: 1, kind: 'SUB', side: 'away', slot: 1.5, position: 1 },
  { id: 'x', seq: 1, kind: 'SUB', side: 'home', slot: 1, position: 1, uniform: 'seven' },
  { id: 'x', seq: 1, kind: 'PITCHER', side: 'away', pitcher: 7 },
];
const entries: unknown[] = [
  ...odd,
  ...advances.flatMap(advance => [pa('', advance), pa('ccc', advance), pa('bbbb', advance), br(0, false, advance)]),
  br(0, false, place('a1', 2)), br(0, false, place('nobody', 3), place('nobody', 1)),
  sub('away', 0, 'x'), sub('away', 10, 'x'), sub('home', 1, 'a1'), pitcher('away', 'h2'), pitcher('home', 'ap'),
  lineup(),
].map((entry, i) => (typeof entry === 'object' && entry !== null && !('seq' in entry) ? { ...entry, id: `n${i}`, seq: 2 } : entry));

function assertAGame(state: GameState, where: string): void {
  assert.ok([0, 1, 2].includes(state.outs), `${where}: outs ${state.outs}`);
  for (const base of [1, 2, 3] as const) {
    const on = state.bases[base];
    assert.ok(on === null || typeof on === 'string', `${where}: base ${base} holds ${String(on)}`);
  }
  assert.ok(Number.isInteger(state.score.away) && Number.isInteger(state.score.home), where);
  assert.ok(['next-batter', 'end-inning', 'end-game'].includes(state.prompt), where);
}

test('every entry against every state gives a result and a state a game can be in, and never throws', () => {
  let results = 0;
  for (const [name, state] of states) {
    for (const entry of entries) {
      const where = `${name}: ${JSON.stringify(entry)}`;
      const result = applyEvent(state, entry as GameEvent);
      assert.equal(typeof result.applied, 'boolean', where);
      assert.ok(Array.isArray(result.issues), where);
      for (const issue of result.issues) {
        assert.equal(typeof issue.message, 'string', where);
        assert.equal(typeof issue.seq, 'number', where);
        assert.equal(typeof issue.eventId, 'string', where);
      }
      assertAGame(result.state, where);
      results += 1;
    }
  }
  assert.equal(results, states.length * entries.length);
});

test('a log of every one of those entries, one after another, folds to the end', () => {
  const log = entries.map((entry, i) =>
    typeof entry === 'object' && entry !== null && 'kind' in entry ? { ...entry, id: `m${i}`, seq: i + 1 } : entry,
  );
  const { state, issues } = foldLog([logOf(lineup())[0], ...log] as GameEvent[], emptyGame());
  assertAGame(state, 'the whole log');
  assert.ok(issues.length > 0);
});
