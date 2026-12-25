// The store on the phone: the tables of docs/SPEC.md §7 and what the app asks of them. It
// is given the database, so that the tests can run it on Node's.

import type { GameEvent } from '../../engine/src/entries.ts';
import { shapeProblem } from '../../engine/src/shape.ts';
import type { Game } from './game.ts';
import { newId } from './ids.ts';
import { close, plain } from './names.ts';
import { draftFrom, draftToSave, logToSave, restore } from './saved.ts';

type Value = string | number | null;

export interface Database {
  exec(sql: string): void;
  run(sql: string, ...values: Value[]): void;
  all(sql: string, ...values: Value[]): unknown[];
}

export interface Named {
  id: string;
  name: string;
}

export interface GameRow {
  id: string;
  date: string;
  away: string;
  home: string;
}

const SCHEMA = `
CREATE TABLE teams (
  id           TEXT PRIMARY KEY,
  mlb_team_id  INTEGER UNIQUE,
  name         TEXT NOT NULL
);
CREATE TABLE players (
  id             TEXT PRIMARY KEY,
  mlb_person_id  INTEGER UNIQUE,
  name           TEXT NOT NULL
);
CREATE TABLE games (
  id            TEXT PRIMARY KEY,
  mlb_game_id   INTEGER UNIQUE,
  game_date     TEXT NOT NULL,
  away_team_id  TEXT NOT NULL REFERENCES teams(id),
  home_team_id  TEXT NOT NULL REFERENCES teams(id),
  scored_at     INTEGER NOT NULL,
  reconciled    INTEGER NOT NULL DEFAULT 1,
  updated_at    INTEGER NOT NULL,
  synced_at     INTEGER
);
CREATE TABLE events (
  id          TEXT PRIMARY KEY,
  game_id     TEXT NOT NULL REFERENCES games(id),
  seq         INTEGER NOT NULL,
  kind        TEXT NOT NULL,
  payload     TEXT NOT NULL,
  amended_at  INTEGER,
  UNIQUE (game_id, seq)
);
CREATE TABLE drafts (
  game_id     TEXT PRIMARY KEY,
  payload     TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
PRAGMA user_version = 1;
`;

export class Store {
  private readonly db: Database;
  private readonly now: () => number;
  // The log last written, so that a tap on the draft does not go through the whole game.
  private written: { id: string; log: GameEvent[] } | null = null;

  constructor(db: Database, now: () => number = Date.now) {
    this.db = db;
    this.now = now;
    // FULL: a tap is kept through a flat battery too, not only through a killed app.
    db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;');
    const [{ user_version: version }] = db.all('PRAGMA user_version') as { user_version: number }[];
    if (version === 0) this.together(() => db.exec(SCHEMA));
  }

  // Those a new name may already be there under (§7.1); the same name first.
  alike(table: 'teams' | 'players', name: string): Named[] {
    const rows = this.db.all(`SELECT id, name FROM ${table} ORDER BY name`) as Named[];
    const same = (row: Named) => plain(row.name) === plain(name);
    return rows.filter(row => close(row.name, name)).sort((a, b) => Number(same(b)) - Number(same(a)));
  }

  // The one with this MLB id, and a new one only where there is none. Whether a name
  // `alike` finds is the same one is the scorer's to say, before this is called.
  add(table: 'teams' | 'players', name: string, mlbId: number | null = null): string {
    const column = table === 'teams' ? 'mlb_team_id' : 'mlb_person_id';
    if (mlbId !== null) {
      const [known] = this.db.all(`SELECT id FROM ${table} WHERE ${column} = ?`, mlbId) as { id: string }[];
      if (known !== undefined) return known.id;
    }
    const id = newId(this.now());
    this.db.run(`INSERT INTO ${table} (id, ${column}, name) VALUES (?, ?, ?)`, id, mlbId, name.trim());
    return id;
  }

  // `date` is the game's own, as the scorer entered it.
  addGame(date: string, awayTeam: string, homeTeam: string, game: Game): string {
    const id = newId(this.now());
    this.together(() => {
      this.db.run(
        'INSERT INTO games (id, game_date, away_team_id, home_team_id, scored_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        id, date, awayTeam, homeTeam, this.now(), this.now(),
      );
      this.write(id, game);
    });
    return id;
  }

  // The game as it stands, all of it or none.
  save(id: string, game: Game): void {
    this.together(() => this.write(id, game));
    this.written = { id, log: logToSave(game) };
  }

  // The one touched last first.
  games(): GameRow[] {
    return this.db.all(`
      SELECT games.id, game_date AS date, away.name AS away, home.name AS home
      FROM games
      JOIN teams AS away ON away.id = away_team_id
      JOIN teams AS home ON home.id = home_team_id
      LEFT JOIN drafts ON drafts.game_id = games.id
      ORDER BY COALESCE(drafts.updated_at, games.updated_at) DESC, games.id DESC`) as GameRow[];
  }

  // Throws where an entry cannot be read. Nothing is written by it.
  open(id: string): Game {
    const rows = this.db.all('SELECT id, seq, kind, payload FROM events WHERE game_id = ? ORDER BY seq', id) as EventRow[];
    const log = rows.map(({ payload, ...columns }) => ({ ...JSON.parse(payload), id: columns.id, seq: columns.seq, kind: columns.kind }) as GameEvent);
    for (const entry of log) {
      const problem = shapeProblem(entry);
      if (problem !== null) throw new Error(`entry ${entry.seq}: ${problem}`);
    }
    const [draft] = this.db.all('SELECT payload FROM drafts WHERE game_id = ?', id) as { payload: string }[];
    return restore(log, draftFrom(draft?.payload));
  }

  private write(id: string, game: Game): void {
    const log = logToSave(game);
    const known = this.written?.id === id && this.written.log === log;
    if (!known && this.writeLog(id, log)) this.db.run('UPDATE games SET updated_at = ? WHERE id = ?', this.now(), id);
    this.db.run(
      `INSERT INTO drafts (game_id, payload, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (game_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
      id, JSON.stringify(draftToSave(game)), this.now(),
    );
  }

  // Only the rows that differ. An entry corrected in place keeps its id, and its row says
  // when. Whether anything changed.
  private writeLog(game: string, log: GameEvent[]): boolean {
    const rows = this.db.all('SELECT id, seq, kind, payload FROM events WHERE game_id = ?', game) as EventRow[];
    const held = new Map(rows.map(row => [row.id, row]));
    const wanted = log.map(({ id, seq, kind, ...payload }): EventRow => ({ id, seq, kind, payload: JSON.stringify(payload) }));
    const ids = new Set(wanted.map(row => row.id));
    const gone = rows.filter(row => !ids.has(row.id));
    for (const row of gone) this.db.run('DELETE FROM events WHERE id = ?', row.id);
    // An entry put in before others moves them up. Each first gives up its place, so that no
    // two are in one on the way.
    const moved = wanted.filter(row => held.has(row.id) && held.get(row.id)!.seq !== row.seq);
    for (const row of moved) this.db.run('UPDATE events SET seq = -seq WHERE id = ?', row.id);
    let changed = gone.length > 0;
    for (const { id, seq, kind, payload } of wanted) {
      const row = held.get(id);
      if (row !== undefined && row.seq === seq && row.kind === kind && row.payload === payload) continue;
      changed = true;
      if (row === undefined) {
        this.db.run('INSERT INTO events (id, game_id, seq, kind, payload) VALUES (?, ?, ?, ?, ?)', id, game, seq, kind, payload);
      } else if (row.kind === kind && row.payload === payload) {
        this.db.run('UPDATE events SET seq = ? WHERE id = ?', seq, id); // moved, not corrected
      } else {
        this.db.run('UPDATE events SET seq = ?, kind = ?, payload = ?, amended_at = ? WHERE id = ?', seq, kind, payload, this.now(), id);
      }
    }
    return changed;
  }

  private together(work: () => void): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      work();
      this.db.exec('COMMIT');
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // SQLite has undone it by itself, as it does when the disk is full.
      }
      throw error;
    }
  }
}

interface EventRow {
  id: string;
  seq: number;
  kind: string;
  payload: string;
}
