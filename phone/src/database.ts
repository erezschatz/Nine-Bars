// The phone's SQLite, in the shape the store asks for. Every call is done when it returns:
// a tap is kept before the next one is taken.

import { openDatabaseSync } from 'expo-sqlite';
import { Store } from './store.ts';

export function openStore(): Store {
  const db = openDatabaseSync('nine-bars.db');
  return new Store({
    exec: sql => db.execSync(sql),
    run: (sql, ...values) => void db.runSync(sql, values),
    all: (sql, ...values) => db.getAllSync(sql, values),
  });
}
