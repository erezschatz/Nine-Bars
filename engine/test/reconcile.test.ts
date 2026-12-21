// Reconciliation after an amendment (docs/SPEC.md §5.2): an entry changed in place, the
// whole log folded again, every later play that no longer makes sense shown in order.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyGame, foldEach, foldLog, namedBatter, pitcherNow, reconciled } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, pa, pitcher, quietHalf, quietInnings, strikeout } from './build.ts';

const single = () => pa('', adv(0, 0, 1));

// Nine innings, won 1-0 by the away side. The third out of the top of the second is a7's
// ground out; the home side changes pitcher before the third; in the top of the third a8
// singles, steals second after the first out, and scores on a1's single.
function game(): GameEvent[] {
  return logOf(
    lineup(),
    ...quietHalf(), ...quietHalf(),
    single(), strikeout(), strikeout(), pa('b', adv(0, 0, 'OUT')), // top 2: a4 on, a7's out the third
    ...quietHalf(), // bottom 2
    pitcher('home', 'hp'),
    single(), strikeout(), br(1, true, adv(1, 1, 2, 'stolen')), // top 3: a8 on, a9 out, a8 steals
    pa('', adv(0, 0, 1), adv(2, 2, 4, 'discretionary')), strikeout(), strikeout(), // a1 singles a8 home
    ...quietHalf(), // bottom 3
    ...quietInnings(6),
  );
}

// The half, the batter and the pitcher the fold derives for the entry at a seq.
function derivedAt(log: GameEvent[], seq: number) {
  const before = foldEach(log, emptyGame()).folded.find(f => f.entry.seq === seq)?.before;
  assert.ok(before);
  return [before.half, namedBatter(before), pitcherNow(before)];
}

const AMENDED = 11; // a7's ground out, the third out of the top of the second
const STEAL = 18;
const SCORING_SINGLE = 19;

test('the game as scored folds with no issue, won 1-0, and is reconciled', () => {
  const log = game();
  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues, []);
  assert.equal(state.prompt, 'end-game');
  assert.deepEqual(state.half, { inning: 9, side: 'bottom' });
  assert.deepEqual(state.score, { away: 1, home: 0 });
  assert.equal(reconciled(log), true);
});

test('amending an out in the second into a home run recomputes everything after it, and lists the plays that no longer fit', () => {
  const log = game();
  const asScored = game();
  assert.deepEqual(derivedAt(asScored, AMENDED), [{ inning: 2, side: 'top' }, 'a7', 'h1']);
  assert.deepEqual(derivedAt(asScored, STEAL), [{ inning: 3, side: 'top' }, 'a1', 'hp']); // a8 steals while a1 is up
  // a7 hits a home run instead: a4 and a7 score, and the top of the second goes on.
  log[AMENDED - 1] = { ...pa('', adv(0, 0, 4), adv(1, 1, 4, 'forced', { origin: 'auto' })), id: `e${AMENDED}`, seq: AMENDED };
  const { state, issues } = foldLog(log, emptyGame());

  // The two plays of the third that need a runner the amended game does not have, in
  // log order: the half that had a8 on first ended on what was a9's strikeout.
  assert.deepEqual(issues, [
    { eventId: `e${STEAL}`, seq: STEAL, message: 'no one was on first when the play began' },
    { eventId: `e${SCORING_SINGLE}`, seq: SCORING_SINGLE, message: 'no one was on second when the play began' },
  ]);
  assert.equal(reconciled(log), false);

  // Innings, batters and pitchers after the amendment are the fold's, not the log's: what
  // was h4's strikeout in the bottom of the second is a8's, the third out of the top.
  assert.deepEqual(derivedAt(asScored, 12), [{ inning: 2, side: 'bottom' }, 'h4', 'ap']);
  assert.deepEqual(derivedAt(log, 12), [{ inning: 2, side: 'top' }, 'a8', 'h1']);
  // a8's single is now h6's, in the bottom of the second, off the away pitcher; the
  // single that scored a8 is a9's, off hp, the pitcher the home side brought in.
  assert.deepEqual(derivedAt(asScored, 16), [{ inning: 3, side: 'top' }, 'a8', 'hp']);
  assert.deepEqual(derivedAt(log, 16), [{ inning: 2, side: 'bottom' }, 'h6', 'ap']);
  assert.deepEqual(derivedAt(log, SCORING_SINGLE), [{ inning: 3, side: 'top' }, 'a9', 'hp']);

  // One out fewer: the last entry is the second out of the bottom of the ninth, 2-0, and
  // the game is not over.
  assert.deepEqual(state.half, { inning: 9, side: 'bottom' });
  assert.equal(state.outs, 2);
  assert.equal(state.prompt, 'next-batter');
  assert.deepEqual(state.score, { away: 2, home: 0 });
  assert.deepEqual(state.battingSlot, { away: 4, home: 1 });
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'hp' });
});

test('once the plays that no longer fit are fixed, the game is reconciled again', () => {
  const log = game();
  log[AMENDED - 1] = { ...pa('', adv(0, 0, 4), adv(1, 1, 4, 'forced', { origin: 'auto' })), id: `e${AMENDED}`, seq: AMENDED };
  assert.equal(reconciled(log), false);
  // The steal did not happen in this game, and a9's single scored no one.
  const fixed = log
    .filter(entry => entry.seq !== STEAL)
    .map(entry => (entry.seq === SCORING_SINGLE ? { ...single(), id: entry.id, seq: entry.seq } : entry));
  assert.deepEqual(foldLog(fixed, emptyGame()).issues, []);
  assert.equal(reconciled(fixed), true);
  // The amended game, with a ninth-inning out added, ends 2-0.
  const finished = [...fixed, { ...strikeout(), id: 'e99', seq: 99 }];
  assert.equal(foldLog(finished, emptyGame()).state.prompt, 'end-game');
});

test('a lineup with an issue is unreconciled until it is amended', () => {
  const short = lineup();
  short.home.batting = short.home.batting.slice(0, 8);
  assert.equal(reconciled(logOf(short)), false);
  assert.equal(reconciled(logOf(lineup())), true);
  assert.equal(reconciled([]), true);
});
