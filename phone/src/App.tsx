// Which screen is up: the game being scored, or the games kept on the phone.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { viewOf, type Game } from './game.ts';
import { openStore } from './database.ts';
import { Games } from './Games.tsx';
import { Keeper } from './keeper.ts';
import { Key } from './Keypad.tsx';
import { inBothLooks } from './look.ts';
import { Scorer } from './Scorer.tsx';
import type { Store } from './store.ts';
import { useLook } from './useLook.ts';

interface Opened {
  teams: { away: string; home: string };
  game: Game;
  keeper: Keeper;
}

function openedFrom(store: Store, id: string): Opened {
  const { away, home } = store.games().find(game => game.id === id)!;
  return { teams: { away, home }, game: store.open(id), keeper: new Keeper(game => store.save(id, game)) };
}

// The game touched last is gone on with at once, as it stood, unless it is over (docs/SPEC.md
// §6.8). An older one is in the list.
function atLaunch(store: Store): Opened | null {
  const [last] = store.games();
  if (last === undefined) return null;
  try {
    const opened = openedFrom(store, last.id);
    return viewOf(opened.game).over ? null : opened;
  } catch {
    return null; // the list says why, when the game is tapped there
  }
}

type Launched = { store: Store; opened: Opened | null } | { why: string };

function launch(): Launched {
  try {
    const store = openStore();
    return { store, opened: atLaunch(store) };
  } catch (error) {
    return { why: String(error) };
  }
}

export function App() {
  const [launched, setLaunched] = useState(launch);
  if ('why' in launched) return <NoStore why={launched.why} onAgain={() => setLaunched(launch())} />;
  const { store, opened } = launched;
  if (opened === null) return <Games store={store} onOpen={id => setLaunched({ store, opened: openedFrom(store, id) })} />;
  return <Scorer opened={opened.game} teams={opened.teams} keeper={opened.keeper} onLeave={() => setLaunched({ store, opened: null })} />;
}

function NoStore({ why, onAgain }: { why: string; onAgain: () => void }) {
  const styles = sheets[useLook()];
  return (
    <View style={styles.screen}>
      <Text style={styles.text}>The games kept on this phone could not be opened. Nothing of them was changed. ({why})</Text>
      <Key label="try again" onPress={onAgain} strong />
    </View>
  );
}

const sheets = inBothLooks(colors => StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', gap: 16, paddingHorizontal: 16, backgroundColor: colors.strip },
  text: { fontSize: 18, color: colors.text },
}));
