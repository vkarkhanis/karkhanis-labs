import { Pressable, StyleSheet, Text } from 'react-native';
import { CARD_COLORS, PAPER } from '@ki/huedown-theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** An outline, for the choice that matters less. */
  quiet?: boolean;
}

/** A wide button. Put it in a box that is as wide as the button should be. */
export function Button({ title, onPress, quiet }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        quiet ? styles.quiet : styles.strong,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <Text style={styles.text} maxFontSizeMultiplier={1.5}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
  },
  strong: { backgroundColor: CARD_COLORS.RED, borderColor: CARD_COLORS.RED },
  quiet: { borderColor: 'rgba(251, 247, 239, 0.4)' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  text: { color: PAPER, fontSize: 20, fontWeight: '700', textAlign: 'center' },
});
