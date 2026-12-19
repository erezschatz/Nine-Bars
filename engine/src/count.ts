// The count is never stored: it is worked out from the pitches of the plate appearance
// (docs/SPEC.md §2.3, §2.7). This file is the first piece of that derivation.

export type PitchOutcome = 'ball' | 'called' | 'swing' | 'foul';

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
        const unhandled: never = pitch.outcome;
        return unhandled;
      }
    }
  }
  return { balls, strikes };
}
