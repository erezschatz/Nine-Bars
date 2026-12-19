import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveResult, hitType, isStrikeout, isWalk, strikeoutKind } from '../src/derive.ts';
import type { PlateAppearanceEvent } from '../src/entries.ts';
import { adv, pa, pitches } from './build.ts';

const placed = (entry: ReturnType<typeof pa>): PlateAppearanceEvent => ({ ...entry, id: 'x', seq: 1 });
// In every test here a1 is at bat.
const resultOf = (entry: PlateAppearanceEvent) => deriveResult(entry, 'a1');
const hitOf = (entry: PlateAppearanceEvent) => hitType(entry, 'a1');

test('four balls and no batter advance is a walk', () => {
  const walk = placed(pa('bcbbfb'));
  assert.equal(isWalk(walk.pitches, walk.advances, 'a1'), true);
  assert.equal(resultOf(walk), 'walk');
});

test('three strikes and no batter advance is a strikeout', () => {
  const k = placed(pa('bfcs'));
  assert.equal(isStrikeout(k.pitches), true);
  assert.equal(resultOf(k), 'strikeout');
});

test('the third strike decides K against ꓘ', () => {
  assert.equal(strikeoutKind(pitches('fcs')), 'swinging');
  assert.equal(strikeoutKind(pitches('fsc')), 'looking');
  // Fouls with two strikes are not the third strike; the called pitch after them is.
  assert.equal(strikeoutKind(pitches('csffffc')), 'looking');
  assert.equal(strikeoutKind(pitches('cs')), null);
});

test('a dropped third strike with the batter reaching first is still a strikeout', () => {
  const d3k = placed(pa('ccs', adv('a1', 0, 1, 'defensive-miscue')));
  assert.equal(resultOf(d3k), 'strikeout');
  assert.equal(strikeoutKind(d3k.pitches), 'swinging');
});

test('a hit batter is not a walk, even when the pitch that hit him was entered as ball four', () => {
  const hbp = placed(pa('bbbb', adv('a1', 0, 1, 'forced', { flags: ['hbp'] })));
  assert.equal(isWalk(hbp.pitches, hbp.advances, 'a1'), false);
  assert.equal(resultOf(hbp), 'hit-by-pitch');
  assert.equal(resultOf(placed(pa('bc', adv('a1', 0, 1, 'forced', { flags: ['hbp'] })))), 'hit-by-pitch');
});

test('the base a batted ball takes the batter to names the hit', () => {
  assert.equal(resultOf(placed(pa('b', adv('a1', 0, 1)))), 'single');
  assert.equal(resultOf(placed(pa('b', adv('a1', 0, 2)))), 'double');
  assert.equal(resultOf(placed(pa('b', adv('a1', 0, 3)))), 'triple');
  assert.equal(resultOf(placed(pa('b', adv('a1', 0, 4)))), 'home-run');
});

test('a base taken on the throw after a single is not part of the hit', () => {
  const single = placed(pa('', adv('a1', 0, 1), adv('a1', 1, 2, 'discretionary')));
  assert.equal(hitOf(single), 1);
  assert.equal(resultOf(single), 'single');
});

test('reaching on an error, a fielder\'s choice and a batted out are told apart by cause', () => {
  assert.equal(resultOf(placed(pa('', adv('a1', 0, 1, 'error')))), 'reached-on-error');
  assert.equal(resultOf(placed(pa('', adv('a1', 0, 1, 'fielderschoice')))), 'fielders-choice');
  assert.equal(resultOf(placed(pa('', adv('a1', 0, 'OUT')))), 'out');
});

test('a count that ends nothing and no batter advance names no result', () => {
  assert.equal(resultOf(placed(pa('bbc'))), null);
});

test('a dropped third strike is never a hit, whatever cause its advance has', () => {
  const d3k = placed(pa('ccs', adv('a1', 0, 1, 'batted')));
  assert.equal(hitOf(d3k), null);
  assert.equal(resultOf(d3k), 'strikeout');
  assert.equal(hitOf(placed(pa('bc', adv('a1', 0, 2)))), 2);
});

test('a runner other than the batter leaving base 0 names nothing: the batter\'s own advance does', () => {
  // The same rule the fold applies: a5's advance is not a1's, whichever comes first.
  const stray = placed(pa('', adv('a5', 0, 2), adv('a1', 0, 1)));
  assert.equal(resultOf(stray), 'single');
  assert.equal(hitOf(stray), 1);
  assert.equal(resultOf(placed(pa('', adv('a5', 0, 2)))), null);
  assert.equal(resultOf(placed(pa('bbbb', adv('a5', 0, 1, 'forced', { flags: ['hbp'] })))), 'walk');
});
