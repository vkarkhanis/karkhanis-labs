import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PAPER } from '@ki/huedown-theme';

interface GameButtonProps {
  title: string;
  color: string;
  /** Colours the right half, for a game with two sides. */
  secondColor?: string;
  textColor?: string;
  /** Leave this out for a game that isn't ready yet. */
  onPress?: () => void;
}

/** A Home screen button for one way to play. */
export function GameButton({
  title,
  color,
  secondColor = color,
  textColor = PAPER,
  onPress,
}: GameButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onPress ? title : `${title}, coming soon`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={styles.halves}>
        <View style={[styles.half, { backgroundColor: color }]} />
        <View style={[styles.half, { backgroundColor: secondColor }]} />
      </View>
      <Text style={[styles.title, { color: textColor }]} maxFontSizeMultiplier={1.5}>
        {title}
      </Text>
      {!onPress && (
        <Text style={[styles.soon, { color: textColor }]} maxFontSizeMultiplier={1.5}>
          Coming soon
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    maxWidth: 360,
    minHeight: 56,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  halves: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  half: { flex: 1 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  soon: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
