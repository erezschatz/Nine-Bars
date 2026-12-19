import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countOf, type Pitch, type PitchOutcome } from '../src/count.ts';

const pitches = (...outcomes: PitchOutcome[]): Pitch[] => outcomes.map(outcome => ({ outcome }));

test('no pitches is 0-0', () => {
  assert.deepEqual(countOf([]), { balls: 0, strikes: 0 });
});

test('balls and both kinds of strike are counted', () => {
  assert.deepEqual(countOf(pitches('ball', 'called', 'ball', 'swing')), { balls: 2, strikes: 2 });
});

test('a foul is a strike before two strikes', () => {
  assert.deepEqual(countOf(pitches('foul', 'foul')), { balls: 0, strikes: 2 });
});

test('a foul with two strikes changes nothing', () => {
  assert.deepEqual(countOf(pitches('called', 'swing', 'foul', 'foul', 'foul')), { balls: 0, strikes: 2 });
});

test('four balls is a full count of balls, and later pitches do not move it', () => {
  assert.deepEqual(countOf(pitches('ball', 'ball', 'ball', 'ball', 'called')), { balls: 4, strikes: 0 });
});

test('three strikes ends it, called or swinging, and later pitches do not move it', () => {
  assert.deepEqual(countOf(pitches('called', 'foul', 'swing', 'ball')), { balls: 0, strikes: 3 });
});
