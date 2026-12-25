// The screen before a game (docs/SPEC.md §6.8): the games kept on the phone, and a new
// one's date and teams.

import { useRef, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Side } from '../../engine/src/entries.ts';
import { dateTyped, dayOf } from './dates.ts';
import { Key } from './Keypad.tsx';
import { inBothLooks, looks } from './look.ts';
import { startGame, type Details, type Started } from './new-game.ts';
import type { Store } from './store.ts';
import { useLook } from './useLook.ts';

export function Games({ store, onOpen }: { store: Store; onOpen: (id: string) => void }) {
  const look = useLook();
  const styles = sheets[look];
  const [games] = useState(() => store.games());
  const [details, setDetails] = useState<Details>({ date: '', away: '', home: '', answers: {} });
  const [answer, setAnswer] = useState<Started | null>(null);

  const [unopened, setUnopened] = useState<{ id: string; why: string } | null>(null);

  const started = useRef(false);

  function open(id: string) {
    try {
      onOpen(id);
    } catch (error) {
      setUnopened({ id, why: `this game cannot be opened; nothing of it was changed (${String(error)})` });
    }
  }

  function change(part: Partial<Details>) {
    setDetails({ ...details, ...part });
    setAnswer(null);
  }

  function start(now: Details) {
    if (started.current) return; // a second tap before the board is up
    setDetails(now);
    try {
      const next = startGame(store, now);
      if (next.is !== 'started') return void setAnswer(next);
      started.current = true;
      onOpen(next.id);
    } catch (error) {
      setAnswer({ is: 'wrong', why: `the game could not be saved: ${String(error)}` });
    }
  }

  // What was answered of a name holds for that name only.
  const named = (side: Side, name: string) => change({ [side]: name, answers: { ...details.answers, [side]: undefined } });
  const said = (side: Side, which: string) => start({ ...details, answers: { ...details.answers, [side]: which } });
  const field = (label: string, value: string, onChangeText: (text: string) => void, digits = false) => (
    <TextInput
      accessibilityLabel={label}
      style={styles.field}
      value={value}
      onChangeText={onChangeText}
      placeholder={label}
      placeholderTextColor={looks[look].line}
      keyboardType={digits ? 'number-pad' : 'default'}
      autoCapitalize="words"
      autoCorrect={false}
    />
  );
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <StatusBar barStyle={look === 'dark' ? 'light-content' : 'dark-content'} />
      <Text style={styles.title}>New game</Text>
      <View style={styles.row}>
        <View style={styles.grow}>{field('date of the game', details.date, text => change({ date: dateTyped(text) }), true)}</View>
        <Key label="today" onPress={() => change({ date: dayOf(new Date()) })} />
        <Key label="yesterday" onPress={() => change({ date: dayOf(new Date(), 1) })} />
      </View>
      {field('away team', details.away, name => named('away', name))}
      {field('home team', details.home, name => named('home', name))}
      {answer?.is === 'wrong' && <Text style={styles.note}>{answer.why}</Text>}
      {answer?.is === 'asking' ? (
        <View style={styles.asking}>
          <Text style={styles.note}>Is {details[answer.side].trim()} a team already here?</Text>
          {answer.alike.map(team => <Key key={team.id} label={`yes, ${team.name}`} onPress={() => said(answer.side, team.id)} strong />)}
          <Key label="no, another team" onPress={() => said(answer.side, 'another')} strong />
        </View>
      ) : <Key label="start" onPress={() => start(details)} strong />}
      {games.length > 0 && <Text style={styles.title}>Games</Text>}
      {games.map(game => (
        <Pressable key={game.id} accessibilityRole="button" style={styles.game} onPress={() => open(game.id)}>
          <Text style={styles.teams}>{game.away} at {game.home}</Text>
          <Text style={styles.date}>{game.date}</Text>
          {unopened?.id === game.id && <Text style={styles.why}>{unopened.why}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const sheets = inBothLooks(colors => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.strip },
  content: { gap: 8, paddingHorizontal: 8, paddingTop: (StatusBar.currentHeight ?? 24) + 8, paddingBottom: 56 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, paddingHorizontal: 8, paddingTop: 8 },
  row: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
  field: { height: 52, borderRadius: 10, borderWidth: 2, borderColor: colors.line, paddingHorizontal: 12, fontSize: 18, color: colors.text },
  note: { fontSize: 17, color: colors.accent, paddingHorizontal: 8 },
  asking: { gap: 8 },
  game: { borderRadius: 10, backgroundColor: colors.key, paddingHorizontal: 12, paddingVertical: 10 },
  teams: { fontSize: 18, fontWeight: '600', color: colors.text },
  date: { fontSize: 15, color: colors.text },
  why: { fontSize: 15, color: colors.accent },
}));
