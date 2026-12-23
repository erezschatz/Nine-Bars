// Turns one game's feed from MLB's stats API (`api/v1.1/game/{gamePk}/feed/live`) into a
// Nine Bars log, by hand-written rules, so a real game can be folded and set beside the
// official record (task 05). Not a test file itself, and not the import the scorer would
// use: that is not phase 1 (docs/SPEC.md §8). Only the parts of the feed read here are
// typed; anything this game does not need is not converted but listed, with the play.

import type {
  Advance,
  AdvanceCause,
  Base,
  GameEvent,
  LineupSlot,
  OUT,
  Pitch,
  Position,
  Side,
} from '../src/entries.ts';
import { countOf } from '../src/count.ts';
import { forceChain, type Bases } from '../src/force.ts';
import type { Unplaced } from './build.ts';

// ── the feed, as far as it is read ──────────────────────────────

export interface Feed {
  liveData: {
    plays: { allPlays: FeedPlay[] };
    linescore: { innings: { num: number; away: { runs?: number }; home: { runs?: number } }[]; teams: Record<Side, { runs: number }> };
    boxscore: { teams: Record<Side, FeedTeam> };
  };
}

interface FeedTeam {
  pitchers: number[]; // in the order they pitched: the first started
  players: Record<string, FeedPlayer>;
}

interface FeedPlayer {
  person: { id: number };
  jerseyNumber?: string;
  battingOrder?: string; // "300": started in slot 3; "301": the first to come into it
  allPositions?: { code: string }[];
  stats: { pitching: OfficialPitching };
}

export interface OfficialPitching {
  numberOfPitches?: number;
  battersFaced?: number;
  outs?: number;
  strikeOuts?: number;
  baseOnBalls?: number;
  hits?: number;
  runs?: number;
}

export interface FeedPlay {
  result: { eventType: string; description: string };
  about: { atBatIndex: number; halfInning: 'top' | 'bottom'; inning: number };
  matchup: { batter: { id: number }; pitcher: { id: number } };
  playEvents: FeedEvent[];
  runners: FeedRunner[];
}

interface FeedEvent {
  index: number;
  type: string; // 'pitch', 'action', 'pickoff', …
  isPitch: boolean;
  details: { eventType?: string; description?: string; call?: { code: string }; runnerGoing?: boolean };
  player?: { id: number };
  position?: { code: string };
  battingOrder?: string;
}

export interface FeedRunner {
  movement: { originBase: string | null; start: string | null; end: string | null; isOut: boolean };
  details: { eventType: string; movementReason: string | null; runner: { id: number }; playIndex: number };
}

// ── the result ──────────────────────────────────────────────────

export interface Conversion {
  log: GameEvent[];
  // One line per thing in the feed the conversion could not turn into an entry, with the
  // play it was in quoted. A play with such a thing is left out of the log whole.
  unconverted: string[];
}

export function convertGame(feed: Feed): Conversion {
  const unconverted: string[] = [];
  const lineup = lineupOf(feed.liveData.boxscore, unconverted);
  const entries: Unplaced<GameEvent>[] = [lineup];
  const sideOf = sideFinder(feed.liveData.boxscore);
  let bases: Bases = emptyBases();
  let half = '';

  for (const play of feed.liveData.plays.allPlays) {
    const thisHalf = `${play.about.halfInning} ${play.about.inning}`;
    if (thisHalf !== half) bases = emptyBases();
    half = thisHalf;
    const before = { ...bases };
    const converted = convertPlay(play, sideOf, bases);
    if (typeof converted === 'string') {
      // Left out of the log, but its runners moved all the same: the next play's force
      // chain is asked against the bases as MLB has them.
      bases = before;
      moveRunners(bases, play.runners);
      unconverted.push(`${converted}: "${play.result.description}"`);
      continue;
    }
    entries.push(...converted);
  }
  return {
    log: entries.map((entry, i) => ({ ...entry, id: `mlb${i + 1}`, seq: i + 1 }) as GameEvent),
    unconverted,
  };
}

// The starting nine of each side: the players whose batting order ends in 00, at the
// first position they played, and the first pitcher listed.
function lineupOf(boxscore: Feed['liveData']['boxscore'], unconverted: string[]): Unplaced<GameEvent> {
  const team = (side: Side) => {
    const starters = Object.values(boxscore.teams[side].players)
      .filter(player => player.battingOrder?.endsWith('00'))
      .sort((a, b) => Number(a.battingOrder) - Number(b.battingOrder));
    const batting: LineupSlot[] = [];
    for (const player of starters) {
      const code = player.allPositions?.[0]?.code;
      const position = positionOf(code);
      if (position === null) unconverted.push(`the ${side} lineup: ${player.person.id} starts at position code ${code}`);
      batting.push({
        player: String(player.person.id),
        position: position ?? 'DH',
        ...(player.jerseyNumber ? { uniform: Number(player.jerseyNumber) } : {}),
      });
    }
    return { batting, pitcher: String(boxscore.teams[side].pitchers[0]) };
  };
  return { kind: 'LINEUP', away: team('away'), home: team('home') };
}

function sideFinder(boxscore: Feed['liveData']['boxscore']): (player: number) => Side {
  return player => (`ID${player}` in boxscore.teams.away.players ? 'away' : 'home');
}

// MLB's position codes: 1–9 as on paper, 10 the DH, 11 a pinch hitter, 12 a pinch runner.
// Nine Bars has no position for the last two (docs/SPEC.md §2.1); a pinch hitter is given
// the DH's, as the tests' `sub` does, since nothing in the fold reads it.
function positionOf(code: string | undefined): Position | null {
  const n = Number(code);
  if (n >= 1 && n <= 9) return n as Position;
  if (n === 10 || n === 11 || n === 12) return 'DH';
  return null;
}

// ── one plate appearance ────────────────────────────────────────

// The entries one of MLB's plays becomes, in the order the log holds them: changes of
// player and baserunning in the order they happened, then the plate appearance. Or a
// line naming what could not be converted.
function convertPlay(play: FeedPlay, sideOf: (player: number) => Side, bases: Bases): Unplaced<GameEvent>[] | string {
  const entries: Unplaced<GameEvent>[] = [];
  const pitches: Pitch[] = [];
  const last = play.playEvents[play.playEvents.length - 1];

  // Every runner movement of the play is taken into one entry or another, or the play is
  // not converted: none is dropped unsaid.
  const moving = (event: FeedEvent) => play.runners.filter(runner => runner.details.playIndex === event.index);
  let taken = 0;
  for (const event of play.playEvents) {
    if (!event.isPitch || event === last) taken += moving(event).length;
  }
  if (taken !== play.runners.length) return 'a runner moving on a pitch in the middle of a plate appearance';

  for (const event of play.playEvents) {
    if (event.isPitch) {
      const pitch = pitchOf(event, pitches);
      if (typeof pitch === 'string') return pitch;
      if (pitch !== null) pitches.push(pitch);
      continue;
    }
    const kind = event.details.eventType ?? event.type;
    const moved = moving(event);
    const isChange = kind === 'pitching_substitution' || SUBSTITUTIONS.has(kind);
    if (isChange && moved.length > 0) return `a runner moving on the event ${kind}`;
    if (kind === 'pitching_substitution') {
      if (pitches.length > 0) return 'a pitching change in the middle of a plate appearance';
      if (event.player === undefined) return 'a pitching change that names no pitcher';
      entries.push({ kind: 'PITCHER', side: sideOf(event.player.id), pitcher: String(event.player.id) });
    } else if (SUBSTITUTIONS.has(kind)) {
      if (pitches.length > 0) return 'a substitution in the middle of a plate appearance';
      const sub = substitutionOf(event, kind, sideOf);
      if (typeof sub === 'string') return sub;
      entries.push(sub);
    } else if (moved.length > 0) {
      const runningPlay = baserunningOf(event, kind, moved, play.playEvents, pitches.length, bases);
      if (typeof runningPlay === 'string') return runningPlay;
      entries.push(runningPlay);
    } else if (!NOT_ENTRIES.has(kind)) {
      return `an event of kind ${kind}`;
    }
  }

  if (last === undefined || !last.isPitch) return 'a play that does not end on a pitch';
  const atBat = moving(last);
  const advances = plateAppearanceAdvances(play.result.eventType, atBat, bases);
  if (typeof advances === 'string') return advances;
  entries.push({ kind: 'PA', pitches, advances });
  return entries;
}

const SUBSTITUTIONS = new Set(['offensive_substitution', 'defensive_substitution', 'defensive_switch']);

// Events that move no chip and change no player, so are no entry: a pickoff throw that
// retires no one is not one either (docs/SPEC.md §2.4).
const NOT_ENTRIES = new Set(['batter_timeout', 'mound_visit', 'game_advisory', 'pickoff']);

// A pitch the batter put in play, and the pitch that hit him, have no outcome of their
// own in Nine Bars: the batter's advance says what happened (docs/SPEC.md §2.3, §2.7).
export const NO_OUTCOME = new Set(['X', 'D', 'E', 'H']);

function pitchOf(event: FeedEvent, before: Pitch[]): Pitch | null | string {
  const code = event.details.call?.code ?? '';
  switch (code) {
    case 'B':
    case '*B':
      return { outcome: 'ball' };
    case 'C':
      return { outcome: 'called' };
    case 'S':
    case 'T': // a foul tip is a swinging strike, and can be the third
      return { outcome: 'swing' };
    case 'F':
      return { outcome: 'foul' };
    case 'L': {
      // A foul bunt is a strike even with two: the third is a strikeout.
      return countOf(before).strikes === 2 ? 'a foul bunt for the third strike' : { outcome: 'foul' };
    }
    default:
      return NO_OUTCOME.has(code) ? null : `a pitch with the call ${code}`;
  }
}

function substitutionOf(event: FeedEvent, kind: string, sideOf: (player: number) => Side): Unplaced<GameEvent> | string {
  const slot = Math.floor(Number(event.battingOrder) / 100);
  const position = positionOf(event.position?.code);
  if (!(slot >= 1 && slot <= 9) || position === null || event.player === undefined) {
    return `a ${kind} with no player, batting slot or position`;
  }
  const side = sideOf(event.player.id);
  // A defensive switch moves the slot's own player: a substitution that names no one.
  if (kind === 'defensive_switch') return { kind: 'SUB', side, slot, position };
  return { kind: 'SUB', side, slot, player: String(event.player.id), position };
}

// A runner retired or moved between pitches or on one, in the middle of a plate
// appearance. MLB marks the pitch a runner went on (`runnerGoing`); the event follows it.
function baserunningOf(
  event: FeedEvent,
  kind: string,
  moved: FeedRunner[],
  events: FeedEvent[],
  pitchesSoFar: number,
  bases: Bases,
): Unplaced<GameEvent> | string {
  const advances: Advance[] = [];
  for (const runner of moved) {
    const advance = runnerAdvance(runner, null);
    if (typeof advance === 'string') return advance;
    advances.push(advance);
  }
  const previous = events[events.indexOf(event) - 1];
  const onPitch = previous?.isPitch === true && previous.details.runnerGoing === true;
  moveRunners(bases, moved);
  // On the pitch: during the one just thrown, so the pitches complete before it began.
  return { kind: 'BR', timing: { pitchesThrown: onPitch ? pitchesSoFar - 1 : pitchesSoFar, onPitch }, advances };
}

// ── the advances ────────────────────────────────────────────────

// What the batter did, by MLB's name for the play's result, as the scorer would tap it.
// The count gives a strikeout and a walk (docs/SPEC.md §2.7): no batter advance is written.
const BATTER: Record<string, { cause: AdvanceCause; hbp?: true } | 'count'> = {
  single: { cause: 'batted' },
  double: { cause: 'batted' },
  triple: { cause: 'batted' },
  home_run: { cause: 'batted' },
  field_out: { cause: 'batted' },
  grounded_into_double_play: { cause: 'batted' },
  field_error: { cause: 'error' },
  fielders_choice: { cause: 'fielderschoice' },
  force_out: { cause: 'fielderschoice' }, // he reached, and a runner ahead of him was forced
  hit_by_pitch: { cause: 'forced', hbp: true },
  strikeout: 'count',
  walk: 'count',
};

function plateAppearanceAdvances(eventType: string, moved: FeedRunner[], bases: Bases): Advance[] | string {
  const batter = BATTER[eventType];
  if (batter === undefined) return `a plate appearance ending in ${eventType}`;
  const batterRuns = moved.filter(runner => runner.movement.originBase === null);
  const others = moved.filter(runner => runner.movement.originBase !== null);

  // A strikeout or a walk: the count puts him out or on first, and no batter advance is
  // written. One that ends anywhere else (a dropped third strike) is not converted.
  if (batter === 'count') {
    const counted = eventType === 'strikeout' ? batterRuns[0]?.movement.isOut : batterRuns[0]?.movement.end === '1B';
    if (batterRuns.length !== 1 || !counted) return `a ${eventType} that the count alone does not give`;
  }

  const advances: Advance[] = [];
  if (batter !== 'count') {
    for (const [i, runner] of batterRuns.entries()) {
      const advance = runnerAdvance(runner, i === 0 ? batter.cause : null);
      if (typeof advance === 'string') return advance;
      if (i === 0 && batter.hbp) advance.flags = ['hbp'];
      advances.push(advance);
    }
  }

  // Where the batter lands, after the outs on the play: the base the force chain runs
  // from (docs/SPEC.md §4.4). An advance the chain would make is the draft's, `auto`,
  // unless MLB gives it a cause of its own: a runner forced to second and safe there on
  // an error keeps the error.
  const landing = batterLanding(eventType, batterRuns);
  const chain = landing === null ? [] : forceChain(afterOuts(bases, others), landing);
  for (const runner of others) {
    const advance = runnerAdvance(runner, null);
    if (typeof advance === 'string') return advance;
    const forced = chain.find(f => f.runner === advance.runner && f.from === advance.from && f.to === advance.to);
    advances.push(forced && advance.cause === 'discretionary' ? forced : advance);
  }
  moveRunners(bases, moved);
  return advances;
}

function batterLanding(eventType: string, batterRuns: FeedRunner[]): Base | null {
  if (eventType === 'walk') return 1;
  const first = batterRuns[0];
  if (first === undefined || first.movement.isOut) return null;
  return baseOf(first.movement.end);
}

// One of MLB's runner movements as an advance. `batterCause` is given for the batter's
// first step, whose cause is the play's result; every other step's is read from MLB's
// reason for the move.
function runnerAdvance(runner: FeedRunner, batterCause: AdvanceCause | null): Advance | string {
  const { originBase, start, end, isOut } = runner.movement;
  const from = baseOf(start) ?? 0;
  const to: Base | OUT = isOut ? 'OUT' : (baseOf(end) ?? 0);
  const cause = batterCause ?? causeOf(runner);
  if (cause === null) {
    return `a runner's move for the reason ${runner.details.movementReason} (${runner.details.eventType})`;
  }
  return { runner: (baseOf(originBase) ?? 0) as Advance['runner'], from, to, cause, origin: 'human' };
}

// MLB's reason for a runner's move, as a Nine Bars cause. "On the play", "on the throw"
// and a force MLB names where the batter was out (no force in Nine Bars, §4.4) are all
// the scorer's own tap: `discretionary`.
function causeOf(runner: FeedRunner): AdvanceCause | null {
  const { movementReason, eventType } = runner.details;
  if (eventType === 'error') return 'error';
  switch (movementReason) {
    case 'r_force_out':
      return 'forced';
    case 'r_caught_stealing_2b':
    case 'r_caught_stealing_3b':
    case 'r_caught_stealing_home':
      return 'caught';
    case 'r_adv_force':
    case 'r_adv_play':
    case 'r_adv_throw':
      // MLB also writes `r_adv_play` for a wild pitch, a passed ball and a balk, which
      // are not the runner's own doing. Only a move on a plate appearance's result is.
      return eventType in BATTER ? 'discretionary' : null;
    default:
      return null;
  }
}

function baseOf(name: string | null): Base | null {
  switch (name) {
    case '1B':
      return 1;
    case '2B':
      return 2;
    case '3B':
      return 3;
    case 'score':
      return 4;
    default:
      return null;
  }
}

// Which bases MLB has a runner on, read from its own runner movements and nothing of the
// fold, so the force chain the conversion asks is not the engine's answer to itself. The
// chain does not need to know who he is, so every runner is the same mark.
const RUNNER = 'runner';

export function emptyBases(): Bases {
  return { 1: null, 2: null, 3: null };
}

function onBase(name: string | null): 1 | 2 | 3 | null {
  const base = baseOf(name);
  return base === 1 || base === 2 || base === 3 ? base : null;
}

// The bases as they stand once the play's outs are made.
function afterOuts(bases: Bases, moved: FeedRunner[]): Bases {
  const left = { ...bases };
  for (const runner of moved) {
    const start = onBase(runner.movement.start);
    if (runner.movement.isOut && start !== null) left[start] = null;
  }
  return left;
}

// A base has a runner after a play when more came to it than left it, whoever they were.
// Counted so, neither the order MLB lists the movements in, nor a move it splits in two
// (a single, then second on the throw), nor a pinch runner leaves anyone behind.
export function moveRunners(bases: Bases, moved: FeedRunner[]): void {
  for (const base of [1, 2, 3] as const) {
    let runners = bases[base] === null ? 0 : 1;
    for (const { movement } of moved) {
      if (onBase(movement.start) === base) runners -= 1;
      if (!movement.isOut && onBase(movement.end) === base) runners += 1;
    }
    bases[base] = runners > 0 ? RUNNER : null;
  }
}
