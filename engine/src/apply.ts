// Applying one play, a plate appearance or a baserunning entry, to the state
// (docs/SPEC.md §4.8). The steps, in order: what the count gives the batter, which runs
// count, the advances lead runner first, then the end of the plate appearance, the half
// and the game.

import { countEnds, countOf } from './count.ts';
import { batterAdvances, deriveResult, hitType } from './derive.ts';
import type { Advance, BaserunningEvent, PlateAppearanceEvent, PlayerId } from './entries.ts';
import { runnerName } from './shape.ts';
import { REGULATION_INNINGS, battingSide, batterUp, copyState, lineupFolded, namedBatter, slotAfter } from './state.ts';
import type { GameState, HalfInning, Report } from './state.ts';

// What a play did, beside the state it leaves: the tallies read these (§4.2), so they
// count the same outs and runs the fold applied.
export interface PlayDone {
  state: GameState;
  outs: number; // the outs the entry made
  scored: (PlayerId | null)[]; // one per run that counted: who scored it, null where no batter could be derived
}

// A chip the entry can move. An advance names its chip by the base it held when the entry
// began (§2.2); a runner placed by hand is named by his id, since no base names him.
type ChipKey = string;

function chipOf(advance: Advance): ChipKey {
  return advance.player === undefined ? String(advance.runner) : `placed ${advance.player}`;
}

export function applyPlay(before: GameState, event: PlateAppearanceEvent | BaserunningEvent, issue: Report): PlayDone {
  const state = copyState(before);
  const side = battingSide(state.half);
  // A player already on a base cannot also be placed: he would be two chips. His placed
  // advances are refused, once said, and he stays where he is.
  const refusedPlacings = new Set<PlayerId>();
  const advances = event.advances.filter(advance => {
    if (advance.player === undefined) return true;
    const held = ([1, 2, 3] as const).find(base => state.bases[base] === advance.player);
    if (held === undefined) return true;
    if (!refusedPlacings.has(advance.player)) issue(`${advance.player} is placed, but is already ${placeName(held)}`);
    refusedPlacings.add(advance.player);
    return false;
  });

  // Who each chip is. This is the one place a play meets a player id: the runners are
  // whoever holds the bases now, and the batter is whoever is up now, so a lineup entry
  // amended or a substitution added earlier in the log changes who these are and nothing
  // in the play.
  const who = new Map<ChipKey, PlayerId | null>();
  const where = new Map<ChipKey, 1 | 2 | 3>();
  for (const base of [1, 2, 3] as const) {
    const runner = state.bases[base];
    if (runner === null) continue;
    who.set(String(base), runner);
    where.set(String(base), base);
  }
  for (const advance of advances) {
    if (advance.player === undefined || who.has(chipOf(advance))) continue;
    who.set(chipOf(advance), advance.player);
    // The one id a play stores is checked against the lineup as it stands, so it cannot
    // go stale unseen when the lineup entry is amended. He is placed all the same.
    if (!state.lineups[side].some(slot => slot.player === advance.player)) {
      issue(`${advance.player} is placed on base, but is not in the ${side} lineup`);
    }
  }

  let appearanceEnded = false;
  let homeRun = false;
  if (event.kind === 'PA') {
    const batter = batterUp(state);
    if (batter === null && lineupFolded(state)) {
      issue(`no batter can be derived for ${side} slot ${state.battingSlot[side]}`);
    }
    // A batter who is already a chip on the bases (placed there by hand) cannot be a
    // second one: he is said here, and `namedBatter` gives no one for him.
    const held = ([1, 2, 3] as const).find(base => batter !== null && state.bases[base] === batter);
    if (held !== undefined) issue(`${batter} is at bat, but is already ${placeName(held)}`);
    // A batter no one can name still makes his out and scores his run, as the entry
    // says; he is put on no base, since a base holds a player.
    who.set('0', namedBatter(state));
    homeRun = hitType(event) === 4;
    if (batterAdvances(advances).length > 0) {
      // An explicit batter advance overrides what the count would give (§2.7).
      appearanceEnded = true;
      // It ends the plate appearance whatever its cause; one whose cause names no result
      // is said here, since no tally can credit it (§4.2).
      if (deriveResult(event) === null) {
        const cause = batterAdvances(advances)[0].cause;
        issue(`the plate appearance ended with no result: the batter's advance has cause ${cause}, which names none`);
      }
    } else if (countEnds(event.pitches) === 'strikeout') {
      appearanceEnded = true;
      advances.push(countAward('OUT'));
    } else if (countEnds(event.pitches) === 'walk') {
      appearanceEnded = true;
      advances.push(countAward(1));
    } else {
      issue('the plate appearance has no result: no batter advance, and the count ends nothing');
    }
  }

  // Whether the entry's runs count reads only the outs that happen: an out refused
  // (its runner is not on its base) neither ends the half nor cancels a run.
  const playable = playableAdvances(leadRunnerFirst(advances), who, where, issue);
  const outsBefore: number = state.outs;
  const outsInEntry = playable.filter(advance => advance.to === 'OUT').length;
  const runsCount = outsBefore + outsInEntry < 3 || !thirdOutStopsRuns(playable);

  let outs = outsBefore;
  let walkOff = false;
  const scored: (PlayerId | null)[] = [];
  const out = new Set<ChipKey>();
  const crossed = new Set<ChipKey>();
  for (const advance of playable) {
    // After the winning run only the batter's out before first still happens: it came
    // before the run, as on a fly ball caught with the runner tagging from third.
    if (walkOff && !homeRun && !(advance.from === 0 && advance.to === 'OUT')) continue;
    const chip = chipOf(advance);
    if (advance.to === 'OUT') {
      where.delete(chip);
      out.add(chip);
      outs += 1;
      if (outs > 3) issue(`${runnerName(advance)} is put out after the third out of the half`);
    } else if (advance.to === 4) {
      where.delete(chip);
      crossed.add(chip);
      if (!runsCount) continue;
      state.score[side] += 1;
      scored.push(who.get(chip) ?? null);
      // The winning run ends the game: later advances on the play do not happen,
      // except on a home run, where every runner scores (§4.8).
      if (isWalkOff(state)) walkOff = true;
    } else if (advance.to === 0) {
      issue(`${runnerName(advance)} cannot be sent back to base 0`);
    } else {
      // Moved to the end, so `where` lists chips in the order they reached their base: of
      // two chips left on one base, the one that arrived last holds it.
      where.delete(chip);
      where.set(chip, advance.to);
    }
  }

  // Two chips on one base, and a runner who passed the one ahead of him, are said by chip
  // (§5.1), as the scorer sees them on the board. The entry is applied as written: the
  // chip that arrived last holds the base, and the queue shows the entry to correct. Once
  // the half is over no one holds a base, so only a run can still be out of order.
  const halfOver = outs >= 3;
  const holder = new Map<1 | 2 | 3, ChipKey>();
  for (const [chip, base] of where) {
    const there = holder.get(base);
    if (there !== undefined && !halfOver) issue(`${chipName(chip)} and ${chipName(there)} are both ${placeName(base)}`);
    holder.set(base, chip);
  }
  passed(where, crossed, out, halfOver, issue);

  state.bases = { 1: null, 2: null, 3: null };
  for (const [chip, base] of where) {
    const runner = who.get(chip) ?? null;
    if (runner !== null) state.bases[base] = runner;
  }

  if (event.kind === 'PA') {
    state.count = appearanceEnded ? { balls: 0, strikes: 0 } : countOf(event.pitches);
  }
  // Only the batter's own plate appearance ending moves the slot. A third out on the
  // bases in a baserunning entry leaves it, and the batter leads off next time (§4.5).
  if (appearanceEnded) state.battingSlot[side] = slotAfter(state.battingSlot[side]);

  // An out after the third is an issue, not an out: the tallies are given the half's three.
  const done: PlayDone = { state, outs: Math.min(outs, 3) - outsBefore, scored };
  if (walkOff) {
    if (outs >= 3) clearHalf(state);
    else state.outs = outs as 0 | 1 | 2;
    state.prompt = 'end-game';
    return done;
  }
  if (outs >= 3) {
    clearHalf(state);
    if (gameOverAfter(state.half, state.score)) {
      state.prompt = 'end-game';
    } else {
      state.half = nextHalf(state.half);
      state.prompt = 'end-inning';
    }
    return done;
  }
  state.outs = outs as 0 | 1 | 2;
  state.prompt = 'next-batter';
  return done;
}

// What the count gives a batter whose entry does not move him. Built inside the fold
// and never stored: the log holds no advance for a plain strikeout or walk.
function countAward(to: 1 | 'OUT'): Advance {
  return { runner: 0, from: 0, to, cause: to === 'OUT' ? 'batted' : 'forced', origin: 'auto' };
}

// The advances that can happen, in the order given: each names a chip that was there when
// the entry began and starts where that chip is at that point in the entry, and a runner
// out or home moves no more. The rest are issues.
function playableAdvances(
  advances: Advance[],
  who: Map<ChipKey, PlayerId | null>,
  start: Map<ChipKey, 1 | 2 | 3>,
  issue: Report,
): Advance[] {
  const where = new Map(start);
  const gone = new Map<ChipKey, string>();
  return advances.filter(advance => {
    const chip = chipOf(advance);
    if (!who.has(chip)) {
      // Only a base that was empty names no chip: the batter and a placed runner always are one.
      issue(`no one was ${placeName(advance.runner)} when the play began`);
      return false;
    }
    const left = gone.get(chip);
    if (left !== undefined) {
      issue(`${runnerName(advance)} ${left}, and cannot move again`);
      return false;
    }
    if ((where.get(chip) ?? 0) !== advance.from) {
      issue(`${runnerName(advance)} is not ${placeName(advance.from)}`);
      return false;
    }
    if (advance.to === 'OUT' || advance.to === 4) {
      where.delete(chip);
      gone.set(chip, advance.to === 'OUT' ? 'is already out' : 'has already scored');
    } else if (advance.to !== 0) {
      where.set(chip, advance.to);
    }
    return true;
  });
}

// A runner may not pass the runner ahead of him (§5.1): of two chips that began the entry
// on bases (the batter at the plate behind them all), the trailing one may not end it
// further round while the lead one is still on the field. A chip out is off the field and
// can be passed; two that scored are in lead-runner-first order. A placed runner began on
// no base, so no one was ahead of or behind him, and he is left out. After the third out
// only one who scored can have passed another.
function passed(where: Map<ChipKey, 1 | 2 | 3>, crossed: Set<ChipKey>, out: Set<ChipKey>, halfOver: boolean, issue: Report): void {
  const reached = new Map<ChipKey, number>(where);
  for (const chip of crossed) reached.set(chip, 4);
  const onField = [...reached].filter(([chip]) => !chip.startsWith('placed ') && !out.has(chip));
  for (const [trail, trailAt] of onField) {
    if (halfOver && !crossed.has(trail)) continue;
    for (const [lead, leadAt] of onField) {
      if (Number(trail) < Number(lead) && trailAt > leadAt) {
        issue(`${chipName(trail)} has passed ${chipName(lead)}, who was ahead of him`);
      }
    }
  }
}

function chipName(chip: ChipKey): string {
  return chip.startsWith('placed ') ? chip.slice('placed '.length) : runnerName({ runner: Number(chip) });
}

// A run does not count when the third out is the batter's before he reaches first, or a
// force out (rule 5.08(a)). An entry's advances carry no order between runners, so if
// any out of the third-out entry is one of those, none of its runs count (§4.8 fences
// the plays where that drops a run that counts).
function thirdOutStopsRuns(advances: Advance[]): boolean {
  return advances.some(advance => advance.to === 'OUT' && (advance.from === 0 || advance.cause === 'forced'));
}

// Each runner's advances keep the order they were written in; between runners, the one
// furthest round goes first, so a run is in before a trailing runner moves.
function leadRunnerFirst(advances: Advance[]): Advance[] {
  const chips: ChipKey[] = [];
  for (const advance of advances) {
    if (!chips.includes(chipOf(advance))) chips.push(chipOf(advance));
  }
  const startOf = (chip: ChipKey) => advances.find(advance => chipOf(advance) === chip)?.runner ?? 0;
  chips.sort((a, b) => startOf(b) - startOf(a));
  return chips.flatMap(chip => advances.filter(advance => chipOf(advance) === chip));
}

function isWalkOff(state: GameState): boolean {
  return (
    state.half.side === 'bottom' &&
    state.half.inning >= REGULATION_INNINGS &&
    state.score.home > state.score.away
  );
}

// The home side ahead after the top of the ninth or later does not bat; after the bottom
// of the ninth or later, anything but a tie ends the game.
function gameOverAfter(half: HalfInning, score: GameState['score']): boolean {
  if (half.inning < REGULATION_INNINGS) return false;
  if (half.side === 'top') return score.home > score.away;
  return score.home !== score.away;
}

function nextHalf(half: HalfInning): HalfInning {
  return half.side === 'top' ? { inning: half.inning, side: 'bottom' } : { inning: half.inning + 1, side: 'top' };
}

function clearHalf(state: GameState): void {
  state.outs = 0;
  state.bases = { 1: null, 2: null, 3: null };
  state.count = { balls: 0, strikes: 0 };
}

function placeName(base: number): string {
  return ['at the plate', 'on first', 'on second', 'on third', 'home'][base] ?? `on base ${base}`;
}
