// The force chain of docs/SPEC.md §4.4: which runners must move when the batter's chip
// lands on a base. The machine authors an advance on its own only
// here and where a runner is put back, which reads the same rule again (§4.6, `draft.ts`).

import type { Advance, Base, PlayerId } from './entries.ts';

export type Bases = Record<1 | 2 | 3, PlayerId | null>;

// `landing` is the base the batter chip lands on: 1 for a walk or a hit batter, 1–4 for a
// batted ball. Called with the bases as they stand after any explicit outs of the draft.
// A runner with an open base in front of him is not forced and is never touched, which is
// why a runner on third stays there on a double.
export function forceChain(bases: Bases, landing: Base): Advance[] {
  const forced: Advance[] = [];
  let floor: number = landing; // the highest base a trailing runner must clear
  for (const base of [1, 2, 3] as const) {
    if (!bases[base]) continue;
    if (base > floor) {
      floor = base;
      continue;
    }
    const to = Math.min(floor + 1, 4) as Base;
    forced.push({ runner: base, from: base, to, cause: 'forced', origin: 'auto' });
    floor = to;
  }
  return forced;
}
