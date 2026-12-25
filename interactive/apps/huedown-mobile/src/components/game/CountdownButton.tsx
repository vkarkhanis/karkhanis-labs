import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { HUEDOWN_TIMER_MS } from '@ki/huedown-store';
import { CARD_COLORS, INK } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../../theme/fonts';

const SIZE = 176;
const RING = 14;
const RADIUS = (SIZE - RING) / 2;
const LENGTH = 2 * Math.PI * RADIUS;
const TICK_MS = 50;

interface CountdownButtonProps {
  title: string;
  hint: string;
  /** What screen readers call the button. */
  label: string;
  testID: string;
  /** When time runs out (ms). */
  deadline: number;
  /** When the game was paused (ms), or null. The ring stands still while it is paused. */
  pausedAt: number | null;
  onPress: () => void;
}

/** A round button in the middle of the table, with a ring that empties as time runs out. */
export function CountdownButton(props: CountdownButtonProps) {
  const { title, hint, label, testID, deadline, pausedAt, onPress } = props;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (pausedAt !== null) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [pausedAt]);

  const left = Math.min(1, Math.max(0, (deadline - (pausedAt ?? now)) / HUEDOWN_TIMER_MS));

  return (
    <View pointerEvents="box-none" style={styles.area}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={onPress}
      >
        <Svg width={SIZE} height={SIZE} style={styles.ring}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={INK}
            strokeWidth={RING}
          />
          <Circle
            testID="countdown-ring"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={CARD_COLORS.RED}
            strokeWidth={RING - 4}
            strokeDasharray={[LENGTH, LENGTH]}
            strokeDashoffset={LENGTH * (1 - left)}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>
        <Text
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.2}
        >
          {title}
        </Text>
        <Text style={styles.hint} numberOfLines={2} maxFontSizeMultiplier={1.2}>
          {hint}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: RING + 8,
    borderRadius: SIZE / 2,
    backgroundColor: CARD_COLORS.YELLOW,
  },
  pressed: { opacity: 0.7 },
  ring: { position: 'absolute', top: 0, left: 0 },
  title: { fontFamily: DISPLAY_FONT, fontSize: 30, color: INK, textAlign: 'center' },
  hint: { fontSize: 14, color: INK, textAlign: 'center' },
});
