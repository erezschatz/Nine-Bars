// The log as the fold reads it: its order, the entries it refuses and why, the shape of
// a stored entry, and what applying one entry says. The game itself is in fold.test.ts.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, emptyGame, foldLog, type GameState } from '../src/fold.ts';
import type { GameEvent } from '../src/entries.ts';
import { adv, br, lineup, logOf, pa, place, strikeout, type Unplaced } from './build.ts';

const fold = (...entries: Unplaced<GameEvent>[]) => foldLog(logOf(...entries), emptyGame());
const noOne = { 1: null, 2: null, 3: null };

test('entries are folded in the order of their seq, not the order of the array', () => {
  const log = logOf(lineup(), pa('', adv(0, 0, 2)), pa('', adv(0, 0, 1), adv(2, 2, 3, 'discretionary')));
  assert.deepEqual(foldLog([...log].reverse(), emptyGame()), foldLog(log, emptyGame()));
});

test('applying an entry leaves the state it was given as it was', () => {
  const before: GameState = fold(lineup(), pa('', adv(0, 0, 1))).state;
  const copy = structuredClone(before);
  applyEvent(before, { ...pa('', adv(0, 0, 2), adv(1, 1, 4, 'discretionary')), id: 'n', seq: 3 });
  assert.deepEqual(before, copy);
});

test('a stored entry of unknown kind or missing fields gives an issue, and the fold goes on', () => {
  const broken = [
    { id: 'k', seq: 2, kind: 'NOTE' },
    { id: 'a', seq: 3, kind: 'PA', pitches: [] },
    { id: 'p', seq: 4, kind: 'PA', advances: [] },
    { id: 'o', seq: 5, kind: 'PA', pitches: [{ outcome: 'foul-tip' }], advances: [] },
  ] as unknown as GameEvent[];
  const { state, issues } = foldLog([...logOf(lineup()), ...broken, { ...strikeout(), id: 'z', seq: 6 }], emptyGame());
  assert.deepEqual(issues.map(issue => issue.eventId), ['k', 'a', 'p', 'o']);
  assert.equal(issues[0].message, 'an entry of unknown kind "NOTE"');
  assert.equal(state.outs, 1);
  assert.deepEqual(state.count, { balls: 0, strikes: 0 });
});

test('a stored entry of the wrong shape gives an issue, and the fold goes on', () => {
  const broken = [
    { id: 'l', seq: 2, kind: 'LINEUP', home: { batting: [], pitcher: 'h1' } },
    { id: 'n', seq: 3, kind: 'PA', pitches: [], advances: [null] },
    { id: 'r', seq: 4, kind: 'BR', timing: { pitchesThrown: 0, onPitch: false }, advances: [{ runner: 1, from: 1 }] },
    { id: 'b', seq: 5, kind: 'PA', pitches: [], advances: [{ runner: 0, from: 0, to: 5, cause: 'batted', origin: 'human' }] },
    // An advance that names its runner by a player id, as the log did before task 03.
    { id: 'i', seq: 6, kind: 'PA', pitches: [], advances: [{ runner: 'a1', from: 0, to: 1, cause: 'batted', origin: 'human' }] },
  ] as unknown as GameEvent[];
  const { state, issues } = foldLog([...logOf(lineup()), ...broken, { ...strikeout(), id: 'z', seq: 7 }], emptyGame());
  assert.deepEqual(issues, [
    { eventId: 'l', seq: 2, message: 'the lineup has no away team' },
    { eventId: 'n', seq: 3, message: 'an advance names no runner: null' },
    { eventId: 'r', seq: 4, message: 'the advance of the runner from first is to no base: undefined' },
    { eventId: 'b', seq: 5, message: 'the advance of the batter is to no base: 5' },
    { eventId: 'i', seq: 6, message: 'an advance names no runner: "a1"' },
  ]);
  assert.equal(state.outs, 1);
  assert.deepEqual(Object.keys(state.bases), ['1', '2', '3']);
});

test('a lineup entry after one with empty batting orders is still a second lineup', () => {
  const empty = { kind: 'LINEUP' as const, away: { batting: [], pitcher: 'ap' }, home: { batting: [], pitcher: 'hp' } };
  const { state, issues } = fold(empty, lineup());
  // The first is applied, with the issue that it has no batters; the second is refused.
  assert.deepEqual(issues.map(issue => issue.seq), [1, 1, 2]);
  assert.match(issues[2].message, /second lineup/);
  assert.deepEqual(state.pitcher, { away: 'ap', home: 'hp' });
  assert.deepEqual(state.lineups, { away: [], home: [] });
});

test('an entry with no place in the log is reported, and the rest are folded in seq order', () => {
  const log = [
    null,
    ...logOf(lineup()),
    undefined,
    7,
    { id: 'q', seq: 'x', kind: 'PA', pitches: [], advances: [] },
    { ...strikeout(), id: 'z', seq: 2 },
  ] as unknown as GameEvent[];
  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues, [
    { eventId: '', seq: 0, message: 'the entry is not an object' },
    { eventId: '', seq: 0, message: 'the entry is not an object' },
    { eventId: '', seq: 0, message: 'the entry is not an object' },
    { eventId: 'q', seq: 0, message: 'the entry has no place in the log: its seq is not a whole number from 1' },
  ]);
  assert.equal(state.outs, 1);

  const start = emptyGame();
  const alone = applyEvent(start, null as unknown as GameEvent);
  assert.deepEqual(alone.issues, [{ eventId: '', seq: 0, message: 'the entry is not an object' }]);
  assert.equal(alone.state, start);
});

test('an advance with no known cause, origin or flags gives an issue and its entry is not applied', () => {
  const advance = { runner: 0, from: 0, to: 1, cause: 'batted', origin: 'human' };
  const entries = [
    { id: 'c', seq: 2, kind: 'PA', pitches: [], advances: [{ ...advance, cause: undefined }] },
    { id: 'f', seq: 3, kind: 'PA', pitches: [], advances: [{ ...advance, cause: 'force' }] },
    { id: 'o', seq: 4, kind: 'PA', pitches: [], advances: [{ ...advance, origin: 'machine' }] },
    { id: 'n', seq: 5, kind: 'PA', pitches: [], advances: [{ ...advance, flags: 1 }] },
    { id: 's', seq: 6, kind: 'PA', pitches: [], advances: [{ ...advance, flags: 'hbp' }] },
  ] as unknown as GameEvent[];
  const { state, issues } = foldLog([...logOf(lineup()), ...entries], emptyGame());
  assert.deepEqual(issues.map(issue => issue.message), [
    "the advance of the batter has no known cause: undefined",
    'the advance of the batter has no known cause: "force"',
    'the advance of the batter has no known origin: "machine"',
    "the advance of the batter has flags that are not known flags: 1",
    'the advance of the batter has flags that are not known flags: "hbp"',
  ]);
  assert.deepEqual(state.bases, noOne);
});

test('a substitution or pitching change for no side is a shape issue, not a throw', () => {
  const { issues } = foldLog(
    [
      ...logOf(lineup()),
      { id: 's', seq: 2, kind: 'SUB', side: 'visitor', slot: 1, player: 'a10', position: 'DH' },
      { id: 'p', seq: 3, kind: 'PITCHER', side: 'home' },
    ] as unknown as GameEvent[],
    emptyGame(),
  );
  assert.deepEqual(issues.map(issue => issue.message), [
    'the substitution is for no side: "visitor"',
    'the pitching change names no pitcher',
  ]);
});

test('an entry delivered twice is folded once, and two entries sharing a seq are reported', () => {
  const [first, k] = logOf(lineup(), strikeout());
  const twice = foldLog([first, k, k], emptyGame());
  assert.deepEqual(twice.issues, [{ eventId: 'e2', seq: 2, message: 'the entry e2 is in the log twice' }]);
  assert.equal(twice.state.outs, 1);

  const shared = foldLog([first, k, { ...k, id: 'other' }], emptyGame());
  assert.deepEqual(shared.issues, [{ eventId: 'other', seq: 2, message: 'e2 and other share seq 2' }]);
  assert.equal(shared.state.outs, 2);
});

test('entries with no string id sharing a seq are reported for their shape, naming no one', () => {
  const noId = [
    { seq: 2, kind: 'PA', pitches: [], advances: [] },
    { seq: 2, kind: 'PA', pitches: [], advances: [] },
    { id: 5, seq: 3, kind: 'PA', pitches: [], advances: [] },
  ] as unknown as GameEvent[];
  const named = { ...strikeout(), id: 'e3', seq: 3 };
  const { issues } = foldLog([...logOf(lineup()), ...noId, named], emptyGame());
  assert.deepEqual(issues, [
    { eventId: '', seq: 2, message: 'the entry has no id' },
    { eventId: '', seq: 2, message: 'the entry has no id' },
    { eventId: '', seq: 3, message: 'the entry has no id' },
  ]);
});

test('entries with no string id are each reported for their shape, never as a repeat', () => {
  const noId = [
    { seq: 2, kind: 'PA', pitches: [], advances: [] },
    { seq: 3, kind: 'PA', pitches: [], advances: [] },
    { id: null, seq: 4, kind: 'PA', pitches: [], advances: [] },
    { id: null, seq: 5, kind: 'PA', pitches: [], advances: [] },
  ] as unknown as GameEvent[];
  const { issues } = foldLog([...logOf(lineup()), ...noId], emptyGame());
  assert.deepEqual(issues, [2, 3, 4, 5].map(seq => ({ eventId: '', seq, message: 'the entry has no id' })));
});

test('the issues of a log come back in log order, whichever step found them', () => {
  const [first, open, k] = logOf(lineup(), pa('bcf'), strikeout());
  const { issues } = foldLog([first, open, k, k], emptyGame());
  assert.deepEqual(issues.map(issue => issue.seq), [2, 3]);
  assert.match(issues[0].message, /no result/);
  assert.match(issues[1].message, /in the log twice/);
});

test('applying an entry says whether it was folded: refused or applied, with or without an issue', () => {
  const start = emptyGame();
  const lineupFolded = applyEvent(start, { ...lineup(), id: 'l', seq: 1 });
  assert.equal(lineupFolded.applied, true);
  assert.equal(applyEvent(lineupFolded.state, { ...lineup(), id: 'l2', seq: 2 }).applied, false);
  assert.equal(applyEvent(start, { ...strikeout(), id: 'k', seq: 2 }).applied, true); // with the no-lineup issue
  assert.equal(applyEvent(start, { id: 's', seq: 2, kind: 'SUB', side: 'away', slot: 1, player: 'x', position: 'DH' }).applied, false);
  assert.equal(applyEvent(start, null as unknown as GameEvent).applied, false);
});

test('a seq that is not a whole number from 1 gives the entry no place: it is reported and not folded', () => {
  const misplaced = [0, -3, 1.5].map(seq => ({ ...pa('', adv(0, 0, 1)), id: `m${seq}`, seq }));
  const { state, issues } = foldLog([...logOf(lineup()), ...misplaced] as GameEvent[], emptyGame());
  assert.deepEqual(issues, ['m0', 'm-3', 'm1.5'].map(eventId => ({
    eventId, seq: 0, message: 'the entry has no place in the log: its seq is not a whole number from 1',
  })));
  assert.deepEqual(state.bases, noOne);
});

test('a runner placed by hand is the one advance that names a player, and only in a baserunning entry', () => {
  const placed = fold(lineup(), br(0, false, place('a9', 2)));
  assert.deepEqual(placed.issues, []);
  assert.equal(placed.state.bases[2], 'a9');

  // Two placed in one entry are told apart by their ids.
  const two = fold(lineup(), br(0, false, place('a8', 1), place('a9', 2)));
  assert.deepEqual(two.issues, []);
  assert.deepEqual(two.state.bases, { 1: 'a8', 2: 'a9', 3: null });

  // In a plate appearance runner 0 is the batter, whoever is up: an id there is refused,
  // and so is one on a runner a base already names, or a placed runner with none.
  const named = { ...place('a5', 2) };
  const messages = (...entries: Unplaced<GameEvent>[]) => fold(lineup(), ...entries).issues.map(issue => issue.message);
  assert.deepEqual(messages(pa('ccc', named)), ['only a runner placed by hand in a baserunning entry is named: "a5"']);
  assert.deepEqual(messages(br(0, false, { ...named, runner: 1, from: 1 })), [
    'only a runner placed by hand in a baserunning entry is named: "a5"',
  ]);
  assert.deepEqual(messages(br(0, false, adv(0, 0, 2, 'discretionary'))), ['a runner placed from base 0 is not named']);
  assert.equal(fold(lineup(), pa('ccc', named)).state.outs, 0);
});
