// The screen a game is scored on (docs/SPEC.md §6): the strip, the board, the seal and undo, and
// the pitch keypad.

import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import type { Gesture } from '../../engine/src/draft.ts';
import type { Runner } from '../../engine/src/entries.ts';
import { Board } from './Board.tsx';
import { fromDeck, gesture, homeCallsUp, pitchRefusal, reopen, seal, undo, viewOf, type Game } from './game.ts';
import type { Keeper } from './keeper.ts';
import { Key, Keypad } from './Keypad.tsx';
import { inBothLooks } from './look.ts';
import { CASCADE_MS, feltFor } from './motion.ts';
import { useLook } from './useLook.ts';
import { noteOf } from './words.ts';

const BASES = { 1: 'first', 2: 'second', 3: 'third' };
const PROMPTS = { 'next-batter': 'next batter', 'end-inning': 'end inning', 'end-game': 'end game' };

interface ScorerProps {
  opened: Game;
  teams: { away: string; home: string };
  keeper: Keeper;
  onLeave: () => void;
}

export function Scorer({ opened, teams, keeper, onLeave }: ScorerProps) {
  useKeepAwake();
  const look = useLook();
  const styles = sheets[look];
  // The game and the chip chosen are held in refs beside the state, so two taps before a
  // redraw both count.
  const current = useRef(opened);
  const [game, setGame] = useState(current.current);
  const chosen = useRef<Runner | null>(null);
  const [selected, setSelected] = useState(chosen.current);
  const [said, setSaid] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState<string | null>(null); // why, while there is something that is not
  // The last tap called for the batter on deck, whether or not he could come.
  const calledUp = useRef(false);
  const view = useMemo(() => viewOf(game), [game]);

  // The phone's own "back" goes to the games, and does not close the app.
  useEffect(() => {
    const heard = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; });
    return () => heard.remove();
  });

  // Not with taps that would be lost by it.
  function leave() {
    const why = keeper.settle();
    if (why === null) return void onLeave();
    // Nothing else on the line may hide it: not a refusal, and not an offer.
    select(null);
    setSaid(null);
    setUnsaved(why);
  }

  function select(chip: Runner | null) {
    chosen.current = chip;
    setSelected(chip);
  }

  function pick(chip: Runner) {
    // What was said gives way to the offer to put him back.
    const offered = viewOf(current.current).chips.some(each => each.chip === chip && each.from !== null);
    if (offered) setSaid(null);
    select(chosen.current === chip && !(offered && said !== null) ? null : chip);
  }

  function show(next: Game) {
    current.current = next;
    setGame(next);
    calledUp.current = false;
    select(null);
    setSaid(null);
    setUnsaved(keeper.keep(next));
  }

  // Whether anything came of it.
  function make(made: Gesture): boolean {
    const before = current.current;
    const next = gesture(before, made);
    if (next === before) {
      // The chip chosen stays chosen: the next tap is still meant for it.
      if (made.kind === 'pitch') setSaid(pitchRefusal(before));
      return false;
    }
    played(next);
    return true;
  }

  function played(next: Game) {
    feel(feltFor(viewOf(current.current).chips, viewOf(next).chips));
    show(next);
  }

  function sendTo(target: 1 | 2 | 3 | 4 | 'OUT', chip: Runner): boolean {
    return make(target === 'OUT' ? { kind: 'out', chip } : { kind: 'move', chip, to: target });
  }

  // With no chip selected a tap is the batter's (§6.6), but for two taps on home: one
  // that calls for what comes next, and one after such a call, which means only that again.
  function tapTarget(target: 1 | 2 | 3 | 4 | 'OUT') {
    if (chosen.current !== null || target !== 4) return void sendTo(target, chosen.current ?? 0);
    const now = viewOf(current.current);
    if (homeCallsUp(now)) return void callUp();
    if (!calledUp.current) return void sendTo(4, 0);
    calledUp.current = false;
    setSaid(`${now.chips.find(chip => chip.at === 0)?.label} is at bat; tap home again for a home run`);
  }

  // Whether the play was sealed.
  function next(): boolean {
    const before = current.current;
    const sealed = seal(before);
    if (sealed.game !== before) show(sealed.game);
    else setSaid(sealed.refusal);
    return sealed.game !== before;
  }

  function reopenLast() {
    const before = current.current;
    const next = reopen(before);
    if (next !== before) show(next);
    else setSaid('no play has been sealed yet');
  }

  function callUp(): boolean {
    const came = next();
    calledUp.current = true;
    return came;
  }

  function bringIn(target: 1 | 2 | 3 | 4 | 'OUT'): boolean {
    const { game: next, refusal } = fromDeck(current.current, target);
    if (next === current.current) {
      setSaid(refusal);
      return false;
    }
    played(next);
    return true;
  }

  const notSaved = unsaved && `not saved yet; it is tried again with the next tap (${unsaved})`;
  const note = said ?? notSaved ?? noteOf(game, view);
  const { balls, strikes } = view.count;
  // A runner the machine moved, once tapped, can be put back (§6.3).
  const moved = view.chips.find(chip => chip.auto && chip.chip === selected);
  return (
    <View style={styles.screen}>
      <StatusBar barStyle={look === 'dark' ? 'light-content' : 'dark-content'} />
      <View style={styles.strip}>
        <Text style={styles.stripText}>{view.half.side === 'top' ? 'Top' : 'Bottom'} {view.half.inning}</Text>
        <Text style={styles.stripText}>{view.outs} out</Text>
        <Text style={styles.stripText}>{balls}-{strikes}</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={leave}><Text style={styles.leave}>{unsaved === null ? 'games' : 'not saved'}</Text></Pressable>
      </View>
      <Board
        chips={view.chips}
        selected={selected}
        onSelect={pick}
        onTarget={tapTarget}
        onDrop={sendTo}
        onCallUp={callUp}
        onFromDeck={bringIn}
        score={[{ team: teams.away, runs: view.score.away }, { team: teams.home, runs: view.score.home }]}
      />
      {moved?.from && said === null ? (
        <Pressable accessibilityRole="button" hitSlop={6} style={styles.offer} onPress={() => sendTo(moved.from!, moved.chip!)}>
          <Text style={styles.offerText}>put {moved.label} back on {BASES[moved.from]}</Text>
        </Pressable>
      ) : <Text style={styles.note} numberOfLines={2}>{note}</Text>}
      <View style={styles.actions}>
        <Key label={view.over ? 'game over' : PROMPTS[view.prompt]} onPress={next} wide strong />
        <Key label={game.reopened === null ? 'reopen' : 'cancel'} onPress={reopenLast} />
        <Key label="undo" onPress={() => show(undo(current.current))} />
      </View>
      <Keypad onPitch={outcome => make({ kind: 'pitch', outcome })} />
    </View>
  );
}

// Felt when the chips have landed.
function feel(felt: 'run' | 'landing' | null) {
  if (felt === null) return;
  const tick = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  setTimeout(tick, CASCADE_MS);
  if (felt === 'run') setTimeout(tick, CASCADE_MS + 120);
}

const sheets = inBothLooks(colors => StyleSheet.create({
  // The app draws under the system's bars. 48 is the taller of Android's two bottom bars.
  screen: { flex: 1, backgroundColor: colors.strip, paddingTop: StatusBar.currentHeight ?? 24, paddingBottom: 48 },
  strip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 10 },
  stripText: { fontSize: 24, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  leave: { fontSize: 17, fontWeight: '600', color: colors.accent },
  note: { height: 44, paddingHorizontal: 16, paddingTop: 4, fontSize: 15, color: colors.accent, textAlign: 'center' },
  offer: { height: 36, marginVertical: 4, marginHorizontal: 8, borderRadius: 10, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  offerText: { fontSize: 17, fontWeight: '600', color: colors.accent },
  actions: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, marginBottom: 8 },
}));
