// The count is never stored: it is worked out from the pitches of the plate appearance
// (docs/SPEC.md §2.3, §2.7). This file is the first piece of that derivation.

// The one list of outcomes. The type is read from it, so a stored pitch is checked
// against the same four the type allows (engine/src/shape.ts).
export const PITCH_OUTCOMES = ['ball', 'called', 'swing', 'foul'] as const;
export type PitchOutcome = (typeof PITCH_OUTCOMES)[number];

export interface Pitch {
  outcome: PitchOutcome;
}

export interface Count {
  balls: number;
  strikes: number;
}

// A foul is a strike only while the batter has fewer than two: it cannot be the third.
// Balls stop at four and strikes at three, because the plate appearance is over there;
// a pitch entered after that does not move the count.
export function countOf(pitches: Pitch[]): Count {
  let balls = 0;
  let strikes = 0;
  for (const pitch of pitches) {
    if (balls === 4 || strikes === 3) break;
    switch (pitch.outcome) {
      case 'ball':
        balls += 1;
        break;
      case 'called':
      case 'swing':
        strikes += 1;
        break;
      case 'foul':
        if (strikes < 2) strikes += 1;
        break;
      default: {
        // Every outcome is named above. A new member of PitchOutcome that is not given a
        // case makes this line a type error, here, where its effect on the count is decided.
        // At run time a stored pitch of no known outcome moves nothing; the fold reports it.
        const unhandled: never = pitch.outcome;
        void unhandled;
      }
    }
  }
  return { balls, strikes };
}

// What the count alone ends the plate appearance with, if it ends it.
export function countEnds(pitches: Pitch[]): 'walk' | 'strikeout' | null {
  const { balls, strikes } = countOf(pitches);
  return balls === 4 ? 'walk' : strikes === 3 ? 'strikeout' : null;
}
