// What a plate appearance was, worked out from its pitches and advances alone
// (docs/SPEC.md §2.7, §4.2). None of it is ever stored. The batter's advances are those of
// runner 0, the chip that was on no base when the entry began; who he is does not matter
// here, and `playOf` gives it beside the result.

import { countOf, type Pitch, type PitchOutcome } from './count.ts';
import type { Advance, PlateAppearanceEvent } from './entries.ts';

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
// move him from base 0.
export function batterAdvances(advances: Advance[]): Advance[] {
  const his = advances.filter(advance => advance.runner === 0);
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

export function isHitByPitch(advances: Advance[]): boolean {
  const first = batterAdvances(advances)[0];
  return first?.flags?.includes('hbp') ?? false;
}

// Four balls are a walk unless the batter's advance says he was hit by the pitch.
export function isWalk(pitches: Pitch[], advances: Advance[]): boolean {
  return countOf(pitches).balls === 4 && !isHitByPitch(advances);
}

// The base the batter reached on his own hit: the first base his batted advance reached.
// Bases taken after it on the same play (on the throw) are not part of the hit.
export function hitType(pa: PlateAppearanceEvent): 1 | 2 | 3 | 4 | null {
  // A dropped third strike is a strikeout, never a hit, whatever cause its advance has.
  if (isStrikeout(pa.pitches)) return null;
  const first = batterAdvances(pa.advances)[0];
  if (!first || first.cause !== 'batted' || first.to === 'OUT' || first.to === 0) return null;
  return first.to;
}

const HITS = { 1: 'single', 2: 'double', 3: 'triple', 4: 'home-run' } as const;

// Null when the entry says nothing that names a result: no batter advance and a count
// that ends nothing, or a batter advance whose cause names no result.
export function deriveResult(pa: PlateAppearanceEvent): PlateAppearanceResult | null {
  if (isHitByPitch(pa.advances)) return 'hit-by-pitch';
  if (isStrikeout(pa.pitches)) return 'strikeout';
  if (isWalk(pa.pitches, pa.advances)) return 'walk';
  const first = batterAdvances(pa.advances)[0];
  if (!first) return null;
  if (first.to === 'OUT') return 'out';
  const hit = hitType(pa);
  if (hit !== null) return HITS[hit];
  if (first.cause === 'error') return 'reached-on-error';
  if (first.cause === 'fielderschoice') return 'fielders-choice';
  return null;
}
