// The pitch keypad (docs/SPEC.md §6.1): the four outcomes, `ball` the widest and lowest.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PitchOutcome } from '../../engine/src/count.ts';
import { inBothLooks } from './look.ts';
import { useLook } from './useLook.ts';

export function Keypad({ onPitch }: { onPitch: (outcome: PitchOutcome) => void }) {
  const styles = sheets[useLook()];
  return (
    <View style={styles.pad}>
      <View style={styles.row}>
        {(['called', 'swing', 'foul'] as const).map(outcome => (
          <Key key={outcome} label={outcome} onPress={() => onPitch(outcome)} wide tall />
        ))}
      </View>
      <View style={styles.row}>
        <Key label="ball" onPress={() => onPitch('ball')} wide tall />
      </View>
    </View>
  );
}

export function Key(props: { label: string; onPress: () => void; wide?: boolean; tall?: boolean; strong?: boolean }) {
  const styles = sheets[useLook()];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.key, props.wide && styles.wide, props.tall && styles.tall, props.strong && styles.strong, pressed && styles.down,
      ]}
    >
      <Text style={styles.text}>{props.label}</Text>
    </Pressable>
  );
}

const sheets = inBothLooks(colors => StyleSheet.create({
  pad: { gap: 8, paddingHorizontal: 8 },
  row: { flexDirection: 'row', gap: 8 },
  key: {
    height: 52, minWidth: 84, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.key,
    alignItems: 'center', justifyContent: 'center',
  },
  wide: { flex: 1 },
  tall: { height: 84 },
  strong: { borderWidth: 2, borderColor: colors.line },
  down: { backgroundColor: colors.keyDown },
  text: { fontSize: 20, fontWeight: '600', color: colors.text },
}));
