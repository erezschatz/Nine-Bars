// What the scorer has said of a game before it starts, and what is still to be asked. A
// team is looked up before it is made (docs/SPEC.md §7.1).

import type { Side } from '../../engine/src/entries.ts';
import { isDate } from './dates.ts';
import { newGame } from './game.ts';
import { newId } from './ids.ts';
import { plain } from './names.ts';
import { practiceLineup } from './practice-game.ts';
import type { Named, Store } from './store.ts';

export interface Details {
  date: string;
  away: string;
  home: string;
  // Where a team's name is close to one already kept: which it is, or that it is another.
  answers: Partial<Record<Side, string | 'another'>>;
}

export type Started =
  | { is: 'started'; id: string }
  | { is: 'wrong'; why: string }
  | { is: 'asking'; side: Side; alike: Named[] };

export function startGame(store: Store, details: Details): Started {
  if (!isDate(details.date)) return { is: 'wrong', why: 'enter the date of the game, as 2026-07-01' };
  for (const side of ['away', 'home'] as const) {
    if (plain(details[side]) === '') return { is: 'wrong', why: `enter the ${side} team` };
  }
  if (plain(details.away) === plain(details.home)) return { is: 'wrong', why: 'the two teams are the same' };
  const alike = { away: store.alike('teams', details.away), home: store.alike('teams', details.home) };
  const same = (side: Side) => alike[side].find(team => plain(team.name) === plain(details[side]))?.id ?? null;
  const teams: Record<Side, string | null> = { away: same('away'), home: same('home') };
  for (const [side, other] of [['away', 'home'], ['home', 'away']] as const) {
    if (teams[side] !== null) continue;
    // No team plays itself, so the other side's is not one to ask about.
    const others = alike[side].filter(team => team.id !== teams[other]);
    const answer = details.answers[side];
    if (others.some(team => team.id === answer)) teams[side] = answer!;
    else if (answer !== 'another' && others.length > 0) return { is: 'asking', side, alike: others };
  }
  // Nothing is kept before everything has been said.
  const away = teams.away ?? store.add('teams', details.away);
  const home = teams.home ?? store.add('teams', details.home);
  return { is: 'started', id: store.addGame(details.date, away, home, newGame({ ...practiceLineup, id: newId() })) };
}
