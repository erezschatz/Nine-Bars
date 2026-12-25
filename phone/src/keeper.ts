// Sees to it that a game is kept, and holds on to one that could not be: it may not be let
// go of before it is saved.

import type { Game } from './game.ts';

export class Keeper {
  private readonly save: (game: Game) => void;
  private waiting: Game | null = null; // the game as it stands, where it could not be saved

  constructor(save: (game: Game) => void) {
    this.save = save;
  }

  // Why the game could not be saved, or null when it was.
  keep(game: Game): string | null {
    try {
      this.save(game);
      this.waiting = null;
      return null;
    } catch (error) {
      this.waiting = game;
      return String(error);
    }
  }

  // The same for what is still waiting, before the game is left.
  settle(): string | null {
    return this.waiting === null ? null : this.keep(this.waiting);
  }
}
