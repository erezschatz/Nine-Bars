// The empty app's one job (task 06): a log of three entries, folded by the engine on the
// phone. The log is written in code; what it comes to is all the engine's answer. Task 07
// puts the board in its place.

import type { GameEvent, LineupSlot, Position } from '../../engine/src/entries.ts';
import { batterUp, emptyGame, foldLog } from '../../engine/src/fold.ts';

function nine(side: string): LineupSlot[] {
  return Array.from({ length: 9 }, (_, i) => ({ player: `${side} ${i + 1}`, position: (i + 1) as Position }));
}

// A lineup, a single, and a strikeout.
export const threeEntries: GameEvent[] = [
  {
    kind: 'LINEUP', id: 'e1', seq: 1,
    away: { batting: nine('Away'), pitcher: 'Away 1' },
    home: { batting: nine('Home'), pitcher: 'Home 1' },
  },
  {
    kind: 'PA', id: 'e2', seq: 2, pitches: [{ outcome: 'ball' }],
    advances: [{ runner: 0, from: 0, to: 1, cause: 'batted', origin: 'human' }],
  },
  {
    kind: 'PA', id: 'e3', seq: 3, advances: [],
    pitches: [{ outcome: 'called' }, { outcome: 'swing' }, { outcome: 'swing' }],
  },
];

// The state the fold gives, as lines to read off the screen.
export function foldedLines(log: GameEvent[]): string[] {
  const { state, issues } = foldLog(log, emptyGame());
  return [
    `Inning: ${state.half.side} ${state.half.inning}`,
    `Outs: ${state.outs}`,
    `On first: ${state.bases[1] ?? 'no one'}`,
    `At bat: ${batterUp(state) ?? 'no one'}`,
    `Issues: ${issues.length}`,
  ];
}
