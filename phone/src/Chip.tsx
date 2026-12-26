// One chip. It travels from where it is to where the board puts it, and can be tapped or
// dragged at any moment, also while it moves.

import { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, Text, View } from 'react-native';
import type { BoardChip } from './game.ts';
import { inBothLooks } from './look.ts';
import type { Point } from './motion.ts';
import { useLook } from './useLook.ts';

const TOUCH = 56; // the tap area; the drawn chip is smaller
const DRAG_FROM = 10;

export interface Travel {
  path: Point[];
  delay: number;
  duration: number;
}

export function Chip(props: {
  chip: BoardChip;
  start: Point; // where it comes onto the board from
  spot: Point;
  travel: Travel;
  leaves: boolean; // it goes from the board once it arrives
  selected: boolean;
  onTap: () => void;
  onDrop: (point: Point) => boolean; // whether it goes somewhere else for it
}) {
  const styles = sheets[useLook()];
  const { chip, start, spot, travel, leaves, selected } = props;
  const position = useRef(new Animated.ValueXY(start)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const dropped = useRef(false);
  const dragged = useRef(false);
  const latest = useRef(props);
  latest.current = props;

  // Only a new resting place starts a journey, so a pitch tapped during a cascade leaves
  // the chips on their way.
  useEffect(() => {
    // A chip let go over its base is there already, and does not go round.
    const path = dropped.current ? [spot] : travel.path;
    dropped.current = false;
    const legs = path.map(point => to(position, point, travel.duration / path.length));
    run(Animated.sequence([
      Animated.delay(travel.delay),
      Animated.parallel([Animated.sequence(legs), fade(opacity, 1, 80)]),
      fade(opacity, leaves ? 0 : 1, 160),
    ]));
    return () => running.current?.stop();
  }, [spot.x, spot.y, leaves]);

  function run(animation: Animated.CompositeAnimation) {
    // Stopped by hand: one still in its delay would otherwise start after the new one.
    running.current?.stop();
    running.current = animation;
    animation.start();
  }

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { dragged.current = false; },
    onPanResponderMove: (_, { dx, dy }) => {
      if (!dragged.current && Math.hypot(dx, dy) < DRAG_FROM) return;
      dragged.current = true;
      running.current?.stop();
      const { spot: rest } = latest.current;
      position.setValue({ x: rest.x + dx, y: rest.y + dy });
    },
    onPanResponderRelease: (_, { dx, dy }) => {
      const { spot: rest, onTap, onDrop } = latest.current;
      if (!dragged.current) return onTap();
      dropped.current = true;
      if (!onDrop({ x: rest.x + dx, y: rest.y + dy })) goBack();
    },
    onPanResponderTerminate: () => goBack(),
  })).current;

  function goBack() {
    dropped.current = false;
    // The drag may have stopped it while it was still coming into view.
    run(Animated.parallel([to(position, latest.current.spot, 150), fade(opacity, 1, 80)]));
  }

  return (
    <Animated.View
      {...pan.panHandlers}
      pointerEvents={leaves ? 'none' : 'auto'}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${chip.at === 'DECK' ? 'on deck' : 'chip'} ${chip.label}${chip.scored ? ' scored' : ''}`}
      style={[styles.touch, { opacity, transform: position.getTranslateTransform() }]}
    >
      <View style={[styles.chip, chip.auto && styles.auto, selected && styles.selected]}>
        <Text style={[styles.label, chip.auto && styles.autoLabel]}>{chip.label}</Text>
      </View>
      {chip.scored && <Text style={styles.scored}>in</Text>}
    </Animated.View>
  );
}

function to(position: Animated.ValueXY, point: Point, duration: number) {
  return Animated.timing(position, { toValue: { x: point.x, y: point.y }, duration, easing: Easing.out(Easing.quad), useNativeDriver: true });
}

function fade(opacity: Animated.Value, toValue: number, duration: number) {
  return Animated.timing(opacity, { toValue, duration, useNativeDriver: true });
}

const sheets = inBothLooks(colors => StyleSheet.create({
  // Placed by its middle: `position` is where the chip's middle is.
  touch: {
    position: 'absolute', left: -TOUCH / 2, top: -TOUCH / 2, width: TOUCH, height: TOUCH,
    alignItems: 'center', justifyContent: 'center',
  },
  chip: {
    width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: colors.chip,
    backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center',
  },
  auto: { backgroundColor: colors.field },
  // The ring goes round the chip, not over it: it is seen against the board.
  selected: { width: 48, height: 48, borderRadius: 24, borderColor: colors.accent, borderWidth: 4 },
  label: { fontSize: 17, fontWeight: '700', color: colors.ink },
  scored: { position: 'absolute', left: TOUCH - 4, fontSize: 16, fontWeight: '700', color: colors.accent },
  autoLabel: { color: colors.chip },
}));
