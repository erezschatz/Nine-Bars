// The store on a real SQLite file, closed and opened again as a killed app leaves it
// (task 09).

import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Gesture } from '../../engine/src/draft.ts';
import type { Runner } from '../../engine/src/entries.ts';
import { gesture, reopen, seal, undo, viewOf, type Game } from '../src/game.ts';
import { Keeper } from '../src/keeper.ts';
import { startGame, type Details } from '../src/new-game.ts';
import { Store, type Database } from '../src/store.ts';

const ball: Gesture = { kind: 'pitch', outcome: 'ball' };
const swing: Gesture = { kind: 'pitch', outcome: 'swing' };
const move = (chip: Runner, to: 1 | 2 | 3 | 4): Gesture => ({ kind: 'move', chip, to });
const out = (chip: Runner = 0): Gesture => ({ kind: 'out', chip });
const tap = (game: Game, ...gestures: Gesture[]) => gestures.reduce(gesture, game);
const play = (game: Game, ...gestures: Gesture[]) => seal(tap(game, ...gestures)).game;
// All that is on the screen and all it is made of, but the games before each tap.
const shown = ({ before, cancelUndone, reopened, last, ...game }: Game): unknown => ({ ...game, cancelUndone, view: viewOf({ before, cancelUndone, reopened, last, ...game }), open: reopened && shown(reopened) });

function onDisk(t: TestContext) {
  const folder = mkdtempSync(join(tmpdir(), 'nine-bars-'));
  t.after(() => rmSync(folder, { recursive: true }));
  let time = 1000;
  let raw: DatabaseSync;
  // A second opening of the same file, with nothing carried over in memory.
  const launch = () => {
    raw = new DatabaseSync(join(folder, 'nine-bars.db'));
    const db: Database = {
      exec: sql => raw.exec(sql),
      run: (sql, ...values) => void raw.prepare(sql).run(...values),
      all: (sql, ...values) => raw.prepare(sql).all(...values),
    };
    return new Store(db, () => time++);
  };
  return { launch, rows: (sql: string) => raw.prepare(sql).all() as Record<string, unknown>[], raw: () => raw };
}

const details = (more: Partial<Details> = {}): Details => ({ date: '2026-07-01', away: 'Rays', home: 'Royals', answers: {}, ...more });
function started(store: Store, more?: Partial<Details>): string {
  const answer = startGame(store, details(more));
  assert.equal(answer.is, 'started');
  return answer.is === 'started' ? answer.id : '';
}

test('the tables are made on the first launch, the MLB ids empty, and kept on the next', t => {
  const { launch, rows } = onDisk(t);
  started(launch());
  launch();
  assert.deepEqual(rows("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map(row => row.name), ['drafts', 'events', 'games', 'players', 'teams']);
  assert.deepEqual(rows('SELECT name, mlb_team_id FROM teams ORDER BY name').map(row => ({ ...row })), [{ name: 'Rays', mlb_team_id: null }, { name: 'Royals', mlb_team_id: null }]);
  const [game] = rows('SELECT * FROM games');
  assert.deepEqual([game.mlb_game_id, game.game_date, game.synced_at, game.reconciled], [null, '2026-07-01', null, 1]);
  assert.notEqual(game.scored_at, game.game_date);
});

test('killed after any tap, a game opens again as it stood, and can be gone on with', t => {
  const { launch } = onDisk(t);
  let store = launch();
  const id = started(store);
  let game = store.open(id);
  const steps: ((game: Game) => Game)[] = [
    g => tap(g, ball), g => tap(g, move(0, 1)), g => seal(g).game, g => tap(g, ball), g => tap(g, move(1, 2)), g => tap(g, swing),
    reopen, undo, g => tap(g, move(0, 2)), reopen, undo, g => seal(g).game, g => tap(g, move(0, 1)), g => tap(g, move(2, 2)),
    g => tap(g, ball), reopen, g => tap(g, out()), g => seal(g).game, g => tap(g, ball), undo, g => tap(g, out()), g => seal(g).game,
  ];
  for (const [i, step] of steps.entries()) {
    game = step(game);
    store.save(id, game);
    store = launch();
    const again = store.open(id);
    assert.deepEqual(shown(again), shown(game), `after step ${i + 1}`);
    // Closing a reopened play, and opening the last one, need what lies behind the draft.
    assert.deepEqual(shown(reopen(again)), shown(reopen(game)), `reopen after step ${i + 1}`);
    game = again;
  }
});

test('undo goes back to the start of the game after a restart too', t => {
  const { launch } = onDisk(t);
  const store = launch();
  const id = started(store);
  store.save(id, tap(play(play(store.open(id), ball, move(0, 1)), swing, move(0, 1)), ball));
  let game = launch().open(id);
  const logs: [number, number][] = [];
  for (let i = 0; i < 7; i += 1) {
    logs.push([game.log.length, game.draft.length]);
    game = undo(game);
  }
  assert.deepEqual(logs, [[3, 1], [3, 0], [2, 2], [2, 1], [2, 0], [1, 2], [1, 1]]);
  assert.deepEqual([game.log.length, game.draft, undo(game) === game], [1, [], true]);
});

test('each entry is a row; a corrected one keeps its id and says when, and one undone is gone', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  const id = started(store);
  const single = play(store.open(id), move(0, 1));
  store.save(id, single);
  const [before] = rows('SELECT * FROM events WHERE seq = 2');
  assert.deepEqual([before.kind, before.amended_at], ['PA', null]);
  const open = tap(undo(reopen(single)), move(0, 2));
  store.save(id, open);
  assert.deepEqual(rows('SELECT * FROM events WHERE seq = 2'), [before], 'it stands as it was until it is sealed again');
  store.save(id, seal(open).game);
  const [after] = rows('SELECT * FROM events WHERE seq = 2');
  assert.equal(after.id, before.id);
  assert.notEqual(after.payload, before.payload);
  assert.equal(typeof after.amended_at, 'number');
  const [{ updated_at: changed }] = rows('SELECT updated_at FROM games');
  store.save(id, tap(seal(open).game, ball));
  assert.deepEqual(rows('SELECT updated_at FROM games').map(row => row.updated_at), [changed], 'the draft is not the log');
  store.save(id, store.open(id).before ?? undo(undo(store.open(id))));
  assert.deepEqual(rows('SELECT seq FROM events').map(row => row.seq), [1]);
});

test('a save that fails leaves the game as it was kept before', t => {
  const { launch, raw } = onDisk(t);
  const store = launch();
  const id = started(store);
  const kept = play(store.open(id), move(0, 1));
  store.save(id, kept);
  raw().exec("CREATE TRIGGER full BEFORE UPDATE ON drafts BEGIN SELECT RAISE(ABORT, 'disk full'); END");
  const next = play(kept, move(0, 1));
  assert.throws(() => store.save(id, next), /disk full/);
  assert.deepEqual(shown(launch().open(id)), shown(kept));
  raw().exec('DROP TRIGGER full');
  store.save(id, next);
  assert.deepEqual(shown(launch().open(id)), shown(next));
});

test('taps that do not make what the log holds are not used, and the log is', t => {
  const { launch, raw } = onDisk(t);
  const store = launch();
  const id = started(store);
  store.save(id, tap(play(play(store.open(id), move(0, 1)), move(0, 1)), ball));
  const [{ payload }] = raw().prepare('SELECT payload FROM drafts').all() as { payload: string }[];
  const saved = JSON.parse(payload);
  saved.plays[1].draft = [out()];
  raw().prepare('UPDATE drafts SET payload = ?').run(JSON.stringify(saved));
  const game = launch().open(id);
  assert.deepEqual([game.log.length, game.last, viewOf(game).count.balls], [3, null, 1]);
});

test('a team is looked up before it is made, and a close name is asked about', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  started(store, { away: 'New York Yankees' });
  const teams = () => rows('SELECT name FROM teams ORDER BY name').map(row => row.name);
  started(store, { away: 'new york  yankees', home: 'Rays' });
  assert.deepEqual(teams(), ['New York Yankees', 'Rays', 'Royals'], 'the same name is the same team');
  const asked = startGame(store, details({ away: 'Yankees' }));
  assert.deepEqual(asked.is === 'asking' && [asked.side, asked.alike.map(team => team.name)], ['away', ['New York Yankees']]);
  assert.equal(rows('SELECT id FROM games').length, 2, 'nothing is kept while it is asked');
  const yankees = asked.is === 'asking' ? asked.alike[0].id : '';
  started(store, { away: 'Yankees', answers: { away: yankees } });
  assert.equal(teams().length, 3);
  started(store, { away: 'Yankees', answers: { away: 'another' } });
  assert.deepEqual(teams(), ['New York Yankees', 'Rays', 'Royals', 'Yankees']);
  const [{ away, home, date }] = store.games();
  assert.deepEqual([away, home, date], ['Yankees', 'Royals', '2026-07-01'], 'the last one touched is first');
});

test('a game without a date, a team, or two different ones is not started', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  for (const more of [{ date: '' }, { date: '2026-02-30' }, { away: ' ' }, { home: '' }, { home: 'rays' }]) {
    assert.equal(startGame(store, details(more)).is, 'wrong', JSON.stringify(more));
  }
  started(store);
  assert.equal(startGame(store, details({ home: 'Rays' })).is, 'wrong');
  assert.equal(rows('SELECT id FROM teams').length, 2);
});

test('a player is looked up by MLB id first, and a close name is found and not merged', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  const john = store.add('players', 'John Schmoo', 77);
  assert.equal(store.add('players', 'J. Schmoo', 77), john);
  assert.deepEqual(store.alike('players', 'Jim Schmoe').map(player => player.id), [john]);
  assert.notEqual(store.add('players', 'Jim Schmoe'), john);
  assert.equal(rows('SELECT id FROM players').length, 2);
});

test('a draft row that cannot be read leaves the log, and the game opens', t => {
  const { launch, raw } = onDisk(t);
  const store = launch();
  const id = started(store);
  store.save(id, tap(play(store.open(id), move(0, 1)), ball));
  const good = (raw().prepare('SELECT payload FROM drafts').get() as { payload: string }).payload;
  const noTaps = JSON.stringify({ ...JSON.parse(good), plays: [{ from: 1 }] });
  const drawn = (tap: unknown) => JSON.stringify({ ...JSON.parse(good), draft: [tap] });
  const noGesture = [{ kind: 'move', chip: 0 }, { kind: 'move', chip: 0, to: 9 }, { kind: 'move', chip: 0, to: 0 }, { kind: 'zzz', chip: 0 }, { kind: 'out', chip: 7 }, { kind: 'pitch', outcome: 'zz' }];
  for (const bad of [...noGesture.map(drawn), '{}', 'null', '7', '{"draft":[]}', '{"plays":[]}', '{"draft":[null],"plays":[]}', good.slice(0, 20), noTaps]) {
    raw().prepare('UPDATE drafts SET payload = ?').run(bad);
    const game = launch().open(id);
    assert.deepEqual([game.log.length, game.draft, game.last], [2, [], null], bad);
    assert.equal(viewOf(tap(game, ball)).count.balls, 1);
  }
  // The same in a play that is open again: it stands as it was sealed.
  raw().prepare('UPDATE drafts SET payload = ?').run(JSON.stringify({ ...JSON.parse(good), open: [{ kind: 'move', chip: 0 }] }));
  const closed = launch().open(id);
  assert.deepEqual([closed.reopened, closed.log.length, viewOf(closed).count.balls], [null, 2, 1]);
});

test('an entry that cannot be read, or is none, stops its own game only, and is left as it is', t => {
  const { launch, raw, rows } = onDisk(t);
  let store = launch();
  const id = started(store);
  const other = started(store, { away: 'Cubs' });
  store.save(id, play(store.open(id), move(0, 1)));
  const good = rows('SELECT * FROM events ORDER BY id');
  for (const [seq, column, bad] of [[2, 'payload', 'x'], [2, 'payload', '{}'], [2, 'payload', 'null'], [2, 'kind', 'WALK'], [1, 'payload', '{}']] as const) {
    raw().prepare(`UPDATE events SET ${column} = ? WHERE game_id = ? AND seq = ?`).run(bad, id, seq);
    const left = rows('SELECT * FROM events ORDER BY id');
    store = launch();
    assert.equal(store.games().length, 2);
    assert.throws(() => store.open(id), Error, bad);
    assert.equal(store.open(other).log.length, 1);
    assert.deepEqual(rows('SELECT * FROM events ORDER BY id'), left);
    for (const row of good) raw().prepare('UPDATE events SET kind = ?, payload = ? WHERE id = ?').run(row.kind as string, row.payload as string, row.id as string);
  }
  assert.equal(launch().open(id).log.length, 2);
});

test('a game that could not be saved is held until it is', t => {
  const { launch, raw } = onDisk(t);
  const store = launch();
  const id = started(store);
  const keeper = new Keeper(game => store.save(id, game));
  const one = tap(store.open(id), ball);
  assert.deepEqual([keeper.keep(one), keeper.settle()], [null, null]);
  raw().exec("CREATE TRIGGER full BEFORE UPDATE ON drafts BEGIN SELECT RAISE(ABORT, 'disk full'); END");
  const two = tap(one, ball);
  const three = tap(two, ball);
  assert.match(String(keeper.keep(two)), /disk full/);
  assert.match(String(keeper.keep(three)), /disk full/);
  assert.match(String(keeper.settle()), /disk full/, 'not to be left yet');
  raw().exec('DROP TRIGGER full');
  assert.equal(keeper.settle(), null);
  assert.equal(viewOf(launch().open(id)).count.balls, 3);
});

test('what was left out is still said after "cancel", when the app was killed with the play open', t => {
  const { launch } = onDisk(t);
  const store = launch();
  const id = started(store);
  const waiting = tap(play(store.open(id), move(0, 1)), ball, move(1, 2), ball);
  const sealed = seal(tap(undo(reopen(waiting)), out())).game;
  assert.equal(sealed.lost, 2);
  store.save(id, reopen(sealed));
  assert.equal(reopen(launch().open(id)).lost, 2);
});

test('an entry put in before others, or taken out, moves them and keeps their ids', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  const id = started(store);
  const game = play(play(play(store.open(id), move(0, 1)), out()), out());
  store.save(id, game);
  const inOrder = () => rows('SELECT id FROM events ORDER BY seq').map(row => row.id);
  const numbered = (log: Game['log']) => log.map((entry, i) => ({ ...entry, seq: i + 1 }));
  const [lineup, first, ...rest] = game.log;
  const more = numbered([lineup, first, { ...first, id: 'new' }, ...rest]);
  store.save(id, { ...game, log: more });
  assert.deepEqual(inOrder(), more.map(entry => entry.id));
  assert.deepEqual(rows('SELECT id FROM events WHERE amended_at IS NOT NULL'), [], 'moved is not corrected');
  store.save(id, game);
  assert.deepEqual(inOrder(), game.log.map(entry => entry.id));
});

test('a play sealed again gives no id of what was logged after it to its own', t => {
  const { launch } = onDisk(t);
  const store = launch();
  const game = play(play(store.open(started(store)), move(0, 1)), move(0, 1));
  const after = { ...game.log[1], id: 'after', seq: 4 };
  const again = seal(tap(undo(reopen({ ...game, log: [...game.log, after] })), move(1, 3), ball, move(0, 1))).game;
  assert.equal(again.log.length, 4, 'a steal and the single');
  assert.equal(again.log[2].id, game.log[2].id);
  assert.equal(new Set([...again.log.map(entry => entry.id), 'after']).size, 5);
});

test('on a full disk the reason given is the disk, and nothing is lost', t => {
  const { launch, raw } = onDisk(t);
  const store = launch();
  const id = started(store);
  const keeper = new Keeper(game => store.save(id, game));
  let game = store.open(id);
  const { page_count: pages } = raw().prepare('PRAGMA page_count').get() as { page_count: number };
  raw().exec(`PRAGMA max_page_count = ${pages}`);
  let why: string | null = null;
  for (let i = 0; i < 60 && why === null; i += 1) why = keeper.keep(game = play(game, ball, ball, i % 3 ? out() : move(0, 4)));
  assert.match(String(why), /full/);
  raw().exec('PRAGMA max_page_count = 100000');
  assert.equal(keeper.settle(), null);
  assert.deepEqual(shown(launch().open(id)), shown(game));
});

test('the other side\'s team is not one to ask about, so an answer cannot make the two the same', t => {
  const { launch, rows } = onDisk(t);
  const store = launch();
  started(store, { away: 'New York Yankees', home: 'Boston Red Sox' });
  const kept = String(rows("SELECT id FROM teams WHERE name = 'New York Yankees'")[0].id);
  for (const [away, home] of [['New York Yankees', 'Yankees'], ['Yankees', 'New York Yankees']]) {
    assert.equal(startGame(store, details({ away, home, answers: { away: kept, home: kept } })).is, 'started');
  }
  assert.equal(rows('SELECT id FROM teams').length, 3, 'one new team, and the same one the second time');
  // Neither name is kept yet, and both are close to one that is.
  const both = details({ away: 'Yankes', home: 'Yankeees', answers: { away: kept } });
  const asked = startGame(store, both);
  assert.ok(asked.is === 'asking' && asked.side === 'home' && asked.alike.every(team => team.id !== kept));
});

test('a file that is no database is refused and left as it is', t => {
  const folder = mkdtempSync(join(tmpdir(), 'nine-bars-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const file = join(folder, 'nine-bars.db');
  writeFileSync(file, 'not a database, but long enough to be taken for the head of one'.repeat(20));
  const before = readFileSync(file);
  const raw = new DatabaseSync(file);
  assert.throws(() => new Store({ exec: sql => raw.exec(sql), run: () => {}, all: sql => raw.prepare(sql).all() }), /not a database/);
  raw.close();
  assert.deepEqual(readFileSync(file), before);
});
