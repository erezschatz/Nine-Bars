import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveResult, hitType, isStrikeout, isWalk, strikeoutKind } from '../src/derive.ts';
import type { PlateAppearanceEvent } from '../src/entries.ts';
import { adv, pa, pitches } from './build.ts';

const placed = (entry: ReturnType<typeof pa>): PlateAppearanceEvent => ({ ...entry, id: 'x', seq: 1 });
const resultOf = deriveResult;
const hitOf = hitType;

test('four balls and no batter advance is a walk', () => {
  const walk = placed(pa('bcbbfb'));
  assert.equal(isWalk(walk.pitches, walk.advances), true);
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
  const d3k = placed(pa('ccs', adv(0, 0, 1, 'defensive-miscue')));
  assert.equal(resultOf(d3k), 'strikeout');
  assert.equal(strikeoutKind(d3k.pitches), 'swinging');
});

test('a hit batter is not a walk, even when the pitch that hit him was entered as ball four', () => {
  const hbp = placed(pa('bbbb', adv(0, 0, 1, 'forced', { flags: ['hbp'] })));
  assert.equal(isWalk(hbp.pitches, hbp.advances), false);
  assert.equal(resultOf(hbp), 'hit-by-pitch');
  assert.equal(resultOf(placed(pa('bc', adv(0, 0, 1, 'forced', { flags: ['hbp'] })))), 'hit-by-pitch');
});

test('the base a batted ball takes the batter to names the hit', () => {
  assert.equal(resultOf(placed(pa('b', adv(0, 0, 1)))), 'single');
  assert.equal(resultOf(placed(pa('b', adv(0, 0, 2)))), 'double');
  assert.equal(resultOf(placed(pa('b', adv(0, 0, 3)))), 'triple');
  assert.equal(resultOf(placed(pa('b', adv(0, 0, 4)))), 'home-run');
});

test('a base taken on the throw after a single is not part of the hit', () => {
  const single = placed(pa('', adv(0, 0, 1), adv(0, 1, 2, 'discretionary')));
  assert.equal(hitOf(single), 1);
  assert.equal(resultOf(single), 'single');
});

test('reaching on an error, a fielder\'s choice and a batted out are told apart by cause', () => {
  assert.equal(resultOf(placed(pa('', adv(0, 0, 1, 'error')))), 'reached-on-error');
  assert.equal(resultOf(placed(pa('', adv(0, 0, 1, 'fielderschoice')))), 'fielders-choice');
  assert.equal(resultOf(placed(pa('', adv(0, 0, 'OUT')))), 'out');
});

test('a count that ends nothing and no batter advance names no result', () => {
  assert.equal(resultOf(placed(pa('bbc'))), null);
});

test('a dropped third strike is never a hit, whatever cause its advance has', () => {
  const d3k = placed(pa('ccs', adv(0, 0, 1, 'batted')));
  assert.equal(hitOf(d3k), null);
  assert.equal(resultOf(d3k), 'strikeout');
  assert.equal(hitOf(placed(pa('bc', adv(0, 0, 2)))), 2);
});

test('only the advances of runner 0 are the batter\'s: a runner\'s advance names no result', () => {
  // The runner from first goes to third on the single; the hit is the batter's one base.
  const single = placed(pa('', adv(1, 1, 3, 'discretionary'), adv(0, 0, 1)));
  assert.equal(resultOf(single), 'single');
  assert.equal(hitOf(single), 1);
  // A steal entered inside a plate appearance is no result of the batter's.
  assert.equal(resultOf(placed(pa('b', adv(1, 1, 2, 'stolen')))), null);
  assert.equal(resultOf(placed(pa('bbbb', adv(1, 1, 2, 'forced', { origin: 'auto' })))), 'walk');
});
