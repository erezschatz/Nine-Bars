import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forceChain, type Bases } from '../src/force.ts';
import type { Base } from '../src/entries.ts';

// The eight base states, written as the occupied bases, against the four landing bases.
// Each expected value lists the forced moves as from→to; '' is no move at all. Written
// out by hand, not computed, so the table checks the function rather than repeating it.
const expected: Record<string, Record<1 | 2 | 3 | 4, string>> = {
  '':    { 1: '',              2: '',              3: '',              4: '' },
  '1':   { 1: '1→2',           2: '1→3',           3: '1→4',           4: '1→4' },
  '2':   { 1: '',              2: '2→3',           3: '2→4',           4: '2→4' },
  '3':   { 1: '',              2: '',              3: '3→4',           4: '3→4' },
  '12':  { 1: '1→2 2→3',       2: '1→3 2→4',       3: '1→4 2→4',       4: '1→4 2→4' },
  '13':  { 1: '1→2',           2: '1→3 3→4',       3: '1→4 3→4',       4: '1→4 3→4' },
  '23':  { 1: '',              2: '2→3 3→4',       3: '2→4 3→4',       4: '2→4 3→4' },
  '123': { 1: '1→2 2→3 3→4',   2: '1→3 2→4 3→4',   3: '1→4 2→4 3→4',   4: '1→4 2→4 3→4' },
};

function basesOf(occupied: string): Bases {
  const bases: Bases = { 1: null, 2: null, 3: null };
  for (const base of [1, 2, 3] as const) {
    if (occupied.includes(String(base))) bases[base] = `r${base}`;
  }
  return bases;
}

for (const [occupied, byLanding] of Object.entries(expected)) {
  for (const landing of [1, 2, 3, 4] as const) {
    test(`runners on [${occupied || 'none'}], batter lands on ${landing}: ${byLanding[landing] || 'no move'}`, () => {
      const forced = forceChain(basesOf(occupied), landing as Base);
      const moves = forced.map(advance => `${advance.from}→${advance.to}`).join(' ');
      assert.equal(moves, byLanding[landing]);
      for (const advance of forced) {
        assert.equal(advance.runner, advance.from); // the chip is named by the base it held
        assert.equal(advance.cause, 'forced');
        assert.equal(advance.origin, 'auto');
      }
    });
  }
}

test('a runner held on third on a double gets no advance at all', () => {
  assert.deepEqual(forceChain(basesOf('3'), 2), []);
});
