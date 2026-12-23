// A real game through the engine (task 05): one official MLB play-by-play, as MLB's API
// returns it, converted into a log by engine/test/mlb.ts and folded. The fold is set
// beside the official record: the line score, who batted and pitched in each plate
// appearance, and each pitcher's line. The feed is MLB's data and is not in the
// repository: `pnpm fetch:game` downloads it, and without it these tests are skipped.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { emptyGame, foldEach, foldLog } from '../src/fold.ts';
import type { Bases } from '../src/force.ts';
import { pitchingTally } from '../src/pitching.ts';
import { playsOf } from '../src/plays.ts';
import { NO_OUTCOME, convertGame, emptyBases, moveRunners, type Feed, type FeedRunner } from './mlb.ts';

// Rays at Royals, 1 July 2026, gamePk 824094: Tampa Bay won 4-0 in nine innings.
const file = new URL('./mlb-824094.json', import.meta.url);
const skip = existsSync(file) ? false : 'the MLB game feed is not here; `pnpm fetch:game` downloads it';

// What is read in its place where the feed is missing, so the file still loads.
const noGame: Feed = {
  liveData: {
    plays: { allPlays: [] },
    linescore: { innings: [], teams: { away: { runs: 0 }, home: { runs: 0 } } },
    boxscore: { teams: { away: { pitchers: [], players: {} }, home: { pitchers: [], players: {} } } },
  },
};
const feed: Feed = skip ? noGame : JSON.parse(readFileSync(file, 'utf8'));
const { log, unconverted } = convertGame(feed);

interface LineRow {
  inning: number;
  away?: number;
  home?: number; // absent for a half not played
}

function officialLine(): LineRow[] {
  return feed.liveData.linescore.innings.map(inning => ({
    inning: inning.num,
    ...(inning.away.runs !== undefined ? { away: inning.away.runs } : {}),
    ...(inning.home.runs !== undefined ? { home: inning.home.runs } : {}),
  }));
}

// The runs of each half the fold played, credited to the half the entry was folded in.
function foldedLine(): LineRow[] {
  const rows: LineRow[] = [];
  for (const { entry, before, result } of foldEach(log, emptyGame()).folded) {
    if (!result.applied || (entry.kind !== 'PA' && entry.kind !== 'BR')) continue;
    const { inning, side } = before.half;
    if (rows[inning - 1] === undefined) rows[inning - 1] = { inning };
    const row = rows[inning - 1];
    const team = side === 'top' ? 'away' : 'home';
    row[team] = (row[team] ?? 0) + result.scored.length;
  }
  return rows;
}

test('every play of the game converts into entries', { skip }, () => {
  assert.deepEqual(unconverted, []);
});

test('the folded line score is the official one', { skip }, () => {
  assert.deepEqual(foldedLine(), officialLine());
});

test('the folded game ends where the official one did, with no issue', { skip }, () => {
  const { state, issues } = foldLog(log, emptyGame());
  assert.deepEqual(issues, []);
  assert.deepEqual(state.score, { away: feed.liveData.linescore.teams.away.runs, home: feed.liveData.linescore.teams.home.runs });
  assert.deepEqual(state.score, { away: 4, home: 0 });
  assert.equal(state.prompt, 'end-game');
  assert.deepEqual(state.half, { inning: 9, side: 'bottom' });
});

test('each plate appearance has the batter and the pitcher MLB names for it', { skip }, () => {
  const derived = playsOf(log, emptyGame()).map(play => [play.batter, play.pitcher]);
  const official = feed.liveData.plays.allPlays.map(play => [String(play.matchup.batter.id), String(play.matchup.pitcher.id)]);
  assert.deepEqual(derived, official);
});

// The one place the fold and the official record part: a pitch put in play, or one that
// hits the batter, has no outcome in Nine Bars (docs/SPEC.md §2.3), so it is in no entry
// and no pitcher's count. Everything else in each line is the official number.
test('each pitcher has his official line, less the pitches no Nine Bars outcome names', { skip }, () => {
  const tally = pitchingTally(log, emptyGame());
  const unnamed = new Map<string, number>();
  for (const play of feed.liveData.plays.allPlays) {
    const pitcher = String(play.matchup.pitcher.id);
    const count = play.playEvents.filter(event => event.isPitch && NO_OUTCOME.has(event.details.call?.code ?? '')).length;
    unnamed.set(pitcher, (unnamed.get(pitcher) ?? 0) + count);
  }
  let missing = 0;
  for (const side of ['away', 'home'] as const) {
    const team = feed.liveData.boxscore.teams[side];
    for (const id of team.pitchers) {
      const official = team.players[`ID${id}`].stats.pitching;
      const short = unnamed.get(String(id)) ?? 0;
      missing += short;
      assert.deepEqual(tally[String(id)], {
        pitches: (official.numberOfPitches ?? 0) - short,
        battersFaced: official.battersFaced,
        outs: official.outs,
        strikeouts: official.strikeOuts,
        walks: official.baseOnBalls,
        hits: official.hits,
        runs: official.runs,
      });
    }
  }
  assert.equal(missing, 52); // 51 balls in play and one hit batter, of 247 pitches
  assert.equal(Object.keys(tally).length, 7);
});

// A runner movement the conversion has no rule for is never dropped unsaid: its play is
// left out, and listed. Each case is one real play of the game with a movement added.
function withMovement(atBat: number, playIndex: number, eventType = 'wild_pitch', movementReason = 'r_adv_play'): Feed {
  const altered: Feed = structuredClone(feed);
  const play = altered.liveData.plays.allPlays[atBat];
  play.runners.push({
    movement: { originBase: '1B', start: '1B', end: '2B', isOut: false },
    details: { eventType, movementReason, runner: { id: 1 }, playIndex },
  });
  return altered;
}

test('a runner moving on a change of player or on a pitch mid plate appearance is listed, and its play left out', { skip }, () => {
  // Play 46: the pitching change (event 0), the pinch hitter (1), a ball (2), in play (3).
  // Play 49: the defensive switch (0), the pitching change (1), in play (2).
  const cases: [number, number, string][] = [
    [46, 0, 'a runner moving on the event pitching_substitution'],
    [46, 1, 'a runner moving on the event offensive_substitution'],
    [49, 0, 'a runner moving on the event defensive_switch'],
    [46, 2, 'a runner moving on a pitch in the middle of a plate appearance'],
  ];
  for (const [atBat, playIndex, line] of cases) {
    const converted = convertGame(withMovement(atBat, playIndex));
    assert.deepEqual(converted.unconverted, [`${line}: "${feed.liveData.plays.allPlays[atBat].result.description}"`]);
    assert.equal(converted.log.filter(entry => entry.kind === 'PA').length, 69);
  }
});

test('a runner moving on an event between pitches is a baserunning entry', { skip }, () => {
  // Play 50 has a pickoff throw at event 3, after three pitches: here, thrown away.
  const altered = withMovement(50, 3, 'error');
  const converted = convertGame(altered);
  assert.deepEqual(converted.unconverted, []);
  const running = converted.log.filter(entry => entry.kind === 'BR');
  assert.equal(running.length, 3);
  assert.deepEqual(running.map(entry => entry.kind === 'BR' && entry.timing), [
    { pitchesThrown: 1, onPitch: true },
    { pitchesThrown: 0, onPitch: true },
    { pitchesThrown: 3, onPitch: false },
  ]);
  assert.deepEqual(running[2].kind === 'BR' && running[2].advances, [{ runner: 1, from: 1, to: 2, cause: 'error', origin: 'human' }]);
});

test('a wild pitch, a passed ball, a balk and a steal are listed, never given a cause unsaid', { skip }, () => {
  const last = feed.liveData.plays.allPlays[50].playEvents.length - 1;
  const cases: [string, string][] = [
    ['wild_pitch', 'r_adv_play'],
    ['passed_ball', 'r_adv_play'],
    ['balk', 'r_adv_play'],
    ['stolen_base_2b', 'r_stolen_base_2b'],
  ];
  for (const [eventType, reason] of cases) {
    for (const playIndex of [3, last]) { // between pitches, and on the last pitch
      const { unconverted } = convertGame(withMovement(50, playIndex, eventType, reason));
      const description = feed.liveData.plays.allPlays[50].result.description;
      assert.deepEqual(unconverted, [`a runner's move for the reason ${reason} (${eventType}): "${description}"`]);
    }
  }
});

test('a play left out still moves the runners the next plays are read against', { skip }, () => {
  // Play 58 walks Loftin; play 60 is a single that forces him to second.
  const walk: Feed = structuredClone(feed);
  walk.liveData.plays.allPlays[58].result.eventType = 'unknown';
  const afterWalk = convertGame(walk);
  assert.equal(afterWalk.unconverted.length, 1);
  const single = afterWalk.log.filter(entry => entry.kind === 'PA')[59]; // play 60, one play missing
  assert.deepEqual(single.kind === 'PA' && single.advances[1], { runner: 1, from: 1, to: 2, cause: 'forced', origin: 'auto' });

  // Play 26: Simpson is caught stealing, then Walls doubles. Play 27 is made a double
  // that forces Walls to third: he is on second, and the caught stealing was not lost.
  const double: Feed = structuredClone(feed);
  const { allPlays } = double.liveData.plays;
  allPlays[26].result.eventType = 'unknown';
  const next = allPlays[27];
  const playIndex = next.playEvents.length - 1;
  next.result.eventType = 'double';
  next.runners = [movement(680700, null, '2B'), movement(670764, '2B', '3B')];
  for (const runner of next.runners) runner.details.playIndex = playIndex;
  next.runners[1].details.movementReason = 'r_adv_force';
  const afterDouble = convertGame(double);
  assert.equal(afterDouble.unconverted.length, 1);
  const forced = afterDouble.log.filter(entry => entry.kind === 'PA')[26]; // play 27
  assert.deepEqual(forced.kind === 'PA' && forced.advances[1], { runner: 2, from: 2, to: 3, cause: 'forced', origin: 'auto' });
});

// Which bases the conversion has a runner on, which the force chain is asked against.
function movement(id: number, start: string | null, end: string | null, isOut = false): FeedRunner {
  return {
    movement: { originBase: start, start, end, isOut },
    details: { eventType: 'single', movementReason: null, runner: { id }, playIndex: 0 },
  };
}

function taken(bases: Bases): number[] {
  return ([1, 2, 3] as const).filter(base => bases[base] !== null);
}

test('a runner who moves twice in one play stands on the last base only', () => {
  const batter = emptyBases();
  moveRunners(batter, [movement(7, null, '1B'), movement(7, '1B', '2B')]); // a single, then second on the throw
  assert.deepEqual(taken(batter), [2]);

  const runner = { ...emptyBases(), 1: 'a' };
  moveRunners(runner, [movement(5, '1B', '2B'), movement(5, '2B', '3B')]);
  assert.deepEqual(taken(runner), [3]);

  const mixed = { 1: 'a', 2: 'b', 3: 'c' };
  moveRunners(mixed, [movement(3, '3B', 'score'), movement(2, '2B', null, true), movement(1, '1B', '2B'), movement(9, null, '1B')]);
  assert.deepEqual(taken(mixed), [1, 2]); // a run, an out, a one-base move, the batter on
});

test('after a runner moved twice, a single moves the one left alone on second at the scorer\'s cause', { skip }, () => {
  // Play 56 (top 8): Mullins singles and takes second on the throw. Play 57, a
  // strikeout, is made a single on which Mullins, alone on second, goes to third.
  const altered: Feed = structuredClone(feed);
  const next = altered.liveData.plays.allPlays[57];
  next.result.eventType = 'single';
  next.runners = [
    { ...movement(670764, null, '1B'), details: { eventType: 'single', movementReason: null, runner: { id: 670764 }, playIndex: next.playEvents.length - 1 } },
    { ...movement(656775, '2B', '3B'), details: { eventType: 'single', movementReason: 'r_adv_play', runner: { id: 656775 }, playIndex: next.playEvents.length - 1 } },
  ];
  next.playEvents = next.playEvents.slice(0, -1).concat({ ...next.playEvents[next.playEvents.length - 1], details: { call: { code: 'D' } } });
  const converted = convertGame(altered);
  assert.deepEqual(converted.unconverted, []);
  const pas = converted.log.filter(entry => entry.kind === 'PA');
  assert.deepEqual(pas[57].kind === 'PA' && pas[57].advances, [
    { runner: 0, from: 0, to: 1, cause: 'batted', origin: 'human' },
    { runner: 2, from: 2, to: 3, cause: 'discretionary', origin: 'human' },
  ]);
  assert.deepEqual(pas[56].kind === 'PA' && pas[56].advances, [
    { runner: 0, from: 0, to: 1, cause: 'batted', origin: 'human' },
    { runner: 0, from: 1, to: 2, cause: 'discretionary', origin: 'human' },
    { runner: 2, from: 2, to: 4, cause: 'discretionary', origin: 'human' },
  ]);
});

test('a pinch runner takes the base, and leaves no one behind when he moves', { skip }, () => {
  // Play 58 walks Loftin. A pinch runner comes in for him before play 59, a ground out
  // that takes him to second; play 60 is a single on which he goes to third.
  const pinchRunner = 1;
  const played = (firstPlay: string) => {
    const altered: Feed = structuredClone(feed);
    const { allPlays } = altered.liveData.plays;
    const [before, single] = [allPlays[59], allPlays[60]];
    altered.liveData.boxscore.teams.home.players[`ID${pinchRunner}`] = { person: { id: pinchRunner }, stats: { pitching: {} } };
    // In the place of the mound visit that opens play 59.
    before.playEvents[0] = {
      index: 0, type: 'action', isPitch: false, details: { eventType: 'offensive_substitution' },
      player: { id: pinchRunner }, position: { code: '12' }, battingOrder: '701',
    };
    before.result.eventType = firstPlay;
    const onOut = movement(pinchRunner, '1B', '2B');
    onOut.details = { ...onOut.details, eventType: 'field_out', movementReason: 'r_adv_play', playIndex: before.playEvents.length - 1 };
    before.runners.push(onOut);
    const onSingle = movement(pinchRunner, '2B', '3B');
    onSingle.details = { ...onSingle.details, movementReason: 'r_adv_play', playIndex: single.playEvents.length - 1 };
    single.runners = [single.runners[0], onSingle];
    return convertGame(altered);
  };

  const third = { runner: 2, from: 2, to: 3, cause: 'discretionary', origin: 'human' };
  const converted = played('field_out');
  assert.deepEqual(converted.unconverted, []);
  const single = converted.log.filter(entry => entry.kind === 'PA')[60];
  assert.deepEqual(single.kind === 'PA' && single.advances[1], third);
  const out = converted.log.filter(entry => entry.kind === 'PA')[59];
  assert.deepEqual(out.kind === 'PA' && out.advances[1], { runner: 1, from: 1, to: 2, cause: 'discretionary', origin: 'human' });

  const leftOut = played('unknown'); // the play he comes in on is itself left out
  assert.equal(leftOut.unconverted.length, 1);
  const after = leftOut.log.filter(entry => entry.kind === 'PA')[59];
  assert.deepEqual(after.kind === 'PA' && after.advances[1], third);
});
