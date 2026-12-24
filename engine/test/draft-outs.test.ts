// Outs in a draft (docs/SPEC.md §3.4): which are forced, whom they take back, which runs count.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addGesture, readDraft, type Gesture } from '../src/draft.ts';
import { adv, pa, quietInnings } from './build.ts';
import { auto, double, gameOf, loaded, out, pitch, read, single, to, triple, walk } from './gestures.ts';

test('a runner the chain brought home can be put out, after the batter lands as before it', () => {
  for (const gestures of [[out(3), to(0, 1)], [to(0, 1), out(3)]]) {
    const draft = read(gameOf(...loaded), gestures);
    assert.deepEqual([draft.at[3], draft.outs], ['OUT', 1]);
    assert.deepEqual(draft.advances[0].find(advance => advance.runner === 3), adv(3, 3, 'OUT', 'forced'));
    assert.deepEqual([draft.seal().last, draft.seal().state.score.away], ['fielders-choice', 0]);
  }
  const onDouble = read(gameOf(...loaded), to(0, 2), out(2));
  assert.deepEqual(onDouble.advances[0].find(advance => advance.runner === 2), adv(2, 2, 'OUT', 'discretionary'));
  assert.deepEqual([onDouble.seal().last, onDouble.seal().state.score.away], ['double', 1]);
  const onTriple = read(gameOf(double), to(0, 3), out(2));
  assert.deepEqual([onTriple.seal().last, onTriple.outs, onTriple.seal().state.score.away], ['triple', 1, 0]);
  const onWalk = read(gameOf(...loaded), pitch('bbbb'), out(3));
  assert.deepEqual([onWalk.seal().last, onWalk.outs, onWalk.seal().state.score.away], ['walk', 1, 0]);
});

test('a runner sent to the base the chain gave him is there, and an out after it is no force', () => {
  const twoOut = gameOf(...loaded, pa('ccc'), pa('ccc'));
  const tagged = read(twoOut, to(0, 1), to(2, 3), out(2));
  assert.deepEqual(tagged.advances[0].filter(advance => advance.runner === 2), [auto(2, 3), adv(2, 3, 'OUT', 'discretionary')]);
  assert.deepEqual([tagged.prompt, tagged.seal().last, tagged.seal().state.score.away], ['end-inning', 'single', 1]);
  const straight = read(twoOut, to(0, 1), out(2));
  assert.deepEqual([straight.seal().last, straight.seal().state.score.away], ['fielders-choice', 0]);
  const passedSecond = read(gameOf(triple, single, pa('ccc'), pa('ccc')), to(0, 1), to(3, 4), to(1, 2), out(1));
  assert.deepEqual([passedSecond.seal().last, passedSecond.seal().state.score.away], ['single', 1]);
  const confirmed = read(gameOf(...loaded), to(0, 1), to(3, 4));
  assert.deepEqual(confirmed.autos, [2, 1]);
  assert.equal(confirmed.seal().state.score.away, 1);
  const gestures = [to(0, 1), to(3, 4)];
  assert.equal(addGesture(gameOf(...loaded), gestures, out(3)), gestures, 'home on the scorer\'s word');
});

test('a batter who goes on settles the runners he had pushed, confirmed or not', () => {
  const corners = gameOf(triple, single, pa('ccc'), pa('ccc'));
  for (const confirm of [[to(1, 2)], []]) {
    for (const [count, result] of [['', 'single'], ['ccs', 'strikeout']]) {
      const draft = read(corners, pitch(count), to(0, 1), to(3, 4), confirm, to(0, 2), out(1));
      assert.notEqual(draft.advances[0].find(advance => advance.to === 'OUT')?.cause, 'forced');
      assert.deepEqual([draft.prompt, draft.seal().last, draft.seal().state.score.away], ['end-inning', result, 1]);
    }
    const loadedTwoOut = gameOf(...loaded, pa('ccc'), pa('ccc'));
    const second = read(loadedTwoOut, to(0, 1), confirm.length > 0 ? [to(2, 3)] : [], to(0, 2), out(2));
    assert.deepEqual(second.advances[0].filter(advance => advance.runner === 2), [auto(2, 3), adv(2, 3, 'OUT', 'discretionary')]);
    assert.deepEqual([second.seal().last, second.seal().state.score.away], ['single', 1]);
  }
  const early = read(corners, to(0, 1), out(1), to(0, 2));
  assert.deepEqual([early.advances[0].find(advance => advance.runner === 1)?.cause, early.seal().last], ['forced', 'fielders-choice']);
});

test('a run the chain brought in can be put out after the batter goes on, too', () => {
  const goesOn = read(gameOf(...loaded), to(0, 1), to(0, 2), out(3));
  const outFirst = read(gameOf(...loaded), to(0, 1), out(3), to(0, 2));
  for (const draft of [goesOn, outFirst]) {
    assert.deepEqual([draft.at, draft.outs], [{ 0: 2, 1: 3, 2: 4, 3: 'OUT' }, 1]);
    assert.deepEqual([draft.seal().last, draft.seal().state.score.away], ['fielders-choice', 1]);
  }
  const walked = read(gameOf(...loaded), pitch('bbbb'), to(0, 2), out(3));
  assert.deepEqual([walked.seal().last, walked.outs, walked.seal().state.score.away], ['walk', 1, 1]);
  const doubled = read(gameOf(triple, single), to(0, 2), to(0, 3), out(3));
  assert.deepEqual([doubled.seal().last, doubled.outs, doubled.seal().state.score.away], ['double', 1, 1]);
  const gestures = [to(0, 1), to(3, 4), to(0, 2)];
  assert.equal(addGesture(gameOf(...loaded), gestures, out(3)), gestures, 'confirmed home');
});

test('no draft of four gestures reads into an advance from home', () => {
  const each = [to(0, 1), to(0, 2), to(0, 3), to(0, 4), to(1, 2), to(1, 3), to(2, 3), to(2, 4), to(3, 4), out(0), out(1), out(2), out(3)];
  const log = gameOf(...loaded);
  for (const a of each) for (const b of each) for (const c of each) for (const d of each) {
    const { entries } = readDraft(log, [a, b, c, d], seq => `e${seq}`);
    for (const entry of entries) {
      if (entry.kind === 'PA' || entry.kind === 'BR') assert.ok(entry.advances.every(advance => (advance.from as number) !== 4));
    }
  }
});

// §3.4 and §4.8 fence these: the entry holds no order between runners.
test('a run in before a tag for the third out is lost with another out in the entry, unless it is entered first', () => {
  const corners = gameOf(triple, single, pa('ccc'));
  const lost = read(corners, pitch('ccs'), to(3, 4), out(1));
  assert.deepEqual([lost.outs, lost.seal().state.score.away], [3, 0]);
  const kept = read(corners, pitch('cc'), to(3, 4), pitch('s'), out(1));
  assert.deepEqual([kept.outs, kept.seal().state.score.away], [3, 1]);
  const tagged = read(gameOf(...loaded, pa('ccc')), to(0, 1), out(1), to(2, 3), out(2));
  assert.deepEqual([tagged.outs, tagged.seal().state.score.away], [3, 0]);
  const wild = [pitch('b'), to(3, 4)];
  assert.equal(read(corners, ...wild, out(0), out(1)).seal().state.score.away, 0);
  assert.equal(read(corners, ...wild, pitch('b'), out(0), out(1)).seal().state.score.away, 1);
  assert.equal(read(gameOf(triple, single), pitch('ccs'), to(3, 4), out(1)).seal().state.score.away, 1);
});

// §3.4: the chain runs when the batter lands, on the outs the draft has by then.
test('an out put in after the batter lands leaves the other runners where they ran', () => {
  const before = read(gameOf(...loaded), out(1), to(0, 1));
  const after = read(gameOf(...loaded), to(0, 1), out(1));
  assert.deepEqual([before.at, after.at], [{ 0: 1, 1: 'OUT', 2: 2, 3: 3 }, { 0: 1, 1: 'OUT', 2: 3, 3: 4 }]);
  assert.deepEqual([before.seal().last, after.seal().last], ['fielders-choice', 'fielders-choice']);
});

test('a runner out after taking a base, or on a double, or not forced, is no force out', () => {
  const taken = read(gameOf(single), to(0, 1), to(1, 3), out(1));
  const onDouble = read(gameOf(single), to(0, 2), out(1));
  const unforced = read(gameOf(double), to(0, 1), out(2));
  for (const draft of [taken, onDouble, unforced]) {
    assert.equal(draft.advances[0].find(advance => advance.to === 'OUT')?.cause, 'discretionary');
  }
  assert.deepEqual([taken.seal().last, onDouble.seal().last, unforced.seal().last], ['single', 'double', 'single']);
});

test('a force out after a dropped third strike stops the run; an out on a caught one or a walk is no force', () => {
  const twoOut = gameOf(triple, single, pa('ccc'), pa('ccc'));
  for (const gestures of [[to(0, 1), out(1), to(3, 4)], [out(1), to(0, 1), to(3, 4)]]) {
    const draft = read(twoOut, pitch('ccs'), gestures);
    assert.equal(draft.advances[0].find(advance => advance.runner === 1)?.cause, 'forced');
    assert.deepEqual([draft.prompt, draft.seal().last, draft.seal().state.score.away], ['end-inning', 'strikeout', 0]);
  }
  const walked = read(gameOf(...loaded, pa('ccc'), pa('ccc')), pitch('bbbb'), out(1));
  assert.deepEqual([walked.outs, walked.seal().state.score.away], [3, 1]);
  assert.equal(walked.advances[0].find(advance => advance.runner === 1)?.cause, 'caught');
});

// §3.4 fences this: an error all the way round reads as a home run, and in a walk-off only
// a home run scores everyone.
test('a walk-off on an error counts one run when the batter is moved base by base', () => {
  const ninth = gameOf(...quietInnings(8), pa('ccc'), pa('ccc'), pa('ccc'), single);
  const runs = (...gestures: Gesture[]) => read(ninth, gestures).seal().state.score.home;
  assert.equal(runs(to(0, 4)), 2);
  assert.equal(runs(to(0, 1), to(1, 4), to(0, 4)), 1);
});
