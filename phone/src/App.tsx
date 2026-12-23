import { StyleSheet, Text, View } from 'react-native';
import { foldedLines, threeEntries } from './first-fold.ts';

export function App() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Nine Bars</Text>
      {foldedLines(threeEntries).map(line => (
        <Text key={line} style={styles.line}>{line}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 32, gap: 8, backgroundColor: '#ffffff' },
  title: { fontSize: 32, fontWeight: '700', color: '#111111' },
  line: { fontSize: 20, color: '#111111' },
});
