// The diamond (docs/SPEC.md §6): one board that is never swapped or redrawn. A chip that
// the draft no longer has stays until it is seen leaving.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Runner } from '../../engine/src/entries.ts';
import { Chip } from './Chip.tsx';
import type { BoardChip } from './game.ts';
import { inBothLooks } from './look.ts';
import { cascade, CASCADE_MS, dropAt, fieldOf, isOff, movedChips, pathOf, spotsOf, type Field, type Point } from './motion.ts';
import { useLook } from './useLook.ts';

type Target = 1 | 2 | 3 | 4 | 'OUT';

interface Drawn {
  now: BoardChip[];
  before: BoardChip[];
  leaving: { chip: BoardChip; spot: Point }[];
}

interface BoardProps {
  chips: BoardChip[];
  selected: Runner | null;
  onSelect: (chip: Runner) => void;
  onTarget: (target: Target) => void; // a base or OUT, tapped
  onDrop: (target: Target, chip: Runner) => boolean; // whether it is taken
  onCallUp: () => boolean; // the batter on deck, tapped or dragged to the plate; whether he comes
  onFromDeck: (target: Target) => boolean; // the same one dragged to a base or OUT; whether he goes
  score: { team: string; runs: number }[]; // the visitors first
}

export function Board(props: BoardProps) {
  const styles = sheets[useLook()];
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  return (
    <View style={styles.board} onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}>
      {size !== null && <Diamond {...props} field={fieldOf(size.width, size.height)} />}
    </View>
  );
}

function Diamond({ chips, selected, onSelect, onTarget, onDrop, onCallUp, onFromDeck, score, field }: BoardProps & { field: Field }) {
  const styles = sheets[useLook()];
  // The chips drawn now, those drawn before them, and those on their way off the board.
  const [drawn, setDrawn] = useState<Drawn>({ now: chips, before: [], leaving: [] });
  if (drawn.now !== chips) {
    const here = new Set(chips.map(chip => chip.key));
    const stood = spotsOf(field, drawn.now);
    const gone = drawn.now.map(chip => {
      const spot = stood.get(chip.key)!;
      // One already on its way off, out or home, finishes the journey it is on.
      return { chip, spot: isOff(chip) ? spot : { x: spot.x, y: spot.y + 60 } };
    });
    setDrawn({ now: chips, before: drawn.now, leaving: [...drawn.leaving, ...gone].filter(({ chip }) => !here.has(chip.key)) });
  }
  const { before, leaving } = drawn;
  useEffect(() => {
    if (leaving.length === 0) return;
    const timer = setTimeout(() => setDrawn(last => ({ ...last, leaving: [] })), CASCADE_MS + 200);
    return () => clearTimeout(timer);
  }, [leaving]);

  const moved = movedChips(before, chips);
  const turns = cascade(moved.length);
  const was = new Map(before.map(chip => [chip.key, chip.at]));
  const spots = spotsOf(field, chips);

  // One list, so a chip that starts to leave is the same one that stood there.
  const all = [
    ...chips.map(chip => ({ chip, spot: spots.get(chip.key)!, goes: false })),
    ...leaving.map(({ chip, spot }) => ({ chip, spot, goes: true })),
  ];
  return (
    <>
      <Lines field={field} />
      <View pointerEvents="none" style={[styles.score, { width: field.score.width, height: field.score.height, left: field.score.left, top: field.score.top }]}>
        {score.map(({ team, runs }, i) => (
          <View key={i} accessible accessibilityLabel={`${team} ${runs}`} style={styles.scoreLine}>
            <Text style={styles.runs}>{runs}</Text>
            <Text style={styles.team} numberOfLines={1}>{team}</Text>
          </View>
        ))}
      </View>
      {([1, 2, 3, 4] as const).map(base => (
        <Pressable
          key={base}
          accessibilityLabel={['first', 'second', 'third', 'home'][base - 1]}
          onPress={() => onTarget(base)}
          style={[styles.baseTouch, { left: field.bases[base].x - 28, top: field.bases[base].y - 28 }]}
        >
          <View style={styles.base} />
        </Pressable>
      ))}
      <Pressable accessibilityLabel="out" onPress={() => onTarget('OUT')} style={[styles.out, { left: field.out.x - 32, top: field.out.y - 32 }]}>
        <Text style={styles.outText}>OUT</Text>
      </Pressable>
      <View style={[styles.deck, { left: field.deck.x - 32, top: field.deck.y - 32 }]} />
      {all.map(({ chip, spot, goes }) => {
        const turn = turns[moved.findIndex(each => each.key === chip.key)] ?? { delay: 0, duration: CASCADE_MS };
        const path = goes ? [spot] : pathOf(field, was.get(chip.key) ?? chip.at, chip.at, spot);
        return (
          <Chip
            key={chip.key}
            chip={chip}
            start={{ x: spot.x - 80, y: spot.y + 40 }}
            spot={spot}
            travel={{ path, ...turn }}
            leaves={goes || isOff(chip)}
            selected={!goes && chip.chip !== null && selected === chip.chip}
            onTap={() => (chip.chip === null ? onCallUp() : onSelect(chip.chip))}
            onDrop={point => {
              const target = dropAt(field, point, spot);
              // From the deck home is the plate: he comes up, and has not hit a home run.
              if (chip.chip === null) return target === 4 ? onCallUp() : target !== null && onFromDeck(target);
              // Let go on its own base it is confirmed there, and goes back beside it.
              return target !== null && onDrop(target, chip.chip) && target !== chip.at;
            }}
          />
        );
      })}
    </>
  );
}

function Lines({ field: { bases } }: { field: Field }) {
  const styles = sheets[useLook()];
  const side = (bases[1].x - bases[2].x) * Math.SQRT2;
  const middle = { x: bases[2].x, y: (bases[2].y + bases[4].y) / 2 };
  return <View style={[styles.lines, { width: side, height: side, left: middle.x - side / 2, top: middle.y - side / 2 }]} />;
}

const sheets = inBothLooks(colors => StyleSheet.create({
  board: { flex: 1, backgroundColor: colors.field, overflow: 'hidden' },
  lines: { position: 'absolute', borderWidth: 2, borderColor: colors.line, transform: [{ rotate: '45deg' }] },
  baseTouch: { position: 'absolute', width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  base: { width: 20, height: 20, backgroundColor: colors.text, transform: [{ rotate: '45deg' }] },
  out: {
    position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  deck: { position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: colors.line },
  score: { position: 'absolute' },
  scoreLine: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  runs: { minWidth: 24, fontSize: 20, fontWeight: '700', color: colors.text, textAlign: 'right', fontVariant: ['tabular-nums'] },
  team: { flex: 1, fontSize: 16, color: colors.text },
  outText: { fontSize: 16, fontWeight: '700', color: colors.accent },
}));
