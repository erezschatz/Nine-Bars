// How a change is shown (docs/SPEC.md §6.2, §6.3a).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { BoardChip } from '../src/game.ts';
import { CASCADE_MS, cascade, dropAt, feltFor, fieldOf, movedChips, pathOf, spotOf, spotsOf } from '../src/motion.ts';

const field = fieldOf(412, 460);
const chip = (key: string, at: BoardChip['at'], auto = false): BoardChip => ({ key, label: key, chip: 0, player: key, at, auto, from: null, scored: false });

test('a cascade goes one after another and is over in 300ms', () => {
  for (const moving of [1, 2, 3, 4]) {
    const turns = cascade(moving);
    assert.equal(turns.length, moving);
    turns.slice(1).forEach((turn, i) => assert.ok(turn.delay > turns[i].delay));
    const last = turns[turns.length - 1];
    assert.ok(Math.abs(last.delay + last.duration - CASCADE_MS) < 0.001);
  }
  assert.deepEqual(cascade(0), []);
});

test('the chips go in the order they are given; one that stays or is new does not go', () => {
  const before = [chip('a', 3), chip('b', 1), chip('c', 0)];
  const after = [chip('a', 3), chip('b', 2, true), chip('c', 1), chip('d', 0)];
  assert.deepEqual(movedChips(before, after).map(each => each.key), ['b', 'c']);
});

test('a chip goes round the bases, and straight when it is out or taken back', () => {
  const end = spotOf(field, 3, 0);
  assert.deepEqual(pathOf(field, 0, 3, end), [field.bases[1], field.bases[2], end]);
  assert.deepEqual(pathOf(field, 1, 'OUT', field.out), [field.out]);
  assert.deepEqual(pathOf(field, 3, 1, end), [end]);
  assert.deepEqual(pathOf(field, 'DECK', 0, end), [end]);
});

test('a landing is felt, a run the machine brought in is felt as one, an out is not', () => {
  assert.equal(feltFor([chip('a', 0)], [chip('a', 1)]), 'landing');
  assert.equal(feltFor([chip('a', 3), chip('b', 0)], [chip('a', 4, true), chip('b', 1)]), 'run');
  assert.equal(feltFor([chip('a', 3)], [chip('a', 4)]), 'landing');
  assert.equal(feltFor([chip('a', 0)], [chip('a', 'OUT')]), null);
  assert.equal(feltFor([chip('a', 0)], [chip('a', 0)]), null);
  assert.equal(feltFor([chip('a', 'DECK')], [chip('a', 0)]), null);
});

test('a chip let go near a base or OUT is dropped there, and elsewhere nowhere', () => {
  const plate = spotOf(field, 0, 0);
  for (const base of [1, 2, 3, 4] as const) assert.equal(dropAt(field, field.bases[base], plate), base);
  assert.equal(dropAt(field, spotOf(field, 1, 0), plate), 1);
  assert.equal(dropAt(field, field.out, plate), 'OUT');
  assert.equal(dropAt(field, { x: 206, y: 240 }, plate), null);
  for (const base of [1, 2, 3] as const) assert.equal(dropAt(field, field.bases[4], spotOf(field, base, 0)), 4);
});

test('a chip let go near where it stood is dropped nowhere', () => {
  for (const small of [field, fieldOf(360, 330)]) {
    const plate = spotOf(small, 0, 0);
    for (const [dx, dy] of [[12, 0], [-12, 0], [0, 12], [0, -12], [12, -12], [20, 0]]) {
      assert.equal(dropAt(small, { x: plate.x + dx, y: plate.y + dy }, plate), null);
    }
  }
});

test('the batter on deck is dropped at the plate where a batter stands, as well as on it', () => {
  for (const small of [field, fieldOf(360, 330)]) {
    const spot = spotOf(small, 0, 0);
    assert.equal(dropAt(small, small.bases[4], small.deck), 4);
    for (const [dx, dy] of [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20], [-14, 14], [-14, -14]]) {
      assert.equal(dropAt(small, { x: spot.x + dx, y: spot.y + dy }, small.deck), 4);
      assert.equal(dropAt(small, { x: small.deck.x + dx, y: small.deck.y + dy }, small.deck), null);
    }
  }
});

test('chips that share a place are far enough apart to tap', () => {
  for (const [width, height] of [[412, 460], [360, 330]]) {
    for (const at of [1, 2, 3, 4] as const) {
      const spots = [...spotsOf(fieldOf(width, height), [chip('a', at), chip('b', at), chip('c', at)]).values()].slice(0, at === 4 ? 3 : 2);
      spots.forEach((a, i) => spots.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 48)));
      for (const { x, y } of spots) assert.ok(x >= 20 && y >= 20 && x <= width - 20 && y <= height - 20);
    }
  }
});

test('no chip, base, OUT or the deck covers another, on a small phone too', () => {
  for (const [width, height] of [[412, 460], [360, 330]]) {
    const small = fieldOf(width, height);
    const spots = [...spotsOf(small, [chip('0', 0), chip('1', 1), chip('2', 2), chip('3', 3), chip('4', 4)]).values()];
    const points = [...Object.values(small.bases), small.out, small.deck, ...spots];
    points.forEach((a, i) => points.slice(i + 1).forEach(b => {
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 40, `${JSON.stringify([a, b])} at ${width}x${height}`);
    }));
    // The score, with every place a chip may stand in: three on a base is the most there can be.
    const { score } = small;
    const stands = ([0, 1, 2, 3, 4] as const).flatMap(at => [0, 1, 2].map(place => spotOf(small, at, place)));
    for (const { x, y } of [...points, ...stands]) {
      const far = Math.hypot(Math.max(0, x - score.left - score.width), Math.max(0, y - score.top - score.height));
      assert.ok(far >= 20, `${x},${y} on the score at ${width}x${height}`);
    }
    for (const { x, y } of points) assert.ok(x >= 20 && y >= 20 && x <= width - 20 && y <= height - 20, `${x},${y} off ${width}x${height}`);
  }
});
