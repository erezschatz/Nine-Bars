// The lineup every game starts with until the lineup panel is built (task 10). Written in
// code; the shirt numbers are made up.

import type { GameEvent, LineupSlot, Position } from '../../engine/src/entries.ts';

const SHIRTS = {
  Away: [12, 27, 45, 8, 31, 19, 3, 50, 22],
  Home: [7, 14, 99, 25, 48, 11, 36, 2, 61],
};

function nine(side: 'Away' | 'Home'): LineupSlot[] {
  return SHIRTS[side].map((uniform, i) => ({ player: `${side} ${i + 1}`, position: (i + 1) as Position, uniform }));
}

export const practiceLineup: GameEvent = {
  kind: 'LINEUP', id: 'practice', seq: 1,
  away: { batting: nine('Away'), pitcher: 'Away 1' },
  home: { batting: nine('Home'), pitcher: 'Home 1' },
};
