// Substitutions and pitching changes through the fold (docs/SPEC.md §4.3), and what an
// amended lineup or a substitution added late does to everything after it (§2.2).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { battingTally } from '../src/batting.ts';
import { applyEvent, batterUp, emptyGame, foldLog, pitcherNow } from '../src/fold.ts';
import { pitchingTally } from '../src/pitching.ts';
import { playsOf } from '../src/plays.ts';
import type { GameEvent, LineupEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, move, pa, pitcher, place, quietHalf, quietInnings, strikeout, sub, type Unplaced } from './build.ts';

const fold = (...entries: Unplaced<GameEvent>[]) => foldLog(logOf(...entries), emptyGame());

// ── substitutions ───────────────────────────────────────────────

test('after a substitution the batter derived for that slot is the incoming player', () => {
  const { state, issues } = fold(lineup(), sub('away', 1, 'ph', 7));
  assert.deepEqual(issues, []);
  assert.equal(batterUp(state), 'ph');
  assert.deepEqual(state.lineups.away[0], { player: 'ph', position: 7 });

  // His single is his, and he is the one on first.
  const log = logOf(lineup(), sub('away', 1, 'ph'), pa('', adv(0, 0, 1)));
  assert.equal(foldLog(log, emptyGame()).state.bases[1], 'ph');
  assert.deepEqual(playsOf(log, emptyGame()).map(play => play.batter), ['ph']);

  // The slot is still his the next time round: after three innings of strikeouts, nine
  // away batters have been up and slot 1 is due again.
  const again = fold(lineup(), sub('away', 1, 'ph'), ...quietInnings(3));
  assert.deepEqual(again.state.half, { inning: 4, side: 'top' });
  assert.equal(batterUp(again.state), 'ph');
});

test('a substitution for a player who is on base puts the incoming player on that base', () => {
  const log = logOf(
    lineup(),
    pa('', adv(0, 0, 1)), // a1 singles
    sub('away', 1, 'pr'), // a pinch runner for him
    br(1, true, adv(1, 1, 2, 'stolen')),
    pa('', adv(0, 0, 1), adv(2, 2, 4, 'discretionary')), // a2 singles him home
  );
  const afterSub = foldLog(log.slice(0, 3), emptyGame());
  assert.deepEqual(afterSub.issues, []);
  assert.deepEqual(afterSub.state.bases, { 1: 'pr', 2: null, 3: null });

  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: 1, home: 0 });
  assert.deepEqual(state.bases, { 1: 'a2', 2: null, 3: null });
  // The hit is a1's and the run is the pinch runner's.
  const batting = battingTally(log, emptyGame());
  assert.equal(batting.a1.hits, 1);
  assert.equal(batting.a1.runs, 0);
  assert.equal(batting.pr.runs, 1);
  assert.equal(batting.pr.plateAppearances, 0);
});

test('a substitution that names no player changes the position of whoever holds the slot, and moves no chip', () => {
  const { state, issues } = fold(lineup(), pa('', adv(0, 0, 1)), move('away', 1, 7));
  assert.deepEqual(issues, []);
  assert.deepEqual(state.lineups.away[0], { player: 'a1', position: 7 });
  assert.equal(state.bases[1], 'a1');

  // Naming the player who holds the slot comes to the same.
  const named = fold(lineup(), pa('', adv(0, 0, 1)), sub('away', 1, 'a1', 7));
  assert.deepEqual(named.issues, []);
  assert.deepEqual(named.state, state);
});

test('a change of position stores no id: it follows an amended lineup and a substitution added before it', () => {
  // a1 singles, moves to left field, and walks later. The lineup is then corrected to z.
  const corrected = lineup();
  corrected.away.batting[0] = { ...corrected.away.batting[0], player: 'z' };
  const plays = [pa('', adv(0, 0, 1)), move('away', 1, 7)];
  const amended = fold(corrected, ...plays);
  assert.deepEqual(amended.issues, []);
  assert.deepEqual(amended.state.lineups.away[0], { player: 'z', position: 7 });
  assert.equal(amended.state.bases[1], 'z');

  // A pinch hitter the scorer missed, added before the change of position: it is his.
  const missed = fold(lineup(), sub('away', 1, 'ph'), ...plays);
  assert.deepEqual(missed.issues, []);
  assert.deepEqual(missed.state.lineups.away[0], { player: 'ph', position: 7 });
  assert.equal(missed.state.bases[1], 'ph');
});

test('a change of position keeps the slot\'s shirt number; a player coming in does not inherit it', () => {
  const numbered = lineup();
  numbered.away.batting[0] = { ...numbered.away.batting[0], uniform: 12 };
  const slot = (...entries: Unplaced<GameEvent>[]) => fold(numbered, ...entries).state.lineups.away[0];
  assert.deepEqual(slot(move('away', 1, 7)), { player: 'a1', position: 7, uniform: 12 });
  assert.deepEqual(slot(sub('away', 1, 'a1', 7)), { player: 'a1', position: 7, uniform: 12 });
  assert.deepEqual(slot({ ...move('away', 1, 7), uniform: 21 }), { player: 'a1', position: 7, uniform: 21 });
  assert.deepEqual(slot(sub('away', 1, 'ph', 7)), { player: 'ph', position: 7 });
  assert.deepEqual(slot({ ...sub('away', 1, 'ph', 7), uniform: 30 }), { player: 'ph', position: 7, uniform: 30 });
});

test('a substitution with no position, or one that is no position, is refused and the slot is as it was', () => {
  const entries = [
    { id: 'n', seq: 2, kind: 'SUB', side: 'away', slot: 1 },
    { id: 'p', seq: 3, kind: 'SUB', side: 'away', slot: 1, player: 'ph' },
    { id: 'q', seq: 4, kind: 'SUB', side: 'away', slot: 1, player: 'ph', position: 'QB' },
    { id: 'z', seq: 5, kind: 'SUB', side: 'away', slot: 1, position: 10 },
  ] as unknown as GameEvent[];
  const { state, issues } = foldLog([...logOf(lineup()), ...entries], emptyGame());
  assert.deepEqual(issues.map(issue => issue.message), [
    'the substitution is to no position: undefined',
    'the substitution is to no position: undefined',
    'the substitution is to no position: "QB"',
    'the substitution is to no position: 10',
  ]);
  assert.deepEqual(state.lineups.away[0], { player: 'a1', position: 'DH' });
});

test('a substitution for the side in the field moves no chip, whatever the ids', () => {
  // One id in both lineups, which only a lineup entry can give (with its issue): home's
  // a2 goes out while away's a2 stands on first.
  const shared = lineup();
  shared.home.batting[0] = { player: 'a2', position: 1 };
  const { state, issues } = fold(shared, strikeout(), pa('', adv(0, 0, 1)), sub('home', 1, 'h10'));
  assert.deepEqual(issues.map(issue => issue.message), ['a2 is in both the away and the home lineup']);
  assert.equal(state.lineups.home[0].player, 'h10');
  assert.deepEqual(state.bases, { 1: 'a2', 2: null, 3: null });
});

test('a substitution for the pitcher in the batting order leaves who is pitching alone', () => {
  // The home pitcher h1 bats first. A pinch hitter for him is not a pitching change.
  const { state } = fold(lineup(), sub('home', 1, 'hph'));
  assert.equal(state.lineups.home[0].player, 'hph');
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'h1' });
});

// ── pitching changes ────────────────────────────────────────────

test('after a pitching change everything goes to the new pitcher, and what came before stays with the old one', () => {
  const log = logOf(
    lineup(),
    pa('ccc'), // h1: a strikeout
    pa('bbbb'), // h1: a walk, a2 on first
    pa('', adv(0, 0, 2), adv(1, 1, 4, 'discretionary')), // h1: a double, and a2 scores
    pitcher('home', 'h2'),
    pa('ccs'), // h2: a strikeout
    pa('', adv(0, 0, 1), adv(2, 2, 4, 'discretionary')), // h2: a single, and a3 scores
    br(0, false, adv(1, 1, 'OUT', 'caught')), // h2: the third out, on the bases
  );
  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues, []);
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'h2' });
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });
  assert.equal(pitcherNow(state), 'ap');

  assert.deepEqual(playsOf(log, emptyGame()).map(play => play.pitcher), ['h1', 'h1', 'h1', 'h2', 'h2']);
  assert.deepEqual(pitchingTally(log, emptyGame()), {
    h1: { pitches: 7, battersFaced: 3, outs: 1, strikeouts: 1, walks: 1, hits: 1, runs: 1 },
    h2: { pitches: 3, battersFaced: 2, outs: 2, strikeouts: 1, walks: 0, hits: 1, runs: 1 },
  });
});

test('a pitching change is for one side: the other side\'s pitcher is who he was', () => {
  const log = logOf(lineup(), pitcher('away', 'a-relief'), ...quietHalf(), strikeout());
  const { state } = foldLog(log, emptyGame());
  assert.deepEqual(state.pitcher, { away: 'a-relief', home: 'h1' });
  const tally = pitchingTally(log, emptyGame());
  assert.equal(tally.h1.strikeouts, 3);
  assert.equal(tally['a-relief'].strikeouts, 1);
  assert.equal(tally.ap, undefined);
});

// ── what cannot be applied ──────────────────────────────────────

test('a substitution or pitching change naming a slot or side that does not exist gives an issue and does not throw', () => {
  const entries = [
    { id: 's12', seq: 2, kind: 'SUB', side: 'away', slot: 12, player: 'x', position: 'DH' },
    { id: 's0', seq: 3, kind: 'SUB', side: 'away', slot: 0, player: 'x', position: 'DH' },
    { id: 'sv', seq: 4, kind: 'SUB', side: 'visitor', slot: 1, player: 'x', position: 'DH' },
    { id: 'pv', seq: 5, kind: 'PITCHER', side: 'visitor', pitcher: 'x' },
    { id: 'sn', seq: 6, kind: 'SUB', side: 'home', slot: 1.5, player: 'x', position: 'DH' },
  ] as unknown as GameEvent[];
  const start = foldLog(logOf(lineup()), emptyGame()).state;
  const { state, issues } = foldLog([...logOf(lineup()), ...entries], emptyGame());
  assert.deepEqual(issues.map(issue => [issue.eventId, issue.message]), [
    ['s12', 'the away lineup has no slot 12'],
    ['s0', 'the away lineup has no slot 0'],
    ['sv', 'the substitution is for no side: "visitor"'],
    ['pv', 'the pitching change is for no side: "visitor"'],
    ['sn', 'the substitution names no batting slot'],
  ]);
  assert.deepEqual(state, start);
  for (const entry of entries) assert.equal(applyEvent(start, entry).applied, false);

  // A short lineup has no ninth slot to take.
  const short = { ...lineup(), away: { batting: lineup().away.batting.slice(0, 8), pitcher: 'ap' } };
  assert.deepEqual(fold(short, sub('away', 9, 'x')).issues.map(issue => issue.message), [
    'the away lineup has 8 batters, not nine',
    'the away lineup has no slot 9',
  ]);
});

test('a substitution naming a player who already holds another slot is refused', () => {
  const { state, issues } = fold(lineup(), sub('away', 1, 'a2'));
  assert.deepEqual(issues.map(issue => issue.message), ['a2 already holds away slot 2']);
  assert.deepEqual(state.lineups.away.map(slot => slot.player).slice(0, 2), ['a1', 'a2']);

  // a2 on first and a1 on second: a2 cannot also run for a1.
  const onBase = fold(lineup(), pa('', adv(0, 0, 1)), pa('', adv(0, 0, 1), adv(1, 1, 2, 'forced', { origin: 'auto' })), sub('away', 1, 'a2'));
  assert.equal(onBase.issues.length, 1);
  assert.deepEqual(onBase.state.bases, { 1: 'a2', 2: 'a1', 3: null });

  // A player of the other side is refused too: he would be in both lineups.
  const other = fold(lineup(), sub('home', 1, 'a2'));
  assert.deepEqual(other.issues.map(issue => issue.message), ['a2 comes in for home slot 1, but plays for the away side']);
  assert.equal(other.state.lineups.home[0].player, 'h1');
});

test('a substitution or pitching change before the lineup is refused, and the lineup after it still folds', () => {
  const { state, issues } = fold(sub('away', 1, 'x'), pitcher('home', 'y'), lineup());
  assert.deepEqual(issues.map(issue => issue.message), [
    'no lineup entry comes before this substitution',
    'no lineup entry comes before this pitching change',
  ]);
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'h1' });
  assert.equal(batterUp(state), 'a1');
});

// ── corrections that change who a player was ────────────────────

// Three innings in which a1 does a good deal: a single, a steal, a run, a walk.
const game = (first: Unplaced<LineupEvent>): Unplaced<GameEvent>[] => [
  first,
  pa('b', adv(0, 0, 1)), // a1 singles
  br(1, true, adv(1, 1, 2, 'stolen')),
  pa('', adv(0, 0, 2), adv(2, 2, 4, 'discretionary')), // a2 doubles him home
  ...quietHalf(),
  ...quietHalf(),
  ...quietHalf(), // a3 a4 a5 | h1 h2 h3 | a6 a7 a8
  ...quietHalf(),
  strikeout(), // a9
  pa('bbbb'), // a1 walks
  pa('', adv(0, 0, 'OUT'), adv(1, 1, 'OUT', 'forced')), // a2 into a double play
];

test('amending the lineup entry, one player swapped for another, re-credits every play of his and gives no issue', () => {
  const asScored = logOf(...game(lineup()));
  const corrected = lineup();
  corrected.away.batting[0] = { ...corrected.away.batting[0], player: 'z' };
  const amended = logOf(...game(corrected));
  // Only the lineup entry differs: no play of the log names a1 or z.
  assert.deepEqual(amended.slice(1), asScored.slice(1));

  const before = foldLog(asScored, emptyGame());
  const after = foldLog(amended, emptyGame());
  assert.deepEqual(before.issues, []);
  assert.deepEqual(after.issues, []);
  // The game is the same game, with z wherever a1 was.
  const renamed = JSON.parse(JSON.stringify(before.state).replaceAll('"a1"', '"z"'));
  assert.deepEqual(after.state, renamed);
  assert.deepEqual(after.state.score, { away: 1, home: 0 });

  assert.deepEqual(playsOf(amended, emptyGame()).filter(play => play.batter === 'z').map(play => play.result), ['single', 'walk']);
  assert.equal(playsOf(amended, emptyGame()).some(play => play.batter === 'a1'), false);
  const was = battingTally(asScored, emptyGame());
  const is = battingTally(amended, emptyGame());
  assert.deepEqual(is.z, was.a1);
  assert.deepEqual(is.z, {
    plateAppearances: 2, hits: 1, doubles: 0, triples: 0, homeRuns: 0, walks: 1, strikeouts: 0, hitByPitch: 0, runs: 1,
  });
  assert.equal(is.a1, undefined);
  assert.deepEqual(is.a2, was.a2);
});

test('a placed runner is the one id a play stores: amended out of the lineup, he is said so', () => {
  // The runner placed on second is a9; later the lineup entry is corrected: slot 9 was z.
  const plays = [br(0, false, place('a9', 2)), pa('', adv(0, 0, 1), adv(2, 2, 4, 'discretionary'))];
  assert.deepEqual(fold(lineup(), ...plays).issues, []);

  const corrected = lineup();
  corrected.away.batting[8] = { ...corrected.away.batting[8], player: 'z' };
  const { state, issues } = fold(corrected, ...plays);
  assert.deepEqual(issues, [{ eventId: 'e2', seq: 2, message: 'a9 is placed on base, but is not in the away lineup' }]);
  assert.equal(state.score.away, 1); // placed all the same: the run is in the entry

  // A player of the side in the field, or of no side, is said the same way.
  assert.match(fold(lineup(), br(0, false, place('h3', 3))).issues[0].message, /h3 is placed on base, but is not in the away lineup/);
  assert.equal(fold(lineup(), br(0, false, place('nobody', 2))).issues.length, 1);
});

test('a player already on a base cannot be placed on another', () => {
  const { state, issues } = fold(lineup(), pa('', adv(0, 0, 1)), br(0, false, place('a1', 2)));
  assert.deepEqual(issues.map(issue => issue.message), ['a1 is placed, but is already on first']);
  assert.deepEqual(state.bases, { 1: 'a1', 2: null, 3: null });

  // One chip placed and moved on in the same entry is one chip.
  const moved = fold(lineup(), br(0, false, place('a9', 2), { ...place('a9', 3), from: 2 }));
  assert.deepEqual(moved.issues, []);
  assert.deepEqual(moved.state.bases, { 1: null, 2: null, 3: 'a9' });
});

test('a player who is a chip on the bases cannot also bat, or come in for another runner', () => {
  // a1 is placed on second and then comes up: his single puts no second a1 on the bases.
  const single = fold(lineup(), br(0, false, place('a1', 2)), pa('', adv(0, 0, 1)));
  assert.deepEqual(single.issues.map(issue => issue.message), ['a1 is at bat, but is already on second']);
  assert.deepEqual(single.state.bases, { 1: null, 2: 'a1', 3: null });
  assert.equal(single.state.battingSlot.away, 2);

  // The same by the count's walk, and from first.
  const walk = fold(lineup(), br(0, false, place('a1', 1)), pa('bbbb', adv(1, 1, 2, 'forced', { origin: 'auto' })));
  assert.deepEqual(walk.issues.map(issue => issue.message), ['a1 is at bat, but is already on first']);
  assert.deepEqual(walk.state.bases, { 1: null, 2: 'a1', 3: null });

  // His out and his run are in the entry and still count.
  const out = fold(lineup(), br(0, false, place('a1', 2)), strikeout());
  assert.equal(out.state.outs, 1);
  const run = fold(lineup(), br(0, false, place('a1', 2)), pa('', adv(0, 0, 4)));
  assert.equal(run.state.score.away, 1);

  // Such a plate appearance is no one's: the fold, the plays and the batting tally agree.
  for (const play of [pa('', adv(0, 0, 4)), pa('', adv(0, 0, 1)), pa('bbbb'), strikeout()]) {
    const log = logOf(lineup(), br(0, false, place('a1', 2)), play);
    assert.equal(playsOf(log, emptyGame())[0].batter, null);
    assert.deepEqual(battingTally(log, emptyGame()), {});
    assert.equal(pitchingTally(log, emptyGame()).h1.battersFaced, 1);
  }
  const homer = logOf(lineup(), br(0, false, place('a1', 2)), pa('', adv(0, 0, 4), adv(2, 2, 4, 'discretionary')));
  assert.deepEqual(applyEvent(foldLog(homer.slice(0, 2), emptyGame()).state, homer[2]).scored, ['a1', null]);
  assert.equal(battingTally(homer, emptyGame()).a1.runs, 1); // the chip from second
  assert.equal(battingTally(homer, emptyGame()).a1.plateAppearances, 0);
  assert.equal(pitchingTally(homer, emptyGame()).h1.runs, 2);

  // A lineup that lists one id in two slots: the second, up with the first on base, is no one's.
  const twice = lineup();
  twice.away.batting[1] = { ...twice.away.batting[1], player: 'a1' };
  const doubled = logOf(twice, pa('', adv(0, 0, 1)), pa('', adv(0, 0, 1), adv(1, 1, 2, 'forced', { origin: 'auto' })));
  assert.deepEqual(playsOf(doubled, emptyGame()).map(play => play.batter), ['a1', null]);
  assert.equal(battingTally(doubled, emptyGame()).a1.hits, 1);

  // A placed runner who is not the batter is no clash.
  const other = fold(lineup(), br(0, false, place('a9', 2)), pa('', adv(0, 0, 1)));
  assert.deepEqual(other.issues, []);
  assert.deepEqual(other.state.bases, { 1: 'a1', 2: 'a9', 3: null });

  // a1 on first, pr placed on second: pr cannot then run for a1.
  const two = fold(lineup(), pa('', adv(0, 0, 1)), br(0, false, place('pr', 2)), sub('away', 1, 'pr'));
  assert.deepEqual(two.issues.map(issue => issue.message), [
    'pr is placed on base, but is not in the away lineup',
    'pr comes in for away slot 1, but is already on base 2',
  ]);
  assert.deepEqual(two.state.bases, { 1: 'a1', 2: 'pr', 3: null });
});

test('amending the starting pitcher in the lineup entry moves his whole line to the pitcher named', () => {
  const corrected = lineup();
  corrected.home.pitcher = 'h-other';
  const was = pitchingTally(logOf(...game(lineup())), emptyGame());
  const is = pitchingTally(logOf(...game(corrected)), emptyGame());
  assert.deepEqual(is['h-other'], was.h1);
  assert.equal(is.h1, undefined);
  assert.deepEqual(is.ap, was.ap);
});

test('a substitution the scorer missed, added where it happened, re-credits every later play with no other change', () => {
  // As scored, a1 bats twice. In fact a pinch hitter took slot 1 before the third inning.
  const scored = game(lineup());
  const missedAt = scored.length - 3; // before a9's strikeout in the top of the third
  const fixed = [...scored.slice(0, missedAt), sub('away', 1, 'ph'), ...scored.slice(missedAt)];
  const log = logOf(...fixed);

  assert.deepEqual(foldLog(log, emptyGame()).issues, []);
  const batters = playsOf(log, emptyGame()).filter(play => play.batter === 'a1' || play.batter === 'ph');
  assert.deepEqual(batters.map(play => [play.batter, play.result]), [['a1', 'single'], ['ph', 'walk']]);
  const batting = battingTally(log, emptyGame());
  assert.equal(batting.a1.walks, 0);
  assert.equal(batting.a1.runs, 1);
  assert.equal(batting.ph.walks, 1);
});
