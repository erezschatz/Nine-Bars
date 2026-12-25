// When a new name is asked about, the date the scorer types, and ids (task 09).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateTyped, dayOf, isDate } from '../src/dates.ts';
import { newId } from '../src/ids.ts';
import { close, plain } from '../src/names.ts';

test('names close to one another are asked about, and others are not', () => {
  assert.equal(plain('  José  Ramírez Jr.'), plain('jose ramirez jr'));
  for (const [a, b] of [
    ['John Schmoo', 'Jim Schmoe'], ['John Schmoo', 'J. Schmoo'], ['Schmoo', 'John Schmoo'], ['José Ramírez', 'Jose Ramirez'],
    ['Yankees', 'New York Yankees'], ['Yankes', 'Yankees'], ['Royals', 'ROYALS'],
    ['Yankes', 'New York Yankees'], ['Philies', 'Philadelphia Phillies'], ['Schmoe', 'John Schmoo'],
    ['Yankese', 'New York Yankees'], ['Yanekes', 'New York Yankees'], ['Barves', 'Boston Braves'], ['Bluejays', 'Toronto Blue Jays'], ['Redsox', 'Boston Red Sox'], ['Whitesox', 'Chicago White Sox'], ['Chicago Whitesox', 'Chicago White Sox'],
    ['Diamond Backs', 'Arizona Diamondbacks'], ['Red Sox', 'Boston Redsox'], ['White Sox', 'Chicago Whitesox'], ['Crow Armstrong', 'Pete Crow-Armstrong'],
    ['Kiner Falefa', 'Isiah Kiner-Falefa'], ['Delacruz', 'Elly De La Cruz'], ['E. Delacruz', 'Elly De La Cruz'], ['Elly Delacruz', 'Elly De La Cruz'], ['Jugde', 'Aaron Judge'], ['A. Jugde', 'Aaron Judge'],
    ['Vlad Guerrero', 'Vladimir Guerrero Jr.'], ['V. Guerrero', 'Vladimir Guerrero Jr.'], ['Vladimir Guerero', 'Vladimir Guerrero Jr.'], ['Ron Acuna', 'Ronald Acuña Jr.'],
  ]) assert.ok(close(a, b) && close(b, a), `${a} / ${b}`);
  for (const [a, b] of [
    ['Mets', 'Reds'], ['Red Sox', 'White Sox'], ['New York Mets', 'New York Yankees'], ['John Schmoo', 'Will Smith'], ['', 'Reds'], ['Away 1', 'Home 1'], ['Ken Griffey Jr.', 'Bobby Witt Jr.'], ['Los Angeles Angels', 'Los Angeles Dodgers'], ['Redsox', 'Chicago White Sox'],
  ]) assert.ok(!close(a, b) && !close(b, a), `${a} / ${b}`);
});

test('of the thirty teams only those a letter apart are asked about', () => {
  const teams = `Arizona Diamondbacks, Atlanta Braves, Baltimore Orioles, Boston Red Sox, Chicago Cubs, Chicago White Sox, Cincinnati Reds,
    Cleveland Guardians, Colorado Rockies, Detroit Tigers, Houston Astros, Kansas City Royals, Los Angeles Angels, Los Angeles Dodgers, Miami Marlins,
    Milwaukee Brewers, Minnesota Twins, New York Mets, New York Yankees, Athletics, Philadelphia Phillies, Pittsburgh Pirates, San Diego Padres,
    San Francisco Giants, Seattle Mariners, St. Louis Cardinals, Tampa Bay Rays, Texas Rangers, Toronto Blue Jays, Washington Nationals`.split(',').map(name => name.trim());
  const nicknames = teams.map(name => name.split(' ').slice(/Sox|Jays/.test(name) ? -2 : -1).join(' '));
  assert.equal(teams.length, 30);
  const asked = (list: string[]) => list.flatMap((a, i) => list.slice(i + 1).filter(b => close(a, b)).map(b => `${a} / ${b}`));
  assert.deepEqual(asked(teams), []);
  assert.deepEqual(asked(nicknames), ['Rays / Blue Jays']);
  // A nickname finds its own team, and two of them one more: "Rays" and "Jays", "Angels" and "Angeles".
  const more: Record<string, string> = { Rays: 'Toronto Blue Jays', Angels: 'Los Angeles Dodgers' };
  for (const [i, name] of teams.entries()) {
    const found = teams.filter(team => close(nicknames[i], team));
    assert.deepEqual(found, [name, more[nicknames[i]]].filter(team => team !== undefined));
  }
});

test('a date is typed as digits, and has to be a day there is', () => {
  assert.deepEqual(['2026', '20260', '202607', '20260701', '2026-07-0', '2026070199'].map(dateTyped), ['2026', '2026-0', '2026-07', '2026-07-01', '2026-07-0', '2026-07-01']);
  assert.deepEqual(['2026-07-01', '2028-02-29', '2026-02-29', '2026-13-01', '2026-7-1', ''].map(isDate), [true, true, false, false, false, false]);
  const late = new Date(2026, 6, 1, 23, 59);
  assert.deepEqual([dayOf(late), dayOf(late, 1), dayOf(new Date(2027, 0, 1), 1)], ['2026-07-01', '2026-06-30', '2026-12-31']);
});

test('ids are ULIDs: no two the same, and in the order of their time', () => {
  const many = new Set(Array.from({ length: 5000 }, () => newId()));
  assert.equal(many.size, 5000);
  for (const id of many) assert.match(id, /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
  assert.equal(newId(1469918176385).slice(0, 10), '01ARYZ6S41');
  assert.ok(newId(1000) < newId(2000));
});
