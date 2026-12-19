import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, batterUp, emptyGame, foldLog } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, pa, quietHalf, quietInnings, strikeout, team, type Unplaced } from './build.ts';

const fold = (...entries: Unplaced<GameEvent>[]) => foldLog(logOf(...entries), emptyGame());
const noOne = { 1: null, 2: null, 3: null };

// ── the lineup ──────────────────────────────────────────────────

test('a log that does not start with a lineup gives an issue and is still folded to the end', () => {
  const { state, issues } = fold(strikeout(), pa('b', adv('x', 0, 1)));
  assert.deepEqual(issues[0], { eventId: 'e1', seq: 1, message: 'no lineup entry comes before this play' });
  assert.equal(state.outs, 1);
  assert.equal(state.bases[1], 'x');
});

test('a DH lineup and a lineup whose pitcher bats both fold, with the pitcher right in both', () => {
  const { state, issues } = fold(lineup());
  assert.deepEqual(issues, []);
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'h1' });
  // The away pitcher is not among the nine; slot 1 is the DH.
  assert.equal(state.lineups.away.some(slot => slot.player === 'ap'), false);
  assert.equal(state.lineups.away[0].position, 'DH');
  assert.equal(batterUp(state), 'a1');

  // The home pitcher bats first: he is the batter derived when the home side comes up.
  const bottom = fold(lineup(), ...quietHalf()).state;
  assert.deepEqual(bottom.half, { inning: 1, side: 'bottom' });
  assert.equal(batterUp(bottom), 'h1');
  assert.equal(bottom.lineups.home[0].position, 1);
  assert.deepEqual(bottom.pitcher, { away: 'ap', home: 'h1' });
});

test('a second lineup entry gives an issue and changes nothing', () => {
  const { state, issues } = fold(lineup(), strikeout(), lineup());
  assert.equal(issues.length, 1);
  assert.equal(issues[0].seq, 3);
  assert.equal(state.outs, 1);
});

// ── outs, the half and the batting order ────────────────────────

test('outs are counted, and the third ends the half with the slot moved on', () => {
  const one = fold(lineup(), strikeout()).state;
  assert.equal(one.outs, 1);
  assert.equal(one.prompt, 'next-batter');
  assert.equal(batterUp(one), 'a2');

  const three = fold(lineup(), ...quietHalf()).state;
  assert.equal(three.outs, 0);
  assert.equal(three.prompt, 'end-inning');
  assert.equal(three.battingSlot.away, 4);
  assert.deepEqual(three.bases, noOne);
});

test('the batting order wraps from the ninth slot to the first', () => {
  const { state } = fold(lineup(), ...quietInnings(3));
  assert.equal(state.battingSlot.away, 1);
  assert.deepEqual(state.half, { inning: 4, side: 'top' });
  assert.equal(batterUp(state), 'a1');
});

test('a plate appearance with no result yet shows its count and does not move the slot', () => {
  const { state, issues } = fold(lineup(), pa('bcf'));
  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /no result/);
  assert.deepEqual(state.count, { balls: 1, strikes: 2 });
  assert.equal(state.battingSlot.away, 1);
});

// ── what the count gives, and what overrides it ─────────────────

test('a walk puts the batter on first with no advance stored for him', () => {
  const { state, issues } = fold(lineup(), pa('bbbb'));
  assert.deepEqual(issues, []);
  assert.equal(state.bases[1], 'a1');
  assert.equal(batterUp(state), 'a2');
});

test('a bases-loaded walk scores the runner from third through the forces the draft stored', () => {
  const forced = { origin: 'auto' } as const;
  const { state, issues } = fold(
    lineup(),
    pa('bbbb'),
    pa('bbbb', adv('a1', 1, 2, 'forced', forced)),
    pa('bbbb', adv('a1', 2, 3, 'forced', forced), adv('a2', 1, 2, 'forced', forced)),
    pa('bbbb', adv('a1', 3, 4, 'forced', forced), adv('a2', 2, 3, 'forced', forced), adv('a3', 1, 2, 'forced', forced)),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: 1, home: 0 });
  assert.deepEqual(state.bases, { 1: 'a4', 2: 'a3', 3: 'a2' });
});

test('a walk with first base taken and no force stored is an issue, not a silent move', () => {
  const { issues } = fold(lineup(), pa('bbbb'), pa('bbbb'));
  assert.deepEqual(issues.map(issue => issue.message), ['a2 and a1 are both on first']);
});

test('a dropped third strike: the batter\'s advance overrides the strikeout\'s out', () => {
  const reached = fold(lineup(), pa('ccs', adv('a1', 0, 1, 'defensive-miscue'))).state;
  assert.equal(reached.outs, 0);
  assert.equal(reached.bases[1], 'a1');
  assert.equal(batterUp(reached), 'a2');

  // Thrown out at first: one out, not the strikeout's out and another.
  const thrownOut = fold(lineup(), pa('ccs', adv('a1', 0, 'OUT'))).state;
  assert.equal(thrownOut.outs, 1);
});

test('a hit batter takes first even with four balls entered', () => {
  const { state, issues } = fold(lineup(), pa('bbbb', adv('a1', 0, 1, 'forced', { flags: ['hbp'] })));
  assert.deepEqual(issues, []);
  assert.equal(state.bases[1], 'a1');
});

// ── the third out on the bases ──────────────────────────────────

test('a third out on the bases leaves the slot, and the same batter leads off next time with a fresh count', () => {
  const { state, issues } = fold(
    lineup(),
    strikeout(),
    strikeout(),
    pa('b', adv('a3', 0, 1)),
    // a4 is up at 2-1 when a3 is caught stealing on the next pitch. a4's draft is
    // never sealed: the log has no plate appearance for him.
    br(3, true, adv('a3', 1, 'OUT', 'caught')),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });
  assert.equal(state.battingSlot.away, 4);
  assert.equal(state.prompt, 'end-inning');

  const next = foldLog(logOf(...quietHalf()), state).state;
  assert.deepEqual(next.half, { inning: 2, side: 'top' });
  assert.equal(batterUp(next), 'a4');
  assert.deepEqual(next.count, { balls: 0, strikes: 0 });
});

// ── runs on the third out ───────────────────────────────────────

test('a run crossing on an inning-ending double play does not count', () => {
  const { state } = fold(
    lineup(),
    strikeout(),
    pa('', adv('a2', 0, 3)),
    pa('', adv('a3', 0, 1)),
    pa('', adv('a4', 0, 'OUT'), adv('a3', 1, 'OUT', 'forced'), adv('a2', 3, 4, 'discretionary')),
  );
  assert.deepEqual(state.score, { away: 0, home: 0 });
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });
});

test('a run that scores before a batter is tagged out past first, for the third out, counts', () => {
  const { state } = fold(
    lineup(),
    strikeout(),
    strikeout(),
    pa('', adv('a3', 0, 3)),
    pa('', adv('a4', 0, 1), adv('a4', 1, 'OUT', 'discretionary'), adv('a3', 3, 4, 'discretionary')),
  );
  assert.deepEqual(state.score, { away: 1, home: 0 });
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });
});

// ── the end of the game ─────────────────────────────────────────

test('a walk-off stops the advances after the winning run, and the prompt reads end-game', () => {
  const { state, issues } = fold(
    lineup(),
    ...quietInnings(8),
    ...quietHalf(),
    // Eight bottom halves of three strikeouts leave the home side at slot 7.
    pa('', adv('h7', 0, 2)),
    // A single with the batter taking second on the throw, written batter first: the
    // runner from second is home before the batter moves, and the game is over then.
    pa('', adv('h8', 0, 1), adv('h8', 1, 2, 'discretionary'), adv('h7', 2, 4, 'discretionary')),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: 0, home: 1 });
  assert.equal(state.prompt, 'end-game');
  assert.deepEqual(state.half, { inning: 9, side: 'bottom' });
  assert.deepEqual(state.bases, noOne);

  const after = applyEvent(state, { ...strikeout(), id: 'late', seq: 999 });
  assert.deepEqual(after.issues, [{ eventId: 'late', seq: 999, message: 'the game is already over' }]);
  assert.deepEqual(after.state, state);
});

test('a walk-off home run scores every runner', () => {
  const { state } = fold(
    lineup(),
    ...quietInnings(8),
    ...quietHalf(),
    pa('', adv('h7', 0, 1)),
    pa('', adv('h8', 0, 4), adv('h7', 1, 4, 'forced', { origin: 'auto' })),
  );
  assert.deepEqual(state.score, { away: 0, home: 2 });
  assert.equal(state.prompt, 'end-game');
});

test('a nine-inning game with the home side ahead ends without a bottom of the ninth', () => {
  const { state, issues } = fold(
    lineup(),
    ...quietHalf(),
    pa('', adv('h1', 0, 4)),
    ...quietHalf(),
    ...quietInnings(7),
    ...quietHalf(),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: 0, home: 1 });
  assert.equal(state.prompt, 'end-game');
  assert.deepEqual(state.half, { inning: 9, side: 'top' });
  assert.equal(applyEvent(state, { ...strikeout(), id: 'x', seq: 999 }).issues.length, 1);
});

test('the away side ahead after the bottom of the ninth ends the game', () => {
  const { state } = fold(lineup(), pa('', adv('a1', 0, 4)), ...quietHalf(), ...quietHalf(), ...quietInnings(8));
  assert.equal(state.prompt, 'end-game');
  assert.deepEqual(state.half, { inning: 9, side: 'bottom' });
});

test('a tie after nine goes to the tenth', () => {
  const { state } = fold(lineup(), ...quietInnings(9));
  assert.equal(state.prompt, 'end-inning');
  assert.deepEqual(state.half, { inning: 10, side: 'top' });
});

// ── baserunning entries ─────────────────────────────────────────

test('a steal on the pitch and a pickoff between pitches come back out of the log distinct', () => {
  const steal = logOf(
    lineup(),
    pa('', adv('a1', 0, 1)),
    br(3, true, adv('a1', 1, 2, 'stolen')),
    pa('bcbcb', adv('a2', 0, 'OUT')),
  );
  const pickoff = logOf(
    lineup(),
    pa('', adv('a1', 0, 1)),
    br(3, false, adv('a1', 1, 'OUT', 'caught')),
    pa('bcbcb', adv('a2', 0, 'OUT')),
  );
  // Through JSON, as the store keeps an entry's payload.
  const stored = (log: GameEvent[]): GameEvent[] => JSON.parse(JSON.stringify(log));
  const timing = (log: GameEvent[]) => log.flatMap(entry => (entry.kind === 'BR' ? [entry.timing] : []));

  assert.deepEqual(stored(steal), steal);
  assert.deepEqual(stored(pickoff), pickoff);
  assert.deepEqual(timing(stored(steal)), [{ pitchesThrown: 3, onPitch: true }]);
  assert.deepEqual(timing(stored(pickoff)), [{ pitchesThrown: 3, onPitch: false }]);

  const afterSteal = foldLog(stored(steal), emptyGame());
  assert.deepEqual(afterSteal.issues, []);
  assert.equal(afterSteal.state.bases[2], 'a1');
  assert.equal(afterSteal.state.outs, 1);

  const afterPickoff = foldLog(stored(pickoff), emptyGame());
  assert.deepEqual(afterPickoff.issues, []);
  assert.deepEqual(afterPickoff.state.bases, noOne);
  assert.equal(afterPickoff.state.outs, 2);
});

test('an advance from a base the runner is not on gives an issue and is not applied', () => {
  const { state, issues } = fold(lineup(), br(0, false, adv('a1', 1, 2, 'stolen')));
  assert.deepEqual(issues.map(issue => issue.message), ['a1 is not on first']);
  assert.deepEqual(state.bases, noOne);
});

// ── plays the review turned up ──────────────────────────────────

test('in a plate appearance only the batter leaves base 0', () => {
  // A runner from base 0 who is not at bat is not applied; the count decides for a1.
  const k = fold(lineup(), pa('ccc', adv('a5', 0, 2, 'discretionary')));
  assert.deepEqual(k.issues.map(issue => issue.message), ['a5 leaves base 0, but a1 is at bat']);
  assert.equal(k.state.outs, 1);
  assert.deepEqual(k.state.bases, noOne);

  const walk = fold(lineup(), pa('bbbb', adv('a5', 0, 2, 'discretionary')));
  assert.equal(walk.state.bases[1], 'a1');
  assert.equal(walk.state.bases[2], null);

  // The batter's own advance is still applied beside the stray one.
  const single = fold(lineup(), pa('', adv('a5', 0, 2, 'discretionary'), adv('a1', 0, 1)));
  assert.equal(single.issues.length, 1);
  assert.deepEqual(single.state.bases, { 1: 'a1', 2: null, 3: null });

  // A runner placed by hand in a baserunning entry is folded with no issue.
  const placed = fold(lineup(), br(0, false, adv('a9', 0, 2, 'discretionary')));
  assert.deepEqual(placed.issues, []);
  assert.equal(placed.state.bases[2], 'a9');
});

test('a lineup without nine batters is said on its entry, and a play whose batter cannot be derived says so', () => {
  const short = { ...lineup(), away: { batting: team('a').slice(0, 8), pitcher: 'ap' } };
  // Slots 1–8 bat in the first three innings; the third strikeout of the top of the third
  // is slot 9's, and the lineup has no ninth batter. The count's out still stands.
  const { state, issues } = fold(short, ...quietInnings(2), ...quietHalf());
  assert.deepEqual(issues.map(issue => ({ seq: issue.seq, message: issue.message })), [
    { seq: 1, message: 'the away lineup has 8 batters, not nine' },
    { seq: 16, message: 'no batter can be derived for away slot 9' },
  ]);
  assert.deepEqual(state.half, { inning: 3, side: 'bottom' });

  // A tenth batter is said on the lineup entry: he would never come up.
  const long = { ...lineup(), home: { batting: [...team('h'), { player: 'h10', position: 'DH' as const }], pitcher: 'h1' } };
  assert.deepEqual(fold(long).issues.map(issue => issue.message), ['the home lineup has 10 batters, not nine']);

  // An empty side: the lineup entry says so, and its plays say no batter can be derived,
  // not that no lineup entry came before them.
  const oneSideEmpty = fold({ ...lineup(), away: { batting: [], pitcher: 'ap' } }, strikeout());
  assert.deepEqual(oneSideEmpty.issues.map(issue => issue.message), [
    'the away lineup has 0 batters, not nine',
    'no batter can be derived for away slot 1',
  ]);
  assert.equal(oneSideEmpty.state.outs, 1);
});

test('a walk-off on a fly ball counts the batter\'s out that came before the run', () => {
  const { state, issues } = fold(
    lineup(),
    ...quietInnings(8),
    ...quietHalf(),
    pa('', adv('h7', 0, 3)),
    // h8's fly ball is caught, and h7 tags and scores: written batter first.
    pa('', adv('h8', 0, 'OUT'), adv('h7', 3, 4, 'discretionary')),
  );
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: 0, home: 1 });
  assert.equal(state.outs, 1);
  assert.equal(state.prompt, 'end-game');
});

test('a dropped third strike that scores the batter is no walk-off home run', () => {
  const { state } = fold(
    lineup(),
    ...quietInnings(8),
    ...quietHalf(),
    pa('', adv('h7', 0, 2)),
    // Strike three gets away; h7 scores and the ball is thrown away, h8 comes round.
    pa('ccs', adv('h8', 0, 4, 'batted'), adv('h7', 2, 4, 'defensive-miscue')),
  );
  assert.deepEqual(state.score, { away: 0, home: 1 });
  assert.equal(state.prompt, 'end-game');
});

test('a runner sent to third by the force chain and tagged out there, as the scorer\'s out, does not cancel the run', () => {
  const { state } = fold(
    lineup(),
    strikeout(),
    strikeout(),
    pa('', adv('a3', 0, 1)),
    pa('bbbb', adv('a3', 1, 2, 'forced', { origin: 'auto' })),
    // a5 doubles; a4 is sent from first to third, a3 scores from second, and a4 is tagged
    // out at third: the scorer's out, with the scorer's cause, after the run crossed.
    pa('', adv('a5', 0, 2), adv('a4', 1, 'OUT', 'discretionary'), adv('a3', 2, 4, 'forced', { origin: 'auto' })),
  );
  assert.deepEqual(state.score, { away: 1, home: 0 });
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });
});

test('an out that is refused neither ends the half nor cancels the run that crosses', () => {
  // Two out, a1 on third and no one on second. The out recorded at second is for a runner
  // who is not there: it is refused, the outs stay at two, and a1's run counts.
  const { state, issues } = fold(
    lineup(), pa('', adv('a1', 0, 3)), strikeout(), strikeout(),
    pa('', adv('a4', 0, 1), adv('a9', 2, 'OUT', 'forced'), adv('a1', 3, 4)),
  );
  assert.deepEqual(issues.map(issue => issue.message), ['a9 is not on second']);
  assert.equal(state.outs, 2);
  assert.equal(state.score.away, 1);
  assert.deepEqual(state.bases, { 1: 'a4', 2: null, 3: null });

  // One runner out twice in an entry: the second out is refused and counts for nothing.
  const twice = fold(
    lineup(), strikeout(), pa('', adv('a2', 0, 3)), pa('', adv('a3', 0, 2)),
    pa('', adv('a4', 0, 1), adv('a2', 3, 'OUT', 'forced'), adv('a2', 3, 'OUT', 'forced'), adv('a3', 2, 4)),
  );
  assert.deepEqual(twice.issues.map(issue => issue.message), ['a2 is not on third']);
  assert.equal(twice.state.outs, 2);
  assert.equal(twice.state.score.away, 1);
});

test('fenced (§4.8): batter out at first, a run across, the trailing runner tagged out at third: no run', () => {
  // One out, a1 on third and a3 on first. By rule the run counts if it crossed before the
  // tag; the entry holds no order between runners, so the fold reads the batter's out from
  // base 0 as the third and drops the run, as on a 6-4-3 double play.
  const setup = [lineup(), pa('', adv('a1', 0, 3)), strikeout(), pa('', adv('a3', 0, 1))];
  const play = pa('', adv('a4', 0, 'OUT'), adv('a1', 3, 4), adv('a3', 1, 2), adv('a3', 2, 'OUT', 'discretionary'));
  const { state, issues } = fold(...setup, play);
  assert.deepEqual(issues, []);
  assert.equal(state.score.away, 0);
  assert.deepEqual(state.half, { inning: 1, side: 'bottom' });

  // In a tie in the bottom of the ninth the walk-off is missed: the game goes to the tenth.
  const ninth = fold(
    lineup(), ...quietInnings(8), ...quietHalf(),
    pa('', adv('h7', 0, 3)), strikeout(), pa('', adv('h9', 0, 1)),
    pa('', adv('h1', 0, 'OUT'), adv('h7', 3, 4), adv('h9', 1, 2), adv('h9', 2, 'OUT', 'discretionary')),
  );
  assert.deepEqual(ninth.issues, []);
  assert.equal(ninth.state.score.home, 0);
  assert.equal(ninth.state.prompt === 'end-game', false);
  assert.deepEqual(ninth.state.half, { inning: 10, side: 'top' });
});
