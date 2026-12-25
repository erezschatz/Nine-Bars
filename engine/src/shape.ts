// The log comes back from the store as JSON and is only cast to GameEvent, so the types
// promise nothing about a stored entry. The fold asks this file first, and an entry
// without the shape its kind needs is an issue and is not applied: the reducer never
// throws (docs/SPEC.md §4, §4.8). What is checked is what the fold and the derivations
// read; the fielding credit, which nothing reads yet, is not.

import { PITCH_OUTCOMES } from './count.ts';
import type { Gesture } from './draft.ts';
import { ADVANCE_CAUSES, ADVANCE_FLAGS, ORIGINS, POSITIONS, RUNNERS, SIDES, type GameEvent } from './entries.ts';

const BASES: readonly unknown[] = [0, 1, 2, 3, 4];

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null;
const oneOf = (list: readonly unknown[], value: unknown) => list.includes(value);
const shown = (value: unknown) => JSON.stringify(value) ?? String(value);

// A place in the log is a whole number from 1 (§2.1): the first entry is seq 1, and 0 is
// what an issue reports for an entry with no place (§4.8). The fold puts entries in order
// by this test and the shape check refuses by it, so the two cannot disagree.
export function isPlace(seq: unknown): seq is number {
  return isWholeFrom(seq, 1);
}

// A whole number from `least`: a seq from 1, a shirt number from 0.
export function isWholeFrom(value: unknown, least: number): value is number {
  return Number.isInteger(value) && (value as number) >= least;
}

// Whether a stored tap is one the draft can be made of (§3.4).
export function isGesture(tap: unknown): tap is Gesture {
  if (!isObject(tap)) return false;
  const kind = tap.kind as Gesture['kind'];
  switch (kind) {
    case 'pitch':
      return oneOf(PITCH_OUTCOMES, tap.outcome);
    case 'move':
      return oneOf(RUNNERS, tap.chip) && tap.to !== 0 && oneOf(BASES, tap.to);
    case 'out':
      return oneOf(RUNNERS, tap.chip);
    default: {
      // As below: a new kind is a type error here until it is checked.
      const unknown: never = kind;
      void unknown;
      return false;
    }
  }
}

// What is wrong with the entry's shape, in a sentence, or null if nothing is. The
// phone's store asks it too, before it opens a game.
export function shapeProblem(entry: unknown): string | null {
  if (!isObject(entry)) return 'the entry is not an object';
  if (typeof entry.id !== 'string') return 'the entry has no id';
  if (!isPlace(entry.seq)) return 'the entry has no place in the log: its seq is not a whole number from 1';
  const kind = entry.kind as GameEvent['kind'];
  switch (kind) {
    case 'LINEUP':
      return teamProblem(entry.away, 'away') ?? teamProblem(entry.home, 'home');
    case 'PA':
      return advancesProblem(entry.advances, 'PA') ?? pitchesProblem(entry.pitches);
    case 'BR':
      return advancesProblem(entry.advances, 'BR');
    case 'SUB':
      if (!oneOf(SIDES, entry.side)) return `the substitution is for no side: ${shown(entry.side)}`;
      if (!Number.isInteger(entry.slot)) return 'the substitution names no batting slot';
      // No player is a change of position for whoever holds the slot (§2.1).
      if (entry.player !== undefined && typeof entry.player !== 'string') {
        return `the substitution's player is not a player id: ${shown(entry.player)}`;
      }
      // The position is all a change of position says, and the fold writes it into the lineup.
      if (!oneOf(POSITIONS, entry.position)) return `the substitution is to no position: ${shown(entry.position)}`;
      if (entry.uniform !== undefined && !isWholeFrom(entry.uniform, 0)) {
        return `the substitution's shirt number is not a whole number from 0: ${shown(entry.uniform)}`;
      }
      return null;
    case 'PITCHER':
      if (!oneOf(SIDES, entry.side)) return `the pitching change is for no side: ${shown(entry.side)}`;
      if (typeof entry.pitcher !== 'string') return 'the pitching change names no pitcher';
      return null;
    default: {
      // Every kind of GameEvent is named above, so a new kind is a type error here until
      // its shape is checked. At run time this is a stored entry of no known kind.
      const unknown: never = kind;
      return `an entry of unknown kind ${shown(unknown)}`;
    }
  }
}

function teamProblem(team: unknown, side: string): string | null {
  if (!isObject(team)) return `the lineup has no ${side} team`;
  if (typeof team.pitcher !== 'string') return `the ${side} lineup names no pitcher`;
  if (!Array.isArray(team.batting)) return `the ${side} lineup has no batting order`;
  if (!team.batting.every(slot => isObject(slot) && typeof slot.player === 'string')) {
    return `a slot of the ${side} batting order names no player`;
  }
  return null;
}

// How an issue names the chip an advance moves: a placed runner by his id, the batter,
// or a runner by the base he held when the entry began.
export function runnerName(advance: { runner?: unknown; player?: unknown }): string {
  if (typeof advance.player === 'string') return advance.player;
  if (advance.runner === 0) return 'the batter';
  return `the runner from ${['first', 'second', 'third'][(advance.runner as number) - 1]}`;
}

// A runner is named by a player id in one case only: placed by hand from base 0 in a
// baserunning entry (§2.6). There he must be named, since no base and no slot says who he
// is; anywhere else an id would be a second answer to what the fold derives (§2.2).
function advancesProblem(advances: unknown, kind: 'PA' | 'BR'): string | null {
  if (!Array.isArray(advances)) return 'the entry has no list of advances';
  for (const advance of advances) {
    if (!isObject(advance) || !oneOf(RUNNERS, advance.runner)) {
      return `an advance names no runner: ${shown(isObject(advance) ? advance.runner : advance)}`;
    }
    const placed = kind === 'BR' && advance.runner === 0;
    if (placed && typeof advance.player !== 'string') return 'a runner placed from base 0 is not named';
    if (!placed && advance.player !== undefined) {
      return `only a runner placed by hand in a baserunning entry is named: ${shown(advance.player)}`;
    }
    const whose = `the advance of ${runnerName(advance)}`;
    if (!oneOf(BASES, advance.from)) return `${whose} is from no base: ${shown(advance.from)}`;
    if (!oneOf(BASES, advance.to) && advance.to !== 'OUT') return `${whose} is to no base: ${shown(advance.to)}`;
    if (!oneOf(ADVANCE_CAUSES, advance.cause)) return `${whose} has no known cause: ${shown(advance.cause)}`;
    if (!oneOf(ORIGINS, advance.origin)) return `${whose} has no known origin: ${shown(advance.origin)}`;
    const flags = advance.flags;
    if (flags !== undefined && !(Array.isArray(flags) && flags.every(flag => oneOf(ADVANCE_FLAGS, flag)))) {
      return `${whose} has flags that are not known flags: ${shown(flags)}`;
    }
  }
  return null;
}

function pitchesProblem(pitches: unknown): string | null {
  if (!Array.isArray(pitches)) return 'the plate appearance has no list of pitches';
  const unknown = pitches.find(pitch => !isObject(pitch) || !oneOf(PITCH_OUTCOMES, pitch.outcome));
  if (unknown !== undefined) {
    return `a pitch of unknown outcome ${shown(isObject(unknown) ? unknown.outcome : unknown)}`;
  }
  return null;
}
