// How a change is shown (docs/SPEC.md §6.2, §6.3a): where chips stand on the board, the
// way they travel, when each one goes, and what the hand feels. Numbers only; the board
// draws them.

import type { BoardChip } from './game.ts';

export interface Point {
  x: number;
  y: number;
}

export interface Field {
  bases: Record<1 | 2 | 3 | 4, Point>; // 4 is home
  out: Point; // the OUT target
  deck: Point; // where the next batter waits
  score: { left: number; top: number; width: number; height: number }; // the corner no chip stands in
}

export const CASCADE_MS = 300;
const LONGEST_MS = 180; // one chip's own travel when others go with it

// Off the board: out, or home on the scorer's own move. A run the machine brought in
// waits by the plate, outlined, until the seal (§6.3).
export function isOff(chip: BoardChip): boolean {
  return chip.at === 'OUT' || (chip.at === 4 && !chip.auto);
}

const APART = 48;

export function fieldOf(width: number, height: number): Field {
  const reach = Math.min(width / 2 - 64, (height - 128) / 2);
  const home = { x: width / 2, y: height - 56 };
  return {
    bases: {
      1: { x: home.x + reach, y: home.y - reach },
      2: { x: home.x, y: home.y - 2 * reach },
      3: { x: home.x - reach, y: home.y - reach },
      4: home,
    },
    out: { x: width - 48, y: height - 48 },
    deck: { x: 48, y: height - 48 },
    score: { left: 8, top: 8, width: width / 2 - 40, height: 52 },
  };
}

// A chip stands beside its base, not on it, so the base can still be tapped. `place` is
// its turn among the chips there: two on one base (§3.1), or three runs waiting at the
// plate, stand far enough apart that a tap on the middle of one is a tap on that one.
export function spotOf(field: Field, at: BoardChip['at'], place: number): Point {
  if (at === 'OUT') return field.out;
  if (at === 'DECK') return field.deck;
  const base = field.bases[at === 0 ? 4 : at];
  switch (at) {
    case 0:
      return { x: base.x - 52, y: base.y };
    case 1:
      return { x: base.x + 6 - APART * place, y: base.y - 48 };
    case 2:
      return { x: base.x + 52 + APART * place, y: base.y };
    case 3:
      return { x: base.x - 6 + APART * place, y: base.y - 48 };
    case 4:
      return { x: base.x + 48, y: base.y - 40 - APART * place };
  }
}

export function spotsOf(field: Field, chips: BoardChip[]): Map<string, Point> {
  const spots = new Map<string, Point>();
  const taken = new Map<BoardChip['at'], number>();
  for (const { key, at } of chips) {
    const place = taken.get(at) ?? 0;
    taken.set(at, place + 1);
    spots.set(key, spotOf(field, at, place));
  }
  return spots;
}

// The points a chip passes on its way: round the bases when it goes forward, straight
// when it is put out, comes up from the deck or is taken back by an undo.
export function pathOf(field: Field, from: BoardChip['at'], to: BoardChip['at'], end: Point): Point[] {
  if (typeof from === 'string' || typeof to === 'string' || to <= from) return [end];
  const passed = ([1, 2, 3, 4] as const).filter(base => base > from && base < to);
  return [...passed.map(base => field.bases[base]), end];
}

// When each moving chip goes, in the order given (lead runner first, the batter last):
// one after another, the last one landing when the cascade is over.
export function cascade(moving: number): { delay: number; duration: number }[] {
  if (moving === 1) return [{ delay: 0, duration: CASCADE_MS }];
  const step = (CASCADE_MS - LONGEST_MS) / (moving - 1);
  return Array.from({ length: moving }, (_, i) => ({ delay: i * step, duration: LONGEST_MS }));
}

// The chips that changed place between two views, in the order they go.
export function movedChips(before: BoardChip[], after: BoardChip[]): BoardChip[] {
  const was = new Map(before.map(chip => [chip.key, chip.at]));
  return after.filter(chip => was.has(chip.key) && was.get(chip.key) !== chip.at);
}

// What the hand feels for a gesture, once: a run the machine brought in is told apart
// from a chip landing, and says more, so it is the one felt when both happen.
export function feltFor(before: BoardChip[], after: BoardChip[]): 'run' | 'landing' | null {
  // A batter coming up, by the seal, is not a landing.
  const moved = movedChips(before, after).filter(chip => chip.at !== 0);
  if (moved.some(chip => chip.auto && chip.at === 4)) return 'run';
  return moved.some(chip => chip.at !== 'OUT') ? 'landing' : null;
}

// The base, or OUT, a dragged chip was let go over; null when it was none of them, or
// when it was let go nearest the place it was dragged from (`rest`): the batter stands so
// near home that a slip of the finger would be a home run.
export function dropAt(field: Field, point: Point, rest: Point): 1 | 2 | 3 | 4 | 'OUT' | null {
  const targets = [
    ...([1, 2, 3, 4] as const).flatMap(base => [
      { name: base, at: field.bases[base] },
      { name: base, at: spotOf(field, base === 4 ? 0 : base, 0) },
    ]),
    { name: 'OUT' as const, at: field.out },
  ].map(({ name, at }) => ({ name, far: Math.hypot(at.x - point.x, at.y - point.y) }));
  const nearest = targets.reduce((a, b) => (b.far < a.far ? b : a));
  const moved = Math.hypot(rest.x - point.x, rest.y - point.y);
  return nearest.far <= 56 && nearest.far < moved ? nearest.name : null;
}
