// The line above the buttons: what is said when nothing was refused. The engine says what
// a play was; this file only has the words.

import type { PlateAppearanceResult } from '../../engine/src/derive.ts';
import { lastPlay, type BoardView, type Game, type PlayView } from './game.ts';

const RESULTS: Record<PlateAppearanceResult, string> = {
  'single': 'single',
  'double': 'double',
  'triple': 'triple',
  'home-run': 'home run',
  'walk': 'walk',
  'strikeout': 'strikeout',
  'hit-by-pitch': 'hit by pitch',
  'reached-on-error': 'reached on an error',
  'fielders-choice': "fielder's choice",
  'out': 'out',
};

// "45 single, 12 and 27 scored"; empty while nothing has come of the play.
export function playWords(play: PlayView): string {
  // When the only out is the batter's own, the result has said it.
  const outs = play.outs === 0 || (play.outs === 1 && play.batterOut) ? null : `${play.outs} out${play.outs === 1 ? '' : 's'} on the play`;
  const scored = play.scored.length === 0 ? null : `${listed(play.scored)} scored`;
  const said = [play.result && RESULTS[play.result], outs, scored].filter(part => part !== null).join(', ');
  return play.result === null || said === '' ? said : `${play.batter} ${said}`;
}

function listed(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function noteOf(game: Game, view: BoardView): string {
  if (game.lost > 0) return 'what was tapped after that play no longer fits it, and has to be tapped again';
  const batter = view.chips.find(chip => chip.chip === 0)?.label;
  const now = playWords(view.play);
  if (view.batterStays) return withPlay(`${batter} is still at bat, and leads off next time`, now);
  if (game.reopened !== null) return withPlay(`${batter}'s play is open again`, now);
  if (now !== '') return now;
  const last = lastPlay(game);
  const before = last === null ? '' : playWords(last);
  return before === '' ? '' : `last play: ${before}`;
}

const withPlay = (said: string, play: string) => (play === '' ? said : `${said} (${play})`);
