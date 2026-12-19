// What a plate appearance was, worked out from its pitches and advances alone
// (docs/SPEC.md §2.7, §4.2). None of it is ever stored. Each function that reads the
// batter's advances is given the batter as the fold derives him (`batterOf`: who is up,
// or the first runner from base 0 when no one can be), so it reads the same advances the
// fold applies for him. Code outside the engine asks `playOf`, which gives that batter.

import { countOf, type Pitch, type PitchOutcome } from './count.ts';
import type { Advance, PlateAppearanceEvent, PlayerId } from './entries.ts';

export type PlateAppearanceResult =
  | 'single'
  | 'double'
  | 'triple'
  | 'home-run'
  | 'walk'
  | 'strikeout'
  | 'hit-by-pitch'
  | 'reached-on-error'
  | 'fielders-choice'
  | 'out';

export type StrikeoutKind = 'swinging' | 'looking'; // K and ꓘ

// The batter's advances in a plate appearance: his advance from base 0 and any later one
// of his in the entry (a single, then second on the throw). Empty when the entry does not
// move him from base 0. Another runner leaving base 0 is not the batter's; the fold gives
// an issue for it (§2.2).
export function batterAdvances(advances: Advance[], batter: PlayerId): Advance[] {
  const his = advances.filter(advance => advance.runner === batter);
  return his[0]?.from === 0 ? his : [];
}

// A dropped third strike is still a strikeout, as official scoring has it. What the
// batter's explicit advance overrides is the out, not the strikeout (§2.7).
export function isStrikeout(pitches: Pitch[]): boolean {
  return countOf(pitches).strikes === 3;
}

// The pitch that made the third strike decides K against ꓘ.
export function strikeoutKind(pitches: Pitch[]): StrikeoutKind | null {
  for (let i = 1; i <= pitches.length; i++) {
    if (countOf(pitches.slice(0, i)).strikes === 3) return kindOf(pitches[i - 1].outcome);
  }
  return null;
}

function kindOf(third: PitchOutcome): StrikeoutKind | null {
  switch (third) {
    case 'called':
      return 'looking';
    case 'swing':
      return 'swinging';
    case 'foul':
    case 'ball':
      return null; // neither is ever a third strike
    default: {
      // A new outcome is a type error here, where its strikeout is named.
      const unhandled: never = third;
      void unhandled;
      return null;
    }
  }
}

export function isHitByPitch(advances: Advance[], batter: PlayerId): boolean {
  const first = batterAdvances(advances, batter)[0];
  return first?.flags?.includes('hbp') ?? false;
}

// Four balls are a walk unless the batter's advance says he was hit by the pitch.
export function isWalk(pitches: Pitch[], advances: Advance[], batter: PlayerId): boolean {
  return countOf(pitches).balls === 4 && !isHitByPitch(advances, batter);
}

// The base the batter reached on his own hit: the first base his batted advance reached.
// Bases taken after it on the same play (on the throw) are not part of the hit.
export function hitType(pa: PlateAppearanceEvent, batter: PlayerId): 1 | 2 | 3 | 4 | null {
  // A dropped third strike is a strikeout, never a hit, whatever cause its advance has.
  if (isStrikeout(pa.pitches)) return null;
  const first = batterAdvances(pa.advances, batter)[0];
  if (!first || first.cause !== 'batted' || first.to === 'OUT' || first.to === 0) return null;
  return first.to;
}

const HITS = { 1: 'single', 2: 'double', 3: 'triple', 4: 'home-run' } as const;

// Null when the entry says nothing that names a result: no batter advance and a count
// that ends nothing, or a batter advance whose cause names no result.
export function deriveResult(pa: PlateAppearanceEvent, batter: PlayerId): PlateAppearanceResult | null {
  if (isHitByPitch(pa.advances, batter)) return 'hit-by-pitch';
  if (isStrikeout(pa.pitches)) return 'strikeout';
  if (isWalk(pa.pitches, pa.advances, batter)) return 'walk';
  const first = batterAdvances(pa.advances, batter)[0];
  if (!first) return null;
  if (first.to === 'OUT') return 'out';
  const hit = hitType(pa, batter);
  if (hit !== null) return HITS[hit];
  if (first.cause === 'error') return 'reached-on-error';
  if (first.cause === 'fielderschoice') return 'fielders-choice';
  return null;
}
