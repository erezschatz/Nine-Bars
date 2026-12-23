// What the empty app shows (task 06): the engine's fold of a three-entry log.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldedLines, threeEntries } from '../src/first-fold.ts';

test('the three-entry log folds to a runner on first, one out and the third batter up', () => {
  assert.equal(threeEntries.length, 3);
  assert.deepEqual(foldedLines(threeEntries), [
    'Inning: top 1',
    'Outs: 1',
    'On first: Away 1',
    'At bat: Away 3',
    'Issues: 0',
  ]);
});

test('the lines follow the log they are given', () => {
  assert.deepEqual(foldedLines(threeEntries.slice(0, 1)), [
    'Inning: top 1',
    'Outs: 0',
    'On first: no one',
    'At bat: Away 1',
    'Issues: 0',
  ]);
});
