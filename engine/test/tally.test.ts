// The batting tally and the pitching tally (docs/SPEC.md §4.2): two folds over one log.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { battingTally, type BattingLine } from '../src/batting.ts';
import { emptyGame, foldLog } from '../src/fold.ts';
import { pitchingTally } from '../src/pitching.ts';
import type { GameEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, pa, place, quietHalf, strikeout, team, type Unplaced } from './build.ts';

const line = (given: Partial<BattingLine>): BattingLine => ({
  plateAppearances: 0, hits: 0, doubles: 0, triples: 0, homeRuns: 0, walks: 0, strikeouts: 0, hitByPitch: 0, runs: 0,
  ...given,
});

// One half with one of everything the batting tally counts.
const half: Unplaced<GameEvent>[] = [
  lineup(),
  pa('', adv(0, 0, 4)), // a1 homers
  pa('', adv(0, 0, 3)), // a2 triples
  pa('', adv(0, 0, 2), adv(3, 3, 4, 'discretionary')), // a3 doubles a2 home
  pa('bbbb'), // a4 walks
  pa('b', adv(0, 0, 1, 'forced', { flags: ['hbp'] }), adv(1, 1, 2, 'forced', { origin: 'auto' }), adv(2, 2, 3, 'forced', { origin: 'auto' })), // a5 is hit
  pa('ccs'), // a6 strikes out
  pa('', adv(0, 0, 1, 'error'), adv(3, 3, 4, 'forced', { origin: 'auto' }), adv(2, 2, 3, 'forced', { origin: 'auto' }), adv(1, 1, 2, 'forced', { origin: 'auto' })), // a7 reaches on an error
  pa('', adv(0, 0, 'OUT')), // a8 out
  pa('', adv(0, 0, 1, 'fielderschoice'), adv(1, 1, 'OUT', 'forced'), adv(2, 2, 3, 'forced', { origin: 'auto' }), adv(3, 3, 4, 'forced', { origin: 'auto' })), // a9: the third out is a force, so no run
];

test('the batting tally credits each plate appearance to its batter and each run to who scored it', () => {
  const tally = battingTally(logOf(...half), emptyGame());
  assert.deepEqual(tally, {
    a1: line({ plateAppearances: 1, hits: 1, homeRuns: 1, runs: 1 }),
    a2: line({ plateAppearances: 1, hits: 1, triples: 1, runs: 1 }),
    a3: line({ plateAppearances: 1, hits: 1, doubles: 1, runs: 1 }),
    a4: line({ plateAppearances: 1, walks: 1 }),
    a5: line({ plateAppearances: 1, hitByPitch: 1 }),
    a6: line({ plateAppearances: 1, strikeouts: 1 }),
    a7: line({ plateAppearances: 1 }),
    a8: line({ plateAppearances: 1 }),
    a9: line({ plateAppearances: 1 }),
  });
});

test('the pitching tally counts the same half from the other side, with only the runs that counted', () => {
  assert.deepEqual(pitchingTally(logOf(...half), emptyGame()), {
    h1: { pitches: 8, battersFaced: 9, outs: 3, strikeouts: 1, walks: 1, hits: 3, runs: 3 },
  });
});

test('each tally is a fold of the log alone: both sides, and a second time round the order', () => {
  // Three innings: h1 homers to lead off the first and is up again, ninth batter on, in the third.
  const log = logOf(lineup(), ...quietHalf(), pa('', adv(0, 0, 4)), ...quietHalf(), ...Array.from({ length: 4 }, quietHalf).flat());
  const batting = battingTally(log, emptyGame());
  assert.deepEqual(batting.h1, line({ plateAppearances: 2, hits: 1, homeRuns: 1, strikeouts: 1, runs: 1 }));
  assert.deepEqual(batting.a1, line({ plateAppearances: 1, strikeouts: 1 }));
  const pitching = pitchingTally(log, emptyGame());
  assert.deepEqual(pitching.ap, { pitches: 27, battersFaced: 10, outs: 9, strikeouts: 9, walks: 0, hits: 1, runs: 1 });
  assert.equal(pitching.h1.outs, 9);
});

test('a play credited to no one: no result yet, no batter derivable, no lineup, or refused', () => {
  // A plate appearance still open is no one's yet; its pitches are the pitcher's.
  const open = logOf(lineup(), pa('bc'));
  assert.deepEqual(battingTally(open, emptyGame()), {});
  assert.deepEqual(pitchingTally(open, emptyGame()).h1, {
    pitches: 2, battersFaced: 0, outs: 0, strikeouts: 0, walks: 0, hits: 0, runs: 0,
  });

  // An empty batting order: the home run counts for the side and is in no batter's line.
  const noBatters = logOf({ ...lineup(), away: { batting: [], pitcher: 'ap' } }, pa('', adv(0, 0, 4)));
  assert.deepEqual(battingTally(noBatters, emptyGame()), {});
  assert.equal(pitchingTally(noBatters, emptyGame()).h1.runs, 1);

  // No lineup at all: no batter and no pitcher.
  const noLineup = logOf(strikeout());
  assert.deepEqual(battingTally(noLineup, emptyGame()), {});
  assert.deepEqual(pitchingTally(noLineup, emptyGame()), {});

  // An entry the fold refuses is in neither tally.
  const refused = [...logOf(lineup()), { id: 'bad', seq: 2, kind: 'PA', pitches: [{ outcome: 'ball' }] }] as GameEvent[];
  assert.deepEqual(battingTally(refused, emptyGame()), {});
  assert.deepEqual(pitchingTally(refused, emptyGame()), {});
});

test('a plate appearance ended by an advance whose cause names no result is an issue, and in no line', () => {
  // The batter is waved to first with one ball thrown: `forced` names no result.
  for (const cause of ['forced', 'discretionary', 'stolen', 'defensive-miscue', 'wildpitch', 'passedball'] as const) {
    const log = logOf(lineup(), pa('b', adv(0, 0, 1, cause)));
    const { state, issues } = foldLog(log, emptyGame());
    assert.deepEqual(issues.map(issue => issue.message), [
      `the plate appearance ended with no result: the batter's advance has cause ${cause}, which names none`,
    ]);
    assert.equal(state.bases[1], 'a1');
    assert.equal(state.battingSlot.away, 2);
    assert.deepEqual(battingTally(log, emptyGame()), {});
    assert.deepEqual(pitchingTally(log, emptyGame()).h1, {
      pitches: 1, battersFaced: 0, outs: 0, strikeouts: 0, walks: 0, hits: 0, runs: 0,
    });
  }
  // Those that name one are as they were: a dropped third strike, a hit batter.
  assert.deepEqual(foldLog(logOf(lineup(), pa('ccs', adv(0, 0, 1, 'defensive-miscue'))), emptyGame()).issues, []);
  assert.deepEqual(foldLog(logOf(lineup(), pa('bbbb', adv(0, 0, 1, 'forced', { flags: ['hbp'] }))), emptyGame()).issues, []);
});

test('a player whose id is a name every object has gets a line of his own', () => {
  const odd = lineup();
  odd.away.batting[0] = { ...odd.away.batting[0], player: 'constructor' };
  odd.away.batting[1] = { ...odd.away.batting[1], player: '__proto__' };
  odd.home.pitcher = 'toString';
  const log = logOf(odd, pa('', adv(0, 0, 4)), pa('ccc'));
  const batting = battingTally(log, emptyGame());
  assert.deepEqual(Object.keys(batting).sort(), ['__proto__', 'constructor']);
  assert.deepEqual(Object.getOwnPropertyDescriptor(batting, 'constructor')?.value, line({ plateAppearances: 1, hits: 1, homeRuns: 1, runs: 1 }));
  assert.deepEqual(Object.getOwnPropertyDescriptor(batting, '__proto__')?.value, line({ plateAppearances: 1, strikeouts: 1 }));
  const pitching = pitchingTally(log, emptyGame());
  assert.equal(Object.getOwnPropertyDescriptor(pitching, 'toString')?.value.strikeouts, 1);
  assert.equal('runs' in Object, false);
  assert.equal('runs' in {}, false);
});

test('a placed runner who scores has the run in his line, and an out on the bases is the pitcher\'s', () => {
  const log = logOf(
    { ...lineup(), away: { batting: team('a'), pitcher: 'ap' } },
    br(0, false, place('a9', 2)),
    pa('', adv(0, 0, 1), adv(2, 2, 4, 'discretionary')),
    br(0, false, adv(1, 1, 'OUT', 'caught')),
  );
  assert.equal(battingTally(log, emptyGame()).a9.runs, 1);
  assert.deepEqual(pitchingTally(log, emptyGame()).h1, {
    pitches: 0, battersFaced: 1, outs: 1, strikeouts: 0, walks: 0, hits: 1, runs: 1,
  });
});
