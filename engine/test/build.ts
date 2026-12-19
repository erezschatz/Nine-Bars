// Short ways to write a log in a test. Not a test file itself.

import type {
  Advance,
  AdvanceCause,
  AdvanceFlag,
  Base,
  BaserunningEvent,
  GameEvent,
  LineupEvent,
  LineupSlot,
  OUT,
  Pitch,
  PlateAppearanceEvent,
  PlayerId,
  Position,
} from '../src/entries.ts';

// An entry before it has its place in the log. The conditional type spreads Omit over
// each member of the union, so each keeps its own `kind`.
export type Unplaced<T> = T extends unknown ? Omit<T, 'id' | 'seq'> : never;

// Gives each entry its id and seq, in the order written.
export function logOf(...entries: Unplaced<GameEvent>[]): GameEvent[] {
  return entries.map((entry, i) => ({ ...entry, id: `e${i + 1}`, seq: i + 1 }) as GameEvent);
}

// One letter per pitch: b ball, c called strike, s swinging strike, f foul.
export function pitches(letters: string): Pitch[] {
  const outcomes = { b: 'ball', c: 'called', s: 'swing', f: 'foul' } as const;
  return [...letters].map(letter => ({ outcome: outcomes[letter as keyof typeof outcomes] }));
}

export function adv(
  runner: PlayerId,
  from: Base,
  to: Base | OUT,
  cause: AdvanceCause = 'batted',
  extra: { origin?: 'human' | 'auto'; flags?: AdvanceFlag[] } = {},
): Advance {
  return { runner, from, to, cause, origin: extra.origin ?? 'human', ...(extra.flags ? { flags: extra.flags } : {}) };
}

export function pa(letters: string, ...advances: Advance[]): Unplaced<PlateAppearanceEvent> {
  return { kind: 'PA', pitches: pitches(letters), advances };
}

export function br(pitchesThrown: number, onPitch: boolean, ...advances: Advance[]): Unplaced<BaserunningEvent> {
  return { kind: 'BR', timing: { pitchesThrown, onPitch }, advances };
}

// Nine batters named <prefix>1 … <prefix>9 at positions 1–9, slot n playing position n.
// With `dh`, slot 1 is the DH and the pitcher, <prefix>p, does not bat.
export function team(prefix: string, dh = false): LineupSlot[] {
  return Array.from({ length: 9 }, (_, i) => {
    const position: Position = dh && i === 0 ? 'DH' : ((i + 1) as Position);
    return { player: `${prefix}${i + 1}`, position };
  });
}

// The away side bats with a DH, its pitcher ap outside the nine; the home side's
// pitcher bats first, as h1.
export function lineup(): Unplaced<LineupEvent> {
  return {
    kind: 'LINEUP',
    away: { batting: team('a', true), pitcher: 'ap' },
    home: { batting: team('h'), pitcher: 'h1' },
  };
}

export const strikeout = () => pa('ccc');

// A half of three strikeouts.
export function quietHalf(): Unplaced<GameEvent>[] {
  return [strikeout(), strikeout(), strikeout()];
}

export function quietInnings(count: number): Unplaced<GameEvent>[] {
  return Array.from({ length: count * 2 }, quietHalf).flat();
}
