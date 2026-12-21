// What is wrong with a lineup entry that the fold applies all the same (docs/SPEC.md §4.8,
// §5.1). A lineup is refused only for a shape the fold cannot read (engine/src/shape.ts):
// refused, every later play would be "before the lineup" and the game could not be scored
// on while the entry is corrected. Everything here is said on the lineup entry, for the
// reconciliation queue.

import { POSITIONS, SIDES } from './entries.ts';
import type { LineupEvent, LineupSlot, PlayerId } from './entries.ts';
import { isWholeFrom } from './shape.ts';

export function lineupProblems(event: LineupEvent): string[] {
  const problems: string[] = [];
  for (const side of SIDES) {
    const batting = event[side].batting;
    if (batting.length !== 9) problems.push(`the ${side} lineup has ${batting.length} batters, not nine`);
    batting.forEach((slot, i) => {
      const where = `${side} slot ${i + 1}`;
      if (!(POSITIONS as readonly unknown[]).includes(slot.position)) {
        problems.push(`${where} is at no position: ${JSON.stringify(slot.position) ?? String(slot.position)}`);
      }
      if (slot.uniform !== undefined && !isWholeFrom(slot.uniform, 0)) {
        problems.push(`${where} has a shirt number that is not a whole number from 0: ${JSON.stringify(slot.uniform)}`);
      }
    });
    // One player in two slots would bat twice round (the same check a substitution makes).
    const slots = new Map<PlayerId, number[]>();
    batting.forEach((slot, i) => slots.set(slot.player, [...(slots.get(slot.player) ?? []), i + 1]));
    for (const [player, held] of slots) {
      if (held.length > 1) problems.push(`${player} is in ${side} slots ${held.join(' and ')}`);
    }
  }
  // A player plays for one side.
  const away = sidePlayers(event.away.batting, event.away.pitcher);
  for (const player of sidePlayers(event.home.batting, event.home.pitcher)) {
    if (away.has(player)) problems.push(`${player} is in both the away and the home lineup`);
  }
  return problems;
}

// Who plays for a side: its batters and its pitcher. The one answer, read from a lineup
// entry here and from the state by a substitution or pitching change (fold.ts).
export function sidePlayers(batting: LineupSlot[], pitcher: PlayerId | null): Set<PlayerId> {
  const players = new Set(batting.map(slot => slot.player));
  if (pitcher !== null) players.add(pitcher);
  return players;
}
