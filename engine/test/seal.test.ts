// The rejections of docs/SPEC.md §5.1. At the seal the draft is folded with the sealed
// log (`sealIssues`); each issue it adds is a rejection, and says which chip and why, in
// one line.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyGame, foldLog, reconciled, sealIssues } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { pitchingTally } from '../src/pitching.ts';
import { adv, br, lineup, logOf, pa, pitcher, strikeout, sub, type Unplaced } from './build.ts';

// The issues of sealing the last entry written as the draft, after the others.
function sealing(...entries: Unplaced<GameEvent>[]): string[] {
  const log = logOf(...entries);
  const issues = sealIssues(log.slice(0, -1), log.slice(-1));
  for (const issue of issues) assert.equal(issue.message.includes('\n'), false, issue.message);
  return issues.map(issue => issue.message);
}

const single = () => pa('', adv(0, 0, 1));
const forced = { origin: 'auto' } as const;

test('two chips on one base: both chips are named, and the base', () => {
  // a1 on first; a2 singles, and the runner from first is not moved.
  assert.deepEqual(sealing(lineup(), single(), single()), ['the batter and the runner from first are both on first']);
  // a1 on second; a2 doubles and the runner from second is held there.
  assert.deepEqual(
    sealing(lineup(), pa('', adv(0, 0, 2)), pa('', adv(0, 0, 2))),
    ['the batter and the runner from second are both on second'],
  );
});

test('of two chips left on one base, the one that arrived last holds it', () => {
  // a1 on second, a2 on first; a2 steals second and a1 is not moved: a2 arrived last.
  const log = logOf(lineup(), pa('', adv(0, 0, 2)), single(), br(0, true, adv(1, 1, 2, 'stolen')));
  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues.map(issue => issue.message), ['the runner from first and the runner from second are both on second']);
  assert.deepEqual(state.bases, { 1: null, 2: 'a2', 3: null });
  // The batter onto a first base a1 holds: the batter arrived last.
  assert.deepEqual(foldLog(logOf(lineup(), single(), single()), emptyGame()).state.bases, { 1: 'a2', 2: null, 3: null });
  // Three chips on second: a1 on second, a2 on first; a3 doubles, a2 is sent to second
  // and a1 is held there. One issue for each chip beyond the first, in the order they
  // arrived, and the batter, the last, holds it.
  const three = foldLog(logOf(
    lineup(), pa('', adv(0, 0, 2)), single(),
    pa('', adv(0, 0, 2), adv(1, 1, 2, 'discretionary')),
  ), emptyGame());
  assert.deepEqual(three.issues.map(issue => issue.message), [
    'the runner from first and the runner from second are both on second',
    'the batter and the runner from first are both on second',
  ]);
  assert.equal(three.state.bases[2], 'a3');
});

test('once the half is over, where the other runners stand refuses nothing', () => {
  const flyOut = () => pa('', adv(0, 0, 'OUT'));
  // The bases loaded, two out; the runner from first goes to second, held there or passed.
  const full = [lineup(), pa('', adv(0, 0, 3)), pa('', adv(0, 0, 2)), pa('bbbb'), flyOut(), flyOut()];
  const crowded = [adv(1, 1, 2, 'stolen'), adv(3, 3, 'OUT', 'caught')];
  assert.deepEqual(sealing(...full, br(0, true, ...crowded)), []);
  assert.deepEqual(sealing(...full, br(0, true, adv(1, 1, 3, 'stolen'), adv(3, 3, 'OUT', 'caught'))), []);
  assert.deepEqual(sealing(...full.slice(0, -1), br(0, true, ...crowded)), ['the runner from first and the runner from second are both on second']);
  // One who scored past another still has.
  assert.deepEqual(
    sealing(...full, br(0, true, adv(1, 1, 4, 'stolen'), adv(3, 3, 'OUT', 'caught'))),
    ['the runner from first has passed the runner from second, who was ahead of him'],
  );
});

test('a runner passing a runner ahead of him: the one who passed and the one passed are named', () => {
  // a1 on second, a2 on first; a3 singles, the runner from first goes to third and the
  // runner from second is held at second.
  const onFirstAndSecond = [lineup(), pa('', adv(0, 0, 2)), single()];
  assert.deepEqual(
    sealing(...onFirstAndSecond, pa('', adv(0, 0, 1), adv(1, 1, 3, 'discretionary'))),
    ['the runner from first has passed the runner from second, who was ahead of him'],
  );
  // a1 on third; a2 scores on his own hit while the runner from third stays put.
  assert.deepEqual(
    sealing(lineup(), pa('', adv(0, 0, 3)), pa('', adv(0, 0, 4))),
    ['the batter has passed the runner from third, who was ahead of him'],
  );
  // A runner put out is off the field and may be passed: a single, the runner from second
  // thrown out at the plate, the runner from first to third.
  assert.deepEqual(
    sealing(...onFirstAndSecond, pa('', adv(0, 0, 1), adv(2, 2, 'OUT', 'discretionary'), adv(1, 1, 3, 'discretionary'))),
    [],
  );
});

test('a fourth out: the chip put out after the third is named', () => {
  // Two out, a1 on second and a2 on first; both are picked off in one entry. The lead
  // runner's out is the third; the runner from first's would be a fourth.
  assert.deepEqual(
    sealing(lineup(), strikeout(), strikeout(), pa('', adv(0, 0, 2)), single(),
      br(0, false, adv(1, 1, 'OUT', 'caught'), adv(2, 2, 'OUT', 'caught'))),
    ['the runner from first is put out after the third out of the half'],
  );
  // Two out and a runner on first; the batter strikes out and the runner is caught
  // stealing on the same pitch, written in the plate appearance.
  assert.deepEqual(
    sealing(lineup(), strikeout(), strikeout(), single(), pa('ccc', adv(0, 0, 'OUT'), adv(1, 1, 'OUT', 'caught'))),
    ['the batter is put out after the third out of the half'],
  );
});

test('an out after the third is not given to the pitcher: his line has the half\'s three', () => {
  const log = logOf(lineup(), strikeout(), strikeout(), pa('', adv(0, 0, 2)), single(),
    br(0, false, adv(1, 1, 'OUT', 'caught'), adv(2, 2, 'OUT', 'caught')));
  assert.equal(pitchingTally(log, emptyGame()).h1.outs, 3);
  // An entry whose last out is the third is credited in full.
  const two = logOf(lineup(), strikeout(), pa('', adv(0, 0, 2)), single(),
    br(0, false, adv(1, 1, 'OUT', 'caught'), adv(2, 2, 'OUT', 'caught')));
  assert.equal(pitchingTally(two, emptyGame()).h1.outs, 3);
});

test('an advance from a base the runner does not occupy: the base, or the runner and the base', () => {
  // No one on second.
  assert.deepEqual(sealing(lineup(), single(), br(0, true, adv(2, 2, 3, 'stolen'))), ['no one was on second when the play began']);
  // The runner from first is moved from second, where he is not.
  assert.deepEqual(sealing(lineup(), single(), br(0, true, adv(1, 2, 3, 'stolen'))), ['the runner from first is not on second']);
});

test('an advance by a batter already out: the batter is named, and that he is out', () => {
  assert.deepEqual(
    sealing(lineup(), pa('', adv(0, 0, 'OUT'), adv(0, 0, 1))),
    ['the batter is already out, and cannot move again'],
  );
  // And one who has already scored.
  assert.deepEqual(
    sealing(lineup(), pa('', adv(0, 0, 4), adv(0, 4, 'OUT'))),
    ['the batter has already scored, and cannot move again'],
  );
});

test('a draft that breaks none of the rules seals with no issue', () => {
  assert.deepEqual(sealing(lineup(), single(), pa('', adv(0, 0, 2), adv(1, 1, 3, 'forced', forced))), []);
});

test('a draft is checked where the log will hold it: a seq or an id already sealed, or a place before sealed entries', () => {
  const sealed = logOf(lineup(), strikeout(), single(), strikeout()); // e1–e4, seq 1–4
  const draft = (entry: Unplaced<GameEvent>, id: string, seq: number) => [{ ...entry, id, seq } as GameEvent];

  assert.deepEqual(sealIssues(sealed, draft(strikeout(), 'd1', 2)).map(issue => issue.message), ['e2 and d1 share seq 2']);
  assert.deepEqual(sealIssues(sealed, draft(strikeout(), 'e3', 5)).map(issue => issue.message), ['the entry e3 is in the log twice']);
  // A single at seq 2 sorts after e2, a1's strikeout: a2 is on first, and e3, a3's
  // single, lands on the first base a2 holds.
  assert.deepEqual(
    sealIssues(sealed, draft(single(), 'd2', 2)).map(issue => [issue.eventId, issue.message]),
    [['d2', 'e2 and d2 share seq 2'], ['e3', 'the batter and the runner from first are both on first']],
  );
  // A draft at a free seq before sealed entries is refused for its place, and the sealed
  // entry it no longer fits with is named after it: a1 singles at seq 2, a2 strikes out
  // at 3, and a3's single at 4 lands on the first base a1 holds.
  const gap = [logOf(lineup())[0], { ...strikeout(), id: 'e3', seq: 3 }, { ...single(), id: 'e4', seq: 4 }] as GameEvent[];
  const early = 'the draft is placed at seq 2, before sealed entries; an entry added in the past is an amendment';
  assert.deepEqual(
    sealIssues(gap, draft(single(), 'd2', 2)).map(issue => [issue.eventId, issue.message]),
    [['d2', early], ['e4', 'the batter and the runner from first are both on first']],
  );
  // One that breaks nothing later is refused all the same: a strikeout at seq 2 would make
  // the sealed strikeout a2's and the sealed single a3's. So is a substitution or a
  // pitching change there.
  assert.deepEqual(sealIssues(gap, draft(strikeout(), 'd2', 2)).map(issue => [issue.eventId, issue.message]), [['d2', early]]);
  assert.deepEqual(sealIssues(gap, draft(sub('away', 2, 'x9'), 'd2', 2)).map(issue => issue.message), [early]);
  assert.deepEqual(sealIssues(gap, draft(pitcher('home', 'h7'), 'd2', 2)).map(issue => issue.message), [early]);

  // A draft with nothing wrong seals, and the game it makes is reconciled.
  const fine = draft(strikeout(), 'd5', 5);
  assert.deepEqual(sealIssues(sealed, fine), []);
  assert.equal(reconciled([...sealed, ...fine]), true);
});

test('a game already in the queue can be scored on: its own issues do not refuse the draft', () => {
  const short = lineup();
  short.home.batting = short.home.batting.slice(0, 8);
  const sealed = logOf(short, strikeout());
  assert.equal(reconciled(sealed), false);
  assert.deepEqual(sealIssues(sealed, [{ ...strikeout(), id: 'd3', seq: 3 } as GameEvent]), []);
});
